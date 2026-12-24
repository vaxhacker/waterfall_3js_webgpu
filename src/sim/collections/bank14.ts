import type { Settings } from '../settings'

// Lost Property: things that have turned up in the wrong place. The words,
// the sound and the exits are in lost-property-tour.ts.

/** Nothing grows on these banks that the scene did not put there. */
const bare = { sideJets: 0, shrubs: 0, hemp: 0, grass: 0 } satisfies Partial<Settings>

export const bank14 = {
  'Open All Winter': {
    ...bare,
    region: 'Open highlands',
    terrainSeed: 377,
    opening: 2.2,
    basin: 40,
    foliage: false,
    waterfallShape: 'Curtain',
    fallBands: 1,
    mist: 60,
    resortEnabled: true,
    resortWidth: 8,
    resortLength: 20,
    resortEdge: 0.2,
    resortDeck: 4.4,
    resortShades: 8,
    resortHue: 185,
    resortTint: 30,
    resortAccent: 350,
    // The lamps under the water are the only warm invitation here.
    resortLamps: 9,
    resortPower: 7,
    resortLampHue: 184,
    resortWaterHue: 184,
    resortWaterTint: 60,
    weather: 'Snow',
    rain: 80,
    frost: 100,
    sky: 'Moonlight',
    backdrop: 'Snowy park',
    sunlight: 0.2,
    ambient: 0.35,
    // Sit under a parasol and look down the pool. A wider swing would leave
    // the shade.
    frameX: 1.35,
    frameY: 1.55,
    frameZ: 7.11,
    frameYaw: 24.8,
    framePitch: 0.3,
    frameRadius: 9,
    fov: 58,
    panArc: 0.5,
    tiltArc: 0.2,
  },
} satisfies Record<string, Partial<Settings>>
