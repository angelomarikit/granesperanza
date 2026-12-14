# Approved brand (reference mockups)

Owner-provided UI references (Dec 2025) govern public and internal surfaces.

## Palette

| Role | Hex | Usage |
|------|-----|--------|
| Olive | `#65734D` | Primary actions, active nav |
| Espresso | `#29241F` | Headings, footer, table headers |
| Champagne | `#B69B72` | Accents, chart fills |
| Ivory | `#F7F6F2` | Page background |
| White | `#FFFFFF` | Cards, sidebar |
| Border | `#E4E2DD` | Dividers, inputs |

## Typography

- **Public headings:** Playfair Display (Google Fonts)
- **UI / body:** Inter (Google Fonts)

## Layout

- Sidebar: `240px` expanded, collapsible to icon rail
- Content padding: `24px`
- Control radius: `10px` (`rounded-[10px]`)

## Assets

- `public/brand/hero.png` — **canonical public hero** (`2172×724`, full frame, no crop; replace file in place to update)
- `public/brand/logo.png` / `logo.webp` — transparent gold wordmark (no white fill; sits on ivory/espresso)
- `public/brand/logo-source.jpg` — master for `npm run brand:logo`
- `public/brand/exterior/*` — landing exterior gallery (JPEG + WebP)

## Public contact (guest site)

- Phone: **0970 356 1315** (`tel:+639703561315`)
- Maps: https://maps.app.goo.gl/WGA46GEcMve73ae27
- Facebook: https://www.facebook.com/granesperanzahotel
- Config: `src/public/content/public-contact.ts`
- `public/brand/hero.jpg` — legacy fallback (optional)
- `public/brand/showcase.mp4` — editorial landing video (720p portrait)
- `public/brand/showcase-poster.webp` — frame at 2s for video poster

Division mockups (salon POS, reception events, hotel, owner) guide density and component placement; data comes from existing Supabase RPCs unless noted as unavailable on screen.