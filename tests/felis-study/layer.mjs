// The analysis and the overlay use the same subject matte and camera.
import { Plate } from '../../packages/waterfall-core/src/ui/felis/plate'
import { drawCat, home } from '../../packages/waterfall-core/src/ui/felis/specimen'
import { coats } from '../../packages/waterfall-core/src/sim/felis/coat'
import { eyeColors } from '../../packages/waterfall-core/src/ui/felis/portrait'
import { pose } from './fit.mjs'

export function layer(row, fit, view, detail = 1) {
  const plate = new Plate(1240 * detail, 820 * detail, true),
    cat = pose(fit)
  const camera = { ...home, yaw: fit.yaw, pitch: fit.tilt, zoom: 0.8 }
  const coat = coats[row.coat ?? 4]
  drawCat(
    plate,
    cat,
    {
      view,
      coat,
      eyes: coat.pattern === 'Point' ? eyeColors.Ice : eyeColors.Hazel,
      time: cat.time,
      length: row.groom ?? 0.88,
      light: row.light ?? 0.85,
      wet: 0,
      wind: 0.12,
      claws: 0,
      close: 0,
      gaze: 0,
    },
    camera,
  )
  plate.isolate()
  const shadows = []
  if (view === 'Coat' && cat.action !== 'Cradle') {
    const place = (x, z, r, d, opacity) => {
      const p = plate.project({ x, y: 0, z })
      const angle = Math.abs(Math.sin((fit.tilt * Math.PI) / 180))
      shadows.push({ x: p.x, y: p.y, rx: r * plate.scale, ry: (0.62 + d * angle) * plate.scale, opacity })
    }
    for (const leg of cat.legs) {
      place(leg.foot.x, leg.foot.z, 5.6, 3, 0.21 - 0.13 * leg.lift)
      place(leg.foot.x + 0.65, leg.foot.z, 2.8, 1.5, 0.39 * (1 - leg.lift))
    }
    for (let x = -16; x <= 16; x += 5) place(x, 0, 10, 7, 0.09)
  }
  return { shadows, plate, origin: plate.project({ x: 0, y: 0, z: 0 }), size: fit.k / plate.scale }
}

// One-way nearest outline. A whisker can be closer than the cheek and an
// occlusion can hide the correct limb, so this never drives a joint target.
export function nearestBoundary({ plate, origin, size }, marks, fit) {
  const { width, height } = plate
  const outline = []
  const solid = i => plate.hasSurface(i)
  for (let y = 1; y < height - 1; y++)
    for (let x = 1, i = y * width + 1; x < width - 1; x++, i++) {
      if (!solid(i) || (solid(i - 1) && solid(i + 1) && solid(i - width) && solid(i + width))) continue
      outline.push([fit.x + (x + 0.5 - origin.x) * size * fit.flip, fit.y + (y + 0.5 - origin.y) * size])
    }
  const out = {}
  for (const [key, [x, y]] of Object.entries(marks)) {
    if (!key.startsWith('edge')) continue
    let best = Infinity
    for (const point of outline) {
      const d = (point[0] - x) ** 2 + (point[1] - y) ** 2
      if (d < best) {
        best = d
        out[key] = point
      }
    }
  }
  return out
}

// Draw only on the opaque comparison panel. Keep shadows out of the
// isolated matte so shadows never count as fur in the contour report.
export function ground(ctx, layer) {
  for (const { x, y, rx, ry, opacity } of layer.shadows) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(rx, ry)
    const falloff = ctx.createRadialGradient(0, 0, 0, 0, 0, 1)
    falloff.addColorStop(0, 'rgba(35,24,17,' + opacity + ')')
    falloff.addColorStop(1, 'rgba(35,24,17,0)')
    ctx.fillStyle = falloff
    ctx.fillRect(-1, -1, 2, 2)
    ctx.restore()
  }
}
