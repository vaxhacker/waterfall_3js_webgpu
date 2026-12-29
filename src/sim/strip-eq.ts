import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { eqBandGain } from '@waterfallsim/sdk/audio/eq/bands'

export const channelBands = [
  { name: 'Bass', type: 'lowshelf', hz: 110 },
  { name: 'Mid', type: 'peaking', hz: 900 },
  { name: 'Air', type: 'highshelf', hz: 6200 },
] as const
export const toneFields = {
  Bass: ['Bass gain', ...eqBandGain, 'Boost or cut the bass on this strip before its level and sends.'],
  BassHz: ['Bass frequency', 20, 20000, 1, 'Hz', 'Bass gain affects frequencies below this point.'],
  Mid: ['Mid gain', ...eqBandGain, 'Boost or cut the range around Mid frequency.'],
  MidHz: ['Mid frequency', 20, 20000, 1, 'Hz', 'Choose the center of the range affected by Mid gain.'],
  MidQ: ['Mid Q', 0.05, 20, 0.01, '', 'Raise Q to focus on a narrow range. Lower it for a broader change.'],
  Air: [
    'Air gain',
    ...eqBandGain,
    'Boost or cut the highest frequencies to brighten or soften this channel.',
  ],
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
export const toneInitial = {
  Bass: 0,
  BassHz: 110,
  Mid: 0,
  MidHz: 900,
  MidQ: 0.9,
  Air: 0,
  AirHz: 6200,
  Bypass: 0,
}
export type ToneField = keyof typeof toneFields
export const toneKeys = Object.keys(toneFields) as ToneField[]

export function channelTone<K extends string>(
  nodes: ReturnType<typeof audioNodes>,
  input: AudioNode,
  output: AudioNode,
  key: (dial: ToneField) => K,
) {
  const { ctx, filter, set } = nodes
  const bands = channelBands.map(({ name, type }) => ({
    type,
    gain: key(name),
    hz: key(`${name}Hz`),
  }))
  const bypass = key('Bypass'),
    width = key('MidQ')
  let stages: BiquadFilterNode[] | undefined
  input.connect(output)
  // Keep unused strips direct. Install a chain once, then automate gain
  // back to 0 dB for a click-free flat response on bypass.
  return (s: Record<K, number>, first: boolean) => {
    const off = s[bypass] >= 0.5
    if (!stages) {
      if (off || !bands.some((b) => s[b.gain] !== 0)) return
      input.disconnect(output)
      // Nyquist is half the sample rate. The 0.49 limit leaves the corner 2% below
      // it. The same 20 kHz Air setting lands at 15,680 Hz on a 32 kHz context and
      // at the full 20 kHz on a 48 kHz context.
      stages = bands.map((b) => filter(b.type, Math.min(ctx.sampleRate * 0.49, s[b.hz])))
      let tap = input
      for (const stage of stages) tap = tap.connect(stage)
      tap.connect(output)
    }
    for (let i = 0; i < bands.length; i++) {
      const b = bands[i]!,
        stage = stages[i]!
      // At the center of a peaking filter, +6 dB gives 10^(6/20) ≈ 2 times the
      // amplitude. At 0 dB the multiplier settles to 1 even with the same center
      // and Q.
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
