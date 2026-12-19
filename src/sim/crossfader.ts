import { snapshotLfo } from './modulation'
import { presetPatch, validateSettings } from './config'
import { preset, presets, type Settings } from './settings'
import { defaultSlides, morph, type SlideFrame, type SlideOptions } from './slides'
import { readShape, transitionDefaults, type TransitionShape } from './transition'

export type Side = 'A' | 'B'
export type MorphMode = 'Soft morph' | 'Cascade morph'
export type SceneSlot = { index: number; settings: Settings }

type SavedSlot = { preset: string; patch: Partial<Settings> }
export interface CrossfaderState {
  a: SavedSlot
  b: SavedSlot
  position: number
  swapped: boolean
  mode: MorphMode
  shape: Partial<TransitionShape>
  seconds: number
  loop: boolean
}

export const opposite = (side: Side): Side => (side === 'A' ? 'B' : 'A')
const invalid = () => new Error('Invalid scene crossfader')

// Stable names survive gallery reordering. Edited endpoints can use the same
// preset, so save overrides independently, including fractional slider values.
function saveSlot({ index, settings }: SceneSlot): SavedSlot {
  const scene = presets[index]
  if (!scene) throw invalid()
  return { preset: scene.name, patch: structuredClone(presetPatch(index, settings)) }
}

function readSlot(slot: SavedSlot): SceneSlot {
  const index = presets.findIndex((p) => p.name === slot?.preset)
  const patch = slot?.patch
  if (index < 0 || !patch || typeof patch !== 'object' || Array.isArray(patch)) throw invalid()
  const original = preset(index)
  if (Object.keys(patch).some((k) => !Object.hasOwn(original, k))) throw invalid()
  return { index, settings: validateSettings({ ...original, ...patch }) }
}

// The two slots have fixed identities in the renderer. Swap only mirrors the
// controls, so a moving seam, both cameras and the running simulations survive.
export class Crossfader {
  private left: SceneSlot
  private right: SceneSlot
  private phase = 0
  private swapped = false
  private velocity = 0
  seconds = 4
  loop = false
  mode: MorphMode
  shape: TransitionShape

  constructor(
    source: SceneSlot,
    target = (source.index + 1) % presets.length,
    options: SlideOptions = defaultSlides,
  ) {
    this.left = { ...source }
    this.right = { index: target, settings: preset(target, source.settings) }
    this.mode = options.mode === 'Cascade morph' ? options.mode : 'Soft morph'
    this.shape = { ...transitionDefaults, ...readShape(options) }
  }

  get position() {
    return this.swapped ? 1 - this.phase : this.phase
  }
  get reverse() {
    return this.phase > 0.5
  }
  get side(): Side {
    return this.reverse === this.swapped ? 'A' : 'B'
  }
  get running() {
    return this.velocity !== 0
  }
  get active() {
    return this.reverse ? this.right : this.left
  }

  slot(side: Side) {
    return (side === 'A') !== this.swapped ? this.left : this.right
  }

  swap() {
    this.swapped = !this.swapped
  }

  private assign(side: Side, slot: SceneSlot) {
    if ((side === 'A') !== this.swapped) this.left = slot
    else this.right = slot
  }

  choose(side: Side, index: number) {
    this.stop()
    this.assign(side, { index, settings: preset(index, this.active.settings) })
  }

  // The quality and output format are properties of one shared display.
  display({ quality, size, hdr }: Settings) {
    for (const scene of [this.left, this.right]) {
      const old = scene.settings
      if (old.quality !== quality || old.size !== size || old.hdr !== hdr)
        scene.settings = { ...old, quality, size, hdr }
    }
  }

  edit(settings: Settings) {
    this.stop()
    this.active.settings = settings
    this.display(settings)
  }

  // Capture the dials into a single editable scene with the nearer landscape.
  // Moving to that endpoint avoids interpolating the captured values twice.
  capture(side: Side) {
    const { index, settings } = this.frame()
    this.assign(side, { index, settings })
    this.seek(side === 'A' ? 0 : 1)
  }

  seek(position: number) {
    this.stop()
    if (!Number.isFinite(position)) return
    const p = Math.min(1, Math.max(0, position))
    this.phase = this.swapped ? 1 - p : p
  }

  stop() {
    this.velocity = 0
  }

  play() {
    this.velocity = this.reverse ? -1 : 1
  }

  advance(dt: number) {
    if (!this.running || !Number.isFinite(dt) || dt <= 0) return false
    this.phase += (this.velocity * dt) / this.seconds
    if (this.phase >= 1 || this.phase <= 0) {
      if (!this.loop) {
        this.phase = Math.max(0, Math.min(1, this.phase))
        this.stop()
      } else {
        // Reflect the overshoot so a long frame doesn't change the tempo.
        const cycle = ((this.phase % 2) + 2) % 2
        this.phase = cycle <= 1 ? cycle : 2 - cycle
        if (cycle === 0) this.velocity = 1
        else if (cycle === 1) this.velocity = -1
        else if (cycle > 1) this.velocity *= -1
      }
    }
    return true
  }

  frame(): SlideFrame {
    const { settings: a } = this.left
    const { settings: b } = this.right
    const { mode, shape, phase, active } = this
    const stage = (surface: Settings) =>
      phase === 0 || phase === 1
        ? surface
        : morph(a, b, phase, mode === 'Cascade morph', shape.stagger / 100, surface)
    return {
      shape,
      mode,
      progress: phase,
      settings: stage(active.settings),
      target: stage(this.reverse ? a : b),
      index: active.index,
      visibility: 1,
      incoming: this.reverse,
      swap: false,
      complete: false,
    }
  }

  serialize(signalTime?: number): CrossfaderState {
    // Only the active simulation and its time travel with a scene link.
    // Restore its completed feedback tick before the next fader move.
    const save = (side: Side) => {
      const slot = this.slot(side)
      if (signalTime === undefined || slot !== this.active) return saveSlot(slot)
      const frame = snapshotLfo(this.frame().settings, signalTime)
      return saveSlot({ index: slot.index, settings: { ...slot.settings, lfoClock: frame.lfoClock } })
    }
    return {
      a: save('A'),
      b: save('B'),
      position: this.position,
      swapped: this.swapped,
      mode: this.mode,
      shape: readShape(this.shape),
      seconds: this.seconds,
      loop: this.loop,
    }
  }

  static restore(value: unknown) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid()
    const { a, b, position, mode, swapped, seconds, loop, shape } = value as CrossfaderState
    if (
      !Number.isFinite(position) ||
      position < 0 ||
      position > 1 ||
      (mode !== 'Soft morph' && mode !== 'Cascade morph') ||
      typeof swapped !== 'boolean' ||
      typeof loop !== 'boolean' ||
      !Number.isFinite(seconds) ||
      seconds < 0.25 ||
      seconds > 30 ||
      !shape ||
      typeof shape !== 'object' ||
      Array.isArray(shape) ||
      Object.keys(shape).some((key) => !Object.hasOwn(transitionDefaults, key))
    )
      throw invalid()
    const left = readSlot(swapped ? b : a)
    const right = readSlot(swapped ? a : b)
    const mix = new Crossfader(left, right.index)
    mix.right = right
    mix.mode = mode
    mix.shape = { ...transitionDefaults, ...readShape(shape) }
    mix.swapped = swapped
    mix.loop = loop
    mix.seconds = seconds
    mix.seek(position)
    mix.display(mix.active.settings)
    return mix
  }
}
