/**
 * Checks on what a file or a link holds. Each one gives the value back with
 * its type, or throws. What the app writes has to pass them too, or a scene
 * could be saved and never opened again.
 */
import { Vector3 } from 'three'

/** The most that a number may be if nothing else is said, and so the longest a clock may run. */
const most = 1e6

export function number(x: unknown, min = -most, max = most) {
  if (typeof x !== 'number' || !Number.isFinite(x) || x < min || x > max)
    throw Error('Scene contains an invalid number')
  return x
}

export function flag(x: unknown) {
  if (typeof x !== 'boolean') throw Error('Expected a boolean')
  return x
}

/** How often a stone has skipped. After the sixteenth time it sinks. */
export function count(x: unknown) {
  if (!Number.isInteger(x)) throw Error('Expected an integer')
  return number(x, 0, 16)
}

export function record(x: unknown): Record<string, unknown> {
  if (!x || typeof x !== 'object' || Array.isArray(x)) throw Error('Invalid scene structure')
  return x as Record<string, unknown>
}

export function xyz(x: unknown) {
  if (!Array.isArray(x) || x.length !== 3) throw Error('Expected xyz coordinates')
  return new Vector3(number(x[0]), number(x[1]), number(x[2]))
}

/** For saving: a number no farther from zero than a file may hold. */
export const within = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))

/** For saving: a scene can run for weeks, and its clock past what a file may hold. */
export const capped = (time: number) => Math.min(time, most)
