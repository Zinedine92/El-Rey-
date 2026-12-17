# El Rey: perfume store template

A sanitized copy of a perfume e-commerce storefront for Algeria (Arabic UI, wilaya checkout, cash on delivery), built with TanStack Start, React and Supabase.

## What is not included

- `.env` and any keys (see `.env.example`)
- Store data: no products, orders or customers
- Analytics and tag IDs (replaced with placeholders)

## Database

1. Create a new Supabase project.
2. Open the SQL editor and run `supabase/schema.sql` once.
3. Register the owner's account immediately: the first account created becomes admin.
4. Copy `.env.example` to `.env` and fill it in. Never commit `.env`.

## Make it yours

Edit `src/config/store.ts` (name, domain, contacts, WhatsApp, analytics ids), replace `src/assets/logo.webp` and `public/favicon.png`, and set colors in `src/styles.css`. Also update the domain in `public/robots.txt` and `public/llms.txt`, and review the page texts and product photos.

## Run

    npm install --legacy-peer-deps
    npm run dev
