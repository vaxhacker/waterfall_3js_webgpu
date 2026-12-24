/**
 * How far moss and lichen have spread over the rock since somebody last set them.
 */
import { number } from './checks'
import { hasMacroRoute } from './macro-dials'
import type { Parameter, Settings } from './settings'
import type { SavedPart } from './state-part'

type Pace = 'mossSpread' | 'mossSpeed'

/** Whether something moves a setting by itself, directly or through a macro. */
export const automated = (s: Settings, wanted: Parameter) => !!s.routes[wanted] || hasMacroRoute(s, (key) => key === wanted)
/** Whether a scene wears one of the new kinds, covered by it or not. */
const wearsCoat = (s: Settings) => s.mossKind !== 'Carpet' || s.lichenKind !== 'Stain'
/** Automation can take these through zero and back, so what they grow waits. */
const thinning: readonly Parameter[] = ['mossCover', 'lichen', 'mossHang', 'mossStalks']
export const coatReturns = (s: Settings) => wearsCoat(s) && thinning.some((key) => automated(s, key))

/** A new Growth speed goes on from the cover reached, so Spread moves there with
 * it. Only a person's edit comes through here. A Spread set in the same edit wins. */
export function keepGrown(s: Settings, patch: Partial<Settings>, cover: number): Partial<Settings> {
  if (patch.mossSpeed === undefined || patch.mossSpeed === s.mossSpeed || !wearsCoat(s) || automated(s, 'mossSpread')) return patch
  return { mossSpread: Math.round(100 * cover), ...patch }
}

/** How far moss and lichen have come. Growth speed counts from the moment that
 * it or Spread was set, or that the first kind was put on. Automation of either
 * bends the growth and never starts it again. */
export class MossGrowth implements SavedPart<number> {
  /** Cover on top of Spread, in percent. Unknown until the scene has run. */
  private added: number | undefined
  /** The values last set by hand. */
  private readonly set: Record<Pace, number | undefined> = { mossSpread: undefined, mossSpeed: undefined }

  clear() {
    this.added = this.set.mossSpread = this.set.mossSpeed = undefined
  }
  /** Follow the scene for `seconds` from `time` on. */
  step(s: Settings, time: number, seconds: number) {
    const before = this.more(s, time)
    this.added = wearsCoat(s) ? Math.min(100 - s.mossSpread, Math.max(-s.mossSpread, before + s.mossSpeed * seconds)) : 0
    for (const key of ['mossSpread', 'mossSpeed'] as const) if (!automated(s, key)) this.set[key] = s[key]
  }
  /** The cover from 0 to 1. Reads what was set since the last step, so that a
   * paused scene shows it too. */
  cover(s: Settings, time: number) {
    return Math.min(1, Math.max(0, (s.mossSpread + this.more(s, time)) / 100))
  }
  /** What a saved scene needs in order to open as far grown as it was. */
  snapshot(s: Settings, time: number) {
    return this.paced(s) ? this.more(s, time) : undefined
  }
  read(value: unknown) {
    return value == null ? undefined : number(value, -100, 100)
  }
  restore(added?: number) {
    this.clear()
    this.added = added
  }
  copy(other: MossGrowth) {
    this.added = other.added
    Object.assign(this.set, other.set)
  }
  private paced(s: Settings) {
    return wearsCoat(s) && (s.mossSpeed !== 0 || automated(s, 'mossSpeed'))
  }
  private more(s: Settings, time: number) {
    if (!this.paced(s) || this.changed(s, 'mossSpread') || this.changed(s, 'mossSpeed')) return 0
    // A preview or a jump in a tour opens a scene in the middle, without its past.
    return this.added ?? s.mossSpeed * time
  }
  private changed(s: Settings, key: Pace) {
    const before = this.set[key]
    return before !== undefined && before !== s[key] && !automated(s, key)
  }
}
