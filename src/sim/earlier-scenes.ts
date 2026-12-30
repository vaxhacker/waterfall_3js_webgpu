import type { Settings } from '@waterfallsim/studio/scene/settings'

// The original North Carolina cliff settings were already in 1.22 when these
// scenes first shipped. Keep that baseline fixed when their scenery changes.
// Shared edits and tour stops then need only the differences at each site.
const blueRidge = {
  cliffShore: 65, cliffBelly: -52, cliffTrees: 92, cliffLedges: 24, cliffCap: .38,
  cliffSeeps: 28, cliffCaves: 0, cliffShallows: 0,
} as const
const springLedge = { frameX: 0.81, frameY: 6.12, frameYaw: 14, framePitch: 15, frameRadius: 2.1, focus: 2.1 }

/** What a scene was before it was done over, where an old link would no longer
 * make a picture. Links, tours and A/B slots leave a value out when it equals the
 * one here, so those made before the change open as they were sent. The camera
 * in them stands where it stood, and the new focus and plants do not fit it. */
export const earlierScenes: Readonly<Record<string, Partial<Settings>>> = {
  // Preserve edits and tour stops made with the original granular mix.
  'Bass Fissure': {
    audioGrains: 39, audioGrainSize: 56, audioDensity: 23, audioReverse: 79, audioResonance: 71,
    audioEmbers: 54, audioFireRate: 1.45, audioSynthTone: 1320, audioSynthSweep: 91,
    audioSynthFM: 26, audioSynthPeak: 7.8, audioRing2Level: 75, audioRing3Level: 57,
  },
  'Sliding Rock': blueRidge,
  'Linville Falls': blueRidge,
  'Rainbow Falls': blueRidge,
  'Looking Glass Falls': blueRidge,
  'Moore Cove Falls': blueRidge,
  'Courthouse Falls': blueRidge,
  'Second Falls': blueRidge,
  'Bridal Veil Falls': blueRidge,
  'High Falls': blueRidge,
  'Triple Falls': blueRidge,
  'Hooker Falls': blueRidge,
  'Turtleback Falls': blueRidge,
  'Upper Whitewater Falls': blueRidge,
  'Dry Falls': blueRidge,
  'Cullasaja Falls': blueRidge,
  'Soco Falls': blueRidge,
  'Mingo Falls': blueRidge,
  'Juney Whank Falls': blueRidge,
  'Elk River Falls': blueRidge,
  'Crabtree Falls': blueRidge,
  'Roaring Fork Falls': blueRidge,
  'Catawba Falls': blueRidge,
  'Pearson’s Falls': blueRidge,
  'Hickory Nut Falls': blueRidge,
  'High Shoals Falls': blueRidge,
  'Stone Mountain Falls': blueRidge,
  'Window Falls': blueRidge,
  'The House Lights Go Down': { terrainSeed: 0 },
  'Rinse Until Blue': { spacing: 1.2, flight: .5 },
  // Edited Pacific scenes omitted the original creek recording.
  'Torrey Pines Falls': { audioFieldTake: 2 },
  'Del Mar at Low Tide': { audioFieldTake: 2 },
  'Moonlight Beach Break': { audioFieldTake: 2 },
  'La Jolla Shores': { audioFieldTake: 2 },
  'Pinholes in the Cream': springLedge,
  'Pepper in the Pink': springLedge,
  // Older edits omitted the wider gaps between these streams.
  'The Sunken Forum': { fallGap: -26 },
  'Temple of Tides': { fallGap: 0 },
  Periapsis: { fallGap: -23 },
  'Bamboo Downpour': { fallGap: -17 },
  'October Narrows': { fallGap: -31 },
  'A Room for Noon': { fallGap: -24 },
  'Voices Under Deansgate': { fallGap: -16 },
  // Through 1.15, Sanctuary edits omitted the original crest, light and camera.
  // Pre-1.11 edits also omitted spray. Real falls values come from laterDefaults.
  'Hidden Sanctuary': {
    // Older edits omitted the steady Falls mix and its empty Matrix.
    audioResponse: 100, audioRoar: 78, audioSpray: 48, audioDrops: 19,
    routes: {}, routeAmounts: {}, chainLanes: {},
    // Earlier edits left the side streams at their full separation.
    fallGather: 0,
    spray: 129, jetBulk: 1.31, crestClarity: .89, jetRibs: .96, jetFold: .93, crestRoll: .86,
    fallGap: -35, fallPleat: .1, fallIrregularity: 0, fallNotch: 0, fallFray: 0, fallTrickle: 0,
    sun: 25, elevation: 31, shadowFloor: .12, penumbra: 1.22, skyPower: .5, shafts: 76,
    vibrance: 114, leafTransmission: 1.76, reflection: 116, zonePoolSaturation: 0,
    frameX: -.21, frameY: 2.05,
  },
  // Edits made before the gentler ring pulse used the falling saw on D.
  'The Low Ceiling of Morning': {
    rings: 0.85, ringShade: 0, shapeD: 'Saw', phaseD: 0,
    routeRanges: {
      audioSynthTone: { 1: { min: 1900, max: 4600, curve: 1, scale: 1 } },
      audioChoir: { 1: { min: 14, max: 34, curve: 1, scale: 1 } },
      rings: { 8: { min: 0.72, max: 1, curve: 2, scale: 1 } },
    },
  },
  // Before 1.11, edited links, A/B slots and tour stops omitted these values.
  'Bonus Lagoon': { sun: 8 },
  'Executive Aquarium': { impactMist: 22, fillY: 2 },
  // Until 1.6.1 it was seen from six metres.
  'Hemp Garden': {
    frameRadius: 6.1, frameYaw: 16.8, framePitch: 4, frameX: -4.05, frameY: 2.2,
    focus: 5.6, aperture: 20, ao: true, hempForm: 'Classic fans', hempFlower: 72,
  },
  // Before the Web3D archive editions and per-model surface choices.
  'Annex D': {
    vrStudyForm: 0, vrStudyFinish: 0, vrShapes: 1.02, vrShapesY: 1.25,
    vrMachYaw: -65, vrSpin: 0.01, vrMachHue: 178, vrMachLamp: 0.77,
    vrSkyHue: 205, sky: 'Sunlight', vrSky: 0.98, floorHue: 231,
  },
  'Temple of the Glowing Orb': {
    vrTempleForm: 0, vrTempleFinish: 0, vrMachGloss: 0.55,
  },
  'The Windmill Demo': {
    vrMillForm: 0, vrMillFinish: 0, vrInlay: 100, vrSailCloth: 69,
    vrMachHue: 35, vrMachLamp: 1.25, sky: 'Sunlight', vrSkyHue: 198,
    vrSky: 0.58, vrSailDye: 31, vrMachGloss: 0.55,
  },
  'Towers on 28.8': {
    vrTowerForm: 0, vrTowerFinish: 0, vrMachHue: 26, vrTowers: 4,
    vrRowZ: 3.75, vrRepeat: 2.7, vrFloors: 7, vrDeck: 1.12,
    vrMachLamp: 1.13, checkerFloor: 0.3, vrGrain: 1, vrTrim: 100, vrInlay: 100,
    frameX: -0.6, frameYaw: 2.3,
  },
  'Space Two': {
    vrShipForm: 0, vrShipFinish: 0, vrShips: 4, vrShipSize: 1.55,
    vrAltitude: 8.9, vrMachHue: 312, vrMachLamp: 1.07, vrMachGloss: 0.55,
    frameX: 0.16, frameYaw: 7.6, vrOrbit: 5.6, planet: 4.8, longitude: -33.6, latitude: 13.7,
  },
  'Low Battery, High Water': {
    vrMillForm: 0, vrMillFinish: 0, vrInlay: 100,
  },
  'Somebody Left the Lights On': {
    vrShipFinish: 0, vrMachGloss: 0.55,
  },
  // Edited links and tour stops omitted the original pavilion and camera settings.
  'Nine Hours per Frame': {
    vrTempleForm: 0, vrTempleFinish: 0,
    bankStart: 1.8, frameX: 0, frameRadius: 17, panArc: 9, tiltArc: 2.4,
    vrTemple: 1.2, vrShrineX: -4.6, vrShrineZ: 3, vrOrb: 0.43, vrOrbLight: 3, vrMachYaw: 0, vrMachGloss: 0.55,
  },
  // Saved edits omitted the original landing geometry.
  'Water Supply, Oxygen, One Gold Visor': { reach: 1, fallSpread: 0.12 },
  'Soft Landing': {
    frameY: 0.4, frameZ: -1.4, framePitch: 5, basin: 33, metalCords: 18, timeScale: 0.17,
    fov: 28, swell: 0.63, spray: 85, normal: 108, metalRough: 0.114,
    keyPower: 0, keyY: 6, keyColor: 0.34, keyRadius: 0.8, keyCone: 65,
    zoneSheetBrightness: 0, zoneSheetSaturation: 0, sheetLocal: 0, sheetBlur: .15, sheetLuster: 1,
    metalRise: .14, metalMouth: .92, foam: 85, aperture: 7, skySaturation: 1,
    tintWaterHue: 182, tintWaterSaturation: 78, tintWaterLightness: 46, tintWaterAmount: 0,
  },
  'First Snow': { reach: 1, fallSpread: 0.12 },
  'Where the Pennies Went': { reach: 1, fallFlare: 1 },
  // Preserve the original paths of the side streams in saved edits.
  'Radio at the Narrows': { sideJets: 0.12 },
  'Two Signals West': { sideJets: 0.12 },
  'Lunar Tide': { reach: 1, fallGather: 0 },
  'Event Horizon': { reach: 1 },
  'The Spores Have Clocks': { reach: 1, fallGather: 0 },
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
  // Porcelain Eddy changed in 1.11 and Ribbon Candy in 1.12. The eddy
  // controls (including dyeCrisp) already travel separately in laterDefaults.
  'Porcelain Eddy': { frameRadius: 3.08, focus: 3.08, timeScale: 1, foamDrift: 1.53, dyeLead: 7.2, dyeVeins: 92 },
  'Ribbon Candy, Still Warm': {
    lip: 0.62, fallSpread: 0.12, dyeStation: 26, dyeWidth: 1.45, dyeSplit: 92, dyeVeins: 40, dyeSweep: 22,
    routeAmounts: { dyeSweep: { 1: 0.5 }, audioSteelBloom: { 4: 0.7 } },
  },
  'Porcelain Thread': { laminar: 0, laminarReach: 76, ao: true },
  'Black Mass': { frameYaw: 7.4, framePitch: -5.2 },
  'Moth Light': { frameRadius: 7.3, frameYaw: 23, frameX: -1.87, skyContrast: 1, sunHalo: 1, skyPower: 0.49 },
  'Customs on Europa': {
    frameRadius: 15.5, frameX: -1.77, fov: 56, panArc: 3.2,
    longitude: 26, latitude: 19.1, planet: 9.7,
  },
  'Straight Down the Green Wall': {
    mossCover: 1.8, mossScale: 1, mossHue: 86, ambient: 0.9,
    toneMix: 0, toneGrey: 25, toneSlope: 23, toneToe: 2.64, toneFloor: 0.12,
  },
  'Havasu Falls': { zoneSheetSaturation: 0, efflorescence: 0.94, mineralHeight: 1.18, frameX: 0.61, frameYaw: -18 },
  'A School of Lanterns': {
    shelter: 'Landscape', bankStart: 1.8, reach: 1, fallFlare: 1.16,
    frameX: -0.72, frameYaw: -5, fov: 52,
  },
  // Until 1.11.0 these lighthouses stood in the cliff. Whoever moved one along a
  // single axis still finds it there.
  'Escape Key Observatory': { signalTower: 0.88, towerX: -5.21, towerZ: -4.33 },
  'The Last Ferryman': { signalTower: 0.78, towerX: -5.21, towerZ: -4.33 },
  'A Place for the Mist': { signalTower: 0.96, towerX: -5.21, towerZ: -4.33 },
  'Tide at Daybreak': { signalTower: 0.98, towerX: -5.21, towerZ: -4.33 },
  'The Pier Keeps Time': {
    frameX: -1.6, frameRadius: 16,
    signalTower: 1, towerX: -6.2, towerZ: -1,
    keyX: -6.2, keyY: 11.6, keyZ: -1, fillX: -6.2, fillY: 11.6, fillZ: -1,
  },
  'Niagara · Horseshoe Falls': { reach: 0.79, bankStart: 0.3 },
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
  'Victoria Falls': { reach: 1.01, fallSpread: 0.12, fallFlare: 0.93, fallWaist: 0.86 },
  'Gullfoss': { lip: 1.48, reach: 0.82, fallSpread: 0.12, fallWaist: 1 },
  'Shoshone Falls': { reach: 1, fallSpread: 0.12, fallFlare: 1.13, fallWaist: 0.86 },
  'Dettifoss': {
    frameRadius: 15.6, frameYaw: 29, framePitch: 14, frameX: -1.13, frameY: 3.52, frameZ: -1.23, focus: 15.6,
    bankStart: 0.2, rockHeight: 0.57, lip: 1.64, riverEnabled: false,
    riverWidth: 4.2, riverSpeed: 1, riverSilt: 0.14, rapids: 0.25,
    fallBands: 0, fallArch: 0, reach: 1.14, fallWaist: 1, fallSpread: 0.12,
    horizonHeight: 0.41, skyContrast: 0.8, ambient: 1.44, shadowFloor: 0.04, exposure: -0.55,
    tintWaterHue: 41, tintWaterSaturation: 18, tintWaterLightness: 58, tintWaterAmount: 64,
  },
  // Through 1.19, edited Multnomah scenes used the Cedar ravine defaults.
  'Multnomah Falls': {
    leafGold: 0.22, leafTransmission: 0.82, tintWaterAmount: 0, tintWaterLightness: 46,
    zonePlantsShift: 0, zonePoolSaturation: 0, zoneSheetBrightness: 0,
    mossCover: 1, mossScale: 1, mossHue: 90, mossPile: 0.65, textureScale: 1, wetness: 89, lichen: 0,
    realCoarsen: 0, realGaps: 0, realClumps: 0,
    tintStoneHue: 28, tintStoneSaturation: 35, tintStoneLightness: 54, tintStoneAmount: 0,
    zoneStoneSaturation: 0, zoneStoneBrightness: 0, zonePlantsSaturation: 0, zonePlantsBrightness: 0, zonePoolBrightness: 0,
    surfaceColor: 1, surfaceContrast: 1, surfaceFinish: 0, keyHue: 34, relief: 1, microDetail: 1,
    realPlume: 0, realVeil: 0, contrast: 1.03,
    impactMist: 32, mistRise: 0.85, mistLife: 1.8, frameRadius: 12.5, frameYaw: 6, framePitch: 1.8, frameX: -0.45, frameY: 2.94, frameZ: -1.48,
    horizonHeight: 1.62, crestClarity: 0.78, realLight: 0, realAir: 1, realHeight: 6.4, realPace: 0, waterfallShape: 'Multnomah', fallFlare: 1.23,
    fallWaist: 1.18, keyPower: 10, keyX: -1.8, keyY: 5.4, keyZ: 1.1, keyColor: 0.23, keyRadius: 2.4, keyAzimuth: 25, keyTilt: -48, ambient: 1.46,
    shadowFloor: 0.11, penumbra: 1.38, sunlight: 1, autumn: 22, turbulence: 0.92, skyRise: -0.05, skyPower: 0.63, rockHeight: 1.14, rockTilt: 0.1, rockWidth: 0.9, strata: 1.5, haze: 0.84,
    foreground: 0.26, basin: 30, opening: 1.55, bankStart: 2.5, shoreFoam: 0.38, clearWater: 1.35, swell: 0.42, panArc: 2.2, tiltArc: 0.8,
    region: 'Cedar ravine', lip: 0.43, reach: 1.27, breakup: 0.86, shrubs: 97, grass: 18, leafFall: 6, focus: 12.5, aperture: 8, flow: 8.8, ripple: 47,
    vibrance: 86, foam: 84, spray: 65, wind: -0.1, sun: -54, elevation: 39, mist: 27, exposure: -0.3, shafts: 25, reflection: 116, normal: 68, fov: 38,
  },
}
