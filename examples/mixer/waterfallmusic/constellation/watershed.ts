import type { Dial, Frame, Module, Patch } from '@waterfallmusic/sdk/constellation/types'
import { bufferNotes, strikeStore } from '@waterfallmusic/sdk/constellation/voices'

export const banks = ['A', 'B', 'C'] as const
export type Bank = (typeof banks)[number]
export const waves = ['Sine', 'Triangle', 'Ramp', 'Pulse']
export const routes = ['Drive, EQ, echo', 'EQ, drive, echo', 'Echo, EQ, drive', 'Echo, drive, EQ']
export const fields = [
  { key: 'ratio', label: 'Ratio', min: 0.25, max: 6, step: 0.25, unit: '×' },
  { key: 'shape', label: 'Bend', min: -80, max: 80, step: 1, unit: '%' },
  { key: 'level', label: 'Level', min: 0, max: 100, step: 1, unit: '%' },
  { key: 'pan', label: 'Pan', min: -100, max: 100, step: 1, unit: '' },
  { key: 'attack', label: 'Attack', min: 1, max: 90, step: 1, unit: '%' },
  { key: 'decay', label: 'Decay', min: 1, max: 100, step: 1, unit: '%' },
  { key: 'sustain', label: 'Sustain', min: 0, max: 100, step: 1, unit: '%' },
  { key: 'release', label: 'Release', min: 5, max: 150, step: 1, unit: '%' },
] as const

function bankControls(bank: Bank, wave: number, values: number[]): Dial[] {
  return [
    { key: `${bank}wave`, label: `${bank} wave`, min: 0, max: 3, step: 1, value: wave, hidden: true },
    ...fields.map((field, i) => ({
      ...field,
      key: bank + field.key,
      label: `${bank} ${field.label}`,
      value: values[i] ?? field.min,
      hidden: true,
    })),
  ]
}

export const matrixRows = [1, 2, 3, 4] as const
export const matrixSources = ['Steps', 'LFO', 'ADSR', 'DAHR']
export const matrixPeriods = [1, 2, 4, 8, 16, 32, 64]
export const matrixTargets = [
  'Off',
  'FM A to B',
  'FM C to B',
  'Ring mix',
  'A level',
  'B level',
  'C level',
  'A pan',
  'B pan',
  'C pan',
]
const destinationKeys = ['fromA', 'fromC', 'ring', 'Alevel', 'Blevel', 'Clevel', 'Apan', 'Bpan', 'Cpan']
export const matrixOutputs = [1, 2] as const
export const matrixSteps = [100, 25, -50, 50, -75, 0, 75, -25]
export const matrixStages = [
  { adsr: 'Attack', dahr: 'Delay', min: 1, max: 95, value: 15 },
  { adsr: 'Decay', dahr: 'Attack', min: 1, max: 100, value: 30 },
  { adsr: 'Sustain', dahr: 'Hold', min: 0, max: 100, value: 55 },
  { adsr: 'Release', dahr: 'Release', min: 1, max: 100, value: 35 },
]

// Hidden fields belong to the Music editor. Old patches start with all
// destinations disconnected, including users' edits to the factory programs.
function matrixDial(key: string, label: string, min: number, max: number, value: number): Dial {
  return { key, label, min, max, value, legacyValue: value, hidden: true, step: 1 }
}
function matrixDials(row: number) {
  const id = 'mod' + row
  const label = 'Mod ' + row + ' '
  return [
    matrixDial(id + 'source', label + 'source', 0, matrixSources.length - 1, row - 1),
    matrixDial(id + 'period', label + 'period', 0, matrixPeriods.length - 1, 3),
    ...matrixSteps.map((v, i) => matrixDial(id + 'step' + i, label + 'step ' + (i + 1), -100, 100, v)),
    ...matrixStages.map(({ min, max, value }, i) =>
      matrixDial(id + 'stage' + i, label + 'stage ' + (i + 1), min, max, value),
    ),
    ...matrixOutputs.flatMap(output => [
      matrixDial(id + 'to' + output, label + 'destination ' + output, 0, matrixTargets.length - 1, 0),
      { ...matrixDial(id + 'depth' + output, label + 'depth ' + output, -100, 100, 0), unit: '%' },
    ]),
  ]
}

const dials: Dial[] = [
  { key: 'stride', label: 'Note spacing', min: 1, max: 8, step: 1, value: 2, unit: ' steps' },
  { key: 'gate', label: 'Gate', min: 15, max: 100, step: 1, value: 83, unit: '%' },
  { key: 'stack', label: 'Stack', min: 1, max: 3, step: 1, value: 2 },
  { key: 'spread', label: 'Stack spread', min: 0, max: 40, step: 1, value: 8, unit: ' ct' },
  { key: 'fromA', label: 'FM A to B', min: -100, max: 100, step: 1, value: 42, unit: '%' },
  { key: 'fromC', label: 'FM C to B', min: -100, max: 100, step: 1, value: -23, unit: '%' },
  { key: 'fm', label: 'FM response', min: 0, max: 1, step: 1, value: 0, choices: ['Linear', 'Exponential'] },
  {
    key: 'tap',
    label: 'FM pickup',
    min: 0,
    max: 1,
    step: 1,
    value: 1,
    choices: ['Before envelope', 'After envelope'],
  },
  { key: 'sync', label: 'Sync to A', min: 0, max: 2, step: 1, value: 0, choices: ['Free', 'Soft', 'Hard'] },
  { key: 'ring', label: 'Ring mix', min: 0, max: 100, step: 1, value: 12, unit: '%' },
  { key: 'drive', label: 'Drive', min: 0, max: 100, step: 1, value: 24, unit: '%' },
  { key: 'tone', label: 'Low pass', min: 200, max: 16000, step: 50, value: 4600, unit: ' Hz' },
  { key: 'echo', label: 'Cross echo', min: 0, max: 80, step: 1, value: 32, unit: '%' },
  { key: 'route', label: 'Effect order', min: 0, max: 3, step: 1, value: 0, choices: routes },
  ...bankControls('A', 0, [2, 16, 28, -60, 2, 41, 11, 35]),
  ...bankControls('B', 0, [1, 4, 88, 0, 2, 64, 45, 68]),
  ...bankControls('C', 1, [3, -9, 18, 65, 6, 49, 20, 30]),
  { key: 'editor', label: 'Selected oscillator', min: 0, max: 2, step: 1, value: 1, hidden: true },
  ...[2, 1, 1, 0, 2, 0, 1, 1].flatMap((value, i) => [
    { key: `hit${i}`, label: `Accent ${i + 1}`, min: 0, max: 2, step: 1, value, hidden: true },
    {
      key: `pitch${i}`,
      label: `Interval ${i + 1}`,
      min: -12,
      max: 24,
      step: 1,
      value: [0, 7, 12, 0, 3, 0, 10, 7][i] ?? 0,
      hidden: true,
    },
  ]),
  matrixDial('editorMod', 'Selected modulator', 1, 4, 1),
  ...matrixRows.flatMap(matrixDials),
]
const initial: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
const tau = Math.PI * 2
const wrap = (n: number) => n - Math.floor(n)

/** tick is host time in sixteenths. age counts gate lengths since the
 * host onset. Envelopes restart for every strike. */
export function matrixSignal(p: Patch, row: number, tick: number, age: number) {
  const id = 'mod' + row
  const source = p[id + 'source'] ?? row - 1
  if (source < 2) {
    const phase = wrap(tick / (matrixPeriods[p[id + 'period'] ?? 3] ?? 8))
    if (source === 1) return Math.sin(tau * phase)
    const index = Math.floor(phase * 8)
    return (p[id + 'step' + index] ?? matrixSteps[index]!) / 100
  }
  const a = (p[id + 'stage0'] ?? 15) / 100
  const b = (p[id + 'stage1'] ?? 30) / 100
  const c = (p[id + 'stage2'] ?? 55) / 100
  const release = (p[id + 'stage3'] ?? 35) / 100
  const second = a + (1 - a) * b
  const t = Math.max(0, age)
  if (source === 2) {
    if (t < a) return t / a
    if (t < second) return 1 + ((c - 1) * (t - a)) / (second - a)
    return c * Math.max(0, 1 - Math.max(0, t - 1) / release)
  }
  if (t < a) return 0
  if (t < second) return (t - a) / (second - a)
  const end = second + c * (1 - second)
  return Math.max(0, 1 - Math.max(0, t - end) / release)
}

/** Sum signed routes before limiting a destination. The returned values
 * use the same units as the oscillator panel, without writing to the patch. */
export function matrixValues(p: Patch, tick: number, age: number) {
  const values = destinationKeys.map(key => p[key] ?? 0)
  for (const row of matrixRows) {
    const signal = matrixSignal(p, row, tick, age)
    for (const out of matrixOutputs) {
      const target = p[`mod${row}to${out}`] ?? 0
      if (target) values[target - 1] = values[target - 1]! + signal * (p[`mod${row}depth${out}`] ?? 0)
    }
  }
  return values.map((value, i) => Math.max(i >= 2 && i < 6 ? 0 : -100, Math.min(100, value)))
}

function hasMatrix(p: Patch) {
  return matrixRows.some(row =>
    matrixOutputs.some(out => p[`mod${row}to${out}`] && p[`mod${row}depth${out}`]),
  )
}

// A single trajectory serves every voice in a stack. Interpolate control
// points inside the strike to smooth steps without restarting oscillator phase.
const block = 32
function matrixCurve(p: Patch, f: Frame, rate: number, gate: number, n: number) {
  const data = new Float64Array(9 * (Math.ceil(n / block) + 1))
  const stepFrames = Math.max(1, rate * f.seconds)
  for (let frame = 0, j = 0; j < data.length; j += 9, frame += block) {
    const values = matrixValues(p, (f.step % 64) + frame / stepFrames, frame / gate)
    data[j] = values[0]! / 100
    data[j + 1] = values[1]! / 100
    data[j + 2] = values[2]! / 100
    for (let k = 0; k < 3; k++) {
      const angle = ((100 + values[6 + k]!) * Math.PI) / 400
      const level = values[3 + k]! / 100
      data[j + 3 + 2 * k] = level * Math.cos(angle)
      data[j + 4 + 2 * k] = level * Math.sin(angle)
    }
  }
  return data
}

export function oscillator(p: Patch, bank: Bank) {
  const value = (key: string) => p[bank + key] ?? 0
  const angle = ((100 + value('pan')) * Math.PI) / 400
  const level = value('level') / 100
  const attack = value('attack') / 100
  return {
    wave: value('wave'),
    shape: value('shape') / 100,
    ratio: value('ratio'),
    left: level * Math.cos(angle),
    right: level * Math.sin(angle),
    attack,
    decay: ((1 - attack) * value('decay')) / 100,
    sustain: value('sustain') / 100,
    release: value('release') / 100,
  }
}
type Osc = ReturnType<typeof oscillator>

// Envelope times are fractions of the note gate. Decay uses its remaining span.
export function envelope(o: Osc, t: number) {
  if (t < o.attack) return t / o.attack
  if (t < o.attack + o.decay) return 1 + ((o.sustain - 1) * (t - o.attack)) / o.decay
  if (t < 1) return o.sustain
  return o.sustain * Math.max(0, 1 - (t - 1) / o.release)
}

function edge(t: number, delta: number) {
  if (t < delta) return -((t / delta - 1) ** 2)
  if (t > 1 - delta) return ((t - 1) / delta + 1) ** 2
  return 0
}

// Phase warp preserves cycle length. Smooth wrap discontinuities on ramp and pulse.
function wave(kind: number, t: number, delta: number) {
  if (kind === 1) return 1 - 4 * Math.abs(t - 0.5)
  if (kind === 2) return 2 * t - 1 - edge(t, delta)
  if (kind === 3) return (t < 0.5 ? 1 : -1) + edge(t, delta) - edge(wrap(t + 0.5), delta)
  return Math.sin(tau * t)
}
export function sample(o: Osc, phase: number, delta: number) {
  return wave(o.wave, phase + o.shape * phase * (1 - phase), delta)
}

/** The three envelopes frame by frame. They depend on the panel and the gate
 * but not on the pitch, so the notes of a chord share them. */
function contour(o: Osc, gate: number, n: number) {
  const data = new Float64Array(n)
  // The release ends at a level of zero and stays there.
  const end = Math.min(n, Math.ceil(gate * (1 + o.release)) + 1)
  for (let i = 0; i < end; i++) data[i] = envelope(o, i / gate)
  return data
}
type Contours = { key: string; rows: Float64Array[] }

export function cellAt(p: Patch, step: number) {
  return Math.floor(Math.max(step, 0) / (p.stride ?? 2)) % 8
}

function effects(left: Float32Array, right: Float32Array, p: Patch, rate: number, delay: number) {
  const saturation = 1 + (p.drive ?? 0) * 0.05
  const cutoff = 1 - Math.exp((-tau * (p.tone ?? 4600)) / rate)
  const amount = (p.echo ?? 0) / 100
  const drive = () => {
    if (saturation === 1) return
    for (const channel of [left, right]) {
      for (let i = 0; i < channel.length; i++) {
        const x = channel[i] ?? 0
        channel[i] = (x * saturation) / (1 + (saturation - 1) * Math.abs(x))
      }
    }
  }
  const tone = () => {
    for (const channel of [left, right]) {
      let v = 0
      for (let i = 0; i < channel.length; i++) {
        v += cutoff * ((channel[i] ?? 0) - v)
        channel[i] = v
      }
    }
  }
  const echo = () => {
    // Backwards traversal keeps both taps feed-forward, including at maximum mix.
    if (!amount) return
    for (let i = left.length - 1; i >= delay; i--) {
      const j = i - delay
      left[i] = (left[i] ?? 0) + amount * (right[j] ?? 0) + amount ** 2 * (left[j - delay] ?? 0)
      right[i] = (right[i] ?? 0) + amount * (left[j] ?? 0) + amount ** 2 * (right[j - delay] ?? 0)
    }
  }
  switch (p.route) {
    case 1:
      tone()
      drive()
      echo()
      break
    case 2:
      echo()
      tone()
      drive()
      break
    case 3:
      echo()
      drive()
      tone()
      break
    default:
      drive()
      tone()
      echo()
  }
}

// Render a bounded stereo strike when the host schedules a note. No per-frame
// audio work, unscheduled oscillators, feedback connections or secondary clock.
function strike(
  ctx: BaseAudioContext,
  p: Patch,
  f: Frame,
  cell: number,
  accent: number,
  routed: boolean,
  shared: Contours,
) {
  const rate = Math.min(ctx.sampleRate, 48000)
  const a = oscillator(p, 'A'),
    b = oscillator(p, 'B'),
    c = oscillator(p, 'C')
  const gate = Math.max(
    16,
    Math.round(Math.min(1.25, (f.seconds * (p.stride ?? 2) * (p.gate ?? 83)) / 100) * rate),
  )
  const n = Math.ceil(gate * (1 + Math.max(a.release, b.release, c.release)))
  const delay = Math.max(1, Math.round(f.seconds * rate))
  const buffer = ctx.createBuffer(2, n + ((p.echo ?? 0) > 0 ? 2 * delay : 0) + Math.ceil(rate * 0.009), rate)
  const left = buffer.getChannelData(0),
    right = buffer.getChannelData(1)
  const voices = p.stack ?? 1
  const hz = f.root * 2 ** (1 + (p[`pitch${cell}`] ?? 0) / 12)
  const weight = (accent === 2 ? 1 : 0.69) / voices
  const curve = routed ? matrixCurve(p, f, rate, gate, n) : undefined
  const levels = [
    (p.fromA ?? 0) / 100,
    (p.fromC ?? 0) / 100,
    (p.ring ?? 0) / 100,
    a.left,
    a.right,
    b.left,
    b.right,
    c.left,
    c.right,
  ]
  const timing = [gate, n, ...[a, b, c].flatMap(o => [o.attack, o.decay, o.sustain, o.release])].join()
  if (shared.key !== timing) {
    shared.key = timing
    shared.rows = [a, b, c].map(o => contour(o, gate, n))
  }
  const [envA, envB, envC] = shared.rows as [Float64Array, Float64Array, Float64Array]
  const sync = (p.sync ?? 0) * 0.5
  const post = p.tap === 1
  const exponential = p.fm === 1
  for (let v = 0; v < voices; v++) {
    const detune = voices === 1 ? 0 : ((2 * v) / (voices - 1) - 1) * (p.spread ?? 0)
    const base = (hz / rate) * 2 ** (detune / 1200)
    const da = Math.min(0.4, base * a.ratio),
      db = Math.min(0.4, base * b.ratio),
      dc = Math.min(0.4, base * c.ratio)
    let pa = 0,
      pb = 0,
      pc = 0
    for (let i = 0; i < n; i++) {
      if (curve) {
        const j = 9 * Math.floor(i / block)
        const t = (i % block) / block
        for (let k = 0; k < levels.length; k++) {
          const low = curve[j + k]!
          levels[k] = low + t * (curve[j + k + 9]! - low)
        }
      }
      const ea = envA[i]!,
        eb = envB[i]!,
        ec = envC[i]!
      const sa = wave(a.wave, pa + a.shape * pa * (1 - pa), da),
        sc = wave(c.wave, pc + c.shape * pc * (1 - pc), dc)
      const mod = levels[0]! * sa * (post ? ea : 1) + levels[1]! * sc * (post ? ec : 1)
      const speed = Math.max(-0.4, Math.min(0.4, db * (exponential ? 2 ** (mod * 2) : 1 + mod * 3)))
      const mix = levels[2]!
      const sb = wave(b.wave, pb + b.shape * pb * (1 - pb), Math.abs(speed)) * eb * (1 - mix + mix * sa * sc)
      left[i] = (left[i] ?? 0) + weight * (sa * ea * levels[3]! + sb * levels[5]! + sc * ec * levels[7]!)
      right[i] = (right[i] ?? 0) + weight * (sa * ea * levels[4]! + sb * levels[6]! + sc * ec * levels[8]!)
      pa += da
      pb = wrap(pb + speed)
      pc = wrap(pc + dc)
      if (pa >= 1) {
        pa -= 1
        pb *= 1 - sync
        pc *= 1 - sync
      }
    }
  }
  effects(left, right, p, rate, delay)
  for (const channel of [left, right]) {
    for (let i = 0; i < channel.length; i++) {
      const x = channel[i] ?? 0
      channel[i] = (0.32 * x) / (1 + Math.abs(x))
    }
  }
  return buffer
}

const shared: Contours = { key: '', rows: [] }
const timbre = dials.map(dial => dial.key).filter(key => !/^(hit|pitch|editor)/.test(key))
function strikeFor(ctx: BaseAudioContext, p: Patch, f: Frame, accent: number) {
  const cell = cellAt(p, f.step)
  const routed = hasMatrix(p)
  // All matrix periods divide 64. Equal notes may have different LFO phases.
  const key = [
    ctx.sampleRate,
    f.root,
    f.seconds,
    p[`pitch${cell}`] ?? 0,
    accent,
    routed ? f.step % 64 : 0,
    ...timbre.map(k => p[k]),
  ].join()
  return { key, render: () => strike(ctx, p, f, cell, accent, routed, shared) }
}

const strikes = strikeStore()
/** What a note of a channel plays. Note 45 is the shared root, an octave below
 * the pattern. Whole microseconds let a repeated note find its strike again. */
function noteStrike(ctx: BaseAudioContext, p: Patch, f: Frame, note: number) {
  const patch = { ...p, ['pitch' + cellAt(p, f.step)]: 0 }
  const seconds = Math.round(f.seconds * 1e6) / 1e6
  const root = f.root * 2 ** ((note - 57) / 12)
  const { key, render } = strikeFor(ctx, patch, { ...f, root, seconds }, 2)
  return { missing: !strikes.has(key), get: () => strikes.get(key, render) }
}

export const device: Module = {
  id: 'watershed',
  title: 'Watershed',
  kind: 'instrument',
  midi: true,
  accent: '#5ae4df',
  tone: ['stack', 'spread', 'ring', 'drive', 'tone', 'echo'],
  routable: matrixRows.flatMap(row => matrixOutputs.map(out => `mod${row}depth${out}`)),
  help: 'Three oscillators shape an eight-step pattern with FM, sync, ring modulation and stereo echoes.',
  dials,
  presets: [
    { name: 'Glass shoal', patch: { ...initial } },
    {
      name: 'Floodplain',
      patch: {
        ...initial,
        stride: 5,
        stack: 3,
        spread: 17,
        gate: 98,
        Awave: 2,
        Aratio: 1,
        Aattack: 33,
        Asustain: 61,
        Bwave: 1,
        Battack: 51,
        Brelease: 120,
        Cratio: 0.5,
        Cwave: 0,
        Clevel: 55,
        fromA: 4,
        fromC: 7,
        ring: 3,
        tone: 1450,
        drive: 12,
        echo: 50,
        route: 1,
        pitch1: 3,
        pitch2: 7,
        pitch4: 0,
        pitch6: 5,
        pitch7: 2,
      },
    },
    {
      name: 'Copper spray',
      patch: {
        ...initial,
        stride: 1,
        stack: 1,
        gate: 52,
        Awave: 3,
        Aratio: 1.5,
        Bratio: 0.5,
        Bshape: -32,
        Cwave: 2,
        Cratio: 2,
        fromA: 72,
        fromC: 26,
        fm: 1,
        tap: 0,
        ring: 56,
        sync: 2,
        tone: 7400,
        drive: 46,
        echo: 11,
        route: 2,
        hit2: 0,
        hit3: 1,
        hit5: 2,
        pitch2: 0,
        pitch4: 12,
        pitch7: -5,
      },
    },
  ],
  prepare(ctx, p, f, note, ask) {
    const { missing, get } = noteStrike(ctx, p, f, note)
    if (missing && !ask) get()
    return missing
  },
  create(ctx, output) {
    const active = new Set<AudioBufferSourceNode>()
    // Reuse exact, immutable strikes on later loops. Cap per-instance PCM at
    // four MiB even when a transport keeps changing the duration or pitch.
    const cache = new Map<string, AudioBuffer>()
    let frames = 0
    const notes = bufferNotes(ctx, output)
    function audio(key: string, render: () => AudioBuffer) {
      const existing = cache.get(key)
      if (existing) return existing
      const buffer = render()
      cache.set(key, buffer)
      frames += buffer.length
      for (const [id, old] of cache) {
        if (frames <= 524288 && cache.size <= 16) break
        frames -= old.length
        cache.delete(id)
      }
      return buffer
    }
    return {
      /** Note spacing and Gate set how long a note lasts. */
      trigger(p, f, note, velocity) {
        if (!Number.isInteger(note) || note < 0 || note > 127) return
        if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
        const source = ctx.createBufferSource()
        const buffer = noteStrike(ctx, p, f, note).get()
        source.buffer = buffer
        notes.play(source, { at: f.time, seconds: buffer.duration, velocity })
      },
      recall: notes.recall,
      update() {
        /* Routed parameter changes take effect at the next attack. */
      },
      pulse(p, f) {
        if (f.step % (p.stride ?? 2) !== 0) return
        const accent = p[`hit${cellAt(p, f.step)}`] ?? 0
        if (!accent) return
        const source = ctx.createBufferSource()
        const { key, render } = strikeFor(ctx, p, f, accent)
        source.buffer = audio(key, render)
        source.connect(output)
        active.add(source)
        source.onended = () => {
          active.delete(source)
          source.disconnect()
        }
        source.start(f.time)
      },
      close() {
        for (const source of active) {
          source.onended = null
          source.stop()
          source.disconnect()
        }
        notes.close()
        active.clear()
        cache.clear()
        frames = 0
      },
    }
  },
}
