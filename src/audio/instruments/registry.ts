/** Stable voice IDs double as bus IDs. Keep factories and UI out of this data
 * so the settings catalog can load before a deck or editor exists. */
export const voiceNames = {
  Steel: 'Steel pan',
  Didgeridoo: 'Didgeridoo',
  Spirit: 'SP1R1TB0X',
  Tekher: 'BAD MATH',
  Rainmaker: 'Rainmaker',
  Sankyoku: 'Sankyoku',
  Apollo: 'APOLLO',
  Scripture: 'SCRIPTURE',
  Brin: 'Brïn Éo',
  City: '2815',
  PanFord: 'PAN•FORD',
  Wf2080: 'WF-2080',
  Wf33: 'WF-33',
} as const

export type VoiceId = keyof typeof voiceNames
export const voiceLevel = <Id extends VoiceId>(id: Id) => `audio${id}` as const

export function voiceStrip<Id extends VoiceId>(id: Id) {
  return { id, name: voiceNames[id], sources: [voiceLevel(id)] } as const
}
