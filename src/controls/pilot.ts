import { Devices, keySource } from '@waterfallsim/studio/controls/devices'
import { response, shapes, type Shape } from '@waterfallsim/studio/controls/bindings'
import { neutral, type PilotInput, type Sticks } from '@waterfallsim/studio/scene/pathfinder'

export const pilotMap = {
  Forward: ['pad:a1-', 'key:w'], Reverse: ['pad:a1+', 'key:s'],
  Left: ['pad:a0-', 'key:a'], Right: ['pad:a0+', 'key:d'],
  Climb: ['pad:b7', 'key:e'], Descend: ['pad:b6', 'key:q'],
  'Look left': ['pad:a2-', 'key:arrowleft'], 'Look right': ['pad:a2+', 'key:arrowright'],
  'Look up': ['pad:a3-', 'key:arrowup'], 'Look down': ['pad:a3+', 'key:arrowdown'],
  'Bank left': ['pad:b4', 'key:z'], 'Bank right': ['pad:b5', 'key:x'],
  Precision: ['pad:b10', 'key:shift'], Play: ['pad:b0', 'key: '], Brake: ['pad:b1', 'key:b'],
  Fold: ['pad:b3', 'key:h'], Record: ['pad:b8', 'key:r'],
  Controls: ['pad:b9', 'key:c'],
  'Zoom in': ['pad:b12', 'key:='], 'Zoom out': ['pad:b13', 'key:-'],
} as const
export type PilotAction = keyof typeof pilotMap
export const actions = Object.keys(pilotMap) as PilotAction[]
const storage = 'waterfallsim.pathfinder.controls.1'

// An exclusive context. The shared adapter still handles neutral on focus,
// lost controllers and stick normalization. No writes to the desktop layout.
export class PilotControls {
  readonly device = new Devices(() => {})
  readonly touch = new Map<PilotAction, number>()
  readonly assignments = new Map<string, PilotAction>()
  private down = new Set<PilotAction>()
  private velocity = neutral()
  private layout = new Map<PilotAction, string>()
  zone = 0
  inverted = false
  curve: Shape = 'Late'
  lag = 120
  saved = true
  testing = false
  learning?: PilotAction

  constructor() {
    this.device.routes = {}
    try {
      const data = JSON.parse(localStorage.getItem(storage) || '{}')
      if (shapes.includes(data.curve)) this.curve = data.curve
      if (data.zone >= 5 && data.zone <= 50) this.zone = Number(data.zone)
      if (data.lag >= 0 && data.lag <= 600) this.lag = Number(data.lag)
      this.inverted = data.inverted === true
      for (const a of actions) {
        const id = data.layout?.[a]
        if (typeof id === 'string' && /^(pad|raw):(b\d+|a\d+[+-])$/.test(id)) this.layout.set(a, id)
      }
    } catch { this.saved = false }
    this.indexLayout()
  }
  // Keep the map the mirror is observing up to date across Learn and reset.
  private indexLayout() {
    this.assignments.clear()
    for (const action of actions) {
      this.assignments.set(this.source(action), action)
      this.assignments.set(pilotMap[action][1], action)
    }
    // Precision is a held modifier. These commands still work with Shift.
    this.assignments.set('key:shift+r', 'Record')
    this.assignments.set('key:shift+c', 'Controls')
  }
  save() {
    try {
      const { curve, zone, inverted, lag } = this
      localStorage.setItem(storage, JSON.stringify({ curve, zone, inverted, lag, layout: Object.fromEntries(this.layout) }))
      this.saved = true
    } catch { this.saved = false }
  }
  source(a: PilotAction) { return this.layout.get(a) ?? pilotMap[a][0] }
  level(a: PilotAction) {
    return Math.max(this.device.level(this.source(a)), this.device.level(pilotMap[a][1]), this.touch.get(a) ?? 0)
  }
  get sticks(): Sticks {
    return [this.level('Right') - this.level('Left'), this.level('Reverse') - this.level('Forward'),
      this.level('Look right') - this.level('Look left'), this.level('Look down') - this.level('Look up'),
      this.level('Climb') - this.level('Descend')]
  }
  learn(a: PilotAction) {
    this.clear()
    this.learning = a
    this.device.learn = id => {
      const old = this.assignments.get(id)
      if (old) this.layout.set(old, this.source(a))
      this.layout.set(a, id)
      this.indexLayout()
      this.clear()
      this.save()
    }
  }
  reset() {
    this.clear()
    this.layout.clear()
    this.indexLayout()
    this.zone = 0
    this.lag = 120
    this.curve = 'Late'
    this.inverted = false
    this.save()
  }
  clear() {
    delete this.learning
    this.device.learn = undefined
    this.device.clear()
    this.down.clear()
    this.touch.clear()
    this.velocity = neutral()
  }
  key(e: KeyboardEvent, fire: (action: PilotAction) => void, leave: () => void) {
    if (e.key === 'Escape') {
      if (!e.repeat) {
        if (this.learning) this.clear()
        else if (this.testing) fire('Controls')
        else leave()
      }
      return true
    }
    if (!this.testing) return this.press(e, fire)
    const source = keySource(e)
    if (!source) return false
    if (this.assignments.get(source) === 'Controls') {
      if (!e.repeat) fire('Controls')
    } else this.device.press(e)
    return true
  }
  press(e: KeyboardEvent, fire: (action: PilotAction) => void) {
    const key = keySource(e)
    const action = key && this.assignments.get(key)
    if (!action) return false
    // A short tap may begin and end before the next animation frame.
    this.device.press(e)
    if (!e.repeat) {
      this.down.add(action)
      fire(action)
    }
    return true
  }
  read(dt: number, pads: readonly (Gamepad | null)[], deadZone: number, command: (a: PilotAction) => void): PilotInput {
    this.device.deadZone = this.zone ? this.zone / 100 : deadZone
    const connected = this.device.hasPad
    this.device.poll(pads, undefined, this.assignments)
    if (connected && !this.device.hasPad) this.velocity = neutral()
    if (this.learning) return neutral()
    for (const a of actions) {
      const v = this.level(a)
      if (v < .3) this.down.delete(a)
      if (v >= .55 && !this.down.has(a)) {
        this.down.add(a)
        if (!this.testing || a === 'Controls') command(a)
      }
    }
    if (this.testing) return neutral()
    const diff = (a: PilotAction, b: PilotAction) => response(this.curve, this.level(a)) - response(this.curve, this.level(b))
    const next = {
      drive: diff('Forward', 'Reverse'), strafe: diff('Right', 'Left'), lift: diff('Climb', 'Descend'),
      turn: diff('Look right', 'Look left'), tilt: diff('Look up', 'Look down') * (this.inverted ? -1 : 1),
      bank: diff('Bank left', 'Bank right'), zoom: diff('Zoom in', 'Zoom out'),
    }
    const alpha = this.lag ? 1 - Math.exp(-dt * 1000 / this.lag) : 1
    for (const k of Object.keys(next) as (keyof typeof next)[]) {
      this.velocity[k] += (next[k] - this.velocity[k]) * alpha
      if (Math.abs(this.velocity[k]) < .0001) this.velocity[k] = 0
    }
    this.velocity.fine = this.level('Precision') > .5
    return { ...this.velocity }
  }
}
