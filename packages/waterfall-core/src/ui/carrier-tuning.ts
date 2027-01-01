import { divinePresets } from '@waterfallsim/studio/scene/audio-design'
import { carrierControls, carrierDefaults, carrierPresets, type Carrier } from '@waterfallsim/studio/scene/carrier'

// Never copy the stored source level, even from a single-instrument tone.
// Three mixes share a tuning with existing pairs. Keep one choice per sound.
const { audioCarrier: _level, ...tuning } = carrierDefaults
const keys = Object.keys(tuning) as (keyof typeof tuning)[]
const sameTone = (a: Carrier, b: Carrier) => keys.every(key => a[key] === b[key])
const mixes = Object.entries(divinePresets)
export const carrierRecipes = [...Object.entries(carrierPresets), ...mixes]
  .filter(([, s], i, all) => i === all.findIndex(([, other]) => sameTone(s, other)))
  .map(([name, s]) => {
    const patch = { ...tuning }
    for (const key of keys) patch[key] = s[key]
    const mix = mixes.find(([, other]) => sameTone(s, other))?.[0]
    const description = `Keeps Level · ${patch.audioCarrierHz} Hz · +${patch.audioCarrierOffset} Hz`
    return { name, patch, description: mix ? `${description} · From ${mix}` : description }
  })

const [, low, high] = carrierControls.audioCarrierHz
const [, , limit] = carrierControls.audioCarrierOffset
// On a log ribbon, f(x) = low × (high / low)ˣ. Doubling the frequency always spans
// 1 / log₂(80) ≈ 15.82% of the width. The centre is √(45 × 3600) ≈ 402.5 Hz.
const octaves = Math.log2(high / low)
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
const tenth = (n: number) => Math.round(n * 10) / 10
export const position = (hz: number) => clamp(Math.log2(hz / low) / octaves, 0, 1)
const midi = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440))
const names = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B']
export const noteName = (hz: number) => {
  const note = midi(hz)
  return `${names[note % 12]}${Math.floor(note / 12) - 1}`
}

export const marks = Array.from({ length: midi(high) - midi(low) + 1 }, (_, i) => {
  const note = i + midi(low)
  const hz = 440 * 2 ** ((note - 69) / 12)
  return { hz, left: `${100 * position(hz)}%`, label: note % 12 === 9 ? noteName(hz) : '' }
}).filter(({ hz }) => hz >= low && hz <= high)

// Aim at any pitch, then bend the beat relative to the initial touch.
// Four pixels of vertical travel protect small horizontal pitch slides.
// Leave precision-entered offsets untouched during a one-axis edit.
export function ribbonPitch(x: number) {
  return tenth(low * 2 ** (octaves * clamp(x, 0, 1)))
}
export function ribbonBeat(offset: number, dy: number) {
  const distance = Math.max(0, Math.abs(dy) - 4)
  if (!distance) return offset
  // Travel is linear in √offset, giving finer control near unison. Starting at
  // zero, each additional 30 px past the dead zone takes the beat through 2, 8, 18
  // and 32 Hz.
  const fraction = clamp(Math.sqrt(offset / limit) + Math.sign(dy) * distance / 120, 0, 1)
  return tenth(limit * fraction * fraction)
}

export function ribbonKey(s: Carrier, key: string, fine: boolean): Partial<Carrier> | undefined {
  const pitch = s.audioCarrierHz
  const offset = s.audioCarrierOffset
  if (key === 'Home' || key === 'End') return { audioCarrierHz: key === 'Home' ? low : high }
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    const step = key === 'ArrowLeft' ? -1 : 1
    const hz = fine ? pitch + step / 10 : pitch * 2 ** (step / 12)
    return { audioCarrierHz: tenth(clamp(hz, low, high)) }
  }
  if (key === 'ArrowDown' || key === 'ArrowUp') {
    const step = key === 'ArrowDown' ? -1 : 1
    return { audioCarrierOffset: tenth(clamp(offset + step / 10, 0, limit)) }
  }
}
