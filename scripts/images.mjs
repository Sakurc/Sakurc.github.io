// Image pipeline: crop + resize + WebP/AVIF for the two avatar artworks.
// Portrait (dark, red hat) is the main visual: 3:4 crop focused on the face.
// Pink cat-ear is the round medallion avatar: square crop on the face.
import sharp from 'sharp'
import { mkdirSync } from 'node:fs'

const SRC_PORTRAIT =
  '/home/hatch/workspace/user/files/260611FA-3D82-4795-B7E7-CE101E511375-photo-E9AB7B38-8615-4C37-804A-67AD7B3FAB98.jpg'
const SRC_PINK =
  '/home/hatch/workspace/user/files/880A30A8-84DD-4821-BAB0-300D9E679BA5-photo-44D0574E-F3CF-4E1F-8A0F-B55B99D2A927.jpg'
const OUT = new URL('../public/img/', import.meta.url).pathname
mkdirSync(OUT, { recursive: true })

// Portrait: source 750x750. Face sits centre-left, hat fills the top.
// Crop 562x750 (3:4) starting x=94 keeps face + hat drape + water drops.
const portrait = sharp(SRC_PORTRAIT).extract({ left: 94, top: 0, width: 562, height: 750 })
for (const w of [400, 562]) {
  await portrait
    .clone()
    .resize({ width: w })
    .webp({ quality: 80, effort: 6 })
    .toFile(`${OUT}portrait-${w}.webp`)
  await portrait
    .clone()
    .resize({ width: w })
    .avif({ quality: 62, effort: 6 })
    .toFile(`${OUT}portrait-${w}.avif`)
}

// Pink avatar: face is lower-centre; crop square around it, then 224/336.
const pink = sharp(SRC_PINK).extract({ left: 60, top: 90, width: 630, height: 630 })
for (const w of [224, 336]) {
  await pink
    .clone()
    .resize({ width: w })
    .webp({ quality: 82, effort: 6 })
    .toFile(`${OUT}avatar-${w}.webp`)
  await pink
    .clone()
    .resize({ width: w })
    .avif({ quality: 64, effort: 6 })
    .toFile(`${OUT}avatar-${w}.avif`)
}

// Open-graph image: portrait on washi ground, 1200x630.
const ogBase = await sharp({
  create: { width: 1200, height: 630, channels: 3, background: { r: 246, g: 241, b: 231 } },
})
  .composite([
    {
      input: await sharp(SRC_PORTRAIT)
        .extract({ left: 94, top: 0, width: 562, height: 750 })
        .resize({ height: 630 })
        .png()
        .toBuffer(),
      left: 728,
      top: 0,
    },
  ])
  .jpeg({ quality: 84 })
  .toFile(`${OUT}og.jpg`)

console.log('images done')
