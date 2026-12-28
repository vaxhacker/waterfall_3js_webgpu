/** Milliseconds. The same response works on any nonnegative control signal. */
export type Follower = Readonly<{ enabled: boolean; attack: number; hold: number; release: number }>
export const initialFollower: Follower = { enabled: true, attack: 40, hold: 0, release: 280 }
export const maximumTime = 5000

export function checkFollower(value: Record<string, unknown>): asserts value is Follower {
  const { enabled, attack, hold, release } = value
  if (Object.keys(value).length !== 4 || typeof enabled !== 'boolean' ||
      ![attack, hold, release].every(v => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= maximumTime))
    throw Error('Invalid sidechain follower')
}

export type EnvelopeState = { time: number; lastRise: number; level: number }

/** One time constant closes 1 − 1/e of the gap. Spend only the part of a
 * falling step beyond Hold on release. Mutate caller-owned state in place. */
export function advanceEnvelope(state: EnvelopeState, response: Follower, input: number, time: number) {
  if (time <= state.time) return state.level
  const rising = input >= state.level
  const start = rising ? state.time : Math.max(state.time, state.lastRise + response.hold / 1000)
  const ms = rising ? response.attack : response.release
  if (time > start) {
    const fraction = ms ? -Math.expm1((start - time) * 1000 / ms) : 1
    state.level += (input - state.level) * fraction
  }
  if (rising) state.lastRise = time
  state.time = time
  return state.level
}
