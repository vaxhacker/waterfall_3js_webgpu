import { svg } from 'lit'
import type { TapReading } from '@waterfallsim/studio/scene/multitap'

// The two scopes have different scales and origins. Only move the line
// when the existing visible meter reads audio time. A paused clock holds it.
export const pingLine = svg`<rect class="ping-line" x="-8" width="2" height="100%" fill="#fff" opacity=".85"/>`

export function showPing(line: Element | null, x: number, width: number) {
  if (!line) return
  const next = x >= 0 && x <= width ? String(Math.round(x)) : '-8'
  if (line.getAttribute('x') !== next) line.setAttribute('x', next)
}

export function tapWarning(reading?: TapReading) {
  if (reading?.state === 'unavailable') return 'AudioWorklet unavailable'
  if (reading?.state === 'loading') return 'Loading taps…'
  return (reading?.peaks[16] ?? 0) > 1 ? 'Over 0 dB · Lower tap levels' : ''
}
