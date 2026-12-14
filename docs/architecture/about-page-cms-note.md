# About page CMS (follow-up)

The About Us page (`/about`) ships with approved copy in `src/public/components/about/AboutSections.tsx` and assets under `public/brand/about/`.

There is **no** Supabase website CMS table in the current schema. Per architecture guardrails, a new `website_pages` / CMS migration requires owner-approved design and RLS review before implementation.

**Recommended next slice:** single `public_site_content` table keyed by `page_slug` + `section_key`, JSON `content` column, `status` draft|published, RLS public read published only, admin write via existing owner capabilities.

Until then, editors update copy in the React sections file or run a future admin UI against that table.