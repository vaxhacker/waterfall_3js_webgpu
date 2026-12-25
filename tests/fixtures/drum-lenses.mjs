// Two lenses that the drums play, whatever scenes the library has. The kick and
// the snare move the film and the glow of a silver drop, and the kick bends the
// light in a clear bead. The mapped ranges keep each accent close to the resting
// value, so that a snare never flashes a whole lens.
export const drumLenses = {
  'Silver drop': {
    scene: 'Radio at the Narrows',
    patch: {
      orbCount: 1, orbSatellites: 0, orbRadius: 1.38, orbX: 3.28, orbY: 2.68, orbZ: 1.97,
      orbDrift: 0.094, orbElastic: 0.095, orbPulse: 0.02, orbMerge: 0.7, orbMirror: 0.64, orbRough: 0.036,
      orbTint: 0.21, orbHue: 188, orbRefraction: 1.7, orbFilm: 0.32, orbFilmDepth: 368, orbGlow: 0.16,
      routes: { orbFilmDepth: 16, orbGlow: 16 },
      chainLanes: { orbFilmDepth: 30, orbGlow: 31 },
      routeAmounts: { orbFilmDepth: { 16: 0.06 }, orbGlow: { 16: 0.04 } },
      routeRanges: {
        orbFilmDepth: { 16: { min: 368, max: 480, scale: 1, curve: 1 } },
        orbGlow: { 16: { min: 0.02, max: 0.24, scale: 1, curve: 1 } },
      },
    },
  },
  'Clear bead': {
    scene: 'Two Signals West',
    patch: {
      orbCount: 1, orbRadius: 1.51, orbX: -3.07, orbY: 2.22, orbZ: 2.33, orbWidth: 2.23, orbHeight: 1.1,
      orbSpread: 0.61, orbRing: 0.37, orbTint: 0, orbFilm: 0.37, orbGlow: 0, orbAbsorb: 0.04, orbRipple: 0.011,
      orbRefraction: 5.4, orbDispersion: 0.025,
      routes: { orbRefraction: 16 },
      chainLanes: { orbRefraction: 30 },
      routeAmounts: { orbRefraction: { 16: 0.03 } },
      routeRanges: { orbRefraction: { 16: { min: 5.4, max: 6.6, scale: 1, curve: 1 } } },
    },
  },
}
