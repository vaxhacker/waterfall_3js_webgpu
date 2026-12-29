import { type Bus, busAudible, mixKey } from '@waterfallsim/studio/scene/mixer'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { outputPath } from '@waterfallsim/studio/ui/channel-status'

/** A muted listener can still turn a playing instrument off. */
export function stripStatus(s: Settings, running: boolean, bus: Bus, name: string) {
  if (!running) return 'Audio off or paused'
  if (s[mixKey(bus, 'Mute')] >= .5) return name + ' muted'
  if (!busAudible(s, bus)) return 'Another strip soloed'
  return outputPath(s, bus).blocked
}

// Explicit channel audition for SDK callers. Instrument power only
// reports the status above and leaves these controls with the mixer.
export function openStrip(s: Settings, bus: Bus): Partial<Settings> {
  const mute = mixKey(bus, 'Mute')
  const solo = mixKey(bus, 'Solo')
  const dry = mixKey(bus, 'Dry')
  return {
    ...(s[mute] ? { [mute]: 0 } : {}),
    // With another strip on Solo, join it.
    ...(busAudible({ ...s, [mute]: 0 }, bus) ? {} : { [solo]: 1 }),
    ...(s[dry] > -60 ? {} : { [dry]: 0 }),
    ...(Math.max(s.audioTapeASolo, s.audioTapeBSolo) >= 0.5 ? { audioTapeASolo: 0, audioTapeBSolo: 0 } : {}),
  }
}
