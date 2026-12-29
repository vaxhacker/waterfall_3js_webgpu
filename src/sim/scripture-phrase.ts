import type { ScriptureDesign } from '@waterfallsim/studio/scene/scripture-design'

export interface Phrase {
  cut: number
  seed: number
  scatter: number
  swing: number
}

// Keep the random walk with the phrase so a matching second deck can
// follow it without advancing the first deck's random state.
function step(seed: number) {
  return (Math.imul(seed, 1664525) + 1013904223) >>> 0
}
export function phrase(cut: number, seed: number, first = false): Phrase {
  const position = step(seed)
  const pause = step(position)
  return { cut, seed: pause, scatter: first ? 0 : position / 2147483648 - 1, swing: pause / 2147483648 - 1 }
}

export function nextPhrase(pool: readonly number[], previous: Phrase) {
  const seed = step(previous.seed)
  const skip = pool.length > 1 ? pool.indexOf(previous.cut) : -1
  // Draw once from N−1 slots, then skip over the previous cut. Excluding index 1
  // from four choices maps 0, 1, 2 to 0, 2, 3. A retry loop would consume a
  // variable number of draws and change later choices.
  const index = Math.floor(seed / 4294967296 * (pool.length - Number(skip >= 0)))
  return phrase(pool[skip >= 0 && index >= skip ? index + 1 : index] ?? previous.cut, seed)
}

/** The nth reading that a scene starts by itself or by a cue. In time draws
 * its changes from this, so a scene plays the same way whenever it is opened. */
export function startingPhrase(cut: number, n: number) {
  return phrase(cut, Math.imul(n + 1, 0x9e3779b1) >>> 0, true)
}

export function phraseGap(s: ScriptureDesign, swing: number) {
  return s.audioScriptureGap * (1 + swing * s.audioScriptureJitter / 100)
}
/** The pause In time, in whole bars. */
export function phraseBars(s: ScriptureDesign, swing: number) {
  return Math.round(s.audioScriptureBars * (1 + swing * s.audioScriptureJitter / 100))
}

export function phrasePan(s: ScriptureDesign, scatter: number) {
  const axis = s.audioScripturePan / 100
  // 1 − |axis| is the distance to the nearer speaker. With pan at +75% and full
  // spread, offsets of ±1 reach +.50 and +1.00. Neither side needs clipping.
  return axis + (1 - Math.abs(axis)) * scatter * s.audioScriptureSpread / 100
}
