import { defineDials } from '../../settings/dials'
import type { Settings } from '../../settings/settings'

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
  machineRibStep: [
    2.58,
    'Arch spacing',
    1.6,
    4,
    0.01,
    'm',
    'Move successive rib vaults apart along the pool. The first pair stays at First footing Z.',
  ],
  machineNerves: [
    0,
    'Nerve strands',
    0,
    5,
    1,
    '',
    'Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands.',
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
  machineArmor: [
    0,
    'Iris armor',
    0,
    24,
    1,
    '',
    'Fit overlapping shutter plates to the luminous iris. Zero exposes the tips of the vanes.',
  ],
  machinePylons: [
    0,
    'Pylon height',
    0,
    24,
    0.1,
    'm',
    'Raise two armored power towers with stepped buttresses and service decks beside the weir.',
  ],
  machineLab: [
    0,
    'Pump lab floors',
    0,
    3,
    1,
    '',
    'Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows.',
  ],
  machineCables: [
    0,
    'Cable bundles',
    0,
    6,
    1,
    '',
    'Suspend looms of insulated power cables between stanchions over the spillway.',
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
  machineRobot: [
    0,
    'Salvage robot',
    0,
    4.5,
    0.05,
    'm',
    'Set the height of a salvage robot on its own loading pier. Zero removes both the robot and pier.',
  ],
  machineRobotZ: [
    3.62,
    'Pier offset',
    -4,
    9,
    0.01,
    'm',
    'Slide the robot and its pier along the left bank relative to First footing Z.',
  ],
  machineWeld: [
    0,
    'Weld sparks',
    0,
    96,
    1,
    '',
    'Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left.',
  ],
  machineCycle: [
    0.23,
    'Work cycle',
    0,
    1.5,
    0.01,
    'Hz',
    'Set the rate of the salvage robot’s tool stroke and welding passes. Zero holds the machinery and sparks still.',
  ],
  machineHull: [
    0,
    'Hull freeboard',
    0,
    11,
    0.05,
    'm',
    'Raise a stranded ship on the right bank. This measures the exposed hull from water to deck.',
  ],
  machineBreach: [
    0.53,
    'Hull damage',
    0,
    1,
    0.01,
    '',
    'Tear away hull plates to reveal the ship’s frames and inner bulkhead.',
  ],
  machineCranes: [
    0,
    'Portal cranes',
    0,
    6,
    1,
    '',
    'Place lattice cranes with counterweights and hanging hooks on the far quay.',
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
  'machineRibStep',
  'machineNerves',
  'machinePods',
  'machineScale',
  'machineIris',
  'machineArmor',
  'machinePylons',
  'machineLab',
  'machineCables',
  'machineArms',
  'machineReach',
  'machineLift',
  'machineGrip',
  'machineBays',
  'machineHoist',
  'machineCrew',
  'machineRobot',
  'machineRobotZ',
  'machineWeld',
  'machineHull',
  'machineBreach',
  'machineCranes',
] as const satisfies readonly (keyof typeof machines.defaults)[]

export function machinePresent(s: Settings) {
  return (
    s.machineIris > 0 ||
    s.machineHoist > 0 ||
    s.machinePylons > 0 ||
    s.machineRobot > 0 ||
    s.machineHull > 0 ||
    Math.max(
      s.machineRibs,
      s.machinePods,
      s.machineArms,
      s.machineBays,
      s.machineCrew,
      s.machineLab,
      s.machineCables,
      s.machineWeld,
      s.machineCranes,
    ) >= 0.5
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

// The elbow pin is also the origin of the moving forearm in all three GPU passes.
export function robotMount(s: Settings) {
  const reach = s.machineRobot / 3.2
  // Even a tall robot in a narrow channel needs a clear strip of water
  // between its pier and the centre of the waterfall.
  const x = -0.72 - Math.max(0.56 * s.machineWidth, 1.28 * reach + 0.6)
  const z = s.machineZ + s.machineRobotZ
  return {
    x,
    z,
    reach,
    elbow: [x + 0.69 * reach, 0.48 + 1.94 * reach, z + 0.26 * reach] as [number, number, number],
  }
}

export function weldMount(s: Settings) {
  return { y: Math.max(0.34, s.machineLift - 1.72), z: s.machineZ + 0.19 }
}

// The nearest strong sources are represented by at most one mirrored
// pair. Bit zero adds the right bank, bit one switches the pair to arc light.
function sources(s: Settings) {
  if (s.machineWeld >= 0.5) {
    const { y, z } = weldMount(s)
    return [wristOffset(s), y, z, s.machineArms >= 1.5 ? 3 : 2]
  }
  if (s.machineArms >= 0.5)
    return [wristOffset(s), s.machineLift - 0.74, s.machineZ, s.machineArms >= 1.5 ? 1 : 0]
  if (s.machineIris) {
    const { y, z } = irisMount(s)
    return [0, y, z + 0.27 * s.machineIris, 0]
  }
  if (s.machineRobot) {
    const { x, z, reach } = robotMount(s)
    return [-0.72 - x - 0.21 * reach, 0.48 + 2.86 * reach, z + 0.42 * reach, 0]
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
  if (s.machineHoist) return [0, s.machineHoist - 0.55, s.machineZ, 0]
  if (s.machineLab >= 0.5) return [2.64, 5.59, -2.62, 1]
  if (s.machinePylons) return [s.machineWidth + 0.36, s.machinePylons * 0.44, -0.83, 1]
  return [0, 0, 0, -1]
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
    ...robotMount(s).elbow,
    s.machineCycle,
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
  'Shutter vault': {
    machineIris: 3.81,
    machineArmor: 16,
    machinePylons: 13.9,
    machineWidth: 5.72,
    machineCut: 1,
    machinePaintHue: 26,
    machineLightHue: 32,
    machineGlow: 2.36,
  },
  'Pump lab': {
    machineLab: 2,
    machineCables: 4,
    machineCut: 1,
    machineWidth: 4.6,
    machinePaintHue: 178,
    machineLightHue: 17,
  },
  'Dock robot': { machineRobot: 3.2, machineRobotZ: 3.68, machinePaintHue: 29, machineLightHue: 183 },
  'Welding line': {
    machineArms: 2,
    machineWeld: 52,
    machineWidth: 5.32,
    machineReach: 0.81,
    machineLift: 2.55,
    machineBays: 2,
    machineCut: 1,
    machinePaintHue: 191,
    machineLightHue: 31,
  },
  'Ship repair': {
    machineHull: 5.2,
    machineBreach: 0.8,
    machineCranes: 3,
    machineWidth: 4.85,
    machineCut: 1,
  },
  'Remove machinery': {},
} satisfies Record<string, Partial<Settings>>
