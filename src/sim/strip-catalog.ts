export const fallsStrip = { id: 'Falls', name: 'Falls', sources: ['audioRoar', 'audioSpray', 'audioDrops'] } as const

export const noiseStrip = { id: 'NoiseMachine', name: 'Noise Machine', sources: ['audioNoiseMachine'] } as const

// Each source feeds exactly one strip. The source controls are the existing
// instruments' own macros. Changing a balance never overwrites their levels.
export const mixerBuses = [
  fallsStrip,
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
  { id: 'Infinity', name: '∞', sources: ['audioInfinity'] },
  { id: 'PanFord', name: 'PAN•FORD', sources: ['audioPanFord'] },
  { id: 'Wf2080', name: 'WF-2080', sources: ['audioWf2080'] },
  { id: 'Wf33', name: 'WF-33', sources: ['audioWf33'] },
  { id: 'LeakyPipe', name: 'LEAKYPIPE', sources: ['audioLeakyPipe'] },
  noiseStrip,
] as const
export type Strip = (typeof mixerBuses)[number]
export type Bus = Strip['id']

/** Initial balances and imported settings retain the level of the
 * pre-split channel. Once loaded each track has an independent path. */
export const splitStrips: Readonly<Partial<Record<Bus, Bus>>> = {
  Apollo: 'Field', Scripture: 'Field', Brin: 'Drone', City: 'Drone', Infinity: 'Drums',
}
