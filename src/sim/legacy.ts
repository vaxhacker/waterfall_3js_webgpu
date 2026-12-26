// Each old slot in the randomizer opens the same successor as its bookmark.
// Keep these in the original, zero-based catalog order.
export const retiredMachineScenes = [
  { index: 301, title: 'Amber Lens', successor: 'The Singing Spine' },
  { index: 302, title: 'The Brine Organ', successor: 'Weld Light' },
  { index: 303, title: 'Salvage Weather', successor: 'The Last Dry Dock' },
  { index: 503, title: 'Mind Your Head on the Hatch', successor: 'Check the Loop for Leaks' },
] as const

// Version 1 files can reference removed effect settings at the top level,
// inside a sparse preset patch, in a modulation table or on a macro. Only
// discard these known keys. Typos must still reach the normal validators.
const retired = new Set([
  'orrery',
  'orreryClock',
  'orreryLift',
  'meridianDial',
  'wizardHat',
  'wizardHatX',
  'wizardHatZ',
  'wizardHatYaw',
  'wizardHatDrift',
  'wizardHatHue',
  'wizardHatGem',
  'mystify',
  'mystCorners',
  'mystCopies',
  'mystGap',
  'mystDrag',
  'mystSeed',
  'mystSpeed',
  'brickMaze',
  'mazeStride',
  'mazeTime',
  'mazeWindow',
  'mazeView',
  'mazeBrick',
  'mazeHue',
  'mazePolish',
  'mazeEye',
  'mazeBob',
  'mazeLight',
  'magmaBlue',
  'machineIris',
  'machineArmor',
  'machinePods',
  'machineScale',
  'machineRobot',
  'machineRobotZ',
])
export function retiredSetting(key: unknown) {
  return typeof key === 'string' && retired.has(key)
}

export function activeFields(fields: Record<string, unknown>) {
  if (!Object.keys(fields).some(retiredSetting)) return fields
  return Object.fromEntries(Object.entries(fields).filter(([key]) => !retired.has(key)))
}
