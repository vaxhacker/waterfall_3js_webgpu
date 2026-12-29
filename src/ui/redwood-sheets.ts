import type { Surface } from '@waterfallsim/studio/ui/plate-brush'
import { footRadius, paintFalls, paintFerns, paintFoot, paintRedwood, type RedwoodLook } from '@waterfallsim/studio/ui/redwood-drawing'

/** What a sheet of the OLD GROWTH window shows. Its ground is the lower edge, and lengths are in CSS pixels. */
export type Subject =
  | { of: 'foot', look: RedwoodLook, ferns: number }
  | { of: 'far tree', /** Pixels in a metre. */ scale: number, look: RedwoodLook, at: number, seed: number, fog: number }
  | { of: 'tree', scale: number, look: RedwoodLook, at: number, /** Metres that its branches can reach. */ room: number }
  | { of: 'falls', scale: number }
  | { of: 'ferns', scale: number, amount: number }
export interface Drawing {
  width: number
  height: number
  /** Canvas pixels in one CSS pixel. */
  density: number
  subject: Subject
}

/** Paint a drawing. Each step is a place to pause. The processor paints it: a graphics card needs seconds
 * for thousands of thin curves, and the page and the falls stand still until then. */
export function* paintSheet({ width, height, density, subject }: Drawing) {
  const canvas = new OffscreenCanvas(Math.round(width * density), Math.round(height * density))
  const c = canvas.getContext('2d', { willReadFrequently: true })
  if (!c) throw Error('No canvas')
  c.scale(density, density)
  // Browsers put off the real work until somebody looks at the sheet. Look at a dot of it
  // in every step, or the last one would have to do it all.
  for (const _ of strokes(c, width, height, subject)) yield c.getImageData(0, 0, 1, 1)
  c.getImageData(0, 0, 1, 1)
  return canvas
}

function* strokes(c: Surface, width: number, height: number, subject: Subject) {
  if (subject.of === 'foot') {
    const { look, ferns } = subject, ground = .93 * height, scale = Math.min(.47 * width / footRadius(look), .1 * height)
    yield* paintFoot({ c, x: .5 * width, y: ground, scale }, look, ground / scale)
    veil(c, width, ground, [[0, '#c3cbc6e0'], [.7, '#a9b5af30'], [1, '#a9b5af00']])
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = '#26352a'
    c.fillRect(0, ground - 2, width, height)
    for (const row of [.02, .35, .68, 1]) yield* paintFerns({ c, x: -9 * row, y: ground + row * (height - ground), scale: (.35 + .3 * row) * scale }, width + 18, .16 * ferns)
    return
  }
  const ground = { c, x: 0, y: height, scale: subject.scale }
  if (subject.of === 'falls') yield* paintFalls({ ...ground, x: width / 2 })
  else if (subject.of === 'ferns') yield* paintFerns(ground, width, subject.amount)
  else if (subject.of === 'tree') {
    yield* paintRedwood({ ...ground, x: subject.at }, subject.look, { spread: Math.min(8.4, Math.max(4, subject.room / 1.9)) })
    // The top of a very high tree fades into the fog.
    veil(c, width, .42 * height, [[0, '#e4e9e6c0'], [1, '#d3dad600']])
  } else {
    yield* paintRedwood({ ...ground, x: subject.at }, subject.look, { seed: subject.seed })
    c.globalAlpha = subject.fog
    veil(c, width, height, [[0, '#cdd5d1']])
  }
}
/** Fog over what is drawn, thinning out from the top down to `low`. */
function veil(c: Surface, width: number, low: number, stops: readonly (readonly [at: number, color: string])[]) {
  const fog = c.createLinearGradient(0, 0, 0, low)
  for (const stop of stops) fog.addColorStop(...stop)
  c.globalCompositeOperation = 'source-atop'
  c.fillStyle = fog
  c.fillRect(0, 0, width, low)
}
