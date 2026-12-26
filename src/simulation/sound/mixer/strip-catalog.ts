/**
 * The strips of the mixer, one row for each. A new instrument goes at the end:
 * a strip's place is its track number. Then voice-rack.ts asks for its builder.
 * Nothing is imported here, since the settings and a worker load this file.
 */

// Each source feeds exactly one strip. The source controls are the existing
// instruments' own macros. Changing a balance never overwrites their levels.
// `ensemble` marks those that ensemble.ts plays. Every other row is a voice of
// the rack: it has one source, `audio` and its id, and is heard above zero.
export const mixerBuses = [
  { id: 'Falls', name: 'Falls', sources: ['audioRoar', 'audioSpray', 'audioDrops'], ensemble: true },
  { id: 'Field', name: 'Recording', sources: ['audioField'], ensemble: true },
  { id: 'Birds', name: 'Birds', sources: ['audioCalls', 'audioBirdsong', 'audioMacaw'], ensemble: true },
  { id: 'Crickets', name: 'Crickets', sources: ['audioCrickets'], ensemble: true },
  { id: 'Grains', name: 'Grains', sources: ['audioGrains'], ensemble: true },
  { id: 'Drone', name: 'Drone', sources: ['audioPad'], ensemble: true },
  { id: 'Choir', name: 'Choir', sources: ['audioChoir'], ensemble: true },
  { id: 'Bells', name: 'Bells', sources: ['audioBells', 'audioHammer'], ensemble: true },
  { id: 'Metal', name: 'Metal', sources: ['audioNoise'], ensemble: true },
  { id: 'Drums', name: 'Drums', sources: ['audioBeat', 'audioPulse'], ensemble: true },
  { id: 'Rings', name: 'Rings', sources: ['audioEuclid'], ensemble: true },
  { id: 'Chant', name: 'Chant', sources: ['audioChant'], ensemble: true },
  { id: 'Synth', name: 'Synth', sources: ['audioSynth'], ensemble: true },
  { id: 'Carrier', name: 'Carrier', sources: ['audioCarrier'], ensemble: true },
  { id: 'Fire', name: 'FireSound', sources: ['audioFlame', 'audioTimber', 'audioEmbers'], ensemble: true },
  { id: 'Steel', name: 'Steel pan', sources: ['audioSteel'] },
  { id: 'Didgeridoo', name: 'Didgeridoo', sources: ['audioDidgeridoo'] },
  { id:'Spirit',name:'SP1R1TB0X',sources:['audioSpirit'] },
  { id:'Tekher',name:'BAD MATH',sources:['audioTekher'] },
  { id:'Rainmaker',name:'Rainmaker',sources:['audioRainmaker'] },
  { id: 'Sankyoku', name: 'Sankyoku', sources: ['audioSankyoku'] },
  // Keep the existing track numbers stable for returning users.
  { id: 'Apollo', name: 'APOLLO', sources: ['audioApollo'] },
  { id: 'Scripture', name: 'SCRIPTURE', sources: ['audioScripture'] },
  { id: 'Brin', name: 'Brïn Éo', sources: ['audioBrin'] },
  { id: 'City', name: '2815', sources: ['audioCity'] },
  { id: 'Infinity', name: '∞', sources: ['audioInfinity'], ensemble: true },
  { id: 'PanFord', name: 'PAN•FORD', sources: ['audioPanFord'] },
  { id: 'Wf2080', name: 'WF-2080', sources: ['audioWf2080'] },
  { id: 'Wf33', name: 'WF-33', sources: ['audioWf33'] },
] as const
export type Strip = (typeof mixerBuses)[number]
export type Bus = Strip['id']
/** The instruments of the voice rack. */
export type VoiceId = Exclude<Strip, { ensemble: true }>['id']

/** Initial balances and imported settings retain the level of the
 * pre-split channel. Once loaded each track has an independent path. */
export const splitStrips: Readonly<Partial<Record<Bus, Bus>>> = {
  Apollo: 'Field', Scripture: 'Field', Brin: 'Drone', City: 'Drone', Infinity: 'Drums',
}
