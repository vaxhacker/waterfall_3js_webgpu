import { defineDials } from './dials'
import type { Settings } from './settings'

export const machines = defineDials({
  machineWidth: [
    4.35,
    'Bank spacing',
    2.6,
    8,
    0.01,
    'm',
    'Set the distance from the waterfall axis to each arch foot or hydraulic pedestal.',
  ],
  machineZ: [
    -1.5,
    'First footing Z',
    -3,
    7,
    0.01,
    'm',
    'Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall.',
  ],
  machineCut: [
    0,
    'Replace natural banks',
    0,
    1,
    1,
    '',
    'Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill.',
  ],
  machineRibs: [
    0,
    'Rib vaults',
    0,
    6,
    1,
    '',
    'Raise successive pairs of articulated arches along the pool. Zero removes the arches.',
  ],
  machineHeight: [
    7.65,
    'Vault height',
    4,
    14,
    0.01,
    'm',
    'Lift the central spine. The arches curve down to meet the pool at the same points.',
  ],
  machineJoints: [
    14,
    'Vertebrae per side',
    4,
    22,
    1,
    '',
    'Divide each arch into fitted shells with separate knuckles and swept fins.',
  ],
  machineSweep: [
    0.84,
    'Fin sweep',
    0,
    2,
    0.01,
    '×',
    'Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae.',
  ],
  machinePods: [
    0,
    'Organ pipes',
    0,
    6,
    1,
    '',
    'Grow pairs of fluted resonators along the banks, each with its own feeding tubes.',
  ],
  machineScale: [
    1,
    'Resonator size',
    0.45,
    1.8,
    0.01,
    '×',
    'Enlarge the resonators, their mouths and the bundle of pipes at each base.',
  ],
  machineIris: [
    0,
    'Iris radius',
    0,
    5,
    0.01,
    'm',
    'Set a luminous iris in a spiral of curved vanes above the weir. Zero removes the entire assembly.',
  ],
  machineArms: [
    0,
    'Hydraulic arms',
    0,
    2,
    1,
    '',
    'Add a salvage arm on the left bank, then a second on the opposite bank.',
  ],
  machineReach: [
    0.65,
    'Reach across pool',
    0.1,
    1,
    0.01,
    '',
    'Extend the arms toward the channel. The elbows and rams follow the wrists.',
  ],
  machineLift: [
    3.62,
    'Wrist height',
    1.68,
    6.45,
    0.01,
    'm',
    'Position the grippers above the water. The two steel links keep their lengths as the elbows fold.',
  ],
  machineGrip: [
    0.48,
    'Open jaws',
    0,
    1,
    0.01,
    '',
    'Open the articulated fingers around the inspection lamp.',
  ],
  machineBays: [
    0,
    'Workshop bays',
    0,
    4,
    1,
    '',
    'Build a pump house with fan ducts and service decks along both sides of the pool.',
  ],
  machineHoist: [
    0,
    'Crane height',
    0,
    15,
    0.05,
    'm',
    'Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane.',
  ],
  machineCrew: [
    0,
    'Repair stations',
    0,
    2,
    1,
    '',
    'Place a suited technician at a control console on a small service platform. The second station faces the first across the pool.',
  ],
  machinePaintHue: [
    28,
    'Enamel hue',
    0,
    360,
    1,
    '°',
    'Repaint the salvaged ironwork and tint the highlights on the vertebrae.',
  ],
  machinePatina: [
    0.51,
    'Corrosion',
    0,
    1,
    0.01,
    '',
    'Let corrosion spread from the seams into the paint and fleck the polished shells.',
  ],
  machineOil: [
    0.82,
    'Oil film',
    0,
    1,
    0.01,
    '',
    'Wet the housings with oil and bring out iridescent grazing highlights.',
  ],
  machineFlutes: [
    0.69,
    'Surface fluting',
    0,
    1,
    0.01,
    '',
    'Adjust the depth of fine parallel grooves in the shells and armour.',
  ],
  machineLightHue: [
    181,
    'Inspection hue',
    0,
    360,
    1,
    '°',
    'Tint the inspection lamps, the veins under each arch and the central iris.',
  ],
  machineGlow: [
    1.2,
    'Lamp brightness',
    0,
    6,
    0.01,
    '×',
    'Light the inspection lamps and channels. Zero extinguishes their reflected light too.',
  ],
  machineSpill: [
    1,
    'Light on pool',
    0,
    4,
    0.01,
    '×',
    'Change how strongly the brightest fixtures light surrounding metal, spray and water.',
  ],
  machinePulse: [
    0.17,
    'Light cycle',
    0,
    1.5,
    0.01,
    'Hz',
    'Run a slow pulse through the inspection lights and their reflections. Zero holds them steady.',
  ],
})
export const machineTerrain = [
  'machineWidth',
  'machineZ',
  'machineCut',
  'machineRibs',
  'machineHeight',
  'machineJoints',
  'machineSweep',
  'machinePods',
  'machineScale',
  'machineIris',
  'machineArms',
  'machineReach',
  'machineLift',
  'machineGrip',
  'machineBays',
  'machineHoist',
  'machineCrew',
] as const satisfies readonly (keyof typeof machines.defaults)[]

export function machinePresent(s: Settings) {
  return (
    s.machineIris > 0 ||
    s.machineHoist > 0 ||
    Math.max(s.machineRibs, s.machinePods, s.machineArms, s.machineBays, s.machineCrew) >= 0.5
  )
}
export function machineExcavated(s: Settings) {
  return s.machineCut > 0 && machinePresent(s)
}

// Distance from the water axis. The longest reach must also be possible
// at maximum lift, with enough room for two opposing grippers to close.
export function wristOffset(s: Settings) {
  const reach = Math.min(5.35, s.machineWidth - 1.1)
  return s.machineWidth - 1.2 - ((reach - 1.2) * (s.machineReach - 0.1)) / 0.9
}

export function irisMount(s: Settings) {
  const r = s.machineIris
  return { y: 6.5 + 0.63 * r, z: -3.4 + 0.19 * r }
}

// The nearest strong sources are represented by at most one mirrored
// pair. The fourth component enables the second light on the right bank.
function sources(s: Settings) {
  if (s.machineArms >= 0.5)
    return [wristOffset(s), s.machineLift - 0.74, s.machineZ, s.machineArms >= 1.5 ? 1 : 0]
  if (s.machineIris) {
    const { y, z } = irisMount(s)
    return [0, y, z + 0.27 * s.machineIris, 0]
  }
  if (s.machinePods >= 0.5)
    return [
      s.machineWidth - 0.61 * s.machineScale,
      3.29 * s.machineScale,
      s.machineZ + 0.64 * s.machineScale,
      s.machinePods >= 1.5 ? 1 : 0,
    ]
  if (s.machineRibs >= 0.5) return [s.machineWidth - 0.46, 1.16, s.machineZ + 0.42, 1]
  if (s.machineCrew >= 0.5)
    return [s.machineWidth * 0.61 - 0.2, 1.41, s.machineZ + 2.08, s.machineCrew >= 1.5 ? 1 : 0]
  if (s.machineBays >= 0.5) return [s.machineWidth + 0.46, 2.72, s.machineZ + 0.57, 1]
  return [0, s.machineHoist - 0.55, s.machineZ, 0]
}
export function machinesUniforms(s: Settings) {
  const rad = Math.PI / 180
  return [
    ...sources(s),
    s.machinePaintHue * rad,
    s.machinePatina,
    s.machineOil,
    s.machineFlutes,
    s.machineLightHue * rad,
    machinePresent(s) ? s.machineGlow : 0,
    s.machineSpill,
    s.machinePulse,
  ]
}

export const machineRecipes = {
  Spine: { machineRibs: 5, machineWidth: 3.85, machineHeight: 7.51, machineSweep: 1.12, machineCut: 1 },
  'Amber iris': {
    machineIris: 3.8,
    machinePods: 2,
    machineLightHue: 31,
    machinePaintHue: 36,
    machineGlow: 1.81,
  },
  Organ: { machinePods: 6, machineWidth: 3.28, machineScale: 1.44, machineLightHue: 352, machineGlow: 1.48 },
  Salvage: {
    machineArms: 1,
    machineWidth: 5,
    machineZ: 2.55,
    machineReach: 0.89,
    machineLift: 2.84,
    machineGrip: 0.68,
    machineCrew: 1,
  },
  'Pump house': {
    machineArms: 2,
    machineBays: 3,
    machineHoist: 9.35,
    machineCut: 1,
    machineLightHue: 42,
    machinePaintHue: 192,
  },
  'Remove machinery': {},
} satisfies Record<string, Partial<Settings>>
