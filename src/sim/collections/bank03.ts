import type { Settings } from '../settings'

export const bank03 = {
  // Liquids
  // One bar at 88 BPM spans the 2.72 s fall. The figure advances once per beat.
  // The pearly skin barely ripples, so the pool mirrors the threads.
  'White Ribbon': {
    reflection: 140, ripple: 20, ior: 2.4,
    leafFall: 0, mist: 14, spray: 14, bloom: 18, fallBands: 4, fallGap: 24, fallIrregularity: 25,
    frameX: -0.62, framePitch: 8, frameYaw: -8, skyPower: 0.64, shafts: 14,
    audioTempo: 88, audioGrains: 44, audioGrainSize: 518, audioGrainRise: 63, audioGrainBurst: 69,
    audioGrainFigure: 2, audioGrainStride: 4, audioPitch: -12, audioResonance: 89, audioGrainQ: 24,
    audioDrops: 38, audioCycle: 8.2, audioTapeBLevel: -3.8, audioGrainHold: 22, audioRoar: 29, audioPad: 14,
    audioDetune: 3, audioDrift: 29,
  },
  // Two bars of steel pan cover the 8.40 s descent.
  'Amber Thread': {
    audioTempo: 57, audioSteel: 46, audioSteelMallet: 18, audioSteelRing: 2.19, audioSteelHits: 2,
    audioSteelReach: 4, audioSteelBloom: 62, audioGrains: 35, audioGrainRise: 31, audioCycle: 8.4,
    audioSwell: 37, audioTapeBLevel: -5.6, audioGrainSize: 371, audioDrops: 21, audioGrainHold: 12,
    audioOrbit: 15,
  },
  'Alien Spring': {
    leafFall: 0, glitterGain: 0.74, glitter: 118, slickBands: 0.4, longitude: -24, latitude: 16,
    slickEdge: 1.36, slickMirror: 0.63, glitterSize: 7, bloom: 19, stars: 0.31, lensMm: 21,
    audioGrains: 39, audioGrainSize: 181, audioReverse: 81, audioGrainRise: 78, audioGrainQ: 38,
    audioGrainBurst: 59, audioGrainFigure: 1, audioGrainStride: 3, audioResonance: 78, audioTempo: 95,
    audioPitch: 0, audioChoir: 24, audioOrbit: 53, audioSpread: 62, audioDrops: 16, audioTapeBLevel: -1.7,
    audioEcho: 13,
  },
  'Cherry Rush': {
    mist: 21, spray: 45, leafFall: 18, frameX: -0.99, frameYaw: -8.5, altitude: 4.1, bloom: 18,
    autumn: 49,
    audioTempo: 100, audioSteel: 62, audioSteelMallet: 56, audioSteelRing: 1.12, audioSteelReach: 9,
    audioSteelBloom: 79, audioRoar: 48, audioField: 25, audioMacawChance: 56, audioSwing: 17,
    audioSwell: 32, audioSpray: 23, audioTapeBLevel: -4.6,
  },
  'Mirror Test': {
    frameYaw: 14,
    framePitch: 7,
    frameRadius: 8.8,
    frameZ: 0.08,
    frameY: 2.56,
    frameX: -0.64,
    metalWobble: 0.34,
    metalWake: 1.26,
    metalNeck: 0.92,
    metalRise: 0.135,
    metalMouth: 0.7,
    exposure: -0.05,
    metalRough: 0.068,
    bloom: 24,
    focus: 8.65,
    metalSpread: 1.07,
    audioGrainRise: 74, audioGrainSize: 203, audioGrainQ: 27, audioResonance: 77, audioGrains: 31,
    audioSpread: 49, audioCycle: 9.6, audioDrift: 33, audioPlayhead: 62,
  },

  // Geothermal
  'Caldera': {
    spray: 13, ashSize: 15, ashLight: 0.55, skyPower: 0.46, crust: 0.98, bloom: 23, framePitch: 13,
    frameX: -0.76, mist: 39, magmaHeat: 0.72, magmaPlate: 75, moonLight: 1.2, wetness: 56, contrast: 1.08,
    audioTempo: 70, audioDidgeridoo: 32, audioDidgeridooBreath: 54, audioDidgeridooVowel: 19,
    audioDidgeridooLips: 27, audioDidgeridooVoice: 37, audioDidgeridooBore: 74,
    audioDidgeridooAccents: 12, audioDidgeridooPulses: 2, audioDidgeridooCircle: 95, audioCycle: 6.9,
    audioPad: 13, audioRoar: 39, audioGrains: 25, audioEmbers: 53, audioFlame: 48,
  },
  // Clock A spans one 3.83 s fall. Clock B strikes every nine sixteenths.
  'Obsidian Forge': {
    keyX: -2.5, keyY: 3.4, keyZ: 2.8, keyAzimuth: -3, keyTilt: 35, keyCone: 107, fillPower: 13, fillX: 3, fillAzimuth: 60, fillCone: 90, shadowFloor: 0.32,
    contrast: 0.93, keyPower: 33, moonLight: 2.2, ash: 72, ashSize: 11, ashLight: 0.59, exposure: -0.65,
    bloom: 19,
    audioTekher: 39, audioTekherA: 14, audioTekherB: 9, audioTekherShift: 4, audioTekherGate: 100,
    audioTekherRoll: 0, audioTekherFills: 0, audioTekherSnap: 49, audioTekherDecay: 570,
    audioTekherFM: 46, audioTekherBend: 46, audioTekherSeed: 548, audioTekherFeedback: 31,
    audioGrains: 28, audioRoar: 36, audioPulse: 19, audioCycle: 7.7, audioFlame: 43, audioEmbers: 41,
  },
  'Boiling Mud Flats': {
    bubble: 0.305,
    ventSpread: 0.91,
    ventCount: 33,
    boilRate: 0.85,
    boilKick: 0.76,
    foamCell: 34,
    foamThickness: 1.28,
    foamFilm: 0.53,
    mist: 12, vapor: 0.19, contrast: 1.16, exposure: -0.6, ripple: 27, skyPower: 0.74, ambient: 0.94,
    sun: -50, elevation: 21,
    audioRoot: 82, audioTempo: 75, audioEuclid: 48, audioRing1Voice: 6, audioRing1Pulses: 3,
    audioRing1Steps: 18, audioRing2Voice: 9, audioRing2Steps: 13, audioRing2Pitch: -6,
    audioRing2Level: 52, audioRing3Level: 0, audioHumanize: 71, audioSwing: 21, audioRhythmDecay: 1.1,
    audioGrains: 25, audioGrainSize: 211, audioGrainRise: 14, audioDensity: 9, audioDrops: 46,
    audioSwell: 36, audioRoar: 38, audioGrainQ: 19, audioResonance: 32,
  },
  'Hot Springs': {
    bubble: 0.135,
    ventCount: 32,
    ventSpread: 0.93,
    boilRate: 1.42,
    boilKick: 0.82,
    foamCell: 11,
    foamThickness: 0.77,
    foamFilm: 0.96,
    leafFall: 0, vapor: 0.49, skyPower: 0.42, bloom: 18, spray: 21, framePitch: 16, frameY: 2.01,
    tintWaterHue: 175, tintWaterAmount: 14,
    audioRainmaker: 61, audioRainmakerBeads: 73, audioRainmakerFlow: 62, audioRainmakerRock: 79,
    audioRainmakerRattle: 37, audioRainmakerBody: 66, audioRainmakerCycle: 11, audioRoar: 54,
    audioGrains: 23, audioGrainSize: 277, audioResonance: 33, audioGrainQ: 25, audioSwell: 33,
    audioCycle: 6.9, audioTapeBLevel: -3.4, audioField: 27, audioSpray: 27,
  },

  // Living water
  'The Manta Garden': {
    fish: 4, schoolSpread: 1.26, animalSize: 1.33, frameYaw: 24, frameY: 0.06, frameX: 0.31, seaHue: 204,
    seaGlow: 0.8, swimDepth: 0.5, framePitch: 35,
    audioTempo: 52, audioEuclid: 49, audioRing1Voice: 8, audioRing1Pulses: 2, audioRing1Steps: 19,
    audioRing1Rotation: 2, audioRing1Level: 81, audioRing2Level: 0, audioRing3Level: 0,
    audioRhythmDecay: 1.95, audioPanMotion: 76, audioGrains: 38, audioSpread: 52, audioGrainRise: 64,
    audioResonance: 18, audioCutoff: 1660, audioRing1Pitch: 5, audioDensity: 13, audioGrainSize: 473,
  },
  'A Choir of Bells': {
    audioGrains: 29, audioGrainSize: 480, audioGrainRise: 67, audioChoir: 31, audioBellWidth: 74,
    audioDetune: 5, audioDrift: 19, audioCutoff: 2580, audioReverse: 74,
  },
  'The Gilded Shoal': {
    animalSize: 1.44, schoolSpread: 1.26, normal: 36, framePitch: 28.3, frameY: 2.12, frameX: -0.91,
    frameZ: 2.9, seaGlow: 0.19, seaHue: 30,
    audioSteel: 55, audioSteelHits: 7, audioSteelReach: 9, audioSteelBloom: 65, audioSteelRing: 0.83,
    audioSteelMallet: 57, audioPulse: 19, audioDensity: 13, audioGrains: 32, audioGrainRise: 22,
    audioReverse: 41, audioCutoff: 2220, audioOrbit: 35, audioResonance: 38, audioGrainSize: 106,
    audioMixDronePan: -9, audioMixSteelPan: -19,
  },
  'Liberty After Rain': {
    fungusSize: 1.13, capWidth: 1.14, stemHeight: 1.12, focus: 7.1, frameX: -0.71, frameYaw: -9,
    frameY: 1.79, framePitch: 6, skyPower: 0.46, groundFog: 17,
    audioRainmaker: 62, audioRainmakerCycle: 13, audioRainmakerRock: 84, audioRainmakerBeads: 49,
    audioRainmakerRattle: 29, audioRainmakerWidth: 84, audioRainmakerBody: 69, audioRoar: 53,
    audioSongReply: 77, audioSongGap: 6.9, audioField: 27, audioGrains: 18, audioCycle: 9.1,
    audioRainmakerFlow: 64, audioSpray: 24, audioBirdsong: 39,
  },
  'Cubensis Cathedral': {
    audioDrift: 24, audioChoir: 36, audioDetune: 11, audioGrains: 22, audioGrainQ: 44, audioResonance: 59,
    audioGrainRise: 72, audioGrainSize: 338, audioCrickets: 39, audioTapeBLevel: 0.4, audioSongGap: 14,
    audioCricketPulses: 4, audioCricketHz: 3060, audioField: 29,
  },
  'Symbiotic Sea': {
    audioBells: 20, audioBellWidth: 65, audioTempo: 53, audioGrains: 23, audioGrainSize: 276,
    audioGrainRise: 63, audioCrickets: 24, audioSongReply: 36, audioCycle: 14.2, audioTapeBLevel: -3.0,
    audioSongGap: 11.3,
  },

  // Sugar House
  'First Draw': {
    ambient: 1.26, shadowFloor: 0.19, rimPower: 6.1, rimX: 1.8, rimZ: -2.9, rimY: 4.4, rimHue: 41,
    rimColor: 0.61, frameY: 2.78, frameYaw: -16, frameX: -0.69, syrupGloss: 1.2, syrupLight: 1.46,
    grass: 16,
    audioPad: 24, audioGrainRise: 49, audioGrainSize: 246, audioGrainQ: 29, audioResonance: 35,
    audioGrainBurst: 36, audioGrainStride: 3, audioPitch: -12, audioPlayhead: 39, audioCycle: 7.8,
    audioSwell: 48, audioCallGap: 10.6, audioSpread: 57, audioGrains: 32, audioChoir: 36,
  },
  'Maple After Rain': {
    audioGrainRise: 71, audioGrainHold: 21, audioResonance: 13, audioGrainQ: 21, audioGrainSize: 241,
    audioCycle: 6.8, audioOrbit: 14, audioDrops: 29, audioField: 16, audioGrains: 28,
  },
  // Three glass taps and a sonar reply per 4.86 s landing turn.
  'Heather Honey': {
    ambient: 1.24, shadowFloor: 0.16, syrupAir: 0.33, syrupBubble: 11.2, syrupLens: 1.53, frameX: -0.17,
    frameY: 0.84, framePitch: 12, frameYaw: 14,
    audioTempo: 74, audioRoot: 98, audioEuclid: 47, audioRing1Voice: 7, audioRing1Steps: 24,
    audioRing1Pulses: 3, audioRing1Pitch: -12, audioRing2Voice: 8, audioRing2Steps: 24,
    audioRing2Pulses: 1, audioRing2Pitch: -5, audioRing2Rotation: 6, audioRing3Level: 0,
    audioPanMotion: 56, audioRhythmDecay: 1.85, audioGrainSize: 337, audioGrainRise: 38, audioGrains: 27,
    audioCycle: 4.9, audioSwell: 36, audioTapeBLevel: -3.0, audioRoar: 24, audioDrops: 37,
  },
  // The 15 s swell follows the full fall. Leave the rhythm open.
  'Blackstrap Nocturne': {
    syrupGloss: 1.53, syrupLight: 1.07, rimPower: 5.2, rimX: 1.3, shadowFloor: 0.16, frameX: -0.67,
    skyPower: 0.44,
    audioDrift: 45, audioCycle: 15, audioGrainSize: 514, audioGrainRise: 73, audioDensity: 8,
    audioGrainHold: 15, audioDrops: 18, audioCutoff: 900, audioGrains: 21,
  },

  // Inside the Drop
  'One Step from the Edge': {
    realHeight: 30, realPace: 1, realSurges: 0.7, surgeKind: 'Tears', surgeRate: 0.8,
    frameY: 5.61, framePitch: 14, frameYaw: 47, frameX: -0.41, frameZ: -2.91,
    audioRoar: 63, audioGrains: 25, audioGrainSize: 218, audioResonance: 39, audioGrainRise: 62,
    audioField: 29, audioBirdsong: 24, audioSongGap: 7.5, audioCycle: 5.5, audioSwell: 26,
    audioGrainQ: 27, audioSpray: 27,
  },
  'Cold Flow': {
    frameX: 0.87, frameYaw: 8, frameY: 5.72, macroFocus: -88, macroStack: 125, dropMax: 33,
    dropBias: 1.25, spray: 155, frameZ: -1.95, dropMin: 7.5,
    audioTempo: 57, audioRoot: 165, audioPitch: -12, audioGrains: 38, audioGrainQ: 37, audioResonance: 64,
    audioGrainBurst: 51, audioGrainFigure: 4, audioGrainRise: 17, audioDrops: 39, audioOrbit: 16,
    audioCutoff: 6320, audioField: 28, audioCycle: 4.2, audioSpread: 25, audioSpray: 17,
  },
  'First Light in Amber': {
    audioPad: 22, audioChoir: 34, audioVowel: 67, audioGrainSize: 182, audioGrainRise: 28,
    audioGrainStride: 3, audioGrainBurst: 41, audioGrainRoll: 2, audioResonance: 49, audioGrainQ: 34,
    audioPitch: -5, audioEcho: 18, audioCycle: 4.9, audioField: 16, audioGrains: 31, audioSpread: 45,
    audioDrops: 45,
  },
  'A Pocket of Air': {
    frameX: -0.29,
    audioEuclid: 40, audioRing1Voice: 9, audioRing1Pulses: 2, audioRing1Steps: 11, audioRing1Pitch: -7,
    audioRing1Rotation: 1, audioRing2Voice: 7, audioRing2Pulses: 1, audioRing2Steps: 17,
    audioRing2Rotation: 7, audioRing2Pitch: 7, audioRing2Level: 43, audioRing3Level: 0, audioHumanize: 57,
    audioDrops: 52, audioDensity: 10, audioGrains: 23, audioGrainRise: 35, audioCycle: 5.6,
    audioGrainSize: 168, audioField: 16, audioRoar: 23,
  },
  // At 40% speed one landing turn lasts 12.15 s, close to two 24-step rings.
  'Heather Under Glass': {
    frameX: -0.34, frameY: 0.32, frameZ: -0.92, macroStack: 54, framePitch: 13, frameYaw: 12,
    syrupLight: 1.53, macroRatio: 0.075, macroFocus: 20, syrupGloss: 0.98, syrupCreep: 0.39,
    audioTempo: 59, audioRoot: 98, audioEuclid: 53, audioRing1Voice: 8, audioRing1Steps: 24,
    audioRing1Pulses: 1, audioRing1Rotation: 6, audioRing2Voice: 7, audioRing2Steps: 24,
    audioRing2Rotation: 2, audioRing2Pitch: -12, audioRing2Level: 52, audioRing3Level: 0,
    audioRhythmDecay: 2, audioPanMotion: 31, audioGrains: 29, audioGrainRise: 67, audioCycle: 12.2,
    audioSwell: 34, audioTapeBLevel: -1.4, audioGrainSize: 482, audioDrops: 38,
  },
  // The molasses takes 24.28 s to turn at 40% speed.
  'The Last Molasses': {
    frameX: -0.17, frameYaw: -26, macroFocus: 41, macroStack: 49, syrupGloss: 1.04, syrupAir: 0.25,
    skyPower: 0.39, ambient: 0.92, macroRatio: 0.065, syrupCreep: 0.15,
    audioGrainRise: 81, audioGrainHold: 18, audioGrainQ: 31, audioResonance: 29, audioDensity: 9,
    audioCycle: 24.3, audioCutoff: 1080, audioDrops: 21, audioDrift: 53, audioVowel: 24, audioChoir: 19,
  },
  'Liquid Negative': {
    frameX: -1.32, frameYaw: -24, frameY: 3.08, metalRough: 0.155, macroStack: 65, metalCords: 9,
    metalWobble: 0.53, framePitch: 9, frameZ: -1.92,
    audioTempo: 87, audioGrainBurst: 72, audioGrainFigure: 1, audioGrainRise: 82, audioGrainQ: 48,
    audioReverse: 89, audioGrainSize: 147, audioPitch: 0, audioSpread: 57, audioGrains: 41, audioNoise: 4,
    audioPlayhead: 62,
  },
  'The Sun at Your Back': {
    realHeight: 30, realPace: 1, realSurges: 0.8, surgeRate: 0.9,
    audioBells: 22, audioRoot: 147, audioTempo: 67, audioBellWidth: 68, audioGrainRise: 32,
    audioGrainSize: 132, audioSongReply: 72, audioField: 27, audioSpray: 28, audioCycle: 8.9,
    audioSongGap: 7.9,
  },
  'A Bow by Moonlight': {
    realHeight: 30, realPace: 1, realSurges: 0.7, surgeKind: 'Smoke', surgeRate: 0.7,
    surgeBetween: 1.5,
    bowGain: 1.53, bowWidth: 0.43, bowMoon: 5.3, bowSaturation: 0.86, moonY: 51, stars: 0.51,
    audioRoot: 73, audioTempo: 67, audioBells: 19, audioBellWidth: 41, audioTapeBLevel: -1.4, audioSpray: 22,
    audioField: 31, audioCrickets: 33, audioCricketWidth: 79, audioCycle: 13.4, audioSwell: 39,
    audioRoar: 51, audioCricketHz: 3240, audioPad: 14, audioDetune: 3, audioDrift: 34,
  },

  // After Rain
  // Keep the six bows on the same 64 BPM clock.
  'Double Rainbow All the Way': {
    realHeight: 50, realPace: 1, realSurges: 1, surgeSize: 1.3, surgeRate: 0.9,
    audioEuclid: 43, audioRing1Voice: 7, audioRing1Pulses: 1, audioRing1Rotation: 2, audioRing2Voice: 7,
    audioRing2Pulses: 1, audioRing2Rotation: 8, audioRing2Pitch: 7, audioRing2Level: 58,
    audioRing3Level: 0, audioRhythmDecay: 2, audioPanMotion: 76, audioSwell: 47, audioCallGap: 9.4,
    audioSpray: 22, audioGrains: 20,
  },
  'The Third Red Edge': {
    realHeight: 50, realPace: 1, realSurges: 0.9, surgeSize: 1.3, surgeRate: 0.8,
    audioGrainBurst: 51, audioGrainFigure: 2, audioGrainStride: 3, audioGrainRoll: 3, audioGrainRise: 18,
    audioGrainSize: 123, audioGrainQ: 51, audioPitch: 5, audioGrains: 55, audioSpread: 46,
    audioResonance: 83, audioPulse: 24, audioBellWidth: 59, audioSpray: 22, audioRoar: 34,
  },
  'Rain Returning to the Sea': {
    realHeight: 45, realPace: 1, realSurges: 1, surgeSize: 1.1,
    rain: 53, slant: 3.6, bowEcho: 0.54, bowGain: 1.91, bowChroma: 1.22, ambient: 1.39, shadowFloor: 0.23,
    framePitch: 11,
    audioRainmaker: 61, audioRainmakerCycle: 10, audioRainmakerRock: 91, audioRainmakerFlow: 74,
    audioRainmakerBeads: 103, audioRainmakerWidth: 92, audioRainmakerBody: 29, audioRainmakerRattle: 39,
    audioField: 21, audioSpray: 18, audioSwell: 49, audioCycle: 9.4, audioCallGap: 12,
  },
  'The White Bow': {
    framePitch: 13, frameY: 3.85, bowWidth: 0.71, bowGain: 1.27, ambient: 1.12, groundFog: 46,
    shadowFloor: 0.19, horizonHeight: 0.72, horizonRoughness: 0.49, skyPower: 0.51,
    audioGrainSize: 441, audioGrainRise: 64, audioGrainHold: 9, audioGrainQ: 35, audioSpray: 23,
    audioDetune: 8, audioCutoff: 5800, audioGrains: 24, audioResonance: 71, audioMixDronePan: 9,
  },
  // The 88-step pattern lasts 20.625 s, slightly longer than the 20 s filter cycle.
  'Prism Motor': {
    ambient: 1.06, shadowFloor: 0.19, contrast: 0.98,
    audioTekher: 33, audioTekherA: 8, audioTekherB: 11, audioTekherGate: 100, audioTekherFills: 11,
    audioTekherRoll: 13, audioTekherFM: 42, audioTekherSnap: 48, audioTekherDecay: 375,
    audioTekherFeedback: 36, audioTekherRoute: 3, audioTekherDepth: 50, audioTekherSeed: 372,
    audioPulse: 35, audioEcho: 27, audioGrains: 31, audioBells: 25, audioRoar: 30, audioSpray: 21,
  },
  'Moon Crossing the Spray': {
    realHeight: 40, realPace: 1, realSurges: 0.7, surgeKind: 'Smoke', surgeRate: 0.7,
    surgeBetween: 1.5,
    fillPower: 6, fillHue: 217, fillColor: 0.61, ambient: 1.17, shadowFloor: 0.17, stars: 0.57,
    bowEcho: 0.18, bowGain: 1.12, fillY: 3.9, bowSaturation: 0.77,
    audioGrains: 24, audioGrainRise: 68, audioReverse: 71, audioResonance: 48, audioCricketHz: 2720,
    audioCricketWidth: 78, audioSpray: 11, audioCutoff: 3010, audioSwell: 54, audioCycle: 14.8,
    audioDrift: 40, audioCrickets: 47, audioCricketSpan: 43, audioNatureDistance: 27, audioGrainSize: 543,
    audioChoir: 33,
  },
} satisfies Record<string, Partial<Settings>>
