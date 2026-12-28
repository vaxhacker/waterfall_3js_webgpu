// The analysis and the overlay use the same subject matte and camera.
import { Plate } from '../../src/ui/felis/plate'
import { drawCat, home } from '../../src/ui/felis/specimen'
import { coats } from '../../src/sim/felis/coat'
import { eyeColors } from '../../src/ui/felis/portrait'
import { pose } from './fit.mjs'

export function layer(row, fit, view) {
  const plate = new Plate(1240, 820),
    cat = pose(fit)
  const camera = { ...home, yaw: fit.yaw, pitch: fit.tilt, zoom: 0.8 }
  const coat = coats[row.track || row.id.startsWith('step') ? 52 : 4]
  drawCat(
    plate,
    cat,
    {
      view,
      coat,
      eyes: eyeColors.Hazel,
      time: cat.time,
      length: 0.88,
      light: 0.57,
      wet: 0,
      wind: 0.12,
      claws: 0,
      close: 0,
      gaze: 0,
    },
    camera,
  )
  plate.isolate()
  return { plate, origin: plate.project({ x: 0, y: 0, z: 0 }), size: fit.k / plate.scale }
}

// One-way nearest outline. A whisker can be closer than the cheek and an
// occlusion can hide the correct limb, so this never drives a joint target.
export function nearestBoundary({ plate, origin, size }, marks, fit) {
  const { width, height, pixels } = plate
  const outline = []
  const solid = i => pixels[4 * i + 3] > 0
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
