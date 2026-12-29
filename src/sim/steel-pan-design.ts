import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const steelPan = defineDials({
  audioSteel: [
    0, 'Steel pan level', 0, 100, 1, '%',
    'Raise Level to hear the steel pan when audio is playing. Set Hits per bar to zero to play by hand.',
  ],
  audioSteelMallet: [
    48, 'Steel pan mallet', 0, 100, 1, '%',
    'Harden the rubber tip for a shorter contact and a brighter, sharper attack on the next strike.',
  ],
  audioSteelRing: [
    1.35, 'Steel pan ring', 0.2, 2.5, 0.01, 's',
    'Set the decay time of the lowest steel pan note. Higher notes ring for less time. Applies on the next strike.',
  ],
  audioSteelBloom: [
    56, 'Steel pan bloom', 0, 100, 1, '%',
    'Let the fundamental feed the octave and twelfth as each new note rings. Hard strikes transfer more energy.',
  ],
  audioSteelHits: [
    5, 'Steel pan hits per bar', 0, 16, 1, '',
    'Space this many strikes across sixteen steps at the shared tempo and swing. Zero leaves only the notes you play.',
  ],
  audioSteelReach: [
    7, 'Steel pan reach', 0, 10, 1, '',
    'Set how many major pentatonic steps above the root the rhythm can climb. Ten reaches two octaves. Manual notes stay chromatic with PUREMOODS off.',
  ],
})

type Patch = typeof steelPan.defaults
type Tone = Omit<Patch, 'audioSteel'>
const { audioSteel: _level, ...tone } = steelPan.defaults

// Loading a patch never raises or lowers the strip.
export const steelPresets = [
  { name: 'Sea breeze', patch: tone, description: 'Five light strikes per bar with a warm, singing tail.' },
  {
    name: 'Soft rain',
    patch: { audioSteelMallet: 12, audioSteelRing: 2.16, audioSteelBloom: 28, audioSteelHits: 3, audioSteelReach: 5 },
    description: 'A soft tip and long, overlapping notes across one octave.',
  },
  {
    name: 'Double time',
    patch: { audioSteelMallet: 78, audioSteelRing: 0.68, audioSteelBloom: 69, audioSteelHits: 10, audioSteelReach: 9 },
    description: 'Ten bright, short strikes per bar with high replies.',
  },
  {
    name: 'Low tide',
    patch: { audioSteelMallet: 37, audioSteelRing: 1.86, audioSteelBloom: 86, audioSteelHits: 2, audioSteelReach: 3 },
    description: 'Two low notes per bar with a strong octave bloom.',
  },
  {
    name: 'By hand',
    patch: { ...tone, audioSteelHits: 0 },
    description: 'Rest the rhythm. Tap the steel or sweep across notes.',
  },
] satisfies { name: string; patch: Tone; description: string }[]

// Fourths clockwise from the player, fifths anticlockwise. The inside
// ring is an octave higher and the centre is the double octave.
// Five is its own inverse modulo 12. Adding five semitones advances the index by
// 25 ≡ 1, exactly one 30° sector. Adding an octave comes back to the same bearing.
export const steelAngle = (note: number) => ((note * 5) % 12) * 30
export const steelPitch = (root: number, note: number) => 2 * root * 2 ** (note / 12)
const names = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B']
export function steelName(hz: number) {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440))
  return (names[midi % 12] ?? '') + (Math.floor(midi / 12) - 1)
}

// Both the display and the sound derive their next hit directly from the
// shared clock. No phrase state to lose when a cue skips or a panel closes.
const pentatonic = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
export const steelDegree = (degree: number) => pentatonic[Math.round(degree)] ?? 0
export function steelStroke(s: Pick<Patch, 'audioSteelHits' | 'audioSteelReach'>, step: number) {
  const count = Math.round(s.audioSteelHits)
  if (!count || step < 0) return
  const bar = Math.floor(step / 16)
  const beat = step % 16
  // Keep a downbeat. Move the rounding error around between the other
  // strokes so successive bars have slightly different syncopation.
  const phase = (bar * 17 + Math.floor(count / 2)) % count
  // Count crossings of multiples of 16. Phase is smaller than count, so the index
  // jumps from −1 to 0 at beat zero. Over 16 steps the numerator advances by 16 ×
  // count, guaranteeing exactly count strikes.
  const index = Math.floor((beat * count + phase) / 16)
  if (index === Math.floor(((beat - 1) * count + phase) / 16)) return
  const reach = Math.round(s.audioSteelReach)
  const slope = Math.sin(bar * 0.91 + index * 1.17)
  const turn = Math.cos(bar * 2.31 - index * 2.04)
  const degree = !index && bar % 2 === 0 ? 0 : Math.round(reach * (0.5 + 0.34 * slope + 0.16 * turn))
  const velocity = (beat % 4 ? 0.63 : 0.81) + 0.09 * turn
  return { note: steelDegree(degree), velocity }
}
