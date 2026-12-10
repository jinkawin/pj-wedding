// Makes the envelope's seal image from the full-size artwork: crops to the wax, squares it and shrinks it to a small
// WebP, since images are served unoptimized and the seal shows on the first screen. Rerun after replacing the artwork:
//   node scripts/wax-seal.mjs
// sharp comes with Next.js.
import path from 'node:path'
import sharp from 'sharp'

const SOURCE = path.resolve(import.meta.dirname, '../public/wax-seal.png')
const OUTPUT = path.resolve(import.meta.dirname, '../public/wax-seal.webp')
/** Three times the largest seal on screen (124px), for sharp phone screens. */
const SIZE = 384

/** Room around the solid wax for its soft, half-transparent edge, as a share of the wax's width. */
const MARGIN = 0.03

/**
 * The square around the wax, centred on its solid part, found from the alpha channel: the transparent pixels still
 * hold a backdrop's colour, so trimming by colour finds nothing.
 */
const waxSquare = async () => {
  const { data, info } = await sharp(SOURCE).extractChannel(3).raw().toBuffer({ resolveWithObject: true })
  let [left, top, right, bottom] = [info.width, info.height, 0, 0]
  for (let index = 0; index < data.length; index++) {
    if (data[index] < 128) continue
    const [x, y] = [index % info.width, Math.floor(index / info.width)]
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  const side = Math.min(Math.round((Math.max(right - left, bottom - top) + 1) * (1 + 2 * MARGIN)), info.width, info.height)
  const clamp = (start, limit) => Math.max(0, Math.min(start, limit - side))

  return {
    left: clamp(Math.round((left + right + 1 - side) / 2), info.width),
    top: clamp(Math.round((top + bottom + 1 - side) / 2), info.height),
    width: side,
    height: side,
  }
}

const square = await waxSquare()

await sharp(SOURCE)
  .extract(square)
  .resize(SIZE, SIZE)
  .webp({ quality: 86, alphaQuality: 100 })
  .toFile(OUTPUT)

process.stdout.write(`${path.relative(process.cwd(), OUTPUT)}: ${SIZE}px from a ${square.width}px square at ${square.left},${square.top}\n`)
