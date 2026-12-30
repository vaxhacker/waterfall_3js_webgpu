import { padSource } from '@waterfallsim/sdk/input/names'
import { readRoutes } from '@waterfallsim/studio/controls/profiles'
import { sensePreferences, type SenseOptions } from '@waterfallsim/studio/controls/sense-types'
import type { ControllerTargets, Routes } from '@waterfallsim/studio/controls/bindings'

export const ranges = {
  move: [10, 200, 100], look: [10, 200, 100], curve: [40, 250, 100], trigger: [10, 200, 100],
  spray: [0, 100, 100], impact: [0, 100, 100], pulse: [0, 100, 55], speaker: [0, 100, 25],
} as const
export type Tuning = Record<keyof typeof ranges, number>
export interface Program {
  title: string
  tip: string
  routes: Routes
  zone: number
  tune: Tuning
  sense: SenseOptions
  edited: boolean
}
export function tuning(value: Partial<Tuning> = {}): Tuning {
  const result = {} as Tuning
  for (const key of Object.keys(ranges) as (keyof Tuning)[]) {
    const [min, max, initial] = ranges[key]
    const n = value[key]
    result[key] = n !== undefined && Number.isInteger(n) && n >= min && n <= max ? n : initial
  }
  return result
}

// A copy must own its Route objects. Envelopes and command latches are
// keyed by object identity, even for two pads using the same program.
export function copyPadRoutes(routes: Routes) {
  const copy: Routes = {}
  for (const [id, links] of Object.entries(routes)) if (padSource(id)) copy[id] = links.map(link => ({ ...link }))
  return copy
}
export function copyProgram(p: Program): Program {
  return { ...p, routes: copyPadRoutes(p.routes), tune: { ...p.tune }, sense: { ...p.sense } }
}
export function readProgram(p: Program, targets?: ControllerTargets): Program {
  const routes = readRoutes(p.routes, false, targets)
  if (!routes || Object.keys(routes).some(id => !padSource(id)) || typeof p.title !== 'string' ||
    !p.title.trim() || p.title.length > 64 || typeof p.tip !== 'string' || p.tip.length > 300 ||
    !Number.isFinite(p.zone) || p.zone < .05 || p.zone > .5) throw Error('Invalid gamepad preset')
  return { title:p.title, tip:p.tip, edited:p.edited === true, routes, zone:p.zone, tune:tuning(p.tune), sense:sensePreferences(p.sense) }
}

export class PadBook {
  // A slot is the browser's numbered gamepad port, never a serial number.
  readonly slots = new Map<number, Program>()
  readonly saved = new Map<string, Program>()
  base = { title:'Classic', tip:'Hold R3 for spray, mist and bloom.', edited:false, tune:tuning() }
  static read(data?: ReturnType<PadBook['toJSON']>, targets?: ControllerTargets) {
    const book = new PadBook()
    if (data === undefined) return book
    if (!Array.isArray(data.slots) || !Array.isArray(data.saved) ||
        typeof data.base.title !== 'string' || typeof data.base.tip !== 'string') throw Error('Invalid controller settings')
    const { title, tip, edited, tune } = data.base
    book.base = { title, tip, edited:edited === true, tune:tuning(tune) }
    for (const [port, value] of data.slots) {
      if (!Number.isSafeInteger(port) || port < 0 || book.slots.has(port)) throw Error('Invalid controller slot')
      book.slots.set(port, readProgram(value, targets))
    }
    for (const value of data.saved) {
      const preset = readProgram(value, targets)
      book.saved.set(preset.title, preset)
    }
    return book
  }
  toJSON() { return { base:this.base, slots:[...this.slots], saved:[...this.saved.values()] } }
}

export function tuneLevels(values: Map<string, number>, t: Tuning) {
  for (const axis of [0, 2]) {
    const gain = axis === 0 ? t.move : t.look
    if (gain === 100 && t.curve === 100) continue
    const ids = axis ? ['pad:a2-', 'pad:a2+', 'pad:a3-', 'pad:a3+'] : ['pad:a0-', 'pad:a0+', 'pad:a1-', 'pad:a1+']
    const length = Math.hypot(...ids.map(id => values.get(id) ?? 0))
    if (!length) continue
    const scale = Math.min(1, length ** (t.curve / 100) * gain / 100) / length
    for (const id of ids) {
      const value = values.get(id)
      if (value) values.set(id, value * scale)
    }
  }
  if (t.trigger !== 100) for (const id of ['pad:b6','pad:b7']) {
    const value = values.get(id)
    if (value) values.set(id, Math.min(1, value * t.trigger / 100))
  }
}
