/** Water volume sets how far Falls and Field follow their input.
 * Bypass sets that fraction to zero and keeps the stored amount. */
type Pickup = { audioResponse: number; audioWaterMuteLevel?: number }
export const waterLevel = (s: Pickup) => (s.audioWaterMuteLevel ?? 0) >= .5 ? 0 : s.audioResponse / 100
// The raw Sens0R Flow reading halves at a quarter of the reference discharge
// (4.25 of 17). At 1/.033 ≈ 30.3 m the distance term halves that reading again.
export const flowIntensity = (flow: number, distance: number) =>
  Math.min(1, Math.sqrt(Math.max(0, flow) / 17)) / (1 + 0.033 * distance)
export function mixResponse(s: Pickup, intensity: number) {
  const follow = waterLevel(s)
  // Half follow leaves half the amplitude fixed. A .25 input gives .625
  // on the water paths. The deck gain below has no flow or distance term.
  return 1 - follow + follow * intensity
}
export function deckLoudness(s: { audioLevel: number }, most = Infinity) {
  return .014 * Math.min(s.audioLevel, most)
}
