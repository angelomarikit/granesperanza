/**
 * Reads CLINIC sheet from owner pricelist xlsx → catalog TS + SQL migration snippet.
 * Usage: node scripts/generate-salon-pricelist.mjs [path-to-xlsx]
 */
import { execSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')
const xlsxPath =
  process.argv[2] ??
  'C:\\Users\\Angelo\\Downloads\\GRAN ESPERANZA - PRICELIST & SERVICES.xlsx'

const raw = execSync(
  `npx --yes xlsx-cli -j -s CLINIC "${xlsxPath.replace(/"/g, '\\"')}"`,
  { cwd: root, encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
)
const rows = JSON.parse(raw.trim())

const FOLLOW_ON = new Set([
  '3+1 session treatments',
  '3+3 session treatments',
  '3+3 session treatments ',
  '32 session treatments',
  '38 session treatments',
  '5+5 session treatments',
  '12 drip + 25 session treatments',
  '10 drip +20 session treatments',
  '10 drip +25 session treatments',
  '25 session treatments:',
  '50 session treatments:',
])

const SECTION_ONLY = new Set([
  'your perfect choice',
  'face, underarm & body',
  'gluta drip treatment',
  'hair packages',
  'other services :',
  'classic set',
  'volume set',
  'full set ( doll eye )',
])

function slugSku(name) {
  const base = name
    .replace(/\[NEW\]\s*/gi, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toUpperCase()
  const trimmed = base.length > 44 ? base.slice(0, 44) : base
  return `SAL-${trimmed}`
}

function usedSku(base, seen) {
  let sku = base
  let n = 2
  while (seen.has(sku)) {
    sku = `${base}-${n}`
    n++
  }
  seen.add(sku)
  return sku
}

function durationFor(name, unit, ctx) {
  const u = (unit ?? '').toLowerCase()
  const n = name.toLowerCase()
  if (ctx.lashSet || n.includes('lash')) {
    if (n.includes('retouch') || n.includes('removal')) return 30
    return 90
  }
  if (ctx.hair) return 120
  if (u.includes('package') || n.includes('package')) return 120
  if (n.includes('drip')) return 60
  return 60
}

function isPackageUnit(unit) {
  return (unit ?? '').toLowerCase().includes('package')
}

function normalizeName(s) {
  return s.replace(/\[NEW\]\s*/gi, '').replace(/\s+/g, ' ').trim()
}

function titleCase(s) {
  return s
    .toLowerCase()
    .replace(/\b([a-z])(\w*)/g, (_, a, rest) => a.toUpperCase() + rest)
    .replace(/\bCo2\b/g, 'CO2')
    .replace(/\bHifu\b/g, 'HIFU')
    .replace(/\bVip\b/g, 'VIP')
}

function parseRows() {
  /** @type {{ sku: string, name: string, priceMinor: number, durationMinutes: number }[]} */
  const items = []
  const seenSku = new Set()
  const ctx = { lashSet: null, hair: false, packageParent: null, otherLashServices: false }

  for (const row of rows) {
    const name = normalizeName(row.__EMPTY ?? '')
    const priceMajor = row.__EMPTY_1
    const unit = row.__EMPTY_2 ?? ''

    if (!name || name.startsWith('_'.repeat(10))) continue
    if (name.toUpperCase() === 'CLINIC') continue
    if (name.toLowerCase().includes('package and pricelist')) continue

    const lower = name.toLowerCase()

    if (priceMajor == null || priceMajor === '') {
      if (lower === 'your perfect choice') {
        ctx.packageParent = null
        ctx.lashSet = null
        ctx.hair = false
      } else if (lower === 'face, underarm & body') {
        ctx.packageParent = null
        ctx.lashSet = null
        ctx.hair = false
      } else if (lower === 'gluta drip treatment') {
        ctx.packageParent = null
        ctx.lashSet = null
        ctx.hair = false
      } else if (lower.startsWith('hair packages')) {
        ctx.hair = true
        ctx.lashSet = null
        ctx.packageParent = null
      } else if (lower === 'classic set') {
        ctx.lashSet = 'Classic Set'
        ctx.hair = false
        ctx.packageParent = null
      } else if (lower === 'volume set') {
        ctx.lashSet = 'Volume Set'
        ctx.hair = false
        ctx.packageParent = null
      } else if (lower.startsWith('full set')) {
        ctx.lashSet = 'Full Set (Doll Eye)'
        ctx.hair = false
        ctx.packageParent = null
        ctx.otherLashServices = false
      } else if (lower === 'other services :') {
        ctx.lashSet = null
        ctx.otherLashServices = true
        ctx.packageParent = null
      } else if (SECTION_ONLY.has(lower)) {
        ctx.packageParent = null
      }
      continue
    }

    const priceMinor = Math.round(Number(priceMajor) * 100)
    if (!Number.isFinite(priceMinor) || priceMinor < 0) continue

    let displayName = name
    if (lower === 'starting price' || lower === ' starting price ') continue

    if (ctx.otherLashServices) {
      displayName = normalizeName(name)
      ctx.packageParent = null
    } else if (ctx.lashSet) {
      const style = name.trim()
      displayName = `${ctx.lashSet} — ${style.charAt(0).toUpperCase()}${style.slice(1).trim()}`
      ctx.packageParent = null
    } else if (isPackageUnit(unit)) {
      if (lower === '25 session treatments:' || lower === '50 session treatments:') {
        displayName = `Your Perfect Choice — ${name.replace(/:$/, '')} (Package)`
      } else {
        displayName = `${name} — Package`
      }
      ctx.packageParent = name.replace(/:$/, '').trim()
      if (lower !== '25 session treatments:' && lower !== '50 session treatments:') {
        ctx.packageParent = name.replace(/\[NEW\]\s*/i, '').trim()
      }
    } else if (ctx.packageParent && [...FOLLOW_ON].some((f) => normalizeName(f) === lower)) {
      const parent = ctx.packageParent.replace(/:$/, '')
      const parentClean = parent.startsWith('Your Perfect Choice')
        ? `Your Perfect Choice — ${parent}`
        : parent.replace(/\[NEW\]\s*/i, '').trim()
      displayName = `${parentClean} — Per session`
      ctx.packageParent = null
    } else if (ctx.packageParent && parentLooksLikePackage(ctx.packageParent)) {
      displayName = `${ctx.packageParent.replace(/\[NEW\]\s*/i, '').trim()} — Per session`
      ctx.packageParent = null
    } else {
      displayName = name.replace(/\[NEW\]\s*/i, '').trim()
      ctx.packageParent = null
    }

    displayName = titleCase(normalizeName(displayName))
    const sku = usedSku(slugSku(displayName), seenSku)
    const durationMinutes = durationFor(displayName, unit, ctx)

    items.push({ sku, name: displayName, priceMinor, durationMinutes })
  }

  return items
}

function parentLooksLikePackage(parent) {
  return !parent.toLowerCase().includes('session treatments')
}

function toTs(items) {
  const lines = items.map(
    (i) =>
      `  { sku: ${JSON.stringify(i.sku)}, name: ${JSON.stringify(i.name)}, priceMinor: ${i.priceMinor}, durationMinutes: ${i.durationMinutes} },`,
  )
  return `/** Generated from CLINIC sheet — run \`node scripts/generate-salon-pricelist.mjs\` to refresh. */
export type SalonPricelistItem = {
  sku: string
  name: string
  priceMinor: number
  durationMinutes: number
}

/** Pending owner prices (not in v1): Lipo Cavitation, Slimming Ion, Slimming Bed, Acne Laser, Diamond Peel, Bleaching Mask, Bleaching Scrub, Galvanic, LED Face Mask */
export const SALON_PRICELIST_PENDING_SKUS = [
  'SAL-LIPO-CAVITATION',
  'SAL-SLIMMING-ION',
  'SAL-SLIMMING-BED',
  'SAL-ACNE-LASER',
  'SAL-DIAMOND-PEEL',
  'SAL-BLEACHING-MASK',
  'SAL-BLEACHING-SCRUB',
  'SAL-GALVANIC',
  'SAL-LED-FACE-MASK',
] as const

export const SALON_PRICELIST_CATALOG: SalonPricelistItem[] = [
${lines.join('\n')}
]
`
}

function sqlEscape(s) {
  return s.replace(/'/g, "''")
}

function toMigration(items) {
  const valueRows = items
    .map(
      (i) =>
        `  ('${sqlEscape(i.sku)}', '${sqlEscape(i.name)}', ${i.priceMinor}, ${i.durationMinutes})`,
    )
    .join(',\n')

  return `-- M27: Salon & Wellness pricelist (CLINIC sheet) for salon_main + salon_sm

insert into public.catalog_items (
  organization_id,
  business_id,
  branch_id,
  sku,
  name,
  item_type,
  unit_price_minor,
  track_inventory,
  duration_minutes,
  bookable_online,
  is_active
)
select
  b.organization_id,
  b.business_id,
  b.id,
  v.sku,
  v.name,
  'service',
  v.price_minor,
  false,
  v.duration_minutes,
  true,
  true
from public.branches b
cross join (
  values
${valueRows}
) as v(sku, name, price_minor, duration_minutes)
where b.code in ('salon_main', 'salon_sm')
on conflict (branch_id, sku) do update set
  name = excluded.name,
  unit_price_minor = excluded.unit_price_minor,
  duration_minutes = excluded.duration_minutes,
  bookable_online = excluded.bookable_online,
  is_active = excluded.is_active,
  item_type = excluded.item_type,
  track_inventory = excluded.track_inventory;
`
}

const items = parseRows()
console.log(`Parsed ${items.length} catalog items`)

mkdirSync(join(root, 'src/domains/salon/data'), { recursive: true })
writeFileSync(join(root, 'src/domains/salon/data/salon-pricelist-catalog.ts'), toTs(items))
writeFileSync(
  join(root, 'supabase/migrations/20251221110000_m27_salon_pricelist_seed.sql'),
  toMigration(items),
)

console.log('Wrote salon-pricelist-catalog.ts and m27 migration')