import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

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
  touch: 1,
  poly: 1,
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
  {
    ...dial('touch', 'Velocity response', 0, 1),
    choices: ['Sustain', 'Peak and sustain'],
    legacyValue: 0,
    added: true,
  },
  { ...dial('poly', 'Envelopes', 0, 1), choices: ['Shared', '16 voices'], legacyValue: 0, added: true },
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
export function envelope(p: Patch, time: number, seconds: number): Point[] {
  const hold = (period(p) * seconds * p.gate!) / 100
  const attack = p.attack! / 1000
  const decay = p.decay! / 1000
  // The velocity-sensitive envelope peaks at the strike strength. Only
  // the sustain product is squared, including when the gate cuts decay.
  const velocity = p.velocity! / 127
  const peak = p.touch ? velocity : 1
  const level = (p.sustain! / 127) * velocity
  const sustain = p.touch ? level * level : level
  const points = [{ time, value: 0 }]
  if (hold > attack) points.push({ time: time + attack, value: peak })
  if (hold > attack + decay) points.push({ time: time + attack + decay, value: sustain })
  const value =
    hold <= attack ? peak * (hold / attack) : peak - (peak - sustain) * Math.min(1, (hold - attack) / decay)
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

function springVoice(ctx: BaseAudioContext, output: AudioNode) {
  const contour = ctx.createGain()
  contour.gain.value = 0
  contour.connect(output)
  const bank = springs.map(n => {
    const tone = ctx.createOscillator()
    const level = ctx.createGain()
    const pan = ctx.createStereoPanner()
    level.gain.value = 0
    tone.connect(level).connect(pan).connect(contour)
    tone.start()
    return { n, tone, level, pan, last: undefined as ReturnType<typeof tuning> | undefined }
  })
  let previous: Point[] = []
  let interval = 1

  function update(p: Patch, root: number) {
    const now = ctx.currentTime
    for (const voice of bank) {
      const { last, tone, level, pan } = voice
      const next = tuning(p, voice.n, root * interval, ctx.sampleRate)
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
  }

  return {
    update,
    get end() {
      return previous.at(-1)?.time ?? -Infinity
    },
    strike(p: Patch, time: number, seconds: number, root: number, reference: number) {
      const ratio = p.poly && reference > 0 ? root / reference : 1
      if (!bank[0]?.last) {
        interval = ratio
        update(p, reference)
      } else if (interval !== ratio) {
        // Retune a reused bank at its silent attack, never during the tail
        // that is still playing when the host queues this strike.
        interval = ratio
        for (const part of bank) {
          const next = tuning(p, part.n, root, ctx.sampleRate)
          part.tone.frequency.setValueAtTime(next.frequency, time)
          // High notes may also move a partial into or out of the Nyquist fade.
          if (next.gain !== part.last?.gain) part.level.gain.setValueAtTime(next.gain, time)
          if (next.pan !== part.last?.pan) part.pan.pan.setValueAtTime(next.pan, time)
          part.last = next
        }
      }
      const amp = contour.gain
      // Preserve the ramp already in flight, then damp the old note over 3 ms.
      // This works with offline lookahead too, without reading AudioParam.value.
      if (this.end > time - (p.poly ? 0 : 0.003)) {
        const cut = Math.max(time - 0.003, ctx.currentTime)
        amp.cancelScheduledValues(cut)
        amp.linearRampToValueAtTime(amplitude(previous, cut), cut)
        amp.linearRampToValueAtTime(0, time)
      } else {
        amp.setValueAtTime(0, time)
      }
      previous = envelope(p, time, seconds)
      for (const point of previous.slice(1)) amp.linearRampToValueAtTime(point.value, point.time)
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

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  // Allocate banks only when tails actually overlap. Reuse an idle bank
  // first, then steal the oldest strike with the existing 3 ms fade.
  const voices = [springVoice(ctx, output)]
  let reference: number | undefined
  return {
    update(p, root) {
      reference = root
      for (const voice of voices) voice.update(p, root)
    },
    pulse(p, { time, seconds, step, root }) {
      let voice = voices[0]
      if (!voice || step % period(p)) return
      if (p.poly) {
        const idle = voices.findIndex(v => v.end <= time)
        if (idle < 0 && voices.length < 16) voice = springVoice(ctx, output)
        else voice = voices.splice(Math.max(0, idle), 1)[0] ?? voice
        voices.push(voice)
        if (voice.end > time) time = Math.max(time, ctx.currentTime + 0.003)
      }
      voice.strike(p, time, seconds, root, reference ?? root)
    },
    close() {
      for (const voice of voices) voice.close()
      voices.length = 0
    },
  }
}

export const device: Module = {
  tone: ['attack', 'decay', 'sustain', 'release', 'touch', 'poly'],
  id: 'eightings',
  title: 'Eight Springs Resort',
  kind: 'instrument',
  accent: '#ffb275',
  help: 'Drag a drawbar to mix its sine tone. Tap a number to tune, pan or solo that partial. Velocity shapes the envelope. The mod wheel moves partial 2.',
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
