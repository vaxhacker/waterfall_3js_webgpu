/**
 * How the deer of a scene look and live. Where they stand is in
 * placed-deer.ts, which also describes both to the rest of the app.
 */
import { defineDials } from '@waterfallsim/sdk/parameters/dials'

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
    'Cover the antlers in the soft skin they grow under in summer.'],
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
