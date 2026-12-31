import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const lowHz = 8.1757
export const highHz = 12543
export const capacity = 32
const a2 = 110
const limit = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))

// The drawings are voiced at A2. The host supplies the actual root at playback.
export function tuneHz(hz: number) {
  return Number(limit(hz, lowHz, highHz).toFixed(4))
}

export function noteToHz(note: number) {
  return tuneHz(a2 * 2 ** ((note - 45) / 12))
}

export function hzToNote(hz: number) {
  return limit(45 + 12 * Math.log2(hz / a2), 0, 127)
}

export function activeCount(p: Patch) {
  return limit(Math.round(p.count!), 1, capacity)
}

export function spreadHz(hz: number, mean: number, spread: number) {
  return spread === 1 ? hz : mean + spread * (hz - mean)
}

/** Signed frequency reverses phase travel below zero. The mean includes only active slots. */
export function cloud(p: Patch, root = a2, sampleRate = Infinity) {
  const count = activeCount(p)
  // Independent sines add in power. Older banks budgeted for unison
  // instead, dividing each amplitude by the entire active count.
  const divisor = p.normalize ? Math.sqrt(count) : count
  const frequencies = Array.from({ length: count }, (_, i) => p[`hz${i + 1}`]!)
  const mean = frequencies.reduce((sum, value) => sum + value, 0) / count
  const ceiling = sampleRate * 0.47
  const ratio = p.transpose! * (root / a2)
  return frequencies.map((hz, i) => {
    const target = spreadHz(hz, mean, p.spread!) * ratio
    const frequency = limit(target, -ceiling, ceiling)
    // A stationary oscillator would contribute DC.
    const gain = frequency === 0 ? 0 : (0.8 * p.volume! * p[`amp${i + 1}`]!) / divisor
    return { frequency, gain }
  })
}

function program(ratios: number[], levels: number[], controls: Patch): Patch {
  const patch: Patch = {
    count: ratios.length,
    normalize: 1,
    spread: 1,
    transpose: 1,
    glide: 180,
    volume: 0.86,
    tuneSlot: 1,
    levelSlot: 1,
    ...controls,
  }
  for (let i = 0; i < capacity; i++) {
    // Leave a quiet harmonic extension in the parked slots.
    patch[`hz${i + 1}`] = tuneHz((ratios[i] ?? i + 1) * a2)
    patch[`amp${i + 1}`] = levels[i] ?? Number((1 / Math.sqrt(i + 1)).toFixed(3))
  }
  return patch
}

const initial = program(
  [1, 3, 2, 6, 4, 8, 9, 5, 2.006, 3.005, 1.004, 2.5],
  [0.98, 0.53, 0.84, 0.22, 0.46, 0.15, 0.1, 0.36, 0.67, 0.48, 0.64, 0.31],
  { tuneSlot: 4, levelSlot: 4 },
)

const presets = [
  {
    name: 'Reed bed',
    patch: program([1, 1.003, 2, 3, 5, 7], [0.92, 0.7, 0.48, 0.81, 0.42, 0.2], {
      transpose: 0.5,
      glide: 420,
      volume: 0.72,
    }),
  },
  {
    name: 'Buoy bells',
    patch: program(
      [1, 2.71, 5.17, 8.37, 12.1, 16.21, 8.39, 5.15],
      [0.97, 0.78, 0.55, 0.46, 0.36, 0.19, 0.23, 0.31],
      { tuneSlot: 3, levelSlot: 3, glide: 70, volume: 0.74 },
    ),
  },
  {
    name: 'Ice halo',
    patch: program(
      Array.from({ length: 24 }, (_, i) => 4 + 3.4 * Math.sin((i * Math.PI) / 12)),
      Array.from({ length: 24 }, (_, i) => Number((0.65 + 0.3 * Math.cos((i * Math.PI) / 6)).toFixed(3))),
      // Narrow spread keeps these 24 tones nearly in phase at the attack.
      { tuneSlot: 7, levelSlot: 7, spread: 0.08, transpose: 2, glide: 2600, volume: 0.35 },
    ),
  },
]

function dial(key: string, label: string, min: number, max: number, step: number, hidden = false): Dial {
  return { key, label, min, max, step, hidden, value: initial[key]! }
}

type Ramp = { from: number; to: number; start: number; end: number }

export function rampValue(ramp: Ramp, time: number) {
  if (time >= ramp.end) return ramp.to
  if (time <= ramp.start) return ramp.from
  return ramp.from + ((ramp.to - ramp.from) * (time - ramp.start)) / (ramp.end - ramp.start)
}

// Remember the scheduled line so an interrupted glide resumes at its exact current value.
// Repeated host updates to the same target must not restart a five-second ramp.
function controller(param: AudioParam, initialValue: number, at: number) {
  let ramp: Ramp = { from: initialValue, to: initialValue, start: at, end: at }
  param.setValueAtTime(initialValue, at)
  return (value: number, time: number, seconds: number, regroup = false) => {
    if (ramp.to === value && (!regroup || time >= ramp.end)) return
    const current = rampValue(ramp, time)
    param.cancelScheduledValues(time)
    param.setValueAtTime(seconds ? current : value, time)
    if (seconds) param.linearRampToValueAtTime(value, time + seconds)
    ramp = { from: current, to: value, start: time, end: time + seconds }
  }
}

function voice(context: BaseAudioContext, output: AudioNode, hz: number, time: number) {
  const oscillator = context.createOscillator()
  oscillator.type = 'sine'
  const gain = context.createGain()
  const pitch = controller(oscillator.frequency, hz, time)
  const level = controller(gain.gain, 0, time)
  oscillator.connect(gain)
  gain.connect(output)
  oscillator.start(time)
  return {
    pitch,
    level,
    close() {
      oscillator.stop()
      oscillator.disconnect()
      gain.disconnect()
    },
  }
}

export function createBank(context: BaseAudioContext, output: AudioNode): Processor {
  const voices: ReturnType<typeof voice>[] = []
  let previous: ReturnType<typeof cloud> = []
  let onset: number | undefined
  let closed = false
  function apply(p: Patch, root: number, time: number) {
    const tones = cloud(p, root, context.sampleRate)
    for (const [i, tone] of tones.entries()) {
      voices[i] ??= voice(context, output, tone.frequency, time)
      const channel = voices[i]
      channel.pitch(tone.frequency, time, p.glide! / 1000)
    }
    // Retarget unfinished fades together so a change of count or gain law
    // interpolates the whole mix with the same weights.
    if (tones.length !== previous.length || tones.some((tone, i) => tone.gain !== previous[i]!.gain)) {
      voices.forEach((channel, i) => {
        channel.level(tones[i]?.gain ?? 0, time, 0.014, true)
      })
    }
    previous = tones
  }
  return {
    pulse(p, frame) {
      if (closed || onset !== undefined) return
      onset = Math.max(context.currentTime, frame.time)
      apply(p, frame.root, onset)
    },
    update(p, root) {
      if (closed || onset === undefined) return
      apply(p, root, Math.max(onset, context.currentTime))
    },
    close() {
      closed = true
      for (const channel of voices) channel.close()
      voices.length = 0
    },
  }
}

export const device: Module = {
  tone: ['count', 'spread', 'glide', 'volume', 'normalize'],
  id: 'glasslake',
  title: 'Lake-O-Phone',
  kind: 'instrument',
  accent: '#85ead6',
  help: 'Draw pitch above and strength below. Pick a sine for exact tuning. Values use A2 as the starting point and follow the shared root.',
  dials: [
    dial('count', 'Sines', 1, capacity, 1),
    {
      ...dial('normalize', 'Divide by', 0, 1, 1),
      legacyValue: 0,
      added: true,
      choices: ['Sines', '√ Sines'],
    },
    { ...dial('spread', 'Spread', 0, 5, 0.01), unit: '×' },
    { ...dial('transpose', 'Transpose', -5, 5, 0.01), unit: '×' },
    { ...dial('glide', 'Glide', 0, 5000, 1), unit: ' ms' },
    dial('volume', 'Bank volume', 0, 1, 0.01),
    dial('tuneSlot', 'Frequency sine', 1, capacity, 1, true),
    dial('levelSlot', 'Amplitude sine', 1, capacity, 1, true),
    ...Array.from({ length: capacity }, (_, i) => [
      dial(`hz${i + 1}`, `Sine ${i + 1} frequency`, lowHz, highHz, 0.0001, true),
      dial(`amp${i + 1}`, `Sine ${i + 1} amplitude`, 0, 1, 0.001, true),
    ]).flat(),
  ],
  presets,
  create: createBank,
}
