import { category } from './gallery'
import { sameLook, type MacroLook } from './macro-look'
import { sceneLooks } from './scene-looks'
import { presets, presetView, type Settings } from './settings'

/** A wallpaper, a control and a label that were drawn for each other. */
export interface Scheme extends MacroLook {
  readonly name: string
  readonly note: string
}

export const schemes = [
  { name: 'Graphite', wallpaper: 'Graphite', control: 'Light ring', label: 'Print',
    note: 'A dark synth with soft black knobs, each in a ring of lights.' },
  { name: 'Champagne', wallpaper: 'Champagne', control: 'Machined knob', label: 'Engraved',
    note: 'A brushed faceplate with turned aluminium knobs and engraved names.' },
  { name: 'Crimson', wallpaper: 'Crimson', control: 'Gloss knob', label: 'Print',
    note: 'A red synth with a black deck, gloss knobs and white print.' },
  { name: 'Plain', wallpaper: 'Plain', control: 'Slider', label: 'Plain',
    note: 'The panel without any decoration.' },
] as const satisfies readonly Scheme[]
export type SchemeName = (typeof schemes)[number]['name']

const byName = new Map<string, Scheme>(schemes.map(scheme => [scheme.name, scheme]))
export const schemeNamed = (name: SchemeName) => byName.get(name)!

/** The scheme with exactly this wallpaper, control and label, if there is one. */
export const matchingScheme = (look: MacroLook): Scheme | undefined => schemes.find(scheme => sameLook(scheme, look))

/** The scene's own colour theme, as one of five tones. Every desktop theme
 * is grey. */
const tones = ['warm', 'green', 'cold', 'grey', 'vivid'] as const
type Tone = (typeof tones)[number]
const themeTones: Partial<Record<Settings['theme'], Tone>> = {
  Amber: 'warm', 'Volcanic glass': 'warm',
  Canopy: 'green', 'Arcade phosphor': 'green',
  Polar: 'cold', Lagoon: 'cold', 'Aero glass': 'cold',
  Graphite: 'grey', 'Lunar dust': 'grey',
  Orchid: 'vivid', 'Liquid neon': 'vivid',
}

/** The hardware that suits a kind of place, for each tone in the order above. */
const shelves = {
  river: ['Champagne', 'Graphite', 'Crimson', 'Graphite', 'Crimson'],
  stone: ['Champagne', 'Champagne', 'Champagne', 'Champagne', 'Champagne'],
  works: ['Graphite', 'Graphite', 'Graphite', 'Graphite', 'Crimson'],
  survey: ['Champagne', 'Graphite', 'Graphite', 'Champagne', 'Crimson'],
  sky: ['Graphite', 'Graphite', 'Crimson', 'Graphite', 'Crimson'],
  club: ['Graphite', 'Graphite', 'Crimson', 'Graphite', 'Crimson'],
  studio: ['Champagne', 'Champagne', 'Champagne', 'Graphite', 'Crimson'],
  film: ['Graphite', 'Graphite', 'Graphite', 'Graphite', 'Crimson'],
  chapel: ['Champagne', 'Champagne', 'Champagne', 'Graphite', 'Crimson'],
  print: ['Crimson', 'Crimson', 'Crimson', 'Crimson', 'Crimson'],
  brush: ['Champagne', 'Champagne', 'Champagne', 'Graphite', 'Champagne'],
  screen: ['Graphite', 'Graphite', 'Crimson', 'Graphite', 'Crimson'],
  sums: ['Champagne', 'Graphite', 'Crimson', 'Graphite', 'Crimson'],
  pool: ['Crimson', 'Crimson', 'Crimson', 'Crimson', 'Crimson'],
  quiet: ['Champagne', 'Champagne', 'Champagne', 'Champagne', 'Champagne'],
  play: ['Crimson', 'Crimson', 'Crimson', 'Crimson', 'Crimson'],
} as const satisfies Record<string, readonly [SchemeName, SchemeName, SchemeName, SchemeName, SchemeName]>
type Place = keyof typeof shelves

/** A drawing style is what anyone notices first. */
const drawn: Partial<Record<Settings['look'], Place>> = {
  'Comic ink': 'print', '80s cartoon': 'print', Anime: 'print',
  'Wet-on-wet oils': 'brush',
  'Elden Ring': 'chapel', Medieval: 'chapel', 'Guild classic': 'chapel',
  'SGI VRML': 'screen', PlayStation: 'screen', N64: 'screen', Voxel: 'screen', '80s CGI': 'screen',
  'DOS adventure': 'screen', Retro: 'screen',
}
const collections: Readonly<Record<string, Place>> = {
  'Natural wonders': 'river', Nature: 'river', Motion: 'river', 'World falls': 'river', Headwaters: 'river',
  Weather: 'river', 'After Rain': 'river', 'The Weather Takes a Bow': 'river', 'Hemp Forest': 'river',
  Ruins: 'stone', 'What if?': 'stone', 'Cloud Terraces': 'stone', 'The Sunken Meridian': 'stone',
  Geothermal: 'works', 'Machine Garden': 'works', 'Second Shift': 'works', 'One Heat': 'works',
  'The Water Clocks In': 'works', 'Future Sound of Manchester': 'works',
  'Field studies': 'survey', 'Committees of Manitoba': 'survey',
  Space: 'sky', 'The Grand Tour': 'sky', 'Binary Light': 'sky', 'Prisms of Winter': 'sky',
  Electronica: 'club', 'Dual LFO': 'club', 'Neon Runoff': 'club', 'Neon Current': 'club',
  'Divine Moment of Truth': 'club', 'Into K-Space': 'club',
  Liquids: 'studio', Showpieces: 'studio', Headliners: 'studio', Encore: 'studio', 'Sugar House': 'studio',
  'Sound into Light': 'studio', 'Weightless Records': 'studio', 'Reverse Label': 'studio', 'Living Score': 'studio',
  'Other Frequencies': 'studio', 'Last Call at the Pier': 'studio',
  Cinema: 'film', 'In the Light': 'film', 'Inside the Drop': 'film', 'The Rain Camera': 'film', 'Between Two Seconds': 'film',
  Nightfall: 'chapel', Briarfall: 'chapel', Moonfall: 'chapel', 'The Last Starwood': 'chapel', 'A Wizard’s Palace': 'chapel',
  'Paper Current': 'print', Colourfast: 'print', 'Light in Transit': 'print', 'The Orchard Above the Storm': 'print',
  'The Quiet Brush': 'brush', 'The Black Index': 'brush',
  'Glitch lab': 'screen', Demoscene: 'screen', 'Game worlds': 'screen', Screensavers: 'screen', 'Disk Two': 'screen',
  'Worlds on a Wire': 'screen', 'Idle Time': 'screen', 'After Hours': 'screen', 'Please Stand By': 'screen',
  Math: 'sums', Topology: 'sums', 'Julia After Rain': 'sums', 'A House Without a Roof': 'sums',
  'Living water': 'pool', 'Hotline Broward County': 'pool', 'The Empty Baths': 'pool', '∞': 'pool',
  'Everything Under the Boat': 'pool',
  Minimalist: 'quiet', 'Under New Management': 'play',
}
/** For a collection that is newer than the list above. */
const regions: Partial<Record<Settings['region'], Place>> = {
  'Lunar surface': 'sky', 'Frozen moon': 'sky', 'Outer space': 'sky',
  Pyramids: 'stone', 'Ancient ruins': 'stone', 'Redwall canyon': 'stone', 'Sea arch': 'pool',
}

const places = new Map(presets.map(({ name }, index) => [name, index]))
const found = new Map<string, Scheme>()

/** The look of a scene that has not been given one. It depends on the scene
 * as published, not on edits, so the panel never changes under someone who
 * is working on it. */
export function automaticScheme(scene: string | undefined): Scheme {
  const index = places.get(scene ?? '')
  if (scene === undefined || index === undefined) return schemes[0]
  let scheme = found.get(scene)
  if (!scheme) {
    const { look, region, theme } = presetView(index)
    const place = drawn[look] ?? (region === 'Power station' ? 'works' : undefined) ??
      collections[category(scene)] ?? regions[region] ?? 'river'
    scheme = schemeNamed(sceneLooks[scene] ?? shelves[place][tones.indexOf(themeTones[theme] ?? 'grey')]!)
    found.set(scene, scheme)
  }
  return scheme
}

/** What a scene's Macros panel wears: the choice saved with it, or its own. */
export const lookFor = (s: Settings, scene: string | undefined): MacroLook => s.macroLook ?? automaticScheme(scene)
