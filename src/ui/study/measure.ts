/** Projected landmarks use thousandths of the original frame width.
 * Keep lengths in that plane when cropping into a small detail. */
export interface Guide { name: string, labels: readonly string[], points: number[][] }
type Point = { x: number, y: number }
const angle = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x)
const turn = Math.PI * 2
const positive = (r: number) => (r % turn + turn) % turn

export function measure(points: number[][]) {
  const p = points.map(row => ({ x: row[0]!, y: row[1]! }))
  const a = p[0]!, b = p[1]!, c = p[2]!
  const x = b.x - a.x, y = b.y - a.y, u = c.x - a.x, v = c.y - a.y
  const chord = Math.hypot(u, v), ab = x * x + y * y, ac = u * u + v * v
  const d = 2 * (x * v - u * y)
  const degrees = Math.abs(positive(angle(b, c) - angle(b, a) + Math.PI) - Math.PI) * 180 / Math.PI
  if (Math.abs(d) < 1e-6) return { p, degrees, chord, arc: null }

  const center = { x: a.x + (v * ab - y * ac) / d, y: a.y + (x * ac - u * ab) / d }
  const r = Math.hypot(center.x - a.x, center.y - a.y), start = angle(center, a)
  let span = positive(angle(center, c) - start)
  // Of the two possible arcs from A to C, take the one passing through B.
  if (positive(angle(center, b) - start) > span) span -= turn
  return { p, degrees, chord, arc: { center, r, start, span, length: r * Math.abs(span) } }
}

export type Measurement = ReturnType<typeof measure>

export function detailFrame({ p }: Measurement) {
  const xs = p.map(a => a.x), ys = p.map(a => a.y)
  const left = Math.min(...xs), top = Math.min(...ys)
  const w = Math.max(...xs) - left, h = Math.max(...ys) - top
  const scale = Math.max(1, Math.min(5, 700 / w, 445 / h))
  const fit = (center: number, max: number) =>
    Math.max(0, Math.min(center * scale - max / 2, max * (scale - 1)))
  return { scale, x: fit(left + w / 2, 1000), y: fit(top + h / 2, 1000 / 1.5) }
}

export function drawGuide(ctx: CanvasRenderingContext2D, m: Measurement) {
  const { scale, x, y } = detailFrame(m)
  ctx.save()
  ctx.scale(1.2, 1.2)
  ctx.lineJoin = 'round'
  const line = new Path2D()
  for (const pt of m.p) line.lineTo(pt.x * scale - x, pt.y * scale - y)
  line.closePath()
  ctx.fillStyle = '#11202945'
  ctx.fill(line)
  ctx.strokeStyle = '#092d38'
  ctx.lineWidth = 4
  ctx.stroke(line)
  ctx.strokeStyle = '#fff7cd'
  ctx.lineWidth = 2
  ctx.setLineDash([8, 6])
  ctx.stroke(line)
  ctx.setLineDash([])
  if (m.arc) {
    const { center, r, start, span } = m.arc
    ctx.beginPath()
    ctx.arc(center.x * scale - x, center.y * scale - y, r * scale, start, start + span, span < 0)
    ctx.strokeStyle = '#103441'
    ctx.lineWidth = 8
    ctx.stroke()
    ctx.strokeStyle = '#61f6e9'
    ctx.lineWidth = 4
    ctx.stroke()
  }
  // A 10% rule in original frame units, with 1% divisions.
  ctx.fillStyle = '#0f2838db'
  ctx.fillRect(0, 0, 1000, 23)
  ctx.fillRect(0, 23, 17, 660)
  ctx.fillStyle = '#fff0bb'
  ctx.font = 'bold 16px monospace'
  for (let i = 0; i <= 100; i++) {
    const h = i % 10 === 0 ? 18 : i % 5 === 0 ? 11 : 6
    const at = i * 10 * scale
    ctx.fillRect(at - x, 0, 2, h)
    ctx.fillRect(0, at - y, h, 2)
    if (i % 10 === 0) ctx.fillText(`${i}%`, at - x + 5, 18)
  }
  ctx.font = 'bold 23px sans-serif'
  ctx.textAlign = 'center'
  m.p.forEach((pt, i) => {
    const px = pt.x * scale - x, py = pt.y * scale - y
    ctx.beginPath()
    ctx.arc(px, py, 8, 0, turn)
    ctx.fillStyle = '#ffca49'
    ctx.fill()
    ctx.strokeStyle = '#102b39'
    ctx.lineWidth = 3
    ctx.stroke()
    const label = 'ABC'[i]!, tx = Math.min(979, Math.max(32, px)), ty = py < 67 ? py + 38 : py - 18
    ctx.lineWidth = 7
    ctx.strokeText(label, tx, ty)
    ctx.fillStyle = '#fff8d2'
    ctx.fillText(label, tx, ty)
  })
  ctx.restore()
}
