/**
 * The TOASTER's way from one scene to the other in an A/B mix: wipes, moves,
 * and layers that stay on top. It belongs to the mix and is saved with it.
 */

/** The order is the number the shader knows each one by. Add new ones at the end. */
export const videoWipes = [
  'Dissolve', 'Across', 'Down', 'Corner', 'Barn doors', 'Blinds', 'Checkers', 'Zigzag',
  'Box', 'Circle', 'Diamond', 'Star', 'Heart', 'Clock',
] as const
export const videoMoves = [
  'Push', 'Slide', 'Squeeze', 'Spin', 'Page peel', 'Tiles', 'Drips', 'Toast',
] as const
export const videoLayers = ['Luma key', 'Chroma key', 'Inset'] as const
export const videoTransitions = [...videoWipes, ...videoMoves] as const
export const switches = [...videoTransitions, ...videoLayers] as const
export type Switch = (typeof switches)[number]

/** Layers stay when the T-bar has arrived. The first scene keeps the camera. */
const layers: ReadonlySet<Switch> = new Set(videoLayers)
export const isLayer = (name: Switch) => layers.has(name)

type Range = readonly [start: number, label: string, min: number, max: number, unit: string, help: string]
export const switcherDials = {
  soft: [4, 'Softness', 0, 100, '%', 'Blur the edge between the two scenes.'],
  border: [0, 'Border', 0, 100, '%', 'Draw a colored line along the edge.'],
  borderHue: [48, 'Border hue', 0, 360, '°', 'Choose the color of the border.'],
  borderTint: [0, 'Border color', 0, 100, '%', 'Go from a white border to a strongly colored one.'],
  x: [50, 'Across', 0, 100, '%', 'Move the middle of the shape or the inset from left to right.'],
  y: [50, 'Down', 0, 100, '%', 'Move the middle of the shape or the inset from top to bottom.'],
  size: [38, 'Inset size', 10, 90, '%', 'Set how much of the picture the inset covers.'],
  level: [45, 'Key level', 0, 100, '%', 'Choose where the second scene starts to show.'],
  keyHue: [205, 'Key hue', 0, 360, '°', 'Choose the color that is cut out of the second scene. 205° is a blue sky.'],
} as const satisfies Record<string, Range>
export type SwitcherDial = keyof typeof switcherDials

export type Switcher = Record<SwitcherDial, number> & {
  name: Switch
  /** Keep what the key would cut out, and the other way round. */
  invert: boolean
  /** Length of an automatic move in beats. Zero goes by the seconds of the mix. */
  beats: number
}
export const beatLengths = [0, 1, 2, 4, 8, 16] as const

const dials = Object.keys(switcherDials) as SwitcherDial[]
export const switcherDefaults: Readonly<Switcher> = Object.freeze({
  name: 'Across',
  ...(Object.fromEntries(dials.map((key) => [key, switcherDials[key][0]])) as Record<SwitcherDial, number>),
  invert: false,
  beats: 0,
})

/** Which dials change something for each switch. */
export function dialsOf(name: Switch): readonly SwitcherDial[] {
  const edge = ['soft', 'border', 'borderHue', 'borderTint'] as const, middle = ['x', 'y'] as const
  if (name === 'Luma key') return ['level', 'soft']
  if (name === 'Chroma key') return ['keyHue', 'level', 'soft']
  if (name === 'Inset') return [...middle, 'size', ...edge.slice(1)]
  if (['Barn doors', 'Box', 'Circle', 'Diamond', 'Star', 'Heart', 'Clock'].includes(name)) return [...edge, ...middle]
  if (['Across', 'Down', 'Corner', 'Blinds', 'Checkers', 'Zigzag', 'Drips'].includes(name)) return edge
  return []
}

export const switcherError = () => new Error('Invalid video switcher')
/** Read what a file or a link holds. Dials that are missing start as usual. */
export function readSwitcher(value: unknown): Switcher {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw switcherError()
  const saved = value as Partial<Switcher>
  const read = { ...switcherDefaults, ...saved }
  const known = Object.keys(saved).every((key) => Object.hasOwn(switcherDefaults, key))
  const inside = dials.every((key) => {
    const [, , min, max] = switcherDials[key]
    return Number.isFinite(read[key]) && read[key] >= min && read[key] <= max
  })
  if (
    !known || !inside || !switches.includes(read.name) || typeof read.invert !== 'boolean' ||
    !beatLengths.some((beats) => beats === read.beats)
  )
    throw switcherError()
  return read
}

/** A cue or a picker can own a look without owning a live mix, layers or a clock.
 * Never retain a reference to a deck or carry its unrelated settings. */
export type VideoName = (typeof videoTransitions)[number]
export type VideoTransition = { name: VideoName } & Partial<Record<SwitcherDial, number>>
export const defaultVideoTransition: Readonly<VideoTransition> = Object.freeze({ name: 'Across' })

export function copyVideoTransition(switcher: Switcher): VideoTransition | undefined {
  const name = videoTransitions.find((n) => n === switcher.name)
  if (!name) return undefined
  const recipe: VideoTransition = { name }
  for (const key of dialsOf(name)) {
    if (switcher[key] !== switcherDefaults[key]) recipe[key] = switcher[key]
  }
  return recipe
}

/** Validate both compact and expanded input. Explicit defaults have the same
 * canonical form as omitted dials, including when comparing saved tours. */
export function readVideoTransition(value: unknown): VideoTransition {
  const full = readSwitcher(value)
  const recipe = copyVideoTransition(full)
  if (!recipe || !Object.hasOwn(value as object, 'name')) throw switcherError()
  const allowed = new Set<string>(['name', ...dialsOf(recipe.name)])
  if (Object.keys(value as object).some((key) => !allowed.has(key))) throw switcherError()
  return recipe
}
export const saveVideoTransition = (value: VideoTransition) => readVideoTransition(value)
export function switcherFor(recipe: VideoTransition): Switcher {
  return { ...switcherDefaults, ...recipe }
}

/** Only what differs from the start, so links stay short. */
export function saveSwitcher(switcher: Switcher): Partial<Switcher> {
  const changed = Object.entries(switcher).filter(
    ([key, value]) => key === 'name' || value !== switcherDefaults[key as keyof Switcher],
  )
  return Object.fromEntries(changed)
}

/** How long an automatic move takes, within what an A/B mix allows. */
export function switchSeconds({ beats }: Switcher, seconds: number, tempo: number) {
  if (!beats || !(tempo > 0)) return seconds
  return Math.min(30, Math.max(0.25, (beats * 60) / tempo))
}

/** The numbers of the shader, in its order. */
export function switcherUniforms(s: Switcher, progress: number, aspect: number) {
  // Border hue runs around six 60° sectors. The same ramp shifted by two sectors per
  // channel gives RGB, with white at zero tint. The chroma key instead needs a unit
  // direction for the projection in keyed() in switcher.wgsl.
  const tint = s.borderTint / 100, hue = s.borderHue / 60
  const channel = (offset: number) => {
    const k = (offset + hue) % 6
    return 1 - tint * Math.max(0, Math.min(k, 4 - k, 1))
  }
  const key = s.keyHue * (Math.PI / 180)
  return [
    switches.indexOf(s.name), progress, s.soft / 100, aspect,
    channel(5), channel(3), channel(1), s.border / 100,
    s.x / 100, s.y / 100, s.size / 100, s.level / 100,
    Math.cos(key), Math.sin(key), Number(s.invert), 0,
  ]
}
