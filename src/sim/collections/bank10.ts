import type { Settings } from '../settings'

export const bank10 = {
  // Committees of Manitoba. Keep the paired, drifting oscillators and the 75 BPM film clock.
  'Parhelion Survey, 1973': {
    frameRadius: 15.2, frameX: -0.62, frameY: 4.34, frameZ: -1.7, frameYaw: -7, framePitch: -5,
    focus: 15.2, elevation: 18, skyPower: 0.34, sunHalo: 0.42, sunRadius: 1.62, sun: 7,
    halo: 1.47, haloWidth: 1.4, dispersion: 1.26, sundogs: 2.95, parhelion: 2.3, flare: 0.09,
    rockWidth: 0.69, opening: 2.8, sideJets: 0, fallGather: 75, fallGap: -16, fallPleat: 0.09, fallFray: 21, wind: 0.1,
    audioPad: 49, audioBells: 37, audioBellWidth: 75, audioSpray: 8, audioSwell: 46,
    audioDetune: 14, audioDamping: 2910, audioBreakKick: 76, audioBreakDecay: 0.71,
  },
  // The ring modulator is two octaves above the drone. Its filter sweeps once a bar.
  'The All-Night Substation': {
    frameRadius: 14.7, frameY: 6.8, focus: 15.2, windowHaze: 0.32, windowSpill: 1.05,
    fallIrregularity: 22, fallGap: -31, fallPleat: 0.12, fallFray: 19, slant: -2.3, rain: 55,
    audioMetalRatio: 4, audioMetalRate: 0.31, audioMetalDepth: 683, audioMetalFocus: 3.6,
    audioBreakGhost: 27, audioBreakHats: 62, audioBreakRate: 0.89, audioRoar: 22,
    audioSpray: 14, audioSwell: 38, audioCycle: 3.2, audioMixMetalPan: -21, audioMixFallsPan: 9,
  },
  // Two turns of the thirteen-step bell clock per swell.
  'The Lake Keeps Minutes': {
    skyPower: 0.31, skyBlur: 3.5, stars: 0.32, iceVeins: 0.48, iceGlaze: 0.75,
    iceFissure: 1.1, icicles: 1.1, fallIrregularity: 34, fallWaist: 0.92, fallGap: 0,
    audioDetune: 10, audioDrift: 32, audioBells: 51, audioBellWidth: 41, audioEcho: 28,
    audioCycle: 5.2, audioSwell: 61, audioBreakHats: 47, audioBreakKick: 74, audioBreakDecay: 0.56,
  },
  'Warm Earth at Station Four': {
    frameRadius: 5.85, frameX: -0.39, frameY: 0.24, frameZ: 4.74, frameYaw: 8, framePitch: 17,
    focus: 5.9, panArc: 6, tiltArc: 2, bubble: 0.22, ventSpread: 0.83, vapor: 0.19, boilKick: 0.83,
    sun: -16, elevation: 16, tintWaterLightness: 55, ripple: 54, rippleDecay: 1.5, rippleGlint: 0.58, foamThickness: 1.36, rimPower: 16, rimHue: 34,
    audioDrops: 47, audioCutoff: 2450, audioRoar: 10, audioSwell: 34, audioMixFallsMidHz: 1290,
    audioMixFallsMid: 2.3, audioBreakDecay: 0.82, audioBreakHats: 41, audioBreakGhost: 54, audioEcho: 23,
  },
  'The Vacant Chair': {
    skyPower: 1.34, skySaturation: 0.73, stars: 0.34, ashSize: 11, ash: 261,
    rimPower: 23, rimColor: 0.94, shadowFloor: 0.06, fallFray: 17, reflection: 143,
    audioPad: 53, audioDetune: 23, audioRoar: 19, audioSpray: 3, audioMetalRatio: 3,
    audioMetalFocus: 4.1, audioMetalRate: 0.08, audioCycle: 12.8, audioSwell: 71, audioPredelay: 103,
  },
  'Seven Names Under Water': {
    frameYaw: -9, frameX: -0.32, framePitch: 37, frameY: 0.27, schoolSpread: 1.9,
    swimDepth: 0.74, animalSize: 1.24, seaGlow: 1.81, caustics: 0.78, swimSpeed: 0.52, ripple: 22, grain: 15,
    audioBellWidth: 82, audioBells: 54, audioPad: 45, audioEcho: 35, audioWidth: 113,
    audioBreakSnare: 49, audioBreakDecay: 1.36, audioSwell: 42, audioCycle: 5.2, audioDamping: 1730,
  },
  'A Vote by Firelight': {
    skyPower: 0.62, stars: 0.31, galaxyGain: 1.68, frameRadius: 17.8,
    frameY: 2.93, frameZ: -1.72, frameX: -0.62, framePitch: -1, focus: 17.8,
    ashSize: 15, ashLight: 0.93, emberSize: 11.5, emberTrail: 2.1, fogOpacity: 0.24,
    audioMixFirePan: -26, audioMixFallsPan: 17, audioEmbers: 61, audioFireWidth: 28,
    audioFireRate: 0.85, audioBreakGhost: 44, audioBreakDecay: 0.68, audioBells: 25, audioEcho: 23,
  },
  // Back to the survey pitch. Long reverse swells answer the opening glass notes.
  'The Field Without Us': {
    skyPower: 1.32, stars: 0.29, moon: 5.2, moonY: 20.5, moonX: 25, moonLight: 1.8,
    fogOpacity: 0.31, groundFog: 47, flyGlow: 1.65, flySpeed: 0.6, fallFray: 18, fallLace: 0.86,
    audioReverse: 87, audioGrainSize: 535, audioPitch: -12, audioDensity: 6, audioResonance: 72,
    audioGrainRise: 81, audioGrainQ: 29, audioSpread: 59, audioField: 14, audioDrift: 37,
    audioBells: 28, audioCycle: 12.8, audioSwell: 64,
  },

  // Minimalist. Let the pool, one moving line or a single instrument have the frame.
  'Single Thread': {
    frameX: 0.43, frameY: 3.11, rockHeight: 0.71, sideJets: 0, fallGather: 96,
    fallFray: 9, fallWaist: 0.53, fallFlare: 0.41, mist: 7, reflection: 129,
    audioPad: 44, audioDetune: 2, audioGrainSize: 364, audioGrainRise: 76,
    audioDensity: 5, audioResonance: 58, audioGrainQ: 27, audioRoar: 10, audioCycle: 15,
  },
  // One glass lane. Three evenly spaced strikes turn over in twelve sixteenths.
  'Three Measures of Chalk': {
    frameX: -0.35, skyPower: 0.73, wetness: 43, tintStoneLightness: 66,
    fallGather: 100, sideJets: 0, fallGap: 53, fallFlare: 0.79, mist: 8,
    audioRing1Steps: 12, audioRing1Level: 81, audioEuclid: 64, audioRhythmDecay: 1.25,
    audioPanMotion: 72, audioDrops: 32, audioSpray: 14, audioField: 18, audioEcho: 16,
    audioSwell: 39, audioCycle: 4.3, audioDamping: 5270,
  },
  'Red at a Distance': {
    moonX: 18.6, moonY: 20.8, moon: 3.8, sunHalo: 0.28, skyPower: 0.29,
    iceVeins: 0.46, iceGlaze: 0.82, iceRidge: 1.21, fallWaist: 0.83, lip: 0.47,
    audioChoir: 71, audioDetune: 3, audioVowel: 23, audioGrainRise: 86, audioDensity: 8,
    audioGrainQ: 32, audioBellWidth: 18, audioBells: 24, audioEcho: 16, audioPredelay: 186,
  },
  // A dry shaker takes the place of the low kick. Leave the bass to the short synth notes.
  'The Sand Clock': {
    frameX: 0.09, frameY: 2.8, skyPower: 0.64, sandGrain: 1.05, sandWet: 0.26, sandGlint: 0.8,
    tintStoneHue: 19, tintStoneLightness: 33, tintStoneSaturation: 48, tintStoneAmount: 45,
    audioRing1Voice: 5, audioRing1Level: 79, audioRing2Level: 56, audioRing3Level: 62,
    audioPulse: 19, audioGrainRise: 13, audioGrainRoll: 2, audioGrainBurst: 53, audioGrainFigure: 4,
    audioPitch: 12, audioResonance: 64, audioCutoff: 5190, audioField: 9,
  },
  'Nothing but Rings': {
    rain: 16, rippleGlint: 0.74, rippleBands: 1.6, ripple: 94, rippleSize: 1.16, rippleFoam: 0.07,
    keyPower: 8.3, fillPower: 7.2, normal: 5, clearWater: 2.15,
    audioGrains: 27, audioGrainRise: 21, audioDensity: 7, audioDrops: 24,
    audioRoar: 25, audioField: 30, audioEuclid: 51, audioRhythmDecay: 1.55,
    audioPanMotion: 81, audioEcho: 23, audioCycle: 6.7, audioSwell: 53,
  },
  'Unbroken Silver': {
    frameX: -0.42, frameRadius: 11.85, stars: 0.19, skyPower: 0.48, shadowFloor: 0.04,
    metalRough: 0.159, metalReflect: 1.31, metalWobble: 0.32, sheetBlur: 0.13,
    audioGrains: 29, audioGrainSize: 445, audioGrainQ: 42, audioGrainRise: 64, audioDensity: 8,
    audioChoir: 24, audioPulse: 16, audioBells: 17, audioOrbit: 57, audioEcho: 29,
  },
  'Blue by Degrees': {
    skyPower: 0.43, iceVeins: 0.51, iceGlaze: 0.72, iceGrain: 0.76, icicles: 2.15,
    fallIrregularity: 22, fallGap: 7, mistOpacity: 0.29, spray: 29, fillPower: 14.5,
    audioGrains: 53, audioGrainSize: 491, audioGrainRise: 84, audioSpread: 48,
    audioGrainQ: 34, audioReverse: 94, audioDamping: 5310, audioBellWidth: 53,
    audioCycle: 16, audioSwell: 76, audioPulse: 5,
  },
  'A Green Interval': {
    skyPower: 0.64, sun: -12, sunlight: 0.85, sunHalo: 0.46, shafts: 37, aperture: 7, focus: 12.4, mossHue: 101,
    leafTransmission: 0.84, vineDrop: 0.32, shrubs: 39, grass: 34, sideJets: 0,
    audioChant: 58, audioChantBreath: 54, audioChantHarmony: 39, audioNatureDistance: 24,
    audioBirdsong: 35, audioSongGap: 4.8, audioSongReply: 58, audioCrickets: 15,
    audioGrains: 19, audioCycle: 18.5,
  },

  // After Hours. Preserve the night stage and each desktop program.
  'Green Screen at the End of the World': {
    sunHalo: 0.09, stars: 0.06, codeTrail: 0.59, codeDensity: 0.71, codeGlow: 1.74,
    normal: 33, ripple: 69, rain: 35, waterfallShape: 'Curtain', fallBands: 6, fallGap: 12, fallGather: 97, fallPleat: 0.1, fallFray: 14,
    audioGrains: 41, audioDensity: 15, audioGrainBurst: 64, audioGrainFigure: 1,
    audioGrainStride: 1, audioGrainRise: 9, audioGrainRoll: 2, audioPitch: 0, audioGrainQ: 32,
    audioPad: 34, audioPulse: 52, audioBells: 16, audioDrops: 19, audioSwell: 54, audioCycle: 7.5, audioEcho: 26,
  },
  // Three sonar calls, one per shoal, across two bars.
  'Executive Aquarium': {
    frameYaw: 7.4, frameX: -0.88, frameY: 1.52, framePitch: 14.5, tankSize: 1.24,
    tankBubbles: 1.61, schoolSpread: 1.39, swimDepth: 0.54, seaGlow: 0.31, caustics: 1.03,
    normal: 9, ripple: 25, fallGather: 85, fallFlare: 0.84, impactMist: 22, skyPower: 0.94, sun: -57, sunHalo: 0.25,
    audioRoar: 31, audioField: 26, audioDrops: 57, audioDetune: 11, audioPad: 44, audioSwell: 23, audioCycle: 10,
    audioEuclid: 42, audioRing1Voice: 8, audioRing1Steps: 32, audioRing1Pulses: 3, audioRing1Pitch: 12,
    audioRing2Pulses: 0, audioRing3Pulses: 0, audioRhythmDecay: 1.15, audioPanMotion: 83,
    audioDamping: 1790, audioEarly: 22,
  },
  'Nothing on Channel Three': {
    sunHalo: 0.18, skyPower: 0.61, ribbonWidth: 0.76, ribbonSpread: 0.39, filterMix: 0.27,
    fallWaist: 0.71, fallFlare: 1.21, mist: 15, impactMist: 17, reflection: 148, ripple: 42,
    audioBeat: 39, audioNoise: 5, audioGrains: 20, audioField: 19, audioRoar: 17,
    audioMixDronePan: 4, audioMixMetalPan: -19, audioMixFieldPan: 19, audioBreakRate: 0.84,
    audioBreakDecay: 0.76, audioBreakGhost: 46, audioGrainSize: 104, audioReverse: 72, audioSpread: 68,
    audioMetalRate: 0.33, audioWidth: 89, audioCycle: 6.1,
  },
  // Three glass strokes over sixteen steps answer four hi-hat ticks over eleven.
  'The Diner at Light Speed': {
    sunHalo: 0.15, toastSpread: 0.8, toastHeat: 0.89, toastChrome: 0.79, saverStars: 0.37,
    fallGap: -32, fallIrregularity: 11, fallWaist: 0.92, mist: 19, normal: 41,
    audioRing3Pulses: 4, audioRing3Level: 72, audioRing1Voice: 7, audioRing1Pitch: 7,
    audioRing1Pulses: 3, audioRing1Level: 74, audioRhythmDecay: 0.8, audioGrains: 34,
    audioSynthKeys: 87, audioSynthTone: 2780, audioBreakHats: 63, audioBells: 17,
    audioRoar: 11, audioField: 6, audioCycle: 3.5,
  },
  'Escape Key Observatory': {
    sunHalo: 0.09, codeDensity: 0.69, codeTrail: 0.54, codeGlow: 1.83,
    signalHue: 42, signalPower: 1.89, sideJets: 0, fallGather: 58, fallWaist: 0.62, fallFray: 12, reflection: 149,
    audioSynth: 39, audioSynthWidth: 81, audioWidth: 122, audioOrbit: 46,
    audioGrainBurst: 67, audioGrainFigure: 5, audioGrainStride: 4, audioGrainRise: 74, audioPitch: 7,
    audioResonance: 84, audioGrainQ: 29, audioDensity: 8, audioEcho: 21, audioCycle: 11.8,
  },
  'Ninety-Nine Open Windows': {
    sunHalo: 0.11, skyPower: 0.54, codeTrail: 0.41, codeGlow: 2.12, codeDensity: 0.72,
    frameRadius: 17.8, toastSpread: 0.78, toastScale: 1.07, toastHeat: 0.79, tintStoneHue: 224, tintStoneAmount: 26,
    fallGather: 16, sideJets: 0.62, fallGap: -14, fallWaist: 0.86,
    audioBeat: 68, audioBreakGhost: 43, audioBreakSnare: 83, audioBreakKick: 94,
    audioGrains: 41, audioGrainRise: 15, audioGrainBurst: 49, audioGrainFigure: 2, audioGrainRoll: 2,
    audioBellWidth: 66, audioDrops: 28, audioEcho: 17, audioSwell: 46, audioCycle: 2.8,
  },
  'Last Screen before Sleep': {
    sunHalo: 0.12, stars: 0.05, saverDim: 0.22, saverRose: 1.16, ribbons: 0.38,
    saverSpan: 0.85, lattice: 0.41, fallGather: 89, fallGap: -24, fallWaist: 0.83, fallFlare: 1.24, fallLace: 0.94, normal: 32,
    audioGrains: 39, audioDensity: 7, audioGrainSize: 572, audioGrainRise: 78, audioReverse: 79,
    audioPad: 54, audioBells: 19, audioSpray: 6, audioSwell: 57, audioCycle: 13.8,
    audioCutoff: 3750, audioEcho: 29, audioPredelay: 102,
  },

  // Other Frequencies. Keep the ten original synth and chant sessions.
  // The pan uses only the root and second under the minor dub chords.
  'Under the Mango Trees': {
    palmFronds: 11, palmRibs: 25, palmSplits: 0.62, palmWidth: 0.91, palmLight: 0.76,
    palmTint: -9, leafTransmission: 0.78, spacing: 1.05, altitude: 4.6, birdGlow: 1.27,
    sunHalo: 0.45, fallFray: 17, fallIrregularity: 24, mist: 28, pollen: 284,
    audioSynth: 67, audioSynthKeys: 82, audioGrains: 21, audioRing1Level: 69, audioEcho: 52,
    audioMacawChance: 47, audioCalls: 26, audioCallGap: 9.7, audioMixBirdsPan: -26,
    audioSteel: 38, audioSteelHits: 2, audioSteelReach: 1, audioSteelRing: 1.02,
    audioSteelMallet: 31, audioSteelBloom: 37, audioMixSteelPan: 27, audioCycle: 6.5,
  },
  'Bees in the Amp': {
    frameY: 4.09, sun: -1, elevation: 15, sunHalo: 0.63, skyPower: 0.39, glitterSize: 13,
    tintWaterHue: 28, tintWaterAmount: 65, tintWaterSaturation: 92,
    glitterSpread: 0.26, glitterGain: 1.46, syrupLight: 1.39, syrupBubble: 6.2, syrupGloss: 1.14,
    audioSynth: 74, audioSynthKeys: 71, audioSynthPeak: 7.9, audioSynthGlide: 103,
    audioRing1Level: 62, audioRing3Level: 73, audioGrainRise: 18, audioGrainBurst: 61,
    audioGrainFigure: 3, audioGrainStride: 3, audioGrainQ: 30, audioSpread: 86, audioEcho: 33,
    audioMetalFocus: 4.3, audioMetalRatio: 6, audioMixMetalPan: 19,
  },
  'Through the Other Side': {
    keyPower: 18, fillPower: 15, lampMist: 0.24, skyPower: 0.66, mist: 25,
    fallGap: 16, fallWaist: 0.91, fallFray: 12, metalRough: 0.18, shadowFloor: 0.06,
    audioGrains: 35, audioGrainSize: 72, audioGrainBurst: 57, audioGrainFigure: 1,
    audioGrainRise: 69, audioDensity: 12, audioPitch: 7, audioPanMotion: 88, audioRing3Level: 71,
    audioMixGrainsPan: -17, audioMixSynthPan: 8, audioBreakSnare: 108, audioBreakDecay: 0.77,
    audioField: 7, audioCycle: 3.5, audioDamping: 6210,
  },
  // Let the 17, 13 and 7 step lanes keep rotating under a slower dotted grain figure.
  'The Spores Have Clocks': {
    frameRadius: 11.8, frameY: 2.06, frameZ: 0.72, focus: 10.8, focusPull: 2.1, skyPower: 0.62,
    stars: 0.21, shadowFloor: 0.08, capWidth: 0.94, capGlow: 1.87, spores: 62,
    glitter: 213, glitterSize: 15, fallFray: 22, fallIrregularity: 28,
    audioSynthPeak: 9.6, audioGrains: 37, audioDensity: 14, audioGrainRise: 71, audioGrainRoll: 2,
    audioGrainBurst: 66, audioGrainFigure: 4, audioGrainStride: 3, audioRing2Level: 86,
    audioRing3Level: 47, audioBreakGhost: 63, audioBreakDecay: 0.72, audioCycle: 6.8,
  },
  'Shallow End, 3:17 AM': {
    skyPower: 0.88, skySaturation: 1.14, stars: 0.32, sunHalo: 0.27, filterMix: 0.42,
    palmFronds: 11, palmRibs: 26, palmSplits: 0.65, palmLight: 0.85, palmTempo: 0.72,
    fillHue: 309, fillPower: 18, rimPower: 21, rimHue: 188, rimColor: 0.73,
    audioSynth: 51, audioSynthLength: 1.15, audioSynthWow: 19, audioGrainRise: 78, audioGrains: 20,
    audioReverse: 67, audioDrops: 17, audioField: 34, audioPad: 22, audioDetune: 9,
    audioSwell: 61, audioCycle: 16.6, audioTail: 4.8,
  },
  'Garden on the Switchboard': {
    frameRadius: 23.5, frameY: 7.33, frameX: 0.32, frameYaw: 10, skyPower: 0.36, sunHalo: 0.42,
    windowVariation: 0.77, windowKelvin: 2710, windowHaze: 0.23, vineGlow: 0.53,
    pollen: 535, pollenSize: 15, fallGather: 94, fallPleat: 0.13, fallFray: 14,
    audioSynth: 36, audioSynthLength: 0.95, audioSynthWidth: 79, audioWidth: 119,
    audioChant: 29, audioChantBreath: 36, audioMixChantPan: -16, audioMixSynthPan: 12,
    audioGrainRise: 79, audioDensity: 9, audioGrainSize: 415, audioPulse: 22, audioCycle: 14,
  },
  'Canticle for an Empty Roof': {
    frameY: 3.86, frameRadius: 18.1, skyPower: 0.68, sunHalo: 0.53, shafts: 62,
    leafFall: 19, leafSize: 1.18, sideJets: 0, fallGather: 94, wind: 0.3, mist: 29, impactMist: 34,
    audioChantPace: 0.9, audioChantBreath: 44, audioChantMotion: 69, audioChantTurn: 16,
    audioField: 23, audioDrops: 7, audioSwell: 42, audioCycle: 15.5, audioPredelay: 74, audioEarly: 24,
  },
  'The Choir below the Dam': {
    realHeight: 60, realPace: 1, realSurges: 1, surgeKind: 'Rolls', surgeSize: 1.2, surgeRate: 0.6,
    surgeBetween: 2,
    frameRadius: 19.35, stars: 0.26, sunHalo: 0.18, shadowFloor: 0.05,
    windowHaze: 0.48, windowSpill: 1.39, windowReflection: 1.29, gateLights: 0.98, fallPleat: 0.14, mist: 24,
    audioChant: 59, audioChantWidth: 37, audioChantHarmonics: 58, audioChantLegato: 92,
    audioPad: 21, audioRoar: 11, audioField: 7, audioCycle: 17.8, audioEarly: 26, audioWidth: 111,
  },
  'Lanterns after Rain': {
    frameRadius: 12.85, frameY: 2.56, skyPower: 0.47, keyPower: 13, fillPower: 11,
    glitter: 239, glitterSize: 20, glitterHeight: 4.2, glitterGain: 2.02, lampMist: 0.43,
    fallGap: 13, fallFray: 21, fallIrregularity: 28, mistOpacity: 0.32,
    audioPulse: 41, audioField: 26, audioBells: 19, audioGrains: 14, audioDensity: 7,
    audioChantWidth: 56, audioChantPace: 0.95, audioChantTurn: 72, audioDamping: 4330,
    audioMixDrumsPan: -13, audioMixBellsPan: 21, audioSwell: 55, audioCycle: 6.7,
  },
  'The Birds Answer First': {
    realHeight: 45, realPace: 1, realSurges: 1, surgeSize: 0.9,
    skyPower: 0.51, sunHalo: 0.38, shafts: 32, mist: 46, mistOpacity: 0.36, impactMist: 33,
    palmRibs: 26, palmSplits: 0.68, altitude: 4.9, spacing: 1.15, flight: 0.92, birdGlow: 1.23,
    fallLace: 0.93, fallIrregularity: 29, fallFray: 27,
    audioSongGap: 4.3, audioSongPan: -17, audioNatureDistance: 23, audioBirdsong: 39,
    audioMacawChance: 38, audioCrickets: 17, audioChant: 51, audioChantWidth: 33,
    audioSwell: 68, audioCycle: 17.1, audioField: 23, audioGrains: 19, audioDensity: 5,
  },

  // Divine Moment of Truth. Each carrier keeps its original pitch, glide, sweep and level.
  'Divine Moment of Truth': {
    stars: 0.37, skyPower: 0.86, glitter: 422, glitterSize: 14, detailLayers: 5,
    detailGain: 0.51, demoMix: 0.9, bloom: 36, fallWaist: 0.88,
    audioChant: 41, audioChantHarmonics: 81, audioChantBreath: 34, audioDetune: 8, audioGrains: 23,
    audioGrainSize: 574, audioGrainRise: 77, audioDensity: 6, audioGrainQ: 35, audioEcho: 19,
    audioCycle: 16, audioSwell: 61, audioWidth: 131,
  },
  'Prism Tide': {
    frameRadius: 9.25, framePitch: 61, frameZ: 2.12, fillPower: 29, rayFocus: 2.12,
    whirlDepth: 0.13, whirlX: -0.58, whirlZ: 2.44, whirlFoam: 1.69, whirlRadius: 1.59, whirlDraw: 1.25, mist: 21, bloom: 31,
    audioSynth: 33, audioSynthLength: 0.95, audioGrains: 32, audioGrainRise: 31,
    audioGrainBurst: 52, audioGrainFigure: 2, audioGrainStride: 4, audioGrainQ: 37,
    audioRing2Level: 74, audioRing3Level: 77, audioEuclid: 37, audioEcho: 25,
    audioDamping: 5780, audioCycle: 12.3,
  },
  'Folded Halo': {
    detailLayers: 5, detailGain: 0.55, demoScale: 1.95, codeGlow: 1.25, codeDensity: 0.55,
    metalRough: 0.169, sheetLuster: 1.14, trailMix: 0.63, bloom: 37,
    audioSynthPeak: 7.4, audioSynthLength: 0.8, audioPanMotion: 69, audioRing1Level: 73,
    audioRing3Level: 64, audioChoir: 30, audioGrainSize: 142, audioSpread: 91,
    audioGrainRise: 38, audioOrbit: 32, audioEcho: 33, audioCycle: 6.8,
  },
  'Clear Return': {
    frameRadius: 15.2, frameX: 0.15, frameY: 2.94, skyPower: 0.24, shafts: 32, sunHalo: 0.43,
    wetness: 59, reflection: 96, impactMist: 41, fallIrregularity: 24, fallFray: 18,
    spacing: 0.95, flockWidth: 0.79, altitude: 3.6, leafTransmission: 1.14, glitter: 86,
    audioField: 24, audioGrains: 17, audioDensity: 5, audioGrainRise: 72, audioDetune: 5,
    audioChantBreath: 38, audioChantVibrato: 11, audioCalls: 26, audioMacawChance: 39,
    audioMixBirdsPan: -15, audioWidth: 79, audioDamping: 3890,
  },

  // Into K-Space. Preserve every 16-bar cue, including the transitions.
  'Into K-Space': {
    frameRadius: 19.2, frameY: 6.12, stars: 0.17, sunHalo: 0.22, lampFlare: 0.37,
    lampMist: 0.73, windowVariation: 0.72, gateLights: 1.41, fallGap: 6, fallIrregularity: 12,
    // Keep the four kicks. Place tuned glass on the offbeats and soften the snare.
    audioRing1Level: 86, audioRing2Level: 48, audioRing2Pitch: -4, audioRing3Voice: 7,
    audioRing3Pitch: 12, audioRing3Level: 57, audioRhythmDecay: 0.85, audioAccent: 54,
    audioSynth: 58, audioSynthKeys: 82, audioSynthTone: 1430, audioSynthPeak: 5.2,
    audioSynthSweep: 57, audioSynthFM: 7, audioSynthLength: 1.15, audioPulse: 36, audioBells: 24,
    audioGrains: 0, audioNoise: 0, audioDrive: 7, audioField: 11, audioSpray: 1, audioCutoff: 3220,
    audioEcho: 37, audioSwell: 42, audioCycle: 7.5, audioOrbit: 31, audioDamping: 3650,
  },
  'Broken Orbit Club': {
    framePitch: 53, frameX: -0.51, frameZ: 2.16, skyPower: 0.37, wetness: 67,
    whirlX: -0.71, whirlZ: 3.14, whirlRadius: 1.69, whirlFoam: 1.57, reflection: 112, ripple: 32,
    tintWaterHue: 192, tintWaterAmount: 31, fallWaist: 1.13,
    // Leave the backbeat to the drummer. Interlock the frame drum, rim and shaker.
    audioRing2Voice: 3, audioRing2Pitch: -3, audioRing2Level: 67, audioRing3Voice: 5,
    audioRing3Level: 51, audioPanMotion: 72, audioRhythmDecay: 0.95, audioBreakRate: 0.91,
    audioBreakDecay: 0.86, audioBreakGhost: 29, audioBreakHats: 26, audioBreakSnare: 73, audioBreaks: 12,
    audioSynth: 61, audioSynthFM: 15, audioSynthTone: 1390, audioSynthPeak: 5.4, audioSynthSweep: 57,
    audioChoir: 23, audioBells: 26, audioEcho: 26, audioRing1Level: 68,
    audioGrains: 14, audioDensity: 5, audioGrainSize: 273, audioGrainRise: 66, audioPitch: -5,
    audioSpread: 85, audioNoise: 0, audioDrive: 9, audioOrbit: 24, audioField: 7, audioCutoff: 3480,
    audioCycle: 3.8, audioDamping: 3940,
  },
  'The Floor Drops Out': {
    demoScale: 1.49, demoMix: 0.93, detailGain: 0.52, codeDensity: 0.69,
    codeGlow: 1.82, codeTrail: 0.62, fallWaist: 0.43, tintWaterAmount: 81, shadowFloor: 0.06,
    // The 5, 8 and 32 step lanes stay out of phase. Answer the glass with a low frame drum.
    audioRing1Pitch: 2, audioRing1Level: 66, audioRing2Level: 54,
    audioRing3Voice: 1, audioRing3Pitch: -4, audioRing3Level: 49, audioRhythmDecay: 0.8,
    audioGrains: 0, audioDrops: 12, audioSpray: 1, audioDrive: 6, audioPulse: 37,
    audioSynth: 57, audioSynthKeys: 76, audioSynthSweep: 56, audioSynthTone: 1340,
    audioSynthPeak: 5.3, audioSynthFM: 17, audioSynthLength: 1.15, audioCutoff: 3390,
    audioOrbit: 34, audioCycle: 7.5, audioDamping: 3630, audioEcho: 37,
  },
  'Pale Blue Exit Sign': {
    frameRadius: 15.15, frameY: 2.51, skyPower: 0.91, palmFronds: 11, palmRibs: 25,
    palmSplits: 0.6, palmReach: 0.88, fillRadius: 1.45, fillPower: 19, lampMist: 0.31,
    fallGather: 43, sideJets: 0, fallPleat: 0.12, fallFray: 22, fallIrregularity: 36, normal: 37, skipBands: 1.6,
    audioRing1Level: 68, audioRing2Level: 57, audioRing3Level: 75, audioPad: 28, audioBells: 31,
    audioSynth: 39, audioSynthPeak: 4.2, audioSynthSweep: 49, audioSynthFM: 6, audioSynthTone: 980,
    audioDrive: 5, audioCutoff: 3110, audioEcho: 39, audioBellWidth: 68,
    audioRoar: 16, audioSpray: 2, audioField: 14, audioSwell: 48, audioCycle: 7.5, audioWidth: 83,
  },
} satisfies Record<string, Partial<Settings>>
