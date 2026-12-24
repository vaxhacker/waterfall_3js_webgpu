import type { ReelCue, ReelScene } from './reels'
import { dissolve, shoot } from './shoot'

// One storm in five movements. Every key is the dominant of the next one,
// so the harmony falls by fifths, E A D G C, while the pressure does.
// At 80 BPM a bar lasts three seconds. Storms, gusts, floods and bolts are
// set in whole seconds and stay on the bar line.
const front = shoot(
  {
    tempo: 80, audioTempo: 80, audioSwing: 0,
    drift: 0.1, push: 0.03, panArc: 2.4, tiltArc: 0.6,
    breeze: 1, pulse: 0, foliage: false, audioCutoff: 17000,
  },
  ['Opus 5.6', 'The Weather Takes a Bow', 'weather', 'storm'],
)

export const scenes: ReelScene[] = [
  front(
    'The Glass Is Falling',
    'Redwall canyon · Flash flood',
    'The storm is somewhere else. Its flood gets here first.',
    'Falls',
    {
      realHeight: 45, realPace: 1, realSurges: 1, surgeKind: 'Billows', surgeSize: 1.3,
      surgeRate: 0.6, surgeTail: 0.68,
      region: 'Redwall canyon', bed: 'Sandstone', backdrop: 'Sunset clouds', sky: 'Sunset',
      sun: 14, elevation: 10, sunRadius: 1.6, sunlight: 1.4, ambient: 0.8, shafts: 60, skyYaw: 90, skyPower: 0.28, skySaturation: 1.2,
      tintSkyHue: 16, tintSkySaturation: 80, tintSkyLightness: 46, tintSkyAmount: 40,
      haze: 0.5, aerialHaze: 0.2, hazeHue: 24, hazeAltitude: 24, shimmerAir: 1.6, wetness: 12, mist: 30,
      frameX: 0.4, frameY: 3.1, frameZ: -1.5, frameRadius: 12.5, frameYaw: -6, framePitch: -2, fov: 70,
      waterfallShape: 'Curtain', fallBands: 1, lip: 1.6, fallSmoothing: 0.4, clearWater: 0.25,
      tintWaterHue: 22, tintWaterSaturation: 62, tintWaterLightness: 34, tintWaterAmount: 84,
      tintShadowsHue: 282, tintShadowsSaturation: 46, tintShadowsLightness: 22, tintShadowsAmount: 30,
      floodEnabled: true, floodBase: 0, floodPulse: 80, floodPeriod: 24, floodHold: 20,
      floodSoak: 0.4, floodDry: 14, floodStain: 100, floodMoss: 0, floodPocket: 70,
      weather: 'Clear',
      // Eight bars from a thread to a torrent and back.
      shapeA: 'Triangle', syncA: true, divisionA: 32, phaseA: 52, depthA: 100,
      routes: { flow: 1, lip: 1, audioRoar: 1, audioSpray: 1, audioCrickets: 1 },
      routeRanges: {
        flow: { 1: { min: 1, max: 19, scale: 1, curve: 3 } },
        lip: { 1: { min: 0.4, max: 1.7, scale: 1, curve: 1.6 } },
        audioRoar: { 1: { min: 8, max: 82, scale: 1, curve: 2 } },
        audioSpray: { 1: { min: 3, max: 30, scale: 1, curve: 2.4 } },
        audioCrickets: { 1: { min: 0, max: 92, scale: 1, curve: 0.7 } },
      },
      routeAmounts: { audioCrickets: { 1: -1 } },
      audioRoot: 82, audioResponse: 40, audioRoar: 30, audioSpray: 10, audioField: 30, audioFieldTake: 2, audioDrops: 6, audioSwell: 10,
      audioChoir: 28, audioVowel: 9, audioDrift: 30,
      // The crickets stop as the water comes up.
      audioCrickets: 40, audioMixCricketsDry: 6,
      audioBrin: 74, audioBrinScale: 2, audioBrinSeed: 52, audioBrinBows: 42, audioBrinFelt: 84, audioBrinGlass: 76,
      audioBrinBowsCycle: 36, audioBrinFeltCycle: 42, audioBrinGlassCycle: 45, audioBrinTail: 26, audioBrinLight: 60, audioBrinWidth: 90,
      audioMixBrinDry: 4, audioMixBrinTapeA: -14, audioMixSynthTapeA: -16,
      audioSynth: 42, audioSynthPattern: 14, audioSynthTone: 980, audioSynthSweep: 30, audioSynthKeys: 96,
      audioSynthWidth: 85, audioSynthPeak: 2.2, audioSynthLength: 1.15, audioSynthWow: 12, audioSynthGlide: 186,
      audioRainmaker: 78, audioMixRainmakerDry: 4, audioRainmakerCycle: 16, audioRainmakerBeads: 44, audioRainmakerFlow: 34,
      audioRainmakerRattle: 38, audioRainmakerBody: 62, audioRainmakerWidth: 88,
      audioCricketHz: 3950, audioCricketCount: 9, audioCricketRate: 1.33, audioCricketPulses: 6,
      audioEuclid: 34, audioRhythmDecay: 2, audioHumanize: 6,
      audioRing1Voice: 1, audioRing1Steps: 16, audioRing1Pulses: 1, audioRing1Pitch: -7, audioRing1Level: 90,
      audioRing2Level: 0, audioRing3Level: 0,
      audioRoom: 6, audioTapeBLevel: -3.4, audioPredelay: 40, audioLowCut: 70, audioDamping: 3600,
    },
    dissolve(24),
    ['canyon', 'flash flood', 'heat', 'desert', 'golden hour'],
  ),
  front(
    'The Field Leans In',
    'Open highlands · Gust front',
    'The grass goes over first, then the waterfall.',
    'Falls',
    {
      // Storm light: the sun is still out behind the camera, and the front
      // has already covered the sky in front of it.
      realHeight: 30, realPace: 1, realSurges: 0.8, surgeKind: 'Smoke', surgeBetween: 1.5,
      surgeSway: 0.5,
      region: 'Open highlands', bed: 'Slate', backdrop: 'Sunset clouds', sky: 'Sunlight',
      skyYaw: 180, skyDrift: 0.5, skyPower: 0.17, skyContrast: 2, skySaturation: 0.5, sun: 150, elevation: 16, sunlight: 2.5, ambient: 0.5,
      haze: 0.5, aerialHaze: 0.8, hazeHue: 34, hazeAltitude: 9, hazeClouds: 1.7,
      frameX: -0.5, frameY: 3.3, frameZ: 0, frameRadius: 13, frameYaw: 30, framePitch: -8, fov: 62,
      opening: 2.4, rockHeight: 0.6, foliage: true, grass: 100, shrubs: 0, hemp: 0, grassFlex: 1.8, sway: 1.6, windScale: 9, bearing: 0,
      // Long slow waves through the grass, never a shiver.
      breeze: 0.5, flutter: 0,
      waterfallShape: 'Curtain', fallBands: 1, flow: 12, mist: 60,
      tintWaterHue: 214, tintWaterSaturation: 26, tintWaterLightness: 20, tintWaterAmount: 88, clearWater: 0.4, bowGain: 0,
      tintPlantsHue: 24, tintPlantsSaturation: 46, tintPlantsLightness: 54, tintPlantsAmount: 66, leafTransmission: 1.4, leafScatter: 0.7,
      tintStoneHue: 224, tintStoneSaturation: 20, tintStoneLightness: 18, tintStoneAmount: 84,
      weather: 'Sideways rain', rain: 70, slant: 5, wind: 4, gust: 0.8, gustPeriod: 12,
      weatherCycle: true, stormRise: 9, stormHold: 6, stormClear: 6, stormBreak: 3, stormPhase: 0,
      shapeA: 'Sine', syncA: true, divisionA: 16, phaseA: 0, depthA: 100,
      shapeB: 'Sine', syncB: true, divisionB: 32, phaseB: 270, depthB: 100,
      routes: { audioChoir: 1, audioVowel: 1, audioSpray: 1, audioSynthTone: 1, audioRing3Level: 2, audioRainmaker: 2, audioRoar: 2 },
      routeRanges: {
        audioChoir: { 1: { min: 12, max: 60, scale: 1, curve: 1.4 } },
        audioVowel: { 1: { min: 12, max: 62, scale: 1, curve: 1 } },
        audioSpray: { 1: { min: 10, max: 40, scale: 1, curve: 1.4 } },
        audioRing3Level: { 2: { min: 6, max: 88, scale: 1, curve: 1 } },
        audioRainmaker: { 2: { min: 6, max: 72, scale: 1, curve: 1 } },
        audioRoar: { 2: { min: 20, max: 48, scale: 1, curve: 1 } },
        audioSynthTone: { 1: { min: 860, max: 3600, scale: 1, curve: 1.2 } },
      },
      audioRoot: 110, audioResponse: 40, audioField: 18, audioFieldTake: 1, audioDrops: 8, audioSwell: 12,
      audioChoir: 36, audioVowel: 36, audioDrift: 18, audioSpray: 24, audioRoar: 34, audioRing3Level: 44, audioRainmaker: 25,
      audioSynth: 50, audioSynthPattern: 16, audioSynthTone: 1760, audioSynthSweep: 70, audioSynthKeys: 88,
      audioSynthWidth: 84, audioSynthPeak: 3.2, audioSynthLength: 1, audioSynthWow: 7, audioSynthGlide: 42, audioSynthFM: 16, audioMixSynthTapeA: -13,
      audioRainmakerCycle: 8, audioRainmakerBeads: 112, audioRainmakerFlow: 74, audioRainmakerRattle: 56, audioRainmakerBody: 24, audioRainmakerWidth: 90,
      audioEuclid: 68, audioHumanize: 22, audioPanMotion: 60, audioAccent: 58, audioMixRingsDry: 3, audioMixRingsTapeA: -20,
      audioRing1Voice: 1, audioRing1Steps: 16, audioRing1Pulses: 3, audioRing1Pitch: -2, audioRing1Level: 84,
      audioRing2Voice: 3, audioRing2Steps: 16, audioRing2Pulses: 2, audioRing2Rotation: 4, audioRing2Pitch: -3, audioRing2Level: 40,
      audioRing3Voice: 5, audioRing3Steps: 16, audioRing3Pulses: 11, audioRing3Rotation: 0, audioRing3Pitch: 2,
      audioRoom: 7, audioTapeBLevel: -4.6, audioPredelay: 24, audioLowCut: 120, audioDamping: 4600,
    },
    dissolve(24),
    ['wind', 'grass', 'sideways rain', 'highlands', 'storm light'],
  ),
  front(
    'Thunder on Three',
    'Basalt needles · Forked lightning',
    'The bolt lands on one. The thunder answers on three.',
    'Falls',
    {
      region: 'Basalt needles', bed: 'Mossy basalt', backdrop: 'Open fields', sky: 'Nebula',
      sun: 20, elevation: 18, sunlight: 0.2, ambient: 0.9, skyPower: 0.17, skySaturation: 0.5,
      aerialHaze: 1.6, hazeHue: 48, hazeAltitude: 10, hazeClouds: 1.2,
      frameX: 0, frameY: 6.6, frameZ: -2, frameRadius: 24, frameYaw: 0, framePitch: -9, fov: 62,
      waterfallShape: 'Victoria', flow: 20, wetness: 100, mist: 80,
      // Low fog over the pool holds the violet between bolts and lights up with each one.
      groundFog: 120, fogRadius: 12, fogZ: 5, fogHeight: 0.6, fogSize: 3.4, fogDepth: 1.2, fogSpeed: 0.6, fogOpacity: 0.5,
      reflection: 150, clearWater: 0.25, ripple: 60, normal: 60,
      tintWaterHue: 275, tintWaterSaturation: 30, tintWaterLightness: 18, tintWaterAmount: 90,
      tintShadowsHue: 282, tintShadowsSaturation: 60, tintShadowsLightness: 20, tintShadowsAmount: 45,
      weather: 'Rain', rain: 80, slant: 5, wind: 1.6, gust: 1, gustPeriod: 6,
      lightning: 100, boltType: 'Forked', boltRate: 6, boltColor: 0.05, branches: 9,
      // The falls roar twice as loud on beat three, then let the sound roll away.
      shapeA: 'Saw', syncA: true, divisionA: 8, phaseA: 270, depthA: 100,
      routes: { audioRoar: 1 },
      routeRanges: { audioRoar: { 1: { min: 16, max: 84, scale: 1, curve: 2.4 } } },
      routeAmounts: { audioRoar: { 1: -1 } },
      audioRoot: 73, audioResponse: 40, audioField: 14, audioFieldTake: 1, audioSpray: 20, audioDrops: 6, audioSwell: 0,
      audioChoir: 34, audioVowel: 8, audioDrift: 24, audioRoar: 48, audioMixFallsDry: -1.5,
      audioSynth: 54, audioSynthPattern: 20, audioSynthTone: 1190, audioSynthSweep: 69, audioSynthKeys: 74, audioSynthPeak: 3.6,
      audioSynthGlide: 65, audioSynthFM: 11, audioSynthWidth: 71, audioSynthWow: 9, audioMixSynthTapeA: -15,
      // The kick is tuned to D with the bass.
      audioBeat: 62, audioMixDrumsDry: 4, audioMixDrumsTapeA: -20, audioBreakPattern: 4, audioBreaks: 14, audioBreakRate: 0.58, audioBreakDecay: 1.9, audioBreakHats: 44, audioBreakGhost: 40,
      audioBreakSnare: 112, audioBreakVelocity2: 60, audioBreakVelocity3: 125, audioBreakVelocity4: 70, audioBreakVelocity6: 56, audioBreakVelocity7: 82, audioBreakVelocity8: 76,
      audioRainmaker: 50, audioRainmakerCycle: 8, audioRainmakerRock: 96, audioRainmakerBeads: 128, audioRainmakerFlow: 83, audioRainmakerRattle: 49, audioRainmakerBody: 36, audioRainmakerWidth: 90,
      // One low drum every second bar, on beat three. Its echoes roll.
      audioEuclid: 44, audioRhythmDecay: 2, audioHumanize: 10, audioMixRingsTapeA: -9,
      audioRing1Voice: 1, audioRing1Steps: 32, audioRing1Pulses: 1, audioRing1Rotation: 8, audioRing1Pitch: -9, audioRing1Level: 100,
      audioRing2Level: 0,
      audioRing3Voice: 4, audioRing3Steps: 16, audioRing3Pulses: 13, audioRing3Pitch: 7, audioRing3Level: 14,
      audioReturnEchoHighCut: 2600, audioReturnEchoFeedback: 52,
      audioRoom: 3, audioTapeBLevel: -3, audioLowCut: 60, audioDamping: 2600,
    },
    dissolve(24),
    ['lightning', 'night', 'thunder', 'dub', 'basalt'],
  ),
  front(
    'The Second Arch',
    'Sea arch · Double rainbow',
    'Stone, then light, then light again in reverse.',
    'Falls',
    {
      region: 'Sea arch', bed: 'Mossy basalt', backdrop: 'Sunset clouds', sky: 'Sunset',
      skyYaw: 180, skyPower: 0.17, skyContrast: 1.9, skySaturation: 0.5, sun: 178, elevation: 12, sunlight: 1.8, ambient: 0.5,
      haze: 0.5, aerialHaze: 0.6, hazeHue: 208, hazeAltitude: 12, hazeClouds: 1.6,
      frameX: 0, frameY: 5.6, frameZ: -2, frameRadius: 18, frameYaw: 2, framePitch: -6, fov: 70,
      flow: 10, weather: 'Rain', rain: 35, wind: 0.3, gust: 0.3,
      tintWaterHue: 212, tintWaterSaturation: 30, tintWaterLightness: 26, tintWaterAmount: 86, clearWater: 0.4,
      // The mist that carries the bow stands behind the arch, so the light
      // rises out of the stone. The outer bow is fainter and runs backwards.
      bowGain: 1.6, bowChroma: 1.6, bowWidth: 0.4, bowSaturation: 1.7, bowEcho: 0.28, bowEchoWidth: 1, bowDark: 0.9, bowRadius: 0.95,
      bowRain: 0, bowVeil: 2, bowZ: -14, bowDepth: 8, bowSpan: 60, bowHeight: 35, bowLift: 10, bowPatch: 0.05,
      // As the rain thins the sun comes through, and the choir opens with the bow.
      shapeA: 'Sine', syncA: true, divisionA: 32, phaseA: 300, depthA: 100,
      routes: { sunlight: 1, bowGain: 1, rain: 1, skyPower: 1, audioChoir: 1, audioVowel: 1, audioPad: 1, audioSynth: 1, audioSynthTone: 1, audioSpray: 1 },
      routeRanges: {
        sunlight: { 1: { min: 0.9, max: 2.5, scale: 1, curve: 1 } },
        bowGain: { 1: { min: 0.6, max: 2.2, scale: 1, curve: 1 } },
        rain: { 1: { min: 12, max: 62, scale: 1, curve: 1 } },
        skyPower: { 1: { min: 0.13, max: 0.22, scale: 1, curve: 1 } },
        audioChoir: { 1: { min: 20, max: 84, scale: 1, curve: 1 } },
        audioVowel: { 1: { min: 14, max: 88, scale: 1, curve: 1 } },
        audioPad: { 1: { min: 16, max: 56, scale: 1, curve: 1 } },
        audioSynth: { 1: { min: 26, max: 48, scale: 1, curve: 1 } },
        audioSynthTone: { 1: { min: 1200, max: 7200, scale: 1, curve: 1.6 } },
        audioSpray: { 1: { min: 10, max: 46, scale: 1, curve: 1.4 } },
      },
      routeAmounts: { rain: { 1: -1 } },
      audioRoot: 98, audioResponse: 40, audioField: 34, audioFieldTake: 4, audioRoar: 18, audioSpray: 24, audioDrops: 12, audioSwell: 30, audioCycle: 12,
      audioPad: 40, audioDrift: 24, audioDetune: 7,
      audioChoir: 40, audioVowel: 46,
      audioBells: 64, audioBellWidth: 80, audioMixBellsDry: 2, audioMixBellsTapeA: -13,
      audioSynth: 38, audioSynthPattern: 4, audioSynthTone: 1900, audioSynthSweep: 18, audioSynthKeys: 90, audioSynthLength: 1.15,
      audioSynthGlide: 130, audioSynthWidth: 88, audioSynthWow: 14, audioSynthFM: 3, audioSynthPeak: 1.7, audioMixSynthTapeA: -18,
      audioBeat: 62, audioMixDrumsDry: 4, audioBreakPattern: 8, audioBreakRate: 0.84, audioBreakHats: 74, audioBreakDecay: 1.3,
      audioEuclid: 66, audioHumanize: 18, audioPanMotion: 74, audioMixRingsDry: 4, audioMixRingsTapeA: -15,
      audioRing1Voice: 7, audioRing1Steps: 16, audioRing1Pulses: 5, audioRing1Level: 56,
      audioRing2Voice: 9, audioRing2Steps: 11, audioRing2Pulses: 3, audioRing2Level: 30,
      audioRing3Voice: 5, audioRing3Steps: 16, audioRing3Pulses: 8, audioRing3Level: 34,
      audioRoom: 19, audioTapeBLevel: -1.6, audioLowCut: 120, audioDamping: 10000,
    },
    dissolve(24),
    ['rainbow', 'double rainbow', 'sea arch', 'release', 'morning'],
  ),
  front(
    'Sky Left on the Floor',
    'Ancient ruins · Wet terrace',
    'The terrace starts dry. Watch the water bring the sky down.',
    'Falls',
    {
      region: 'Ancient ruins', bed: 'Formwork concrete', backdrop: 'Open fields', sky: 'Sunlight',
      hardFloor: true, floorDrain: 6, floorRelief: 20, flow: 9, opening: 3, basin: 60,
      skyYaw: -60, skyPower: 1, skySaturation: 1.4, skyContrast: 1.3, tintSkyHue: 212, tintSkySaturation: 80, tintSkyLightness: 52, tintSkyAmount: 30,
      sun: -120, elevation: 34, sunlight: 1.1, ambient: 0.9, haze: 0.4, exposure: -0.5,
      tintStoneHue: 36, tintStoneSaturation: 10, tintStoneLightness: 84, tintStoneAmount: 70,
      tintWaterHue: 208, tintWaterSaturation: 36, tintWaterLightness: 52, tintWaterAmount: 45, clearWater: 0.6,
      reflection: 150, ripple: 4, normal: 6, wetness: 60,
      // Low enough that the arch and its reflection close into a ring.
      frameX: 0.1, frameY: 0.9, frameZ: 2, frameRadius: 16, frameYaw: 0, framePitch: 2, fov: 58,
      // Birds hold the edges of the phrase, the chords fill the middle.
      shapeA: 'Sine', syncA: true, divisionA: 32, phaseA: 270, depthA: 100,
      routes: { audioPad: 1, audioSynth: 1, audioSynthTone: 1, audioBirdsong: 1 },
      routeRanges: {
        audioPad: { 1: { min: 8, max: 46, scale: 1, curve: 1 } },
        audioSynth: { 1: { min: 30, max: 54, scale: 1, curve: 1 } },
        audioSynthTone: { 1: { min: 1100, max: 3400, scale: 1, curve: 1.2 } },
        audioBirdsong: { 1: { min: 18, max: 66, scale: 1, curve: 1 } },
      },
      routeAmounts: { audioBirdsong: { 1: -1 } },
      audioRoot: 131, audioResponse: 40, audioField: 52, audioFieldTake: 4, audioRoar: 10, audioSpray: 6, audioDrops: 20, audioSwell: 0,
      audioPad: 16, audioDrift: 24, audioDetune: 5,
      audioBrin: 52, audioBrinScale: 1, audioBrinSeed: 31, audioBrinBows: 20, audioBrinFelt: 60, audioBrinGlass: 86,
      audioBrinBowsCycle: 36, audioBrinFeltCycle: 34, audioBrinGlassCycle: 27, audioBrinTail: 20, audioBrinLight: 70, audioBrinWidth: 92, audioMixBrinDry: 2,
      audioSynth: 44, audioSynthPattern: 13, audioSynthTone: 1840, audioSynthSweep: 53, audioSynthKeys: 95, audioSynthWidth: 72,
      audioSynthPeak: 3, audioSynthLength: 1.2, audioSynthWow: 16, audioSynthFM: 14, audioSynthGlide: 87, audioMixSynthTapeA: -16,
      audioEuclid: 76, audioHumanize: 36, audioPanMotion: 86, audioRhythmDecay: 1.4, audioMixRingsDry: 4, audioMixRingsTapeA: -10,
      audioRing1Voice: 9, audioRing1Steps: 16, audioRing1Pulses: 3, audioRing1Rotation: 2, audioRing1Level: 74,
      audioRing2Voice: 7, audioRing2Steps: 32, audioRing2Pulses: 3, audioRing2Rotation: 5, audioRing2Level: 44,
      audioRing3Voice: 9, audioRing3Steps: 11, audioRing3Pulses: 2, audioRing3Pitch: 7, audioRing3Level: 40,
      audioBirdsong: 54, audioMixBirdsDry: 4, audioSongType: 4, audioSongPitch: -3, audioSongGap: 9,
      audioRoom: 8, audioTapeBLevel: -1.4, audioLowCut: 140, audioDamping: 6800,
    },
    dissolve(24),
    ['aftermath', 'puddles', 'reflection', 'ruins', 'daylight'],
  ),
]

// Ten shots, 80 BPM. An incoming scene starts its own clock when a blend
// begins, on a cut, or at the swap of a fade. Every hold is measured from
// there, so each change falls on a bar line and both decks share a downbeat.
export const cues: ReelCue[] = [
  // Heat. One thread of water, and crickets.
  {
    scene: 'The Glass Is Falling', hold: 12, mode: 'Match', out: 1.5, in: 1.5,
    matchFrom: 0, matchTo: 0, matchY: 62, matchZoom: 40, matchBlend: 0,
    shot: { target: 'Veil', strength: 22, across: 0, push: 20, yaw: 5, tilt: 0, ease: 80, start: 0, finish: 100 },
    patch: { floodEnabled: false, syncA: false, rateA: 0.01, phaseA: 0, audioSynth: 40 },
  },
  // The surge, from the bank. The camera gives ground as the pool comes up.
  {
    scene: 'The Glass Is Falling', hold: 9, mode: 'Cascade morph', out: 1.5, in: 1.5,
    feather: 58, warp: 38, waterReveal: 88, edgeLight: 34, stagger: 44,
    shot: { target: 'View', strength: 0, across: 0, push: -16, yaw: -6, tilt: 0, ease: 60, start: 10, finish: 100 },
    patch: { phaseA: 25, audioMixFallsDry: -1.5, frameX: 0.2, frameY: 1.9, frameRadius: 8.5, frameYaw: 10, framePitch: -2, fov: 66 },
  },
  // The front arrives over the grass.
  {
    scene: 'The Field Leans In', hold: 15, mode: 'Cut', out: 1.5, in: 1.5, cutZoom: 18, cutFlash: 0, cutRelease: 1,
    shot: { target: 'View', strength: 0, across: 0, push: 3, yaw: 5, tilt: 1, ease: 80, start: 0, finish: 100 },
  },
  // Full gale: the fall itself blows sideways, and the drums come in under it.
  {
    scene: 'The Field Leans In', hold: 11, mode: 'Cut', out: 1.5, in: 1.5, cutZoom: 0, cutFlash: 68, cutRelease: 1,
    shot: { target: 'Impact', strength: 26, across: 0, push: 18, yaw: 8, tilt: 2, ease: 70, start: 0, finish: 100 },
    patch: {
      stormHold: 18, stormPhase: 25, rain: 100,
      syncA: false, rateA: 0.02, phaseA: 10, syncB: false, rateB: 0.02, phaseB: 10,
      frameX: 0, frameY: 3.4, frameZ: -1, frameRadius: 9, frameYaw: -24, framePitch: -10, fov: 64,
      audioBeat: 46, audioMixDrumsDry: 2, audioBreakPattern: 4, audioBreakRate: 0.65, audioBreakDecay: 1.7, audioBreaks: 12,
    },
  },
  // Cut on the first bolt. The next three land on every other bar.
  {
    scene: 'Thunder on Three', hold: 17, mode: 'Cut', out: 1.5, in: 1.5, cutZoom: 26, cutFlash: 34, cutRelease: 1,
    shot: { target: 'View', strength: 0, across: 0, push: 22, yaw: 0, tilt: 0, ease: 60, start: 0, finish: 100 },
  },
  // Under it now. A bolt every bar, and a reply on every three.
  {
    scene: 'Thunder on Three', hold: 11, mode: 'Fade', out: 3, in: 3,
    fadeLight: 97, fadeTint: 9, fadeHue: 201, fadeColor: 19, fadeBlur: 24, fadeInEase: 0.66, fadeOutEase: 0.82,
    shot: { target: 'View', strength: 0, across: 0, push: 10, yaw: 9, tilt: 3, ease: 70, start: 0, finish: 100 },
    patch: {
      boltType: 'Florida', boltRate: 3, boltSpread: 6, branches: 12, rain: 100,
      frameX: 1, frameY: 5, frameZ: -2, frameRadius: 11, frameYaw: -6, framePitch: -6, fov: 66,
      divisionA: 4, phaseA: 180, audioRing1Steps: 16, audioRing1Rotation: 8, audioRing3Level: 30, audioBeat: 70, audioChoir: 48,
    },
  },
  // Still raining. The sun finds a gap, and the bow is drawn with the choir.
  {
    scene: 'The Second Arch', hold: 12, mode: 'Match', out: 1.5, in: 1.5,
    matchFrom: 2, matchTo: 2, matchY: 50, matchZoom: 60, matchBlend: 45,
    shot: { target: 'View', strength: 0, across: 0, push: 10, yaw: -4, tilt: 0, ease: 80, start: 0, finish: 100 },
    patch: {
      phaseA: 270, audioBeat: 0, audioEuclid: 0,
      routeRanges: {
        sunlight: { 1: { min: 0.3, max: 2.5, scale: 1, curve: 1 } },
        bowGain: { 1: { min: 0, max: 2.4, scale: 1, curve: 1.2 } },
        rain: { 1: { min: 12, max: 90, scale: 1, curve: 1 } },
        skyPower: { 1: { min: 0.11, max: 0.22, scale: 1, curve: 1 } },
        audioChoir: { 1: { min: 14, max: 88, scale: 1, curve: 1 } },
        audioVowel: { 1: { min: 14, max: 88, scale: 1, curve: 1 } },
        audioPad: { 1: { min: 20, max: 62, scale: 1, curve: 1 } },
        audioSynth: { 1: { min: 22, max: 50, scale: 1, curve: 1 } },
        audioSynthTone: { 1: { min: 900, max: 7200, scale: 1, curve: 1.6 } },
        audioSpray: { 1: { min: 6, max: 48, scale: 1, curve: 1.4 } },
      },
    },
  },
  // Through the stone, where the bow falls into the water. The backbeat
  // returns on three, where the thunder was.
  {
    scene: 'The Second Arch', hold: 12, mode: 'Match', out: 1.5, in: 1.5,
    matchFrom: 1, matchTo: 1, matchY: 32, matchZoom: 80, matchBlend: 34,
    shot: { target: 'Veil', strength: 24, across: 0, push: 14, yaw: -8, tilt: 2, ease: 70, start: 0, finish: 100 },
    patch: { syncA: false, rateA: 0.02, phaseA: 40, frameX: -0.4, frameY: 4.2, frameZ: -3, frameRadius: 9.5, frameYaw: 20, framePitch: -8, fov: 66, audioRoar: 26, audioBells: 74, audioBeat: 72, audioMixDroneDry: -3 },
  },
  // Noon. The terrace starts dry and the sky spreads over it.
  {
    scene: 'Sky Left on the Floor', hold: 21, mode: 'Match', out: 1.5, in: 1.5,
    matchFrom: 2, matchTo: 2, matchY: 46, matchZoom: 100, matchBlend: 40,
    shot: { target: 'View', strength: 0, across: 0, push: 14, yaw: 0, tilt: 0, ease: 80, start: 0, finish: 100 },
  },
  // By evening it has dried. A thread of water and crickets, ready to go round.
  {
    scene: 'Sky Left on the Floor', hold: 12, mode: 'Match', out: 3, in: 3,
    matchFrom: 2, matchTo: 2, matchY: 48, matchZoom: 88, matchPause: 40, matchBlend: 52,
    shot: { target: 'Veil', strength: 18, across: 0, push: 16, yaw: 6, tilt: 0, ease: 80, start: 0, finish: 100 },
    patch: {
      flow: 1.4, lip: 0.4, floorDrain: 60,
      // The canyon's own sun, so the last thread of water can cut to the first.
      backdrop: 'Sunset clouds', sky: 'Sunset', skyYaw: 90, skyPower: 0.4, sun: 14, elevation: 10, sunRadius: 1.6, sunlight: 1.5, shafts: 60,
      haze: 0.6, aerialHaze: 0.2, hazeHue: 24, tintSkyAmount: 0, shimmerAir: 2,
      frameY: 2, frameRadius: 18, frameYaw: -10, framePitch: 4, fov: 52,
      routes: {}, audioSynth: 33, audioSynthTone: 1300, audioPad: 18, audioField: 30, audioBirdsong: 60, audioEuclid: 40,
      audioCrickets: 74, audioMixCricketsDry: 6, audioCricketHz: 3950, audioCricketCount: 9, audioCricketRate: 1.33, audioCricketPulses: 6,
    },
  },
]
