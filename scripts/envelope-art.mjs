// Draws the opening envelope's artwork into public/envelope: four embossed flaps and their shadows, the torn card and
// the wreath. Each picture starts as an SVG height map (white is raised) that is then lit like pressed paper, so it
// ships as a small WebP and the phone never has to draw the relief itself. Rerun after changing the artwork:
//   node scripts/envelope-art.mjs
// To use other artwork instead, keep the file names and sizes. sharp comes with Next.js.
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const OUTPUT_DIR = path.resolve(import.meta.dirname, '../public/envelope')

/** The whole envelope; the flaps are cut from it, so envelope.module.css places them by these proportions. */
const WIDTH = 1040
const HEIGHT = 2000
const SIDE_FLAP_WIDTH = 560
const END_FLAP_HEIGHT = 1040

const PAPER_HEIGHT = '#383838'

/** The same "random" numbers on every run, so the artwork only changes when this file does. */
let seed = 7
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0

  return seed / 2 ** 32
}
const between = (low, high) => low + random() * (high - low)
const px = (value) => value.toFixed(1)

// ── Drawing ── Every shape takes its fills from a paint, so one drawing makes both a height map and a colour map.

const HEIGHT_PAINT = {
  petal: 'url(#petal)',
  leafLeft: 'url(#leafLeft)',
  leafRight: 'url(#leafRight)',
  stem: '#a5a5a5',
  line: '#1c1c1c',
  bud: '#dcdcdc',
  core: '#f0f0f0',
}

const WREATH_PAINT = {
  petal: '#b5606f',
  leafLeft: '#b3924f',
  leafRight: '#caa964',
  stem: '#a88645',
  line: '#6e2433',
  bud: '#8c2f43',
  core: '#e2bd6d',
}

const GRADIENTS = `<defs>
<linearGradient id="petal" x1="0" y1="0" x2="0" y2="-1" gradientTransform="translate(0 1)"><stop offset="0" stop-color="#555"/><stop offset=".55" stop-color="#999"/><stop offset=".88" stop-color="#f4f4f4"/><stop offset="1" stop-color="#b0b0b0"/></linearGradient>
<linearGradient id="leafLeft" x1="0" x2="1"><stop offset="0" stop-color="#777"/><stop offset="1" stop-color="#e0e0e0"/></linearGradient>
<linearGradient id="leafRight" x1="0" x2="1"><stop offset="0" stop-color="#c8c8c8"/><stop offset="1" stop-color="#666"/></linearGradient>
</defs>`

const svg = ([width, height], body) =>
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${GRADIENTS}${body}</svg>`)

/** One petal pointing up from its base at 0,0, with a lightly notched lip. */
const petalPath = (length, width) =>
  `M0 0 C${px(-width * 0.75)} ${px(-length * 0.25)} ${px(-width * 1.05)} ${px(-length * 0.85)} ${px(-width * 0.42)} ${px(-length * 0.98)}` +
  ` Q${px(-width * 0.16)} ${px(-length * 1.06)} 0 ${px(-length * 0.91)} Q${px(width * 0.2)} ${px(-length * 1.08)} ${px(width * 0.48)} ${px(-length * 0.96)}` +
  ` C${px(width * 1.05)} ${px(-length * 0.82)} ${px(width * 0.72)} ${px(-length * 0.25)} 0 0Z`

const petal = (paint, radius, size, angle) => {
  const outline = `<path d="${petalPath(size, size * 0.6)}" fill="${paint.petal}" stroke="${paint.line}" stroke-width="${px(Math.max(1.6, radius * 0.032))}"/>`
  const veins = [-0.22, 0, 0.22].map(
    (lean) =>
      `<path d="M0 ${px(-size * 0.38)} Q${px(lean * size * 0.6)} ${px(-size * 0.6)} ${px(lean * size)} ${px(-size * 0.78)}" stroke="${paint.line}" stroke-opacity=".45" stroke-width="${px(Math.max(1, radius * 0.016))}" fill="none"/>`,
  )

  return `<g transform="rotate(${px(angle)})">${outline}${veins.join('')}</g>`
}

/** Rings of petals as [size against the flower, petal count], outermost first. */
const PETAL_RINGS = [[1, 6], [0.7, 5], [0.43, 5]]

const flower = (paint, [x, y, radius], ringCount = radius > 60 ? 3 : 1) => {
  const turn = between(0, 360)
  const isSimple = ringCount === 1
  const petals = PETAL_RINGS.slice(0, ringCount).flatMap(([scale, count], ring) => {
    const petalCount = isSimple ? count - 1 : count

    return Array.from({ length: petalCount }, (_, index) => {
      const angle = (360 / petalCount) * index + ring * 29 + between(-5, 5)

      return petal(paint, radius, radius * scale * between(0.94, 1.06), angle)
    })
  })
  const stamens = Array.from({ length: 9 }, () => {
    const angle = between(0, 6.28)
    const distance = radius * 0.13 * Math.sqrt(random()) * (isSimple ? 1.5 : 1)

    return `<circle cx="${px(Math.cos(angle) * distance)}" cy="${px(Math.sin(angle) * distance)}" r="${px(Math.max(2, radius * 0.045))}" fill="${paint.core}" stroke="${paint.line}" stroke-width="1"/>`
  })

  return `<g transform="translate(${px(x)} ${px(y)}) rotate(${px(turn)})">${petals.join('')}${stamens.join('')}</g>`
}

const leaf = (paint, [x, y], length, angle) => {
  const width = length * 0.3
  const half = (side, fill) =>
    `<path d="M0 0C${px(side * width)} ${px(-length * 0.3)} ${px(side * width * 0.9)} ${px(-length * 0.7)} 0 ${px(-length)}Z" fill="${fill}"/>`
  const veins = [0.3, 0.5, 0.7].map((at) =>
    [-1, 1].map((side) => `M0 ${px(-length * at)}L${px(side * width * 0.55)} ${px(-length * (at + 0.15))}`).join(''),
  )

  return (
    `<g transform="translate(${px(x)} ${px(y)}) rotate(${px(angle)})">${half(-1, paint.leafLeft)}${half(1, paint.leafRight)}` +
    `<path d="M0 0V${px(-length * 0.9)}${veins.join('')}" stroke="${paint.line}" stroke-opacity=".6" stroke-width="1.6" fill="none"/></g>`
  )
}

const pointOnCurve = (points, t) => {
  const u = 1 - t
  const weights = [u ** 3, 3 * u * u * t, 3 * u * t * t, t ** 3]

  return [0, 1].map((axis) => weights.reduce((sum, weight, index) => sum + weight * points[index][axis], 0))
}

const degrees = (radians) => (radians * 180) / Math.PI

/** A stem along a Bézier curve, with leaves on alternating sides, a bud after every third one and a leaf at the tip. */
const vine = (paint, points, size = 34, gap = 46) => {
  const [start, , , end] = points
  const count = Math.max(3, Math.round(Math.hypot(end[0] - start[0], end[1] - start[1]) / gap))
  const stem = `<path d="M${points[0]} C${points[1]} ${points[2]} ${points[3]}" fill="none" stroke="${paint.stem}" stroke-width="${px(size * 0.13)}" stroke-linecap="round"/>`

  const growth = Array.from({ length: count }, (_, index) => {
    const step = index + 1
    const t = step / count
    const [x, y] = pointOnCurve(points, t)
    const [beforeX, beforeY] = pointOnCurve(points, Math.max(0, t - 0.03))
    const heading = degrees(Math.atan2(y - beforeY, x - beforeX)) + 90
    if (step === count) return leaf(paint, [x, y], size * 1.1, heading)

    const side = step % 2 ? 1 : -1
    const sideLeaf = leaf(paint, [x, y], size * between(0.85, 1.2) * (1 - t * 0.25), heading + side * between(42, 62))
    if (step % 3 !== 1) return sideLeaf

    const direction = ((heading - side * 50 - 90) * Math.PI) / 180
    const [budX, budY] = [x + Math.cos(direction) * size * 0.95, y + Math.sin(direction) * size * 0.95]

    return (
      `${sideLeaf}<path d="M${px(x)} ${px(y)}L${px(budX)} ${px(budY)}" stroke="${paint.stem}" stroke-width="${px(size * 0.08)}"/>` +
      `<circle cx="${px(budX)}" cy="${px(budY)}" r="${px(size * 0.17)}" fill="${paint.bud}"/>`
    )
  })

  return stem + growth.join('')
}

// ── Lighting ──

/** One channel of a drawing as raw bytes, blurred when asked. */
const grayscale = (drawing, blur) => {
  const flat = sharp(drawing).flatten({ background: '#000' }).grayscale()

  return (blur ? flat.blur(blur) : flat).extractChannel(0).raw().toBuffer()
}

const LIGHT = [-0.5, -0.62, 0.6]

/**
 * Lights a height map from the upper left, darkening its creases and adding paper grain. The paper is one RGB colour
 * or a raw RGB picture; alpha is raw bytes, or nothing for a full rectangle.
 */
async function lightRelief({ size: [width, height], relief, paper, alpha, depth = 5, grain = 5 }) {
  const [fine, wide] = await Promise.all([grayscale(relief, 0.9), grayscale(relief, 16)])
  const noise = Float32Array.from({ length: width * height }, () => (random() - 0.5) * grain)
  const output = Buffer.alloc(width * height * 4)
  const heightAt = (x, y) =>
    fine[Math.min(height - 1, Math.max(0, y)) * width + Math.min(width - 1, Math.max(0, x))] / 255
  const paperAt = Array.isArray(paper) ? (_, channel) => paper[channel] : (index, channel) => paper[index * 3 + channel]

  for (let index = 0; index < width * height; index++) {
    const [x, y] = [index % width, Math.floor(index / width)]
    const slopeX = (heightAt(x + 1, y) - heightAt(x - 1, y)) * depth
    const slopeY = (heightAt(x, y + 1) - heightAt(x, y - 1)) * depth
    const facing = Math.max(0, (-slopeX * LIGHT[0] - slopeY * LIGHT[1] + LIGHT[2]) / Math.hypot(slopeX, slopeY, 1))
    const shade = 0.5 + 0.72 * facing + ((fine[index] - wide[index]) / 255) * 0.22
    const shine = Math.max(0, facing - 0.86) * 120
    for (const channel of [0, 1, 2]) {
      const value = paperAt(index, channel) * shade + shine + noise[index]
      output[index * 4 + channel] = Math.max(0, Math.min(255, value))
    }
    output[index * 4 + 3] = alpha ? alpha[index] : 255
  }

  return sharp(output, { raw: { width, height, channels: 4 } })
}

async function save(image, name, options) {
  const { size, width, height } = await image.webp(options).toFile(path.join(OUTPUT_DIR, name))
  process.stdout.write(`public/envelope/${name}: ${width}x${height}, ${Math.round(size / 1024)} KB\n`)
}

// ── Flaps ──

const SCALLOP = 62
const PINHOLES = [-0.5, -0.25, 0, 0.25, 0.5]

/** One scalloped edge, walked so the flap lies on the right: its arcs, and the pinholes that follow them. */
const laceEdge = ([x1, y1], [x2, y2]) => {
  const length = Math.hypot(x2 - x1, y2 - y1)
  const count = Math.round(length / SCALLOP)
  const radius = (length / count) * 0.56
  const [outX, outY] = [(y2 - y1) / length, -(x2 - x1) / length]
  const along = (t) => [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t]
  const scallops = Array.from({ length: count }, (_, index) => index + 1)

  return {
    arcs: scallops
      .map((step) => `A${px(radius)} ${px(radius)} 0 0 1 ${along(step / count).map(px).join(' ')}`)
      .join(''),
    pinholes: scallops
      .flatMap((step) =>
        PINHOLES.map((offset) => {
          const [x, y] = along((step - 0.5 + offset) / count)
          const inset = Math.cos(offset * Math.PI) * SCALLOP * 0.22 - 15

          return `<circle cx="${px(x + outX * inset)}" cy="${px(y + outY * inset)}" r="3.1"/>`
        }),
      )
      .join(''),
  }
}

/** The flap's free edges and pinholes: scalloped lace on the sides, plain paper at the ends. */
const flapEdges = ({ hinge: [hingeStart, hingeEnd], tip, hasLace }) => {
  if (!hasLace) return { free: `M${hingeEnd}L${tip}L${hingeStart}`, pinholes: '' }
  const [toTip, fromTip] = [laceEdge(hingeEnd, tip), laceEdge(tip, hingeStart)]

  return { free: `M${hingeEnd}${toTip.arcs}${fromTip.arcs}`, pinholes: toTip.pinholes + fromTip.pinholes }
}

const SHADOW_COLOUR = { r: 52, g: 24, b: 20 }
const SHADOW_SCALE = 6
/** Room for the blur around the shadow, in its own small pixels; envelope.module.css allows for it. */
const SHADOW_MARGIN = 20

async function drawFlap(name, { corner: [left, top], size, paper, art, ...shape }) {
  const [width, height] = size
  const { free, pinholes } = flapEdges(shape)
  const outline = `${free}Z`
  const placed = (body) => svg(size, `<g transform="translate(${-left} ${-top})">${body}</g>`)
  const [rimWidth, lipWidth] = shape.hasLace ? [62, 11] : [26, 6]

  const alpha = await grayscale(placed(`<path d="${outline}" fill="#fff"/>`), 0.6)
  // The flowers stop short of the free edges, which carry their own raised lip and the pinholes.
  const relief = placed(
    `<rect x="${left}" y="${top}" width="${width}" height="${height}" fill="${PAPER_HEIGHT}"/>` +
      `<clipPath id="flap"><path d="${outline}"/></clipPath><g clip-path="url(#flap)">${art}` +
      `<path d="${free}" fill="none" stroke="${PAPER_HEIGHT}" stroke-width="${rimWidth}"/>` +
      `<path d="${free}" fill="none" stroke="#6a6a6a" stroke-width="${lipWidth}"/><g fill="#000">${pinholes}</g></g>`,
  )
  await save(await lightRelief({ size, relief, paper, alpha }), `${name}.webp`, { quality: 80, alphaQuality: 90 })

  const shadow = Buffer.alloc(width * height * 4)
  alpha.forEach((value, index) => shadow.set([SHADOW_COLOUR.r, SHADOW_COLOUR.g, SHADOW_COLOUR.b, value], index * 4))
  const margin = { top: SHADOW_MARGIN, bottom: SHADOW_MARGIN, left: SHADOW_MARGIN, right: SHADOW_MARGIN }
  const small = sharp(shadow, { raw: { width, height, channels: 4 } })
    .resize(Math.round(width / SHADOW_SCALE), Math.round(height / SHADOW_SCALE))
    .extend({ ...margin, background: { ...SHADOW_COLOUR, alpha: 0 } })
    .blur(15)
  await save(small, `${name}-shadow.webp`, { quality: 70 })
}

const SIDE_VINES = [
  [[[40, 1960], [150, 1700], [20, 1480], [150, 1290]]],
  [[[60, 1200], [10, 1000], [200, 900], [130, 640]]],
  [[[90, 700], [150, 520], [10, 380], [60, 120]]],
  [[[130, 1420], [230, 1420], [280, 1400], [330, 1330]], 30],
  [[[250, 1080], [330, 1120], [390, 1110], [430, 1050]], 30],
  [[[210, 820], [290, 800], [330, 850], [400, 860]], 30],
  [[[60, 440], [130, 430], [190, 460], [240, 540]], 28],
]
const SIDE_FLOWERS = [
  [58, 1610, 80], [120, 1290, 100], [290, 1180, 74], [95, 960, 84], [290, 960, 96], [140, 700, 92],
  [66, 400, 60], [250, 1370, 38], [215, 620, 36], [20, 1780, 34], [400, 1040, 40], [45, 1120, 36],
]
const sideFlapArt = () =>
  SIDE_VINES.map(([points, size]) => vine(HEIGHT_PAINT, points, size)).join('') +
  SIDE_FLOWERS.map((place) => flower(HEIGHT_PAINT, place)).join('')

/** A large and a small flower on three short vines, facing right, or left when flipped. */
const sprig = (x, y, flip = 1) => {
  const vines = [
    [[[0, 0], [60, -30], [110, -20], [170, -60]], 34],
    [[[0, 0], [-50, 30], [-110, 20], [-150, 50]], 32],
    [[[0, 0], [20, 40], [60, 70], [110, 80]], 30],
  ]
  const place = ([dx, dy]) => [x + dx * flip, y + dy]

  return (
    vines.map(([points, size]) => vine(HEIGHT_PAINT, points.map(place), size, 38)).join('') +
    flower(HEIGHT_PAINT, [x, y, 64]) +
    flower(HEIGHT_PAINT, [...place([70, 32]), 36])
  )
}

async function drawFlaps() {
  await drawFlap('left', {
    corner: [0, 0],
    size: [SIDE_FLAP_WIDTH, HEIGHT],
    hinge: [[0, HEIGHT], [0, 0]],
    tip: [532, HEIGHT / 2],
    hasLace: true,
    paper: [104, 31, 48],
    art: sideFlapArt(),
  })
  await drawFlap('right', {
    corner: [WIDTH - SIDE_FLAP_WIDTH, 0],
    size: [SIDE_FLAP_WIDTH, HEIGHT],
    hinge: [[WIDTH, 0], [WIDTH, HEIGHT]],
    tip: [WIDTH - 532, HEIGHT / 2],
    hasLace: true,
    paper: [96, 28, 44],
    art: `<g transform="rotate(180 ${WIDTH / 2} ${HEIGHT / 2})">${sideFlapArt()}</g>`,
  })
  await drawFlap('top', {
    corner: [0, 0],
    size: [WIDTH, END_FLAP_HEIGHT],
    hinge: [[0, 0], [WIDTH, 0]],
    tip: [WIDTH / 2, 1030],
    hasLace: false,
    paper: [108, 33, 50],
    art: sprig(320, 170) + sprig(740, 230, -1) + sprig(530, 520),
  })
  // The lowest flowers leave room for the words "Tap the seal to open" under them.
  await drawFlap('bottom', {
    corner: [0, HEIGHT - END_FLAP_HEIGHT],
    size: [WIDTH, END_FLAP_HEIGHT],
    hinge: [[WIDTH, HEIGHT], [0, HEIGHT]],
    tip: [WIDTH / 2, 970],
    hasLace: false,
    paper: [84, 23, 37],
    art: sprig(330, 1765) + sprig(730, 1715, -1) + sprig(510, 1420, -1),
  })
}

// ── Card ── Linen paper with a torn edge.

/** Smooth noise over the whole card, as raw bytes; each blob is about blobWidth by blobHeight. */
const smoothNoise = (blobWidth, blobHeight) => {
  const [width, height] = [Math.ceil(WIDTH / blobWidth), Math.ceil(HEIGHT / blobHeight)]
  const raw = Buffer.from(Array.from({ length: width * height }, () => random() * 255))

  return sharp(raw, { raw: { width, height, channels: 1 } })
    .resize(WIDTH, HEIGHT, { fit: 'fill', kernel: 'cubic' })
    .extractChannel(0)
    .raw()
    .toBuffer()
}

const CARD_COLOUR = [237, 230, 218]
const CARD_INSET = 30

async function drawCard() {
  const [across, down, cloud, tear, fibre] = await Promise.all([
    smoothNoise(60, 2),
    smoothNoise(2, 60),
    smoothNoise(220, 220),
    smoothNoise(26, 26),
    smoothNoise(7, 7),
  ])
  const output = Buffer.alloc(WIDTH * HEIGHT * 4)
  for (let index = 0; index < WIDTH * HEIGHT; index++) {
    const [x, y] = [index % WIDTH, Math.floor(index / WIDTH)]
    const ragged = (tear[index] - 127) * 0.035 + (fibre[index] - 127) * 0.028
    const fromEdge = Math.min(x, y, WIDTH - 1 - x, HEIGHT - 1 - y) - CARD_INSET + ragged
    const weave = (across[index] - 127) * 0.05 + (down[index] - 127) * 0.03 + (cloud[index] - 127) * 0.035
    const tone = weave + (random() - 0.5) * 4 + (fromEdge < 7 ? 9 - fromEdge : 0)
    const pixel = CARD_COLOUR.map((value) => Math.max(0, Math.min(255, value + tone)))
    output.set([...pixel, Math.max(0, Math.min(255, fromEdge * 150))], index * 4)
  }
  const image = sharp(output, { raw: { width: WIDTH, height: HEIGHT, channels: 4 } })
  await save(image, 'card.webp', { quality: 74, alphaQuality: 80 })
}

// ── Wreath ── Drawn twice from the same seed: once as a height map, once in colour.

const WREATH_SIZE = [900, 1300]
const WREATH_RADII = [355, 545]
/** Along each side as [angle up from the bottom, distance against the ring, flower radius]. */
const WREATH_FLOWERS = [
  [0.3, 1.02, 50], [0.62, 0.98, 34], [0.98, 1.03, 54], [1.35, 0.97, 32],
  [1.72, 1.02, 46], [2.1, 0.98, 30], [2.42, 1.02, 40], [2.8, 0.99, 26],
]
const VINES_PER_SIDE = 7
const VINE_ANGLE = 0.435

const wreath = (paint) => {
  seed = 99
  const at = (angle, distance = 1) => [
    WREATH_SIZE[0] / 2 + Math.sin(angle) * WREATH_RADII[0] * distance,
    WREATH_SIZE[1] / 2 + Math.cos(angle) * WREATH_RADII[1] * distance,
  ]

  return [1, -1]
    .map((side) => {
      const vines = Array.from({ length: VINES_PER_SIDE }, (_, index) => {
        const [from, to] = [side * index * VINE_ANGLE, side * (index + 1.04) * VINE_ANGLE]
        const bend = at((from + to) / 2, index % 2 ? 1.1 : 0.97)

        return vine(paint, [at(from), bend, bend, at(to)], 46, 34)
      })
      const flowers = WREATH_FLOWERS.map(([angle, distance, radius]) =>
        flower(paint, [...at(side * angle, distance), radius], radius > 42 ? 2 : 1),
      )

      return vines.join('') + flowers.join('')
    })
    .join('')
}

async function drawWreath() {
  const colours = svg(WREATH_SIZE, wreath(WREATH_PAINT))
  const [paper, alpha] = await Promise.all([
    sharp(colours).removeAlpha().raw().toBuffer(),
    sharp(colours).extractChannel(3).raw().toBuffer(),
  ])
  const relief = svg(WREATH_SIZE, wreath(HEIGHT_PAINT))
  const image = await lightRelief({ size: WREATH_SIZE, relief, paper, alpha, depth: 3, grain: 3 })
  await save(image, 'wreath.webp', { quality: 82, alphaQuality: 90 })
}

await mkdir(OUTPUT_DIR, { recursive: true })
await drawFlaps()
await drawCard()
await drawWreath()
