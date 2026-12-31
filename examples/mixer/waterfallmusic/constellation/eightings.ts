import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { chordGuard, voicePool, type Voice } from '@waterfallmusic/sdk/constellation/voices'

export const springs = [1, 2, 3, 4, 5, 6, 7, 8] as const
const intervals = [1, 2, 3, 4, 6, 8, 16, 32, 64, 128]
export const period = (p: Patch) => intervals[p.pulse!]!

function mix(levels: number[], ratios: number[], pans: number[]): Patch {
  const values: Patch = {}
  for (const n of springs) {
    values['level' + n] = levels[n - 1]!
    values['pan' + n] = pans[n - 1]!
    if (n > 1) values['ratio' + n] = ratios[n - 2]!
  }
  return values
}

const initial: Patch = {
  ...mix([114, 75, 43, 61, 29, 16, 36, 14], [2, 3, 4, 5, 6, 7, 8], [64, 88, 24, 48, 102, 40, 83, 18]),
  selected: 2,
  solo: 0,
  pulse: 3,
  gate: 70,
  velocity: 110,
  attack: 8,
  decay: 147,
  sustain: 52,
  release: 185,
  bend: 0,
  range: 2,
  wheel: 0,
  depth: 50,
}

function dial(
  key: string,
  label: string,
  min: number,
  max: number,
  unit = '',
  hidden = false,
  step = 1,
): Dial {
  return { key, label, min, max, step, unit, hidden, value: initial[key]! }
}

const dials: Dial[] = [
  {
    ...dial('pulse', 'Pulse', 0, intervals.length - 1),
    choices: ['1/16', '1/8', '3/16', '1/4', '3/8', '1/2', '1 whole', '2 whole', '4 whole', '8 whole'],
  },
  dial('gate', 'Gate', 5, 100, '%'),
  dial('velocity', 'Velocity', 1, 127),
  dial('attack', 'Attack', 2, 8002, ' ms'),
  dial('decay', 'Decay', 2, 6002, ' ms'),
  dial('sustain', 'Sustain', 0, 127),
  dial('release', 'Release', 5, 10005, ' ms'),
  dial('bend', 'Pitch bend', -100, 100, '%'),
  dial('range', 'Bend range', 2, 12, ' st'),
  dial('wheel', 'Mod wheel', 0, 100, '%'),
  dial('depth', 'Partial 2 wheel depth', -100, 100, '%'),
  dial('selected', 'Edit partial', 1, 8, '', true),
  dial('solo', 'Solo selection', 0, 1, '', true),
  ...springs.map(n => dial('level' + n, 'Level ' + n, 0, 127, '', true)),
  ...springs.map(n => dial('pan' + n, 'Pan ' + n, 0, 127, '', true)),
  ...springs.slice(1).map(n => dial('ratio' + n, 'Ratio ' + n, 0.1, 10, '×', true, 0.01)),
]

// Wheel depth is bipolar. At full travel ±100% spans an octave either way.
// Only the second partial moves. Its stored ratio survives a wheel sweep.
export function ratio(p: Patch, n: number) {
  if (n === 1) return 1
  const base = p['ratio' + n]!
  return n === 2 ? Math.min(10, Math.max(0.1, base * 2 ** ((p.wheel! * p.depth!) / 10000))) : base
}

export function partial(p: Patch, n: number) {
  const pan = p['pan' + n]! - 64
  const level = p.solo && p.selected !== n ? 0 : p['level' + n]!
  return { ratio: ratio(p, n), pan: pan / (pan < 0 ? 64 : 63), volume: level / 127 }
}

export function tuning(p: Patch, n: number, root: number, sampleRate: number) {
  const { ratio, pan, volume } = partial(p, n)
  const hz = root * 2 ** ((p.bend! * p.range!) / 1200) * ratio
  // Fade the last few percent below Nyquist, including at low offline sample rates.
  const band = Math.max(0, Math.min(1, (0.48 - hz / sampleRate) / 0.04))
  return { frequency: Math.min(hz, sampleRate * 0.48), pan, gain: volume * band * 0.11 }
}

type Point = { time: number; value: number }

// Linear envelope knots in audio clock seconds. A short gate can release partway
// through either ramp. It never forces an attack to finish early.
export function envelope(
  p: Patch,
  time: number,
  seconds: number,
  hold = (period(p) * seconds * p.gate!) / 100,
): Point[] {
  const attack = p.attack! / 1000
  const decay = p.decay! / 1000
  const sustain = (p.sustain! / 127) * (p.velocity! / 127)
  const points = [{ time, value: 0 }]
  if (hold > attack) points.push({ time: time + attack, value: 1 })
  if (hold > attack + decay) points.push({ time: time + attack + decay, value: sustain })
  const value = hold <= attack ? hold / attack : 1 - (1 - sustain) * Math.min(1, (hold - attack) / decay)
  points.push({ time: time + hold, value }, { time: time + hold + p.release! / 1000, value: 0 })
  return points
}

export function amplitude(points: Point[], time: number) {
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]!
    const b = points[i]!
    if (time >= a.time && time <= b.time)
      return a.value + ((b.value - a.value) * (time - a.time)) / (b.time - a.time)
  }
  return 0
}

/** Eight sines behind one contour. The pattern owns a set, and so does each
 * note of a channel. */
function pipes(ctx: BaseAudioContext, output: AudioNode, start = 0) {
  const contour = ctx.createGain()
  contour.gain.value = 0
  contour.connect(output)
  const bank = springs.map(n => {
    const tone = ctx.createOscillator()
    const level = ctx.createGain()
    const pan = ctx.createStereoPanner()
    level.gain.value = 0
    tone.connect(level).connect(pan).connect(contour)
    tone.start(start)
    return { n, tone, level, pan, last: undefined as ReturnType<typeof tuning> | undefined }
  })
  return {
    bank,
    amp: contour.gain,
    tune(p: Patch, root: number) {
      const now = ctx.currentTime
      for (const voice of bank) {
        const { last, tone, level, pan } = voice
        const next = tuning(p, voice.n, root, ctx.sampleRate)
        if (!last) {
          tone.frequency.value = next.frequency
          pan.pan.value = next.pan
          level.gain.value = next.gain
        } else {
          if (next.frequency !== last.frequency) tone.frequency.setTargetAtTime(next.frequency, now, 0.008)
          if (next.pan !== last.pan) pan.pan.setTargetAtTime(next.pan, now, 0.008)
          if (next.gain !== last.gain) level.gain.setTargetAtTime(next.gain, now, 0.008)
        }
        voice.last = next
      }
    },
    close() {
      contour.disconnect()
      for (const { tone, level, pan } of bank) {
        tone.stop()
        tone.disconnect()
        level.disconnect()
        pan.disconnect()
      }
    },
  }
}

/** Preserve the ramp already in flight, then damp it over 3 ms. This works
 * with offline lookahead too, without reading AudioParam.value. */
function damp(amp: AudioParam, points: Point[], cut: number, end: number, level = 1) {
  amp.cancelScheduledValues(cut)
  amp.linearRampToValueAtTime(amplitude(points, cut) * level, cut)
  amp.linearRampToValueAtTime(0, end)
}

const polyphony = 8

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const organ = pipes(ctx, output)
  type Note = Voice & { tune(p: Patch, root: number): void }
  const held = voicePool<Note>(ctx, polyphony, 0.003)
  const guard = chordGuard(ctx, output)
  let previous: Point[] = []
  let closed = false

  function update(p: Patch, root: number) {
    if (closed) return
    organ.tune(p, root)
    for (const note of held.voices) note.tune(p, root)
  }

  return {
    update,
    /** Note 45 is the shared root. The key sets how long the note is held. */
    trigger(p, { time, seconds, root }, note, velocity, duration) {
      if (closed) return
      if (!Number.isInteger(note) || note < 0 || note > 127) return
      if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
      const start = Math.max(time, ctx.currentTime)
      held.room(start)
      const interval = 2 ** ((note - 45) / 12)
      const level = velocity / 508
      const points = envelope(p, start, seconds, duration)
      const end = points.at(-1)!.time
      const { amp, bank, tune, close } = pipes(ctx, guard.input(), start)
      const stop = (when: number) => {
        for (const { tone } of bank) tone.stop(when)
      }
      const draw = (from: number) => {
        for (const { time, value } of points)
          if (time > from) amp.linearRampToValueAtTime(value * level, time)
        stop(end)
      }
      let changed = 0
      const voice = held.add({
        at: start,
        end,
        tune: (p, root) => tune(p, root * interval),
        yield(when) {
          changed = when
          damp(amp, points, when, when + 0.003, level)
          // A note that has not begun stays silent.
          stop(when > start ? when + 0.003 : start)
        },
        resume() {
          amp.cancelScheduledValues(changed)
          amp.linearRampToValueAtTime(amplitude(points, changed) * level, changed)
          draw(changed)
        },
        close() {
          bank[0]!.tone.onended = null
          close()
        },
      })
      voice.tune(p, root)
      amp.setValueAtTime(0, start)
      draw(start)
      bank[0]!.tone.onended = close
    },
    recall: held.recall,
    pulse(p, { time, seconds, step, root }) {
      if (closed || step % period(p)) return
      if (!organ.bank[0]!.last) update(p, root)
      const { amp } = organ
      if (previous.length && previous[previous.length - 1]!.time > time - 0.003)
        damp(amp, previous, Math.max(time - 0.003, ctx.currentTime), time)
      else amp.setValueAtTime(0, time)
      previous = envelope(p, time, seconds)
      for (const point of previous.slice(1)) amp.linearRampToValueAtTime(point.value, point.time)
    },
    close() {
      if (closed) return
      closed = true
      organ.close()
      held.close()
      guard.close()
    },
  }
}

export const device: Module = {
  tone: ['attack', 'decay', 'sustain', 'release'],
  id: 'eightings',
  title: 'Eight Springs Resort',
  kind: 'instrument',
  midi: true,
  sustains: true,
  accent: '#ffb275',
  help: 'Drag a drawbar to mix its sine tone. Tap a number to tune, pan or solo that partial. Velocity sets sustain. The mod wheel moves partial 2.',
  dials,
  presets: [
    { name: 'Poolside organ', patch: initial },
    {
      name: 'Glass lanterns',
      patch: {
        ...initial,
        ...mix(
          [85, 105, 73, 30, 62, 40, 19, 28],
          [2.76, 4.08, 1.41, 5.39, 6.82, 8.15, 9.33],
          [64, 42, 89, 33, 113, 68, 12, 87],
        ),
        attack: 3,
        decay: 580,
        sustain: 10,
        release: 1250,
        pulse: 5,
        gate: 48,
        range: 7,
        depth: -75,
      },
    },
    {
      name: 'Mirage choir',
      patch: {
        ...initial,
        ...mix(
          [87, 80, 80, 52, 56, 47, 41, 18],
          [0.99, 1.01, 2, 1.99, 3.01, 4, 4.98],
          [64, 4, 124, 28, 103, 45, 92, 20],
        ),
        attack: 740,
        decay: 1600,
        sustain: 108,
        release: 1900,
        pulse: 7,
        gate: 88,
        range: 12,
        depth: 8,
      },
    },
  ],
  create,
}
