/**
 * How the deer of a scene look and live. Where they stand is in
 * placed-deer.ts, which also describes both to the rest of the app.
 */
import { defineDials } from './dials'

export const deerKinds = ['White-tailed deer', 'Red deer', 'Fallow deer'] as const
export type DeerKind = (typeof deerKinds)[number]

/** How all deer of a scene look and live. Which ones there are, and where, is
 * one text of its own: see placed-deer.ts. */
export const deer = defineDials({
  deerSize: [1, 'Deer size', .6, 1.6, .01, '×',
    'Grow smaller or larger deer. At 1 they have their natural size beside a fall about 6 m high.'],
  deerAntlers: [.7, 'Antler age', 0, 1, .01, '',
    'Grow the antlers from the first spikes to the full head of an old male. At 0 they have been shed.'],
  deerVelvet: [0, 'Velvet', 0, 1, .01, '×',
    'Cover the antlers in the soft skin they grow under in summer. Halfway it peels off in rags.'],
  deerPoints: [1, 'Antler points', 0, 2, .01, '×',
    'Give the antlers fewer or more points, from two bare beams to a crowded head. At 1 they have as many as their age and kind.'],
  deerSpread: [1, 'Antler spread', .5, 1.6, .01, '×',
    'Set how far apart the antlers stand, from narrow and steep to wide and low.'],
  deerThickness: [1, 'Antler thickness', .5, 1.6, .01, '×',
    'Make the antlers slender or massive. The palms of fallow deer grow broader too.'],
  deerPointLength: [1, 'Point length', .3, 1.8, .01, '×',
    'Shorten the points to stubs or draw them out long.'],
  deerCurve: [1, 'Antler curve', 0, 1.4, .01, '×',
    'Straighten the antlers into spears or bend them farther round.'],
  deerUneven: [.25, 'Antler unevenness', 0, 1, .01, '',
    'Set how much left and right differ. At 0 they mirror each other, and near 1 they grow wild with odd points.'],
  deerStain: [0, 'Antler color', -1, 1, .01, '',
    'Bleach the antlers like old bone or stain them dark with bark. At 0 they have the usual color of their kind.'],
  deerWinter: [0, 'Winter coat', 0, 1, .01, '',
    'Turn the short red summer coat into the thick grey-brown one of winter.'],
  deerColor: [0, 'Coat color', -1, 1, .01, '',
    'Lighten or darken the coat. At 0 it has the usual color of its kind.'],
  deerSpots: [1, 'Spots', 0, 1.5, .01, '×',
    'Set how clearly the white spots show on fawns and fallow deer.'],
  deerFur: [1, 'Fur length', 0, 2, .01, '×',
    'Lay the fur shorter or longer.'],
  deerWet: [0, 'Wet fur', 0, 1, .01, '×',
    'Soak the coat until it darkens and clings. Rain wets it as well.'],
  deerMovement: [.5, 'Movement', 0, 1, .01, '×',
    'Set how much they move, from still as a statue to busy ears, tails and jaws and a step now and then.'],
  deerAlert: [.4, 'Watchfulness', 0, 1, .01, '×',
    'How often they lift their heads, prick their ears and look around.'],
})
