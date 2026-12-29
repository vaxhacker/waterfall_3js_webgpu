import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { barsOf, wfLayerKeys, type Wf2080Key, type WfSound } from '@waterfallsim/studio/scene/wf2080-design'
import { wfCutoff, wfDamping, wfFrame, wfLevel } from '@waterfallsim/studio/scene/wf2080-processor'
import { wfDegree, wfNotes } from '@waterfallsim/studio/scene/wf2080-score'
import { moodOf, moodStep } from '@waterfallsim/studio/scene/mood-design'
import { pitchName } from '@waterfallsim/studio/scene/note'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { DotDisplay } from '@waterfallsim/studio/ui/dot-display'

export const wfPages = ['Tone', 'Swell', 'Motion', 'Chord'] as const
export type WfPage = (typeof wfPages)[number]
/** The page that draws what a setting does. The layers are on all of them,
 * and Volume and Sound have none. */
export const pageOf: Partial<Record<Wf2080Key, WfPage>> = {
  audioWf2080Bright: 'Tone',
  audioWf2080Bloom: 'Swell', audioWf2080Attack: 'Swell', audioWf2080Release: 'Swell',
  audioWf2080Sweep: 'Motion', audioWf2080Speed: 'Motion', audioWf2080Drift: 'Motion',
  audioWf2080Ensemble: 'Motion', audioWf2080Width: 'Motion',
  audioWf2080Hold: 'Chord',
}

export interface WfView {
  page: WfPage
  settings: Settings
  sound: WfSound
  /** The marked layer, from 0. */
  layer: number
  bar: number
  /** Shown in place of the key and tempo while nothing plays. */
  status: string
}
export const wfScreen = (phone: boolean) => ({ width: phone ? 228 : 240, height: phone ? 116 : 145 })
/** Where the four layers sit on the Tone page, in dots. */
export function layerRows(height: number, width: number) {
  const top = 15, row = Math.floor((height - 13 - top) / 4)
  return { top, row, width: Math.floor(width * 0.36), from: 12, reach: Math.floor(width * 0.36) - 17 }
}

const seconds = (s: number) => (s < 10 ? s.toFixed(1) : s.toFixed(0)) + ' s'
const plain = (note: string) => note.replace('♯', '#').replace('♭', 'b').replace(/-?\d+$/, '')

/** The marked layer is drawn whole, the others thinned out. */
const thinned = (whole: boolean) => (x: number, y: number) => whole || (x + y) % 3 > 0

/** The four layers and their levels stay beside every picture. */
function layers(d: DotDisplay, { settings: s, sound, layer }: WfView) {
  const { top, row, width: list, from, reach } = layerRows(d.height, d.width)
  sound.layers.forEach((t, i) => {
    const y = top + i * row, on = i === layer, bar = y + row - 9
    if (on) d.box(0, y - 1, list, row - 1)
    d.text(String(i + 1), 3, y + (row - 9 >> 1), !on)
    d.text(t.wave, from, y + 1, !on)
    const level = Math.round(s[wfLayerKeys[i as 0 | 1 | 2 | 3]] / 120 * reach)
    d.box(from, bar + 2, reach, 1, !on)
    d.box(from, bar + 1, level, 3, !on)
    d.box(from + level - 1, bar - 1, 3, 7, !on)
  })
  return { left: list + 5, width: d.width - list - 7 }
}
interface Area { left: number; width: number }

function tone(d: DotDisplay, { settings: s, sound, layer }: WfView, { left: x0, width }: Area) {
  const top = 15, high = d.height - 13 - top - 10, base = top + high
  // From 60 Hz to 16 kHz.
  const span = 8.06, place = (octave: number) => octave / span * width
  for (let octave = 1; octave < 8; octave++) for (let y = top; y < base; y += 4) d.dot(x0 + place(octave), y)
  d.box(x0, base, width, 1)
  const curves = sound.layers.map((t, i) => {
    const damping = wfDamping(t.resonance), trim = Math.min(1, 0.55 + 0.4 * damping)
    const open = Math.max(-0.4, wfCutoff(t.cutoff, s)), level = Math.sqrt(wfLevel(t.level, s[wfLayerKeys[i as 0 | 1 | 2 | 3]]))
    return { open, y(x: number) {
      const r = 2 ** (x / width * span - open), q = (1 - r * r) ** 2
      const gain = level * trim / Math.sqrt((q + (1.25 * r) ** 2) * (q + (damping * r) ** 2))
      return base - Math.max(0, Math.min(1.12, (amplitudeDb(gain + 1e-9) + 30) / 37)) * (high - 4)
    } }
  })
  const marked = curves[layer]!
  for (let x = 0; x < width; x++) for (let y = Math.round(marked.y(x)); y < base; y++) if (x % 2 && y % 2) d.dot(x0 + x, y)
  curves.forEach((curve, i) => {
    const show = thinned(i === layer)
    d.curve(x0, width, curve.y, (x, y) => y < base && show(x, y))
    if (i === layer) d.curve(x0, width, x => curve.y(x) + 1, (_, y) => y < base)
  })
  const taken: [number, number][] = []
  for (const i of [0, 1, 2, 3].filter(i => i !== layer).concat(layer)) {
    const curve = curves[i]!, at = Math.max(4, Math.min(width - 5, place(curve.open)))
    const x = Math.round(x0 + at), high = top + 5, low = base - 6
    const wanted = Math.round(Math.max(high, Math.min(low, curve.y(at))))
    // The nearest free place above or below. Four numbers always fit, unless
    // the curves crowd them, and then two may touch.
    const y = [0, 11, -11, 22, -22, 33, -33, 44, -44].map(step => wanted + step).find(y => y >= high && y <= low &&
      !taken.some(([a, b]) => Math.abs(a - x) < 10 && Math.abs(b - y) < 11)) ?? wanted
    taken.push([x, y])
    d.box(x - 5, y - 5, 11, 11, false)
    d.box(x - 4, y - 5, 9, 11)
    if (i !== layer) d.box(x - 3, y - 4, 7, 9, false)
    d.text(String(i + 1), x - 2, y - 3, i !== layer)
  }
  d.text('60', x0, base + 3)
  d.text('1k', x0 + place(4.06) - 5, base + 3)
  d.text('16k', d.width - 19, base + 3)
}

/** Name and value pairs in one line above a drawing. */
function facts(d: DotDisplay, { left, width }: Area, entries: readonly string[]) {
  const pitch = width / entries.length
  for (const [i, entry] of entries.entries()) d.text(entry, Math.round(left + i * pitch), 15)
}

function swell(d: DotDisplay, { settings: s, sound, layer }: WfView, area: Area) {
  const frame = wfFrame(sound, s), t = frame.tones[layer]!
  facts(d, area, [`in ${seconds(t.attack)}`, `out ${seconds(t.release)}`])
  const top = 28, base = d.height - 25, high = base - top, { left, width } = area
  // A held note in the first part, then its release. Both share one scale.
  const attack = Math.max(...frame.tones.map(({ attack }) => attack)), release = Math.max(...frame.tones.map(({ release }) => release))
  const held = attack * 1.25, scale = (held + release * 0.75) / width, off = Math.round(held / scale)
  const shape = (tone: typeof t) => (x: number) => {
    // r(2 − r) = 1 − (1 − r)² reaches 75% at half attack and meets sustain with
    // zero slope. exp(−6.9) ≈ .001 gives −60 dB per release time. The plot shows
    // about 45 dB of the longest decay.
    const rise = Math.min(1, x * scale / tone.attack), level = rise * (2 - rise)
    return base - high * level * (x > off ? Math.exp(-6.9 * (x - off) * scale / tone.release) : 1)
  }
  d.box(left, base, width, 1)
  for (let y = top; y < base; y += 3) d.dot(left + off, y)
  // Bloom: the dotted area is how far the filter has opened.
  const mine = shape(t)
  for (let x = 0; x < width; x++) {
    const open = Math.min(1, x * scale / (0.8 + 2.6 * t.attack)), closed = Math.min(1, frame.bloom / 4 * (1 - open * (2 - open)))
    for (let y = Math.round(mine(x) + (base - mine(x)) * closed); y < base; y++) if (x % 2 && y % 2) d.dot(left + x, y)
  }
  frame.tones.forEach((tone, i) => {
    d.curve(left, width, shape(tone), thinned(i === layer))
    if (i === layer) d.curve(left, width, x => mine(x) + 1)
  })
  d.text('Note on', left, base + 3)
  d.text('Note off', Math.max(left + 48, Math.min(left + off - 10, d.width - 50)), base + 3)
}

function motion(d: DotDisplay, { settings: s, sound, layer }: WfView, area: Area) {
  const frame = wfFrame(sound, s)
  facts(d, area, [`One sweep ${seconds(frame.sweepTime)}`])
  const top = 28, base = d.height - 25, middle = (top + base) / 2, half = (base - top) / 2 - 1, { left, width } = area
  const minute = 60 / width
  for (let x = 0; x < width; x += 4) d.dot(left + x, middle)
  for (let i = 0; i < 4; i++) {
    // Drift is the finer wobble on each slow sweep.
    const drift = frame.tones[i]!.drift
    const y = (x: number) => {
      const at = x * minute
      // The phase inside the parentheses is in cycles. Layer i takes sweepTime /
      // (1 − .137i) seconds per turn. A 12 s sweep lasts 20.37 s on layer four
      // even with drift off.
      const sweep = Math.tanh(frame.sweep / 1.2) * Math.sin(2 * Math.PI * (at / frame.sweepTime * (1 - 0.137 * i) + 0.29 * i))
      const wander = drift * 0.13 * (0.6 * Math.sin(at * 0.62 + i * 2) + 0.4 * Math.sin(at * 1.7 + i))
      return middle - half * Math.max(-1, Math.min(1, sweep + wander))
    }
    d.curve(left, width, y, thinned(i === layer))
    if (i === layer) d.curve(left, width, x => y(x) + 1)
  }
  d.box(left, base, width, 1)
  d.text('0', left, base + 3)
  d.text('30 s', left + width / 2 - 10, base + 3)
  d.text('60 s', d.width - 25, base + 3)
}

function chord(d: DotDisplay, { settings: s, sound, bar }: WfView, area: Area) {
  const bars = barsOf(sound, s), shown = 8, first = bars ? Math.floor(bar / bars) : 0
  // Stay on one page of eight chords and move the mark along it.
  const page = Math.floor(first / shown) * shown
  facts(d, area, bars ? [`${bars} bar${bars > 1 ? 's' : ''} each`, `${(bars * 240 / s.audioTempo).toFixed(1)} s`] : ['One chord', 'held'])
  const top = 28, base = d.height - 25, { left, width } = area, columns = bars ? shown : 1, pitch = width / columns
  const chords = Array.from({ length: columns }, (_, i) => {
    const at = (page + i) * bars, voices = wfNotes(sound, s, at)
    return { hz: [...new Set(voices.flat())].sort((a, b) => a - b), root: moodStep(s, sound.scale.notes[wfDegree(sound, s, at)] ?? 0) }
  })
  // On the log₂ axis one semitone occupies 1/12 unit at every pitch. A minimum
  // half-octave span leaves room around a unison and keeps the scale finite.
  const all = chords.flatMap(({ hz }) => hz).map(Math.log2), low = Math.min(...all), high = Math.max(...all, low + 0.5)
  chords.forEach(({ hz, root }, i) => {
    const x = Math.round(left + i * pitch), w = Math.round(pitch) - 2, now = page + i === first
    if (now) d.box(x, top, w, base - top)
    for (const note of hz) {
      const y = Math.round(base - 7 - (Math.log2(note) - low) / (high - low) * (base - top - 12))
      d.box(x + 2, y, w - 4, 3, !now)
    }
    const name = plain(pitchName(s.audioRoot * 2 ** (root / 12)))
    d.text(name, x + (w - d.measure(name) >> 1), base + 3)
  })
  d.box(left, base, width, 1)
}

const draw: Record<WfPage, (d: DotDisplay, view: WfView, area: Area) => void> = { Tone: tone, Swell: swell, Motion: motion, Chord: chord }

export function paintWf2080(canvas: HTMLCanvasElement, view: WfView, phone: boolean) {
  const { width, height } = wfScreen(phone), d = new DotDisplay(width, height), { settings: s, sound, page, status } = view
  const name = d.measure(sound.name) + 6
  d.box(0, 0, name, 11)
  d.text(sound.name, 3, 2, false)
  const right = status || `${plain(pitchName(s.audioRoot))} ${moodOf(s)?.name ?? sound.scale.name} ${Math.round(s.audioTempo)}`
  d.text(right, width - d.measure(right) - 2, 2)
  d.box(0, 11, width, 1)
  draw[page](d, view, layers(d, view))
  const tab = width / wfPages.length
  wfPages.forEach((label, i) => {
    const x = Math.round(i * tab), w = Math.round(tab) - 2, on = label === page
    if (on) d.box(x, height - 10, w, 10)
    else {
      d.box(x, height - 10, w, 1)
      d.box(x, height - 10, 1, 10)
      d.box(x + w - 1, height - 10, 1, 10)
    }
    d.text(label, x + (w - d.measure(label) >> 1), height - 8, !on)
  })
  d.paint(canvas)
}
