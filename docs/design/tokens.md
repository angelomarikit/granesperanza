# Design tokens

Semantic **roles** only — no final brand palette until owner approval (`PROJECT_CONTRACT.md`).  
Interaction patterns: [`ux-spec.md`](ux-spec.md).

## Color roles (CSS variables)

| Token | Purpose |
|-------|---------|
| `--color-surface` | App background |
| `--color-surface-elevated` | Cards, sidebar |
| `--color-border` | Dividers, inputs |
| `--color-text` | Primary copy |
| `--color-text-muted` | Secondary copy |
| `--color-primary` | Primary actions (neutral slate-blue placeholder) |
| `--color-primary-foreground` | Text on primary |
| `--color-danger` | Errors, destructive |
| `--color-success` | Success states |
| `--color-warning` | Warnings |

## Typography

- **Sans:** system UI stack (see `src/index.css`)
- **Scale:** `text-xs` … `text-3xl` via Tailwind; page titles use `text-2xl font-semibold`

## Spacing & layout

- Shell sidebar width: `16rem` (`--sidebar-width`)
- Page padding: `1.5rem` (`p-6`)
- Content: full width on desktop (`max-w-full`), mobile stack

## Radius & elevation

- Controls: `rounded-lg`
- Cards: `rounded-xl` + `shadow-sm`
- Focus ring: `ring-2 ring-offset-2 ring-primary`

## Motion

- Transitions: `transition-colors duration-150` on interactive elements
- Respect `prefers-reduced-motion` (Phase 2 polish)

## Public shell (`data-theme="public"`)

| Token | Purpose |
|-------|---------|
| `--public-accent` | Primary CTA on dark backgrounds |
| `--public-accent-muted` | CTA hover |
| `--public-surface` | Deep background base |
| `--public-elevated` | Cards, frosted panels |
| `--public-border` | Dividers on dark |
| `--public-text` | Headings |
| `--public-text-muted` | Body secondary |

Form controls use `surface="inverse"` on `Input` / `Select`; buttons use `variant="public"`.

## Components

Implemented under `src/core/ui/` (including `Card`) and documented on `/internal/design-reference`.