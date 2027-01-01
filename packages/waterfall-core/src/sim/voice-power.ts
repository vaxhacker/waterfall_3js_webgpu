import { routedDial } from '@waterfallsim/studio/scene/macro-dials'
import type { Settings } from '@waterfallsim/studio/scene/settings'

const voices = ['audioPanFord', 'audioWf33', 'audioWf2080', 'audioLeakyPipe'] as const
export type SwitchedVoice = typeof voices[number]
export const switchedVoice = (key: string): key is SwitchedVoice => voices.some(id => id === key)

export function readStoppedVoices(value: unknown): Settings['stoppedVoices'] {
  if (value === null) return null
  if (!Array.isArray(value) || !value.length || value.length > voices.length ||
    !value.every(switchedVoice) || new Set(value).size !== value.length) throw Error('Invalid instrument power')
  return value
}

// A modulator may start at zero. Only an explicit Off parks its output.
// Keep the original route, amount and range ready for the next On.
export function voiceEnabled(s: Settings, key: SwitchedVoice) {
  return s[key] > 0 || (!s.stoppedVoices?.includes(key) && routedDial(s, key))
}

export function voicePower(s: Settings, key: SwitchedVoice, on: boolean): Partial<Settings> {
  const stopped = s.stoppedVoices
  if (on) {
    if (!stopped?.includes(key)) return {}
    const rest = stopped.filter(id => id !== key)
    return { stoppedVoices: rest.length ? rest : null }
  }
  if (!routedDial(s, key) || stopped?.includes(key)) return {}
  return { stoppedVoices: [...stopped ?? [], key] }
}
