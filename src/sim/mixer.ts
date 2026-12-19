import type { audioNodes } from './audio-nodes'

// Each source feeds exactly one strip. The source controls are the existing
// instruments' own macros. Changing a balance never overwrites their levels.
export const mixerBuses = [
  { id: 'Falls', name: 'Falls', sources: ['audioRoar', 'audioSpray', 'audioDrops'] },
  { id: 'Field', name: 'Recording', sources: ['audioField'] },
  { id: 'Birds', name: 'Birds', sources: ['audioCalls', 'audioMacaw'] },
  { id: 'Grains', name: 'Grains', sources: ['audioGrains'] },
  { id: 'Drone', name: 'Drone', sources: ['audioPad'] },
  { id: 'Choir', name: 'Choir', sources: ['audioChoir'] },
  { id: 'Bells', name: 'Bells', sources: ['audioBells'] },
  { id: 'Metal', name: 'Metal', sources: ['audioNoise'] },
  { id: 'Drums', name: 'Drums', sources: ['audioBeat', 'audioPulse'] },
  { id: 'Rings', name: 'Rings', sources: ['audioEuclid'] },
  { id: 'Chant', name: 'Chant', sources: ['audioChant'] },
  { id: 'Synth', name: 'Synth', sources: ['audioSynth'] },
  { id: 'Carrier', name: 'Carrier', sources: ['audioCarrier'] },
] as const
export type Strip = (typeof mixerBuses)[number]
export type Bus = Strip['id']
export type MeterId = Bus | 'Master'
export type MeterReader = (id: MeterId) => readonly [number, number]

const fields = {
  Dry: [
    'Dry gain',
    -60,
    6,
    0.1,
    'dB',
    'Set the direct level. Zero dB is unity and −60 dB turns the dry path off.',
  ],
  Pan: [
    'Pan',
    -100,
    100,
    1,
    '%',
    'Balance the stereo field on both paths. Negative values move the sound left.',
  ],
  Room: [
    'Room send',
    -60,
    6,
    0.1,
    'dB',
    'Send this channel to the room independently of dry gain. −60 dB shuts off the send.',
  ],
  Mute: ['Mute', 0, 1, 1, '', 'One mutes the dry signal and room send, even when this strip is soloed.'],
  Solo: ['Solo', 0, 1, 1, '', 'One solos this channel. Multiple solos play together.'],
} as const
type Dial = keyof typeof fields
type MixerKey = `audioMix${Bus}${Dial}`
type MixerSettings = Record<MixerKey, number>
export const mixKey = (id: Bus, field: Dial): MixerKey => `audioMix${id}${field}`
export const mixerDefaults = {} as MixerSettings
export const mixerControls = {} as Record<MixerKey, readonly [string, number, number, number, string]>
export const mixerAdvice = {} as Record<MixerKey, string>
for (const { id, name } of mixerBuses) {
  for (const dial of Object.keys(fields) as Dial[]) {
    const key = mixKey(id, dial)
    const [label, lo, hi, step, unit, tip] = fields[dial]
    mixerDefaults[key] = 0
    mixerControls[key] = [name + ' · ' + label, lo, hi, step, unit]
    mixerAdvice[key] = tip
  }
}
export const mixerKeys = Object.keys(mixerDefaults) as MixerKey[]

export function clearSwitches(field: 'Mute' | 'Solo') {
  const patch: Partial<MixerSettings> = {}
  for (const { id } of mixerBuses) patch[mixKey(id, field)] = 0
  return patch
}

export function resetStrip(id: Bus) {
  const patch: Partial<MixerSettings> = {}
  for (const dial of Object.keys(fields) as Dial[]) patch[mixKey(id, dial)] = 0
  return patch
}

// Balances set all thirty faders and panners. Keep the engineer's mutes,
// solos, instrument patches, master level, room algorithm and EQ untouched.
type Balance = readonly [dry: number, pan: number, room: number]
function blend(values: Partial<Record<Bus, Balance>>) {
  const patch: Partial<MixerSettings> = {}
  for (const { id } of mixerBuses) {
    const [dry, pan, room] = values[id] ?? [0, 0, 0]
    patch[mixKey(id, 'Dry')] = dry
    patch[mixKey(id, 'Pan')] = pan
    patch[mixKey(id, 'Room')] = room
  }
  return patch
}
export const mixerPresets = {
  Unity: blend({}),
  'Near bank': blend({
    Falls: [-6, 21, -8],
    Field: [1.5, -24, -5],
    Birds: [1.2, -14, 1],
    Grains: [-4, 12, -2],
    Drone: [-6, 0, -4],
    Choir: [-8, 12, -1],
    Bells: [-7, -7, -3],
    Metal: [-10, 28, -8],
    Drums: [-9, 0, -8],
    Rings: [-8, -12, -8],
    Chant: [-6, 15, -2],
    Synth: [-6, 0, -4],
    Carrier: [-3, 0, -4],
  }),
  'Wide valley': blend({
    Falls: [-2, -42, 1],
    Field: [-2, 48, 1],
    Birds: [0, -24, 2],
    Grains: [-4, 29, 2],
    Drone: [-3, -26, 0],
    Choir: [-2, 25, 2],
    Bells: [-2, -46, 0],
    Metal: [-8, 44, -2],
    Drums: [-3, 0, -5],
    Rings: [-3, 18, -3],
    Chant: [0, -14, 1],
    Synth: [-1, 9, 0],
    Carrier: [-1, 0, 1],
  }),
  'Night voices': blend({
    Falls: [-12, 9, -10],
    Field: [-8, -9, -7],
    Birds: [-4, 14, -1],
    Grains: [-6, -31, 0],
    Drone: [0, 5, 0],
    Choir: [2, -9, 2],
    Bells: [-2, 24, 1],
    Metal: [-12, -14, -7],
    Drums: [-13, 0, -10],
    Rings: [-9, 5, -4],
    Chant: [1, 0, 2],
    Synth: [-6, -8, -4],
    Carrier: [-4, 0, -1],
  }),
  'Dry kit': blend({
    Falls: [-9, -7, -9],
    Field: [-7, 12, -6],
    Birds: [-8, 0, -8],
    Grains: [-4, 18, -5],
    Drone: [-4, 0, -3],
    Choir: [-6, 0, -3],
    Bells: [-2, 17, -10],
    Metal: [-3, -12, -6],
    Drums: [1, 0, -60],
    Rings: [1, 0, -60],
    Chant: [-5, -8, -3],
    Synth: [0, 0, -16],
    Carrier: [-7, 0, -6],
  }),
  'Ghost dub': blend({
    Falls: [-9, 0, -6],
    Field: [-7, 17, -5],
    Birds: [-60, 8, 1],
    Grains: [-60, -17, 3],
    Drone: [-4, 0, -7],
    Choir: [-60, -15, 2],
    Bells: [-14, 30, 3],
    Metal: [-20, -22, -4],
    Drums: [0, 0, -12],
    Rings: [-3, 21, 1],
    Chant: [-12, -17, 1],
    Synth: [0, 0, -4],
    Carrier: [-8, 0, 1],
  }),
}

export const anySolo = (s: MixerSettings) => mixerBuses.some(({ id }) => s[mixKey(id, 'Solo')] >= 0.5)
export const busAudible = (s: MixerSettings, id: Bus, solo = anySolo(s)) =>
  s[mixKey(id, 'Mute')] < 0.5 && (!solo || s[mixKey(id, 'Solo')] >= 0.5)

export const busGain = (db: number) => (db <= -60 ? 0 : 10 ** (db / 20))
export const noSignal = [0, 0] as const

// AnalyserNode downmixes stereo. Split first, then read one peak per ear
// from the same short window. No media capture, analyser-to-speaker route
// or per-frame sample allocation. Install the taps only on first inspection.
function peakReader(ctx: BaseAudioContext, tap: AudioNode) {
  const splitter = ctx.createChannelSplitter(2)
  tap.connect(splitter)
  const meters = [0, 1].map((i) => {
    const meter = ctx.createAnalyser()
    meter.fftSize = ctx.sampleRate > 60000 ? 4096 : 2048
    splitter.connect(meter, i)
    return meter
  })
  const samples = new Float32Array(meters[0]!.fftSize)
  const levels: [number, number] = [0, 0]
  return () => {
    for (let ear = 0; ear < 2; ear++) {
      meters[ear]!.getFloatTimeDomainData(samples)
      let peak = 0
      for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]!))
      levels[ear] = peak
    }
    return levels
  }
}

export function createMixer(
  nodes: ReturnType<typeof audioNodes>,
  direct: AudioNode,
  room: AudioNode,
  master: AudioNode,
) {
  const { ctx, gain, set, pan } = nodes
  const inputs = {} as Record<Bus, GainNode>
  const taps = { Master: master } as Record<MeterId, AudioNode>
  const readers = new Map<MeterId, ReturnType<typeof peakReader>>()
  const meterLevels: MeterReader = (id) => {
    let read = readers.get(id)
    if (!read) {
      read = peakReader(ctx, taps[id])
      readers.set(id, read)
    }
    return read()
  }

  const strips = mixerBuses.map(({ id }) => {
    const entry = gain(1)
    // The previous master upmixed mono voices to both ears at full level.
    // Keep that behaviour at centre pan, including a solo mono instrument.
    entry.channelCountMode = 'explicit'
    entry.channelCount = 2
    inputs[id] = entry
    const balance = pan(0)
    entry.connect(balance)
    const dry = gain(1),
      send = gain(1)
    balance.connect(dry).connect(direct)
    balance.connect(send).connect(room)
    taps[id] = dry
    return {
      id,
      dry: dry.gain,
      send: send.gain,
      pan: balance.pan,
      dryKey: mixKey(id, 'Dry'),
      roomKey: mixKey(id, 'Room'),
      panKey: mixKey(id, 'Pan'),
    }
  })
  let first = true
  function adjust(param: AudioParam, value: number) {
    if (first) param.value = value
    else set(param, value, 0.009)
  }
  function update(s: MixerSettings) {
    const solo = anySolo(s)
    for (const strip of strips) {
      const open = busAudible(s, strip.id, solo)
      adjust(strip.dry, open ? busGain(s[strip.dryKey]) : 0)
      adjust(strip.send, open ? busGain(s[strip.roomKey]) : 0)
      adjust(strip.pan, s[strip.panKey] / 100)
    }
    first = false
  }
  return { inputs, update, meterLevels }
}
