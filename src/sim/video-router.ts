import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { dub, keysOf, router, switcher } from '@waterfallsim/studio/scene/picture-devices'
import { readBank } from '@waterfallsim/studio/scene/router-bank'
import { displayActive, displayPower, philterKeys } from '@waterfallsim/studio/scene/philter'
import { rackActive, rackPerformance, rackKeys } from '@waterfallsim/studio/scene/video-rack'
import { videoEffectsActive, videoEffectDials } from '@waterfallsim/studio/scene/video-effects'
import type { Settings } from '@waterfallsim/studio/scene/settings'

export const sources = ['Camera', 'Bash', 'Rack', 'Dub', 'Filter', 'FX'] as const
// The first three saved tape codes predate the matrix.
export const tapeCodes = [2,1,0,3,4,5] as const
export const tapeStage = (s: Settings) => tapeCodes[Math.round(s.routerSource)]!
export const routeKeys = [...keysOf(router), ...keysOf(switcher)]
export const memoryKeys = new Set<keyof Settings>([
  ...routeKeys.filter(key => key !== 'routerRecall'), ...keysOf(dub), ...philterKeys,
  ...rackKeys, ...keysOf(videoEffectDials), 'glitch', 'bashBypass', 'glitchSeed', 'scramble', 'tear',
  'split', 'blockLoss', 'bashJitter', 'bashHeight', 'bashTrail', 'bashWidth', 'bashBits', 'bashFlip',
  'bashSort', 'bashBus', 'bashPlane', 'bashDither', 'bashHold', 'bashMosh',
])

export function storeSetup(s: Settings, slot: number) {
  const bank = readBank(s.routerBank).slice()
  bank[slot - 1] = Object.fromEntries(Array.from(memoryKeys, key => [key, s[key]]))
  return JSON.stringify(bank)
}

export function recallSetup(s: Settings, slot = s.routerRecall) {
  return slot ? readBank(s.routerBank)[Math.round(slot) - 1] : undefined
}

export function onPanel(s: Settings) {
  const patch = recallSetup(s)
  return patch ? Object.assign(draftFrame(s), patch) : s
}

export const takePreview = (s: Settings) => ({
  routerProgram: Math.round(s.routerPreview), routerPreview: Math.round(s.routerProgram), routerLever: 0,
})

export function videoRoute(s: Settings) {
  const bypass = s.routerBypass >= .5
  return {
    program: bypass ? 5 : Math.round(s.routerProgram),
    preview: Math.round(s.routerPreview),
    mix: bypass ? 0 : s.routerLever / 100,
    fx: bypass ? 4 : Math.round(s.routerEffects),
    record: Math.round(s.routerRecord),
    tape: tapeStage(s),
  }
}
export type VideoRoute = ReturnType<typeof videoRoute>
export const strips = ['Bash', 'Rack', 'Dub', 'Filter', 'FX'] as const
export type Strip = typeof strips[number]

/** The bypasses are audition switches. Never write a bypassed frame back to
 * the scene or zero the feedback and tape settings in the editor. */
export function routedPicture(input: Settings) {
  const s = onPanel(input)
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
