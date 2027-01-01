import { dice, write, type Pen } from '@waterfallsim/studio/ui/lettering/pen'
import { grit } from '@waterfallsim/studio/ui/hardware/lathe'
import { step } from '@waterfallsim/studio/ui/hardware/light'

/** The picture, in CSS pixels. The tape lies in the middle, with room for
 * its shadow and for a little tilt. */
export const wide = 118, high = 24
const long = 112, tall = 17
const paper = [235, 222, 190] as const

/** Smooth noise from 0 to 1 that changes once in every unit of x. */
const drift = (seed: number, x: number) => {
  const i = Math.floor(x), t = x - i
  const a = grit(seed + i), b = grit(seed + i + 1)
  return a + (b - a) * t * t * (3 - 2 * t)
}

/** A felt marker in a steady hand: block capitals of one height and weight. */
const marker: Pen = { width: 16.5, flat: 0.82, hold: 62, wander: 0.45, pool: 0.05, set: 1, track: 26, slant: 2.5 }
const capital = 9.2
/** The most a name may take of the tape's length. */
export const room = 100

/** A name in one piece, or in two for two strips when one would squeeze its
 * letters out of shape. It breaks between words, nearest the middle. */
export function pieces(text: string): string[] {
  const width = (part: string) => {
    const writing = write(part, { ...marker, wander: 0 }, part)
    // Letters the hand does not know are set in type of about this width.
    return writing ? writing.width * capital / 100 : part.length * 8.5
  }
  if (width(text) <= 1.22 * room) return [text]
  const breaks = [...text.matchAll(/\s+/g)].map(({ index, 0: gap }) => [text.slice(0, index), text.slice(index + gap.length)])
  const middle = Math.ceil(text.length / 2)
  const longest = (parts: string[]) => Math.max(...parts.map(width))
  return breaks.filter(parts => parts.every(Boolean)).sort((a, b) => longest(a) - longest(b))[0] ??
    [text.slice(0, middle), text.slice(middle)]
}

/** Crepe paper tape: two clean long edges, torn ends, a hairline of thickness
 * and streaks across it as fine as the screen can show. One seed always gives
 * the same strip. */
function strip(seed: string, density: number, tilt: number) {
  const random = dice(seed), noise = Math.floor(random() * 1e6)
  const w = Math.round(wide * density), h = Math.round(high * density)
  const picture = new ImageData(w, h), { data } = picture
  const cos = Math.cos(tilt), sin = Math.sin(tilt), hair = 1 / density
  const ends = [0, 1].map(() => ({ lean: (random() - 0.5) * 0.17, rough: Math.floor(random() * 1e6) }))
  // How far the paper is torn in at this height, and how wide the frayed part is.
  const torn = ends.map(({ lean, rough }) => Array.from({ length: Math.ceil(high * density) }, (_, i) => {
    const v = i / density - high / 2
    return [
      0.6 + lean * v + 1.3 * drift(rough, v / 5) + 0.8 * drift(rough + 500, v / 1.6) + 0.5 * grit(rough + 900 + i),
      0.3 + 1.2 * drift(rough + 1500, v / 1.1),
    ] as const
  }))
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const x = (px + 0.5) / density - wide / 2, y = (py + 0.5) / density - high / 2
      const u = x * cos + y * sin, v = y * cos - x * sin
      const row = Math.min(torn[0]!.length - 1, Math.max(0, Math.floor((v + high / 2) * density)))
      const [near, fray] = torn[u < 0 ? 0 : 1]![row]!
      const end = long / 2 - Math.abs(u) - near
      const edge = Math.min(end, tall / 2 - Math.abs(v))
      // A thin sheet dims the panel a little below it and to the right.
      const under = Math.min(end + (u < 0 ? -0.4 : 0.4), v + tall / 2 - 1, tall / 2 - v + 1)
      const shadow = 0.44 * step(-1.7, 0.5, under)
      const cover = Math.min(1, Math.max(0, edge * density + 0.5))
      if (cover === 0 && shadow === 0) continue
      const column = noise + Math.floor((u + wide) * density) * 57
      const streak = drift(column, v / 3.4 + 40 + grit(column + 11) * 9) - 0.5
      let light = 1 + (0.034 + 0.026 * Math.min(1, density - 1)) * streak +
        0.022 * (drift(noise + 9000, u / 21 + 9) - 0.5) - 0.02 * v / tall
      if (v < -tall / 2 + hair) light += 0.06
      if (v > tall / 2 - hair) light -= 0.11
      // Torn paper thins out into pale fibres.
      const frayed = end < fray ? 1 : 0
      light += 0.05 * frayed
      const sheet = cover * (0.95 - 0.03 * streak - 0.24 * frayed)
      const alpha = sheet + shadow * (1 - sheet)
      const at = (py * w + px) * 4
      for (let c = 0; c < 3; c++) data[at + c] = Math.min(255, paper[c]! * light) * sheet / alpha
      data[at + 3] = alpha * 255
    }
  }
  return picture
}

/** A name in marker, with the scale that fits it on the tape. A long one is
 * written narrower, not smaller. Nothing when a letter is missing. */
export function inMarker(text: string, seed: string, density: number) {
  const scale = capital / 100
  // Thin strokes turn grey on a coarse screen, so press a little harder there.
  const pen = { ...marker, width: marker.width + 3 * Math.max(0, 2 - density) }
  let writing = write(text, pen, seed)
  if (!writing) return
  const excess = writing.width * scale / room
  if (excess > 1) writing = write(text, { ...pen, set: pen.set / excess * 0.97, track: 18 }, seed)!
  return { ...writing, across: scale * Math.min(1, room / (writing.width * scale)), down: scale }
}

/** Tape with a name on it, or the bare tape when a letter is missing from the
 * alphabet, so that the caller can set the name in type. */
export function drawTape(canvas: HTMLCanvasElement, text: string, seed: string, density: number) {
  const random = dice(`${seed}/tilt`)
  const tilt = (random() - 0.5) * 0.017
  const picture = strip(seed, density, tilt)
  canvas.width = picture.width
  canvas.height = picture.height
  const context = canvas.getContext('2d')!
  context.putImageData(picture, 0, 0)
  const name = inMarker(text, seed, density)
  if (!name) return false
  context.setTransform(density, 0, 0, density, picture.width / 2, picture.height / 2)
  context.rotate(tilt + (random() - 0.5) * 0.008)
  context.scale(name.across, name.down)
  context.translate(-name.width / 2 + (random() - 0.5) * 20, -50)
  context.fillStyle = '#1b1c20'
  for (const stroke of name.strokes) context.fill(new Path2D(stroke))
  return true
}
