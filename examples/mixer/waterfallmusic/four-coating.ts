import { nominalDrive, RATE } from '@waterfallmusic/sdk/four-model'
import { createTapeDeck, tapeCore, tapeParts } from '@waterfallsim/studio/audio/tape-deck'

// The aligned stocks share Four's recorder, transport and oversampling.
// The 15 ips target is a 2 dB change in H3 for each dB of input, until the knee.
function coating(rate: number, lift: number, warm: number) {
  const knee = 0.8
  const slope = 1 - knee * knee
  const bend = knee - knee ** 3 / 3
  const follow = -Math.expm1(-1 / (0.005 * rate))
  const bass = -Math.expm1((-2 * Math.PI * 33) / rate)
  const air = -Math.expm1((-2 * Math.PI * 5000) / rate)
  const undo = bass / (1 + bass)
  const state = { low: 0, correction: 0, strength: 0, tone: 0 }
  let target = 0,
    first = true

  function set(stock: number, bias: number, depth: number) {
    // 1 kHz H3 at -12 dBFS is about -55 / -45 dBc. Overbias
    // trades magnetic drive for headroom.
    target = (stock ? warm : 0.58) * ((depth * 2) / nominalDrive) * (1 - (bias > 0 ? 0.52 : 0.28) * bias)
    if (first) {
      state.strength = target
      first = false
    }
  }
  function tick(x: number) {
    state.strength += follow * (target - state.strength)
    // Double the field at low frequencies so a loud bass note compresses
    // quiet treble more than a midrange note at the same level. Run
    // only the nonlinear remainder through the inverse shelf.
    state.low += bass * (x - state.low)
    const field = x + state.low
    const z = Math.abs(field) * state.strength
    // Odd cubic through nominal level. The rational knee matches value,
    // slope and curvature at 0.8, then approaches a finite limit.
    const t = z - knee
    const delta =
      t <= 0 ? (-field * z * z) / 3 : field * ((bend + (slope * t) / (1 + (knee / slope) * t)) / z - 1)
    state.correction += undo * (delta - 2 * state.correction)
    const y = x + delta - state.correction
    state.tone += air * (y - state.tone)
    return y + lift * (y - state.tone)
  }
  function clear() {
    state.low = state.correction = state.tone = 0
    state.strength = target
  }
  // No remanent field in this memoryless transfer.
  return { set, tick, clear, magnetization: 0, active: true }
}

// Four only needs a fixed input pad from the service electronics. Keep
// the deck's Type II pair and skip four unused EQ and codec passes at 2x.
export const cassettePad = -6
const pad = 10 ** (cassettePad / 20)
const through = (x: number) => x
const cassetteParts = {
  ...tapeParts,
  electronics: () => ({
    input: (x: number) => x * pad,
    record: through,
    playback: through,
    output: through,
    reference: through,
    tune() {},
    clear() {},
    enter() {},
    moving: false,
  }),
}

// Stationary replay peaks around 57 Hz at 15 ips and 81 Hz at 30 ips.
// A slow cassette needs more record emphasis and more space above 10 kHz
// before the expander. Leave its noise reduction and motion intact.
export function fourDeck(speed: number, aligned: boolean) {
  if (!aligned) return createTapeDeck(RATE, { fixedQuality: 0 })
  const cassette = speed === 3.75
  const fast = speed === 30
  // Less additional drive on a slow cassette. Its expander already magnifies losses.
  const warm = cassette ? 0.74 : 1.02
  const lift = cassette ? 0 : fast ? 0.24 : 0.12
  function recorderProfiles() {
    const profiles = tapeCore.recorderProfiles()
    for (const p of profiles) {
      p.flux = cassette ? 1 : fast ? 1.04 : 1 + (p.flux - 1.16) * 0.3
      p.gap = cassette ? 2.4 : 1.4
      p.emphasis = cassette ? 2.27 : fast ? 0.025 : 0.09
      p.bump = cassette ? 0.68 : fast ? 0.69 : 0.73
    }
    return profiles
  }
  return createTapeDeck(
    RATE,
    { fixedQuality: 0 },
    { ...tapeCore, coating: hz => coating(hz, lift, warm), recorderProfiles },
    cassette ? cassetteParts : tapeParts,
  )
}
