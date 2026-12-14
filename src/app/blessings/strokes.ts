/** The saved picture is a square of this many pixels. Strokes use the same units, whatever size the pad is on screen. */
export const PAGE_SIZE = 1200
export const PAGE_COLOR = '#FFFDF8'
const PEN_WIDTH = 9

export type Point = { x: number; y: number }

/** One pen line, from pen down to pen up. */
export type Stroke = { color: string; points: Point[] }

const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/** Where a pointer is on the page, given where the pad is on screen. */
export const toPagePoint = (pointer: { clientX: number; clientY: number }, pad: DOMRect): Point => ({
  x: ((pointer.clientX - pad.left) / pad.width) * PAGE_SIZE,
  y: ((pointer.clientY - pad.top) / pad.height) * PAGE_SIZE,
})

/**
 * Inks the part of a stroke that its point at `index` adds, so a line can be drawn while it is being written. The line
 * curves through the middle of each pair of points, which hides the corners of fast handwriting.
 */
export function inkPoint(context: CanvasRenderingContext2D, { color, points }: Stroke, index: number) {
  const point = points[index]
  context.beginPath()
  if (index === 0) {
    context.fillStyle = color
    context.arc(point.x, point.y, PEN_WIDTH / 2, 0, Math.PI * 2)
    context.fill()

    return
  }
  const previous = points[index - 1]
  const start = index === 1 ? previous : middle(points[index - 2], previous)
  const end = middle(previous, point)
  context.strokeStyle = color
  context.lineWidth = PEN_WIDTH
  context.lineCap = 'round'
  context.moveTo(start.x, start.y)
  context.quadraticCurveTo(previous.x, previous.y, end.x, end.y)
  context.stroke()
}

/** Draws the whole page again: blank paper, then every stroke. */
export function drawPage(context: CanvasRenderingContext2D, strokes: readonly Stroke[]) {
  context.fillStyle = PAGE_COLOR
  context.fillRect(0, 0, PAGE_SIZE, PAGE_SIZE)
  strokes.forEach((stroke) => stroke.points.forEach((_, index) => inkPoint(context, stroke, index)))
}
