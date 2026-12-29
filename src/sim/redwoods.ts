/**
 * The giant redwoods around the falls: their kinds and places, and their
 * settings.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import { settingGroup } from '@waterfallsim/studio/scene/setting-group'

export const redwoodKinds = ['Coast redwood', 'Giant sequoia'] as const
export const redwoodPlaces = ['Framing the falls', 'Along the banks', 'Far in the fog'] as const
export const redwoodLogs = ['None', 'In the pool', 'Bridge'] as const
export type RedwoodKind = (typeof redwoodKinds)[number]
export type RedwoodPlace = (typeof redwoodPlaces)[number]
export type RedwoodLog = (typeof redwoodLogs)[number]

/** Redwoods start at zero, so every scene keeps its present picture until they are raised. */
export const redwoods = defineDials({
  redwoods: [0, 'Redwoods', 0, 24, 1, '',
    'Grow giant redwoods around the falls. Trees come up in a fixed order, so raising this never moves the ones already there.'],
  redwoodSeed: [0, 'Grove', 0, 15, 1, '',
    'Choose another grove, with other places and shapes for its trees.'],
  redwoodGirth: [4.6, 'Trunk girth', 1.5, 9, .1, 'm',
    'Set how far through the largest trunks are, above the flare of the foot.'],
  redwoodHeight: [84, 'Redwood height', 25, 115, 1, 'm',
    'Set the height of the tallest trees. The falls are about 6 m high.'],
  redwoodLean: [.25, 'Trunk lean', 0, 1, .01, '×',
    'Let the trunks lean a little, each its own way.'],
  redwoodFlare: [1, 'Root flare', 0, 2, .01, '×',
    'Spread the foot of each trunk into folded buttresses.'],
  redwoodHollow: [.6, 'Burnt hollow', 0, 1, .01, '×',
    'Open a fire-blackened hollow in the foot of some trunks. At 1 a person could stand in it.'],
  redwoodBark: [1, 'Bark depth', 0, 2, .01, '×',
    'Cut the furrows between the long ridges of bark shallower or deeper.'],
  redwoodColor: [.6, 'Bark color', 0, 1, .01, '',
    'Turn the bark from weathered gray to cinnamon red.'],
  redwoodMoss: [.4, 'Bark moss', 0, 1, .01, '×',
    'Grow moss and lichen on the wet side of the trunks and on the fallen log.'],
  redwoodLimbs: [36, 'First branches', 6, 70, 1, '%',
    'Set how far up the trunk the living branches begin. Dead stubs hang below them.'],
  redwoodCrown: [1, 'Crown density', 0, 1.5, .01, '×',
    'Fill the crowns with more sprays. A dense crown shades the falls and leaves pools of sun.'],
  redwoodFog: [.5, 'Forest fog', 0, 1, .01, '×',
    'Hang fog between the trunks. Far trees fade in layers, and the sun draws shafts through it.'],
  redwoodFerns: [.7, 'Ferns and sorrel', 0, 1, .01, '×',
    'Plant sword ferns and redwood sorrel at the foot of the trees and on the fallen log.'],
  redwoodSway: [1, 'Redwood sway', 0, 3, .01, '×',
    'Let the wind move the crowns and hanging sprays. The trunks hardly stir.'],
})

/** Whether the scene has redwoods at all. They grow in the gorge alone. */
export const redwoodsGrow = (s: { redwoods: number; space: string }) => s.redwoods > 0 && s.space === 'Gorge'

/** Whatever makes the grove grow again. Like the terrain, it changes once in a morph and no LFO can move it. */
export const redwoodTerrain = [
  'redwoods', 'redwoodSeed', 'redwoodGirth', 'redwoodHeight', 'redwoodLean', 'redwoodFlare', 'redwoodHollow', 'redwoodLimbs', 'redwoodCrown', 'redwoodFerns',
] as const satisfies readonly (keyof typeof redwoods.controls)[]
export const redwoodSettings = settingGroup({
  lock: 'Plants',
  dials: redwoods,
  choices: {
    redwoodKind: ['Coast redwood', 'Kind of redwood', redwoodKinds,
      'Choose coast redwoods, tall and slender in the fog, or giant sequoias, broad cinnamon columns with rounded crowns.'],
    redwoodPlace: ['Framing the falls', 'Where they stand', redwoodPlaces,
      'Choose where the trees stand: around the picture, in rows down both banks, or fading into the fog behind the falls.'],
    redwoodLog: ['In the pool', 'Fallen log', redwoodLogs, 'Lay a fallen giant in the pool, or across the gorge above the falls.'],
  },
  ground: redwoodTerrain,
  words: 'giant redwood sequoia trees forest grove trunk bark',
})
export const redwoodChoices = redwoodSettings.starts
type Redwoods = typeof redwoodSettings.defaults

/** What decides the ground that the trunks cover. Empty without them. */
export const redwoodGround = (s: { space: string } & Redwoods) => redwoodsGrow(s)
  ? [s.redwoodKind, s.redwoodPlace, s.redwoods, s.redwoodSeed, s.redwoodGirth, s.redwoodFlare].join() : ''
/** The same for two settings that grow the same trees in one place, but for their kind. */
export const redwoodKey = (s: Redwoods) =>
  [s.redwoodPlace, s.redwoodLog, ...redwoodTerrain.map((key) => s[key])].join()
