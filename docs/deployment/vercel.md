# Vercel deployment

## Project settings

| Setting | Value |
|---------|--------|
| Framework | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm ci` |

`vercel.json` at repo root rewrites all paths to `index.html` for client-side routing.

## Environment variables

**Production & Preview**

| Variable | Required | Notes |
|----------|----------|--------|
| `VITE_SUPABASE_URL` | Yes | Project URL from Supabase |
| `VITE_SUPABASE_ANON_KEY` | Yes | Anon/public key only |

**Never** add `SUPABASE_SERVICE_ROLE_KEY` to Vercel for this SPA. Service role belongs on secure backends / Edge Functions only (future PayMongo).

## Supabase pairing

1. Apply migrations: `npm run db:push` (with owner approval on production).
2. Regenerate types: `npm run db:types`.
3. Enable Auth email provider in Supabase dashboard.
4. Add Vercel deployment URL to Supabase **Authentication → URL configuration** (site URL + redirect allow list).

## Preview deployments

Use a separate Supabase project for previews when possible; otherwise previews share production data (not recommended for QA with destructive tests).

## CI parity

GitHub Actions runs `npm run verify` (typecheck, lint, unit tests, build). Database pgTAP is optional job when Docker is enabled on the runner.