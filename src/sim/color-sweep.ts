/**
 * Synesthesia: a line sweeps across the picture in time with the music, and
 * the colors under it become sidechain sources. This file holds its settings
 * and the arithmetic. gpu/picture-reader.ts fetches the picture, and
 * ui/synesthesia.ts is the window. Nothing here changes the picture.
 */
import { defineDials } from './dials'
import { settingGroup } from './setting-group'

export const sweepPaths = ['Left to right', 'Right to left', 'There and back'] as const
export const sweepWheels = ['Rainbow', 'Newton', 'Scriabin', 'Five tones'] as const
export type SweepWheel = (typeof sweepWheels)[number]

export const sweepSettings = settingGroup({
  lock: 'Modulation',
  dials: defineDials({
    sweepBars: [2, 'Sweep length', 1, 8, 1, 'bars',
      'Set how many bars the line takes to cross the picture, at the tempo of the music.'],
    sweepHeight: [50, 'Reading height', 0, 100, 1, '%',
      'Move the part of the line that reads colors up or down the picture.'],
    sweepSpan: [36, 'Reading size', 4, 100, 1, '%',
      'Read a small spot, or average the colors along more of the line.'],
    sweepSense: [60, 'Color sensitivity', 0, 100, 1, '%',
      'Choose how small a change of color plays a note. At 100% every step plays one.'],
  }),
  choices: {
    sweepPath: ['Left to right', 'Sweep direction', sweepPaths,
      'Choose which way the line crosses the picture.'],
    sweepWheel: ['Rainbow', 'Colors to notes', sweepWheels,
      'Choose which color plays which note. Bright colors play an octave higher.'],
  },
  words: 'synesthesia synaesthesia color colour hear sweep scan',
})
export const sweepKeys = Object.keys(sweepSettings.defaults) as (keyof typeof sweepSettings.defaults)[]
export type Sweep = typeof sweepSettings.defaults

/** Saved in scenes. Never renumber these. */
export const colorLanes = [
  { id: 33, name: 'Color light', tip: 'Follow how bright the picture is under the line in Synesthesia.' },
  { id: 34, name: 'Color strength', tip: 'Follow how strong the color is under the line in Synesthesia. Gray is silent.' },
  { id: 35, name: 'Color warmth', tip: 'Rise over red, orange and yellow, and fall over green, blue and violet. Gray rests in the middle.' },
  { id: 36, name: 'Color note', tip: 'Follow the note of the color under the line, across two octaves. Map it to a pitch.' },
  { id: 37, name: 'Color change', tip: 'Fire when the line enters another color. Map it to a strike to play a note.' },
] as const
export type ColorLane = (typeof colorLanes)[number]['id']
const [light, strength, warmth, note, change] = colorLanes.map(({ id }) => id) as [33, 34, 35, 36, 37]
export const colorLane = { light, strength, warmth, note, change } as const
export const isColorLane = (id: number) => id >= light && id <= change

/** Colors move sound and nothing else. A picture that followed its own colors
 * would change them, follow the change, and flicker. */
export const hearsColor = (key: string) => key.startsWith('audio')
/** Whether anything follows the colors. Nothing is read from the graphics
 * card for a scene where nothing does. */
export function followsColor(s: { routes: Partial<Record<string, number>>, chainLanes: Partial<Record<string, number>> }) {
  for (const key in s.chainLanes) if (isColorLane(s.chainLanes[key]!) && hearsColor(key) && (s.routes[key] ?? 0) & 16) return true
  return false
}

/** The picture is read as a small mosaic. A row of 64 pixels is also the
 * shortest row that a graphics card can copy. */
export const mosaicWidth = 64
export const mosaicHeight = 36

/** Two steps make a beat, so the line reads eighth notes. */
const ticksPerStep = 2
export const stepsPerBar = 16 / ticksPerStep
/** Darker than this is silent. */
const dark = .16
/** Weaker than this has no color of its own, only light. */
export const gray = .035
export const octaves = 24

const clamp = (x: number) => Math.min(1, Math.max(0, x))

/** Where the line stands at a sixteenth note, from 0 at the left to 1. */
export function sweepPosition(s: Pick<Sweep, 'sweepBars' | 'sweepPath'>, tick: number) {
  const turns = Math.max(0, tick) / (16 * Math.max(1, Math.round(s.sweepBars)))
  const along = turns % 1
  if (s.sweepPath === 'Right to left') return 1 - along
  return s.sweepPath === 'There and back' && Math.floor(turns) % 2 ? 1 - along : along
}

/** One reading in OKLab: how light it is, then its place between green and
 * red, and between blue and yellow. */
export interface Tone { l: number, a: number, b: number }
export const strengthOf = ({ a, b }: Tone) => Math.hypot(a, b)
export const hueOf = ({ a, b }: Tone) => (Math.atan2(b, a) * 180 / Math.PI + 360) % 360

/** The colors that a wheel names, by their hue in OKLab, and the note of each
 * in half steps above the root. */
interface Spoke { name: string, hue: number, note: number }
const spokes = (...list: [string, number, number][]): readonly Spoke[] => list.map(([name, hue, note]) => ({ name, hue, note }))
export const wheels: Record<SweepWheel, { about: string, spokes: readonly Spoke[] }> = {
  Rainbow: {
    about: 'Five notes that always sound good together, from red up to violet.',
    spokes: spokes(['Red', 25, 0], ['Yellow', 85, 2], ['Green', 145, 4], ['Blue', 245, 7], ['Violet', 315, 9]),
  },
  // His circle of seven colors stands on a scale that starts at D.
  Newton: {
    about: 'Isaac Newton’s circle of seven colors, each with a note of the old church scale.',
    spokes: spokes(['Red', 25, 0], ['Orange', 55, 2], ['Yellow', 100, 3], ['Green', 145, 5], ['Blue', 235, 7], ['Indigo', 275, 9], ['Violet', 318, 10]),
  },
  // Neighbors are a fifth apart. The two steel grays are in noteOf.
  Scriabin: {
    about: 'The composer’s light keyboard, from red round the circle of fifths.',
    spokes: spokes(['Red', 25, 0], ['Orange', 58, 7], ['Yellow', 100, 2], ['Green', 145, 9], ['Sky blue', 220, 4], ['Blue', 248, 11], ['Bright blue', 268, 6], ['Violet', 298, 1], ['Lilac', 325, 8]),
  },
  // Gong is yellow, shang white, jue green, zhi red and yu black.
  'Five tones': {
    about: 'The five notes and five colors of old China. White and black have a note too.',
    spokes: spokes(['Yellow', 90, 0], ['Green', 160, 4], ['Red', 25, 7]),
  },
}
const pentatonic = [0, 2, 4, 7, 9]

const apart = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)
export function spokeOf(wheel: SweepWheel, tone: Tone) {
  if (strengthOf(tone) < gray) return
  const hue = hueOf(tone)
  return wheels[wheel].spokes.reduce((near, spoke) => apart(spoke.hue, hue) < apart(near.hue, hue) ? spoke : near)
}
/** The note of a color, in half steps above the root, over two octaves.
 * What is lighter than `middle` plays in the upper one. */
export function noteOf(wheel: SweepWheel, tone: Tone, middle = .55) {
  const high = tone.l >= middle ? 12 : 0
  const spoke = spokeOf(wheel, tone)
  if (spoke) return spoke.note + high
  // Gray has light and nothing else.
  if (wheel === 'Scriabin') return (tone.l < .45 ? 3 : 10) + high
  if (wheel === 'Five tones') return (tone.l < .45 ? 9 : 2) + high
  const step = Math.min(9, Math.floor(clamp((tone.l - dark) / (.95 - dark)) * 10))
  return pentatonic[step % 5]! + 12 * Math.floor(step / 5)
}

/** How different two colors look. Hue counts for more than light, or every
 * ripple in white water would be a new color. */
const contrast = (x: Tone, y: Tone) => Math.hypot(.8 * (x.l - y.l), 2.6 * (x.a - y.a), 2.6 * (x.b - y.b))
const needed = (sense: number) => .3 * (1 - clamp(sense / 100)) ** 1.6

const linear = Float32Array.from({ length: 256 }, (_, i) => {
  const value = i / 255
  return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4
})
const cells = 3 * mosaicWidth * mosaicHeight

/** What the line hears. It keeps the last picture that arrived, and the one
 * each step began with, so that a glint cannot change a note half way. */
export class PictureColors {
  private readonly live = new Float32Array(cells)
  private readonly held = new Float32Array(cells)
  private ready = false
  private step = -1
  private middle = { l: .55, height: -1, span: -1 }
  private observers = 0
  /** The sixteenth note that is heard now, kept here for the window. */
  tick = 0
  /** Width over height of the picture it came from. */
  aspect = 16 / 9

  get seen() { return this.ready }
  /** An open window wants pictures, even if nothing follows them. */
  get watched() { return this.observers > 0 }
  watch() {
    this.observers++
    return () => { this.observers-- }
  }
  clear() {
    this.ready = false
    this.step = -1
  }

  /** Take a mosaic of display colors, four bytes to a pixel. `blend` is how
   * much of the picture before it stays, which settles grain and glitter. */
  receive(pixels: Uint8Array, blend = 0) {
    const { live } = this, keep = this.ready ? blend : 0
    for (let i = 0, j = 0; j < cells; i += 4, j += 3) {
      const r = linear[pixels[i]!]!, g = linear[pixels[i + 1]!]!, b = linear[pixels[i + 2]!]!
      const x = Math.cbrt(.4122214708 * r + .5363325363 * g + .0514459929 * b)
      const y = Math.cbrt(.2119034982 * r + .6806995451 * g + .1073969566 * b)
      const z = Math.cbrt(.0883024619 * r + .2817188376 * g + .6299787005 * b)
      live[j] = keep * live[j]! + (1 - keep) * (.2104542553 * x + .793617785 * y - .0040720468 * z)
      live[j + 1] = keep * live[j + 1]! + (1 - keep) * (1.9779984951 * x - 2.428592205 * y + .4505937099 * z)
      live[j + 2] = keep * live[j + 2]! + (1 - keep) * (.0259040371 * x + .7827717662 * y - .808675766 * z)
    }
    if (!this.ready) this.held.set(live)
    this.ready = true
  }

  /** The color at a place along the picture, over the reading part of the line. */
  at(s: Pick<Sweep, 'sweepHeight' | 'sweepSpan'>, x: number, data = this.live): Tone {
    const middle = (1 - s.sweepHeight / 100) * mosaicHeight, half = Math.max(.5, s.sweepSpan / 200 * mosaicHeight)
    const top = Math.min(mosaicHeight - 1, Math.max(0, Math.floor(middle - half))), end = Math.max(top + 1, Math.min(mosaicHeight, Math.ceil(middle + half)))
    const across = Math.min(mosaicWidth - 1, Math.max(0, x * mosaicWidth - .5))
    const left = Math.floor(across), mix = across - left, next = left < mosaicWidth - 1 ? 3 : 0
    let l = 0, a = 0, b = 0
    for (let row = top; row < end; row++) {
      const i = 3 * (row * mosaicWidth + left)
      l += data[i]! + mix * (data[i + next]! - data[i]!)
      a += data[i + 1]! + mix * (data[i + next + 1]! - data[i + 1]!)
      b += data[i + 2]! + mix * (data[i + next + 2]! - data[i + 2]!)
    }
    const rows = end - top
    return { l: l / rows, a: a / rows, b: b / rows }
  }

  /** The light that parts the two octaves. It is the average along the line's
   * way, so a night scene has bright places too. */
  private parting({ sweepHeight: height, sweepSpan: span }: Sweep) {
    const { middle } = this
    if (middle.height !== height || middle.span !== span) {
      let l = 0
      for (let x = 0; x < 16; x++) l += this.at({ sweepHeight: height, sweepSpan: span }, (x + .5) / 16, this.held).l
      this.middle = { l: Math.min(.65, Math.max(.35, l / 16)), height, span }
    }
    return this.middle.l
  }

  /** The step a tick falls in: its color, its note, and how hard it plays.
   * A strength of zero is a rest. */
  beat(s: Sweep, tick: number) {
    const step = Math.floor(Math.max(0, tick) / ticksPerStep)
    if (step !== this.step) {
      this.step = step
      this.held.set(this.live)
      this.middle.height = -1
    }
    // The middle of the step. Its edges often fall between two colors, and a
    // mix of both would strike once for itself and once for the second color.
    const x = sweepPosition(s, (step + .5) * ticksPerStep), tone = this.at(s, x, this.held)
    const before = this.at(s, sweepPosition(s, (Math.max(0, step - 1) + .5) * ticksPerStep), this.held)
    // A slow line meets a soft change in many small steps. It still strikes
    // where one color of the wheel gives way to the next.
    const enters = spokeOf(s.sweepWheel, tone) !== spokeOf(s.sweepWheel, before)
    const fresh = s.sweepSense >= 100 || contrast(tone, before) > needed(s.sweepSense) * (enters ? .25 : 1)
    const plays = this.ready && tone.l > dark && (fresh || step % (stepsPerBar * Math.max(1, Math.round(s.sweepBars))) === 0)
    return { step, x, tone, note: noteOf(s.sweepWheel, tone, this.parting(s)), hit: plays ? .55 + .45 * clamp(strengthOf(tone) / .15) : 0 }
  }
}

/** One color source at a sixteenth note, from 0 to 1. */
export function colorSignal(s: Sweep, tick: number, id: number, picture?: PictureColors) {
  if (!picture?.seen || !Number.isFinite(tick) || tick < 0) return 0
  if (id === note) return picture.beat(s, tick).note / octaves
  if (id === change) {
    const { step, hit } = picture.beat(s, tick)
    // Falls silent before the next step, so that each strike is heard as one.
    return hit * clamp(1 - (tick / ticksPerStep - step) / .7) ** 2
  }
  const tone = picture.at(s, sweepPosition(s, tick))
  if (id === light) return clamp((tone.l - .1) / .8)
  if (id === strength) return clamp((strengthOf(tone) - .01) / .15)
  // The warm half of the color circle has its middle at orange.
  return id === warmth ? clamp(.5 + (tone.a * .5 + tone.b * .866) / .2) : 0
}
