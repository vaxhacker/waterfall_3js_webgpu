import type { Settings } from '../settings'

export const bank06 = {
  // Game worlds
  'Memory Card Sea': {
    longitude: -4.5, latitude: 33, planetPhase: -33,
    skyPower: 0.46, bloom: 15, framePitch: -12.7, fallTwist: 33,
    audioGrainFigure: 2, audioGrainStride: 4, audioGrainBurst: 57, audioGrainSize: 228, audioGrainRise: 72,
    audioGrains: 36, audioPitch: 0, audioGrainQ: 36, audioResonance: 79, audioSpread: 73,
    audioSynthLength: 1.2, audioMixSynthBass: -1.6, audioRoar: 23, audioOrbit: 38,
  },
  'The Drowned Arcade': {
    rain: 47, slant: -3.4, flakes: 1.25, firePower: 3.1, smoke: 18, mist: 38, skyPower: 0.45,
    audioPulse: 48, audioRoar: 66, audioField: 38, audioSpray: 27, audioEcho: 28, audioDrops: 31,
    audioRainmaker: 56, audioRainmakerBeads: 38, audioRainmakerFlow: 68, audioRainmakerCycle: 9,
    audioRainmakerRock: 84, audioRainmakerRattle: 58, audioRainmakerBody: 75, audioRainmakerWidth: 78,
    audioMixDrumsPan: 13, audioCycle: 10.1, audioGrainSize: 395, audioReverse: 64,
  },
  'Tithe of Gold': {
    skyPower: 0.22, shafts: 29, sun: -35, leafSize: 1.46, leafFall: 46, pollen: 92, leafSpeed: 0.53,
    mist: 34, groundFog: 27, bloom: 19, frameY: 4.12, frameX: -0.62, frameYaw: 18,
    audioRoar: 65, audioField: 25, audioBells: 51, audioBellWidth: 31, audioChoir: 37, audioDrift: 28,
    audioVowel: 55, audioPredelay: 62, audioSwell: 34, audioCycle: 13, audioDamping: 3570,
  },
  // Six notes for the six ribbons of metal, two bars to each flicker cycle.
  'The Mercurial Well': {
    fillPower: 5.2, fillRadius: 1.8, keyPower: 8.1, shadowFloor: 0.09, bloom: 26, mist: 26,
    metalReflect: 1.23, embers: 74, aperture: 22,
    // A higher lamp, a lower moon and no occlusion keep glare, a hard shadow edge and cracks off the silver pool.
    fillY: 3.4, elevation: 32, ao: false,
    audioSteel: 46, audioSteelHits: 6, audioSteelReach: 4, audioSteelBloom: 78, audioSteelMallet: 28,
    audioSteelRing: 1.93, audioMixSteelPan: 4, audioTempo: 77, audioSwing: 7, audioGrainSize: 139,
    audioGrainRise: 21, audioGrainQ: 43, audioGrains: 29, audioNoise: 5, audioPad: 24,
  },

  // The Bell of Briarfall
  'The Silent Bell': {
    fallBands: 2, fallGap: 35, fallFlare: 1.27, fallFray: 47, fallNotch: 78, fallTrickle: 22,
    fallIrregularity: 29, mist: 19, spray: 27, bloom: 14, skyPower: 0.41, sun: -42, guildMist: 0.3,
    audioPad: 61, audioGrainSize: 559, audioDensity: 12, audioGrainRise: 74, audioGrainHold: 16,
    audioResonance: 43, audioGrainQ: 22, audioGrainBurst: 33, audioGrainFigure: 3, audioGrainStride: 4,
    audioOrbit: 16, audioRoar: 26, audioSwell: 35, audioCycle: 8,
  },
  'Foxglove Reach': {
    mist: 26, spray: 69, sprayLight: 1.09, guildMist: 0.4, guildBands: 10, riverRiffles: 0.94,
    autumn: 18, grass: 82, skyPower: 0.78, frameY: 4.39,
    audioRoar: 71, audioSongGap: 4.2, audioSongReply: 72, audioBirdsong: 55, audioCrickets: 14,
    audioCycle: 5.2, audioSwell: 31, audioDrops: 31,
  },
  // 18 straight sixteenths at 90 BPM span one group. The taps trail the three throws.
  'The Ferryman’s Toll': {
    frameY: 2.25, framePitch: 0.8, frameX: -1.09, skipRadius: 0.15, skipGlow: 1.8,
    guildOre: 1.05, autumn: 76, leafFall: 28, normal: 56, spray: 59,
    audioRoar: 78, audioSpray: 27, audioField: 55, audioCycle: 6, audioSwell: 44,
    audioRing1Level: 96, audioRing2Voice: 9, audioRing2Steps: 18, audioRing2Rotation: 3,
    audioRing2Pulses: 1, audioRing2Pitch: 7, audioRing2Level: 84, audioRing3Voice: 9,
    audioRing3Steps: 18, audioRing3Rotation: 5, audioRing3Pulses: 1,
    audioRing3Level: 77, audioPanMotion: 63, audioMixRingsDry: 3.2, audioRhythmDecay: 1.65,
  },
  'Seven Bats at Dusk': {
    batSize: 2.18, batSpeed: 1.13, moonY: 20.2, moonX: 28, guildMist: 0.66, skyContrast: 1.21,
    bloom: 25, mist: 23,
    audioGrains: 24, audioGrainSize: 94, audioGrainBurst: 54, audioGrainFigure: 1,
    audioGrainRoll: 2, audioGrainRise: 19, audioResonance: 77, audioPitch: 7, audioOrbit: 39,
    audioRoar: 14, audioPad: 49, audioDetune: 18, audioEcho: 18, audioMixDronePan: -5,
  },
  'The Smith’s Hollow': {
    guildOre: 0.91, guildLight: 0.69, firePower: 2.5, flame: 1.75, rimPower: 27, fillPower: 9.3,
    lampMist: 0.29, batSize: 1.64, frameX: -1.86, frameY: 1.91,
    audioRoar: 63, audioTimber: 38, audioPulse: 32, audioSwell: 46, audioCycle: 6, audioDamping: 1790,
    audioCutoff: 2760, audioDetune: 10, audioEcho: 13, audioMixDrumsPan: -18,
  },
  'Mooncap Grotto': {
    fungusGlow: 1.17, flySize: 9, skyPower: 0.59, frameY: 2.53, mist: 24, bloom: 25,
    audioBellWidth: 54, audioMixBellsPan: -8, audioDrops: 76, audioDamping: 5380, audioSpray: 17,
    audioOrbit: 21, audioEcho: 35, audioCycle: 7.1, audioSwell: 44,
  },
  // The red seal beats every two seconds. Four grain steps span one pulse.
  'The Frost Seal': {
    horizonStyle: 'Glacier peaks', horizonHeight: 0.91, skyPower: 0.64, skyYaw: -28,
    frameY: 1.79, framePitch: 9.2, guildMist: 0.8,
    flakes: 0.8, rain: 34, frost: 78, mist: 24,
    audioTempo: 60, audioPad: 71, audioGrains: 48, audioGrainRise: 74, audioGrainSize: 481,
    audioGrainBurst: 47, audioGrainFigure: 2, audioGrainQ: 31, audioResonance: 58,
    audioOrbit: 26, audioTapeBLevel: 2.9, audioDamping: 3660, audioMixGrainsAir: -2.4, audioMixGrainsAirHz: 1820,
    audioMixDronePan: -5, audioBells: 16, audioRoar: 24, audioDrift: 46,
    audioEuclid: 46, audioRing1Voice: 8, audioRing1Steps: 8, audioRing1Pulses: 1, audioRing1Pitch: 12,
    audioRing2Pulses: 0, audioRing3Pulses: 0, audioRhythmDecay: 1.95, audioPanMotion: 27, audioHumanize: 0,
  },
  'The Bell Foundry': {
    fallDirection: 0.7,
    crust: 0.98, magmaHeat: 0.7, bloom: 23, exposure: -0.7, fallFlare: 1.42, ashSize: 8,
    audioBeat: 46, audioBreakHats: 37, audioEcho: 43, audioBells: 25, audioPad: 24, audioFlame: 23,
    audioTekher: 36, audioTekherA: 16, audioTekherB: 8, audioTekherShift: 4, audioTekherGate: 100,
    audioTekherFills: 0, audioTekherRoll: 0, audioTekherSnap: 41, audioTekherDecay: 587,
    audioTekherBend: 33, audioTekherFM: 63, audioTekherFeedback: 22,
    audioTekherRoute: 3, audioTekherDepth: 29,
  },
  'The Crimson Oath': {
    skyPower: 0.72, pulseSpread: 0.12, pulseAmount: 0.46, pulseLight: 0.2, keyPower: 38,
    rimPower: 45, groundFog: 25, ash: 53, batSize: 1.47, fallThickness: 0.136, lip: 1.19,
    audioTempo: 60, audioPad: 48, audioChoir: 24, audioDetune: 21, audioVowel: 26, audioRoar: 17,
    audioEuclid: 35, audioRing1Voice: 1, audioRing1Pulses: 2, audioRing1Pitch: -9,
    audioRing2Pulses: 0, audioRing3Pulses: 0, audioHumanize: 0, audioSwing: 0, audioRhythmDecay: 1.5,
  },
  'Storm at the Abbey': {
    boltX: 0.1, boltWidth: 0.81, boltSpread: 1.4, branches: 8, sheetGlow: 0.32, mist: 46,
    spray: 77, guildMist: 0.93, bloom: 18, flashDuration: 0.51,
    audioCutoff: 2190, audioDamping: 1720, audioGrainRise: 31, audioGrainSize: 336, audioSpray: 14,
    audioGrains: 28, audioReverse: 44, audioRoar: 56, audioSwell: 57, audioCycle: 4,
    audioRainmaker: 53, audioRainmakerCycle: 6, audioRainmakerRock: 90, audioRainmakerBeads: 101,
    audioRainmakerFlow: 78, audioRainmakerRattle: 31, audioRainmakerBody: 46,
  },
  'The First Peal': {
    frameY: 3.55, framePitch: -0.9, fallFlare: 1.13, guildOre: 1.46, skipRadius: 0.15,
    groundFog: 29, mist: 34, bloom: 21, leafFall: 28, skyPower: 0.42,
    audioDrops: 68, audioBells: 64, audioDamping: 6110, audioEcho: 38, audioBellWidth: 23,
    audioSwell: 46, audioCycle: 6, audioRoar: 27, audioOrbit: 13,
  },

  // Midnight desktop. The 89 BPM bookends flap once and twice per beat.
  'Breakfast at 3 AM': {
    toastSeed: 27, toastScale: 1.35, toastSpread: 0.68, toastOrbit: 0.91, toastHue: 184,
    toastSpeed: 0.81, toastFlap: 1.48, toastGlide: 0.74, frameY: 3.24, toastSlices: 5,
    audioBreakHats: 69, audioBreakGhost: 31, audioPulse: 23, audioSwing: 19, audioEcho: 39,
    audioBellWidth: 34, audioMixBellsPan: -9, audioDrift: 19, audioPad: 27, audioTapeBLevel: -2.3,
  },
  'Last Window Awake': {
    saverCity: 0.85, saverSpan: 0.89, saverRate: 0.37, skyPower: 0.52, frameY: 4.08,
    frameYaw: 12, rain: 19, mist: 12, sideJets: 0, waterfallShape: 'Veil', fallBands: 3,
    fallGap: -9, fallGather: 92, lip: 0.94, normal: 31,
    audioBells: 18, audioBellWidth: 27, audioPad: 46, audioOrbit: 23, audioGrains: 41,
    audioGrainSize: 306, audioDensity: 9, audioGrainRise: 71, audioReverse: 64, audioSpread: 77,
    audioTapeBLevel: 1.7, audioSpray: 16, audioRoar: 22, audioCycle: 7.5, audioSwell: 37,
  },
  'Rose Plotter': {
    saverSpan: 0.87, saverOrigin: -0.08, saverStars: 0.02, saverHue: 313, saverRate: 0.58,
    bloom: 28, reflection: 140, normal: 31, frameY: 3.91, fallBands: 5,
    audioGrainFigure: 1, audioGrainStride: 1, audioGrainBurst: 63, audioGrainSize: 95, audioPitch: 0,
    audioGrainRise: 14, audioResonance: 77, audioGrainQ: 47, audioGrains: 43, audioOrbit: 56,
    audioBreakDecay: 0.81, audioBells: 39, audioEcho: 33, audioMixBellsPan: -7,
  },
  // Two 13-step bell intervals take 6.5 seconds. The horizontal sweep takes 6.46.
  'The Night Watchman': {
    saverSpot: 0.95, saverRate: 0.71, windowCoverage: 51, windowSpill: 1.48, stackBeacons: 0.89,
    fogHeight: 0.85, mist: 25, groundFog: 35, bloom: 24, frameX: -0.82, framePitch: 20.7,
    audioBellWidth: 58, audioMixBellsPan: -6, audioDamping: 4850, audioCutoff: 6750, audioDrops: 51,
    audioRoar: 28, audioCycle: 6.5, audioSwell: 43, audioEcho: 38, audioOrbit: 24,
    audioSpirit: 27, audioSpiritTune: 5910, audioSpiritWidth: 51, audioSpiritDrift: 96,
    audioSpiritCycle: 13, audioSpiritStatic: 9, audioSpiritInterference: 16, audioSpiritWhistle: 17,
    audioSpiritWash: 78, audioSpiritShape: 63,
  },
  'Butter Beyond Orion': {
    toastSeed: 26, toastSlices: 4, toastSpread: 0.88, toastFlap: 2.97, toastScale: 1.2,
    saverStars: 0.62, skyPower: 0.81, longitude: 8, latitude: 18, planet: 5.4, toasters: 6,
    audioGrainSize: 261, audioReverse: 82, audioGrainRise: 74, audioGrainBurst: 51,
    audioGrainFigure: 2, audioGrainStride: 3, audioGrains: 33, audioResonance: 81, audioGrainQ: 38,
    audioRoot: 98, audioPad: 43, audioPulse: 26, audioEcho: 27, audioRoar: 16,
    audioDetune: 13, audioOrbit: 62,
  },

  // Disk Two
  // A wheel with 24 paddles at 2.6 rpm passes 62.4 paddles per minute.
  'The Mill Without a Key': {
    tideDrive: 2.6, egaDither: 0.32, egaEdges: 0.38, egaPunch: 1.27,
    skyPower: 0.79, signalPower: 1.95, keyPower: 25, spray: 23, fallBands: 3, fallGap: -10, fallGather: 95,
    audioEuclid: 54, audioRing1Voice: 3, audioRing1Pitch: -13, audioRing1Level: 74,
    audioRing2Pulses: 0, audioRing3Pulses: 0, audioPanMotion: 17, audioMixRingsPan: 28,
    audioHumanize: 0, audioRhythmDecay: 1.5, audioChantWidth: 16, audioMixChantPan: 8,
    audioPulse: 32, audioRoar: 14, audioField: 21, audioSpray: 7, audioGrainSize: 174,
  },
  'Customs on Europa': {
    egaDither: 0.45, egaEdges: 0.36, stars: 0.93,
    frameRadius: 19, frameX: -4.1, fov: 61, panArc: 1.5,
    longitude: 5.8, latitude: 28.3, planet: 7.8,
    machineGlow: 2.24, machineLift: 4.82, planetPhase: -57, tintWaterAmount: 39,
    audioEuclid: 43, audioRing1Rotation: 2, audioRing1Pitch: 5, audioRing2Steps: 14,
    audioRing2Pulses: 1, audioRing2Pitch: -7, audioRing2Level: 53,
    audioRing2Rotation: 0, audioPulse: 44, audioGrainBurst: 37, audioPad: 32,
    audioGrains: 41, audioDrift: 30, audioGrainFigure: 5,
    audioGrainSize: 183, audioGrainRise: 21, audioOrbit: 41, audioEcho: 34, audioField: 15, audioRoar: 13,
  },
  'First World.wrl': {
    vrSkyBands: 13, vrSkyHue: 269, vrHead: 1.24, vrGloss: 0.87, vrFacet: 1,
    frameYaw: 25.8, frameX: 0.74, frameY: 3.29, lip: 0.74, mist: 12,
    audioMixChantPan: 9, audioSynthWidth: 78, audioMixSynthPan: 6, audioField: 27,
    audioRoar: 14, audioTapeBLevel: 2.9, audioSynth: 40,
    audioOrbit: 32, audioChantReply: 73,
  },
  'Wireframe Island': {
    vrWireWidth: 0.49, vrWire: 0.33, vrWireHue: 303, vrSkyBands: 20, vrSkyHue: 231, vrHead: 0.41,
    mist: 15, spray: 29, fillColor: 0.57, framePitch: -6, frameYaw: 2.4,
    audioBreakPattern: 3, audioBreakHats: 49, audioBreakGhost: 31, audioBreakDecay: 0.62,
    audioBellWidth: 27, audioMixDronePan: -11, audioPad: 28, audioEcho: 44, audioSwing: 17,
    audioEuclid: 35, audioRing1Voice: 7, audioRing1Steps: 8, audioRing1Pulses: 1, audioRing1Pitch: 7,
    audioRing2Pulses: 0, audioRing3Pulses: 0, audioRhythmDecay: 0.65, audioPanMotion: 91,
  },
  'After the Test Card': {
    checkerX: 1.35, checkerReach: 0.75, checkerRate: 0.04, checkerSpin: 0.07, checkerGloss: 0.76,
    // The shorter path and higher viewpoint keep the bounce in frame on a phone.
    checkerHeight: 1.4, gravity: 2.8,
    frameX: 1.35, frameY: 3.18, frameYaw: 0, framePitch: 21, frameRadius: 11.5,
    floorContrast: 0.87, skyPower: 0.86, vrSkyBands: 7,
    audioBeat: 61, audioGrains: 41, audioBells: 33, audioBreakRate: 1.21, audioBreakDecay: 0.67,
    audioGrainBurst: 46, audioGrainFigure: 4, audioGrainRoll: 2, audioGrainSize: 107,
    audioGrainRise: 16, audioResonance: 73, audioSwing: 15, audioOrbit: 31,
  },

  // Idle Time. A clear pool in both daylight scenes keeps the creatures and
  // lenses readable without a second landscape draw for a mirrored image.
  'Somebody Left the Lights On': {
    vrAltitude: 8.05, vrOrbit: 6.2, vrSpeed: 0.042, vrShipSize: 1.27, saverCity: 0.74,
    skyPower: 0.95, frameY: 3.96, framePitch: -4.1, waterfallShape: 'Horsetail', fallGather: 84,
    fallWaist: 0.84, lip: 1.12, mist: 12, normal: 32,
    audioRing1Pulses: 4, audioRing2Rotation: 3, audioRing3Level: 36, audioPanMotion: 84,
    audioMixSynthBass: -2.3, audioSynthGlide: 81, audioSynthLength: 0.75, audioSynthTone: 1820,
    audioField: 12, audioRoar: 15, audioDrops: 38, audioGrainSize: 119, audioOrbit: 31,
  },
  // The nonlinear digital bloom keeps the 60 Hz hum centered under the radio.
  'Three Windows Past Midnight': {
    crtPower: 1.23, crtWidth: 2.01, crtX: 3.5, crtStagger: 4.1, crtStand: 0.48, idleNib: 1.95,
    frameX: 1.07, framePitch: 2.6, frameY: 2.81, skyPower: 1.1, bloom: 23, normal: 24,
    audioSpirit: 35, audioSpiritTune: 6208, audioSpiritWidth: 34, audioSpiritDrift: 62,
    audioSpiritCycle: 18, audioSpiritWhistle: 42, audioSpiritInterference: 29, audioSpiritStatic: 12,
    audioSpiritWash: 46, audioSpiritSwell: 68, audioPad: 62, audioRoar: 16, audioDetune: 8, audioRoot: 60,
    audioOrbit: 36, audioCutoff: 3560, audioEcho: 23, audioMixDronePan: -11,
    audioRoom: 13, audioTapeBLevel: -0.9, audioDrift: 44,
  },
  'Rain on the Desktop': {
    tension: 39,
    sway: 0, shrubs: 8, grass: 15, reflection: 0, skyYaw: -41, rockHeight: 0.56, framePitch: 4.2,
    frameY: 2.71, caustics: 1.53, normal: 23, clearWater: 2.1, tintWaterHue: 196, tintWaterAmount: 11,
    soapSize: 0.14, soapSheen: 0.94, soapThickness: 0.57, soapWobble: 0.72, soapDrift: 0.066,
    sideJets: 0, fallBands: 4, fallGap: -12, fallGather: 97, waterfallShape: 'Curtain',
    fallFlare: 0.94, lip: 1.19, mist: 11, spray: 23,
    audioGrainSize: 128, audioGrainRise: 73, audioGrains: 29, audioDensity: 10, audioSynthWidth: 82,
    audioSynthFM: 19, audioMixSynthPan: -6, audioDrops: 58, audioRoar: 17, audioField: 26,
    audioOrbit: 24, audioTail: 2.4, audioWidth: 103, audioLowCut: 255, audioChoir: 0,
  },
  'Nobody at the Terminal': {
    soapWobble: 0.26,
    soapThickness: 0.43,
    soapSheen: 0.68,
    tension: 54,
    saverStars: 0.37, saverRate: 0.54, idleNib: 1.85, idleHalo: 0.9, hyperTilt: 37, hyperDepth: 4.16,
    soap: 0.35, soapSize: 0.1, skyPower: 0.97, bloom: 25, mist: 12, sideJets: 0,
    waterfallShape: 'Veil', fallBands: 4, fallGather: 87, fallGap: -14,
    audioGrainSize: 132, audioGrainRise: 78, audioGrainQ: 36, audioReverse: 79, audioSpread: 53,
    audioOrbit: 44, audioPulse: 22, audioNoise: 5, audioEcho: 41, audioRoar: 16,
    audioMixDronePan: -6, audioMixDrumsPan: 14, audioCycle: 15,
  },
} satisfies Record<string, Partial<Settings>>
