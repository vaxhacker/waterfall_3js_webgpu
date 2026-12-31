// The metronome and the count-in.
//
// It is not part of the song. Its ticks go straight to the loudspeaker, past the
// mixer and the master, so no level, effect, export or print ever has them. They
// are booked ahead on the audio clock. The timer only books more of them, so a
// late timer never moves a tick.

import { type PerformanceClock, soundingLaps } from '@waterfallmusic/sdk/loop-clock'
import { type BeatUnit, beatSteps, type Measure } from '@waterfallmusic/sdk/time-signature'

/** The bars that can be counted before the song starts. */
export const countIns = [0, 1, 2, 4] as const
export type CountIn = (typeof countIns)[number]

/** How far apart the ticks are, in sixteenths. A triplet puts three in the time
 * of two. */
export const rhythms = {
  '1/2': 8,
  '1/4': 4,
  '1/8': 2,
  '1/16': 1,
  '1/2T': 16 / 3,
  '1/4T': 8 / 3,
  '1/8T': 4 / 3,
  '1/16T': 2 / 3,
} as const
export type Division = keyof typeof rhythms
export type Rhythm = 'auto' | Division
export const divisions = Object.keys(rhythms) as Division[]

export const metronomeSounds = ['Beep', 'Click', 'Wood'] as const
export type MetronomeSound = (typeof metronomeSounds)[number]

export interface MetronomeSettings {
  on: boolean
  countIn: CountIn
  /** What was chosen. In a bar that it does not fit, the beat of the signature
   * is used until it fits again. */
  rhythm: Rhythm
  sound: MetronomeSound
  /** Tick only while a track is armed. The count-in is always for those. */
  onlyRecording: boolean
}
export const quietMetronome: MetronomeSettings = {
  on: false,
  countIn: 0,
  rhythm: 'auto',
  sound: 'Beep',
  onlyRecording: false,
}

/** Whether ticks of this length fill the bar, so that each bar starts on one. */
export function fitsBar(division: Division, { length }: Measure) {
  const count = length / rhythms[division]
  return Math.abs(count - Math.round(count)) < 1e-9
}
/** The distance between two ticks in this bar, in sixteenths. */
export function tickSteps(rhythm: Rhythm, measure: Measure) {
  return rhythm !== 'auto' && fitsBar(rhythm, measure) ? rhythms[rhythm] : beatSteps(measure.unit)
}
/** What the setting comes to in this bar. */
export const heardRhythm = (rhythm: Rhythm, measure: Measure): Rhythm =>
  rhythm !== 'auto' && fitsBar(rhythm, measure) ? rhythm : 'auto'

export interface Tick {
  /** Seconds on the audio clock. */
  readonly at: number
  /** The first tick of a bar. */
  readonly accent: boolean
}
interface Score extends Measure {
  readonly tempo: number
  readonly bars: number
  readonly seconds: number
}
// A tick on the edge of two windows belongs to the first. A nanosecond, below
// one sample.
const edge = 1e-9

/** The ticks of a count-in that ends at `start`, later than `from` and up to
 * `until`. */
export function* countInTicks(
  { tempo, ...measure }: Pick<Score, 'tempo' | 'length' | 'unit'>,
  start: number,
  bars: number,
  steps: number,
  from: number,
  until: number,
): Generator<Tick> {
  const span = steps * (15 / tempo)
  const perBar = Math.round(measure.length / steps)
  for (let left = bars * perBar; left > 0; left--) {
    const at = start - left * span
    if (at > until + edge) return
    if (at > from + edge) yield { at, accent: left % perBar === 0 }
  }
}

/** The ticks of the song itself in the same window. They are straight, also in a
 * swung song, and follow it through every jump of the loop. */
export function* songTicks(
  clock: PerformanceClock,
  score: Score,
  steps: number,
  from: number,
  until: number,
): Generator<Tick> {
  const span = steps * (15 / score.tempo)
  const perBar = Math.round(score.length / steps)
  for (const { base, from: opens, to } of soundingLaps(clock, score, from, until))
    for (let i = Math.max(0, Math.ceil((opens - edge) / span)); i * span < to - edge; i++) {
      const at = base + i * span
      if (at > until + edge) break
      if (at > from + edge) yield { at, accent: i % perBar === 0 }
    }
}

const storageKey = 'waterfallmusic.metronome.v1'
/** Keep the choices of this desk in the browser. The switch itself starts off, so
 * that no page begins to tick because of last week. */
export function rememberMetronome(
  metronome: Metronome,
  signal: AbortSignal,
  storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => window.localStorage,
) {
  try {
    const { countIn, rhythm, sound, onlyRecording } = {
      ...quietMetronome,
      ...JSON.parse(storage().getItem(storageKey) ?? '{}'),
    }
    metronome.set({ countIn, rhythm, sound, onlyRecording })
  } catch {
    // Damaged or blocked storage leaves the usual settings.
  }
  const save = () => {
    const { on: _, ...choices } = metronome.describe()
    try {
      storage().setItem(storageKey, JSON.stringify(choices))
    } catch {
      // The choices still hold until the page is closed.
    }
  }
  metronome.addEventListener('change', save, { signal })
}

/** One tick as samples, from -1 to 1. They are computed, never loaded. */
export function tickSound(sound: MetronomeSound, accent: boolean, rate: number) {
  const seconds = sound === 'Click' ? 0.012 : 0.06
  const out = new Float32Array(Math.ceil(seconds * rate))
  // The accent is a fifth higher, which carries on small speakers as well.
  const pitch = accent ? 1.5 : 1
  const wave = (hertz: number, time: number) => Math.sin(2 * Math.PI * hertz * pitch * time)
  // The same noise every time, so that two ticks are never told apart by it.
  let seed = 1
  for (let i = 0; i < out.length; i++) {
    const time = i / rate
    // Half a millisecond to rise. The end fades to nothing over the last fifth.
    const shape = Math.min(1, time / 0.0005) * Math.min(1, (out.length - i) / (out.length / 5))
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0
    const noise = seed / 2 ** 31
    out[i] =
      shape *
      (sound === 'Beep'
        ? wave(1000, time) * Math.exp(-time / 0.018)
        : sound === 'Click'
          ? (0.6 * noise + 0.4 * wave(2400, time)) * Math.exp(-time / 0.002)
          : // Two partials of a small wooden block, the upper one gone sooner.
            0.7 * wave(820, time) * Math.exp(-time / 0.012) +
            0.3 * wave(2170, time) * Math.exp(-time / 0.005))
  }
  return out
}

/** Loud enough beside a full mix, with room for both. */
const level = 0.35
/** How far ahead ticks are booked, in seconds. A busy page can miss many of the
 * 16 ms timers without a gap. */
const lookahead = 0.25

/** The running ticks of one desk. The transport starts, feeds and stops it. */
export class Metronome extends EventTarget {
  private settings = quietMetronome
  private output: GainNode | undefined
  private sounds = new Map<string, AudioBuffer>()
  private booked = new Set<{ at: number; source: AudioBufferSourceNode }>()
  private through = -Infinity
  private plan = ''

  get on() {
    return this.settings.on
  }
  describe(): MetronomeSettings {
    return { ...this.settings }
  }
  set(patch: Partial<MetronomeSettings>) {
    const next = { ...this.settings, ...patch }
    if (
      !countIns.includes(next.countIn) ||
      (next.rhythm !== 'auto' && !divisions.includes(next.rhythm)) ||
      !metronomeSounds.includes(next.sound) ||
      typeof next.on !== 'boolean' ||
      typeof next.onlyRecording !== 'boolean'
    )
      throw RangeError('Unknown metronome setting')
    this.settings = next
    this.dispatchEvent(new Event('change'))
  }
  /** Book the ticks that come up. `armed` says whether a track would record. */
  schedule(
    context: BaseAudioContext,
    clock: PerformanceClock & { start: number; end: number },
    score: Score,
    armed: boolean,
    countIn: number,
  ) {
    const { on, onlyRecording, rhythm, sound } = this.settings
    const now = context.currentTime
    const steps = tickSteps(rhythm, score)
    const audible = on && (armed || !onlyRecording)
    // Anything that would change a tick that is already booked.
    const plan = [audible, steps, sound, score.unit, clock.loop?.version].join()
    if (plan !== this.plan) {
      this.plan = plan
      this.cancel(now)
      this.through = Math.min(this.through, now)
    }
    // A timer that slept leaves out what is past.
    const from = Math.max(this.through, now - 0.005)
    const until = Math.min(clock.end - 2 * edge, now + lookahead)
    if (until <= from) return
    if (countIn)
      for (const tick of countInTicks(score, clock.start, countIn, steps, from, until))
        this.book(context, tick)
    if (audible && until >= clock.start - edge)
      for (const tick of songTicks(clock, score, steps, Math.max(from, clock.start - 2 * edge), until))
        this.book(context, tick)
    this.through = until
  }
  private book(context: BaseAudioContext, { at, accent }: Tick) {
    const { sound } = this.settings
    if (this.output?.context !== context) {
      this.output = context.createGain()
      this.output.gain.value = level
      this.output.connect(context.destination)
      this.sounds.clear()
    }
    const name = sound + accent
    let buffer = this.sounds.get(name)
    if (!buffer) {
      const samples = tickSound(sound, accent, context.sampleRate)
      buffer = new AudioBuffer({
        numberOfChannels: 1,
        length: samples.length,
        sampleRate: context.sampleRate,
      })
      buffer.getChannelData(0).set(samples)
      this.sounds.set(name, buffer)
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(this.output)
    source.start(Math.max(at, context.currentTime))
    const entry = { at, source }
    this.booked.add(entry)
    source.onended = () => {
      this.booked.delete(entry)
      source.disconnect()
    }
  }
  /** Take back what has not begun. A tick that sounds may end. */
  private cancel(now: number) {
    for (const entry of this.booked) {
      if (entry.at <= now) continue
      entry.source.stop()
      entry.source.disconnect()
      this.booked.delete(entry)
    }
  }
  stop() {
    if (this.output) this.cancel(-Infinity)
    this.output?.disconnect()
    this.output = undefined
    this.sounds.clear()
    this.booked.clear()
    this.through = -Infinity
    this.plan = ''
  }
}
