import { readBank } from '@waterfallsim/studio/scene/router-bank'
import { lipName } from '@waterfallsim/studio/scene/lip-plan'
import { readDeer } from '@waterfallsim/studio/scene/placed-deer'
import { readTrees } from '@waterfallsim/studio/scene/placed-trees'
import { readRocks } from '@waterfallsim/studio/scene/placed-rocks'
import { readPattern } from '@waterfallsim/studio/scene/surge-pattern'
import { readWords } from '@waterfallsim/studio/scene/scripture-words'
import { brand } from '@waterfallsim/studio/app/brand'
import { controls, defaults } from '@waterfallsim/studio/scene/settings'
import { isMoving } from '@waterfallsim/studio/scene/insert-design'
import { isChoice, isField, isSwitch, isText, settingEditor, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { settingLocations } from '@waterfallsim/studio/ui/setting-locations'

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
  Fluid: 'Shape the falls, adjust the current and ripples, or trace the flow with dye. Set up pouring and skipping stones here.',
  World: 'Set the landscape, sky, plants, animals and lights. Find Wet patterns and branching vines here.',
  Motion: 'Set the simulation rate, air currents, foliage motion and wave patterns.',
  Render: 'Adjust print effects, lens flare and quality.',
  Observatory: 'Build an observatory over the falls. Shape its towers and arches, then adjust the stone, copper and window light.',
  'Scene recipe': 'See the settings changed from defaults, with their saved values before animation.',
  'Waterfall designer': 'Choose a shape, reverse the flow or adjust the width and twist of the falling sheet.',
  'Dye & flow prints': 'Follow three pigments through the river, over the lip and into the pool. Hold a print for Photo or send the ramp to Color.',
  'Pool & shoreline': 'Choose a pool or a hard floor. Set the width of the basin and how the water reflects light.',
  'Upstream river': 'Add a river above the falls. Link its flow to the waterfall or set its speed separately.',
  'Pressure & flight': 'Thin the air, change spray drag and estimate how far water can cool before it lands.',
  'Lip & envelope': 'Shape the edge the water spills over and the rhythm of each surge.',
  Hydrodynamics: 'Adjust turbulence, impact, waves and gravity. Gravity also affects thrown objects.',
  'Rock skipping': 'Choose a stone and a throw pattern. Use English to curve the throw sideways.',
  'Flood memory': 'Raise the waterline and watch the newly exposed bank dry. Sheltered pockets retain water longer.',
  'Pond life': 'Float lily pads, flowers, duckweed, pond scum and frogs in the pool.',
  'Wet patterns': 'Grow reaction–diffusion patterns on wet stone and connect them to music.',
  'Campfire & steam': 'Build a fire and adjust how it responds to wind, water and fuel.',
  'Planets & moons': 'Raise the angular radius above zero to see a planet or moon.',
  Lightning: 'Set the timing, shape and brightness of flashes. Zero intensity turns them off.',
  'Sky & sunlight': 'Place the sun, change its brightness and adjust the light falling across the scene.',
  'Fluorescent circuits': 'Program drift, failing starts and rolling outages for the gallery or a connected lamp.',
  'Key light': 'Position and color the main lamp. Use Power to change its brightness.',
  'Fill light': 'Lighten the shadows left by the main lamp. Adjust position, brightness and color.',
  'Rim light': 'Position a lamp behind the subject to highlight its edges.',
  'Starting view': 'Set a view distance above zero to choose the opening camera position.',
  'Interface glass': 'Choose a window theme, tint, transparency and tooltip size or delay.',
  'Color studio': 'Tint individual materials or grade shadows, midtones and highlights together.',
  'Glitch & bash': 'Distort the displayed image with tears, blocks and color shifts.',
}
const detailNotes: Record<string, string> = {
  'Pond placement': 'Move and spread the clusters. A different seed changes the leaf shapes, frog markings and jump times.',
  'Leaves & water beads': 'Raise Lily pads to see the blades. Move close to see individual droplets along the veins.',
  'Lily flowers': 'Raise Water lilies to add blooms. Lower Petal opening for buds or Petal blush for ivory petals.',
  'Algae & duckweed': 'Raise Pond scum for algae or Duckweed for paired leaves. Raft drift moves both.',
  'Frog markings & motion': 'Add Frogs, then give them lily pads to rest on. A zero Hop interval keeps each frog in place.',
  'Source & timing': 'Place the dye nozzles along or across the river. Adjust the sweep and pulse intervals to space the ribbons before they go over the lip.',
  'Pigment colors': 'Mix three pigments by hue, saturation and lightness. Use the eyedropper to match a sample from the scene.',
  'Palette colors': 'Use the current K0LORS palette to set the three dye pigments.',
  'Band shape': 'Move or narrow the selected hue band. Adjust its edge and strength without changing other bands.',
  'Color channels': 'Fine-tune or animate the three color channels on the selected material.',
  'Tint channels': 'Fine-tune or animate the channels of this tint.',
  'Stop channels & mapping': 'Adjust the selected color and position, then choose how light or surface properties drive the gradient.',
  'Branching vines & roots': 'Grow forks toward damp rock or masonry. Change the balance of winding roots, leafy tips and blossoms, then let new growth play notes.',
  'Color cycling': 'Split a palette into numbered inks. Animate three ranges independently or sync their rates to tempo.',
  'Range A': 'Rotate the first set of inks. B and C take priority wherever their ranges overlap.',
  'Range B': 'Cycle a second set of inks. This range takes priority over A.',
  'Range C': 'Cycle a third set of inks. This range takes priority over A and B.',
  'Dither screen': 'Blend adjacent inks with a pattern of dots. Control the shape, strength and spacing of the screen.',
  'Tracking head': 'Point the array and set its movement. Set both arcs to zero for fixed pointing.',
  'Receiver finish': 'Paint the metal panels, age the supports and light the feed and the console strip.',
  'Breaks & fills': 'Rotate the beat, choose another seeded fill, lift the ghost notes or extend a drum signal.',
  'Kit balance': 'Mix kick, snare and cymbal levels independently. Change the tuning or tail of all three.',
  'Rib cage': 'Carve ribs below the jaw and spread them along the banks of the gorge.',
  'Beam & aim': 'Aim the beam with azimuth and elevation. Open the half-angle to 180° to reach all sides.',
  'Strip light': 'Extend the light into a tube and connect it to a fluorescent circuit.',
  'Fluorescents': 'Light the ceiling above the bathing gallery. Use Fluorescent circuits for drift and intermittent starts.',
  'Gallery spill': 'Tune light on the tile, arches and water independently of tube emission.',
  'Outage & restart': 'Shape how failing lights dim, hesitate and recover. Only fixtures with Failing starts enabled are affected.',
  'Timing by row': 'Drive the banks together or send a moving wave down the length of the gallery.',
  'Studio strips': 'Place a complete working tube in the scene. Its position and color remain editable under Key, Fill or Rim light.',
  'Canvas & masonry': 'Furl the canvas, change the starting angle of the sails and weather the tower or extend the jetty.',
  'Monitor bank': 'Place CRT monitors in rows on plinths in the pool. Raise CRT monitors above zero to see them.',
  'Picture tubes': 'Route some or all of the tesseract to the screens. Adjust phosphor, signal offset and scanlines.',
  'Oscilloscope': 'Mix a pair of traveling waves into the CRTs. Assign the sidechain to Vertical gain for a response to music.',
  'Air & drainage': 'Control where bubbles form and how long their liquid film survives as they drift away.',
  'Film detail': 'Vary the cell walls and fine bubbles inside a raft. Impact ripples also work on clear water.',
  'Bubble structure': 'Size, stretch and group the bubbles. Move close to the pool to see individual cells.',
  'Foam boundaries': 'Join the falling seams to the pool and open clear patches in older foam.',
  'Light in foam': 'Balance wet highlights, rim light and the shadowed tint of air below the surface.',
  'Scene followers & triggers': 'Follow water, fire or weather continuously or apply a short pulse when an event crosses the threshold.',
  'Return EQ':'Shape the processed tape signal before its level, pan and room send. Flat resets all three bands on this return only.',
  'Source sends': 'Set each channel’s tape send independently of dry gain. Room sends remain separate.',
  'Detector & range': 'Set which sound or event starts compression and how far it can turn down the mix.',
  'Attack & release': 'Set how quickly the compressor catches peaks and how long it takes the mix to rise again.',
  'Makeup & comparison': 'Restore level after compression and compare the processed mix at a similar volume.',
  'Mist placement': 'Set where drops catch the light, how far they spread and how gaps move across the spray.',
  'Arc geometry': 'Scale and aim the bows. Adjust the gap, outer rim and darker band between them.',
  'Drop spectrum': 'Adjust the size and variety of drops, then filter the resulting colors with a polarizer.',
  'Water & steam': 'Adjust how water cools the fire, how quickly the wood dries and how long steam lasts.',
  'Other inputs': `Use an audio file, ${brand.name} playback, a microphone or a loopback device.`,
  'External input compressor': 'Even out mic, tab or file levels before detection. Mix and water bypass this stage.',
  'Detector filters & response': 'Choose which frequencies and how much of each hit move the sliders.',
  'Input EQ': 'Choose which frequencies the sidechain hears. Playback and recording stay unchanged.',
  'Water pickup': 'Set how strongly flowing water and individual impacts move connected sliders.',
  Waterfall: 'Balance ongoing flow, individual impacts and echoes. Zero pickup leaves impacts alone.',
  'Pickup area': 'Follow water across the whole scene or isolate a circle around one point.',
  Sources: 'Balance the river, crest, falling water, landing area, pool and underwater pressure.',
  'Window & bursts': 'Shape the fades on both grain sources. Choose a pitched figure and how many grains play on each onset.',
  'Reaction & diffusion': 'Balance feed and loss to grow cells or branching channels. Use Seed pulse to restart a fading patch.',
  'Wet surface mask': 'Keep the pigment near the waterline, favor wetter areas, or limit it to stone or masonry.',
  'Pigment & edges': 'Color the core and front separately, draw contours or add light to new growth.',
  'Pattern music': 'Pair a pattern with a score. Let growth drive the notes and use the music to color and feed the rock.',
  'Grain links': 'Connect the burst envelope and pitch to the picture. Let the waterfall move a grain control in return.',
  'Area acoustics': 'Mix reflections from the scene with the chosen room. Raise Reverb mix to hear them.',
}

export function sectionHint(title: string, kind: 'group' | 'details') {
  const notes = kind === 'group' ? groupNotes : detailNotes
  return Object.hasOwn(notes, title) ? notes[title] : (kind === 'group' ? groups : details).get(title)
}

function rockCount(text: unknown) {
  const n = readRocks(text).filter(Boolean).length
  return n === 1 ? '1 boulder' : `${n || 'no'} boulders`
}

function pushCount(text: unknown) {
  const n = readPattern(text).length
  return n === 1 ? '1 push' : `${n || 'no'} pushes`
}

function wordCount(text: unknown) {
  const n = readWords(text).size
  return n ? `${n} ${n === 1 ? 'reading' : 'readings'} changed` : 'as written'
}

const deerCount = (text: unknown) => `${readDeer(text).filter(Boolean).length || 'no'} deer`

function treeCount(text: unknown) {
  const n = readTrees(text).filter(Boolean).length
  return `${n || 'no'} ${n === 1 ? 'tree' : 'trees'}`
}

/** The control can show a name or a pattern for a stored number. */
export function displayValue(key: Field, value: unknown) {
  const editor = settingEditor(key)
  if (editor.kind === 'indexed') return editor.options[Math.round(Number(value)) - controls[editor.key][1]] ?? String(value)
  if (editor.kind === 'steps') return Math.round(Number(value)).toString(2).replaceAll('0', '').length + ' of 16 steps'
  if (editor.kind === 'switch') return Number(value) >= 0.5 ? 'on' : 'off'
  return literalValue(key, value)
}

/** The top of a moving band's threshold dial follows the sound. */
export const automatic = (key: string, value: number) => value > 0 && key.endsWith('Threshold') && isMoving(key)

/** Keep the number and its unit where the reader needs to type it, as in WaterfallScript. */
export function literalValue(key: Field, value: unknown) {
  if (typeof value === 'boolean') return value ? 'on' : 'off'
  if (key === 'diveShafts' && value === -1) return 'Follow caustics'
  if (automatic(key, Number(value))) return 'Auto'
  if (key === 'diveParticles' && value === -1) return 'Follow bubbles'
  if (key === 'routerBank') return readBank(value).filter(Boolean).length + ' / 8 stored'
  if (key === 'lipPlan') return lipName(value)
  if (key === 'rocks') return rockCount(value)
  if (key === 'surgePattern') return pushCount(value)
  if (key === 'audioTekherLoop') return value ? String(value).split(',').length + ' frozen steps' : 'Live'
  if (key === 'scriptureWords') return wordCount(value)
  if (key === 'deer') return deerCount(value)
  if (key === 'mushroomPatches') return value ? 'Custom' : 'Automatic'
  if (key === 'xmasTrees') return treeCount(value)
  if (isChoice(key) || isSwitch(key) || isText(key)) return String(value)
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
