import { defineDials } from './dials'
import type { Settings } from './settings'

/** All of the pool fittings live in the same coordinate system as the
 * gallery. The leading wall sits directly under the lip of the fall. */
export const poolAxis = -0.72
export const poolHead = -3.26

export const resort = defineDials({
  resortWidth: [9.2, 'Swim width', 3, 20, 0.1, 'm',
    'Set the clear width between the pool walls. An existing gallery or industrial channel limits the width.'],
  resortLength: [18, 'Swim length', 5, 51, 0.1, 'm',
    'Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach.'],
  resortRise: [62, 'Floor rise', 0, 85, 1, '%',
    'Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects.'],
  resortEdge: [0.19, 'Coping height', 0.06, 1.2, 0.01, 'm',
    'Raise the lip and its deck above still water. A higher gallery platform sets the minimum.'],
  resortDeck: [4.2, 'Deck width', 1, 8, 0.1, 'm',
    'Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle.'],
  resortCoping: [0.42, 'Coping width', 0.15, 0.85, 0.01, 'm',
    'Set the width of the bullnose stones and depth plates along the water.'],
  resortWeir: [6.35, 'Feed wall', 0, 6.35, 0.01, 'm',
    'Raise a stepped wall beneath the waterfall. Galleries, power stations, channels and rivers keep their existing intake.'],
  resortRadius: [0, 'Corner radius', 0, 4, 0.05, 'm',
    'Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius.'],
  resortSteps: [6, 'Entry steps', 0, 10, 1, '',
    'Build a stair with a grab rail at the shallow end. The water flows over the submerged steps.'],
  resortLadders: [3, 'Swim ladders', 0, 8, 1, '',
    'Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall.'],
  resortShades: [5, 'Parasols', 0, 10, 1, '',
    'Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating.'],
  resortGrate: [0.16, 'Drain grille', 0, 1.2, 0.01, 'm',
    'Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace.'],
  resortRail: [0, 'Guard height', 0, 1.6, 0.01, 'm',
    'Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing.'],
  resortPitch: [0.14, 'Mosaic size', 0.045, 1.2, 0.005, 'm',
    'Set the size of each pool tile or concrete panel. The deck uses larger slabs.'],
  resortGrout: [0.034, 'Joint width', 0.003, 0.15, 0.001, '',
    'Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance.'],
  resortHue: [181, 'Lining hue', 0, 360, 1, '°',
    'Choose the glaze color inside the pool. Raise Lining tint for a stronger color.'],
  resortTint: [46, 'Lining tint', 0, 100, 1, '%',
    'Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze.'],
  resortGloss: [79, 'Wet polish', 0, 100, 1, '%',
    'Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights.'],
  resortConcrete: [0, 'Cast concrete', 0, 100, 1, '%',
    'Replace the ceramic finish with mottled cement, formwork joints and a rougher surface.'],
  resortRust: [3, 'Iron stains', 0, 100, 1, '%',
    'Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints.'],
  resortBand: [0.24, 'Waterline band', 0, 1.2, 0.01, 'm',
    'Set the height of the contrasting tile course across the waterline and step edges.'],
  resortAccent: [9, 'Accent hue', 0, 360, 1, '°',
    'Color the waterline course, lane targets, safety rails and striped fabric together.'],
  resortMarks: [89, 'Depth plates', 0, 100, 1, '%',
    'Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres.'],
  resortLanes: [0, 'Lap lanes', 0, 8, 1, '',
    'Paint centerlines and turning targets on the bed. Zero clears the lanes.'],
  resortLamps: [6, 'Lamp pairs', 0, 18, 1, '',
    'Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill.'],
  resortLampHue: [182, 'Lamp hue', 0, 360, 1, '°',
    'Choose the color of the underwater lamps and their reflections on the ripples.'],
  resortPower: [1.75, 'Lamp output', 0, 8, 0.01, '×',
    'Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark.'],
  resortWaterHue: [179, 'Pool hue', 0, 360, 1, '°',
    'Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength.'],
  resortWaterTint: [64, 'Pool tint', 0, 100, 1, '%',
    'Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene.'],
})
export const resortDefaults = { resortEnabled: false, ...resort.defaults }
export type ResortKey = keyof typeof resort.defaults
export const resortKeys = Object.keys(resortDefaults) as (keyof typeof resortDefaults)[]

export const resortTerrain = [
  'resortWidth', 'resortLength', 'resortRise', 'resortEdge', 'resortDeck', 'resortCoping',
  'resortWeir', 'resortRadius', 'resortSteps', 'resortLadders', 'resortShades', 'resortGrate', 'resortRail',
] as const satisfies readonly ResortKey[]

/** The simulator is a finite square with its upstream edge fixed at -12.
 * Keep the end wall inside it and never widen an existing paved channel. */
export function resortPlan(s: Settings) {
  const indoor = !s.hallBypass && s.hallBays > 0
  const channel = s.citySluice > 0 || s.cityBasin > 0
  const half = Math.min(s.resortWidth / 2, indoor ? s.hallWidth : Infinity, channel ? s.cityChannel : Infinity)
  const length = Math.min(s.resortLength, s.basin - 9.3,
    indoor ? s.hallBays * s.hallLength : Infinity)
  const end = poolHead + length
  const edge = indoor ? Math.max(s.hallDeck + 0.085, s.resortEdge) : s.resortEdge
  const deck = Math.min(s.resortDeck, indoor ? s.hallWidth - half + 0.85 : Infinity)
  const radius = Math.min(s.resortRadius, length * 0.17, half * 0.57)
  const coping = s.resortCoping
  const grate = Math.min(s.resortGrate, Math.max(0, deck - coping - 0.08))
  const seats = indoor || deck < 2.8 || s.resortRail > 0 ? 0
    : Math.min(Math.round(s.resortShades), 2 * Math.floor(length / 3.55))
  const rise = Math.min(s.depth - 0.35, s.depth * s.resortRise / 100)
  const near = Math.max(radius, indoor ? Math.min(length * 0.56, Math.ceil(s.hallRails / 2) * s.hallLength) : 0)
  const leftEnd = length - radius
  const rightEnd = Math.min(leftEnd, length - (s.resortSteps ? Math.min(3.86, length * 0.46) : 0))
  const leftLadders = Math.min(Math.ceil(s.resortLadders / 2), Math.max(0, Math.floor((leftEnd - near) / 1.04)))
  const rightLadders = Math.min(Math.floor(s.resortLadders / 2), Math.max(0, Math.floor((rightEnd - near) / 1.04)))
  return { half, length, end, edge, deck, radius, coping, grate, seats, rise, indoor, channel,
    near, leftEnd, rightEnd, leftLadders, rightLadders }

}
export type ResortPlan = ReturnType<typeof resortPlan>

export function insideResort(s: Settings, x: number, z: number) {
  const { half, end } = resortPlan(s)
  return Math.abs(x - poolAxis) <= half && z >= poolHead && z <= end
}

// Prepare linear tints once per frame, outside both fragment shaders.
function tint(hue: number, saturation: number) {
  const a = hue * Math.PI / 180
  const channel = (angle: number) => 1 - saturation * (1 - (0.5 + 0.5 * Math.cos(angle)) ** 2)
  return [channel(a), channel(a - 2 * Math.PI / 3), channel(a + 2 * Math.PI / 3)]
}

const empty = new Array<number>(28).fill(0)
export function resortUniforms(s: Settings) {
  if (!s.resortEnabled) return empty
  const { half, end, edge, coping, rise } = resortPlan(s)
  return [
    half, end, s.depth, rise,
    s.resortPitch, s.resortGrout, s.resortGloss / 100, s.resortConcrete / 100,
    ...tint(s.resortHue, s.resortTint / 100), s.resortRust / 100,
    ...tint(s.resortAccent, 0.95), s.resortBand,
    Math.round(s.resortLanes), s.resortMarks / 100, edge, coping,
    ...tint(s.resortLampHue, 0.88).map(v => v * s.resortPower), Math.round(s.resortLamps),
    ...tint(s.resortWaterHue, 0.99), s.resortWaterTint / 100,
  ]
}
