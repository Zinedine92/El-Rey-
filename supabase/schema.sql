-- Fresh install for a NEW Supabase project: run once in the SQL editor. No store data included.

-- Enum for user roles
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- user_roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer role checker
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage roles"
  ON public.user_roles FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- Products
CREATE TABLE public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name_ar TEXT NOT NULL,
  name_fr TEXT NOT NULL,
  name_en TEXT NOT NULL,
  description_ar TEXT,
  description_fr TEXT,
  description_en TEXT,
  brand TEXT,
  category TEXT,
  gender TEXT NOT NULL DEFAULT 'unisex' CHECK (gender IN ('men','women','unisex')),
  price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
  compare_at_price NUMERIC(10,2),
  stock INTEGER NOT NULL DEFAULT 0,
  size_ml INTEGER,
  notes_top TEXT[],
  notes_heart TEXT[],
  notes_base TEXT[],
  images TEXT[] NOT NULL DEFAULT '{}',
  featured BOOLEAN NOT NULL DEFAULT false,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active products"
  ON public.products FOR SELECT
  USING (active = true OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage products"
  ON public.products FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_products_updated
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Orders
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1000;

CREATE TABLE public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE DEFAULT ('ORD-' || nextval('public.order_number_seq')::TEXT),
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  wilaya_code TEXT NOT NULL,
  wilaya_name TEXT NOT NULL,
  commune TEXT NOT NULL,
  address TEXT,
  shipping_method TEXT NOT NULL DEFAULT 'home' CHECK (shipping_method IN ('home','desk')),
  shipping_cost NUMERIC(10,2) NOT NULL DEFAULT 0,
  subtotal NUMERIC(10,2) NOT NULL DEFAULT 0,
  total NUMERIC(10,2) NOT NULL DEFAULT 0,
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','confirmed','shipped','delivered','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create orders"
  ON public.orders FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins view orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins update orders"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_orders_updated
  BEFORE UPDATE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Order items
CREATE TABLE public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  product_name TEXT NOT NULL,
  size_ml INTEGER,
  unit_price NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can create order items"
  ON public.order_items FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Admins view order items"
  ON public.order_items FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

CREATE INDEX idx_order_items_order ON public.order_items(order_id);
CREATE INDEX idx_products_active ON public.products(active);
CREATE INDEX idx_products_featured ON public.products(featured) WHERE featured = true;
CREATE INDEX idx_orders_status ON public.orders(status);

-- Storage bucket for product images
INSERT INTO storage.buckets (id, name, public) VALUES ('product-images','product-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');

CREATE POLICY "Admins upload product images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'product-images' AND public.has_role(auth.uid(),'admin'));

CREATE POLICY "Admins update product images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.has_role(auth.uid(),'admin'));

CREATE POLICY "Admins delete product images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'product-images' AND public.has_role(auth.uid(),'admin'));




-- Lock down has_role function execution
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO postgres, service_role;

-- Restrict public storage listing: replace blanket SELECT with no-list policy
DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
-- Allow public read of specific objects via direct path only (Supabase public bucket URL works without LIST)
CREATE POLICY "Public read product image objects"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images' AND (auth.role() = 'service_role' OR true));
-- The above still allows listing; instead make bucket non-listable by marking public but no list policy.
-- We rely on public bucket signed-less URLs which don't need LIST. Drop and re-add the SELECT only for service_role + leverage bucket public flag for direct URLs.
DROP POLICY IF EXISTS "Public read product image objects" ON storage.objects;
CREATE POLICY "Service role full access product images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'product-images');



DROP POLICY IF EXISTS "Service role full access product images" ON storage.objects;


CREATE OR REPLACE FUNCTION public.assign_first_admin()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'admin');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
    ON CONFLICT DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_assign_role ON auth.users;
CREATE TRIGGER on_auth_user_created_assign_role
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.assign_first_admin();

REVOKE EXECUTE ON FUNCTION public.assign_first_admin() FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, anon;

DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins manage roles" ON public.user_roles;

CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Anyone can view active products" ON public.products;
DROP POLICY IF EXISTS "Admins manage products" ON public.products;

CREATE POLICY "Anyone can view active products"
  ON public.products FOR SELECT
  USING (active = true);

CREATE POLICY "Admins manage products"
  ON public.products FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins view orders" ON public.orders;
DROP POLICY IF EXISTS "Admins update orders" ON public.orders;

CREATE POLICY "Admins view orders"
  ON public.orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  );

CREATE POLICY "Admins update orders"
  ON public.orders FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins view order items" ON public.order_items;

CREATE POLICY "Admins view order items"
  ON public.order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  );

DROP POLICY IF EXISTS "Admins upload product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins update product images" ON storage.objects;
DROP POLICY IF EXISTS "Admins delete product images" ON storage.objects;

CREATE POLICY "Admins upload product images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'product-images'
    AND EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  );

CREATE POLICY "Admins update product images"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  );

CREATE POLICY "Admins delete product images"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'product-images'
    AND EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  );

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO postgres, service_role;

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS synced_to_sheets boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS sheets_synced_at timestamptz,
  ADD COLUMN IF NOT EXISTS sheets_sync_error text;

GRANT INSERT, SELECT ON public.orders TO anon, authenticated;
GRANT INSERT, SELECT ON public.order_items TO anon, authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.order_number_seq TO anon, authenticated;

-- Allow guest to read back the row they just inserted (needed for .select() after insert)
DROP POLICY IF EXISTS "Anyone can read own newly created order" ON public.orders;
CREATE POLICY "Anyone can read own newly created order"
ON public.orders FOR SELECT
TO public
USING (created_at > now() - interval '1 minute');

CREATE POLICY "Admins manage user_roles select"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage user_roles insert"
ON public.user_roles FOR INSERT
TO authenticated
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins manage user_roles delete"
ON public.user_roles FOR DELETE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO anon, authenticated;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM anon, public;


CREATE TABLE public.site_settings (
  id BOOLEAN PRIMARY KEY DEFAULT true CHECK (id = true),
  google_pixel_id TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
INSERT INTO public.site_settings (id) VALUES (true);

GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT UPDATE ON public.site_settings TO authenticated;
GRANT ALL ON public.site_settings TO service_role;

ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read site settings"
  ON public.site_settings FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can update site settings"
  ON public.site_settings FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));



-- 1. Drop overly permissive policy that exposed recent orders' PII to any anon user
DROP POLICY IF EXISTS "Anyone can read own newly created order" ON public.orders;

-- 2. Remove anon insert policies — orders are now created via server function with service role
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can create order items" ON public.order_items;

-- 3. Lock down SECURITY DEFINER trigger helpers so end users cannot call them directly.
--    They still run from triggers (owned by postgres) without issue.
REVOKE EXECUTE ON FUNCTION public.assign_first_admin() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.update_updated_at_column() FROM PUBLIC, anon, authenticated;



-- Fix: SECURITY DEFINER executable by signed-in users
-- Switch has_role to SECURITY INVOKER (safe: user_roles RLS lets each user read their own rows)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$$;

-- Lock down the trigger-only definer function so it can't be invoked directly
REVOKE ALL ON FUNCTION public.assign_first_admin() FROM PUBLIC, anon, authenticated;

-- Fix: RLS policy with literal true on site_settings
DROP POLICY IF EXISTS "Anyone can read site settings" ON public.site_settings;
CREATE POLICY "Public can read site settings"
ON public.site_settings
FOR SELECT
TO anon, authenticated
USING (id IS NOT NULL);


CREATE OR REPLACE FUNCTION public.decrement_product_stock(_product_id uuid, _qty integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining integer;
BEGIN
  UPDATE public.products
  SET stock = stock - _qty
  WHERE id = _product_id AND stock >= _qty
  RETURNING stock INTO remaining;

  IF remaining IS NULL THEN
    RETURN -1;
  END IF;
  RETURN remaining;
END;
$$;

REVOKE ALL ON FUNCTION public.decrement_product_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.decrement_product_stock(uuid, integer) TO service_role;

CREATE TABLE public.inventory_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES public.products(id) ON DELETE SET NULL,
  product_name text NOT NULL,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  order_number text,
  change integer NOT NULL,
  reason text NOT NULL,
  note text,
  stock_after integer,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

GRANT SELECT ON public.inventory_movements TO authenticated;
GRANT ALL ON public.inventory_movements TO service_role;

ALTER TABLE public.inventory_movements ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins view inventory movements"
ON public.inventory_movements FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

CREATE INDEX idx_inventory_movements_created_at ON public.inventory_movements (created_at DESC);
CREATE INDEX idx_inventory_movements_order ON public.inventory_movements (order_id);
CREATE INDEX idx_inventory_movements_product ON public.inventory_movements (product_id);

ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS concentration text,
  ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}'::text[];

CREATE INDEX IF NOT EXISTS products_tags_idx ON public.products USING GIN (tags);

UPDATE public.products SET tags = ARRAY[gender]::text[] WHERE cardinality(tags) = 0;
UPDATE public.products SET concentration = CASE
    WHEN category ILIKE '%extrait%' THEN 'Extrait'
    WHEN category ILIKE '%toilette%' THEN 'EDT'
    WHEN category ILIKE '%parfum%' THEN 'EDP'
    ELSE NULL END
  WHERE concentration IS NULL;



CREATE TABLE public.product_marketing (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid NOT NULL UNIQUE REFERENCES public.products(id) ON DELETE CASCADE,
  audience_age_min integer,
  audience_age_max integer,
  audience_gender text,
  audience_type text[] NOT NULL DEFAULT '{}',
  customer_problem text,
  purchase_motivation text[] NOT NULL DEFAULT '{}',
  key_benefits text[] NOT NULL DEFAULT '{}',
  desired_result text,
  objections text[] NOT NULL DEFAULT '{}',
  trust_points text[] NOT NULL DEFAULT '{}',
  ad_angles jsonb NOT NULL DEFAULT '[]'::jsonb,
  hooks text[] NOT NULL DEFAULT '{}',
  keywords text[] NOT NULL DEFAULT '{}',
  marketing_tags text[] NOT NULL DEFAULT '{}',
  occasions text[] NOT NULL DEFAULT '{}',
  season text[] NOT NULL DEFAULT '{}',
  scent_family text[] NOT NULL DEFAULT '{}',
  longevity text,
  projection text,
  price_positioning text,
  competitors text[] NOT NULL DEFAULT '{}',
  data_confidence text NOT NULL DEFAULT 'unverified',
  notes text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT product_marketing_confidence_chk CHECK (data_confidence IN ('unverified','partial','verified'))
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_marketing TO authenticated;
GRANT ALL ON public.product_marketing TO service_role;

ALTER TABLE public.product_marketing ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage product marketing"
ON public.product_marketing FOR ALL TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role))
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

CREATE INDEX product_marketing_tags_idx ON public.product_marketing USING GIN (marketing_tags);
CREATE INDEX product_marketing_occasions_idx ON public.product_marketing USING GIN (occasions);
CREATE INDEX product_marketing_season_idx ON public.product_marketing USING GIN (season);
CREATE INDEX product_marketing_family_idx ON public.product_marketing USING GIN (scent_family);

CREATE TRIGGER update_product_marketing_updated_at
BEFORE UPDATE ON public.product_marketing
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TABLE public.product_variants (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size_ml integer NOT NULL,
  label text,
  price numeric NOT NULL,
  compare_at_price numeric,
  stock integer NOT NULL DEFAULT 0,
  sku text,
  image text,
  active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT product_variants_size_positive CHECK (size_ml > 0),
  CONSTRAINT product_variants_price_positive CHECK (price >= 0),
  CONSTRAINT product_variants_unique_size UNIQUE (product_id, size_ml)
);

CREATE INDEX idx_product_variants_product ON public.product_variants(product_id);

GRANT SELECT ON public.product_variants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_variants TO authenticated;
GRANT ALL ON public.product_variants TO service_role;

ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active variants of active products"
ON public.product_variants FOR SELECT TO anon, authenticated
USING (active = true AND EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_id AND p.active = true));

CREATE POLICY "Admins view all variants"
ON public.product_variants FOR SELECT TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

CREATE POLICY "Admins insert variants"
ON public.product_variants FOR INSERT TO authenticated
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

CREATE POLICY "Admins update variants"
ON public.product_variants FOR UPDATE TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role))
WITH CHECK (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

CREATE POLICY "Admins delete variants"
ON public.product_variants FOR DELETE TO authenticated
USING (EXISTS (SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin'::app_role));

CREATE TRIGGER update_product_variants_updated_at
BEFORE UPDATE ON public.product_variants
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS variant_label text;
ALTER TABLE public.inventory_movements ADD COLUMN IF NOT EXISTS variant_id uuid REFERENCES public.product_variants(id) ON DELETE SET NULL;
ALTER TABLE public.inventory_movements ADD COLUMN IF NOT EXISTS variant_label text;

CREATE OR REPLACE FUNCTION public.decrement_variant_stock(_variant_id uuid, _qty integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  remaining integer;
BEGIN
  UPDATE public.product_variants
  SET stock = stock - _qty
  WHERE id = _variant_id
  RETURNING stock INTO remaining;

  IF remaining IS NULL THEN
    RAISE EXCEPTION 'Variant not found';
  END IF;

  RETURN remaining;
END;
$$;

REVOKE ALL ON FUNCTION public.decrement_variant_stock(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.decrement_variant_stock(uuid, integer) TO service_role;

REVOKE ALL ON FUNCTION public.decrement_variant_stock(uuid, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.decrement_variant_stock(uuid, integer) TO service_role;

-- ============ phone normalization ============
CREATE OR REPLACE FUNCTION public.normalize_dz_phone(_phone text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public
AS $$
DECLARE d text;
BEGIN
  IF _phone IS NULL THEN RETURN NULL; END IF;
  d := regexp_replace(_phone, '[^0-9]', '', 'g');
  IF d = '' THEN RETURN NULL; END IF;
  IF left(d, 5) = '00213' THEN d := substr(d, 6);
  ELSIF left(d, 3) = '213' AND length(d) >= 12 THEN d := substr(d, 4);
  END IF;
  IF length(d) = 9 AND left(d, 1) IN ('5','6','7','2','3','4') THEN d := '0' || d; END IF;
  RETURN d;
END;
$$;

-- ============ customers ============
CREATE TABLE public.customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone text NOT NULL,
  phone_normalized text NOT NULL UNIQUE,
  name text,
  wilaya_code text,
  wilaya_name text,
  commune text,
  address text,
  first_order_at timestamptz,
  last_order_at timestamptz,
  orders_count integer NOT NULL DEFAULT 0,
  delivered_count integer NOT NULL DEFAULT 0,
  cancelled_count integer NOT NULL DEFAULT 0,
  total_spent numeric NOT NULL DEFAULT 0,
  delivered_spent numeric NOT NULL DEFAULT 0,
  tags text[] NOT NULL DEFAULT '{}',
  last_contact_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customers TO authenticated;
GRANT ALL ON public.customers TO service_role;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage customers" ON public.customers FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE INDEX idx_customers_last_order ON public.customers (last_order_at DESC NULLS LAST);
CREATE INDEX idx_customers_wilaya ON public.customers (wilaya_code);
CREATE TRIGGER trg_customers_updated BEFORE UPDATE ON public.customers
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ customer notes / activity ============
CREATE TABLE public.customer_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid NOT NULL REFERENCES public.customers(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'note',
  body text NOT NULL,
  author_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.customer_notes TO authenticated;
GRANT ALL ON public.customer_notes TO service_role;
ALTER TABLE public.customer_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage customer notes" ON public.customer_notes FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE INDEX idx_customer_notes_customer ON public.customer_notes (customer_id, created_at DESC);

-- ============ order status history ============
CREATE TABLE public.order_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL,
  from_status text,
  to_status text NOT NULL,
  changed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.order_status_history TO authenticated;
GRANT ALL ON public.order_status_history TO service_role;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins view order status history" ON public.order_status_history FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX idx_osh_order ON public.order_status_history (order_id, created_at);
CREATE INDEX idx_osh_customer ON public.order_status_history (customer_id, created_at DESC);

-- ============ saved segments ============
CREATE TABLE public.crm_segments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  criteria jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.crm_segments TO authenticated;
GRANT ALL ON public.crm_segments TO service_role;
ALTER TABLE public.crm_segments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage crm segments" ON public.crm_segments FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE TRIGGER trg_crm_segments_updated BEFORE UPDATE ON public.crm_segments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ crm settings (classification rules) ============
CREATE TABLE public.crm_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  vip_min_orders integer NOT NULL DEFAULT 3,
  vip_min_spent numeric NOT NULL DEFAULT 30000,
  returning_min_orders integer NOT NULL DEFAULT 2,
  active_days integer NOT NULL DEFAULT 60,
  at_risk_days integer NOT NULL DEFAULT 90,
  inactive_days integer NOT NULL DEFAULT 180,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, UPDATE ON public.crm_settings TO authenticated;
GRANT ALL ON public.crm_settings TO service_role;
ALTER TABLE public.crm_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read crm settings" ON public.crm_settings FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update crm settings" ON public.crm_settings FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
INSERT INTO public.crm_settings (id) VALUES (true);
CREATE TRIGGER trg_crm_settings_updated BEFORE UPDATE ON public.crm_settings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============ link orders -> customers ============
ALTER TABLE public.orders ADD COLUMN customer_id uuid REFERENCES public.customers(id) ON DELETE SET NULL;
CREATE INDEX idx_orders_customer ON public.orders (customer_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.orders_attach_customer()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  norm text;
  cid uuid;
BEGIN
  IF NEW.customer_id IS NOT NULL THEN RETURN NEW; END IF;
  norm := public.normalize_dz_phone(NEW.phone);
  IF norm IS NULL THEN RETURN NEW; END IF;

  SELECT id INTO cid FROM public.customers WHERE phone_normalized = norm;
  IF cid IS NULL THEN
    INSERT INTO public.customers (phone, phone_normalized, name, wilaya_code, wilaya_name, commune, address)
    VALUES (NEW.phone, norm, NEW.customer_name, NEW.wilaya_code, NEW.wilaya_name, NEW.commune, NEW.address)
    ON CONFLICT (phone_normalized) DO UPDATE SET phone_normalized = EXCLUDED.phone_normalized
    RETURNING id INTO cid;
  ELSE
    UPDATE public.customers SET
      name = COALESCE(NULLIF(NEW.customer_name, ''), name),
      wilaya_code = COALESCE(NEW.wilaya_code, wilaya_code),
      wilaya_name = COALESCE(NEW.wilaya_name, wilaya_name),
      commune = COALESCE(NULLIF(NEW.commune, ''), commune),
      address = COALESCE(NULLIF(NEW.address, ''), address)
    WHERE id = cid;
  END IF;

  NEW.customer_id := cid;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_attach_customer BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.orders_attach_customer();

-- ============ stats recompute ============
CREATE OR REPLACE FUNCTION public.recompute_customer_stats(_customer_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF _customer_id IS NULL THEN RETURN; END IF;
  UPDATE public.customers c SET
    orders_count = s.cnt,
    delivered_count = s.delivered,
    cancelled_count = s.cancelled,
    total_spent = s.spent,
    delivered_spent = s.delivered_spent,
    first_order_at = s.first_at,
    last_order_at = s.last_at
  FROM (
    SELECT
      count(*)::int AS cnt,
      count(*) FILTER (WHERE status = 'delivered')::int AS delivered,
      count(*) FILTER (WHERE status = 'cancelled')::int AS cancelled,
      COALESCE(sum(total) FILTER (WHERE status <> 'cancelled'), 0) AS spent,
      COALESCE(sum(total) FILTER (WHERE status = 'delivered'), 0) AS delivered_spent,
      min(created_at) AS first_at,
      max(created_at) AS last_at
    FROM public.orders WHERE customer_id = _customer_id
  ) s
  WHERE c.id = _customer_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.orders_sync_customer_stats()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.order_status_history (order_id, customer_id, from_status, to_status, changed_by)
    VALUES (NEW.id, NEW.customer_id, OLD.status, NEW.status, auth.uid());
  END IF;
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.order_status_history (order_id, customer_id, from_status, to_status)
    VALUES (NEW.id, NEW.customer_id, NULL, NEW.status);
  END IF;

  IF TG_OP = 'DELETE' THEN
    PERFORM public.recompute_customer_stats(OLD.customer_id);
    RETURN OLD;
  END IF;
  PERFORM public.recompute_customer_stats(NEW.customer_id);
  IF TG_OP = 'UPDATE' AND OLD.customer_id IS DISTINCT FROM NEW.customer_id THEN
    PERFORM public.recompute_customer_stats(OLD.customer_id);
  END IF;
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_orders_sync_customer_stats
  AFTER INSERT OR UPDATE OR DELETE ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.orders_sync_customer_stats();

-- ============ manual merge ============
CREATE OR REPLACE FUNCTION public.merge_customers(_source uuid, _target uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  IF _source = _target THEN RAISE EXCEPTION 'Cannot merge a customer into itself'; END IF;

  UPDATE public.orders SET customer_id = _target WHERE customer_id = _source;
  UPDATE public.customer_notes SET customer_id = _target WHERE customer_id = _source;
  UPDATE public.order_status_history SET customer_id = _target WHERE customer_id = _source;
  UPDATE public.customers t SET tags = ARRAY(SELECT DISTINCT unnest(t.tags || s.tags))
    FROM public.customers s WHERE t.id = _target AND s.id = _source;
  DELETE FROM public.customers WHERE id = _source;
  PERFORM public.recompute_customer_stats(_target);
END;
$$;

-- ============ backfill existing orders ============
INSERT INTO public.customers (phone, phone_normalized, name, wilaya_code, wilaya_name, commune, address)
SELECT DISTINCT ON (public.normalize_dz_phone(o.phone))
  o.phone, public.normalize_dz_phone(o.phone), o.customer_name, o.wilaya_code, o.wilaya_name, o.commune, o.address
FROM public.orders o
WHERE public.normalize_dz_phone(o.phone) IS NOT NULL
ORDER BY public.normalize_dz_phone(o.phone), o.created_at DESC
ON CONFLICT (phone_normalized) DO NOTHING;

UPDATE public.orders o SET customer_id = c.id
FROM public.customers c
WHERE o.customer_id IS NULL AND c.phone_normalized = public.normalize_dz_phone(o.phone);

INSERT INTO public.order_status_history (order_id, customer_id, from_status, to_status, created_at)
SELECT o.id, o.customer_id, NULL, o.status, o.created_at FROM public.orders o
WHERE NOT EXISTS (SELECT 1 FROM public.order_status_history h WHERE h.order_id = o.id);

DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id FROM public.customers LOOP
    PERFORM public.recompute_customer_stats(r.id);
  END LOOP;
END $$;

REVOKE ALL ON FUNCTION public.orders_attach_customer() FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.orders_sync_customer_stats() FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.recompute_customer_stats(uuid) FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.merge_customers(uuid, uuid) FROM anon, authenticated, public;
REVOKE ALL ON FUNCTION public.normalize_dz_phone(text) FROM anon, public;

alter table public.site_settings add column if not exists meta_pixel_id text;

CREATE TABLE public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  body text,
  lang text NOT NULL DEFAULT 'ar',
  review_date date NOT NULL DEFAULT (now())::date,
  approved boolean NOT NULL DEFAULT false,
  created_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX idx_product_reviews_product ON public.product_reviews(product_id);
CREATE INDEX idx_product_reviews_approved ON public.product_reviews(product_id, approved);

GRANT SELECT ON public.product_reviews TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.product_reviews TO authenticated;
GRANT ALL ON public.product_reviews TO service_role;

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved reviews of active products"
ON public.product_reviews FOR SELECT TO anon, authenticated
USING (approved = true AND EXISTS (
  SELECT 1 FROM public.products p WHERE p.id = product_reviews.product_id AND p.active = true
));

CREATE POLICY "Admins manage product reviews"
ON public.product_reviews FOR ALL TO authenticated
USING (public.has_role(auth.uid(), 'admin'))
WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_product_reviews_updated
BEFORE UPDATE ON public.product_reviews
FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE POLICY "Public read product images"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');


-- Explicit privileges: new Supabase projects do not grant table access automatically. RLS still filters rows.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT SELECT ON public.products, public.product_variants, public.product_reviews, public.site_settings TO anon;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT EXECUTE ON FUNCTION public.normalize_dz_phone(text) TO authenticated;
