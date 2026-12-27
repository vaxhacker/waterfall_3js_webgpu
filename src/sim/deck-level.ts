/** One volume law for the audio path and the level-sensitive effects
 * after it. A missing bypass is the original water pickup. */
type Pickup = { audioResponse: number; audioWaterMuteLevel?: number }
export const waterLevel = (s: Pickup) => (s.audioWaterMuteLevel ?? 0) >= .5 ? 0 : s.audioResponse / 100
// A quarter of the reference flow (4.25 of 17) gives half amplitude at the source.
// Distance divides that again by two at 1/0.033 ≈ 30.3 m. More flow above 17
// cannot recover the distance loss.
export const flowIntensity = (flow: number, distance: number) =>
  Math.min(1, Math.sqrt(Math.max(0, flow) / 17)) / (1 + 0.033 * distance)
export function mixResponse(s: Pickup, intensity: number) {
  const follow = waterLevel(s)
  // At 50% follow, half the gain stays fixed. Closing the water pickup sets follow
  // to zero and leaves a multiplier of 1 even in a still scene.
  return 1 - follow + follow * intensity
}
export function deckLoudness(s: Pickup & { audioLevel: number }, flow: number, distance: number, most = Infinity) {
  // At unity response the 55 setting gives 55 × 0.014 = 0.77. Sound morph divides
  // by that reference when scaling effects against the deck.
  return .014 * Math.min(s.audioLevel, most) * mixResponse(s, flowIntensity(flow, distance))
}
