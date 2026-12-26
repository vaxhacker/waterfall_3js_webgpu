/** Old scenes used one depth for both routes. A negative tone value
 * inherits that depth, including automation, until the first edit. */
type Routes = {
  audioResponse: number
  audioWaterTone?: number
  audioWaterMuteTone?: number
}
export const toneAmount = (s: Routes) =>
  s.audioWaterTone === undefined || s.audioWaterTone < 0 ? s.audioResponse : s.audioWaterTone
export const waterTone = (s: Routes) => (s.audioWaterMuteTone ?? 0) >= .5 ? 0 : toneAmount(s) / 100
