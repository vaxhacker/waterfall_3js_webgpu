import type { Settings } from './settings'

// Reference cross-section is 4.2 m × 0.75 m. Cap the grid forcing
// at the same headroom as the flow control.
export function riverFlow(s: Settings) {
  if (!s.riverEnabled) return s.flow
  return Math.min(24, (s.flow * s.riverWidth * s.riverDepth * s.riverSpeed) / (4.2 * 0.75))
}

// One-phase Stefan approximation. The initial fraction represents a
// 20 cm ice shell. Signed degree-hours warm or grow it from the exposed face.
export function iceThickness(s: Settings, t: number) {
  const seconds = 3600 * (s.iceHours + t * s.iceGrowth)
  const latent = 334000,
    density = 917,
    conductivity = 2.22
  return Math.min(
    0.2,
    Math.sqrt(
      Math.max(0, (0.002 * s.freeze) ** 2 - (2 * conductivity * s.airTemp * seconds) / (density * latent)),
    ),
  )
}
export function focusDistance(s: Settings, t: number) {
  return Math.max(0.5, s.focus + s.focusPull * Math.sin(t * s.pullRate * 2 * Math.PI))
}
export function focalLength(s: Settings) {
  return s.sensor / (2 * Math.tan((s.fov * Math.PI) / 360))
}
export function airState(s: Settings, t: number) {
  return s.iceHours || s.iceGrowth ? { ...s, freeze: 500 * iceThickness(s, t) } : s
}
export function fireDynamics(s: Settings) {
  const convection = Math.sqrt(s.gravity * s.flame)
  const speed = s.flameSpeed * convection
  const launch = s.sparkSpeed * Math.SQRT2 * convection
  const apex = Math.log1p((s.sparkDrag * launch) / s.gravity) / s.sparkDrag
  const dragTime = -Math.expm1(-s.sparkDrag * apex) / s.sparkDrag
  const terminal = s.gravity / s.sparkDrag
  return {
    speed,
    launch,
    apex,
    dragTime,
    peak: (launch + terminal) * dragTime - terminal * apex,
    smoke: 0.42 * s.smokeLift * convection,
  }
}
