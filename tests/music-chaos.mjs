// Keep streams independent. Adding a new catalog entry or running just one
// test must never change the sequence of edits made on another device.
import { createHash } from 'node:crypto'

function integer(name, fallback, min, max) {
  const value = process.env[name]
  if (value === undefined) return fallback
  if (!/^\d+$/.test(value) || Number(value) < min || Number(value) > max)
    throw new RangeError(`${name} must be an integer between ${min} and ${max}`)
  return Number(value)
}

export const seed = integer('MUSIC_CHAOS_SEED', 314159, 0, 0xffffffff)
export const rounds = integer('MUSIC_CHAOS_ROUNDS', 1, 1, 1000)

export function random(label) {
  let state = createHash('sha256').update(`${seed}/${label}`).digest().readUInt32LE()
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

// Each sounding PX step must fit the same 16-bar cycle, including every
// intermediate pattern while the operator still has a finger on the dial.
export function period(draw) {
  return 2 ** Math.floor(draw() * 5)
}
