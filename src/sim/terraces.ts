import { defineDials } from './dials'

export const terraces = defineDials({
  rainTemple: [0, 'Roof comb temple', 0, 1.45, 0.01, '×',
    'Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it.'],
  twinShrines: [0, 'Twin shrines', 0, 1.5, 0.01, '×',
    'Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them.'],
  roundLookout: [0, 'Round lookout', 0, 1.65, 0.01, '×',
    'Build a circular lookout with open windows on the right bank. Zero removes it.'],
  stoneGateway: [0, 'Corbelled gateway', 0, 1.5, 0.01, '×',
    'Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway.'],
  courtWalls: [0, 'Ballcourt walls', 0, 1.65, 0.01, '×',
    'Line the pool with sloping walls and a pair of stone rings. Zero removes the court.'],
  causeway: [0, 'Limestone causeway', 0, 11, 0.1, 'm',
    'Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end.'],
  chacMool: [0, 'Chac Mool', 0, 1.8, 0.01, '×',
    'Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth.'],
  terraceLevels: [6, 'Platform tiers', 3, 10, 1, '',
    'Divide the stepped platforms into more or fewer tiers without moving the buildings on top.'],
  terraceSpread: [1, 'Bank spacing', 0.8, 1.6, 0.01, '×',
    'Move the two bank buildings and the ballcourt walls away from the center of the falls.'],
  terraceRelief: [1, 'Roof crest height', 0, 1.8, 0.01, '×',
    'Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens.'],
  terracePaint: [0.78, 'Painted stone', 0, 1, 0.01, '',
    'Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains.'],
})

type Key = keyof typeof terraces.defaults
export const terraceTerrain = [
  'rainTemple', 'twinShrines', 'roundLookout', 'stoneGateway', 'courtWalls', 'causeway',
  'chacMool', 'terraceLevels', 'terraceSpread', 'terraceRelief',
] as const satisfies readonly Key[]

export const terraceRecipes = [
  { name: 'Rain temple', description: 'Climb the limestone steps to an openwork roof.', patch: { rainTemple: 1, causeway: 8.4 } },
  { name: 'Twin shrines', description: 'Frame the upper falls with two flights of stairs.', patch: { twinShrines: 1, terraceLevels: 4, terracePaint: 1 } },
  { name: 'Gateway', description: 'Wrap a stepped arch around the falling water.', patch: { stoneGateway: 1, terraceRelief: 0.76 } },
  { name: 'Flooded court', description: 'Follow the two stone rings down the length of the pool.', patch: { courtWalls: 1, terraceSpread: 1.05 } },
  { name: 'Lookout', description: 'Open a circular gallery on the right bank.', patch: { roundLookout: 1.14, terraceLevels: 3 } },
  { name: 'Chac Mool', description: 'Stand the carved figure on a plinth in the pool.', patch: { chacMool: 1.12 } },
  { name: 'Clear', description: 'Remove the terraces and reset their controls.', patch: {} },
] satisfies { name: string; description: string; patch: Partial<typeof terraces.defaults> }[]
