import { grainKeys } from '@waterfallsim/studio/scene/grain-studies'
import { metalDials } from '@waterfallsim/studio/scene/metal-design'
import { spirit } from '@waterfallsim/studio/scene/spirit-design'
import { defineApp } from '@waterfallsim/studio/ui/app-definition'
import { beatDevilApp } from '@waterfallsim/studio/ui/beat-devil-app'
import { puremoodsApp } from '@waterfallsim/studio/ui/puremoods-app'

export const soundApps = [
  defineApp({
    id: 'glaciermill', group: 'Sound', element: 'glaciermill-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.glaciermill?.on ? 'Glacier Mill 77' : '',
  }),
  defineApp({
    id: 'glasslake', group: 'Sound', element: 'glasslake-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.glasslake?.on ? 'Lake-O-Phone' : '',
  }),
  defineApp({
    id: 'floodbell', group: 'Sound', element: 'floodbell-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.floodbell?.on ? 'Ding Dong Dam' : '',
  }),
  defineApp({
    id: 'eightings', group: 'Sound', element: 'eightings-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.eightings?.on ? 'Eight Springs Resort' : '',
  }),
  defineApp({
    id: 'foldwater', group: 'Sound', element: 'foldwater-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.foldwater?.on ? 'Foldwater Taffy' : '',
  }),
  defineApp({
    id: 'beaconrock', group: 'Sound', element: 'beaconrock-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.beaconrock?.on ? 'Beacon Rock Radio' : '',
  }),
  defineApp({
    id: 'slatequarry', group: 'Sound', element: 'slatequarry-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.slatequarry?.on ? 'Bedrock Beat Co.' : '',
  }),
  defineApp({
    id: 'facets', group: 'Sound', element: 'facets-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.facets?.on ? 'Faucet Facets' : '',
  }),
  defineApp({
    id: 'windover', group: 'Sound', element: 'windover-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.windover?.on ? 'Breezy Boardwalk' : '',
  }),
  defineApp({
    id: 'mouthriver', group: 'Sound', element: 'mouthriver-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.mouthriver?.on ? 'Gurgle Choir' : '',
  }),
  defineApp({
    id: 'mangrove', group: 'Sound', element: 'mangrove-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.mangrove?.on ? 'Mangrove Jamboree' : '',
  }),
  defineApp({
    id: 'cavern', group: 'Sound', element: 'cavern-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.cavern?.on ? 'Cavern Clubhouse' : '',
  }),
  defineApp({
    id: 'threeweirs', group: 'Sound', element: 'threeweirs-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.threeweirs?.on ? 'Three Weirs Circus' : '',
  }),
  defineApp({
    id: 'opalfall', group: 'Sound', element: 'opalfall-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.opalfall?.on ? 'Opal Falls Arcade' : '',
  }),
  defineApp({
    id: 'spillway', group: 'Sound', element: 'spillway-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.spillway?.on ? 'Spillway Drive-In' : '',
  }),
  defineApp({
    id: 'shoal', group: 'Sound', element: 'shoal-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.shoal?.on ? 'Shoal Patrol' : '',
  }),
  defineApp({
    id: 'ferry', group: 'Sound', element: 'ferry-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.ferry?.on ? 'Ferry-Go-Round' : '',
  }),
  defineApp({
    id: 'fourotters', group: 'Sound', element: 'fourotters-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.fourotters?.on ? 'Otter Space' : '',
  }),
  defineApp({
    id: 'wildrice', group: 'Sound', element: 'wildrice-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.wildrice?.on ? 'Wild Rice Cooker' : '',
  }),
  defineApp({
    id: 'millwheel', group: 'Sound', element: 'millwheel-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.millwheel?.on ? 'Millwheel Meltdown' : '',
  }),
  defineApp({
    id: 'bentreed', group: 'Sound', element: 'bentreed-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.bentreed?.on ? 'Bent Reed Saloon' : '',
  }),
  defineApp({
    id: 'icesieve', group: 'Sound', element: 'icesieve-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.icesieve?.on ? 'Ice Sieve Fizz' : '',
  }),
  defineApp({
    id: 'chophouse', group: 'Sound', element: 'chophouse-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.chophouse?.on ? 'Chop House Special' : '',
  }),
  defineApp({
    id: 'highmist', group: 'Sound', element: 'highmist-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.highmist?.on ? 'High Mist Inn' : '',
  }),
  defineApp({
    id: 'sprayglass', group: 'Sound', element: 'sprayglass-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.sprayglass?.on ? 'Spray Glass Disco' : '',
  }),
  defineApp({
    id: 'eddyfield', group: 'Sound', element: 'eddyfield-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.eddyfield?.on ? 'Eddy Spaghetti' : '',
  }),
  defineApp({
    id: 'compassrose', group: 'Sound', element: 'compassrose-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.compassrose?.on ? 'Compass Rose Royale' : '',
  }),
  defineApp({
    id: 'wavebuoys', group: 'Sound', element: 'wavebuoys-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.wavebuoys?.on ? 'Buoy Band' : '',
  }),
  defineApp({
    id: 'headwater', group: 'Sound', element: 'headwater-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.headwater?.on ? 'Headwater Hi-Fi' : '',
  }),
  defineApp({
    id: 'loadeddice', group: 'Sound', element: 'loadeddice-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.loadeddice?.on ? 'Lucky Spill' : '',
  }),
  defineApp({
    id: 'sounding', group: 'Sound', element: 'sounding-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.sounding?.on ? 'Sounding Line Bait Co.' : '',
  }),
  defineApp({
    id: 'fourshores', group: 'Sound', element: 'fourshores-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.fourshores?.on ? 'Four Shores Resort' : '',
  }),
  defineApp({
    id: 'tracefossil', group: 'Sound', element: 'tracefossil-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.tracefossil?.on ? 'Fossil Record Co.' : '',
  }),
  defineApp({
    id: 'manymouths', group: 'Sound', element: 'manymouths-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.manymouths?.on ? 'Many Mouths Diner' : '',
  }),
  defineApp({
    id: 'longrapids', group: 'Sound', element: 'longrapids-studio', opaque: true,
    windowLayout: 'flush', keys: [], needs: ['running', 'readTick'],
    active: s => s.constellation?.longrapids?.on ? 'Rapids Stretch-O-Matic' : '',
  }),
  defineApp({
    id: 'spectra',
    group: 'Sound',
    element: 'spectra-scope',
    keys: [],
    needs: [],
  }),
  defineApp({
    id: 'scrubz',
    group: 'Sound',
    element: 'scrubz-studio',
    windowLayout: 'flush',
    opaque: true,
    console: true,
    keys: [],
    needs: ['jog', 'muted', 'paused', 'preview'],
  }),
  defineApp({
    id: 'grains',
    group: 'Sound',
    element: 'grain-studio',
    bus: 'Grains',
    keys: grainKeys,
    needs: [],
  }),
  defineApp({
    id: 'metal',
    group: 'Sound',
    element: 'metal-studio',
    bus: 'Metal',
    keys: ['audioNoise', ...Object.keys(metalDials.controls)],
    needs: [],
  }),
  defineApp({
    id: 'spirit',
    group: 'Sound',
    element: 'spirit-studio',
    bus: 'Spirit',
    voice: 'Spirit',
    keys: Object.keys(spirit.controls),
    needs: [],
  }),
  puremoodsApp,
  beatDevilApp,
] as const
