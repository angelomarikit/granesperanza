import sharp from 'sharp'
import { existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const src = join(root, 'public/brand/logo-source.jpg')

if (!existsSync(src)) {
  console.error('Add public/brand/logo-source.jpg (gold logo on white), then npm run brand:logo')
  process.exit(1)
}

const { data, info } = await sharp(src).ensureAlpha().raw().toBuffer({ resolveWithObject: true })

for (let i = 0; i < data.length; i += 4) {
  const r = data[i]
  const g = data[i + 1]
  const b = data[i + 2]
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
  if (lum > 228 && max - min < 32) data[i + 3] = 0
  else if (lum > 248) data[i + 3] = 0
}

const trimmed = sharp(data, {
  raw: { width: info.width, height: info.height, channels: 4 },
}).trim({ threshold: 10 })

await trimmed.clone().png({ compressionLevel: 9 }).toFile(join(root, 'public/brand/logo.png'))
await trimmed.clone().webp({ quality: 92, alphaQuality: 100 }).toFile(join(root, 'public/brand/logo.webp'))
await trimmed.clone().resize(64, 64).png().toFile(join(root, 'public/brand/logo-icon.png'))

console.log('Wrote transparent logo.png, logo.webp, logo-icon.png')