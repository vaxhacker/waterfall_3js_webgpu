import { macroKeys, type MacroKey } from './macro-dials'
import type { Settings } from './settings'

export type MacroTake = {
  readonly name: string
  readonly positions: readonly number[]
}

export type MacroLibrary = {
  readonly takes: readonly MacroTake[]
  readonly locks: number
  readonly amount: number
  readonly spread: number
}
export const takeLimit = 16
export const takeNameLimit = 28
export const emptyLibrary: MacroLibrary = Object.freeze({
  locks: 0,
  amount: 100,
  spread: 42,
  takes: Object.freeze([]),
})

export function readLibrary(value: unknown): MacroLibrary {
  if (value === undefined) return emptyLibrary
  const invalid = () => Error('Invalid macro variations')
  if (!value || typeof value !== 'object') throw invalid()
  const { takes, locks, amount, spread } = value as Record<string, unknown>
  const percent = (v: unknown) => {
    if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > 100) throw invalid()
    return v
  }
  if (
    !Array.isArray(takes) ||
    takes.length > takeLimit ||
    typeof locks !== 'number' ||
    !Number.isInteger(locks) ||
    locks < 0 ||
    locks > 255
  )
    throw invalid()
  const names = new Set<string>()
  return {
    locks,
    amount: percent(amount),
    spread: percent(spread),
    takes: takes.map((item: unknown) => {
      if (!item || typeof item !== 'object') throw invalid()
      const { name, positions } = item as Record<string, unknown>
      if (
        typeof name !== 'string' ||
        !name.trim() ||
        name.length > takeNameLimit ||
        names.has(name.trim().toLowerCase()) ||
        !Array.isArray(positions) ||
        positions.length !== macroKeys.length
      )
        throw invalid()
      names.add(name.trim().toLowerCase())
      return { name: name.trim(), positions: positions.map(percent) }
    }),
  }
}

export function captureTake(s: Settings, name: string, index = s.macroLibrary.takes.length) {
  const lib = s.macroLibrary
  if (!Number.isInteger(index) || index < 0 || index > lib.takes.length) throw Error('Unknown variation')
  const takes = [...lib.takes]
  takes[index] = { name, positions: macroKeys.map((k) => s[k]) }
  return readLibrary({ ...lib, takes })
}

export function editTake(
  lib: MacroLibrary,
  index: number,
  action: 'earlier' | 'later' | 'delete' | 'rename',
  name?: string,
) {
  const existing = lib.takes[index]
  if (!existing) return lib
  const takes = [...lib.takes]
  const target = index + (action === 'earlier' ? -1 : 1)
  if (action === 'delete') takes.splice(index, 1)
  else if (action === 'rename') takes[index] = { ...existing, name: name ?? existing.name }
  else if (takes[target]) {
    takes[index] = takes[target]!
    takes[target] = existing
  }
  return readLibrary({ ...lib, takes })
}

export function variationPatch(s: Settings, positions: readonly number[]) {
  const patch: Partial<Record<MacroKey, number>> = {}
  const { locks, amount } = s.macroLibrary
  if (!amount) return patch
  for (const [i, key] of macroKeys.entries()) {
    const value = positions[i]
    if (locks & (1 << i) || value === undefined) continue
    patch[key] = amount === 100 ? value : s[key] + (value - s[key]) * amount * 0.01
  }
  return patch
}

// Put one fader in front, give a second fader the opposite gesture,
// and keep one part of the current sound and picture entirely still.
// Choose the side with available headroom near the ends of the throw.
export function improvise(s: Settings, random: () => number = Math.random) {
  const { locks, spread } = s.macroLibrary
  const order = macroKeys.filter((_, i) => !(locks & (1 << i)))
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    const a = order[j]!
    order[j] = order[i]!
    order[i] = a
  }
  const sign = random() < 0.5 ? -1 : 1
  const patch: Partial<Record<MacroKey, number>> = {}
  if (!spread) return patch
  if (order.length >= 3) order.pop()
  for (const [i, key] of order.entries()) {
    const current = s[key]
    const amount =
      spread * (i === 0 ? 0.75 + 0.25 * random() : i === 1 ? 0.42 + 0.27 * random() : 0.13 + 0.34 * random())
    let dir = i === 0 ? sign : i === 1 ? -sign : random() < 0.5 ? -1 : 1
    if (current + dir * amount > 100 || current + dir * amount < 0) dir *= -1
    const room = dir > 0 ? 100 - current : current
    patch[key] = Math.round(10 * (current + dir * Math.min(room, amount))) / 10
  }
  return patch
}
