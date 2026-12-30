import type { TapReading } from '@waterfallsim/studio/scene/multitap'

export function tapWarning(reading?: TapReading) {
  if (reading?.state === 'unavailable') return 'AudioWorklet unavailable'
  if (reading?.state === 'loading') return 'Loading taps…'
  return (reading?.peaks[16] ?? 0) > 1 ? 'Over 0 dB · Lower tap levels' : ''
}
