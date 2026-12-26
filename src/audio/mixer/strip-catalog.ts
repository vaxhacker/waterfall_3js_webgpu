import { voiceStrip } from '../instruments/registry'

// Each source feeds exactly one strip. The source controls are the existing
// instruments' own macros. Changing a balance never overwrites their levels.
export const mixerBuses = [
  { id: 'Falls', name: 'Falls', sources: ['audioRoar', 'audioSpray', 'audioDrops'] },
  { id: 'Field', name: 'Recording', sources: ['audioField'] },
  { id: 'Birds', name: 'Birds', sources: ['audioCalls', 'audioBirdsong', 'audioMacaw'] },
  { id: 'Crickets', name: 'Crickets', sources: ['audioCrickets'] },
  { id: 'Grains', name: 'Grains', sources: ['audioGrains'] },
  { id: 'Drone', name: 'Drone', sources: ['audioPad'] },
  { id: 'Choir', name: 'Choir', sources: ['audioChoir'] },
  { id: 'Bells', name: 'Bells', sources: ['audioBells', 'audioHammer'] },
  { id: 'Metal', name: 'Metal', sources: ['audioNoise'] },
  { id: 'Drums', name: 'Drums', sources: ['audioBeat', 'audioPulse'] },
  { id: 'Rings', name: 'Rings', sources: ['audioEuclid'] },
  { id: 'Chant', name: 'Chant', sources: ['audioChant'] },
  { id: 'Synth', name: 'Synth', sources: ['audioSynth'] },
  { id: 'Carrier', name: 'Carrier', sources: ['audioCarrier'] },
  { id: 'Fire', name: 'FireSound', sources: ['audioFlame', 'audioTimber', 'audioEmbers'] },
  voiceStrip('Steel'),
  voiceStrip('Didgeridoo'),
  voiceStrip('Spirit'),
  voiceStrip('Tekher'),
  voiceStrip('Rainmaker'),
  voiceStrip('Sankyoku'),
  // Keep the existing track numbers stable for returning users.
  voiceStrip('Apollo'),
  voiceStrip('Scripture'),
  voiceStrip('Brin'),
  voiceStrip('City'),
  { id: 'Infinity', name: '∞', sources: ['audioInfinity'] },
  voiceStrip('PanFord'),
  voiceStrip('Wf2080'),
  voiceStrip('Wf33'),
] as const
export type Strip = (typeof mixerBuses)[number]
export type Bus = Strip['id']

/** Initial balances and imported settings retain the level of the
 * pre-split channel. Once loaded each track has an independent path. */
export const splitStrips: Readonly<Partial<Record<Bus, Bus>>> = {
  Apollo: 'Field', Scripture: 'Field', Brin: 'Drone', City: 'Drone', Infinity: 'Drums',
}
