import { type VoiceId, voiceNames } from '../audio/instruments/registry'

/** Only a voice owns both its strip and the matching performance endpoint. */
export function voiceSpec<Id extends VoiceId>(id: Id) {
  return { title: voiceNames[id], group: 'Sound', bus: id, voice: id } as const
}
