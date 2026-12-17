# UI/UX specification

Companion to [`tokens.md`](tokens.md) and [`brand-approved.md`](brand-approved.md). Owner reference mockups define olive / ivory / espresso palette.

## Experience model

| Surface | Audience | Tone |
|---------|----------|------|
| **Public** (`data-theme="public"`) | Guests | Dark hospitality shell, light copy on deep slate, accent for CTAs |
| **Internal** | Staff | Light workspace, full-width content, dense tables |
| **Auth** | Staff login | Bridges public brand + internal form controls |

Tagline on public: **Book · Celebrate · Stay** — three journeys, never merged into one form.

## Layout

### Internal shell

- **≥ md:** Fixed sidebar `16rem`, header with workspace switcher + sign out.
- **< md:** Sidebar in **drawer** (hamburger); focus trapped while open; `Escape` closes.
- Main content: `p-4 sm:p-6`, no artificial `max-w` on operational pages.
- Tables: horizontal scroll inside `DataTable` wrapper when needed.

### Public

- Max width `6xl` marketing; booking forms `max-w-xl`.
- Journey cards: equal height, clear primary line + CTA.
- Form panel: frosted card (`border-white/10`, `bg-white/5`).

## Navigation

- Sidebar items **capability-filtered** (see Phase 7).
- Active route: filled slate background (internal).
- Public header: logo block + staff login only.

## Component patterns

| Pattern | Use |
|---------|-----|
| `PageHeader` | Title, description, optional actions — every internal page |
| `Card` | KPIs, grouped settings, filter bars |
| `Input` / `Select` `surface="inverse"` | Public booking on dark background |
| `Button` `variant="public"` | Primary CTA on public dark surfaces |
| `EmptyState` / `LoadingState` / `ErrorState` | No blank screens |
| `Toast` | Confirm saves, non-blocking errors |

## Screen states (checklist)

Every new screen must handle:

1. **Loading** — skeleton or `LoadingState`
2. **Empty** — explain why + next action
3. **Error** — message + retry when applicable
4. **Success** — toast or inline confirmation
5. **Unauthorized** — capability message, not silent empty tables

## Accessibility

- Visible focus rings on all interactive elements (`focus-visible:ring-2`).
- Form labels always associated (`htmlFor` / `id`).
- Drawer: `aria-expanded`, `aria-label` on menu button.
- Skip link on internal shell: jump to `#main-content`.
- Respect `prefers-reduced-motion` (global in `index.css`).

## Responsive breakpoints

Tailwind defaults: prioritize **mobile-first** for public booking; internal usable at `360px` width minimum.

## Division-specific modules

POS, hotel PMS, salon appointments, and reception events use **division operational profiles** — same components, different framing and primary actions. See [`division-operational-ui.md`](division-operational-ui.md). Do not ship one generic layout for all divisions when a profile exists.

## Review

New pages: compare to `/internal/design-reference` before merge. No new color hex outside token roles without ADR.