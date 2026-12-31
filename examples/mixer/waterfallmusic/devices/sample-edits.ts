import { waveTones } from '@waterfallmusic/sdk/devices/one-tones'
import type { Dial, Patch } from '@waterfallmusic/sdk/devices/types'

/** Use the audible region for both the panel and Explorer. Old documents
 * can have crossed endpoints. The player has already resolved those in p. */
export function sampleBounds(
  p: Patch,
  field: string,
  { min, max }: Pick<Dial, 'min' | 'max'> = { min: -Infinity, max: Infinity },
) {
  if (field === 'start') max = Number((p.end! - 1).toFixed(1))
  if (field === 'end') min = Number((p.start! + 1).toFixed(1))
  if (field === 'loopStart') max = Number((p.loopEnd! - 2).toFixed(2))
  if (field === 'loopEnd') min = p.linkStart ? 2 : Number((p.loopStart! + 2).toFixed(2))
  if (field === 'slice') max = p.chop!
  return { min, max }
}

/** One edit, one undo. Only choosing a new tone resets custom tuning. */
export function waveEdit(p: Patch, field: string, value: number): Patch {
  if (field === 'tone') return { tone: value, root: waveTones[value]!.root, tune: 0 }
  if (field === 'end') return { start: p.start!, end: value }
  if (field === 'loopEnd') return { loopStart: Math.min(p.loopStart!, value - 2), loopEnd: value }
  if (field === 'loopStart') return { loopStart: value, linkStart: 0 }
  return { [field]: value }
}

/** Map a local edit back to the pad that supplied the controls. Changing
 * slice count repartitions the region unless the edit supplies detected cuts. */
export function padEdit(p: Patch, pad: number, edit: Patch, preserveCuts = false): Patch {
  const values = { ...edit }
  for (const field of ['start', 'end', 'loopStart', 'loopEnd', 'slice']) {
    const value = values[field]
    if (value === undefined) continue
    const { min, max } = sampleBounds(p, field)
    values[field] = Math.max(min, Math.min(max, value))
  }
  // Pads resolve crossed pairs by moving the end. Keep that endpoint
  // when moving the start back through its old value.
  if (values.start !== undefined) values.end ??= p.end!
  if (values.loopStart !== undefined) values.loopEnd ??= p.loopEnd!
  if (values.chop !== undefined && !preserveCuts) {
    values.slice = Math.min(values.chop, p.slice!)
    for (let i = 1; i < 16; i++) values['cut' + i] = 0
  }
  return Object.fromEntries(Object.entries(values).map(([name, v]) => ['p' + pad + '.' + name, v]))
}

// Keep the saved modulation indices. Pads have no wavetable position.
export const padTargets = [
  'Cutoff',
  'Pitch',
  null,
  'FM depth',
  'Volume',
  'Pan',
  'Resonance',
  'Drive',
].flatMap((label, i) => (label ? [{ id: String(i), label }] : []))
