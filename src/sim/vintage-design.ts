import { channelIds, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { valveBias, valveModels, valveSag } from '@waterfallsim/studio/scene/valve-design'
import type { Dials } from '@waterfallsim/studio/scene/vintage-network'

export interface Dial {
  key: string
  label: string
  min: number
  max: number
  step: number
  start: number
  unit: string
  stops?: number[]
  titles?: string[]
  log?: boolean
}
type Group = [string, ...Dial[]]
export interface Unit {
  id: string
  name: string
  family: string
  paint: string
  cap: string
  guide: string
  groups: Group[]
  dials: Dial[]
  example: Dials
}
const knob = (key: string, label: string, min: number, max: number, start: number, step = 0.1, unit = ''): Dial => ({
  key,
  label,
  min,
  max,
  start,
  step,
  unit,
})
const dial = (key: string, label: string, stops: number[], start: number, unit = 'Hz', titles?: string[]): Dial => ({
  ...knob(key, label, Math.min(...stops), Math.max(...stops), start, 1, unit),
  stops,
  ...(titles ? { titles } : {}),
})
const mode = (key: string, label: string, titles: string[], start = 0) =>
  dial(
    key,
    label,
    titles.map((_, i) => i),
    start,
    '',
    titles,
  )
const freq = (key: string, label: string, min: number, max: number, start: number): Dial => ({
  ...knob(key, label, min, max, start, 1, 'Hz'),
  log: true,
})
const depth = (key: string, label: string, range = 10) => knob(key, label, -range, range, 0, 0.1, 'dB')
const pot = (key: string, label: string) => knob(key, label, 0, 10, 0)
// New boards use the measured response. A missing dial in a saved board
// identifies the original curve, including in compact links and presets.
const calibration = () => mode('calibration', 'Curve', ['Original', 'Calibrated'], 1)
const passive = 'Passive network'
const desk = 'Tracking console'
const bus = 'Bus & mastering'
const termination: Group = [
  'Line',
  dial('source', 'Source', [50, 150, 300, 600], 150, 'Ω'),
  dial('load', 'Load', [600, 1200, 2400, 10000], 1200, 'Ω'),
  mode('recover', 'Recovery', ['Raw', 'Makeup'], 1),
]
const models: Unit[] = []
function unit(
  id: string,
  name: string,
  family: string,
  paint: string,
  cap: string,
  guide: string,
  groups: Group[],
  example: Dials,
  input = 0,
) {
  const all: Group[] = [...groups]
  if (family === passive)
    all.push(
      id === 'line'
        ? [
            'Line',
            dial('source', 'Source', [150, 300, 600], 600, 'Ω'),
            dial('load', 'Load', [600, 1200, 2400], 600, 'Ω'),
            mode('recover', 'Recovery', ['Raw', 'Makeup'], 1),
          ]
        : termination,
    )
  const drive = knob('drive', 'Drive', -18, 24, 0, 0.5, 'dB')
  if (id === 'programEx')
    all.push([
      'Recovery amplifier',
      dial('color', 'Stage', [0, 5], 5, '', ['Clear', 'Valve']),
      dial('tube', 'Socket', [1, 2], 2, '', valveModels.slice(1)),
      drive,
      depth('trim', 'Output', 15),
    ])
  else if (id === 'classicEx')
    all.push([
      'Line amplifier',
      dial('color', 'Class A + iron', [0, 5], 5, '', ['Off', 'In']),
      drive,
      depth('trim', 'Output', 20),
      mode('sat', 'Saturate', ['Off', 'In']),
    ])
  else
    all.push([
      'Amplifier',
      mode('color', 'Stage', ['Clean', 'Tape', 'Triode', 'Iron', 'Diode', 'Circuit'], 5),
      mode('pre', 'Position', ['After', 'Before'], input),
      drive,
      knob('trim', 'Output', -24, 12, 0, 0.1, 'dB'),
    ])
  const operatingPoint = (key: string, [start, label, min, max, step, unit]: typeof valveBias | typeof valveSag) =>
    knob(key, label, min, max, start, step, unit)
  all.push([
    'Electronics',
    ...(id === 'programEx'
      ? [operatingPoint('cathode', valveBias), operatingPoint('sag', valveSag)]
      : [knob('bias', 'Bias', -100, 100, 0, 1, '%')]),
    knob('core', 'Magnetics', 0, 100, 72, 1, '%'),
    knob('wear', 'Age', 0, 100, 12, 1, '%'),
    knob('spread', 'L/R drift', 0, 100, 0, 1, '%'),
    dial('oversample', 'Oversample', [2, 4], 2, '×'),
  ])
  models.push({ id, name, family, paint, cap, guide, groups: all, dials: all.flatMap(([, ...d]) => d), example })
}
unit(
  'program',
  'Spillway',
  passive,
  '#234e70',
  '#ffce87',
  'Lift bass and turn up Cut at the same time. Shift moves the dip. Roll the top down around a narrow air peak.',
  [
    [
      'Bass',
      dial('bass', 'Tap', [20, 30, 40, 60, 80, 100, 130, 160, 200, 250, 300], 60),
      pot('lift', 'Lift'),
      pot('dip', 'Cut'),
      knob('shift', 'Shift', -1, 1, 0, 0.05, 'oct'),
    ],
    [
      'Resonance',
      dial('air', 'Tap', [1500, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 14000], 10000),
      knob('peak', 'Peak', -10, 10, 0),
      knob('width', 'Width', 0, 10, 3),
    ],
    [
      'Treble',
      dial('roll', 'Corner', [3000, 5000, 7000, 9000, 12000, 14000], 7000),
      knob('shelf', 'Shelf', -10, 10, 0),
    ],
  ],
  { lift: 8, dip: 6, shift: 0.5, peak: 8, shelf: -6, width: 1 },
)
unit(
  'mid',
  'Throat',
  passive,
  '#593832',
  '#ffba77',
  'Two series pads flank one rejecting branch. Overlap the upper lift and dip for a vocal edge on the choir.',
  [
    ['Lower coil', dial('body', 'Body', [120, 180, 250, 350, 500, 700, 1000], 350), pot('chest', 'Lift')],
    [
      'Shunt',
      dial('hollow', 'Hollow', [200, 300, 500, 700, 1000, 1500, 2000, 3000, 4000, 5000], 1000),
      pot('scoop', 'Dip'),
      mode('sharp', 'Width', ['Wide', 'Tight']),
    ],
    ['Upper coil', dial('edge', 'Bite', [1000, 1500, 2000, 3000, 4000, 5000, 7000], 3000), pot('bite', 'Lift')],
  ],
  { chest: 7, scoop: 7, bite: 9, edge: 1500 },
)
unit(
  'line',
  'Line 600',
  passive,
  '#394842',
  '#e6e1be',
  'Band-limit a field recording or a delay return. Change the termination to hear the corners ring.',
  [
    [
      'Transmission',
      dial('rumble', 'Low cut', [0, 30, 50, 80, 100, 150, 250, 500, 750, 1000], 0),
      dial('hiss', 'High cut', [0, 1200, 1600, 2000, 3000, 4000, 6000, 8000, 10000, 12000, 14000], 0),
      dial('slope', 'Slope', [6, 12], 12, 'dB/oct'),
    ],
  ],
  { rumble: 250, hiss: 4000, load: 1200 },
)
unit(
  'bridge',
  'Four Coils',
  passive,
  '#37374f',
  '#d8b8ff',
  'Four overlapping resonators across a single pad. Stack taps at the same pitch and listen for the diminishing return.',
  ['a', 'b', 'c', 'd'].map(
    (k, i): Group => [
      'Coil ' + (i + 1),
      dial(
        k + 'Hz',
        'Tap',
        [
          [35, 50, 70, 100, 140, 200, 280, 400],
          [180, 250, 350, 500, 700, 1000, 1400, 2000],
          [700, 1000, 1400, 2000, 2800, 4000, 5600, 8000],
          [2000, 3000, 4000, 6000, 8000, 10000, 12000, 14000],
        ][i]!,
        [70, 500, 2000, 10000][i]!,
      ),
      knob(k, 'Travel', -10, 10, 0, 0.5),
      dial(k + 'Q', 'Damping', [0.45, 1, 2, 4], 1, '', ['Broad', 'Normal', 'Tight', 'Needle']),
    ],
  ),
  { a: 6, b: -5, c: 7, d: 5, cQ: 2 },
)
const highpass = (min: number, max: number): Group => [
  'Rumble',
  mode('hp', 'Filter', ['Off', 'In']),
  freq('hpHz', 'High pass', min, max, 60),
]
const width = (k: string) => mode(k + 'Q', 'Width', ['Wide', 'Medium', 'Tight'], 1)
const shape = (k: string) => mode(k + 'Mode', 'Shape', ['Shelf', 'Resonant', 'Bell'])
const mid = (k: string, label: string, min: number, max: number, start: number, range: number): Group => [
  label,
  freq(k + 'Hz', 'Center', min, max, start),
  depth(k, 'Gain', range),
  width(k),
]
const side = (k: string, label: string, min: number, max: number, start: number, range: number): Group => [
  label,
  freq(k + 'Hz', 'Corner', min, max, start),
  depth(k, 'Gain', range),
  shape(k),
]
unit(
  'classic',
  'Albion',
  desk,
  '#554b36',
  '#ecb473',
  'Four shelf taps per end. Use ×10 to move the sweep into the presence range. Auto Q tightens large moves.',
  [
    highpass(20, 400),
    [
      'Low',
      dial('aHz', 'Corner', [35, 60, 110, 220], 110),
      depth('a', 'Gain', 20),
      mode('aMode', 'Shape', ['Shelf', 'Punch']),
    ],
    ['Body', freq('bHz', 'Center', 50, 1000, 300), depth('b', 'Gain', 20), mode('bQ', 'Width', ['Wide', 'Tight'])],
    [
      'Sweep',
      freq('cHz', 'Center', 50, 1000, 350),
      mode('ten', 'Range', ['×1', '×10'], 1),
      depth('c', 'Gain', 20),
      knob('q', 'Q', 0.4, 6, 1, 0.05),
      mode('auto', 'Auto Q', ['Off', 'On'], 1),
    ],
    [
      'High',
      dial('dHz', 'Corner', [5000, 8000, 12000, 16000], 12000),
      depth('d', 'Gain', 20),
      mode('dMode', 'Shape', ['Shelf', 'Punch']),
    ],
  ],
  { a: 4, aMode: 1, b: -3, c: 4, d: 2, drive: 6 },
)
unit(
  'american',
  'Long Throw',
  desk,
  '#25293a',
  '#83c8ff',
  'Swap the ends between bells and shelves. Range II doubles the end gains. The two mids can cross.',
  [
    [
      'Cuts',
      mode('hp', 'Low cut', ['Off', 'In']),
      freq('hpHz', 'Corner', 12, 2000, 50),
      mode('lp', 'High cut', ['Off', 'In']),
      freq('lpHz', 'Corner', 500, 15000, 12000),
    ],
    [...side('a', 'Bass', 20, 500, 80, 10), mode('aRange', 'Range', ['I', 'II'])],
    mid('b', 'Mid 1', 70, 7200, 350, 20),
    mid('c', 'Mid 2', 100, 15000, 3000, 20),
    [...side('d', 'Air', 3000, 15000, 10000, 10), mode('dRange', 'Range', ['I', 'II'])],
  ],
  { a: 5, aMode: 2, b: -4, c: 3, cQ: 2, d: 2, lp: 1 },
)
unit(
  'tracking',
  'Red Room',
  desk,
  '#4d262a',
  '#ff8264',
  'Push the input with all three bands switched out. Mid cuts become notches and treble cuts become shelves.',
  [
    [
      'Chest',
      dial('aHz', 'Tap', [40, 60, 80, 120, 180, 240, 360], 120),
      depth('a', 'Gain', 16),
      mode('aIn', 'Band', ['Out', 'In'], 1),
    ],
    [
      'Voice',
      dial('bHz', 'Tap', [350, 500, 800, 1300, 2000, 2700, 3500], 1300),
      depth('b', 'Gain', 16),
      mode('bIn', 'Band', ['Out', 'In'], 1),
    ],
    [
      'Edge',
      dial('dHz', 'Tap', [3000, 4000, 6000, 8000, 10000, 12000], 8000),
      depth('d', 'Gain', 16),
      mode('dIn', 'Band', ['Out', 'In'], 1),
      mode('sharp', 'Ring', ['Soft', 'Sharp']),
    ],
  ],
  { a: 4, b: -6, d: 5, sharp: 1, drive: 10 },
  1,
)
unit(
  'module',
  'Nine Stops',
  desk,
  '#25434c',
  '#a9e6d7',
  'Choose a detent on each of three overlapping bands. Start on bells, then open one end into a shelf.',
  [
    [
      'Low',
      dial('aHz', 'Tap', [33, 63, 82, 120, 200, 300, 370, 430, 550], 82),
      depth('a', 'Gain', 16),
      mode('aMode', 'Shape', ['Bell', 'Shelf']),
    ],
    ['Mid', dial('bHz', 'Tap', [680, 800, 1200, 1800, 2500, 3000, 3800, 4600, 5600], 1800), depth('b', 'Gain', 16)],
    [
      'High',
      dial('dHz', 'Tap', [1500, 2500, 3500, 4500, 5500, 6800, 8200, 10000, 14000], 10000),
      depth('d', 'Gain', 16),
      mode('dMode', 'Shape', ['Bell', 'Shelf']),
    ],
  ],
  { a: 5, b: -3, d: 3, dMode: 1 },
  1,
)
unit(
  'bells',
  'Pinpoint',
  desk,
  '#363956',
  '#abbfff',
  'All four bands boost broadly and cut more tightly. Move a cut across ringing metal or a close recording.',
  [
    highpass(10, 500),
    mid('a', 'Low', 20, 400, 90, 15),
    mid('b', 'Body', 50, 2000, 600, 15),
    mid('c', 'Presence', 300, 12000, 3400, 15),
    mid('d', 'Top', 1500, 12000, 8400, 15),
  ],
  { a: 3, b: -8, bQ: 2, c: 3, d: -3 },
  1,
)
unit(
  'console',
  'Tracking Four',
  desk,
  '#465337',
  '#e3d480',
  'Sweep a broad middle cut. The calibrated curve changes the gain and width of both mids. Original restores the earlier response.',
  [
    highpass(20, 800),
    side('a', 'Low', 30, 410, 110, 20),
    mid('b', 'Lower mid', 75, 1550, 440, 14),
    mid('c', 'Upper mid', 420, 9700, 2200, 14),
    side('d', 'High', 1480, 15000, 8600, 20),
    ['Mid bands', calibration()],
  ],
  { a: 4, b: -5, c: 3, d: 4, dMode: 1 },
)
unit(
  'soft',
  'Velvet',
  bus,
  '#664933',
  '#ffdfa4',
  'Gentle first-order shelves and a broad center. Start with a one-decibel move across a whole scene.',
  [
    highpass(15, 240),
    ['Low', freq('aHz', 'Turn', 50, 400, 110), depth('a', 'Gain', 12)],
    ['Middle', freq('bHz', 'Center', 500, 8000, 1500), depth('b', 'Gain', 12)],
    ['High', freq('dHz', 'Turn', 1500, 15000, 7500), depth('d', 'Gain', 12)],
  ],
  { a: 3, b: -2, d: 2 },
)
unit(
  'tilt',
  'Balance',
  bus,
  '#355465',
  '#c3e3f0',
  'Tilt trades bass for treble. Contour moves the edges together. Tune the two centers separately.',
  [
    [
      'Ends',
      mode('hp', 'Low cut', ['Off', 'In']),
      freq('hpHz', 'Corner', 10, 1000, 40),
      mode('lp', 'High cut', ['Off', 'In']),
      freq('lpHz', 'Corner', 500, 15000, 12000),
      dial('slope', 'Slope', [6, 12, 24], 12, 'dB/oct'),
    ],
    ['Pivot', freq('pivot', 'Center', 350, 2000, 850), depth('tilt', 'Tilt', 15)],
    ['Loudness', freq('focus', 'Center', 350, 2000, 1200), depth('contour', 'Contour', 15)],
  ],
  { tilt: -3, contour: 4 },
)
unit(
  'master',
  'Cutting Room',
  bus,
  '#353f45',
  '#a2d6fc',
  'Use wide overlapping ranges, independent widths and steep end cuts. Scale the entire equalization back towards flat.',
  [
    [
      'Ends',
      mode('hp', 'Low cut', ['Off', 'In']),
      freq('hpHz', 'Corner', 10, 15000, 60),
      mode('lp', 'High cut', ['Off', 'In']),
      freq('lpHz', 'Corner', 20, 15000, 14000),
      dial('slope', 'Slope', [12, 24, 36], 12, 'dB/oct'),
      knob('scale', 'Scale', -100, 100, 100, 1, '%'),
    ],
    ...['a', 'b', 'c', 'd', 'e'].map(
      (k, i): Group => [
        ['Low', 'Low mid', 'Mid', 'High mid', 'High'][i]!,
        freq(k + 'Hz', 'Center', [12, 16, 20, 24, 30][i]!, i === 0 ? 12000 : 15000, [100, 250, 650, 4500, 8000][i]!),
        depth(k, 'Gain', 24),
        knob(k + 'Q', 'Q', 0.1, 20, 0.7, 0.05),
        ...(i === 0 || i === 4 ? [mode(k + 'Mode', 'Shape', ['Shelf', 'Bell'])] : []),
      ],
    ),
  ],
  { hp: 1, hpHz: 35, a: 2, b: -3, c: -1, d: 2, e: 1, scale: 70 },
)
// Separate board IDs keep the original curves, power states and compact
// link column sets intact. Switches lift branches without moving their pots.
const band = (key: string) => mode(key + 'In', 'Band', ['Out', 'In'], 1)
const polarity = (key: string, start: number) => mode(key + 'Mode', 'Band', ['Out', 'Boost', 'Cut'], start)
unit(
  'programEx',
  'Spillway EX',
  passive,
  '#1a4658',
  '#ffd397',
  'Lift and Cut interact. Shift moves the dip. Makeup uses the selected curve. Raw plays the passive network.',
  [
    highpass(20, 400),
    [
      'Bass',
      band('bass'),
      dial('bass', 'Tap', [20, 30, 40, 60, 80, 100, 130, 160, 200, 250, 300], 60),
      pot('lift', 'Lift'),
      pot('dip', 'Cut'),
      knob('shift', 'Shift', -1, 1, 0, 0.05, 'oct'),
      calibration(),
    ],
    [
      'Middle',
      polarity('mid', 2),
      freq('midHz', 'Center', 100, 5000, 700),
      pot('mid', 'Amount'),
      knob('midWidth', 'Width', 0, 10, 5),
    ],
    [
      'High peak',
      polarity('peak', 1),
      dial('air', 'Tap', [1500, 2000, 3000, 4000, 5000, 6000, 8000, 10000, 12000, 14000, 16000], 10000),
      pot('peak', 'Amount'),
      knob('width', 'Width', 0, 10, 3),
    ],
    [
      'High shelf',
      polarity('shelf', 2),
      dial('roll', 'Corner', [3000, 5000, 7000, 9000, 12000, 14000, 16000], 7000),
      pot('shelf', 'Amount'),
    ],
  ],
  { lift: 7, dip: 5, shift: 0.5, mid: 2, peak: 7, shelf: 6, drive: 5, trim: -2 },
)
unit(
  'classicEx',
  'Albion EX',
  desk,
  '#303947',
  '#ede2be',
  'Switch the filters out to hear the line stage alone. Turn up Output to drive the transformer. Auto Q tightens the sweep as you boost or cut.',
  [
    [
      'Input',
      mode('eq', 'All filters', ['Out', 'In'], 1),
      mode('hp', 'Low cut', ['Off', 'In']),
      freq('hpHz', 'High pass', 20, 400, 60),
    ],
    [
      'Low shelf',
      band('a'),
      dial('aHz', 'Corner', [35, 60, 110, 220], 110),
      depth('a', 'Gain', 20),
      mode('aMode', 'High Q', ['Off', 'On']),
    ],
    [
      'Low mid',
      band('b'),
      freq('bHz', 'Center', 50, 1000, 300),
      depth('b', 'Gain', 20),
      mode('bQ', 'High Q', ['Off', 'On']),
    ],
    [
      'Sweep',
      band('c'),
      freq('cHz', 'Center', 50, 1000, 350),
      mode('ten', 'Range', ['×1', '×10'], 1),
      depth('c', 'Gain', 20),
      dial('q', 'Q', [0.5, 1, 1.5, 3, 5], 1.5, ''),
      mode('auto', 'Auto Q', ['Off', 'On'], 1),
    ],
    [
      'High shelf',
      band('d'),
      dial('dHz', 'Corner', [5000, 8000, 12000, 16000], 12000),
      depth('d', 'Gain', 20),
      mode('dMode', 'High Q', ['Off', 'On']),
    ],
  ],
  { hp: 1, hpHz: 35, a: 4, aMode: 1, b: -3, c: 3, d: 2, drive: 6, trim: -2 },
)
export const vintageUnits: readonly Unit[] = models
export interface Vintage {
  id: string
  on: boolean
  values: Dials
}
export type VintageRack = Partial<Record<TrackId, Vintage>> | null
export const starting = (u: Unit): Dials => Object.fromEntries(u.dials.map((d) => [d.key, d.start]))

// The scene loader and A/B can supply fresh objects with the same dials.
// Replacing a running circuit here would discard its stored energy.
export function sameVintage(a: Vintage | undefined, b: Vintage | undefined) {
  if (a === b) return true
  if (!a || !b || a.id !== b.id || a.on !== b.on) return false
  if (a.values === b.values) return true
  for (const key in a.values) if (a.values[key] !== b.values[key]) return false
  for (const key in b.values) if (!Object.hasOwn(a.values, key)) return false
  return true
}

export function readVintage(raw: unknown): VintageRack {
  if (raw === null) return null
  const result: NonNullable<VintageRack> = {}
  const bad = () => Error('Invalid vintage equalizer')
  if (typeof raw !== 'object' || Array.isArray(raw)) throw bad()
  for (const [track, value] of Object.entries(raw)) {
    const id = track as TrackId
    if (id !== 'Master' && !channelIds.includes(id)) throw bad()
    const v = value as Vintage
    const unit = models.find((u) => u.id === v?.id)
    if (
      !unit ||
      typeof v.on !== 'boolean' ||
      !v.values ||
      typeof v.values !== 'object' ||
      Array.isArray(v.values) ||
      Object.keys(v.values).some((key) => !unit.dials.some((d) => d.key === key))
    )
      throw bad()
    const values: Dials = {}
    for (const d of unit.dials) {
      const x =
        Object.hasOwn(v.values, d.key) ? v.values[d.key]!
        : d.key === 'calibration' ? 0
        : ['bias', 'wear', 'core', 'spread', 'oversample'].includes(d.key) ? d.start
        : NaN
      if (!Number.isFinite(x) || x < d.min || x > d.max || (d.stops && !d.stops.includes(x))) throw bad()
      values[d.key] = x
    }
    result[id] = { id: unit.id, on: v.on, values }
  }
  return Object.keys(result).length ? result : null
}
