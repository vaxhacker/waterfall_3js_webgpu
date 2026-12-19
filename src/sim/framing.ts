// A scene can set the starting composition independently of its moving path.
// The rig copies these values only when framed, leaving orbit and pan free.
export const framingKeys = [
  'frameRadius',
  'frameYaw',
  'framePitch',
  'frameX',
  'frameY',
  'frameZ',
] as const
export const frameDefaults = {
  frameRadius: 0,
  frameYaw: 0,
  framePitch: 5,
  frameX: -0.72,
  frameY: 3,
  frameZ: -2,
  terrainSeed: 0,
}
export const frameControls = {
  frameRadius: ['View distance', 0, 37, 0.05, 'm'],
  frameYaw: ['View azimuth', -180, 180, 0.1, '°'],
  framePitch: ['View elevation', -31, 88, 0.1, '°'],
  frameX: ['Target X', -10, 10, 0.01, 'm'],
  frameY: ['Target height', 0, 12, 0.01, 'm'],
  frameZ: ['Target Z', -10, 10, 0.01, 'm'],
  terrainSeed: ['Terrain seed', 0, 9999, 1, ''],
} as const
export const frameAdvice: Record<keyof typeof frameDefaults, string> = {
  frameRadius:
    'Set the opening distance from the target, starting at 0.45 m. Zero uses the automatic view for the landscape.',
  frameYaw:
    'With a custom view distance, move around the target. Positive angles start on the right bank.',
  framePitch:
    'With a custom view distance, raise the camera above the target or look up from pool level.',
  frameX: 'With a custom view distance, aim across the channel. The main lip is centered at −0.72 m.',
  frameY:
    'With a custom view distance, aim higher up the falls. The pool is at 0 m and the lip at 6.48 m.',
  frameZ:
    'With a custom view distance, aim farther upstream with negative values or toward the pool with positive ones.',
  terrainSeed:
    'Repeat a layout of rocks and plants. Positive seeds also shape cliffs and shelves to suit the region and riverbed. Zero restores the original layout.',
}
