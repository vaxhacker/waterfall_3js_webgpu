import { once } from './once'
import type { Settings } from './settings'
import type { MacroLibrary } from './macro-library'

// Three gestures play Draw, Peak and Echo. Only their faders move, from
// the bank's own resting values. Music intensity has a different first dial.
type Gesture = [dial: number, travel: number, name: string]
function bank(size: number, lead: Gesture, answer: Gesture, echo: Gesture, first = 50): MacroLibrary {
  const resolve = once(() => {
    const home = Array<number>(size).fill(50)
    home[0] = first
    function at(name: string, a: number, b: number, c: number) {
      const positions = [...home]
      const put = ([dial, travel]: Gesture, fraction: number) => {
        positions[dial - 1] = Number((home[dial - 1]! + fraction * travel).toFixed(1))
      }
      put(lead, a)
      put(answer, b)
      put(echo, c)
      return { name, positions }
    }
    return [
      at(`Draw · ${answer[2]}`, 0.16, 1, 0),
      at(`Peak · ${lead[2]}`, 1, 0.2, 0.58),
      at(`Echo · ${echo[2]}`, 0.34, 0.57, 0.92),
      { name: 'Home · Original dials', positions: home },
    ]
  })
  return { get takes() { return resolve() } }
}

const smoothVeilStrongGustGlassLip = bank(12, [2, -32, 'Smooth veil'], [6, 29, 'Strong gust'], [3, 34, 'Glass lip'])
const shredDownStillPoolDownClearCrestDown = bank(12, [2, -31, 'Shred down'], [5, -31, 'Still pool down'], [3, -29, 'Clear crest down'], 78)
const shredUpCrosswindUpClearCrestDown = bank(12, [2, 31, 'Shred up'], [6, 29, 'Crosswind up'], [3, -29, 'Clear crest down'], 78)
const tornLaceSmoothReachSoftCrest = bank(12, [6, 31, 'Torn lace'], [2, -25, 'Smooth reach'], [4, -29, 'Soft crest'])
const tornLaceStrongGustGlassLip = bank(12, [2, 31, 'Torn lace'], [6, 29, 'Strong gust'], [3, 34, 'Glass lip'])
const tornLaceLongMirrorGlassLip = bank(12, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [3, 34, 'Glass lip'])
const smoothVeilStrongGustGlassLip12 = bank(12, [2, -31, 'Smooth veil'], [6, 29, 'Strong gust'], [3, 34, 'Glass lip'])
const tornLaceChoppyPoolGlassLip = bank(12, [2, 31, 'Torn lace'], [5, -36, 'Choppy pool'], [3, 34, 'Glass lip'])
const smoothVeilChoppyPoolGlassLip = bank(12, [2, -31, 'Smooth veil'], [5, -36, 'Choppy pool'], [3, 34, 'Glass lip'])
const tornLaceStrongGustSprayWall = bank(12, [2, 31, 'Torn lace'], [6, 29, 'Strong gust'], [4, 34, 'Spray wall'])
const tornLaceOpenShadowsGlassLip = bank(12, [2, 31, 'Torn lace'], [6, 34, 'Open shadows'], [3, 34, 'Glass lip'])
const smoothVeilOpenShadowsGlassLip = bank(12, [2, -31, 'Smooth veil'], [6, 34, 'Open shadows'], [3, 34, 'Glass lip'])
const tornLaceOpenShadowsHighWater = bank(12, [2, 31, 'Torn lace'], [6, 34, 'Open shadows'], [1, 37, 'High water'])
const smoothVeilChoppyPoolSprayWall = bank(12, [2, -31, 'Smooth veil'], [5, -36, 'Choppy pool'], [4, 34, 'Spray wall'])
const tornLaceFineSnowGlassIce = bank(12, [2, 31, 'Torn lace'], [6, -38, 'Fine snow'], [3, 30, 'Glass ice'])
const tornLaceOpenShadowsGlassLip10 = bank(10, [2, 31, 'Torn lace'], [6, 34, 'Open shadows'], [3, 34, 'Glass lip'])
const smoothVeilRoughWaterClearAir = bank(10, [2, -32, 'Smooth veil'], [6, 24, 'Rough water'], [4, -34, 'Clear air'])
const smoothVeilLongMirrorClearAir = bank(12, [2, -31, 'Smooth veil'], [5, 36, 'Long mirror'], [4, -34, 'Clear air'])
const tornLaceLongMirrorSprayWall = bank(12, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [4, 34, 'Spray wall'])
const tornLaceLongMirrorSprayWall11 = bank(11, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [4, 34, 'Spray wall'])
const tornLaceDrivingRainGlassLip = bank(12, [2, 31, 'Torn lace'], [6, 39, 'Driving rain'], [3, 34, 'Glass lip'])
const tornLaceChoppyPoolSoftCrest = bank(12, [2, 31, 'Torn lace'], [5, -36, 'Choppy pool'], [3, -31, 'Soft crest'])
const tornLaceLongMirrorGlassLip11 = bank(11, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [3, 34, 'Glass lip'])
const tornLaceStrongGustGlassLip11 = bank(11, [2, 31, 'Torn lace'], [6, 29, 'Strong gust'], [3, 34, 'Glass lip'])
const deepPulseCutCrystalStrongTint = bank(12, [7, 32, 'Deep pulse'], [4, 35, 'Cut crystal'], [5, 30, 'Strong tint'])
const tornLacePassingShowerGlassLip = bank(12, [2, 31, 'Torn lace'], [6, -36, 'Passing shower'], [3, 34, 'Glass lip'])
const tornLaceTightCoilGlassLip = bank(12, [2, 31, 'Torn lace'], [7, 39, 'Tight coil'], [3, 34, 'Glass lip'])
const tornLaceLongMirrorGlassLip10 = bank(10, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [3, 34, 'Glass lip'])
const soapColoursCloseOrbitDeepPulse = bank(12, [6, 29, 'Soap colours'], [2, 35, 'Close orbit'], [7, 32, 'Deep pulse'])
const tornLaceTightShoalSprayWall = bank(12, [2, 31, 'Torn lace'], [6, -38, 'Tight shoal'], [4, 34, 'Spray wall'])

const fallsAt2600 = { audioMixFallsMid: -1.35, audioMixFallsMidHz: 2600, audioMixFallsMidQ: 1.14 }
const pulse = { chainMemory: 2.2, chainWindow: 30, chainTransient: 56, chainAdsr: 6, chainAttack: 29, chainHold: 24 }
const fullPulse = {
  ...pulse, chainAdapt: 100, chainGain: 0, chainGate: -69, chainPeak: 8, chainThreshold: -4,
  chainDecay: 127, chainSustain: 36, chainLow: 24, chainHigh: 17000, chainCurve: 1.08,
}
const swells = { chainMemory: 3.6, chainWindow: 54, chainTransient: 21, chainAdsr: 0, chainAttack: 133, chainHold: 49 }
const fallsAt185 = { audioMixFallsMid: -1.4, audioMixFallsMidHz: 185, audioMixFallsMidQ: 0.86 }
const drums = { chainMemory: 1.4, chainWindow: 18, chainTransient: 83, chainAdsr: 12, chainAttack: 10, chainHold: 19 }
const fallsAt220 = { audioMixFallsMid: -1.35, audioMixFallsMidHz: 220, audioMixFallsMidQ: 1.12 }
const fallsAt1550 = { audioMixFallsMid: -1.6, audioMixFallsMidHz: 1550, audioMixFallsMidQ: 0.92 }
const fallsAt880 = { audioMixFallsMid: -1.55, audioMixFallsMidHz: 880, audioMixFallsMidQ: 1.08 }
const fallsAt1176 = { audioMixFallsMid: -1.55, audioMixFallsMidHz: 1176, audioMixFallsMidQ: 1.08 }

const noClocksDownstairs: Partial<Settings> = {
  macroLibrary: soapColoursCloseOrbitDeepPulse,
  routeAmounts: { audioCarrierHz: { 2: -1 }, audioMixCarrierDry: { 4: 1 }, audioMixSynthDry: { 4: 1 }, audioMixChoirDry: { 4: 1 }, rimPower: { 16: 1 }, sheetBeam: { 16: 1 }, orbLight: { 1: -1 }, spray: { 16: 0.19 }, tintWaterHue: { 16: -0.07 }, glitterGain: { 16: 0.14 }, crestGlint: { 16: 0.09 } },
  chainLanes: { rimPower: 31, sheetBeam: 31, spray: 1, tintWaterHue: 2, glitterGain: 3, crestGlint: 4 },
  routes: { audioCarrierHz: 2, audioMixCarrierDry: 4, audioMixSynthDry: 4, audioMixChoirDry: 4, rimPower: 16, sheetBeam: 16, orbLight: 1, spray: 16, tintWaterHue: 16, glitterGain: 16, crestGlint: 16 },
}
const theStoneSaysNo: Partial<Settings> = {
  macroLibrary: tornLaceLongMirrorGlassLip, ...drums, ...fallsAt185, chainDepth: 28, chainRelease: 290,
  routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.034 } },
  chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 },
  routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16 },
}

// Apply only to these performances. A repeated location can have a new
// score, detector timing or bank from one shot to the next.
export const tourArrangements: Record<string, Record<number, Partial<Settings>>> = {
  // The final blend borrows the outgoing sky. Its rack is the one for
  // the resulting shot, so a return also centers the last two music dials.
  'The Ferryman Borrows the Sun': {
    8: { macroLibrary: bank(12, [4, 26, 'White water'], [1, 18, 'Last spill'], [5, 24, 'Still pool']) },
  },
  'Opening night': {
    1: { macroLibrary: bank(12, [2, 35, 'Torn lace'], [6, 29, 'Strong gust'], [4, 34, 'Spray wall']) },
    3: { macroLibrary: bank(10, [2, 31, 'Torn lace'], [5, -36, 'Choppy pool'], [3, 34, 'Glass lip']) },
    5: { macroLibrary: smoothVeilStrongGustGlassLip },
  },
  'In One Breath': {
    5: { // Maple After Rain
      macroLibrary: bank(10, [1, -36, 'Broad syrup'], [4, 39, 'Air pearls'], [2, -31, 'Quick pour']),
      ...fullPulse, ...fallsAt2600, chainDepth: 54, chainRelease: 472,
      routeAmounts: { flow: { 16: 0.18 }, shafts: { 16: 0.07 }, crestGlint: { 16: 0.17 }, sprayLight: { 16: 0.09 } },
      chainLanes: { flow: 1, shafts: 2, crestGlint: 3, sprayLight: 4 }, bankLightmap: 14,
      routes: { flow: 16, shafts: 16, crestGlint: 16, sprayLight: 16 },
    },
  },
  // C and D play the two-fader duet. Keep the gallery's A/B and detector
  // routes, adding sensors only to the two scenes without them.
  'Macro Sessions': {
    1: { macroLibrary: bank(10, [5, 32, 'Clear depths'], [8, 35, 'Soft halo'], [4, 33, 'High splash']) },
    2: { macroLibrary: bank(10, [7, -39, 'Quiet skips'], [4, -36, 'Moss cover'], [5, -30, 'Summer green']) },
    3: { macroLibrary: bank(11, [2, 37, 'Oil rainbow'], [5, -35, 'Quiet channel'], [8, 36, 'Split tones']) },
    4: { macroLibrary: bank(9, [3, 35, 'Ash cloud'], [8, -36, 'Faint edge'], [5, 35, 'Pinched bell']) },
    5: { macroLibrary: bank(11, [1, -36, 'Broad syrup'], [7, -34, 'Short lights'], [8, 34, 'Open shadows']) },
    6: { // A Pocket of Air
      macroLibrary: bank(10, [5, -36, 'Broad syrup'], [8, 35, 'Strong key'], [6, -37, 'Quick pour']),
      ...fullPulse, ...fallsAt2600, chainDepth: 24, chainRelease: 472,
      routeAmounts: { flow: { 16: 0.18 }, shafts: { 16: 0.07 }, crestGlint: { 16: 0.17 }, sprayLight: { 16: 0.034 } },
      chainLanes: { flow: 1, shafts: 2, crestGlint: 3, sprayLight: 4 }, bankLightmap: 14,
      routes: { macro1: 4, macro4: 8, flow: 16, shafts: 16, crestGlint: 16, sprayLight: 16 },
    },
    7: { macroLibrary: bank(12, [5, -34, 'Faint tint'], [8, 33, 'Glass light'], [6, 29, 'Soap colours']) },
    8: { macroLibrary: bank(10, [7, -39, 'Steady sky'], [3, -36, 'Thin belts'], [6, 35, 'Strong pull']) },
    9: { macroLibrary: bank(12, [3, 34, 'Glass lip'], [6, 39, 'Driving rain'], [4, 34, 'Spray wall']) },
    10: { macroLibrary: bank(12, [2, 27, 'Aged bone'], [8, 36, 'Long mirror'], [5, -36, 'Fine pen']) },
    12: { // The Sun at Your Back
      macroLibrary: bank(12, [4, -31, 'Smooth veil'], [7, 29, 'Strong gust'], [6, -34, 'Short lights']),
      ...fullPulse, ...fallsAt2600, chainDepth: 24, chainRelease: 430,
      routeAmounts: { flow: { 16: 0.18 }, toeLift: { 16: 0.15 }, crestGlint: { 16: 0.17 }, sprayLight: { 16: 0.044 } },
      chainLanes: { flow: 1, toeLift: 2, crestGlint: 3, sprayLight: 6 }, chop: 1.08,
      routes: { macro1: 4, macro2: 8, flow: 16, toeLift: 16, crestGlint: 16, sprayLight: 16 },
    },
  },
  'Music in Three Colours': {
    1: { // 300% Electronica
      macroLibrary: bank(12, [2, 31, 'Neon pulse up'], [5, -31, 'Over the edge down'], [4, -31, 'Palm swing down'], 78),
      routeAmounts: { fallGap: { 1: 0.43 }, flow: { 16: 0.64 }, spray: { 16: 0.78 }, ripple: { 16: 0.48 }, foam: { 16: 0.42 }, crestGlint: { 16: 0.47 }, jetTail: { 16: 0.36 }, sprayLight: { 16: 0.09 } },
      chainLanes: { flow: 1, spray: 1, ripple: 2, foam: 2, crestGlint: 3, jetTail: 3, sprayLight: 4 },
      skyContrast: 1.06, relief: 1.08, penumbra: 1.12, chop: 1, foamLife: 1,
      routes: { fallGap: 1, waterfallFoam: 5, pulseWarp: 2, rimPower: 4, pulseHue: 8, audioSynthTone: 8, flow: 16, spray: 16, ripple: 16, foam: 16, crestGlint: 16, jetTail: 16, sprayLight: 16 },
    },
    2: { // The Dreaming Reef
      macroLibrary: shredDownStillPoolDownClearCrestDown,
      routeAmounts: { spray: { 16: 0.72 }, toeLift: { 16: 0.37 }, tintWaterHue: { 16: 0.43 }, mistTwist: { 16: 0.26 }, glitterGain: { 16: 0.38 }, rippleGlint: { 16: 0.28 }, foamGlint: { 16: 0.085 } },
      chainLanes: { spray: 1, toeLift: 1, tintWaterHue: 2, mistTwist: 2, glitterGain: 3, rippleGlint: 3, foamGlint: 5 },
      routes: { bioGlow: 1, wind: 2, spray: 16, toeLift: 16, tintWaterHue: 16, mistTwist: 16, glitterGain: 16, rippleGlint: 16, foamGlint: 16 },
    },
    3: { // A Vein of Glass
      macroLibrary: shredDownStillPoolDownClearCrestDown,
      routeAmounts: { julia: { 16: 0.51 }, juliaZoom: { 16: 0.16 }, spray: { 16: 0.55 }, orbitTurn: { 16: 0.16 }, orbitLens: { 16: 0.23 }, orbitHue: { 16: 0.36 }, orbitLight: { 16: 0.19 }, crestGlint: { 16: 0.09 }, sprayLight: { 1: 0.52 }, foamLife: { 2: 0.39 } },
      chainLanes: { julia: 1, juliaZoom: 1, spray: 1, orbitTurn: 2, orbitLens: 2, orbitHue: 3, orbitLight: 3, crestGlint: 4 },
      routes: { julia: 16, juliaZoom: 16, spray: 16, orbitTurn: 16, orbitLens: 16, orbitHue: 16, orbitLight: 16, crestGlint: 16, sprayLight: 1, foamLife: 2 },
    },
    4: { // Broken Orbit Club
      macroLibrary: bank(12, [2, 31, 'Shred up'], [6, 31, 'Open shade up'], [3, -29, 'Clear crest down'], 78),
      routeAmounts: { julia: { 16: 0.41 }, orbitLens: { 16: 0.43 }, spray: { 16: 0.66 }, orbitTurn: { 16: 0.24 }, trailTint: { 16: 0.45 }, trailGain: { 16: 0.18 }, glowInk: { 16: 0.27 }, glowInkHue: { 16: 0.49 }, jetTail: { 16: 0.4 }, crestGlint: { 16: 0.09 }, foamGlint: { 16: 0.028 } },
      chainLanes: { julia: 1, orbitLens: 1, spray: 1, orbitTurn: 2, trailTint: 2, trailGain: 2, glowInk: 3, glowInkHue: 3, jetTail: 3, crestGlint: 4, foamGlint: 32 },
      trailGain: 1.18, skyContrast: 1, relief: 1,
      routes: { frequency: 2, whirlSpeed: 1, detailGain: 8, audioSynthPeak: 4, julia: 16, orbitLens: 16, spray: 16, orbitTurn: 16, trailTint: 16, trailGain: 16, glowInk: 16, glowInkHue: 16, jetTail: 16, crestGlint: 16, foamGlint: 16 },
    },
    5: { // Peacock Boundary
      macroLibrary: bank(12, [2, 31, 'Shred up'], [5, -31, 'Still pool down'], [3, -29, 'Clear crest down'], 78),
      routeAmounts: { julia: { 16: 0.51 }, juliaZoom: { 16: 0.16 }, spray: { 16: 0.55 }, orbitTurn: { 16: 0.16 }, orbitLens: { 16: 0.23 }, orbitHue: { 16: 0.36 }, orbitLight: { 16: 0.19 }, crestGlint: { 16: 0.09 }, sprayLight: { 16: 0.063 } },
      chainLanes: { julia: 1, juliaZoom: 1, spray: 1, orbitTurn: 2, orbitLens: 2, orbitHue: 3, orbitLight: 3, crestGlint: 4, sprayLight: 30 },
      routes: { orbitHue: 17, julia: 16, juliaZoom: 16, spray: 16, orbitTurn: 16, orbitLens: 16, orbitLight: 16, crestGlint: 16, sprayLight: 16 },
    },
    6: { // Glass Harmonica
      macroLibrary: shredUpCrosswindUpClearCrestDown,
      routeAmounts: { julia: { 16: 0.41 }, orbitLens: { 16: 0.43 }, spray: { 16: 0.66 }, orbitTurn: { 16: 0.24 }, trailTint: { 16: 0.45 }, trailGain: { 16: 0.18 }, glowInk: { 16: 0.27 }, glowInkHue: { 16: 0.46 }, jetTail: { 16: 0.4 }, crestGlint: { 16: 0.09 } },
      chainLanes: { julia: 1, orbitLens: 1, spray: 1, orbitTurn: 2, trailTint: 2, trailGain: 2, glowInk: 3, glowInkHue: 3, jetTail: 3, crestGlint: 4 },
      routes: { demoScale: 1, julia: 16, orbitLens: 16, spray: 16, orbitTurn: 16, trailTint: 16, trailGain: 16, glowInk: 16, glowInkHue: 16, jetTail: 16, crestGlint: 16 },
    },
    7: { // Prism Tide
      macroLibrary: shredUpCrosswindUpClearCrestDown,
      routeAmounts: { spray: { 16: 0.72 }, toeLift: { 16: 0.37 }, tintWaterHue: { 16: 0.43 }, mistTwist: { 16: 0.26 }, glitterGain: { 16: 0.38 }, rippleGlint: { 16: 0.28 }, crestGlint: { 16: 0.09 } },
      chainLanes: { spray: 1, toeLift: 1, tintWaterHue: 2, mistTwist: 2, glitterGain: 3, rippleGlint: 3, crestGlint: 4 },
      routes: { raySpread: 1, rayPrism: 8, demoRate: 2, whirlDraw: 4, audioOrbit: 4, spray: 16, toeLift: 16, tintWaterHue: 16, mistTwist: 16, glitterGain: 16, rippleGlint: 16, crestGlint: 16 },
    },
  },
  'Signal orbit': {
    5: { // Gravity Rose
      macroLibrary: bank(12, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [3, -30, 'Soft plasma']),
      routeAmounts: { spray: { 16: 0.19 }, mist: { 16: 0.09 }, glitterGain: { 16: 0.14 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, relief: { 2: 0.39 } },
      routes: { spray: 16, mist: 16, glitterGain: 16, crestGlint: 16, vibrance: 1, relief: 2 },
    },
  },
  'Chasing daylight': {
    1: { macroLibrary: tornLaceSmoothReachSoftCrest },
    4: { macroLibrary: tornLaceStrongGustGlassLip },
    6: { macroLibrary: tornLaceLongMirrorGlassLip },
    9: { macroLibrary: smoothVeilStrongGustGlassLip12 },
  },
  '300% Electronica': {
    1: { macroLibrary: tornLaceChoppyPoolGlassLip, penumbra: 1 },
    7: { macroLibrary: bank(12, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [6, 34, 'Open shadows']) },
  },
  'The Bell of Briarfall': {
    10: { macroLibrary: smoothVeilChoppyPoolGlassLip },
  },
  'Fractal Fever': {
    1: { // Glass Harmonica
      macroLibrary: tornLaceStrongGustSprayWall, ...pulse, chainDepth: 54, chainRelease: 379,
      routeAmounts: { ripple: { 16: 0.19 }, tintWaterHue: { 16: 0.07 }, orbitLight: { 16: 0.13 }, crestGlint: { 16: 0.09 } },
      chainLanes: { ripple: 1, tintWaterHue: 2, orbitLight: 3, crestGlint: 4 },
      routes: { demoScale: 1, juliaZoom: 2, ripple: 16, tintWaterHue: 16, orbitLight: 16, crestGlint: 16 },
    },
    2: { // Mycelium Engine
      macroLibrary: tornLaceOpenShadowsGlassLip, ...pulse, chainDepth: 54, chainRelease: 356,
      routeAmounts: { ripple: { 16: 0.19 }, mist: { 16: 0.09 }, orbitLight: { 16: 0.13 }, contrast: { 16: -0.027 } },
      chainLanes: { ripple: 1, mist: 2, orbitLight: 3, contrast: 33 },
      routes: { alienHue: 1, juliaZoom: 2, ripple: 16, mist: 16, orbitLight: 16, contrast: 16 },
    },
    3: { // Infinite Fold
      macroLibrary: smoothVeilOpenShadowsGlassLip, ...pulse, chainDepth: 54, chainRelease: 384,
      routeAmounts: { ripple: { 16: 0.19 }, mist: { 16: 0.09 }, orbitLight: { 16: 0.13 }, crestGlint: { 16: 0.09 } },
      chainLanes: { ripple: 1, mist: 2, orbitLight: 3, crestGlint: 4 }, starlight: 0.018, sunHalo: 1,
      routes: { juliaZoom: 2, ripple: 16, mist: 16, orbitLight: 16, crestGlint: 16 },
      shapeB: 'Triangle', rateA: 0.25, depthA: 12, phaseB: 90,
    },
    4: { // Exit Through Europa
      macroLibrary: bank(12, [2, 31, 'Torn lace'], [6, 34, 'Open shadows'], [3, 35, 'Glass ice']),
      ...pulse, chainDepth: 54, chainRelease: 297,
      routeAmounts: { ripple: { 16: 0.19 }, mist: { 16: 0.09 }, orbitLight: { 16: 0.13 }, crestGlint: { 16: 0.09 } },
      chainLanes: { ripple: 1, mist: 2, orbitLight: 3, crestGlint: 4 },
      routes: { demoScale: 3, flow: 1, audioOrbit: 1, audioDetune: 2, juliaZoom: 2, ripple: 16, mist: 16, orbitLight: 16, crestGlint: 16 },
    },
    5: { // Motor Oil Mirage
      macroLibrary: bank(12, [2, -32, 'Smooth veil'], [6, 34, 'Open shadows'], [1, 37, 'High water']),
      routeAmounts: { ripple: { 16: 0.19 }, mist: { 16: 0.09 }, orbitLight: { 16: 0.13 }, crestGlint: { 16: 0.09 } },
      chainLanes: { ripple: 1, mist: 2, orbitLight: 3, crestGlint: 4 },
      routes: { filmNm: 1, audioDetune: 1, juliaZoom: 2, ripple: 16, mist: 16, orbitLight: 16, crestGlint: 16 },
    },
    6: { // Solar Disc
      macroLibrary: tornLaceOpenShadowsHighWater, ...pulse, chainDepth: 54, chainRelease: 285,
      routeAmounts: { ripple: { 16: 0.19 }, mist: { 16: 0.09 }, orbitLight: { 16: 0.13 }, crestGlint: { 16: 0.09 } },
      chainLanes: { ripple: 1, mist: 2, orbitLight: 3, crestGlint: 4 },
      routes: { demoMix: 1, juliaZoom: 2, ripple: 16, mist: 16, orbitLight: 16, crestGlint: 16 },
    },
  },
  'Orbital drift': {
    3: { macroLibrary: smoothVeilChoppyPoolSprayWall, starlight: 0.018 },
    5: { macroLibrary: tornLaceFineSnowGlassIce },
  },
  'Night shift': {
    1: { // Four Stacks
      macroLibrary: smoothVeilChoppyPoolGlassLip,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, mistDrift: { 2: 0.39 } },
      penumbra: 1,
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, mistDrift: 2 },
    },
    6: { // C Drive
      macroLibrary: smoothVeilChoppyPoolGlassLip,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, chop: { 1: 0.52 }, vibrance: { 2: 0.39 }, foamGlint: { 16: 0.028 } },
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, chop: 1, vibrance: 2, foamGlint: 16 },
    },
  },
  'After dark': {
    2: { macroLibrary: bank(11, [2, -31, 'Smooth veil'], [5, 36, 'Long mirror'], [3, 34, 'Glass lip']) },
    4: {
      macroLibrary: bank(12, [2, 31, 'Torn lace'], [6, -38, 'Fine snow'], [3, 35, 'Glass ice']),
      iceGrain: 1.14, iceFissure: 0.86,
    },
    6: { macroLibrary: smoothVeilStrongGustGlassLip12 },
  },
  'Beyond the glass': {
    3: { macroLibrary: tornLaceChoppyPoolGlassLip, skyContrast: 1.08 },
    5: { macroLibrary: tornLaceOpenShadowsGlassLip10 },
  },
  'The Orrery': {
    1: { macroLibrary: tornLaceChoppyPoolGlassLip, skyContrast: 1.08 },
    4: { macroLibrary: tornLaceLongMirrorGlassLip },
    5: { macroLibrary: bank(12, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [3, 35, 'Glass ice']) },
  },
  'From ice to ocean': {
    1: { mistDrift: 0.9 },
    2: { macroLibrary: tornLaceSmoothReachSoftCrest },
    3: { macroLibrary: smoothVeilRoughWaterClearAir },
  },
  'Twenty falls': {
    1: { macroLibrary: smoothVeilRoughWaterClearAir },
    2: { macroLibrary: bank(12, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [4, -34, 'Clear air']) },
    5: { macroLibrary: smoothVeilLongMirrorClearAir },
    8: { macroLibrary: tornLaceLongMirrorSprayWall, foamLife: 1, riverShear: 0.43 },
    9: { macroLibrary: bank(12, [2, 31, 'Torn lace'], [6, 29, 'Strong gust'], [4, -34, 'Clear air']) },
    11: { macroLibrary: tornLaceLongMirrorSprayWall11 },
    12: { macroLibrary: bank(12, [2, 31, 'Torn lace'], [6, -26, 'Smooth reach'], [3, 35, 'Glass ice']) },
    15: { macroLibrary: tornLaceLongMirrorGlassLip },
    18: { macroLibrary: tornLaceDrivingRainGlassLip },
    20: { macroLibrary: bank(11, [2, 31, 'Torn lace'], [6, 29, 'Strong gust'], [4, -34, 'Clear air']) },
  },
  'Impossible atlas': {
    2: { macroLibrary: tornLaceStrongGustSprayWall },
    5: { macroLibrary: bank(12, [2, -31, 'Smooth veil'], [6, 38, 'Heavy snow'], [3, -24, 'Cloudy ice']) },
    6: { macroLibrary: tornLaceDrivingRainGlassLip },
  },
  'Disk Two': {
    3: { macroLibrary: tornLaceOpenShadowsGlassLip, penumbra: 1 },
  },
  'Worlds on a Wire': {
    1: { // Annex D
      macroLibrary: tornLaceChoppyPoolSoftCrest,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, mistDrift: { 2: 0.39 } },
      shadowFloor: 0,
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, mistDrift: 2 },
    },
    4: { macroLibrary: tornLaceChoppyPoolSoftCrest, shadowFloor: 0 },
  },
  'One Heat': {
    1: { macroLibrary: tornLaceOpenShadowsHighWater, skyContrast: 1.08, shadowFloor: 0 },
    2: { macroLibrary: tornLaceOpenShadowsHighWater, skyContrast: 1.08, shadowFloor: 0 },
    3: { // Where the Pennies Went
      routeAmounts: { audioSynthTone: { 4: 0.3 }, audioBells: { 4: -0.5 }, ripple: { 16: 0.19 }, foam: { 16: 0.14 }, crestGlint: { 16: 0.17 }, foamGlint: { 16: 0.085 } },
      chainLanes: { ripple: 1, foam: 2, crestGlint: 3, foamGlint: 5 },
      routes: { metalWobble: 1, keyX: 2, audioSynthTone: 4, audioBells: 4, ripple: 16, foam: 16, crestGlint: 16, foamGlint: 16 },
    },
    4: { macroLibrary: tornLaceOpenShadowsHighWater, skyContrast: 1, penumbra: 1, chop: 1.08, foamLife: 1.19 },
    5: { // Nine Tons on the One
      macroLibrary: tornLaceLongMirrorGlassLip,
      routeAmounts: { rimPower: { 1: -0.26 }, fillPower: { 1: -0.08 }, forgeHeat: { 1: -0.16 }, audioMixSynthDry: { 1: 0.05 }, audioMixFallsDry: { 1: 0.05 }, audioMixFireDry: { 1: 0.07 }, audioTekher: { 2: 0.6 }, audioSynthTone: { 2: 0.2 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, foamGlint: { 16: 0.085 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, foamGlint: 5 }, shadowFloor: 0,
      routes: { rimPower: 1, fillPower: 1, forgeHeat: 1, audioMixSynthDry: 1, audioMixFallsDry: 1, audioMixFireDry: 1, audioTekher: 2, audioSynthTone: 2, flow: 16, foam: 16, jetTail: 16, foamGlint: 16 },
    },
    7: { // Nine Tons on the One
      macroLibrary: tornLaceLongMirrorGlassLip,
      routeAmounts: { rimPower: { 1: -0.26 }, fillPower: { 1: -0.08 }, forgeHeat: { 1: -0.16 }, audioMixSynthDry: { 1: 0.05 }, audioMixFallsDry: { 1: 0.05 }, audioMixFireDry: { 1: 0.07 }, audioTekher: { 2: 0.6 }, audioSynthTone: { 2: 0.2 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, foamGlint: { 16: 0.085 }, sprayLight: { 16: 0.063 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, foamGlint: 5, sprayLight: 30 }, shadowFloor: 0,
      routes: { rimPower: 1, fillPower: 1, forgeHeat: 1, audioMixSynthDry: 1, audioMixFallsDry: 1, audioMixFireDry: 1, audioTekher: 2, audioSynthTone: 2, flow: 16, foam: 16, jetTail: 16, foamGlint: 16, sprayLight: 16 },
    },
    9: {
      macroLibrary: bank(12, [2, -32, 'Smooth veil'], [5, 36, 'Long mirror'], [4, 34, 'Spray wall']),
      skyContrast: 1.08, shadowFloor: 0,
    },
    10: { macroLibrary: tornLaceLongMirrorSprayWall11, shadowFloor: 0 },
    11: { macroLibrary: tornLaceLongMirrorSprayWall, shadowFloor: 0 },
    12: { // Silver Before Breakfast
      macroLibrary: tornLaceOpenShadowsHighWater,
      routeAmounts: { audioBells: { 4: 0.4 }, audioRing2Level: { 4: -0.7 }, audioSynthTone: { 4: 0.35 }, ripple: { 16: 0.19 }, foam: { 16: 0.14 }, crestGlint: { 16: 0.17 }, sprayLight: { 16: 0.09 } },
      chainLanes: { ripple: 1, foam: 2, crestGlint: 3, sprayLight: 4 }, skyContrast: 1.08,
      shadowFloor: 0,
      routes: { metalWobble: 1, keyX: 2, audioBells: 4, audioRing2Level: 4, audioSynthTone: 4, ripple: 16, foam: 16, crestGlint: 16, sprayLight: 16 },
    },
  },
  'Please Stand By': {
    6: { // We Interrupt This River
      macroLibrary: tornLaceLongMirrorGlassLip,
      routeAmounts: { audioTapeWow: { 1: 1 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 },
      routes: { audioTapeWow: 1, flow: 16, foam: 16, jetTail: 16, crestGlint: 16 },
    },
    7: { // Low Battery, High Water
      macroLibrary: tornLaceStrongGustGlassLip,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, chop: { 1: 0.52 }, vibrance: { 2: 0.39 }, foamGlint: { 16: 0.028 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4, foamGlint: 32 }, skyContrast: 1.08,
      shadowFloor: 0.04, sunHalo: 0.92,
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, chop: 1, vibrance: 2, foamGlint: 16 },
      shapeB: 'Sine', syncA: false, rateA: 0.3, rateB: 0.2, depthA: 13, depthB: 9, phaseA: 0,
      phaseB: 180,
    },
    8: { // The Sysop Breaks In
      macroLibrary: tornLaceOpenShadowsGlassLip,
      routeAmounts: { maskGlow: { 16: 1 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, mistDrift: { 2: 0.39 } },
      chainLanes: { maskGlow: 30, flow: 1, foam: 2, jetTail: 3, crestGlint: 4 }, skyContrast: 1.08,
      sunHalo: 0.92,
      routes: { maskGlow: 16, flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, mistDrift: 2 },
      shapeB: 'Sine', syncA: false, rateA: 0.27, rateB: 0.1, depthA: 13, depthB: 9, phaseA: 0,
      phaseB: 180,
    },
    9: { // Postcard, Second Printing
      macroLibrary: tornLaceStrongGustGlassLip,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, chop: { 1: 0.52 }, vibrance: { 2: 0.39 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 }, bankLightmap: 16, penumbra: 1.13,
      shadowFloor: 0.02,
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, chop: 1, vibrance: 2 },
      shapeA: 'Sine', shapeB: 'Sine', syncA: false, syncB: false, rateB: 0.17, depthA: 13, depthB: 9,
      phaseA: 0, phaseB: 180,
    },
    10: { // Nine Hours per Frame
      macroLibrary: bank(12, [2, 19, 'Loose cloud'], [5, 30, 'Strong tint'], [6, 29, 'Soap colours']),
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, chop: { 1: 0.52 }, vibrance: { 2: 0.39 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 }, penumbra: 1.14, chop: 1.08,
      foamLife: 1.19,
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, chop: 1, vibrance: 2 },
      shapeA: 'Sine', shapeB: 'Sine', syncA: false, rateA: 0.35, rateB: 0.23, depthA: 13, depthB: 9,
      phaseA: 0, phaseB: 180,
    },
    11: { // We Interrupt This River
      macroLibrary: tornLaceLongMirrorGlassLip, ...fallsAt2600,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, mistDrift: { 2: 0.39 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 }, skyContrast: 1.08, sunHalo: 0.92,
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, mistDrift: 2 },
      shapeA: 'Sine', shapeB: 'Sine', syncA: false, rateA: 0.2, rateB: 0.07, depthA: 13, depthB: 9,
      phaseB: 180,
    },
  },
  'Under New Management': {
    4: { macroLibrary: tornLaceLongMirrorGlassLip },
    5: { macroLibrary: tornLaceLongMirrorGlassLip11 },
    6: { macroLibrary: tornLaceLongMirrorGlassLip11 },
    8: { macroLibrary: tornLaceStrongGustGlassLip11 },
    9: { // A Quorum of Frogs
      macroLibrary: tornLaceStrongGustGlassLip, bankLightmap: 0, skyContrast: 1.08, penumbra: 1, shadowFloor: 0.04,
      sunHalo: 0.92,
    },
    10: { macroLibrary: tornLaceLongMirrorGlassLip, bankLightmap: 14 },
  },
  'Between Two Seconds': {
    4: { macroLibrary: deepPulseCutCrystalStrongTint },
    5: { macroLibrary: bank(12, [2, 31, 'Torn lace'], [5, 36, 'Long mirror'], [3, -24, 'Cloudy ice']) },
    6: { macroLibrary: deepPulseCutCrystalStrongTint },
    7: { macroLibrary: deepPulseCutCrystalStrongTint },
    8: { macroLibrary: deepPulseCutCrystalStrongTint },
    9: { macroLibrary: tornLaceLongMirrorSprayWall },
  },
  'The Weather Takes a Bow': {
    2: { macroLibrary: tornLaceLongMirrorGlassLip, shadowFloor: 0 },
    4: { macroLibrary: tornLacePassingShowerGlassLip },
    6: { macroLibrary: tornLacePassingShowerGlassLip },
    7: { macroLibrary: bank(10, [6, 32, 'Clear depths'], [2, -29, 'Tight pair'], [5, 33, 'Cloud of spray']) },
    8: { macroLibrary: tornLaceLongMirrorGlassLip },
    10: { // Sky Left on the Floor
      macroLibrary: tornLaceOpenShadowsGlassLip,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 }, relief: 1.1, penumbra: 1,
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16 },
    },
  },
  'Everything Under the Boat': {
    1: { macroLibrary: bank(8, [2, 38, 'Open shoal'], [6, 29, 'Long trails'], [1, -32, 'High gloss']) },
    3: {
      macroLibrary: bank(11, [2, 31, 'Torn lace'], [6, 34, 'Open shadows'], [3, 34, 'Glass lip']),
      shadowFloor: 0,
    },
    5: { macroLibrary: bank(9, [2, 31, 'Torn lace'], [6, -38, 'Tight shoal'], [1, 37, 'High water']) },
  },
  'A House Without a Roof': {
    6: { macroLibrary: tornLaceOpenShadowsGlassLip, skyContrast: 1.06, penumbra: 1 },
    7: { // The Other Half of the Arch
      macroLibrary: bank(9, [1, 34, 'Daylight'], [5, -34, 'Short lights'], [4, 36, 'Bright wire']),
      ...swells, chainDepth: 39, chainRelease: 923,
      routeAmounts: { planetPhase: { 1: 1 }, audioChantMouth: { 1: 1 }, ripple: { 16: 0.19 }, mist: { 16: 0.09 }, stars: { 16: 0.08 }, crestGlint: { 16: 0.09 } },
      chainLanes: { ripple: 1, mist: 2, stars: 3, crestGlint: 4 },
      routes: { planetPhase: 1, audioChantMouth: 1, ripple: 16, mist: 16, stars: 16, crestGlint: 16 },
    },
    9: { macroLibrary: tornLaceTightCoilGlassLip, skyContrast: 1.06, penumbra: 1 },
    10: { macroLibrary: tornLaceTightCoilGlassLip, skyContrast: 1.06, penumbra: 1 },
    11: { macroLibrary: bank(10, [1, 34, 'Daylight'], [7, 36, 'High dust'], [2, -35, 'Edge on']) },
  },
  'The Water Clocks In': {
    1: { // Flood by Appointment
      macroLibrary: tornLaceLongMirrorGlassLip10, ...fallsAt185,
      routeAmounts: { flow: { 16: -0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, sprayLight: { 16: 0.115 }, vibrance: { 1: 0.52 }, mistDrift: { 2: 0.39 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, sprayLight: 6 }, penumbra: 1,
      routes: { flow: 16, foam: 16, jetTail: 16, sprayLight: 16, vibrance: 1, mistDrift: 2 },
      shapeA: 'Sine', shapeB: 'Sine', syncA: false, syncB: false, rateA: 0.27, rateB: 0.1, depthA: 13,
      depthB: 9, phaseA: 0, phaseB: 180,
    },
    5: { // Flood by Appointment
      macroLibrary: tornLaceLongMirrorGlassLip,
      routeAmounts: { audioRoot: { 4: 0.5, 8: 0.5 }, flow: { 16: -0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, sprayLight: { 16: 0.115 }, foamGlint: { 16: 0.063 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, sprayLight: 6, foamGlint: 30 }, penumbra: 1,
      routes: { audioRoot: 12, flow: 16, foam: 16, jetTail: 16, sprayLight: 16, foamGlint: 16 },
    },
    6: { // The Wheel Strikes Twelve
      macroLibrary: tornLaceChoppyPoolGlassLip,
      routeAmounts: { audioTekher: { 8: -0.12 }, audioRoot: { 8: 1 }, audioSankyokuKotoRests: { 8: 1 }, flow: { 16: -0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, foamGlint: { 16: 0.085 }, sprayLight: { 16: 0.063 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, foamGlint: 5, sprayLight: 30 }, penumbra: 1.14,
      routes: { audioRoot: 8, audioSankyokuKotoRests: 8, audioTekher: 8, flow: 16, foam: 16, jetTail: 16, foamGlint: 16, sprayLight: 16 },
    },
    7: { macroLibrary: bank(12, [2, -38, 'Narrow fan'], [6, 33, 'Clear banks'], [1, 38, 'Fast skips']) },
    10: { // Overtime at the Outfall
      macroLibrary: tornLaceStrongGustGlassLip,
      routeAmounts: { audioRoot: { 4: 0.5, 8: 0.5 }, flow: { 16: -0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, foamGlint: { 16: 0.085 }, sprayLight: { 16: 0.063 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, foamGlint: 5, sprayLight: 30 }, skyContrast: 1.08,
      routes: { audioRoot: 12, flow: 16, foam: 16, jetTail: 16, foamGlint: 16, sprayLight: 16 },
    },
    11: { // Each Skip a Lantern
      macroLibrary: tornLaceStrongGustGlassLip,
      routeAmounts: { audioSteelStrike: { 16: 0.5 }, audioSteelNote: { 1: 0.17, 2: 0.3, 4: 0.53 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 } },
      chainLanes: { audioSteelStrike: 12, flow: 1, foam: 2, jetTail: 3 }, skyContrast: 1.08,
      routes: { audioSteelStrike: 16, audioSteelNote: 7, flow: 16, foam: 16, jetTail: 16 },
    },
  },
  'Colourfast': {
    1: {
      macroLibrary: bank(11, [2, 31, 'Torn lace'], [6, -39, 'Smooth reach'], [4, 34, 'Spray wall']),
      skyContrast: 1.06,
    },
    3: {
      macroLibrary: bank(12, [7, 34, 'Long lights'], [1, -37, 'Fine lines'], [4, 34, 'Deep mist']),
      bankLightmap: 13,
    },
    6: { macroLibrary: tornLaceLongMirrorGlassLip11 },
    8: {
      macroLibrary: bank(11, [2, 31, 'Torn lace'], [6, -39, 'Smooth reach'], [3, 36, 'Fine syrup']),
      relief: 1.08,
    },
    9: {
      macroLibrary: bank(9, [2, 29, 'Coarse dots'], [7, 35, 'Clear sky'], [4, -36, 'Fine pen']),
      ...fallsAt2600,
    },
  },
  'Last Call at the Pier': {
    2: { // Sodium Over the Cut
      macroLibrary: tornLaceDrivingRainGlassLip,
      routeAmounts: { rimPower: { 4: -1 }, toeLift: { 16: 0.15 }, ripple: { 16: 0.19 }, jetTail: { 16: 0.17 }, haze: { 16: 0.105 } },
      chainLanes: { toeLift: 1, ripple: 2, jetTail: 3, haze: 7 },
      routes: { rimPower: 4, toeLift: 16, ripple: 16, jetTail: 16, haze: 16 },
    },
    4: noClocksDownstairs,
    6: { // The Pier Keeps Time
      macroLibrary: tornLaceChoppyPoolGlassLip,
      routeAmounts: { keyAzimuth: { 4: 1 }, fillAzimuth: { 2: 1 }, audioRing2Pulses: { 8: 1 }, audioRing2Level: { 8: 1 }, audioRing2Pitch: { 8: 1 }, audioSynthTone: { 8: 1 }, audioMixFallsDry: { 8: 1 }, audioCarrierHz: { 8: 1 }, audioMixCarrierDry: { 8: 1 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 }, shadowFloor: 0,
      routes: { keyAzimuth: 4, fillAzimuth: 2, audioRing2Pulses: 8, audioRing2Level: 8, audioRing2Pitch: 8, audioSynthTone: 8, audioMixFallsDry: 8, audioCarrierHz: 8, audioMixCarrierDry: 8, flow: 16, foam: 16, jetTail: 16, crestGlint: 16 },
    },
    7: noClocksDownstairs,
    8: { // No Clocks Downstairs
      macroLibrary: soapColoursCloseOrbitDeepPulse, ...drums, ...fallsAt185, chainDepth: 63, chainRelease: 136,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 },
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16 },
    },
  },
  'The Night the Sun Went Missing': {
    6: { macroLibrary: bank(12, [7, 32, 'Deep pulse'], [4, 35, 'Cut crystal'], [6, 29, 'Soap colours']) },
    9: { macroLibrary: tornLaceTightShoalSprayWall },
    10: { // The Sun, According to Jellyfish
      macroLibrary: tornLaceTightShoalSprayWall, ...swells, chainDepth: 39, chainRelease: 769,
      routeAmounts: { seaGlow: { 1: 1 }, flow: { 16: 0.18 }, shafts: { 16: 0.07 }, crestGlint: { 16: 0.17 }, sprayLight: { 16: 0.09 } },
      chainLanes: { flow: 1, shafts: 2, crestGlint: 3, sprayLight: 4 },
      routes: { seaGlow: 1, flow: 16, shafts: 16, crestGlint: 16, sprayLight: 16 },
    },
    11: { // Flowers for the Blue One
      macroLibrary: bank(11, [4, -19, 'Wild poppies'], [7, 30, 'Seed pods'], [2, 35, 'Open rings']),
      ...swells, chainDepth: 39, chainRelease: 769,
      routeAmounts: { poppySway: { 1: 1 }, ripple: { 16: 0.19 }, mist: { 16: 0.09 }, crestGlint: { 16: 0.17 }, sprayLight: { 16: 0.09 } },
      chainLanes: { ripple: 1, mist: 2, crestGlint: 3, sprayLight: 4 },
      routes: { poppySway: 1, ripple: 16, mist: 16, crestGlint: 16, sprayLight: 16 },
    },
    12: { macroLibrary: tornLaceLongMirrorGlassLip },
  },
  'Twelve Reels Home': {
    12: { macroLibrary: bank(11, [6, 32, 'Clear depths'], [2, 37, 'High water'], [3, -38, 'Narrow fan']) },
  },
  'The Long Way to Grand Marais': {
    1: { chainRelease: 1230 },
    2: { macroLibrary: tornLaceLongMirrorGlassLip10, ...fallsAt220, chainRelease: 480 },
    3: { chainRelease: 1230 },
    4: { macroLibrary: tornLaceLongMirrorGlassLip, chainRelease: 1230 },
    5: {
      macroLibrary: bank(10, [2, -31, 'Smooth veil'], [5, 36, 'Long mirror'], [4, 34, 'Spray wall']),
      ...fallsAt220, chainRelease: 1230,
    },
    6: { chainRelease: 480 },
    7: { chainRelease: 480 },
    8: { chainRelease: 480 },
    9: { chainRelease: 1230 },
  },
  'Lost Property': {
    10: { macroLibrary: bank(10, [2, 31, 'Torn lace'], [6, 29, 'Strong gust'], [3, 34, 'Glass lip']) },
  },
  'The Wrong Side of the Railing': {
    7: { macroLibrary: tornLaceOpenShadowsGlassLip10 },
  },
  'Count Until It Lands': {
    1: {
      macroLibrary: bank(10, [2, 39, 'Fine threads'], [6, 34, 'Bowed heads'], [1, 36, 'The whole bank']),
      ...fallsAt185, chainRelease: 480, rateA: 0.17, rateB: 0.06,
    },
    2: { ...fallsAt185, chainRelease: 480, rateA: 0.17, rateB: 0.06 },
    3: { // Three Streams Before Dark
      ...drums, ...fallsAt185, chainDepth: 63, chainRelease: 290,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, mistDrift: { 2: 0.39 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 },
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, mistDrift: 2 },
      rateA: 0.17, rateB: 0.06,
    },
    4: { // The Sun Stays on the Rim
      macroLibrary: bank(12, [2, -30, 'Summer green'], [7, -34, 'Short lights'], [6, 37, 'Mist climbing']),
      ...drums, ...fallsAt185, chainDepth: 63, chainRelease: 290,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, mistDrift: { 2: 0.39 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 },
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, mistDrift: 2 },
      rateA: 0.17, rateB: 0.06,
    },
    5: { // Straight Down the Green Wall
      ...drums, ...fallsAt185, chainDepth: 63, chainRelease: 290,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, foamLife: { 2: 0.39 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 },
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, foamLife: 2 },
      rateA: 0.17, rateB: 0.06,
    },
    6: { ...fallsAt185, chainRelease: 480, rateA: 0.17, rateB: 0.06 },
    7: { // The Swifts Sleep Behind It
      ...drums, ...fallsAt185, chainDepth: 63, chainRelease: 290,
      routeAmounts: { flow: { 16: -0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, foamLife: { 2: 0.39 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 },
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, foamLife: 2 },
      rateA: 0.17, rateB: 0.06,
    },
  },
  'The Deer Were Here First': {
    1: { macroLibrary: tornLaceOpenShadowsGlassLip, shadowFloor: 0 },
    2: { macroLibrary: smoothVeilStrongGustGlassLip12 },
    3: { macroLibrary: smoothVeilChoppyPoolSprayWall },
    4: { macroLibrary: bank(12, [2, 31, 'Torn lace'], [5, -36, 'Choppy pool'], [1, 37, 'High water']) },
    5: { macroLibrary: tornLaceLongMirrorGlassLip11 },
    6: { macroLibrary: tornLaceStrongGustGlassLip },
    7: { macroLibrary: tornLaceChoppyPoolGlassLip },
    8: { macroLibrary: smoothVeilChoppyPoolGlassLip },
  },
  'Eight Ways to Say No': {
    1: theStoneSaysNo,
    2: theStoneSaysNo,
    3: theStoneSaysNo,
    4: theStoneSaysNo,
    5: theStoneSaysNo,
    6: theStoneSaysNo,
    7: theStoneSaysNo,
    8: theStoneSaysNo,
  },
  'Once Around the Power Station': {
    1: { macroLibrary: tornLaceStrongGustGlassLip },
    2: { // Overtime at the Outfall
      macroLibrary: tornLaceStrongGustGlassLip,
      routeAmounts: { worksGate: { 1: 0.31, 2: 0.15 }, fallGap: { 1: -0.26, 2: -0.12 }, whirlSpeed: { 4: 0.1, 8: 0.05 }, audioRoot: { 4: 0.5, 8: 0.5 }, audioBeat: { 4: 0.22, 8: 0.14 }, audioSteel: { 4: 0.24, 8: 0.08 }, audioRoar: { 4: 0.09, 8: 0.05 }, audioSpray: { 4: 0.06, 8: 0.03 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, foamGlint: { 16: 0.085 }, sprayLight: { 16: 0.063 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, foamGlint: 5, sprayLight: 30 }, skyContrast: 1.08,
      routes: { worksGate: 3, fallGap: 3, whirlSpeed: 12, audioRoot: 12, audioBeat: 12, audioSteel: 12, audioRoar: 12, audioSpray: 12, flow: 16, foam: 16, jetTail: 16, foamGlint: 16, sprayLight: 16 },
    },
    3: { macroLibrary: smoothVeilOpenShadowsGlassLip },
    4: {
      macroLibrary: bank(12, [2, 31, 'Torn lace'], [6, 36, 'Driving rain'], [3, 34, 'Glass lip']),
      chainRelease: 181,
    },
    5: { macroLibrary: tornLaceChoppyPoolGlassLip, chainRelease: 181, skyContrast: 1.08 },
    6: { macroLibrary: tornLaceStrongGustGlassLip11, chainRelease: 769 },
    7: { macroLibrary: tornLaceLongMirrorGlassLip, chainRelease: 181 },
    8: { // Four Stacks
      macroLibrary: smoothVeilChoppyPoolGlassLip, chainRelease: 181,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.09 }, vibrance: { 1: 0.52 }, mistDrift: { 2: 0.39 } },
      penumbra: 1,
      routes: { flow: 16, foam: 16, jetTail: 16, crestGlint: 16, vibrance: 1, mistDrift: 2 },
      rateA: 0.27, rateB: 0.1,
    },
  },
  'Environments': {
    1: { // Rainforest A.M.
      macroLibrary: smoothVeilLongMirrorClearAir, ...fullPulse, ...fallsAt1550, chainDepth: 24, chainRelease: 450,
      routeAmounts: { audioPlayhead: { 8: -0.7 }, audioField: { 1: -0.7 }, pollenLight: { 8: 0.65 }, flow: { 16: 0.18 }, toeLift: { 16: 0.15 }, crestGlint: { 16: 0.17 }, sprayLight: { 16: 0.044 } },
      chainLanes: { flow: 1, toeLift: 2, crestGlint: 3, sprayLight: 6 }, foamLife: 1.19,
      routes: { audioPlayhead: 10, audioOrbit: 4, audioVowel: 8, mist: 1, shafts: 4, pollenLight: 8, audioField: 1, audioCalls: 4, flow: 16, toeLift: 16, crestGlint: 16, sprayLight: 16 },
    },
    2: { // Liberty After Rain
      macroLibrary: bank(10, [2, -34, 'Few spores'], [5, -35, 'Quiet channel'], [1, 32, 'Lit caps']),
      ...fallsAt185, chainRelease: 272,
      routeAmounts: { audioPlayhead: { 8: -0.7 }, audioReverse: { 1: -1 }, toeLift: { 16: 0.15 }, ripple: { 16: 0.19 }, jetTail: { 16: 0.17 }, haze: { 16: 0.04 } },
      routes: { audioPlayhead: 10, audioOrbit: 4, audioVowel: 8, rain: 1, capWave: 4, bioGlow: 8, audioReverse: 1, audioPulse: 4, audioResonance: 8, toeLift: 16, ripple: 16, jetTail: 16, haze: 16 },
    },
    3: { // The Sunken Forum
      macroLibrary: tornLaceChoppyPoolGlassLip, ...drums, ...fallsAt1550, chainDepth: 28, chainRelease: 272,
      routeAmounts: { audioPlayhead: { 8: -0.7 }, groundFog: { 8: -0.58 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.034 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, crestGlint: 4 },
      routes: { audioPlayhead: 10, audioOrbit: 4, audioVowel: 8, fallGap: 1, shafts: 4, groundFog: 8, audioPulse: 1, audioEcho: 4, audioChoir: 8, flow: 16, foam: 16, jetTail: 16, crestGlint: 16 },
    },
    4: { // After Midnight
      ...fallsAt185, chainRelease: 272,
      routeAmounts: { audioPlayhead: { 8: -0.7 }, audioNoise: { 1: 0.5 }, audioEcho: { 8: -0.7 }, toeLift: { 16: 0.15 }, ripple: { 16: 0.19 }, jetTail: { 16: 0.17 }, haze: { 16: 0.105 } },
      routes: { audioPlayhead: 10, audioOrbit: 4, audioVowel: 8, rain: 1, windows: 4, tintWaterAmount: 8, audioNoise: 1, audioBeat: 4, audioEcho: 8, toeLift: 16, ripple: 16, jetTail: 16, haze: 16 },
    },
    5: { // A Choir of Bells
      macroLibrary: tornLaceStrongGustGlassLip, ...fallsAt1550, chainRelease: 1153,
      routeAmounts: { audioPlayhead: { 8: -0.7 }, seaHue: { 8: 0.5 }, audioPitch: { 8: -0.29 }, ripple: { 16: 0.19 }, mist: { 16: 0.09 }, rippleGlint: { 16: 0.11 }, crestGlint: { 16: 0.034 } },
      routes: { audioPlayhead: 10, audioOrbit: 4, audioVowel: 8, swell: 1, seaGlow: 4, seaHue: 8, audioGrains: 1, audioChoir: 4, audioPitch: 8, ripple: 16, mist: 16, rippleGlint: 16, crestGlint: 16 },
    },
    6: { // The Glass Observatory
      macroLibrary: tornLaceChoppyPoolGlassLip, chainRelease: 450, audioMixGrainsMid: -1.6, audioMixGrainsMidHz: 1550,
      audioMixGrainsMidQ: 0.92,
      routeAmounts: { audioPlayhead: { 8: -0.7 }, rings: { 4: 0.47 }, audioChoir: { 8: -0.66 }, spray: { 16: 0.19 }, tintWaterHue: { 16: 0.07 }, glitterGain: { 16: 0.14 }, crestGlint: { 16: 0.09 } },
      routes: { audioPlayhead: 10, audioOrbit: 4, audioVowel: 8, seaGlow: 1, nebula: 8, rings: 4, audioBells: 1, audioDetune: 4, audioChoir: 8, spray: 16, tintWaterHue: 16, glitterGain: 16, crestGlint: 16 },
      phaseB: 90,
    },
    7: { // The River Stops
      macroLibrary: tornLaceFineSnowGlassIce, ...fallsAt2600, chainRelease: 1153,
      routeAmounts: { audioPlayhead: { 8: -0.7 }, skyPower: { 4: 0.46 }, audioDensity: { 1: -0.8 }, ripple: { 16: 0.19 }, vibrance: { 16: 0.08 }, crestGlint: { 16: 0.17 }, haze: { 16: 0.105 } },
      chainLanes: { ripple: 1, vibrance: 2, crestGlint: 3, haze: 7 },
      routes: { audioPlayhead: 10, audioOrbit: 4, audioVowel: 8, mist: 1, iceDrip: 2, skyPower: 4, audioDensity: 1, audioBells: 2, audioResonance: 4, ripple: 16, vibrance: 16, crestGlint: 16, haze: 16 },
    },
    8: { // Hidden Sanctuary
      macroLibrary: smoothVeilChoppyPoolGlassLip, ...swells, ...fallsAt1550, chainDepth: 17, chainRelease: 1153,
      routeAmounts: { audioPlayhead: { 8: -0.7 }, audioField: { 1: -0.7 }, flare: { 4: 0.53 }, foam: { 16: 0.14 }, shafts: { 16: 0.07 }, jetTail: { 16: 0.17 }, crestGlint: { 16: 0.034 } },
      chainLanes: { foam: 1, shafts: 2, jetTail: 3, crestGlint: 4 }, bankLightmap: 13, chop: 1,
      routes: { audioPlayhead: 10, audioOrbit: 4, audioVowel: 8, breeze: 1, flare: 4, pollenLight: 8, audioField: 1, audioCalls: 4, audioChoir: 8, foam: 16, shafts: 16, jetTail: 16, crestGlint: 16 },
    },
  },
  'Dub at Low Water': {
    1: { ...fallsAt880, chainRelease: 161 },
    2: { // Blackwater Exchange
      ...fallsAt880, chainRelease: 161,
      routeAmounts: { audioSynthTone: { 8: 0.22 }, toeLift: { 16: 0.15 }, ripple: { 16: 0.19 }, jetTail: { 16: 0.17 }, bloom: { 16: 0.055 } },
      chainLanes: { toeLift: 1, ripple: 2, jetTail: 3, bloom: 10 },
      routes: { neonPower: 2, cityWindowPower: 1, audioCutoff: 1, audioPlayhead: 2, audioOrbit: 4, audioSynthTone: 8, toeLift: 16, ripple: 16, jetTail: 16, bloom: 16 },
    },
    3: { // Nothing on Channel Three
      macroLibrary: bank(12, [1, 29, 'Broad waves'], [6, 33, 'Cloud of spray'], [3, 37, 'Heavy scan']),
      ...fallsAt880, chainRelease: 267,
      routeAmounts: { audioSynthTone: { 8: 0.22 }, flow: { 16: 0.18 }, mist: { 16: 0.09 }, crestGlint: { 16: 0.17 }, sprayLight: { 16: 0.09 }, jetTail: { 16: 0.063 } },
      routes: { audioPlayhead: 2, audioOrbit: 4, audioSynthTone: 8, flow: 16, mist: 16, crestGlint: 16, sprayLight: 16, jetTail: 16 },
      shapeB: 'Triangle', rateA: 0.25, rateB: 0.14, depthA: 12, depthB: 8, phaseB: 90,
    },
    4: {
      macroLibrary: bank(11, [2, 35, 'Gate glow'], [5, -39, 'Smooth ledge'], [4, -35, 'Gate down']),
      ...fallsAt880, chainRelease: 161,
    },
    5: { // Blue Hour at the Spill
      ...drums, ...fallsAt880, chainDepth: 28, chainRelease: 161,
      routeAmounts: { audioSynthTone: { 8: 0.22 }, flow: { 16: 0.18 }, foam: { 16: 0.14 }, jetTail: { 16: 0.17 }, sprayLight: { 16: 0.044 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, sprayLight: 6 },
      routes: { audioPlayhead: 2, audioOrbit: 4, audioSynthTone: 8, flow: 16, foam: 16, jetTail: 16, sprayLight: 16 },
    },
  },
  'Night Glass FM': {
    1: { chainRelease: 174, audioMixFallsMidHz: 784 },
    2: { chainRelease: 288, rateA: 0.21, rateB: 0.14 },
    3: { // The Drowned Forge
      ...drums, chainDepth: 28, chainRelease: 174,
      routeAmounts: { flow: { 16: 0.18 }, foam: { 16: -0.14 }, jetTail: { 16: 0.17 }, sprayLight: { 16: 0.044 } },
      chainLanes: { flow: 1, foam: 2, jetTail: 3, sprayLight: 6 },
      routes: { flow: 16, foam: 16, jetTail: 16, sprayLight: 16 },
    },
    4: {
      macroLibrary: bank(12, [2, 31, 'Torn lace'], [6, 34, 'Open shadows'], [3, 34, 'Second liquid']),
      ...fallsAt1176, chainRelease: 288, rateA: 0.21, rateB: 0.14,
    },
    5: { ...fallsAt1550, chainRelease: 288 },
    6: { chainRelease: 738 },
    7: { macroLibrary: tornLaceChoppyPoolGlassLip, chainRelease: 738 },
  },
  'Crossing Multnomah Creek': {
    2: { macroLibrary: smoothVeilStrongGustGlassLip },
    3: { macroLibrary: smoothVeilStrongGustGlassLip },
    4: { macroLibrary: smoothVeilStrongGustGlassLip },
    5: { macroLibrary: smoothVeilStrongGustGlassLip },
    6: { macroLibrary: smoothVeilStrongGustGlassLip },
    7: { macroLibrary: smoothVeilStrongGustGlassLip },
  },
}
