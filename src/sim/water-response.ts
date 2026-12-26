/** Old scenes used one depth for both routes. A negative tone value
 * inherits that depth, including automation, until the first edit. */
type Routes = {
  audioResponse: number
  audioWaterTone?: number
  audioWaterMuteLevel?: number
  audioWaterMuteTone?: number
}
export const waterLevel = (s: Routes) => (s.audioWaterMuteLevel ?? 0) >= .5 ? 0 : s.audioResponse / 100
export const toneAmount = (s: Routes) =>
  s.audioWaterTone === undefined || s.audioWaterTone < 0 ? s.audioResponse : s.audioWaterTone
export const waterTone = (s: Routes) => (s.audioWaterMuteTone ?? 0) >= .5 ? 0 : toneAmount(s) / 100
