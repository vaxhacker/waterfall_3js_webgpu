export function studyInputs(recipe, quality = 'High') {
  const controls = {
    routes: {}, timeScale: 1, fallDirection: 1, model: 'Physical', quality, grain: 0,
    freeze: 0, wind: 0, sideJets: 0, fallDelay: 0, pulse: 0, spray: 0,
    waterfallShape: 'Curtain', fallStrength: 0, flow: 10.5, riverEnabled: false,
    impactWidth: 1, current: 0, whirlSpeed: 0, foamDrift: 1, reach: 1, jetLaunch: 0,
    frameX: -.53, frameY: .2, frameZ: .65, frameRadius: 6.8, framePitch: 70, frameYaw: 0, fov: 46,
  }
  const dye = {
    ...recipe, riverLinked: false, dyeLead: 0, dyeStation: 0, dyeDose: 2.5,
    dyeDecay: 8, dyeAcross: 5, dyeWidth: .6, dyeCurls: 0, dyeOpacity: 98, dyeStir: 20,
  }
  const eddy = { ...dye, lip: 1.05, foamCurl: 1.6, foamLife: 4, dyeSweep: 31, dyeWidth: 1 }
  return { controls, dye, eddy }
}

// In each study the camera and all art controls are identical on both sides.
// Only the Mr. Stokes settings in the last column are switched.
export function showcase(eddy) {
  const light = {
    look: 'Photorealistic', exposure: -.48, vibrance: 98, tintShadowsHue: 208,
    tintShadowsAmount: 15, tintHighlightsHue: 42, tintHighlightsAmount: 8, bloom: 11,
    skyPower: .68, contrast: 1.12, reflection: 64, clearWater: 2.7, absorption: .68,
    foam: 39, shafts: 42, foamLife: 3, spray: 18, mist: 16, breakup: 1.2,
    jetAir: 36, fallFlutter: 1, airPockets: 1.34, veilThreads: 1.45, thinRim: 1.5,
  }
  const ink = {
    ...eddy, ...light, dyeWidth: 1.45, dyeCurls: 94, dyeCurlCount: 73, dyeCurlSize: 1.4,
    dyeCurlTurns: 1.2, dyeCurlStart: .63, dyeSplash: 94, dyeSplashSize: .116,
    dyeDose: 2.3, dyeStir: 82, dyeMix: 23, dyeSplit: 87, dyeVeins: 71,
    dyeCrisp: 42, dyeSweep: 29, dyePeriod: 3.1, dyeAcross: 1, dyeOpacity: 100,
    dyeAHue: 334, dyeASaturation: 99, dyeALightness: 51,
    dyeBHue: 36, dyeBSaturation: 100, dyeBLightness: 57,
    dyeCHue: 174, dyeCSaturation: 100, dyeCLightness: 50,
  }
  const air = {labMist: 1, labSheet: 1}
  return {
    coral: ['labEddy', 1, 4.5, { ...ink, framePitch: 65, frameZ: .92, frameX: -.12,
      frameRadius: 4.5, frameYaw: 12, foam: 27, foamFeed: .66, mist: 9 }, air],
    // This overhead shot looks through pigment onto the submerged cliff.
    // Avoid printing the bed's AO seam onto the moving color. Keep the curl
    // demand below the 240-entry budget through the first minute.
    lagoon: ['labEddy', 2, 4.2, { ...ink, dyePeriod: 5.1, dyeSweep: 20, dyeWidth: 1.56,
      dyeAHue: 235, dyeALightness: 43, dyeBHue: 185, dyeCHue: 48, dyeCurlSize: 1.51,
      frameRadius: 4.65, frameX: -.33, frameZ: 1.08, framePitch: 86, frameYaw: -24,
      foamFeed: .55, foam: 22, dyeVeins: 33, dyeMix: 20, dyeCurls: 90, dyeCurlCount: 16,
      dyeSplash: 56, dyeStir: 39, dyeDecay: 18, dyeCurlTurns: 1.02, dyeCrisp: 47, mist: 6, ao: false, aperture: 12 }, air],
    ember: ['labFloor', 1, 3.4, { ...ink, hardFloor: true, floorRelief: 12, floorDrain: 0,
      dyeAHue: 348, dyeBHue: 20, dyeCHue: 46, dyeSweep: 28, dyePeriod: 2.7, dyeCurlCount: 67,
      frameRadius: 5.8, frameX: -.58, frameZ: 1.65, framePitch: 51, frameYaw: -29 }, air],
    shoal: ['labWake', .4, 3.2, { ...light, riverEnabled: false, dyeEnabled: false, space: 'Gorge', pattern: 'None', rockSpray: 1,
      rocks: '2BA', current: 1.23, foamCurl: .55, lip: 1.4, foamLife: 5, foamFeed: 1.25,
      foamDrift: 1.3, foam: 66, spray: 30, mist: 15,
      framePitch: 49, frameRadius: 5.9, frameX: -.89, frameY: .26,
      frameZ: 1.19, frameYaw: 24 }, {...air, labEddy: 1}],
    cold: ['stokesLight', 15, 2.8, { ...light, flow: 12, mist: 12, spray: 24, foam: 72,
      foamLife: 6, foamCurl: 1.7, foamFeed: 1.35, sunlight: .41, ambient: .48, skyPower: .24,
      exposure: -1.06, aperture: 0, bloom: 32, tintShadowsHue: 228, tintShadowsAmount: 20,
      tintHighlightsHue: 201, tintHighlightsAmount: 12, lip: 1.15, frameYaw: -16,
      framePitch: 27, frameRadius: 6.1, frameY: 1, frameZ: .34 }, { ...air, labEddy: 2 }],
    veil: ['labMist', 1, 2.1, { ...light, flow: 7, lip: 1.27, mist: 32, realPlume: 1.6,
      plumeHeight: 1.15, airPath: .94, sun: -45, elevation: 24, shafts: 75, spray: 46,
      frameRadius: 9.6, frameX: -.55, frameY: 3, frameZ: -1.31, frameYaw: 21, framePitch: 7 },
      {labSheet: 1, labEddy: 1}],
  }
}
