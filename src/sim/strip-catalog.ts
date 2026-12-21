// Each source feeds exactly one strip. The source controls are the existing
// instruments' own macros. Changing a balance never overwrites their levels.
export const mixerBuses = [
  { id: 'Falls', name: 'Falls', sources: ['audioRoar', 'audioSpray', 'audioDrops'] },
  { id: 'Field', name: 'Recording', sources: ['audioField', 'audioApollo', 'audioScripture'] },
  { id: 'Birds', name: 'Birds', sources: ['audioCalls', 'audioBirdsong', 'audioMacaw'] },
  { id: 'Crickets', name: 'Crickets', sources: ['audioCrickets'] },
  { id: 'Grains', name: 'Grains', sources: ['audioGrains'] },
  { id: 'Drone', name: 'Drone', sources: ['audioPad', 'audioBrin', 'audioCity'] },
  { id: 'Choir', name: 'Choir', sources: ['audioChoir'] },
  { id: 'Bells', name: 'Bells', sources: ['audioBells', 'audioHammer'] },
  { id: 'Metal', name: 'Metal', sources: ['audioNoise'] },
  { id: 'Drums', name: 'Drums', sources: ['audioBeat', 'audioPulse', 'audioInfinity'] },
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
] as const
export type Strip = (typeof mixerBuses)[number]
export type Bus = Strip['id']
