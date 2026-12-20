import { shots } from './shot'
import { preset, presets } from './settings'
import type { Tour } from './tours'

/** A normal library tour. Its first cue is the opening scene, so taking
 * over the clock after the first frame needs no restart or extra render. */
export const introduction: Tour = {
  name: 'In One Breath',
  loop: true,
  cues: [
    {
      scene: 'Hidden Sanctuary',
      hold: 6,
      mode: 'Match',
      out: 1.15,
      in: 1.2,
      matchFrom: 1,
      matchTo: 1,
      matchY: 27,
      matchBlend: 4,
      matchLimit: 34,
      shot: { ...shots['Slow push'], push: 10, yaw: 4, finish: 92 },
    },
    {
      scene: 'Blue Until Morning',
      hold: 5.4,
      mode: 'Match',
      out: 1.55,
      in: 1.35,
      matchFrom: 1,
      matchTo: 1,
      matchY: 31,
      matchBlend: 34,
      matchZoom: 42,
      shot: { ...shots['Slow push'], push: 14, yaw: -5 },
    },
    {
      scene: 'Pocketful of Sun',
      hold: 5,
      mode: 'Cascade morph',
      out: 1.3,
      in: 1.6,
      warp: 15,
      feather: 82,
      swirl: 4,
      stagger: 23,
      shot: { ...shots['Pool skim'], push: 22, strength: 43 },
    },
    {
      scene: 'Plum Receiver',
      hold: 6,
      mode: 'Soft morph',
      out: 1.5,
      in: 1.6,
      warp: 5,
      feather: 98,
      shot: { ...shots['Slow push'], push: 15, yaw: 6 },
    },
    {
      scene: 'Maple After Rain',
      settings: { ...preset(presets.findIndex(p => p.name === 'Maple After Rain')), audioEqTrim: 4.6 },
      hold: 6.3,
      mode: 'Soft morph',
      out: 1.5,
      in: 1.45,
      warp: 0,
      feather: 100,
      shot: { ...shots['Pull back'], push: -25, tilt: 2 },
    },
    {
      scene: 'Milkweed at Noon',
      hold: 6,
      mode: 'Match',
      out: 1.3,
      in: 1.35,
      matchFrom: 2,
      matchTo: 2,
      matchY: 50,
      matchBlend: 52,
      shot: { ...shots['Slow push'], push: 13, yaw: -7 },
    },
  ],
}
export const welcomeKey = 'cascade.welcome.v1'
const savedKeys = ['cascade.device.v1', 'cascade.tours.v1', 'cascade.pins.v1', 'cascade.scene-stars.v1']

/** Call once on first successful paint. Never keep trying to play an
 * introduction when persistence is denied. No tracking beyond a local bit. */
export function takeFirstVisit(
  url: URL,
  skip: boolean,
  storage: () => Pick<Storage, 'getItem' | 'setItem'> = () => localStorage,
) {
  try {
    const profile = storage()
    if (profile.getItem(welcomeKey) !== null) return false
    profile.setItem(welcomeKey, 'seen')
    return (
      !skip &&
      !url.hash &&
      !url.searchParams.has('lite') &&
      !url.searchParams.has('cascade-update') &&
      !savedKeys.some((k) => profile.getItem(k) !== null)
    )
  } catch {
    return false
  }
}
