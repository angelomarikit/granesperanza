import { existsSync, readdirSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

import sharp from 'sharp'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const pub = join(root, 'public/brand/experience')

/** Preferred hero frame per experience (falls back to largest file in folder). */
const preferredSource = {
  salon: '476357712_122217265106196221_2016445539706517944_n.jpg',
}

function imageFiles(dir) {
  return readdirSync(dir).filter((n) => /\.(jpe?g|png|webp)$/i.test(n) && !/^hero[.-]/i.test(n))
}

async function largestFile(dir) {
  let best = null
  let bestPixels = 0
  for (const name of imageFiles(dir)) {
    const meta = await sharp(join(dir, name)).metadata()
    const pixels = (meta.width ?? 0) * (meta.height ?? 0)
    if (pixels > bestPixels) {
      bestPixels = pixels
      best = name
    }
  }
  return best
}

async function buildHero(slug) {
  const dir = join(pub, slug)
  if (!existsSync(dir)) {
    console.warn(`skip ${slug}: no folder`)
    return
  }

  const manual = ['hero-source.jpg', 'hero-source.jpeg', 'hero-source.png'].find((n) =>
    existsSync(join(dir, n)),
  )
  const preferred = preferredSource[slug]
  const sourceName =
    manual ??
    (preferred && existsSync(join(dir, preferred))
      ? preferred
      : await largestFile(dir))

  if (!sourceName) {
    console.warn(`skip ${slug}: no images`)
    return
  }

  const srcPath = join(dir, sourceName)
  const base = sharp(srcPath).rotate()

  const widths = [1920, 2560]
  for (const width of widths) {
    await base
      .clone()
      .resize({ width, withoutEnlargement: false })
      .sharpen({ sigma: 0.6 })
      .webp({ quality: 90, effort: 4 })
      .toFile(join(dir, `hero-${width}.webp`))
  }

  await base
    .clone()
    .resize({ width: 2560, withoutEnlargement: false })
    .sharpen({ sigma: 0.6 })
    .jpeg({ quality: 92, mozjpeg: true })
    .toFile(join(dir, 'hero.jpg'))

  console.log(`${slug}: hero from ${sourceName}`)
}

for (const slug of ['salon', 'reception', 'hotel']) {
  await buildHero(slug)
}