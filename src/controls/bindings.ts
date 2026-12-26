import { assignable } from '../sim/destinations'
import { controls, type Parameter, type Settings } from '../sim/settings'

export const commands = {
  pause: 'Pause / resume', step: 'Single step', bullet: 'Frozen orbit',
  home: 'Reset camera', wide: 'Wide view', previous: 'Previous scene', next: 'Next scene',
  random: 'Random scene', flip: 'Turn upside down', hide: 'Show / hide controls',
  Orbit: 'Orbit tool', Pour: 'Pour tool', Splash: 'Splash tool', Skip: 'Skip tool', Drop: 'Drop tool',
  stick: 'Drop stick', loupe: 'Loupe', probe: 'Probe', photo: 'Photo', png: 'Quick PNG',
  copy: 'Copy PNG', record: 'Record video', replay: 'Instant replay', tours: 'Tour browser',
  mix: 'Crossfader', shuffle: 'Randomize', json: 'Scene JSON', explorer: 'Explorer',
  color: 'K0LORS', input: 'Input', mixer: 'Mixer', macros: 'Scene macros', math: 'Equations',
  bindings: 'KEYBINDINGZZZZZ',
}
export const movement = {
  forward: 'Fly forward', back: 'Fly back', left: 'Strafe left', right: 'Strafe right',
  rise: 'Rise', sink: 'Descend', boost: 'Boost',
  west: 'Orbit left', east: 'Orbit right', north: 'Orbit up', south: 'Orbit down',
  closer: 'Zoom in', farther: 'Zoom out',
}
export type Command = keyof typeof commands
export type Target = Command | keyof typeof movement | `+${Parameter}` | `-${Parameter}`
export type Routes = Record<string, Target>
export const defaults: Routes = {
  'pad:a0-': 'left', 'pad:a0+': 'right', 'pad:a1-': 'forward', 'pad:a1+': 'back',
  'pad:a2-': 'west', 'pad:a2+': 'east', 'pad:a3-': 'north', 'pad:a3+': 'south',
  'pad:b6': 'farther', 'pad:b7': 'closer', 'pad:b4': 'sink', 'pad:b5': 'rise',
  'pad:b0': 'pause', 'pad:b1': 'home', 'pad:b2': 'bullet', 'pad:b3': 'hide',
  'pad:b10': 'boost', 'pad:b14': 'previous', 'pad:b15': 'next', 'pad:b9': 'bindings',
  'key:w': 'forward', 'key:s': 'back', 'key:a': 'left', 'key:d': 'right',
  'key:q': 'sink', 'key:e': 'rise', 'key:shift': 'boost',
  'key: ': 'pause', 'key:.': 'step', 'key:b': 'bullet', 'key:r': 'home', 'key:shift+r': 'wide',
  'key:[': 'previous', 'key:]': 'next', 'key:0': 'random', 'key:i': 'flip', 'key:h': 'hide',
  'key:1': 'Orbit', 'key:2': 'Pour', 'key:3': 'Splash', 'key:4': 'Skip', 'key:5': 'Drop',
  'key:6': 'stick', 'key:7': 'loupe', 'key:p': 'probe', 'key:shift+p': 'photo',
  'key:c': 'png', 'key:shift+c': 'copy', 'key:v': 'record', 'key:u': 'replay',
  'key:f': 'tours', 'key:/': 'mix', 'key:x': 'shuffle', 'key:j': 'json',
  'key:n': 'explorer', 'key:y': 'explorer', 'key:g': 'color', 'key:o': 'input',
  'key:l': 'mixer', 'key:k': 'macros', 'key:m': 'math',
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

/** Each adapter reports independent channels in [0,1]. A command crosses a
 * threshold once. Continuous destinations take the strongest held source. */
export class Router {
  readonly levels = new Map<string, number>()
  private readonly latched = new Set<string>()
  private readonly remainder = new Map<Parameter, number>()
  routes = { ...defaults }
  last = ''
  /** Monitoring is local to the visible editor and never saved. */
  testing = false

  constructor(private readonly fire: (action: Command) => void) {}

  sample(source: string, level: number) {
    if (!(level > 0)) {
      this.levels.delete(source)
      this.latched.delete(source)
      if (!this.levels.size) this.remainder.clear()
      return
    }
    if (!this.levels.has(source)) this.last = source
    this.levels.set(source, Math.min(level, 1))
    if (level < .3) this.latched.delete(source)
    if (level < .55 || this.latched.has(source)) return
    this.latched.add(source)
    const action = this.routes[source]
    if (!this.testing && action && Object.hasOwn(commands, action)) this.fire(action as Command)
  }
  clear() {
    this.levels.clear()
    this.latched.clear()
    this.remainder.clear()
  }
  test(on: boolean) {
    this.clear()
    this.testing = on
  }
  /** A full throw traverses a slider in three seconds. Preserve fractional
   * travel between frames, even for coarse sliders. */
  advance(dt: number, base: Settings, motion: Map<string, number>) {
    motion.clear()
    if (this.testing || !this.levels.size) {
      this.remainder.clear()
      return
    }
    const rates = new Map<Parameter, number>()
    for (const [source, level] of this.levels) {
      const id = this.routes[source]
      if (!id || Object.hasOwn(commands, id)) continue
      if (Object.hasOwn(movement, id)) motion.set(id, Math.max(motion.get(id) ?? 0, level))
      else {
        const key = id.slice(1) as Parameter
        rates.set(key, (rates.get(key) ?? 0) + (id[0] === '+' ? level : -level))
      }
    }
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
