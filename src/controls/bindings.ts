import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { assignable } from '@waterfallsim/studio/scene/destinations'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'

export const commands = {
  pause: 'Pause / resume', step: 'Single step', bullet: 'Frozen orbit',
  home: 'Reset camera', wide: 'Wide view', previous: 'Previous scene', next: 'Next scene',
  random: 'Random scene', flip: 'Turn upside down', hide: 'Show / hide controls',
  Orbit: `${appTitles.orbit} tool`, Pour: `${appTitles.pour} tool`, Splash: `${appTitles.splash} tool`, Skip: `${appTitles.skip} tool`, Drop: `${appTitles.drop} tool`,
  stick: 'Drop stick', loupe: appTitles.loupe, probe: 'Probe', photo: 'Photo', png: 'Quick PNG',
  copy: 'Copy PNG', record: 'Record video', replay: 'Instant replay', tours: 'Tour browser',
  mix: 'Crossfader', shuffle: 'Randomize', json: 'Scene JSON', explorer: 'Explorer',
  color: appTitles.color, input: appTitles.input, mixer: appTitles.mixer, macros: 'Scene macros', math: 'Equations',
  bindings: appTitles.bindings,
}
export const movement = {
  forward: 'Fly forward', back: 'Fly back', left: 'Strafe left', right: 'Strafe right',
  rise: 'Rise', sink: 'Descend', boost: 'Boost',
  west: 'Orbit left', east: 'Orbit right', north: 'Orbit up', south: 'Orbit down',
  pitchUp: 'Pitch up', pitchDown: 'Pitch down',
  closer: 'Zoom in', farther: 'Zoom out',
}
export type Command = keyof typeof commands
export type Target = Command | keyof typeof movement | `+${Parameter}` | `-${Parameter}`
const singles: Record<string, Target> = {
  'pad:a0-': 'left', 'pad:a0+': 'right', 'pad:a1-': 'forward', 'pad:a1+': 'back',
  'pad:a2-': 'west', 'pad:a2+': 'east', 'pad:a3-': 'north', 'pad:a3+': 'south',
  'pad:b6': 'farther', 'pad:b7': 'closer', 'pad:b4': 'sink', 'pad:b5': 'rise',
  'pad:b0': 'pause', 'pad:b1': 'home', 'pad:b2': 'bullet', 'pad:b3': 'hide',
  'pad:b10': 'boost', 'pad:b14': 'previous', 'pad:b15': 'next', 'pad:b9': 'bindings',
  'pad:b12': 'pitchUp', 'pad:b13': 'pitchDown',
  'key:w': 'forward', 'key:s': 'back', 'key:a': 'left', 'key:d': 'right',
  'key:q': 'sink', 'key:e': 'rise', 'key:shift': 'boost',
  'key: ': 'pause', 'key:.': 'step', 'key:b': 'bullet', 'key:r': 'home', 'key:shift+r': 'wide',
  'key:[': 'previous', 'key:]': 'next', 'key:0': 'random', 'key:i': 'flip', 'key:h': 'hide',
  'key:1': 'Orbit', 'key:2': 'Pour', 'key:3': 'Splash', 'key:4': 'Skip', 'key:5': 'Drop',
  'key:6': 'stick', 'key:7': 'loupe', 'key:p': 'probe', 'key:shift+p': 'photo',
  'key:c': 'png', 'key:shift+c': 'copy', 'key:v': 'record', 'key:u': 'replay',
  'key:f': 'tours', 'key:/': 'mix', 'key:x': 'shuffle', 'key:j': 'json',
  'key:n': 'explorer', 'key:y': 'explorer', 'key:g': 'color', 'key:o': 'input',
  'key:m': 'mixer', 'key:l': 'mixer', 'key:k': 'macros', 'key:shift+m': 'math',
}
export function adjustable(key: string): key is Parameter {
  return Object.hasOwn(controls, key) && assignable(key as Parameter)
}
export function validTarget(id: string): id is Target {
  return Object.hasOwn(commands, id) || Object.hasOwn(movement, id) ||
    (/^[+-]/.test(id) && adjustable(id.slice(1)))
}
export function slider(id: Target) {
  const key = id.slice(1)
  return /^[+-]/.test(id) && adjustable(key) ? key : undefined
}
export function label(id: Target) {
  if (Object.hasOwn(commands, id)) return commands[id as Command]
  if (Object.hasOwn(movement, id)) return movement[id as keyof typeof movement]
  return (id[0] === '+' ? 'Increase ' : 'Decrease ') + controls[id.slice(1) as Parameter][0]
}

export const shapes = ['Linear', 'Early', 'Late', 'S-curve', 'Gate'] as const
export type Shape = typeof shapes[number]
export interface Route {
  target: Target
  /** Percent of travel, or the trigger point for a command. */
  amount: number
  shape: Shape
  /** Full-scale travel times in milliseconds, independent of the simulation clock. */
  attack: number
  release: number
  mode: 'Hold' | 'Adjust'
}
export type Routes = Record<string, readonly Route[]>
export const isCommand = (id: Target): id is Command => Object.hasOwn(commands, id)

export function route(target: Target, options: Partial<Omit<Route, 'target'>> = {}): Route {
  const amount = isCommand(target) ? 55 : slider(target) ? 25 : 100
  return { target, amount, shape: 'Linear', attack: 0, release: 0, mode: 'Hold', ...options }
}
export const defaults: Routes = Object.fromEntries(Object.entries(singles).map(([id, target]) => [id, [route(target)]]))
// A reversible three-way patch on an otherwise unused button.
defaults['pad:b11'] = [
  route('+spray', { amount: 35, shape: 'Early', attack: 80, release: 420 }),
  route('+mist', { amount: 20, shape: 'S-curve', attack: 320, release: 1450 }),
  route('+bloom', { amount: 12, shape: 'Late', attack: 160, release: 770 }),
]

export function response(shape: Shape, x: number) {
  switch (shape) {
    case 'Linear': return x
    case 'Early': return 1 - (1 - x) ** 2
    case 'Late': return x ** 2
    case 'S-curve': return x * x * (3 - 2 * x)
    case 'Gate': return x >= .5 ? 1 : 0
  }
}
export function output(link: Route, input: number) {
  const value = response(link.shape, input)
  return isCommand(link.target) ? Number(value >= link.amount / 100) : value * link.amount / 100
}
function slew(previous: number, input: number, milliseconds: number, dt: number) {
  if (!milliseconds) return input
  const travel = dt * 1000 / milliseconds
  return previous + Math.max(-travel, Math.min(travel, input - previous))
}
type Signals = Map<Parameter, number>

/** Adapters report channels in [0,1]. Every connection owns its trigger or
 * envelope, including during release. Editing an input replaces its routes
 * atomically and clears their state. */
export class Router {
  routes = { ...defaults }
  readonly levels = new Map<string, number>()
  private readonly latched = new Set<Route>()
  private readonly envelopes = new Map<Route, number>()
  private readonly active = new Set<string>()
  private readonly remainder: Signals = new Map()
  private audition: { id: string; value: number } | undefined
  last = ''
  sequence = 0
  testing = false
  offsets: ReadonlyMap<Parameter, number> = new Map()

  constructor(private readonly fire: (action: Command) => void) {}

  links(source: string) { return this.routes[source] }
  get busy() { return this.active.size > 0 }
  /** Includes the tail of a released envelope until it reaches zero. */
  activeInputs() { return this.active.values() }
  level(source: string) {
    return Math.max(this.levels.get(source) ?? 0, this.audition?.id === source ? this.audition.value : 0)
  }
  /** A display snapshot includes an audition, without mutating hardware state. */
  snapshot() {
    const levels = new Map(this.levels)
    if (this.audition) levels.set(this.audition.id, this.level(this.audition.id))
    return levels
  }
  /** Test can preview a control on the drawing, even without a device. */
  tryInput(id: string, value: number) {
    if (!this.testing) return
    const previous = this.audition?.id
    this.audition = id && value > 0 ? { id, value: Math.min(1, value) } : undefined
    if (previous && previous !== this.audition?.id) this.commands(previous)
    if (this.audition) {
      this.last = id
      this.active.add(id)
      this.commands(id)
    }
  }
  envelope(link: Route) { return this.envelopes.get(link) ?? 0 }
  signal(link: Route) {
    return isCommand(link.target) ? Number(this.latched.has(link)) : output(link, this.envelope(link))
  }
  protected repeatStep(id: string) {
    if (!this.testing && this.routes[id]?.some(link => link.target === 'step')) this.fire('step')
  }
  sample(source: string, level: number) {
    if (level > 0) {
      if (!this.levels.has(source)) {
        this.last = source
        this.sequence++
      }
      this.active.add(source)
      this.levels.set(source, Math.min(level, 1))
    } else this.levels.delete(source)
    this.commands(source)
  }
  /** A device going away must not leave a held fader writing through a
   * long release. The next frame still clears its contribution to the mix. */
  disconnect(source: string) {
    this.sample(source, 0)
    if (!this.level(source)) for (const link of this.links(source) ?? []) this.envelopes.delete(link)
  }
  private commands(source: string) {
    const level = this.level(source)
    for (const link of this.links(source) ?? []) {
      if (!isCommand(link.target)) continue
      const value = response(link.shape, level)
      const threshold = link.amount / 100
      if (value < threshold * .55) this.latched.delete(link)
      if (value < threshold || this.latched.has(link)) continue
      this.latched.add(link)
      if (!this.testing) this.fire(link.target)
      // Opening a modal can cancel the whole chord.
      if (!this.active.has(source)) break
    }
  }
  clear() {
    this.levels.clear()
    this.latched.clear()
    this.envelopes.clear()
    this.active.clear()
    this.remainder.clear()
    this.audition = undefined
    if (this.offsets.size) this.offsets = new Map()
  }
  test(on: boolean) {
    this.clear()
    this.testing = on
  }
  /** One displayed frame, including while paused. Hold routes modulate a
   * throwaway frame. Adjust routes make a single patch for the active scene. */
  advance(dt: number, base: Settings, motion: Map<string, number>) {
    motion.clear()
    if (!this.busy) return
    const rates: Signals = new Map()
    const offsets: Signals = new Map()
    for (const source of this.active) {
      const level = this.level(source)
      let ringing = false
      for (const link of this.links(source) ?? []) {
        const { target } = link
        if (isCommand(target)) continue
        const prior = this.envelope(link)
        const input = slew(prior, level, prior < level ? link.attack : link.release, dt)
        if (!input) {
          this.envelopes.delete(link)
          continue
        }
        this.envelopes.set(link, input)
        ringing = true
        if (this.testing) continue
        const strength = output(link, input)
        if (!strength) continue
        const key = slider(target)
        if (!key) motion.set(target, Math.max(motion.get(target) ?? 0, strength))
        else {
          const bank = link.mode === 'Hold' ? offsets : rates
          const sum = (bank.get(key) ?? 0) + (target[0] === '+' ? strength : -strength)
          if (sum) bank.set(key, sum)
          else bank.delete(key)
        }
      }
      if (!level && !ringing) this.active.delete(source)
    }
    if (offsets.size || this.offsets.size) this.offsets = offsets
    return this.adjust(rates, dt, base)
  }

  /** A full throw traverses a slider in three seconds. Preserve fractional
   * travel between frames, even for coarse sliders. */
  private adjust(rates: Signals, dt: number, base: Settings) {
    for (const key of this.remainder.keys()) if (!rates.get(key)) this.remainder.delete(key)
    let patch: Partial<Settings> | undefined
    for (const [key, rate] of rates) {
      if (!rate) continue
      const [, min, max, step] = controls[key]
      const travel = (this.remainder.get(key) ?? 0) + Math.max(-1, Math.min(1, rate)) * (max - min) * dt / 3
      const delta = Math.trunc(travel / step) * step
      const value = Math.max(min, Math.min(max, +(base[key] + delta).toFixed(8)))
      this.remainder.set(key, value === min && travel < 0 || value === max && travel > 0 ? 0 : travel - delta)
      if (delta && value !== base[key]) {
        patch ??= {}
        patch[key] = value
      }
    }
    return patch
  }
}
