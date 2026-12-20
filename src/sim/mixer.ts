import { type audioNodes, stereoAnalysers } from './audio-nodes'
import type { TonePoint } from './equalizer'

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
  { id: 'Bells', name: 'Bells', sources: ['audioBells'] },
  { id: 'Metal', name: 'Metal', sources: ['audioNoise'] },
  { id: 'Drums', name: 'Drums', sources: ['audioBeat', 'audioPulse'] },
  { id: 'Rings', name: 'Rings', sources: ['audioEuclid'] },
  { id: 'Chant', name: 'Chant', sources: ['audioChant'] },
  { id: 'Synth', name: 'Synth', sources: ['audioSynth'] },
  { id: 'Carrier', name: 'Carrier', sources: ['audioCarrier'] },
  { id: 'Fire', name: 'Fire', sources: ['audioFlame', 'audioTimber', 'audioEmbers'] },
] as const
export type Strip = (typeof mixerBuses)[number]
export type Bus = Strip['id']
export type MeterId = Bus | 'Master'
export type MeterReader = (id: MeterId) => readonly [number, number]

export type SpectrumReader = (id: MeterId, bins: Float32Array) => boolean

export const channelBands = [
  { name: 'Bass', type: 'lowshelf', hz: 110 },
  { name: 'Mid', type: 'peaking', hz: 900 },
  { name: 'Air', type: 'highshelf', hz: 6200 },
] as const
const toneFields = {
  Bass: [
    'Bass gain',
    -18,
    18,
    0.1,
    'dB',
    'Boost or cut the bass in both the direct sound and the room send.',
  ],
  BassHz: ['Bass frequency', 20, 20000, 1, 'Hz', 'Bass gain affects frequencies below this point.'],
  Mid: ['Mid gain', -18, 18, 0.1, 'dB', 'Boost or cut the range around Mid frequency.'],
  MidHz: ['Mid frequency', 20, 20000, 1, 'Hz', 'Choose the center of the range affected by Mid gain.'],
  MidQ: ['Mid Q', 0.2, 12, 0.01, '', 'Raise Q to focus on a narrow range. Lower it for a broader change.'],
  Air: ['Air gain', -18, 18, 0.1, 'dB', 'Boost or cut the highest frequencies to brighten or soften this channel.'],
  AirHz: ['Air frequency', 20, 20000, 1, 'Hz', 'Air gain affects frequencies above this point.'],
  Bypass: [
    'EQ bypass',
    0,
    1,
    1,
    '',
    'Set to 1 to hear this channel without EQ. Return to 0 to hear your EQ settings again.',
  ],
} as const
const toneInitial = { Bass: 0, BassHz: 110, Mid: 0, MidHz: 900, MidQ: 0.9, Air: 0, AirHz: 6200, Bypass: 0 }
const fields = {
  ...toneFields,
  Dry: [
    'Dry gain',
    -60,
    6,
    0.1,
    'dB',
    'Set the direct sound. 0 dB keeps the source level. −60 dB turns it off without changing the room send.',
  ],
  Pan: [
    'Pan',
    -100,
    100,
    1,
    '%',
    'Move both the direct sound and room send left or right. Negative values move left.',
  ],
  Room: [
    'Room send',
    -60,
    6,
    0.1,
    'dB',
    'Send this channel to reverb independently of dry gain. −60 dB shuts off the send.',
  ],
  Mute: ['Mute', 0, 1, 1, '', 'Set to 1 to silence this channel and its room send, even during a solo.'],
  Solo: ['Solo', 0, 1, 1, '', 'Set to 1 to hear this channel alongside other solos. Muted channels stay silent.'],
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
    mixerDefaults[key] = toneInitial[dial as keyof typeof toneInitial] ?? 0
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
  for (const dial of Object.keys(fields) as Dial[]) patch[mixKey(id, dial)] = mixerDefaults[mixKey(id, dial)]
  return patch
}

export function resetTone(id: Bus) {
  const patch: Partial<MixerSettings> = {}
  for (const field of Object.keys(toneFields) as (keyof typeof toneFields)[]) {
    patch[mixKey(id, field)] = toneInitial[field]
  }
  return patch
}

export function channelPoints(s: MixerSettings, id: Bus): TonePoint[] {
  return channelBands.map(({ type, name }) => ({
    label: name,
    type,
    hz: s[mixKey(id, `${name}Hz`)],
    gain: s[mixKey(id, name)],
    q: s[mixKey(id, 'MidQ')],
  }))
}

// Balances set all channel faders and panners. Keep the engineer's mutes,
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
    Fire: [-1, 18, -4],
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
    Fire: [-3, 16, -1],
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
    Fire: [-6, -13, -7],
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
    Fire: [-9, 0, -10],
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
    Fire: [-10, -16, 0],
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
// Monitoring is transient. It follows live level and mute automation without
// changing the saved solo group or the placement of any source.
export const busAudible = (s: MixerSettings, id: Bus, solo = anySolo(s), monitor?: Bus) =>
  s[mixKey(id, 'Mute')] < 0.5 && (monitor ? monitor === id : !solo || s[mixKey(id, 'Solo')] >= 0.5)

export const busGain = (db: number) => (db <= -60 ? 0 : 10 ** (db / 20))
export const noSignal = [0, 0] as const

// Install the taps only on first inspection. Read one peak per ear without
// per-frame sample allocation or a connection to the output.
export function peakReader(ctx: BaseAudioContext, tap: AudioNode) {
  const { meters, samples, start } = stereoAnalysers(ctx, tap)
  const levels: [number, number] = [0, 0]
  function peaks() {
    for (let ear = 0; ear < 2; ear++) {
      meters[ear]!.getFloatTimeDomainData(samples)
      let peak = 0
      for (let i = start; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]!))
      levels[ear] = peak
    }
    return levels
  }
  // Stereo peak hold for each logarithmic interval. Reading the two ears
  // separately keeps antiphase material visible. Only open EQs request FFTs.
  function spectrum(bins: Float32Array) {
    bins.fill(0)
    const k = samples.length / ctx.sampleRate
    for (const analyser of meters) {
      analyser.getFloatFrequencyData(samples)
      for (let i = 0; i < bins.length; i++) {
        const first = Math.max(1, Math.round(k * 20 * 1000 ** (i / bins.length)))
        const last = Math.min(
          analyser.frequencyBinCount,
          Math.max(first + 1, Math.round(k * 20 * 1000 ** ((i + 1) / bins.length))),
        )
        let db = -84
        for (let j = first; j < last; j++) db = Math.max(db, samples[j]!)
        bins[i] = Math.max(bins[i]!, Math.min(1, (db + 84) / 84))
      }
    }
    return true
  }
  return { peaks, spectrum }
}

function channelTone(nodes: ReturnType<typeof audioNodes>, input: AudioNode, output: AudioNode, id: Bus) {
  const { ctx, filter, set } = nodes
  const bands = channelBands.map(({ name, type }) => ({
    type,
    gain: mixKey(id, name),
    hz: mixKey(id, `${name}Hz`),
  }))
  const bypass = mixKey(id, 'Bypass'),
    width = mixKey(id, 'MidQ')
  let stages: BiquadFilterNode[] | undefined
  input.connect(output)
  // Keep unused strips direct. Install a chain once, then automate gain
  // back to 0 dB for a click-free flat response on bypass.
  return (s: MixerSettings, first: boolean) => {
    const off = s[bypass] >= 0.5
    if (!stages) {
      if (off || !bands.some((b) => s[b.gain] !== 0)) return
      input.disconnect(output)
      stages = bands.map((b) => filter(b.type, Math.min(ctx.sampleRate * 0.49, s[b.hz])))
      let tap = input
      for (const stage of stages) tap = tap.connect(stage)
      tap.connect(output)
    }
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i]!,
        stage = stages[i]!
      const db = off ? 0 : s[b.gain],
        hz = Math.min(ctx.sampleRate * 0.49, s[b.hz])
      if (first) {
        stage.frequency.value = hz
        stage.gain.value = db
        if (b.type === 'peaking') stage.Q.value = s[width]
      } else {
        set(stage.frequency, hz, 0.018)
        set(stage.gain, db, 0.018)
        if (b.type === 'peaking') set(stage.Q, s[width], 0.018)
      }
    }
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
  function readerFor(id: MeterId) {
    let read = readers.get(id)
    if (!read) {
      read = peakReader(ctx, taps[id])
      readers.set(id, read)
    }
    return read
  }
  const meterLevels: MeterReader = (id) => readerFor(id).peaks()
  const spectrum: SpectrumReader = (id, values) => readerFor(id).spectrum(values)

  const strips = mixerBuses.map(({ id }) => {
    const entry = gain(1)
    // The previous master upmixed mono voices to both ears at full level.
    // Keep that behaviour at centre pan, including a solo mono instrument.
    entry.channelCountMode = 'explicit'
    entry.channelCount = 2
    inputs[id] = entry
    const balance = pan(0)
    const updateTone = channelTone(nodes, entry, balance, id)
    const dry = gain(1),
      send = gain(1)
    balance.connect(dry).connect(direct)
    balance.connect(send).connect(room)
    taps[id] = dry
    return {
      id,
      updateTone,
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
  let only: Bus | undefined
  let latest: MixerSettings | undefined
  function monitor(id?: Bus) {
    if (only === id) return
    only = id
    // Respond even if the next graphics frame is still being rendered.
    if (latest) update(latest)
  }
  function update(s: MixerSettings) {
    latest = s
    const solo = anySolo(s)
    for (const strip of strips) {
      const open = busAudible(s, strip.id, solo, only)
      strip.updateTone(s, first)
      adjust(strip.dry, open ? busGain(s[strip.dryKey]) : 0)
      adjust(strip.send, open ? busGain(s[strip.roomKey]) : 0)
      adjust(strip.pan, s[strip.panKey] / 100)
    }
    first = false
  }
  return { inputs, update, monitor, meterLevels, spectrum }
}
