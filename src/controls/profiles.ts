import { defaults, isCommand, route, shapes, slider, validTarget, type Route, type Routes, type Target } from '@waterfallsim/studio/controls/bindings'
import { manualInput } from '@waterfallsim/studio/scene/destinations'
import { validSource } from '@waterfallsim/sdk/input'

export interface Profile {
  readonly routes: Routes
  readonly enabled: boolean
  readonly deadZone: number
}
export const defaultDeadZone = .16
export const defaultProfile = (): Profile => ({ routes: { ...defaults }, enabled: true, deadZone: defaultDeadZone })

/** The scripting interfaces can see assignments and channel names. Never
 * hand either one a Devices object, key stream, pad ID or action callback. */
export interface BindingState extends Profile {
  readonly revision: number
  readonly saved: boolean
  readonly testing: boolean
  readonly learning: boolean
  /** Present while another instrument routes buttons instead of the scene. */
  readonly routing?: { readonly app: string; readonly assignments: ReadonlyMap<string, string> }
  readonly connected: number
  readonly unavailable: boolean
  readonly channels: readonly string[]
}
export interface BindingView {
  source: string
  /** Omit to select, give a percent to test, or null to end Test. */
  test?: number | null
}
export interface BindingHost {
  read(): BindingState
  save(profile: Profile): void
  show(view: BindingView): Promise<string | undefined>
}

function readRoute(data: unknown): Route | undefined {
  if (!data || typeof data !== 'object') return
  const { target, amount, shape, attack, release, mode } = data as Route
  if (typeof target !== 'string' || !validTarget(target) || !shapes.includes(shape) ||
      !Number.isInteger(amount) || amount < (isCommand(target) ? 1 : 0) || amount > 100 ||
      ![attack, release].every(ms => Number.isInteger(ms) && ms >= 0 && ms <= 4000) ||
      (mode !== 'Hold' && mode !== 'Adjust')) return
  return { target, amount, shape, attack, release, mode }
}

// Saved profiles can mix manual input settings with valid shortcuts on
// the same button. Retire only the affected links, including v1 strings.
const obsoleteBinding = (target: unknown) =>
  typeof target === 'string' && /^[+-]/.test(target) && manualInput(target.slice(1))

export function readRoutes(data: unknown, legacy: boolean): Routes | undefined {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return
  const valid: Routes = {}
  for (const [id, set] of Object.entries(data)) {
    if (!validSource(id)) return
    if (legacy) {
      if (obsoleteBinding(set)) continue
      if (typeof set !== 'string' || !validTarget(set)) return
      // v1 only offered permanent slider edits at full rate.
      valid[id] = [route(set, /^[+-]/.test(set) ? { mode: 'Adjust', amount: 100 } : {})]
      continue
    }
    if (!Array.isArray(set) || !set.length) return
    const links: Route[] = []
    for (const item of set) {
      if (obsoleteBinding(item?.target)) continue
      const link = readRoute(item)
      if (!link || links.some(current => current.target === link.target)) return
      links.push(link)
    }
    if (links.length) valid[id] = links
  }
  return valid
}

export function sourceId(value: unknown) {
  if (typeof value !== 'string' || !validSource(value) || value.toLowerCase() !== value ||
      /^(?:pad|raw):[ab]0\d/.test(value))
    throw Error('Use a channel ID such as pad:b7, pad:a0-, raw:b2 or key:j. The space bar is "key: ".')
  return value
}

function targetId(value: unknown): Target {
  if (typeof value !== 'string' || !validTarget(value))
    throw Error('Use a command, motion or signed slider ID such as pause, closer, +spray or -mist.')
  return value
}

export function integer(value: unknown, key: string, min: number, max: number) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max)
    throw Error(`${key} must be a whole number from ${min} to ${max}.`)
  return value
}

const fields = {
  set: ['source', 'target', 'amount', 'shape', 'attack', 'release', 'mode'],
  remove: ['source', 'target'], clear: ['source'], move: ['source', 'to'],
  gamepads: ['enabled', 'deadZone'], reset: [],
}
export const actions = Object.keys(fields)
export const batchLimit = 64

/** Copy on write. Only the changed groups get new identities, so another
 * open editor can keep its draft when a different input changes. */
export function editProfile(profile: Profile, edit: unknown): Profile {
  if (!edit || typeof edit !== 'object' || Array.isArray(edit)) throw Error('Each binding edit needs an action.')
  const data = edit as Record<string, unknown>
  const { action } = data
  if (typeof action !== 'string' || !Object.hasOwn(fields, action)) throw Error(`Choose an action from ${actions.join(', ')}.`)
  const keys: readonly string[] = fields[action as keyof typeof fields]
  for (const key of Object.keys(data)) if (key !== 'action' && !keys.includes(key)) throw Error(`${action} does not take ${key}.`)
  if (action === 'reset') return defaultProfile()
  const { enabled, deadZone, routes: current } = profile
  if (action === 'gamepads') {
    if (!('enabled' in data || 'deadZone' in data)) throw Error('Supply enabled or deadZone in percent.')
    if ('enabled' in data && typeof data.enabled !== 'boolean') throw Error('enabled must be true or false.')
    return { routes: current, enabled: typeof data.enabled === 'boolean' ? data.enabled : enabled,
      deadZone: 'deadZone' in data ? integer(data.deadZone, 'deadZone', 5, 50) / 100 : deadZone }
  }
  const source = sourceId(data.source)
  const routes = { ...current }
  const group = routes[source] ?? []
  if (action !== 'set' && !group.length) throw Error(`${source} has no outputs.`)
  if (action === 'clear' || action === 'move') {
    if (action === 'move') {
      const to = sourceId(data.to)
      if (routes[to]) throw Error(`${to} already has outputs. Choose a free input or explicitly clear it first.`)
      routes[to] = group
    }
    delete routes[source]
  } else {
    const target = targetId(data.target)
    const old = group.find(link => link.target === target)
    if (action === 'remove') {
      if (!old) throw Error(`${source} has no output to ${target}.`)
      if (group.length === 1) delete routes[source]
      else routes[source] = group.filter(link => link !== old)
    } else {
      if ('mode' in data && !slider(target)) throw Error('Only sliders have Hold or Adjust mode.')
      if (isCommand(target) && ('attack' in data || 'release' in data)) throw Error('Commands use a trigger threshold and no attack or release.')
      const link = readRoute({ ...(old ?? route(target)), ...data })
      if (!link) throw Error(`Use amount ${isCommand(target) ? 1 : 0}–100%, shape ${shapes.join('/')}, attack and release 0–4000 ms, and mode Hold or Adjust.`)
      routes[source] = old ? group.map(row => row === old ? link : row) : [...group, link]
    }
  }
  return { routes, enabled, deadZone }
}
