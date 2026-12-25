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
  // Older edits used the wider lips and the camera positions that went with them.
  'Iguazú Falls': {
    frameRadius: 14.8, frameYaw: -21, framePitch: 17, frameX: -1.06, frameY: 3.06, focus: 14.8,
    opening: 2.3, bankStart: 1.8, lip: 1.54,
    fallBands: 7, fallGap: 8, fallNotch: 237, fallTrickle: 55, fallLace: 0.73,
    mistOpacity: 0.39, mistSize: 1.1, mistRise: 3.15,
    plumeSpread: 1.24, plumeDensity: 0.76, plumeHeight: 1.09, sprayLight: 0.85,
    horizonStyle: 'Tropical karst', horizonHeight: 0.87, horizonRoughness: 1, horizonDepth: 1.18,
    haze: 0.84, skyPower: 0.66, skyContrast: 1, skyYaw: 0, exposure: -0.5,
    tintWaterHue: 139, tintWaterSaturation: 34, tintWaterAmount: 29,
  },
  'Dettifoss': {
    frameRadius: 15.6, frameYaw: 29, framePitch: 14, frameX: -1.13, frameY: 3.52, frameZ: -1.23, focus: 15.6,
    bankStart: 0.2, rockHeight: 0.57, lip: 1.64, riverEnabled: false,
    riverWidth: 4.2, riverSpeed: 1, riverSilt: 0.14, rapids: 0.25,
    fallBands: 0, fallArch: 0, reach: 1.14, fallWaist: 1, fallSpread: 0.12,
    horizonHeight: 0.41, skyContrast: 0.8, ambient: 1.44, shadowFloor: 0.04, exposure: -0.55,
    tintWaterHue: 41, tintWaterSaturation: 18, tintWaterLightness: 58, tintWaterAmount: 64,
  },
}
