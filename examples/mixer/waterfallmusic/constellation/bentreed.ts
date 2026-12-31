import { soundVersion } from '@waterfallmusic/sdk/devices/types'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

export const center = 32
export const last = 2 * center
export const quantum = 1 / 4096
export const inputAt = (index: number) => (index - center) / center
const clamp = (n: number) => Math.max(-1, Math.min(1, n))
const snap = (n: number) => Math.round(clamp(n) / quantum) * quantum
const points = Array.from({ length: last + 1 }, (_, i) => i)
const editable = points.filter(i => i !== center)
const key = (index: number) => 'y' + index

/** Zero is an anchor. Even a hand-drawn rectifier must go quiet with its source. */
export function outputAt(patch: Patch, index: number): number {
  return index === center ? 0 : (patch[key(index)] ?? inputAt(index))
}

export function curve(sample: (x: number, index: number) => number): Patch {
  return Object.fromEntries(editable.map(i => [key(i), snap(sample(inputAt(i), i))]))
}

export function table(patch: Patch) {
  return Float32Array.from(points, i => outputAt(patch, i))
}

/** Preview the interpolated transfer before DC filtering and the return trim. */
export function transfer(patch: Patch, sample: number) {
  const index = (1 + clamp(sample * 10 ** (patch.drive! / 20))) * center
  const i = Math.floor(index)
  const a = outputAt(patch, i)
  return a + (index - i) * (outputAt(patch, Math.ceil(index)) - a)
}

/** A straight stroke fills skipped columns, including on right-to-left sweeps. */
export function stroke(from: number, a: number, to: number, b: number): Patch {
  const edit: Patch = { cursor: to }
  for (let i = Math.min(from, to); i <= Math.max(from, to); i++) {
    if (i === center) continue
    const value = from === to ? b : a + ((i - from) / (to - from)) * (b - a)
    edit[key(i)] = snap(value)
  }
  return edit
}

export function mirror(patch: Patch, source: 1 | -1) {
  return curve((x, i) => (x * source > 0 ? outputAt(patch, i) : -outputAt(patch, last - i)))
}

export function smooth(patch: Patch) {
  return curve((_, i) => {
    const lo = Math.max(0, i - 1)
    const hi = Math.min(last, i + 1)
    let sum = 0
    for (let j = lo; j <= hi; j++) sum += outputAt(patch, j)
    return sum / (hi - lo + 1)
  })
}

export function randomize(patch: Patch) {
  const seed = ((patch.seed ?? 0) + 1) & 0xffff
  let state = seed + 1
  return {
    seed,
    ...curve(() => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0
      return (state / 0x80000000 - 1) * 0.25
    }),
  }
}

export function nullCurve() {
  return { drive: 0, output: 1, ...curve(x => x) }
}

const program = (drive: number, sample: (x: number) => number): Patch => ({
  drive,
  stereo: 1,
  output: 1,
  seed: 0,
  cursor: 40,
  ...curve(sample),
})
// A second knee on positive peaks keeps both mirror directions audible on first use.
const brass = program(6, x =>
  x < 0
    ? 0.83 * Math.tanh(2.6 * x)
    : 0.38 * Math.tanh(6 * x) + 0.285 * (Math.tanh(8 * (x - 0.58)) + Math.tanh(4.64)),
)

// Both the shaper and the step filter used a one-channel speaker downmix.
// Crossfade *before* processing, so a live edit never switches the signal
// abruptly or collapses a filter's stereo history.
export const stereoDial: Dial = {
  key: 'stereo',
  label: 'Channels',
  min: 0,
  max: 1,
  step: 1,
  choices: ['Mono', 'Stereo'],
  value: 1,
  legacyValue: 0,
  added: true,
}

/** Start on the selected path. Subsequent changes fade with complementary gains. */
export function fadePair(context: BaseAudioContext, a: GainNode, b: GainNode, seconds = 0.008) {
  let previous: number | undefined
  return (mix: number) => {
    if (mix === previous) return
    if (previous === undefined) {
      a.gain.value = 1 - mix
      b.gain.value = mix
    } else {
      a.gain.setTargetAtTime(1 - mix, context.currentTime, seconds)
      b.gain.setTargetAtTime(mix, context.currentTime, seconds)
    }
    previous = mix
  }
}

export function effectInput(context: BaseAudioContext, destination: AudioNode) {
  const input = context.createGain()
  const mono = context.createGain()
  const stereo = context.createGain()
  mono.channelCount = 1
  mono.channelCountMode = 'explicit'
  input.connect(mono).connect(destination)
  input.connect(stereo).connect(destination)
  const width = fadePair(context, mono, stereo)
  return {
    input,
    // A patch without the choice goes by its version.
    update: (p: Patch) => width(p.stereo ?? p.soundVersion ?? 0),
    close() {
      input.disconnect()
      mono.disconnect()
      stereo.disconnect()
    },
  }
}

const dials: Dial[] = [
  soundVersion,
  { ...stereoDial },
  {
    key: 'output',
    label: 'Output',
    min: 0,
    max: 1,
    step: 0.01,
    value: 1,
    legacyValue: 0.48,
    added: true,
    unit: '×',
  },
  { key: 'drive', label: 'Drive', min: 0, max: 24, step: 0.5, value: brass.drive!, unit: ' dB' },
  { key: 'cursor', label: 'Input point', min: 0, max: last, step: 1, value: brass.cursor!, hidden: true },
  { key: 'seed', label: 'Random seed', min: 0, max: 65535, step: 1, value: 0, hidden: true },
  ...editable.map(i => ({
    key: key(i),
    label: 'Output at ' + inputAt(i),
    min: -1,
    max: 1,
    step: quantum,
    value: brass[key(i)]!,
    hidden: true,
  })),
]

function create(context: BaseAudioContext, output: AudioNode): Processor {
  const input = context.createGain()
  const channels = effectInput(context, input)
  const blockDC = context.createBiquadFilter()
  blockDC.type = 'highpass'
  blockDC.frequency.value = 14
  blockDC.Q.value = -3
  const headroom = context.createGain()
  let level: number | undefined
  blockDC.connect(headroom)
  // The high-pass can overshoot even a bounded transfer. Keep the
  // straight portion at unity and round only the last 5% of full scale.
  const guard = context.createWaveShaper()
  guard.curve = Float32Array.from({ length: 4001 }, (_, i) => {
    const x = (i - 2000) / 2000
    return Math.abs(x) <= 0.95 ? x : Math.sign(x) * (0.95 + 0.05 * Math.tanh((Math.abs(x) - 0.95) / 0.05))
  })
  let guarded: boolean | undefined

  function branch() {
    const shaper = context.createWaveShaper()
    shaper.oversample = '2x'
    const mix = context.createGain()
    mix.gain.value = 0
    input.connect(shaper).connect(mix).connect(blockDC)
    return { shaper, mix }
  }

  let live = branch()
  let idle = branch()
  let previous: Float32Array | undefined
  let drive = -1
  let ready = 0
  return {
    input: channels.input,
    update(patch) {
      channels.update(patch)
      const now = context.currentTime
      const nextLevel = patch.output ?? (patch.soundVersion ? 1 : 0.48)
      // Untouched mono songs retain their original signal path.
      const protect = !!patch.stereo || nextLevel !== 0.48
      if (guarded !== protect) {
        if (guarded) guard.disconnect()
        if (guarded !== undefined) headroom.disconnect()
        if (protect) headroom.connect(guard).connect(output)
        else headroom.connect(output)
        guarded = protect
      }
      if (nextLevel !== level) {
        if (level === undefined) headroom.gain.value = nextLevel
        else headroom.gain.setTargetAtTime(nextLevel, now, 0.008)
        level = nextLevel
      }
      if (drive !== patch.drive) {
        drive = patch.drive!
        const gain = 10 ** (drive / 20)
        if (previous) input.gain.setTargetAtTime(gain, now, 0.008)
        else input.gain.value = gain
      }

      // The rack supplies the latest patch every frame. Coalesce faster drawings
      // until the old branch is silent so no audible table changes in place.
      if (now < ready) return
      const old = previous
      if (old && editable.every(i => old[i] === outputAt(patch, i))) return
      const next = table(patch)
      previous = next
      if (!old) {
        live.shaper.curve = next
        live.mix.gain.value = 1
        return
      }
      idle.shaper.curve = next
      ready = now + 0.008
      live.mix.gain.setValueAtTime(1, now).linearRampToValueAtTime(0, ready)
      idle.mix.gain.setValueAtTime(0, now).linearRampToValueAtTime(1, ready)
      const swap = live
      live = idle
      idle = swap
    },
    pulse() {},
    close() {
      channels.close()
      for (const node of [input, live.shaper, live.mix, idle.shaper, idle.mix, blockDC, headroom, guard])
        node.disconnect()
    },
  }
}

export const device: Module = {
  id: 'bentreed',
  title: 'Bent Reed Saloon',
  kind: 'effect',
  accent: '#ffcb81',
  help: 'The drawn curve maps input level to output level. Zero stays silent. Drive pushes the signal into the bends.',
  dials,
  create,
  presets: [
    { name: 'Brass bend', patch: brass },
    { name: 'Soft clip', patch: program(6, x => Math.tanh(2.5 * x)) },
    { name: 'Hard clip', patch: program(6, x => clamp(2.5 * x)) },
    { name: 'Rattlesnake', patch: program(9, x => 0.74 * Math.sin(2.25 * Math.PI * x)) },
    { name: 'Half moon', patch: program(12, x => Math.max(0, Math.tanh(3 * x))) },
  ],
}
