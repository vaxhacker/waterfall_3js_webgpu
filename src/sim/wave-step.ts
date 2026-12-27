import type { Settings } from './settings'

export const STEP = 1 / 120
export const MAX_IMPACTS = 32

export function waveSpeed(s: Settings) {
  return Math.sqrt(s.gravity * 1.15) * s.travel
}

export function solverSteps(s: Settings, n: number) {
  // 2-D five-point stencil. Leave room for the dispersive surface term.
  return Math.max(1, Math.ceil((waveSpeed(s) * STEP * n) / (s.basin * 0.6)))
}
