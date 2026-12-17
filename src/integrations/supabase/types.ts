export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      crm_segments: {
        Row: {
          created_at: string
          created_by: string | null
          criteria: NonNullable<Json>
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          criteria?: NonNullable<Json>
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          criteria?: NonNullable<Json>
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      crm_settings: {
        Row: {
          active_days: number
          at_risk_days: number
          id: boolean
          inactive_days: number
          returning_min_orders: number
          updated_at: string
          vip_min_orders: number
          vip_min_spent: number
        }
        ComputedFields: never
        Insert: {
          active_days?: number
          at_risk_days?: number
          id?: boolean
          inactive_days?: number
          returning_min_orders?: number
          updated_at?: string
          vip_min_orders?: number
          vip_min_spent?: number
        }
        Update: {
          active_days?: number
          at_risk_days?: number
          id?: boolean
          inactive_days?: number
          returning_min_orders?: number
          updated_at?: string
          vip_min_orders?: number
          vip_min_spent?: number
        }
        Relationships: []
      }
      customer_notes: {
        Row: {
          author_id: string | null
          body: string
          created_at: string
          customer_id: string
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          author_id?: string | null
          body: string
          created_at?: string
          customer_id: string
          id?: string
          kind?: string
        }
        Update: {
          author_id?: string | null
          body?: string
          created_at?: string
          customer_id?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_notes_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address: string | null
          cancelled_count: number
          commune: string | null
          created_at: string
          delivered_count: number
          delivered_spent: number
          first_order_at: string | null
          id: string
          last_contact_at: string | null
          last_order_at: string | null
          name: string | null
          orders_count: number
          phone: string
          phone_normalized: string
          tags: string[]
          total_spent: number
          updated_at: string
          wilaya_code: string | null
          wilaya_name: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          cancelled_count?: number
          commune?: string | null
          created_at?: string
          delivered_count?: number
          delivered_spent?: number
          first_order_at?: string | null
          id?: string
          last_contact_at?: string | null
          last_order_at?: string | null
          name?: string | null
          orders_count?: number
          phone: string
          phone_normalized: string
          tags?: string[]
          total_spent?: number
          updated_at?: string
          wilaya_code?: string | null
          wilaya_name?: string | null
        }
        Update: {
          address?: string | null
          cancelled_count?: number
          commune?: string | null
          created_at?: string
          delivered_count?: number
          delivered_spent?: number
          first_order_at?: string | null
          id?: string
          last_contact_at?: string | null
          last_order_at?: string | null
          name?: string | null
          orders_count?: number
          phone?: string
          phone_normalized?: string
          tags?: string[]
          total_spent?: number
          updated_at?: string
          wilaya_code?: string | null
          wilaya_name?: string | null
        }
        Relationships: []
      }
      inventory_movements: {
        Row: {
          change: number
          created_at: string
          id: string
          note: string | null
          order_id: string | null
          order_number: string | null
          product_id: string | null
          product_name: string
          reason: string
          stock_after: number | null
          variant_id: string | null
          variant_label: string | null
        }
        ComputedFields: never
        Insert: {
          change: number
          created_at?: string
          id?: string
          note?: string | null
          order_id?: string | null
          order_number?: string | null
          product_id?: string | null
          product_name: string
          reason: string
          stock_after?: number | null
          variant_id?: string | null
          variant_label?: string | null
        }
        Update: {
          change?: number
          created_at?: string
          id?: string
          note?: string | null
          order_id?: string | null
          order_number?: string | null
          product_id?: string | null
          product_name?: string
          reason?: string
          stock_after?: number | null
          variant_id?: string | null
          variant_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_movements_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "inventory_movements_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total: number
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          size_ml: number | null
          unit_price: number
          variant_id: string | null
          variant_label: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total: number
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          size_ml?: number | null
          unit_price: number
          variant_id?: string | null
          variant_label?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: number
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          size_ml?: number | null
          unit_price?: number
          variant_id?: string | null
          variant_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_variant_id_fkey"
            columns: ["variant_id"]
            isOneToOne: false
            referencedRelation: "product_variants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_by: string | null
          created_at: string
          customer_id: string | null
          from_status: string | null
          id: string
          order_id: string
          to_status: string
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          created_at?: string
          customer_id?: string | null
          from_status?: string | null
          id?: string
          order_id: string
          to_status: string
        }
        Update: {
          changed_by?: string | null
          created_at?: string
          customer_id?: string | null
          from_status?: string | null
          id?: string
          order_id?: string
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string | null
          commune: string
          created_at: string
          customer_id: string | null
          customer_name: string
          id: string
          notes: string | null
          order_number: string
          phone: string
          sheets_sync_error: string | null
          sheets_synced_at: string | null
          shipping_cost: number
          shipping_method: string
          status: string
          subtotal: number
          synced_to_sheets: boolean
          total: number
          updated_at: string
          wilaya_code: string
          wilaya_name: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          commune: string
          created_at?: string
          customer_id?: string | null
          customer_name: string
          id?: string
          notes?: string | null
          order_number?: string
          phone: string
          sheets_sync_error?: string | null
          sheets_synced_at?: string | null
          shipping_cost?: number
          shipping_method?: string
          status?: string
          subtotal?: number
          synced_to_sheets?: boolean
          total?: number
          updated_at?: string
          wilaya_code: string
          wilaya_name: string
        }
        Update: {
          address?: string | null
          commune?: string
          created_at?: string
          customer_id?: string | null
          customer_name?: string
          id?: string
          notes?: string | null
          order_number?: string
          phone?: string
          sheets_sync_error?: string | null
          sheets_synced_at?: string | null
          shipping_cost?: number
          shipping_method?: string
          status?: string
          subtotal?: number
          synced_to_sheets?: boolean
          total?: number
          updated_at?: string
          wilaya_code?: string
          wilaya_name?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      product_marketing: {
        Row: {
          ad_angles: NonNullable<Json>
          audience_age_max: number | null
          audience_age_min: number | null
          audience_gender: string | null
          audience_type: string[]
          competitors: string[]
          created_at: string
          customer_problem: string | null
          data_confidence: string
          desired_result: string | null
          hooks: string[]
          id: string
          key_benefits: string[]
          keywords: string[]
          longevity: string | null
          marketing_tags: string[]
          notes: string | null
          objections: string[]
          occasions: string[]
          price_positioning: string | null
          product_id: string
          projection: string | null
          purchase_motivation: string[]
          scent_family: string[]
          season: string[]
          trust_points: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          ad_angles?: NonNullable<Json>
          audience_age_max?: number | null
          audience_age_min?: number | null
          audience_gender?: string | null
          audience_type?: string[]
          competitors?: string[]
          created_at?: string
          customer_problem?: string | null
          data_confidence?: string
          desired_result?: string | null
          hooks?: string[]
          id?: string
          key_benefits?: string[]
          keywords?: string[]
          longevity?: string | null
          marketing_tags?: string[]
          notes?: string | null
          objections?: string[]
          occasions?: string[]
          price_positioning?: string | null
          product_id: string
          projection?: string | null
          purchase_motivation?: string[]
          scent_family?: string[]
          season?: string[]
          trust_points?: string[]
          updated_at?: string
        }
        Update: {
          ad_angles?: NonNullable<Json>
          audience_age_max?: number | null
          audience_age_min?: number | null
          audience_gender?: string | null
          audience_type?: string[]
          competitors?: string[]
          created_at?: string
          customer_problem?: string | null
          data_confidence?: string
          desired_result?: string | null
          hooks?: string[]
          id?: string
          key_benefits?: string[]
          keywords?: string[]
          longevity?: string | null
          marketing_tags?: string[]
          notes?: string | null
          objections?: string[]
          occasions?: string[]
          price_positioning?: string | null
          product_id?: string
          projection?: string | null
          purchase_motivation?: string[]
          scent_family?: string[]
          season?: string[]
          trust_points?: string[]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_marketing_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_reviews: {
        Row: {
          approved: boolean
          author_name: string
          body: string | null
          created_at: string
          created_by: string | null
          id: string
          lang: string
          product_id: string
          rating: number
          review_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          approved?: boolean
          author_name: string
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          lang?: string
          product_id: string
          rating: number
          review_date?: string
          updated_at?: string
        }
        Update: {
          approved?: boolean
          author_name?: string
          body?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          lang?: string
          product_id?: string
          rating?: number
          review_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_reviews_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          active: boolean
          compare_at_price: number | null
          created_at: string
          id: string
          image: string | null
          label: string | null
          price: number
          product_id: string
          size_ml: number
          sku: string | null
          sort_order: number
          stock: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          compare_at_price?: number | null
          created_at?: string
          id?: string
          image?: string | null
          label?: string | null
          price: number
          product_id: string
          size_ml: number
          sku?: string | null
          sort_order?: number
          stock?: number
          updated_at?: string
        }
        Update: {
          active?: boolean
          compare_at_price?: number | null
          created_at?: string
          id?: string
          image?: string | null
          label?: string | null
          price?: number
          product_id?: string
          size_ml?: number
          sku?: string | null
          sort_order?: number
          stock?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          active: boolean
          brand: string | null
          category: string | null
          compare_at_price: number | null
          concentration: string | null
          created_at: string
          description_ar: string | null
          description_en: string | null
          description_fr: string | null
          featured: boolean
          gender: string
          id: string
          images: string[]
          name_ar: string
          name_en: string
          name_fr: string
          notes_base: string[] | null
          notes_heart: string[] | null
          notes_top: string[] | null
          price: number
          size_ml: number | null
          slug: string
          stock: number
          tags: string[]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          brand?: string | null
          category?: string | null
          compare_at_price?: number | null
          concentration?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          description_fr?: string | null
          featured?: boolean
          gender?: string
          id?: string
          images?: string[]
          name_ar: string
          name_en: string
          name_fr: string
          notes_base?: string[] | null
          notes_heart?: string[] | null
          notes_top?: string[] | null
          price: number
          size_ml?: number | null
          slug: string
          stock?: number
          tags?: string[]
          updated_at?: string
        }
        Update: {
          active?: boolean
          brand?: string | null
          category?: string | null
          compare_at_price?: number | null
          concentration?: string | null
          created_at?: string
          description_ar?: string | null
          description_en?: string | null
          description_fr?: string | null
          featured?: boolean
          gender?: string
          id?: string
          images?: string[]
          name_ar?: string
          name_en?: string
          name_fr?: string
          notes_base?: string[] | null
          notes_heart?: string[] | null
          notes_top?: string[] | null
          price?: number
          size_ml?: number | null
          slug?: string
          stock?: number
          tags?: string[]
          updated_at?: string
        }
        Relationships: []
      }
      site_settings: {
        Row: {
          google_pixel_id: string | null
          id: boolean
          meta_pixel_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          google_pixel_id?: string | null
          id?: boolean
          meta_pixel_id?: string | null
          updated_at?: string
        }
        Update: {
          google_pixel_id?: string | null
          id?: boolean
          meta_pixel_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      decrement_product_stock: {
        Args: { _product_id: string; _qty: number }
        Returns: number
      }
      decrement_variant_stock: {
        Args: { _qty: number; _variant_id: string }
        Returns: number
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      merge_customers: {
        Args: { _source: string; _target: string }
        Returns: undefined
      }
      normalize_dz_phone: { Args: { _phone: string }; Returns: string }
      recompute_customer_stats: {
        Args: { _customer_id: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "user"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "user"],
    },
  },
} as const
