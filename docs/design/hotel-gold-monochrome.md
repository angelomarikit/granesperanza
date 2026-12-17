# Hotel workspace — monochromatic gold & white

Approved companion to [`brand-approved.md`](brand-approved.md) and [`division-operational-ui.md`](division-operational-ui.md).

## Intent

When staff work in **Hotel Main**, the entire workspace (sidebar, header, POS, PMS) reads as **logo gold on white** — no olive/green accents. Salon and reception keep the olive internal brand.

## Gold scale (monochrome)

| Token | Hex | Use |
|-------|-----|-----|
| `--hotel-surface` | `#FFFFFF` | Cards, sidebar on hotel |
| `--hotel-bg` | `#FDFBF7` | Page canvas |
| `--hotel-gold-light` | `#F5EFE6` | Subtle fills, selected tiles |
| `--hotel-gold-ring` | `#E8DCC8` | Tracks, dividers |
| `--hotel-border` | `#EBE3D6` | Borders |
| `--hotel-primary` | `#B69B72` | Primary actions, active nav, key numbers |
| `--hotel-primary-mid` | `#9D8460` | Hover |
| `--hotel-primary-deep` | `#7A6346` | Strong emphasis |
| `--hotel-text` | `#29241F` | Body (espresso, not green) |

Typography: **Playfair** for hotel screen titles; **Inter** + tabular nums for operations.

## Chrome rules

1. **Shell:** `data-workspace-theme="hotel"` on app root → maps `--color-primary` and legacy `--color-olive` to hotel gold.
2. **Module pages:** `data-hotel-ops` on page content; headers are **white cards** with gold accent stripe, not solid green/tan blocks.
3. **Controls:** `accent-color` = gold; focus rings use `--hotel-primary`.
4. **Room board status bands** keep soft hue shifts for occupied/reserved/etc. (safety); all **navigation and CTAs** stay gold/white only.

## POS layout (hotel)

- Banner: white card, gold title, gold cart total.
- Payment: segmented control — active segment gold fill, white label.
- Charge-to-room: gold-outline room chips on white.
- Primary CTA: solid gold, white label.