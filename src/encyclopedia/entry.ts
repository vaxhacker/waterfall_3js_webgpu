/** One number, or the low and high ends where sources differ. */
export type Figure = number | readonly [low: number, high: number]

export const subjects = {
  falls: { title: 'Falls of the world', note: 'Famous falls, place by place' },
  water: { title: 'How falls work', note: 'Falling water, pools, spray, light and power' },
  rivers: { title: 'Rivers and cascades', note: 'Follow a current from bank to brink and through the pool' },
  modeling: { title: 'Modeling', note: 'Build a smaller fall, predict its path and test the result' },
  rock: { title: 'How falls form', note: 'Rock, ice and the way a fall moves' },
  lava: { title: 'Magma and lava', note: 'Melted rock, how it moves and falls, and what it leaves' },
} as const
export type Subject = keyof typeof subjects

export const regions = {
  'north-america': 'North America',
  'south-america': 'South America',
  europe: 'Europe',
  africa: 'Africa',
  asia: 'Asia',
  oceania: 'Oceania',
  antarctica: 'Antarctica',
  sea: 'Under the sea',
} as const
export type Region = keyof typeof regions

/** Working diagrams. Each is an element of its own in the app. */
export const diagrams = {
  retreat: 'How a waterfall moves upstream',
  falling: 'Falling water',
  channel: 'One second of river',
  pool: 'Inside the plunge pool',
  bow: 'The bow in the spray',
  columns: 'How basalt splits into columns',
  power: 'Power from a fall',
  year: 'A year of water',
  reflection: 'The second path to the eye',
  miniature: 'A waterfall on a table',
  haze: 'Ten meters of sunlit mist',
} as const
export type Diagram = keyof typeof diagrams

export interface Source {
  title: string
  publisher: string
  url: string
}
/** Formulas an article can set out. The app draws them. */
export const formulaNames = [
  'power', 'free-fall', 'drag', 'drop-speed', 'discharge', 'critical-depth', 'reach', 'jet', 'stone', 'bow', 'bubble', 'overhang', 'columns', 'ice', 'sight', 'stream-power', 'travertine', 'froude', 'gap',
  'crossing', 'storage', 'wave', 'jump', 'thickness', 'retraction', 'capillary',
  'melt', 'glow', 'lava-slope', 'crust',
] as const
export type FormulaName = typeof formulaNames[number]

/** Text may hold links: `[words](entry-id)`, `[words](scene:Scene name)`,
 * `[words](app:app-id)`, `[words](control:setting)` or
 * `[words](diagram:diagram-id)`. */
export interface Section {
  title: string
  text: readonly string[]
  /** Set out above the text. */
  formula?: FormulaName
}
export interface Entry {
  id: string
  title: string
  subject: Subject
  /** One line for lists. */
  summary: string
  text: readonly Section[]
  /** The deeper level: equations, units, assumptions, worked examples. */
  technical?: readonly Section[]
  diagram?: Diagram
  /** Scenes in the simulator, by name. */
  scenes?: readonly string[]
  see: readonly string[]
  sources: readonly Source[]
}
export interface Fall extends Entry {
  subject: 'falls'
  /** Where it is, as an address: town or park, state, country. */
  place: string
  region: Region
  at: readonly [lat: number, lon: number]
  river: string
  /** Meters from the lip to the foot, all steps together. Left out when no
   * good source gives one. */
  height?: Figure
  /** The longest single drop, m, when the fall has more than one. */
  drop?: Figure
  width?: Figure
  /** Long-term mean, cubic meters a second. */
  flow?: Figure
  /** What a figure measures, or why it is a range. */
  notes?: Partial<Record<'height' | 'drop' | 'width' | 'flow', string>>
  kind: string
  rock?: string
  names?: string
}
export const isFall = (entry: Entry): entry is Fall => entry.subject === 'falls'
export type FallWithHeight = Fall & { height: Figure }
export const hasHeight = (entry?: Entry): entry is FallWithHeight =>
  !!entry && isFall(entry) && entry.height !== undefined

export const low = (figure: Figure) => (typeof figure === 'number' ? figure : figure[0])
export const high = (figure: Figure) => (typeof figure === 'number' ? figure : figure[1])
export const middle = (figure: Figure) => (low(figure) + high(figure)) / 2

/** A length from a source that gives it in feet. */
export const feet = (value: number) => value * 0.3048

const plain = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 4 })
const rounded = new Intl.NumberFormat('en-US', { maximumSignificantDigits: 3 })
const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })
const span = (figure: Figure, say: (value: number) => string) => {
  const from = say(low(figure))
  const to = say(high(figure))
  return from === to ? from : `${from}–${to}`
}
const inMeters = (value: number) => (value < 10 ? plain : whole).format(value)
/** Feet that a source gives come back as they were. The rest are only
 * converted, so they are rounded. */
const inFeet = (value: number) => {
  const length = value / feet(1)
  const given = Math.abs(length - Math.round(length)) < 0.001
  return (given || length < 100 ? whole : rounded).format(length)
}
/** Metric first, then feet, both as people write them. */
export const sayLength = (figure: Figure) => `${span(figure, inMeters)} m (${span(figure, inFeet)} ft)`
export const sayFlow = (figure: Figure) => `${span(figure, plain.format)} m³/s (${span(figure, (value) => rounded.format(value * 35.3147))} cu ft/s)`
/** Short enough for a chart. */
export const sayFigure = (figure: Figure, unit: string) => `${span(figure, unit === 'm' ? inMeters : plain.format)} ${unit}`
