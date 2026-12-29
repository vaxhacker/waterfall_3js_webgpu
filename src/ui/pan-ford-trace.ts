import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { returnSeconds, type PanFordDesign } from '@waterfallsim/studio/scene/pan-ford-design'
import { fordFade, fordPhrase, touchOf } from '@waterfallsim/studio/scene/pan-ford-score'

export const traceNames = ['deep', 'reed', 'tail'] as const
export type TraceName = (typeof traceNames)[number]
export const traceColors: Record<TraceName, string> = { deep: '#caffed', reed: '#4aefc8', tail: '#68cafa' }
/** One phrase as three curves, from its first sixteenth to its last. */
export type Curves = Record<TraceName, Float32Array>

const turn = 2 * Math.PI
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
/** Leaves room above and below, however many notes pile up. */
function soften(x: number, high = 1.04, low = .7) {
  // tanh(0) = 0 and tanh′(0) = 1. Dividing by the remaining headroom inside tanh
  // and multiplying it back outside joins the straight trace at the same slope.
  // The two sides can still approach different limits.
  const most = x < 0 ? low : high, knee = most * .75
  return Math.abs(x) <= knee ? x : Math.sign(x) * (knee + (most - knee) * Math.tanh((Math.abs(x) - knee) / (most - knee)))
}

/** One pass of the phrase and its tail as a drawing. Every note stands where it
 * sounds, as tall as it is loud. Only a note that escapes has a tail, unless
 * `wet` shows them all. The waves are far slower than the pitch, or nobody
 * could see one. */
export function phraseCurves(s: PanFordDesign, seconds: number, { cycle = 0, wet = false } = {}): Curves {
  const count = 720
  const { steps, notes } = fordPhrase(s)
  const curves: Curves = { deep: new Float32Array(count + 1), reed: new Float32Array(count + 1), tail: new Float32Array(count + 1) }
  const depth = .32 + .88 * s.audioPanFordDepth / 100
  const reeds = (.02 + 1.24 * s.audioPanFordHarmonics / 100) * .9
  const mix = Math.min(1.15, .3 + s.audioPanFordSpace / 130), reach = s.audioPanFordTailDecay / seconds
  const spring = s.audioPanFordTail >= .5, drift = s.audioPanFordDrift / 100, hum = s.audioPanFordHum / 100
  const every = returnSeconds(s, 15 * steps / seconds) / seconds
  const throb = s.audioPanFordPulse / 100, throbs = Math.min(70, s.audioPanFordRate * seconds)
  for (const [i, note] of notes.entries()) {
    const at = note.step / steps, next = notes[(i + 1) % notes.length]!
    // Subtracting one before the wrap and adding it back gives a gap in (0,1]. A
    // lone note is a whole phrase from its next occurrence.
    const gap = ((next.step - note.step + steps - 1) % steps + 1) / steps
    const wave = clamp(gap * 1.1, .085, .24)
    const { velocity, echo } = touchOf(s, notes, i, cycle), size = velocity
    const ring = .03 + 1.4 * fordFade(s, note.length).fade / seconds
    const lead = wave * (.36 - .18 * s.audioPanFordTouch / 100), space = echo || wet ? mix : 0
    for (let j = 0; j <= count; j++) {
      const d = (j / count - at + 1) % 1, before = 1 - d
      const rise = Math.exp(-((before / lead) ** 2) * 1.5), end = .5 - .5 * Math.cos(Math.PI * clamp(before * 14))
      const bend = drift * .5 * Math.sin(turn * (3 * d + .1 * i)), angle = turn * d / wave + bend
      const dry = Math.exp(-2.4 * d / ring - d / wave * .5) * end, swell = 1 - throb * .24 * (.5 - .5 * Math.cos(turn * throbs * d))
      curves.deep[j]! += size * depth * (rise + dry * swell * Math.cos(angle))
      curves.reed[j]! += size * reeds * Math.exp(-3.1 * d / ring) * end * swell * clamp(d * 40) * Math.sin(1.62 * angle)
      const back = spring ? .4 + .9 * (.5 + .5 * Math.cos(turn * d / every)) ** 3 : 1
      curves.tail[j]! -= size * space * clamp(1 - d / reach) ** 1.6 * end * clamp(d * 35) * back * .8 * Math.sin(.83 * angle)
    }
  }
  for (let j = 0; j <= count; j++) {
    const slow = hum * .3 * Math.sin(turn * 3 * j / count) * Math.sin(Math.PI * j / count)
    curves.deep[j] = soften(curves.deep[j]! + slow)
    curves.reed[j] = soften(curves.reed[j]! + slow * .4, .81)
    curves.tail[j] = soften(curves.tail[j]! - slow * .3, .81)
  }
  return curves
}

export interface TracePlace { left: number; right: number; middle: number; tall: number }

/** Three lines with a faint weave between them. `chosen` keeps its line bright while the others step back. */
export function drawCurves(
  pen: CanvasRenderingContext2D, curves: Curves, { left, right, middle, tall }: TracePlace,
  chosen?: TraceName,
) {
  const count = curves.deep.length - 1
  const path = (name: TraceName, other?: TraceName, blend = 0) => {
    const from = curves[name], to = other ? curves[other] : from
    pen.beginPath()
    for (let i = 0; i <= count; i++) pen.lineTo(left + (right - left) * i / count, middle - tall * (from[i]! + (to[i]! - from[i]!) * blend))
  }
  pen.save()
  pen.lineCap = pen.lineJoin = 'round'
  for (const name of ['deep', 'reed'] as const) {
    pen.lineWidth = .72
    for (let i = 1; i < 11; i++) {
      const blend = i / 11, light = name === 'deep' ? .095 + .22 * (1 - blend) ** 2 : .09 + .16 * (1 - blend) ** 2
      path(name, 'tail', blend)
      pen.strokeStyle = `rgb(${name === 'deep' ? '112 255 222' : '97 200 255'} / ${light})`
      pen.stroke()
    }
  }
  for (const name of ['tail', 'reed', 'deep'] as const) {
    const bold = name === 'deep'
    pen.globalAlpha = chosen && chosen !== name ? .52 : 1
    path(name)
    pen.strokeStyle = '#00101773'
    pen.lineWidth = bold ? 4 : 3.1
    pen.stroke()
    pen.shadowColor = pen.strokeStyle = traceColors[name]
    pen.shadowBlur = 7 * pen.getTransform().a
    pen.lineWidth = bold ? 2.1 : 1.5
    pen.stroke()
    pen.shadowColor = 'transparent'
  }
  pen.restore()
}

// A unit-peak sine has RMS 1/√2. The √2 converts that reference to full height. A
// sine at one tenth the amplitude is down 20 dB and occupies 37/57 of this trace.
const quietest = -57
/** Height of a level from 0 to 1, on a decibel scale. */
export const traceHeight = (rms: number) =>
  rms > 0 ? clamp(1 - amplitudeDb(rms * Math.SQRT2) / quietest) : 0
