import type { ListenerPatch } from '@waterfallsim/studio/scene/listener-controls'
import { fullSweep, mirrorSweep, validSweep, SweepClock, type Sweep } from '@waterfallsim/studio/scene/sweep'
import type { Coverage } from '@waterfallsim/studio/scene/zone-effects'
import { carryFeedback, snapshotLfo } from '@waterfallsim/studio/scene/modulation'
import { presetIndex, presetPatch, restorePatch, validateSettings } from '@waterfallsim/studio/scene/config'
import type { LinkScenes } from '@waterfallsim/studio/scene/link-releases'
import { keepBlend } from '@waterfallsim/studio/scene/frames'
import { onPatternClock } from '@waterfallsim/studio/scene/px24'
import { initialClock, preset, presets, type Settings } from '@waterfallsim/studio/scene/settings'
import { isLayer, readSwitcher, saveSwitcher, switcherDefaults, switchSeconds, type Switcher } from '@waterfallsim/studio/scene/switcher'
import { defaultSlides, pairedMorph, type SlideFrame, type SlideOptions } from '@waterfallsim/studio/scene/slides'
import { readShape, transitionDefaults, type TransitionShape } from '@waterfallsim/studio/scene/transition'

export type Side = 'A' | 'B'
export type MorphMode = 'Soft morph' | 'Cascade morph' | 'Match'
/** The marks are those of SceneOwner. They are never saved with the mix. */
export type SceneSlot = { index: number; settings: Settings; shared?: boolean | undefined; edited?: boolean | undefined; steered?: boolean | undefined
  /** The scene before, which the picture shows until this one can be shown. */
  before?: SceneSlot | undefined
  waiting?: (() => boolean) | undefined }

type SavedSlot = { preset: string; patch: Partial<Settings> }
export interface CrossfaderState {
  a: SavedSlot
  b: SavedSlot
  position: number
  swapped: boolean
  coverage?: Coverage
  switcher?: Partial<Switcher>
  holdBaseAudio?: boolean
  mode: MorphMode
  shape: Partial<TransitionShape>
  seconds: number
  glideMs?: number
  loop: boolean
  sweep?: Sweep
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

function readSlot(slot: SavedSlot, scenes?: LinkScenes): SceneSlot {
  const index = presetIndex(slot?.preset)
  return { index, settings: validateSettings(restorePatch(index, slot?.patch, invalid, slot?.preset, scenes)) }
}

// The two slots have fixed identities in the renderer. Swap only mirrors the
// controls, so a moving seam, both cameras and the running simulations survive.
export class Crossfader {
  private left: SceneSlot
  private right: SceneSlot
  private phase = 0
  private swapped = false
  private velocity = 0
  private pair?: ReturnType<typeof pairedMorph>
  // Keep the pointer and the audible/rendered position separate. Browser
  // input may be much faster than a GPU frame. Only the newest point matters.
  private destination: number | undefined
  /** Where the fader was put while the other deck could not be shown yet. */
  private later: number | undefined
  /** Duration of the single pass requested after this particular move. */
  private queuedSweep: number | undefined
  private rate = 0
  coverage?: Coverage
  /** The TOASTER takes over from the morph while this is set. */
  switcher?: Switcher
  holdBaseAudio = false
  /** Only a move of the shared fader survives Cancel with sound off.
   * A deck's own saved level can change just by moving across it. */
  listenerLevel: number | undefined
  readBeat?: () => { tick: number; tempo: number }
  // The mix clock owns the armed move, even with both views closed.
  private waitSeconds = 0
  private passTempo = 0
  glideMs = 110
  seconds = 4
  private cycling = false
  private range: Readonly<Sweep> = fullSweep
  private clock?: SweepClock

  get loop() {
    return this.cycling
  }
  set loop(value: boolean) {
    if (value === this.cycling) return
    this.cycling = value
    if (!value) this.stop()
    else if (this.running && !this.waiting) this.restartClock()
  }
  get sweep(): Readonly<Sweep> {
    return this.swapped ? mirrorSweep(this.range) : this.range
  }
  set sweep(value: Sweep) {
    if (!validSweep(value)) throw invalid()
    this.range = Object.freeze(this.swapped ? mirrorSweep(value) : { ...value })
    if (this.running && !this.waiting && this.loop) this.restartClock()
  }
  private restartClock() {
    this.clock = new SweepClock(this.range, this.passTime, this.phase, this.clock?.backward)
    this.phase = this.clock.advance(0)
  }
  mode: MorphMode
  shape: TransitionShape

  constructor(
    source: SceneSlot,
    target = (source.index + 1) % presets.length,
    options: SlideOptions = defaultSlides,
  ) {
    this.left = { ...source }
    this.right = { index: target, settings: preset(target, source.settings) }
    this.mode = options.mode === 'Cascade morph' || options.mode === 'Match' ? options.mode : 'Soft morph'
    this.shape = { ...transitionDefaults, ...readShape(options) }
  }

  get flipped() {
    return this.swapped
  }
  get position() {
    return this.swapped ? 1 - this.phase : this.phase
  }
  get moving() {
    return this.running || this.destination !== undefined || this.later !== undefined
  }
  get dial() {
    const p = this.later ?? this.destination ?? this.phase
    return this.swapped ? 1 - p : p
  }
  /** The second scene lies over or inside the first, which keeps the camera. */
  get layered() {
    return !!this.coverage || this.videoLayer
  }
  get videoLayer() {
    return !!this.switcher && isLayer(this.switcher.name)
  }
  /** Unswapped fader position in the audio graph. Layers can leave the
   * first deck's sound alone even at full picture travel. */
  get audioProgress() {
    return this.videoLayer && this.holdBaseAudio ? 0 : this.phase
  }
  clearSwitcher() {
    if (this.waiting) this.stop()
    this.holdBaseAudio = false
    delete this.switcher
  }
  /** Hand the mix to the TOASTER, or change something of it there. */
  switchTo(patch: Partial<Switcher>) {
    delete this.coverage
    const wasLayer = this.videoLayer
    if (this.waiting && ((patch.beats !== undefined && patch.beats !== this.switcher?.beats) || (patch.name && patch.name !== this.switcher?.name))) this.stop()
    this.switcher = { ...(this.switcher ?? switcherDefaults), ...patch }
    if (wasLayer !== this.videoLayer) this.holdBaseAudio = this.videoLayer
  }
  private rightIsNear(phase: number) {
    // At exactly 50% a hard Match cut already shows the arriving world.
    // A double-click on the slider lands precisely on this frame.
    return (
      phase > 0.5 ||
      (phase === 0.5 && !this.coverage && !this.switcher && this.mode === 'Match' && this.shape.matchBlend === 0)
    )
  }
  private reversedAt(phase: number) {
    return !this.layered && this.rightIsNear(phase)
  }
  get near(): Side {
    return this.rightIsNear(this.phase) === this.swapped ? 'A' : 'B'
  }
  get reverse() {
    // A material reveal never gives the background camera control.
    return this.reversedAt(this.phase)
  }
  get side(): Side {
    return this.reverse === this.swapped ? 'A' : 'B'
  }
  get waiting() {
    return this.waitSeconds > 0
  }
  get running() {
    return this.velocity !== 0 || this.waiting
  }
  get moveTempo() {
    return this.running ? this.passTempo : this.readBeat?.().tempo ?? 0
  }
  get passTime() {
    return this.switcher ? switchSeconds(this.switcher, this.seconds, this.moveTempo) : this.seconds
  }
  get nextAction() {
    if (!this.videoLayer) return `Take to ${opposite(this.near)}`
    return this.rightIsNear(this.phase) ? 'Hide layer' : 'Show layer'
  }
  take() {
    this.seek(this.near === 'B' ? 0 : 1)
  }
  get active() {
    return this.reverse ? this.right : this.left
  }

  slot(side: Side) {
    return (side === 'A') !== this.swapped ? this.left : this.right
  }
  /** The scene of a deck that the picture shows. */
  shown(side: Side) {
    const slot = this.slot(side)
    return slot.before ?? slot
  }
  /** The picture shows something of this deck. */
  shows(side: Side) {
    return this.slot(side) === this.active || (this.phase > 0 && (this.layered || this.phase < 1))
  }

  swap() {
    this.queuedSweep = undefined
    if (this.waiting) this.stop()
    this.swapped = !this.swapped
  }

  private assign(side: Side, slot: SceneSlot) {
    if ((side === 'A') !== this.swapped) this.left = slot
    else this.right = slot
  }

  /** Put a scene on a deck. Everything edits and saves it from now on. A deck on
   * screen can play on with the one before, until `arrive`. */
  choose(side: Side, index: number, playOn = false) {
    this.stop()
    const before = playOn ? this.shown(side) : undefined
    this.assign(side, { index, settings: preset(index, this.active.settings), before })
  }
  /** Show a chosen scene that is ready, or all of them. One at a time, since
   * what the second one needs depends on the first. */
  arrive(all = false) {
    const arrived: Side[] = []
    for (const side of ['A', 'B'] as const) {
      const slot = this.slot(side)
      if (!slot.before || (!all && (arrived.length || slot.waiting?.()))) continue
      slot.before = slot.waiting = undefined
      arrived.push(side)
    }
    return arrived
  }

  // A saved mix can have different levels. Synchronizing the display
  // must not promote a deck's volume to the listener's master fader.
  display({ quality, size, hdr }: Settings) {
    this.listen({ quality, size, hdr })
  }
  listen(patch: ListenerPatch, otherLevel = patch.audioLevel) {
    if (patch.audioLevel !== undefined || otherLevel !== undefined)
      this.listenerLevel = patch.audioLevel === otherLevel ? patch.audioLevel : undefined
    for (const deck of [this.left, this.right]) {
      const { quality = deck.settings.quality, size = deck.settings.size, hdr = deck.settings.hdr } = patch
      const level = deck === this.active ? patch.audioLevel : otherLevel
      for (const scene of deck.before ? [deck, deck.before] : [deck]) {
        const old = scene.settings, audioLevel = level ?? old.audioLevel
        if (old.quality !== quality || old.size !== size || old.hdr !== hdr || old.audioLevel !== audioLevel)
          scene.settings = carryFeedback(old, { ...old, quality, size, hdr, audioLevel })
      }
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
    // A replacement deck starts at zero. Give it its own feedback history
    // and keep the current simulation's edit timestamps on this side.
    const captured =
      side === this.side
        ? keepBlend(settings)
        : { ...settings, lfoClock: settings.lfoClock.time ? initialClock : settings.lfoClock, px24: onPatternClock(settings.px24) }
    // It holds something of both, so it is someone else's if either is.
    const shared = !!(this.shown('A').shared || this.shown('B').shared)
    this.assign(side, { index, settings: captured, shared, edited: true })
    this.seek(side === 'A' ? 0 : 1)
  }

  /** Stay at this end until the other deck can be shown, and go to the fader then. */
  postpone(end: number) {
    if (this.phase === end) return
    this.later = this.phase
    this.phase = end
  }

  // A key seek is held at the end of the fader. A drag only has a
  // destination. For an ordinary glide, keep saving the displayed frame.
  private pendingPhase(waitingForPartner: boolean) {
    return this.later ?? (waitingForPartner ? this.destination : undefined)
  }

  private catchUp(waitingForPartner = false) {
    const phase = this.pendingPhase(waitingForPartner)
    if (phase === undefined) return false
    this.phase = phase
    this.later = undefined
    return true
  }

  /** The mix ends, so nothing waits any longer. Says whether something did. */
  hurry(waitingForPartner = false) {
    const chosen = this.arrive(true).length > 0
    const moved = this.catchUp(waitingForPartner)
    this.stop()
    return moved || chosen
  }

  seek(position: number) {
    this.stop()
    this.later = undefined
    if (!Number.isFinite(position)) return
    const p = Math.min(1, Math.max(0, position))
    this.phase = this.swapped ? 1 - p : p
  }

  follow(position: number) {
    if (!Number.isFinite(position)) return
    this.queuedSweep = undefined
    const p = Math.min(1, Math.max(0, position))
    this.velocity = this.waitSeconds = 0
    this.later = undefined
    delete this.clock
    this.destination = this.swapped ? 1 - p : p
  }

  stop() {
    this.queuedSweep = undefined
    this.waitSeconds = this.velocity = this.rate = 0
    delete this.clock
    this.destination = undefined
  }

  // Exact integration of a critically damped spring. Glide is the time to
  // cover 95% of a step. A reversal sheds momentum before it can overshoot.
  private glide(target: number, dt: number) {
    const delta = this.phase - target
    if (this.glideMs && delta !== 0) {
      // For error x = phase − target, x″ + 2ωx′ + ω²x = 0 has a repeated root −ω.
      // Hence x(t) = [x₀ + (v₀ + ωx₀)t] exp(−ωt). From rest, (1 + u) exp(−u) = .05
      // at u = ωt ≈ 4.7438645. Dividing by glideMs/1000 gives ω in s⁻¹.
      const omega = 4743.8645 / this.glideMs
      // Equal signs for v and x mean motion away from the target. Otherwise each
      // frame inherits both x and x′. From rest at 0 heading to 1, a single 110 ms
      // step and eleven 10 ms steps both reach .950000 at the default glide.
      const v = this.rate * delta > 0 ? 0 : this.rate
      const pull = v + omega * delta
      const decay = Math.exp(-omega * dt)
      const remaining = (delta + pull * dt) * decay
      if (remaining * delta > 0 && Math.abs(remaining) > 0.00004) {
        this.phase = target + remaining
        this.rate = (v - omega * pull * dt) * decay
        return
      }
    }
    this.phase = target
    this.stop()
  }

  /** Playing now would forget a destination that the other deck is still
   * preparing. A replacement move cancels the pass even at the same dial. */
  sweepOnce(seconds: number, waitingForPartner = false) {
    if (waitingForPartner && this.moving) {
      this.queuedSweep = seconds
      return false
    }
    this.loop = false
    this.seconds = seconds
    this.play()
    return true
  }

  /** The partner is ready. Start at the requested position exactly once. */
  resumeSweep() {
    const seconds = this.queuedSweep
    if (seconds === undefined) return false
    this.seek(this.dial)
    return this.sweepOnce(seconds)
  }

  /** The tempo is sampled once for an automatic pass. The manual seconds
   * remain intact when the operator changes back from beats. */
  play() {
    this.stop()
    this.later = undefined
    const beat = this.switcher?.beats && this.readBeat?.()
    this.passTempo = beat && Number.isFinite(beat.tempo) && beat.tempo > 0 ? beat.tempo : 0
    if (beat && this.passTempo && Number.isFinite(beat.tick)) {
      // Four sixteenths per beat gives 60/(4 BPM) seconds per tick. From tick 6.5
      // at 120 BPM the wait to tick 8 is 187.5 ms. At 8 itself the outer remainder
      // makes it zero.
      const sixteenths = (4 - (beat.tick % 4)) % 4
      this.waitSeconds = sixteenths * 15 / this.passTempo
    }
    if (!this.waiting) this.beginPass()
  }
  private beginPass() {
    this.velocity = this.rightIsNear(this.phase) ? -1 : 1
    if (this.loop) this.restartClock()
  }

  advance(dt: number) {
    if (!this.moving || !Number.isFinite(dt) || dt <= 0) return false
    if (this.catchUp()) return true
    if (this.waiting) {
      const delay = Math.min(this.waitSeconds, dt)
      this.waitSeconds -= delay
      if (this.waiting) return false
      this.beginPass()
      // With a wait of 187.5 ms, a 200 ms frame still contains 12.5 ms of travel.
      dt -= delay
    }
    if (this.destination !== undefined) {
      this.glide(this.destination, dt)
      return true
    }
    if (this.clock) {
      if (this.passTime !== this.clock.duration) this.clock.retime(this.passTime)
      this.phase = this.clock.advance(dt)
      return true
    }
    this.phase += (this.velocity * dt) / this.passTime
    // A beat can leave zero travel time, or too little to move off 1 after rounding.
    if (this.velocity > 0 ? this.phase >= 1 : this.phase <= 0) {
      this.phase = Math.max(0, Math.min(1, this.phase))
      this.stop()
    }
    return true
  }

  frame(audition?: Settings): SlideFrame {
    return this.frameAt(this.phase, this.left.before ?? this.left, this.right.before ?? this.right, audition)
  }

  /** Resolve a waiting move without advancing the picture or clearing the decks' waits. */
  pendingFrame(waitingForPartner: boolean) {
    const phase = this.pendingPhase(waitingForPartner)
    if (phase !== undefined || this.left.before || this.right.before)
      return this.frameAt(phase ?? this.phase, this.left, this.right)
  }

  private frameAt(phase: number, from: SceneSlot, to: SceneSlot, audition?: Settings): SlideFrame {
    const reverse = this.reversedAt(phase)
    const a = audition && !reverse ? audition : from.settings
    const b = audition && reverse ? audition : to.settings
    const { mode, shape } = this, active = reverse ? to : from
    if (this.coverage)
      return {
        coverage: this.coverage,
        shape,
        mode,
        progress: phase,
        settings: a,
        target: b,
        index: active.index,
        visibility: 1,
        incoming: false,
        swap: false,
        complete: false,
      }
    let left = a,
      right = b
    // A switcher shows two finished pictures, so each scene stays as it is.
    const { switcher } = this
    if (mode !== 'Match' && !switcher) {
      if (this.pair?.from !== a || this.pair.to !== b) this.pair = pairedMorph(a, b)
      ;[left, right] = this.pair.at(phase, mode === 'Cascade morph', shape.stagger / 100)
    }
    return {
      ...(switcher && { switcher }),
      shape,
      mode,
      progress: phase,
      settings: reverse ? right : left,
      target: reverse ? left : right,
      index: active.index,
      visibility: 1,
      incoming: reverse,
      swap: false,
      complete: false,
    }
  }

  serialize(signalTime?: number, pending = this.pendingFrame(false)): CrossfaderState {
    const active = (pending?.incoming ?? this.reverse) ? this.right : this.left
    const phase = pending?.progress ?? this.phase
    // Only the active simulation and its time travel with a scene link.
    // Restore its completed feedback tick before the next fader move.
    const save = (side: Side) => {
      const slot = this.slot(side)
      if (slot !== active) {
        const saved = saveSlot(slot)
        if (saved.patch.lfoClock?.time) delete saved.patch.lfoClock
        if (saved.patch.px24) saved.patch.px24 = onPatternClock(saved.patch.px24)
        return saved
      }
      if (signalTime === undefined || slot.before) return saveSlot(slot)
      const frame = snapshotLfo((pending ?? this.frame()).settings, signalTime)
      return saveSlot({ index: slot.index, settings: { ...slot.settings, lfoClock: frame.lfoClock } })
    }
    return {
      a: save('A'),
      b: save('B'),
      position: this.swapped ? 1 - phase : phase,
      swapped: this.swapped,
      ...(this.coverage ? { coverage: this.coverage } : {}),
      ...(this.switcher ? { switcher: saveSwitcher(this.switcher) } : {}),
      ...(this.videoLayer && this.holdBaseAudio ? { holdBaseAudio: true } : {}),
      mode: this.mode,
      shape: readShape(this.shape),
      seconds: this.seconds,
      glideMs: this.glideMs,
      loop: this.loop,
      ...(this.range === fullSweep ? {} : { sweep: this.sweep }),
    }
  }

  static restore(value: unknown, scenes?: LinkScenes) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw invalid()
    const { a, b, position, mode, coverage, switcher, holdBaseAudio, swapped, seconds, glideMs, loop, sweep, shape } =
      value as CrossfaderState
    if (
      !Number.isFinite(position) ||
      position < 0 ||
      position > 1 ||
      (mode !== 'Match' && mode !== 'Soft morph' && mode !== 'Cascade morph') ||
      (coverage !== undefined && coverage !== 'through' && coverage !== 'zones') ||
      (holdBaseAudio !== undefined && typeof holdBaseAudio !== 'boolean') ||
      typeof swapped !== 'boolean' ||
      typeof loop !== 'boolean' ||
      (sweep !== undefined && !validSweep(sweep)) ||
      !Number.isFinite(seconds) ||
      seconds < 0.25 ||
      seconds > 30 ||
      (glideMs !== undefined && (!Number.isInteger(glideMs) || glideMs < 0 || glideMs > 500)) ||
      !shape ||
      typeof shape !== 'object' ||
      Array.isArray(shape) ||
      Object.keys(shape).some((key) => !Object.hasOwn(transitionDefaults, key))
    )
      throw invalid()
    const left = readSlot(swapped ? b : a, scenes)
    const right = readSlot(swapped ? a : b, scenes)
    const mix = new Crossfader(left, right.index)
    mix.right = right
    mix.mode = mode
    if (coverage) mix.coverage = coverage
    else if (switcher !== undefined) mix.switcher = readSwitcher(switcher)
    // Old files have no audio preference. They must still follow the fader.
    mix.holdBaseAudio = mix.videoLayer && holdBaseAudio === true
    mix.shape = { ...transitionDefaults, ...readShape(shape) }
    mix.swapped = swapped
    mix.loop = loop
    if (sweep) mix.sweep = sweep
    mix.seconds = seconds
    if (glideMs !== undefined) mix.glideMs = glideMs
    mix.seek(position)
    // Older files included a second checkpoint without its simulation.
    // Reaching that timestamp on a fresh deck would abruptly change phase.
    const other = mix.slot(opposite(mix.side)).settings
    if (other.lfoClock.time) other.lfoClock = initialClock
    other.px24 = onPatternClock(other.px24)
    mix.display(mix.active.settings)
    return mix
  }
}
