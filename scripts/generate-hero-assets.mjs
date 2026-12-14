/**
 * Copies the approved full-resolution hero into public/brand/hero.png.
 * Does not resize, crop, or re-encode — use your master PNG as-is.
 *
 * Usage: place file at public/brand/hero-source.png (or pass path), then npm run brand:hero
 */
import { copyFileSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dest = join(root, 'public/brand/hero.png')
const candidates = [
  join(root, 'public/brand/hero-source.png'),
  process.argv[2] ? join(process.cwd(), process.argv[2]) : null,
].filter(Boolean)

const src = candidates.find((p) => existsSync(p))
if (!src) {
  console.error(
    'Add your master hero as public/brand/hero-source.png (or: node scripts/generate-hero-assets.mjs <path-to.png>)',
  )
  process.exit(1)
}

copyFileSync(src, dest)
console.log(`Copied ${src} → ${dest} (unchanged pixels)`)