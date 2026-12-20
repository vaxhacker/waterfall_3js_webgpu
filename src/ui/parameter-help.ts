import { controls, defaults } from '../sim/settings'
import { isChoice, isField, isSwitch, settingLabel } from './catalog'
import type { Field } from './fields'
import { settingLocations } from './setting-locations'

// Make closed sections searchable by eye. Use their own controls as examples
// without mounting hidden sliders or reading layout on pointer movement.
const groups = new Map<string, string>()
const details = new Map<string, string>()
const list = new Intl.ListFormat('en')
for (const [path, fields] of Object.entries(settingLocations)) {
  const parts = path.split(' › ')
  if (parts.length < 2) continue
  const names = fields.split(' ').filter(isField).slice(0, 3).map(settingLabel)
  if (!names.length) continue
  const index = parts.length === 2 ? groups : details
  const title = parts.at(-1)
  if (title) index.set(title, 'Includes ' + list.format(names) + '.')
}

// Some sections have no direct fields, or need a prerequisite or an
// explanation of which signal they affect more than a list of controls.
const groupNotes: Record<string, string> = {
  'Scene recipe': 'See the settings changed from defaults, with their saved values before animation.',
  'Liquid mixer': 'Combine two liquids. Set their proportions, marbling and foam.',
  'Waterfall designer': 'Choose a shape, reverse the flow or adjust the width and twist of the falling sheet.',
  'Upstream river': 'Add a river above the falls. Link its flow to the waterfall or set its speed separately.',
  'Lip & envelope': 'Shape the edge the water spills over and the rhythm of each surge.',
  Hydrodynamics: 'Adjust turbulence, impact, waves and gravity. Gravity also affects thrown objects.',
  'Rock skipping': 'Choose a stone and a throw pattern. Use English to curve the throw sideways.',
  'Suspended spheres': 'Place floating lenses above the river, lip or pool. Hit one with a splash or a thrown object.',
  'Particles & fog': 'Add fireflies, pollen, embers, ash, glitter or mist.',
  'Campfire & steam': 'Build a fire and adjust how it responds to wind, water and fuel.',
  'Planets & moons': 'Raise the angular radius above zero to see a planet or moon.',
  Lightning: 'Set the timing, shape and brightness of flashes. Zero intensity turns them off.',
  'Sky & sunlight': 'Place the sun, change its brightness and adjust the light falling across the scene.',
  'Key light': 'Position and color the main lamp. Use Power to change its brightness.',
  'Fill light': 'Lighten the shadows left by the main lamp. Adjust position, brightness and color.',
  'Rim light': 'Position a lamp behind the subject to highlight its edges.',
  'Starting view': 'Set a view distance above zero to choose the opening camera position.',
  'Animation, oils & VRML': 'Explore cartoon shading, wet paint and early computer graphics.',
  'Interface glass': 'Choose a window theme, tint, transparency and tooltip size or delay.',
  'Color studio': 'Tint individual materials or grade shadows, midtones and highlights together.',
  'Lens & bokeh': 'Set the field of view, depth of field and shape of blurred highlights.',
  'Glitch & bash': 'Distort the displayed image with tears, blocks and color shifts.',
}
const detailNotes: Record<string, string> = {
  'Mist placement': 'Set where drops catch the light, how far they spread and how gaps move across the spray.',
  'Arc geometry': 'Scale and aim the bows. Adjust the gap, outer rim and darker band between them.',
  'Drop spectrum': 'Adjust the size and variety of drops, then filter the resulting colors with a polarizer.',
  'Water & steam': 'Adjust how water cools the fire, how quickly the wood dries and how long steam lasts.',
  'Other inputs': 'Use an audio file, Cascɐdè playback, a microphone or a loopback device.',
  'External input compressor': 'Even out mic, tab or file levels before detection. Mix and water bypass this stage.',
  'Detector filters & response': 'Choose which frequencies and how much of each hit move the sliders.',
  'Input EQ': 'Choose which frequencies the sidechain hears. Playback and recording stay unchanged.',
  'Water pickup': 'Set how strongly flowing water and individual impacts move connected sliders.',
  Waterfall: 'Balance ongoing flow, individual impacts and echoes. Zero pickup leaves impacts alone.',
  'Pickup area': 'Follow water across the whole scene or isolate a circle around one point.',
  Sources: 'Balance the river, crest, falling water, landing area, pool and underwater pressure.',
  'Area acoustics': 'Mix reflections from the scene with the chosen room. Raise Reverb mix to hear them.',
  'Aperture & exposure': 'Link brightness to the aperture and adjust shutter speed, ISO or neutral density.',
}

export function sectionHint(title: string, kind: 'group' | 'details') {
  const notes = kind === 'group' ? groupNotes : detailNotes
  return Object.hasOwn(notes, title) ? notes[title] : (kind === 'group' ? groups : details).get(title)
}

export function displayValue(key: Field, value: unknown) {
  if (typeof value === 'boolean') return value ? 'on' : 'off'
  if (isChoice(key) || isSwitch(key)) return String(value)
  const unit = controls[key][4]
  return String(value) + (unit && !['%', '×', '°', ':1'].includes(unit) ? ' ' : '') + unit
}

// Recipes can include a common reset patch. Count everything that will be
// written, but lead with the values that distinguish the recipe from defaults.
export function presetHint(patch: object) {
  const values: Partial<typeof defaults> = patch
  const fields = Object.keys(patch).filter(isField).filter((key) => values[key] !== undefined)
  if (!fields.length) return
  const distinct = fields.filter((key) => values[key] !== defaults[key])
  const examples = (distinct.length ? distinct : fields).slice(0, 2)
  const names = examples.map((key) => settingLabel(key) + ' ' + displayValue(key, values[key]))
  const extra = fields.length - names.length
  if (extra) names.push(`+${extra} more ${extra === 1 ? 'setting' : 'settings'}`)
  return names.join(' · ')
}
