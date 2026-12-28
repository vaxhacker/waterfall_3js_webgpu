/** One volume law for the audio path and the level-sensitive effects
 * after it. A missing bypass is the original water pickup. */
type Pickup = { audioResponse: number; audioWaterMuteLevel?: number }
export const waterLevel = (s: Pickup) => (s.audioWaterMuteLevel ?? 0) >= .5 ? 0 : s.audioResponse / 100
export const flowIntensity = (flow: number, distance: number) =>
  Math.min(1, Math.sqrt(Math.max(0, flow) / 17)) / (1 + 0.033 * distance)
export function mixResponse(s: Pickup, intensity: number) {
  const follow = waterLevel(s)
  return 1 - follow + follow * intensity
}
export function deckLoudness(s: Pickup & { audioLevel: number }, flow: number, distance: number, most = Infinity) {
  return .014 * Math.min(s.audioLevel, most) * mixResponse(s, flowIntensity(flow, distance))
}
