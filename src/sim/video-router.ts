import { draftFrame } from './frames'
import { displayActive, displayPower } from './philter'
import { rackActive, rackPerformance } from './video-rack'
import { videoEffectsActive, videoEffectDials } from './video-effects'
import type { Settings } from './settings'

export const pickupNames = ['Rack', 'Bash', 'Camera'] as const
export const strips = ['Bash', 'Rack', 'Dub', 'Filter', 'FX'] as const
export type Strip = typeof strips[number]

/** The bypasses are audition switches. Never write a bypassed frame back to
 * the scene or zero the feedback and tape settings in the editor. */
export function routedPicture(s: Settings) {
  if (s.routerBypass < .5 && s.routerMute < .5 && s.routerFxMute < .5) return s
  const frame = draftFrame(s)
  const bypass = s.routerBypass >= .5
  if (bypass) frame.bashBypass = frame.rackBypass = frame.philterBypass = true
  if (bypass || s.routerMute >= .5) frame.dubMix = 0
  if (bypass || s.routerFxMute >= .5) Object.assign(frame, videoEffectDials.defaults)
  return frame
}

export function inCircuit(s: Settings, strip: Strip) {
  switch (strip) {
    case 'Bash': return !s.bashBypass && s.glitch > 0
    case 'Rack': return rackActive(s)
    case 'Dub': return s.routerMute < .5 && s.dubMix > 0
    case 'Filter': return displayActive(s)
    case 'FX': return s.routerFxMute < .5 && videoEffectsActive(s)
  }
}

/** Give a clean scene a visible change when a strip is enabled. Retain any
 * programmed effect already on the strip. */
export function patchStrip(s: Settings, strip: Strip, on = !inCircuit(s, strip)): Partial<Settings> {
  switch (strip) {
    case 'Bash': return { bashBypass: !on, ...(on && !s.glitch && { glitch: .42 }) }
    case 'Rack': {
      if (!on) return { rackBypass: true }
      const frame = Object.assign(draftFrame(s), { rackBypass: false, rackMix: s.rackMix || 60 })
      return rackActive(frame) ? { rackBypass: false, rackMix: frame.rackMix } : rackPerformance(0, s)
    }
    case 'Dub': return { routerMute: +!on, ...(on && !s.dubMix && { dubMix: 60 }) }
    case 'Filter': return { ...displayPower(s, on), ...(on && !s.filterMix && { filterMix: 1 }) }
    case 'FX': return { routerFxMute: +!on, ...(on && !videoEffectsActive(s) && { vtFeedback: 72 }) }
  }
}
