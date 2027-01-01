import { availableEffects } from '@waterfallsim/studio/scene/effect-chains'
import { channelIds, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixerBuses } from '@waterfallsim/studio/scene/strip-catalog'
import type { SoundScene } from '@waterfallsim/studio/scene/soundscape'

const tracks: readonly TrackId[] = ['Master', ...channelIds]

/** Only known device names and controls. Never retain a live settings object,
 * sample, user text or recording in the diagnostic history. */
export function debugChains(chains: SoundScene['effectChains']) {
  if (!chains) return
  return Object.fromEntries(tracks.flatMap(id => {
    const order = chains[id]
    return order ? [[id, order.filter(effect => availableEffects(id).includes(effect))]] : []
  }))
}

export function debugSound(scene: SoundScene) {
  const sources: Record<string, number> = {}
  const muted: string[] = [], solo: string[] = []
  for (const strip of mixerBuses) {
    for (const key of strip.sources) if (scene[key] > 0) sources[key] = scene[key]
    if (scene[`audioMix${strip.id}Mute`] >= .5) muted.push(strip.id)
    if (scene[`audioMix${strip.id}Solo`] >= .5) solo.push(strip.id)
  }
  return { level: scene.audioLevel, sources, muted, solo, effects: debugChains(scene.effectChains) }
}
