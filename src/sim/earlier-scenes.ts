import type { Settings } from './settings'

/** What a scene was before it was done over, where an old link would no longer
 * make a picture. Links, tours and A/B slots leave a value out when it equals the
 * one here, so those made before the change open as they were sent. The camera
 * in them stands where it stood, and the new focus and plants do not fit it. */
export const earlierScenes: Readonly<Record<string, Partial<Settings>>> = {
  // Old Sanctuary edits omitted spray at 129. The Real falls dials already
  // have their original values in laterDefaults.
  'Hidden Sanctuary': { spray: 129 },
  // Until 1.6.1 it was seen from six metres.
  'Hemp Garden': {
    frameRadius: 6.1, frameYaw: 16.8, framePitch: 4, frameX: -4.05, frameY: 2.2,
    focus: 5.6, aperture: 20, ao: true, hempForm: 'Classic fans', hempFlower: 72,
  },
  // Until 1.11.0 it was by day, on a bank with other ground under the tree.
  'The Train Is on Time': {
    region: 'Mud flats', terrainSeed: 150, sky: 'Sunlight', elevation: 20, exposure: -0.9,
    xmasTrees: '1qUpsYA', xmasKind: 'Norway spruce', xmasTheme: 'Jewels', xmasBulb: 1.9, xmasGlow: 1.7,
    frameRadius: 4.8, frameYaw: 27, framePitch: 12, frameX: 6.35, frameY: 2.4, frameZ: 6,
  },
  // Edited links used to omit these camera, lighting and flow values.
  'Camp at Blue Hour': { frameYaw: 18.4, frameX: -1.39, lensMm: 27, backdrop: 'Violet dusk', skyPower: 0.48 },
  'The Drowned Arcade': { sideJets: 1 },
  'Parrot Patrol': { skyBlur: 0, skyYaw: 106, skyPower: 0.57, skyDrift: 0.37 },
  'The Crimson Oath': { pulseLight: 0.43, fallBands: 4 },
  'Memory Card Sea': { longitude: -13.8, latitude: 31.2, planetPhase: 33 },
  'After the Test Card': {
    frameRadius: 8.65, frameYaw: 8, framePitch: 14.8, frameX: -0.45, frameY: 2.36,
    checkerX: 1.2, checkerHeight: 2.37, checkerReach: 2.06, checkerRate: 0.15, checkerSpin: 0.3, gravity: 9.81,
  },
  'Maple After Rain': { skyYaw: 0 },
  'Tithe of Gold': { frameYaw: 30, frameX: -0.93, sun: -42 },
  'Porcelain Thread': { laminar: 0, laminarReach: 76, ao: true },
  'Black Mass': { frameYaw: 7.4, framePitch: -5.2 },
  'Moth Light': { frameRadius: 7.3, frameYaw: 23, frameX: -1.87, skyContrast: 1, sunHalo: 1, skyPower: 0.49 },
  'Customs on Europa': {
    frameRadius: 15.5, frameX: -1.77, fov: 56, panArc: 3.2,
    longitude: 26, latitude: 19.1, planet: 9.7,
  },
  'Havasu Falls': { zoneSheetSaturation: 0, efflorescence: 0.94, mineralHeight: 1.18, frameX: 0.61, frameYaw: -18 },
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
