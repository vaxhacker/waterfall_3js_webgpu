import { channelIds, type TrackId } from '@waterfallsim/studio/scene/insert-design'

export type AvenuePatch = Record<string, number>
export type AvenueTrack = { name: string; patch: AvenuePatch }
export type AvenueRack = Partial<Record<TrackId, AvenueTrack>>
export const avenueTracks: TrackId[] = ['Master', ...channelIds]
export const stages = ['Input', 'Tone', 'Limiter', 'Filter'] as const
export const middle = ['Tone', 'Limiter', 'Filter'] as const
export type Stage = (typeof stages)[number]
export const orders = [
  [1, 2, 3],
  [1, 3, 2],
  [2, 1, 3],
  [2, 3, 1],
  [3, 1, 2],
  [3, 2, 1],
]
export const centers = [
  [32, 45, 64, 91, 128],
  [181, 256, 362, 512, 724],
  [1020, 1450, 2050, 2600, 3250],
  [4100, 5800, 8100, 11000, 16000],
]
export const presence = [500, 800, 1200, 1800, 2800, 4200, 6500, 10000]
export const highPass = [0, 40, 63, 80, 110]
export const lowPass = [0, 20000, 15000, 12000, 10000, 8000]
export const shapes = ['Low', 'Blunt', 'Medium', 'Sharp', 'High']
export const monitors = ['L', 'Stereo', 'R', 'Mid', 'Mono', 'Side']
export const tapes = ['NAB → IEC 7½', 'NAB → IEC 15', 'Flat', 'IEC → NAB 15', 'IEC → NAB 7½']
export type AvenueDial = {
  label: string
  min: number
  max: number
  step: number
  initial: number
  unit: string
  choices?: readonly string[]
}
const dial = (
  label: string,
  min: number,
  max: number,
  step: number,
  initial: number,
  unit = '',
): AvenueDial => ({ label, min, max, step, initial, unit })
function pick(label: string, options: readonly string[], initial = 0): AvenueDial {
  return { ...dial(label, 0, options.length - 1, 1, initial), choices: options }
}
const sw = (label: string, initial = 0) => pick(label, ['Off', 'On'], initial)
const hz = (v: number) => (v >= 1000 ? v / 1000 + 'k' : String(v))
export const avenueDials: Record<string, AvenueDial> = {
  power: sw('Power'),
  quality: pick('Engine', ['Live', 'Full']),
  mono: sw('Mono input'),
  order: dial('Module order', 0, 5, 1, 0),
  swap: sw('Transpose'),
  phase: pick('Phase', ['L +90°', 'Stereo', 'R +90°'], 1),
  balance: dial('Balance', -5, 5, 0.05, 0, 'dB'),
  style: pick('Type', ['Original', 'Modern', 'Limit'], 1),
  spread: dial('Spreader', -5, 5, 0.1, 0, 'dB'),
  monitor: pick('Monitor', monitors, 1),
  outLink: sw('Fader link', 1),
}
for (const stage of stages) {
  avenueDials[stage + 'On'] = sw(stage + ' power')
  avenueDials[stage + 'Mode'] = pick(stage + ' mode', ['ST', 'DUO', 'MS'])
  avenueDials[stage + 'Link'] = sw(stage + ' link', 1)
}
const channel: Record<string, AvenueDial> = {
  trim: dial('Input', -24, 24, 0.1, 0, 'dB'),
  tape: pick('Tape EQ', tapes, 2),
  pole: sw('Pole'),
  recovery: dial('Recovery', 1, 6, 1, 3),
  make: dial('Make up', -12, 12, 0.1, 0, 'dB'),
  ratio: dial('Ratio', 1, 100, 1, 50),
  mix: dial('Mix', 0, 100, 1, 50, '%'),
  sc: sw('SC filters'),
  listen: sw('SC listen'),
  hpOn: sw('SC high pass'),
  lpOn: sw('SC low pass'),
  bellOn: sw('SC bell'),
  hp: dial('SC high pass', 25, 1000, 1, 25, 'Hz'),
  lp: dial('SC low pass', 1000, 22000, 1, 22000, 'Hz'),
  bell: dial('SC centre', 100, 12000, 1, 1000, 'Hz'),
  boost: dial('SC gain', -40, 40, 0.1, 0, 'dB'),
  lowPass: pick(
    'Low pass',
    lowPass.map(x => (x ? hz(x) : 'High')),
  ),
  highPass: pick(
    'High pass',
    highPass.map(x => (x ? hz(x) : 'Low')),
  ),
  presence: pick('Presence', presence.map(hz), 7),
  lift: dial('Presence gain', -10, 10, 0.1, 0, 'dB'),
  fader: dial('Output', -24, 12, 0.1, 0, 'dB'),
}
for (const [b, bank] of centers.entries()) {
  const tag = 'Band ' + (b + 1)
  channel['hz' + b] = pick(tag + ' frequency', bank.map(hz), 2)
  channel['gain' + b] = dial(tag + ' gain', -10, 10, 0.05, 0, 'dB')
  channel['shape' + b] = pick(tag + ' shape', shapes, [0, 2, 1, 4][b]!)
  channel['on' + b] = sw(tag + ' enabled', 1)
  channel['solo' + b] = sw(tag + ' monitor')
}
for (const [k, v] of Object.entries(channel)) for (const side of ['L', 'R']) avenueDials[side + k] = v
// One switch for both sides, so it stands outside the channel controls.
avenueDials.rounded = sw('Rounded Tone')
export const avenueDefaults = (): AvenuePatch =>
  Object.fromEntries(Object.entries(avenueDials).map(([k, d]) => [k, d.initial]))

/** Full's resampling phase varies with frequency. There is no fixed delay to compensate. */
export function avenueSeconds(_patch: AvenuePatch | undefined, _rate: number) {
  return 0
}

/** Both ST knobs read the detector even when a loaded patch has unequal sides. */
export function avenueControl(p: AvenuePatch, key: string) {
  if (!p.LimiterMode && (key === 'Rratio' || key === 'Rrecovery')) return 'L' + key.slice(1)
  return key
}

/** Paired gain edits preserve offsets. Switches and selectors move together. */
export function avenueEdit(p: AvenuePatch, key: string, value: number, linked = false) {
  key = avenueControl(p, key)
  const d = avenueDials[key]!
  if (!Object.hasOwn(avenueDials, key) || !Number.isFinite(value)) throw RangeError('Invalid Avenue control')
  const snap = (v: number) =>
    +Math.min(d.max, Math.max(d.min, d.min + Math.round((v - d.min) / d.step) * d.step)).toFixed(4)
  const v = snap(value),
    q = { ...p, [key]: v }
  if (key === 'LimiterMode' && v === 0) {
    q.Rratio = p.Lratio!
    q.Rrecovery = p.Lrecovery!
  } else if (!p.LimiterMode && (key === 'Lratio' || key === 'Lrecovery')) {
    q['R' + key.slice(1)] = v
  } else if (linked && Object.hasOwn(channel, key.slice(1))) {
    const other = (key[0] === 'L' ? 'R' : 'L') + key.slice(1)
    q[other] = d.choices ? v : snap(p[other]! + v - p[key]!)
  }
  return q
}
export function readAvenue(value: unknown): AvenueRack | null {
  if (value === null) return null
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw TypeError('Expected an Avenue rack')
  const rack: AvenueRack = {}
  for (const [id, unit] of Object.entries(value) as [TrackId, AvenueTrack][]) {
    if (
      !avenueTracks.includes(id) ||
      !unit ||
      typeof unit.name !== 'string' ||
      unit.name.length > 48 ||
      !unit.patch ||
      Array.isArray(unit.patch) ||
      Object.keys(unit.patch).length !== Object.keys(avenueDials).length
    )
      throw TypeError('Invalid Avenue channel')
    const patch: AvenuePatch = {}
    for (const [key, d] of Object.entries(avenueDials)) {
      const x = unit.patch[key]!
      if (
        !Number.isFinite(x) ||
        x < d.min ||
        x > d.max ||
        Math.abs((x - d.min) / d.step - Math.round((x - d.min) / d.step)) > 1e-5
      )
        throw RangeError('Invalid Avenue value ' + key)
      patch[key] = x
    }
    rack[id] = { name: unit.name, patch }
  }
  return rack
}
const programs: Record<string, AvenuePatch> = {
  'Flat transfer': {},
  'Cobalt lacquer': {
    InputOn: 1,
    ToneOn: 1,
    LimiterOn: 1,
    FilterOn: 1,
    style: 0,
    Ltrim: 2,
    Ltape: 1,
    Lgain0: 1.5,
    Lgain2: -1,
    Lgain3: 1.25,
    LhighPass: 1,
    Lmix: 35,
    Lsc: 1,
    LhpOn: 1,
    Lhp: 145,
    spread: 1.1,
  },
  'Open windows': {
    ToneOn: 1,
    ToneMode: 2,
    ToneLink: 0,
    FilterOn: 1,
    Lgain2: 1,
    Rgain1: -1.25,
    Rgain3: 2.5,
    Llift: 1.2,
    Lpresence: 5,
    spread: 1.6,
  },
  'Night pressing': {
    InputOn: 1,
    LimiterOn: 1,
    FilterOn: 1,
    style: 2,
    Ltrim: 3,
    Lrecovery: 5,
    Lratio: 70,
    Lmix: 60,
    LlowPass: 2,
    LhighPass: 2,
    Lmake: -1.2,
    order: 4,
  },
  'Felt hammer': {
    ToneOn: 1, Lhz1: 2, Lgain1: -1.4, Lhz2: 3, Lgain2: 1.1, Lshape2: 2,
    LimiterOn: 1, style: 0, Lratio: 37, Lmix: 27, Lrecovery: 2,
    Lsc: 1, LhpOn: 1, Lhp: 126, Lfader: -1.4,
  },
  'Paper cone': {
    ToneOn: 1, Lhz0: 3, Lgain0: 1.6, Lhz1: 1, Lgain1: -1.15, Lhz3: 1, Lgain3: -.85,
    FilterOn: 1, LhighPass: 1, LlowPass: 2, rounded: 1, Lfader: -1.8,
  },
  'Ribbon pair': {
    ToneOn: 1, ToneMode: 2, ToneLink: 0, Lgain1: -.9, Lgain2: .65, Rgain0: -2.2, Rgain3: 1.3,
    spread: .7, Lfader: -2.1,
  },
}
export const avenuePrograms = Object.keys(programs)
export function avenueProgram(name: string): AvenuePatch {
  if (!Object.hasOwn(programs, name)) throw RangeError('Unknown Avenue program')
  const fields = programs[name]!,
    p = { ...avenueDefaults(), ...fields }
  for (const key of Object.keys(fields)) {
    const right = 'R' + key.slice(1)
    if (
      key.startsWith('L') &&
      key.slice(1) in channel &&
      !(right in fields) &&
      !(p.ToneLink === 0 && key.startsWith('Lgain'))
    )
      p[right] = fields[key]!
  }
  return p
}
