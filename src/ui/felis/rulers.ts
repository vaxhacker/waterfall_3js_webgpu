import { shift, type Cat, type Point } from '@waterfallsim/studio/scene/felis/pose'
import { sideAngle } from '@waterfallsim/studio/scene/felis/profile'
import type { Plate } from '@waterfallsim/studio/ui/felis/plate'

// A transparent ink layer in the same orthographic projection. Distances
// along the model can foreshorten. The scale bar lies in the image plane.
export function rulers(ctx: CanvasRenderingContext2D, plate: Plate, cat: Cat) {
  const { tail, hip, rib, head } = cat
  const size = plate.width / 720
  const ink = '#11222b', mint = '#8ffff2', gold = '#ffce73'
  ctx.save()
  ctx.lineCap = ctx.lineJoin = 'round'
  const path = (points: Point[], color: string, dash = false) => {
    ctx.beginPath()
    for (const p of points) {
      const { x, y } = plate.project(p)
      ctx.lineTo(x, y)
    }
    ctx.setLineDash(dash ? [4 * size, 4 * size] : [])
    ctx.strokeStyle = ink
    ctx.lineWidth = 3.4 * size
    ctx.stroke()
    ctx.strokeStyle = color
    ctx.lineWidth = 1.7 * size
    ctx.stroke()
    ctx.setLineDash([])
  }
  const joint = (point: Point, color: string, radius = 3) => {
    const p = plate.project(point)
    ctx.beginPath()
    ctx.arc(p.x, p.y, radius * size, 0, 2 * Math.PI)
    ctx.fillStyle = color
    ctx.fill()
    ctx.strokeStyle = ink
    ctx.lineWidth = 1.2 * size
    ctx.stroke()
  }
  for (const leg of [...cat.legs].sort((a, b) => plate.project(a.socket).z - plate.project(b.socket).z)) {
    const far = plate.project(leg.socket).z < plate.project(leg.front ? rib : hip).z
    const points = [leg.socket, leg.joint, leg.ankle, leg.foot]
    const color = far ? '#dbe7e9' : mint
    path(points, color, far)
    for (const p of points) joint(p, p === leg.foot && leg.planted ? gold : color, p === leg.foot ? 4 : 2.5)
  }
  const axis = [tail[0]!, hip, rib, head]
  path(axis, mint)
  for (const p of axis) joint(p, mint)
  if (tail.length > 1) {
    const root = tail[0]!, tip = tail.at(-1)!
    path([root, tip], gold, true)
    const angle = sideAngle(tail) * Math.PI / 180
    const radius = Math.min(6, (tail.length - 1) * .62)
    const arc = Array.from({ length: 33 }, (_, i) =>
      shift(root, -radius * Math.cos(i * angle / 32), radius * Math.sin(i * angle / 32)))
    path([root, ...arc, root], gold)
    path(tail, mint)
    tail.forEach((p, i) => { joint(p, mint, i % 5 ? 1.5 : 3) })
    joint(tip, gold, 3.5)
  }
  const cm = plate.scale * 5 > plate.width * .24 ? 1 : 5
  ctx.scale(size, size)
  const end = cm * plate.scale / size
  ctx.fillStyle = ink
  ctx.fillRect(12, 12, end + 61, 25)
  ctx.fillStyle = '#fff'
  ctx.fillRect(22, 24, end, 1.5)
  for (let i = 0; i <= cm; ++i) ctx.fillRect(22 + end * i / cm - .75, 20, 1.5, 10)
  ctx.font = '13px monospace'
  ctx.fillText(cm + ' cm', end + 31, 29)
  ctx.restore()
}
