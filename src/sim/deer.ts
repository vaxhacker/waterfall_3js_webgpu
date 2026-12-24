import { defineDials } from './dials'

export const deerKinds = ['White-tailed deer', 'Red deer', 'Fallow deer'] as const
export const deerPlaces = ['At the water', 'On the banks', 'Far in the mist'] as const
export type DeerKind = (typeof deerKinds)[number]
export type DeerPlace = (typeof deerPlaces)[number]
export const deerChoices = {
  deerKind: 'White-tailed deer' as DeerKind,
  deerPlace: 'At the water' as DeerPlace,
}

/** Deer start at zero, so every scene keeps its present picture until they are raised. */
export const deer = defineDials({
  deer: [0, 'Deer', 0, 9, 1, '',
    'Bring deer to the pool. They come in a fixed order, so raising this never moves the ones already there.'],
  deerHerd: [0, 'Herd', 0, 15, 1, '',
    'Choose other animals and other places to stand.'],
  deerBucks: [35, 'Bucks and stags', 0, 100, 1, '%',
    'Set how many of the grown deer are males.'],
  deerFawns: [20, 'Fawns', 0, 100, 1, '%',
    'Set how many of the deer are this year’s young.'],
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
    'Soak the coat until it darkens and clings. Rain and spray wet it as well.'],
  deerGraze: [.35, 'Grazing', 0, 1, .01, '×',
    'Set how much of the time their heads are down to graze or drink.'],
  deerAlert: [.4, 'Watchfulness', 0, 1, .01, '×',
    'Set how often they lift the head, turn their ears and look at you.'],
  deerWalk: [.3, 'Walking', 0, 1, .01, '×',
    'Set how much of the time they walk from place to place.'],
  deerFlee: [0, 'Leap away', 0, 100, 1, '%',
    'Send them bounding off, from the first start at 1% to gone at 100%. Drag it, or let a tour or an oscillator move it.'],
})
