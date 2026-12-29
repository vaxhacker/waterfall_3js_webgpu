import type { Settings } from '@waterfallsim/studio/scene/settings'

// One simulation tick lasts 1/120 s. A tick may require several wave updates. Only the
// wave grid takes those smaller steps, so a change of grid resolution leaves the timing
// of impacts alone.
export const STEP = 1 / 120
export const MAX_IMPACTS = 32

export function waveSpeed(s: Settings) {
  // The travel control scales the shallow-water speed √(g h). The effective depth
  // h is 1.15 m across the grid. Local bed height determines where water meets
  // rock.
  return Math.sqrt(s.gravity * 1.15) * s.travel
}

export function solverSteps(s: Settings, n: number) {
  // C = speed × dt / cell width counts cells crossed per update. On a flat grid a
  // checkerboard has four neighbours of opposite height (lap = −8h) and matching
  // heights two cells away (far = 0). With no damping or forcing this gives
  // h[k+1] = (2−K)h[k] − h[k−1],  K = 8C²(1 + 4·tension/12500).
  // The two roots have product 1 and are complex for 0 < K < 4, so neither grows.
  // At 500 mN/m the limit is C ≈ .657. From rest at ±1/32768 m the centre height
  // after ten updates was 1.48 times the starting height at C=.60, but 41.46 times
  // at .66.
  // 2-D five-point stencil. Leave room for the dispersive surface term.
  return Math.max(1, Math.ceil((waveSpeed(s) * STEP * n) / (s.basin * 0.6)))
}
