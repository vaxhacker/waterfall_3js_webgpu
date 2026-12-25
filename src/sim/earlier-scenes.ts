import type { Settings } from './settings'

/** What a scene was before it was done over, where an old link would no longer
 * make a picture. Links, tours and A/B slots leave a value out when it equals the
 * one here, so those made before the change open as they were sent. The camera
 * in them stands where it stood, and the new focus and plants do not fit it. */
export const earlierScenes: Readonly<Record<string, Partial<Settings>>> = {
  // Old Sanctuary edits omitted spray at 129. The Real falls dials already
  // have their original values in laterDefaults.
  'Hidden Sanctuary': { spray: 129 },
  // Before 1.11, edited links, A/B slots and tour stops omitted these values.
  'Bonus Lagoon': { sun: 8 },
  'Executive Aquarium': { impactMist: 22, fillY: 2 },
  // Until 1.6.1 it was seen from six metres.
  'Hemp Garden': {
    frameRadius: 6.1, frameYaw: 16.8, framePitch: 4, frameX: -4.05, frameY: 2.2,
    focus: 5.6, aperture: 20, ao: true, hempForm: 'Classic fans', hempFlower: 72,
  },
  // Preserve the original paths of the side streams in saved edits.
  'Lunar Tide': { reach: 1, fallGather: 0 },
  'Event Horizon': { reach: 1 },
  'The Spores Have Clocks': { reach: 1, fallGather: 0 },
  // Until 1.11.0 it was by day, on a bank with other ground under the tree.
  'The Train Is on Time': {
    region: 'Mud flats', terrainSeed: 150, sky: 'Sunlight', elevation: 20, exposure: -0.9,
    xmasTrees: '1qUpsYA', xmasKind: 'Norway spruce', xmasTheme: 'Jewels', xmasBulb: 1.9, xmasGlow: 1.7,
    frameRadius: 4.8, frameYaw: 27, framePitch: 12, frameX: 6.35, frameY: 2.4, frameZ: 6,
  },
  // Until 1.11.0 these lighthouses stood in the cliff. Whoever moved one along a
  // single axis still finds it there.
  'Escape Key Observatory': { signalTower: 0.88, towerX: -5.21, towerZ: -4.33 },
  'The Last Ferryman': { signalTower: 0.78, towerX: -5.21, towerZ: -4.33 },
  'A Place for the Mist': { signalTower: 0.96, towerX: -5.21, towerZ: -4.33 },
  'Tide at Daybreak': { signalTower: 0.98, towerX: -5.21, towerZ: -4.33 },
  'The Pier Keeps Time': {
    signalTower: 1, towerX: -6.2, towerZ: -1,
    keyX: -6.2, keyY: 11.6, keyZ: -1, fillX: -6.2, fillY: 11.6, fillZ: -1,
  },
}
