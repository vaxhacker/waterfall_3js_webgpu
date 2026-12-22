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
  { name: 'Taped desk', wallpaper: 'Mixing desk', control: 'Fader', label: 'Masking tape',
    note: 'Channel faders, masking tape and the nearest marker.' },
  { name: 'Road case', wallpaper: 'Road case', control: 'Rubber knob', label: 'Cloth tape',
    note: 'A flight case with cloth tape and a silver paint pen.' },
  { name: 'Hi-fi', wallpaper: 'Brushed steel', control: 'Turned metal', label: 'Engraved',
    note: 'Brushed aluminium, turned knobs and engraved names.' },
  { name: 'Field kit', wallpaper: 'Hammered green', control: 'Numbered dial', label: 'Embossed tape',
    note: 'Hammered green paint, dials that turn past a mark, embossed tape.' },
  { name: 'Walnut synth', wallpaper: 'Walnut', control: 'Synth knob', label: 'Silkscreen',
    note: 'Oiled walnut, silver-capped knobs and white print.' },
  { name: 'Dam board', wallpaper: 'Control room', control: 'Lever', label: 'Screw plate',
    note: 'Enamel levers on the wiring picture of a dam.' },
  { name: 'Darkroom', wallpaper: 'Darkroom', control: 'Timer', label: 'Film leader',
    note: 'Luminous timers under a red lamp, names in wax pencil on film.' },
  { name: 'Wet slate', wallpaper: 'Slate', control: 'Pebble', label: 'Chalk',
    note: 'River pebbles in wet grooves and chalk that will wash off.' },
  { name: 'Valve amp', wallpaper: 'Tolex', control: 'Pointer', label: 'Script',
    note: 'Oxblood vinyl, gold piping and chicken-head knobs.' },
  { name: 'Drawing office', wallpaper: 'Blueprint', control: 'Slide rule', label: 'Drafting',
    note: 'White lines on blueprint and a slide rule for each macro.' },
  { name: 'Organ loft', wallpaper: 'Organ loft', control: 'Drawbar', label: 'Stop tab',
    note: 'Carved oak, drawbars and ivory stop tabs.' },
  { name: 'Comic page', wallpaper: 'Comic page', control: 'Ink dial', label: 'Caption box',
    note: 'Ink, dots and a narrator who names everything.' },
  { name: 'Blacklight', wallpaper: 'Blacklight', control: 'Light ring', label: 'Stage tape',
    note: 'Glowing stage tape and rings of light in a dark club.' },
  { name: 'Star chart', wallpaper: 'Star chart', control: 'Astrolabe', label: 'Brass plate',
    note: 'Brass astrolabes on an enamel map of the sky.' },
  { name: 'Pump house', wallpaper: 'Concrete', control: 'Handwheel', label: 'Stencil',
    note: 'Cast handwheels on concrete with stencilled names.' },
  { name: 'Cardboard box', wallpaper: 'Cardboard', control: 'Paper arrow', label: 'Marker',
    note: 'Cut-out arrows on split pins, drawn straight on the box.' },
  { name: 'Swimming pool', wallpaper: 'Pool tiles', control: 'Lane float', label: 'Painted tile',
    note: 'Lane ropes, lifebuoys and depth-marker tiles.' },
  { name: 'Lacquer box', wallpaper: 'Lacquer', control: 'Bead', label: 'Paper slip',
    note: 'Black lacquer, gold waves, counting beads and brushed paper.' },
  { name: 'Dial box', wallpaper: 'Workstation', control: 'Dimple dial', label: 'Typed card',
    note: 'A grey desktop dial box with typed cards.' },
  { name: 'Sun temple', wallpaper: 'Sandstone', control: 'Sundial', label: 'Carved',
    note: 'Carved stone where the shadow does the pointing.' },
  { name: 'Capsule', wallpaper: 'Capsule', control: 'Selector', label: 'Silkscreen',
    note: 'A spacecraft panel with bar knobs and white print.' },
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
  river: ['Walnut synth', 'Field kit', 'Wet slate', 'Taped desk', 'Valve amp'],
  stone: ['Sun temple', 'Sun temple', 'Wet slate', 'Wet slate', 'Sun temple'],
  works: ['Pump house', 'Dam board', 'Dam board', 'Dam board', 'Blacklight'],
  survey: ['Field kit', 'Field kit', 'Dam board', 'Field kit', 'Dam board'],
  sky: ['Star chart', 'Star chart', 'Capsule', 'Capsule', 'Star chart'],
  club: ['Valve amp', 'Blacklight', 'Hi-fi', 'Road case', 'Blacklight'],
  studio: ['Walnut synth', 'Taped desk', 'Hi-fi', 'Road case', 'Valve amp'],
  film: ['Darkroom', 'Taped desk', 'Hi-fi', 'Darkroom', 'Darkroom'],
  chapel: ['Organ loft', 'Walnut synth', 'Star chart', 'Organ loft', 'Star chart'],
  print: ['Comic page', 'Cardboard box', 'Drawing office', 'Comic page', 'Comic page'],
  brush: ['Lacquer box', 'Lacquer box', 'Lacquer box', 'Lacquer box', 'Lacquer box'],
  screen: ['Dial box', 'Dial box', 'Dial box', 'Dial box', 'Blacklight'],
  sums: ['Drawing office', 'Drawing office', 'Drawing office', 'Drawing office', 'Star chart'],
  pool: ['Swimming pool', 'Swimming pool', 'Swimming pool', 'Wet slate', 'Swimming pool'],
  quiet: ['Walnut synth', 'Hi-fi', 'Hi-fi', 'Hi-fi', 'Lacquer box'],
  play: ['Cardboard box', 'Cardboard box', 'Cardboard box', 'Cardboard box', 'Comic page'],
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
