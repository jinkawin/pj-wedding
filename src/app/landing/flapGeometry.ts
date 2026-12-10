export type FlapSide = 'left' | 'right' | 'top' | 'bottom'

export type StageSize = { width: number; height: number }

type Point = readonly [number, number]

/** How long one scallop is along the edge, in pixels. */
export const SCALLOP_PX = 20

/** Arc radius over scallop length: a little over half, so each scallop is a shallow bow, not a full half circle. */
const BOW = 0.56

/** Where the four flap tips meet, as fractions of the stage. The side tips cross the middle so no gap shows. */
const TIPS: Record<FlapSide, Point> = {
  left: [0.506, 0.5],
  right: [0.494, 0.5],
  top: [0.5, 0.51],
  bottom: [0.5, 0.49],
}

/** Each flap's straight hinge, then its tip; walked clockwise on screen, so sweep 1 bows each scallop outward. */
const HINGES: Record<FlapSide, readonly [Point, Point]> = {
  left: [[0, 1], [0, 0]],
  right: [[1, 0], [1, 1]],
  top: [[0, 0], [1, 0]],
  bottom: [[1, 1], [0, 1]],
}

const round = (value: number) => Math.round(value * 10) / 10

const scallopedEdge = ([x1, y1]: Point, [x2, y2]: Point) => {
  const count = Math.max(1, Math.round(Math.hypot(x2 - x1, y2 - y1) / SCALLOP_PX))
  const radius = round((Math.hypot(x2 - x1, y2 - y1) / count) * BOW)

  return Array.from({ length: count }, (_, index) => {
    const step = (index + 1) / count

    return `A${radius} ${radius} 0 0 1 ${round(x1 + (x2 - x1) * step)} ${round(y1 + (y2 - y1) * step)}`
  }).join(' ')
}

/** The outline of one flap in stage pixels: a straight hinge on the envelope's edge and two scalloped free edges. */
export const flapPath = (side: FlapSide, { width, height }: StageSize) => {
  const toPx = ([x, y]: Point): Point => [round(x * width), round(y * height)]
  const [from, to] = HINGES[side].map(toPx)
  const tip = toPx(TIPS[side])

  return `M${from[0]} ${from[1]} L${to[0]} ${to[1]} ${scallopedEdge(to, tip)} ${scallopedEdge(tip, from)} Z`
}
