import { folded, pathValue, perlin, probabilityGate, squished } from '@waterfallsim/studio/scene/generative-wave'
import { envelopeLength, envelopeLevel, type EnvelopeShape } from '@waterfallsim/studio/scene/envelope-shape'
import { checkRouteUnits, type RouteUnits } from '@waterfallsim/studio/scene/route-units'
import { applyPattern, position, retimePattern, valueAt, type Pattern } from '@waterfallsim/studio/scene/px24'
import { carryMix, mixTimed, sampleMix } from '@waterfallsim/studio/scene/signal-mix'
import { playOctopus } from '@waterfallsim/studio/scene/octopus'
import { modulationClocks as internal } from '@waterfallsim/studio/scene/setting-options'
import { perLfo, routeBits, sidechainBit } from '@waterfallsim/studio/scene/lfo-sources'
import { controlOwner } from '@waterfallsim/studio/scene/control-owner'
export { sameControls, carryFeedback } from '@waterfallsim/studio/scene/control-owner'
import { feedsBack, listensTo, routesFor, type MasterGroup, type RoutePlan } from '@waterfallsim/studio/scene/route-plan'
import { bindWorks } from '@waterfallsim/studio/scene/headworks'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { slideHolds } from '@waterfallsim/studio/scene/rock-slide'
import { weatherActive } from '@waterfallsim/studio/scene/forecast-cycle'
import { combineRoutes, rangeValue } from '@waterfallsim/studio/scene/route-value'
export { rangePosition } from '@waterfallsim/studio/scene/route-value'
import { routedMacros, writeMaster } from '@waterfallsim/studio/scene/macros'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { holdInput, type Held } from '@waterfallsim/studio/scene/drivers'
import { hasMixture } from '@waterfallsim/studio/scene/liquid-mix'
import { applyAir, airState } from '@waterfallsim/studio/scene/environment'
import { hasIceCone } from '@waterfallsim/studio/scene/ice-cone'
import { depthFor, firstSceneLane, isPictureLane, pictureTarget, scoreSource } from '@waterfallsim/studio/scene/scene-signals'
import { copySettings, draftFrame } from '@waterfallsim/studio/scene/frames'
import { channels, controls, initialClock, type ChainLane, type Channel, type LfoClock, type Parameter, type RouteRange, type Settings } from '@waterfallsim/studio/scene/settings'
export { channels, type Channel }

export { assignable } from '@waterfallsim/studio/scene/destinations'

export function destination(key: Parameter) {
  return (internal.has(key) && key !== 'tempo' ? 'LFO ' + key.slice(-1) + ' · ' : '') + controls[key][0]
}
export function frequency(s: Settings, id: Channel) {
  return s[`sync${id}`] ? s.tempo / 60 / s[`division${id}`] : s[`rate${id}`]
}

/** The envelope of one LFO, apart from its letter. */
export const envelopeOf = (s: Settings, id: Channel): EnvelopeShape => ({
  delay: s[`delay${id}`],
  attack: s[`attack${id}`],
  decay: s[`decay${id}`],
  sustain: s[`sustain${id}`],
  hold: s[`hold${id}`],
  release: s[`release${id}`],
  attackCurve: s[`attackCurve${id}`],
  decayCurve: s[`decayCurve${id}`],
  releaseCurve: s[`releaseCurve${id}`],
})

/** How many seconds into its envelope an LFO is. */
export function envelopePosition(s: Settings, id: Channel, t: number, length: number) {
  const elapsed = Math.max(0, t - s.lfoClock.triggers[channels.indexOf(id)]!)
  return s[`loop${id}`] ? elapsed % length : Math.min(length, elapsed)
}

export function lfoEnvelope(s: Settings, id: Channel, t: number) {
  if (!s[`envelope${id}`]) return 1
  const shape = envelopeOf(s, id)
  return envelopeLevel(shape, envelopePosition(s, id, t, envelopeLength(shape)))
}

/** What its envelope leaves of one thing. Everything but its target is at full
 * strength. */
function opened(s: Settings, id: Channel, t: number, target: Settings['envelopeToA']) {
  return s[`envelopeTo${id}`] === target ? lfoEnvelope(s, id, t) : 1
}

/** The waves with only two levels. They have no peaks to fold. */
const flat: ReadonlySet<Settings['shapeA']> = new Set(['Square', 'Clock pulse', 'Probability gate'])

/** Where an LFO is in its run at this moment, in cycles. */
function turns(s: Settings, id: Channel, t: number) {
  const clock = s.lfoClock
  return clock.cycles[channels.indexOf(id)]! + (t - clock.time) * frequency(s, id) + s[`phase${id}`] / 360
}

/** The wave of one LFO at a place in its run: squished, folded, then sized. Its
 * envelope can open any one of the three. */
function waveAt(s: Settings, id: Channel, raw: number, t: number) {
  // A control sample landing exactly on a wrap or half-cycle must choose
  // the same side of the discontinuity after fractional frame additions.
  // Thirty additions of 1/60 yield 0.49999999999999994. At 1 Hz the unsnapped
  // square still reads +1 there, while sampling once at .5 s gives −1.
  const boundary = Math.round(2 * raw) / 2
  const phase = Math.abs(raw - boundary) < 1e-10 ? boundary : raw
  const shape = s[`shape${id}`]
  const lean = s[`squish${id}`] * opened(s, id, t, 'Squish')
  const wave = waveform(shape, id, squished(phase, lean), 1, s[`chance${id}`])
  return opened(s, id, t, 'Depth') * (flat.has(shape) ? wave : folded(wave, s[`fold${id}`] * opened(s, id, t, 'Fold')))
}

/** One LFO from −1 to 1, before its depth.
 *
 * FM adds the wave of a second LFO to the phase of this one. At 100 % that is a
 * whole cycle back and forth, so the speed rises and falls by 2π times the rate
 * of the second: 0.1 Hz swings a 1 Hz LFO from 0.37 to 1.63 Hz. The second one
 * plays as it would without FM of its own. Two LFOs can then bend each other,
 * and any moment can be read straight from the clock. */
export function oscillator(s: Settings, id: Channel, t: number) {
  const fm = s[`fm${id}`], from = s[`fmFrom${id}`]
  const push = fm ? fm / 100 * opened(s, id, t, 'FM') * waveAt(s, from, turns(s, from, t), t) : 0
  return waveAt(s, id, turns(s, id, t) + push, t)
}

/** The unwrapped phase seeds each random step. Menus sample this function
 * at unity without consulting the transport or advancing the scene. */
export function waveform(shape: Settings['shapeA'], id: Channel, phase: number, level = 1, chance = 50) {
  const f = phase - Math.floor(phase)
  switch (shape) {
    case 'Sine':
      return level * Math.sin(Math.PI * 2 * f)
    case 'Triangle':
      return level * (1 - 4 * Math.abs(f - 0.5))
    case 'Square':
      return f < 0.5 ? level : -level
    case 'Saw':
      return level * (2 * f - 1)
    case 'Brownian':
    case 'Lorenz':
    case 'Logistic map':
      return level * pathValue(shape, id, phase)
    case 'Perlin noise':
      return level * perlin(id, phase)
    case 'Probability gate':
      return level * probabilityGate(id, phase, chance)
    case 'Clock pulse':
      return f < .25 ? level : -level
    case 'Hold':
    case 'Smooth random': {
      const random = (index: number) => {
        const x = Math.sin(index * 17.87 + id.charCodeAt(0)) * 32442
        return 2 * (x - Math.floor(x)) - 1
      }
      const index = Math.floor(phase)
      // f²(3 − 2f) runs from 0 to 1 with slope 6f(1 − f). Adjacent spans share a
      // value and meet with zero speed even when the next random step heads the
      // other way.
      const here = random(index)
      return (
        level * (shape === 'Hold' ? here : here + (random(index + 1) - here) * f * f * (3 - 2 * f))
      )
    }
  }
}

export type MappingEdit = {
  units?: RouteUnits
  key: Parameter
  bit: number
  amount: number
  range?: RouteRange | null
  lane?: ChainLane | 0
}

export function selectLane(current: Settings['chainLanes'], key: Parameter, lane: ChainLane | 0) {
  const chainLanes = { ...current }
  if (lane) chainLanes[key] = lane
  else delete chainLanes[key]
  return { chainLanes }
}

/** A single number drives the whole bank as before. A live detector can also
 * supply a different sample for each destination, including macro faders. */
export interface ChainDetector {
  readonly value: number
  lane?(id: ChainLane): number
  readTick?(surface?: Settings): number | undefined
  /** Recent straight beats with the audio clock frozen at this read. */
  readPulse?(surface?: Settings): ((secondsAgo: number) => number | undefined) | undefined
  /** Settings under someone's hand. LFOs and sound wait. */
  held?(surface?: Settings): ReadonlyMap<Parameter, Held> | undefined
}
export type ChainSignal = number | ChainDetector

function signalFor(base: Settings, key: Parameter, input: ChainSignal, t: number, scene: Settings, tick?: number) {
  return laneValue(base.chainLanes[key] ?? 0, input, t, scene, tick)
}

function laneValue(lane: ChainLane | 0, input: ChainSignal, t: number, scene: Settings, tick?: number) {
  const score = lane && scoreSource(lane)
  if (score) return score.signal(scene, tick ?? (t * scene.audioTempo) / 15, score.id)
  if (typeof input === 'number') return input
  return lane && input.lane ? input.lane(lane) : input.value
}

/** The scale at which a source of this depth reaches both ends of a range. */
export const fittingScale = (depth: number) => Math.min(100, 100 / (Math.abs(depth) || 100))

export type Wiring = Pick<Settings, 'routes' | 'routeAmounts' | 'routeRanges' | 'chainLanes'>
/** Edit a mapping without sharing a nested object with the original preset. */
export function editMapping(base: Wiring, { key, bit, amount, range, lane, units }: MappingEdit) {
  checkRouteUnits(key, bit, units)
  if (bit === 16 && isPictureLane(lane ?? base.chainLanes[key] ?? 0) && !pictureTarget(key))
    throw Error('Choose a visual control, water sound or effect for a color source.')
  const routes = { ...base.routes, [key]: (base.routes[key] ?? 0) | bit }
  const routeAmounts = { ...base.routeAmounts, [key]: { ...base.routeAmounts[key], [bit]: amount } }
  const routeRanges = { ...base.routeRanges }
  if (range !== undefined) {
    const maps = { ...routeRanges[key] }
    if (range === null) delete maps[bit]
    else maps[bit] = range
    if (Object.keys(maps).length) routeRanges[key] = maps
    else delete routeRanges[key]
  }
  const source = bit === 16 && lane !== undefined ? selectLane(base.chainLanes, key, lane) : undefined
  return { routes, routeAmounts, routeRanges, ...source }
}

function apply(
  base: Settings,
  out: Settings,
  keys: Parameter[],
  signals: number[],
  input: ChainSignal,
  t: number,
  tick: number | undefined,
  linked?: ReadonlySet<Parameter>,
  score = base,
  stepValue?: number,
) {
  let beforePicture: number | undefined
  for (const key of keys) {
    const mask = base.routes[key]!
    const amounts = base.routeAmounts[key]
    const ranges = base.routeRanges[key]
    const source = stepValue ?? (linked?.has(key) ? out[key] : base[key])
    let delta = 0,
      mapped = 0,
      weight = 0,
      rangeMoves = false
    for (let i = 0; i < routeBits.length; i++) {
      const bit = routeBits[i]!
      if (!(mask & bit)) continue
      const amount = amounts?.[bit] ?? 1
      const mic = bit === sidechainBit
      if (mic && isPictureLane(base.chainLanes[key] ?? 0)) {
        if (!pictureTarget(key)) continue
        // The detector is the last source. Keep the unhindered LFO and macro
        // result for arms that cannot listen to a picture, even at a clip.
        if (key === base.octopus.source) beforePicture = combineRoutes(key, source, mapped, weight, delta, rangeMoves)
      }
      const signal = mic ? signalFor(base, key, input, t, score, tick) : signals[i]!
      const range = ranges?.[bit]
      if (!range) {
        delta += signal * amount
        continue
      }
      const scene = (base.chainLanes[key] ?? 0) >= firstSceneLane
      const flip = mic && (signal < 0 || (!scene && signal === 0 && base.chainDepth < 0))
      const depth = range.sourceMin === undefined ? 1 : depthFor(base, base.chainLanes[key] ?? 0) / 100
      const target = rangeValue(key, range, signal, mic, flip !== (amount < 0), depth)
      // Even several ranges parked on the input must preserve it exactly.
      rangeMoves ||= amount !== 0 && target !== source
      mapped += target * Math.abs(amount)
      weight += Math.abs(amount)
    }
    out[key] = combineRoutes(key, source, mapped, weight, delta, rangeMoves)
  }
  return beforePicture
}

// Existing patterns take the last word. With Layer on, the step becomes
// the base of the same signed amounts, curves and ranges as a manual dial.
// The DAW can apply this pass to each enabled MIDI track in turn.
export function sequenceFrame(pattern: Pattern, base: Settings, out: Settings, t: number, input: ChainSignal, tick?: number, tempo = base.audioTempo) {
  applyPattern(pattern, tempo, t, out, tick, base.audioSwing)
  for (const lane of pattern.lanes) {
    if (!lane.layered || lane.muted || !base.routes[lane.key]) continue
    apply(base, out, [lane.key], out.lfoClock.signals, input, t, tick, undefined, out, out[lane.key])
  }
}

// All feedback paths read the same previous sample. A fixed control clock makes
// loops independent of frame cadence and of the order mappings were added in.
const samples = 120
const checkpointSeconds = 30
const cache = new WeakMap<Settings, LfoClock>()
// A morph also moves the speeds of the oscillators. The new speed times the
// whole time of the scene is another place in the wave, and in an old scene
// whole rounds away. So a scene that changes on its way keeps, for each of
// them, what its phase is ahead of its speed times the clock. It stays at zero
// until a speed moves. An edit starts from the phase it finds, see retune.
interface Run {
  frame: Settings; clock: LfoClock; time: number; speeds: number[]; ahead: number[]
  /** The same for the sound of this scene alone, and when it was last asked for. */
  sound?: { time: number; ahead: number[] }
}
const runs = new WeakMap<Settings, Run>()
const shifted = (clock: LfoClock, ahead: number[]) =>
  ahead.some(Boolean) ? { ...clock, cycles: clock.cycles.map((cycles, i) => cycles + ahead[i]!) } : clock
function running(base: Settings, clock: LfoClock, t: number): LfoClock {
  const owner = controlOwner(base), before = runs.get(owner)
  let run = before
  // The water runs on the control grid, whose last tick lies just behind the picture.
  if (!before || before.clock !== clock || before.time > t + 1 / samples + 1e-10)
    run = { frame: base, clock, time: t, speeds: channels.map((id) => frequency(base, id)), ahead: perLfo() }
  else if (before.frame !== base) {
    const speeds = channels.map((id) => frequency(base, id))
    run = { ...before, frame: base, time: t, speeds, ahead: aheadOf(before, speeds, t) }
  }
  if (run !== before) runs.set(owner, run!)
  return shifted(clock, run!.ahead)
}
// At elapsed time T, evaluating the new speed over the whole interval would add
// (f_new − f_old)T cycles at once. Adding (f_old − f_new)T to the offset cancels
// that jump while leaving the new speed intact.
/** What the phase of a scene is ahead of these speeds. */
const aheadOf = ({ ahead, speeds: before, clock }: Run, speeds: number[], t: number) =>
  ahead.map((cycles, i) => cycles + (before[i]! - speeds[i]!) * (t - clock.time))
/** The picture of a mix blends the speeds of both scenes. The sound of each
 * goes on at its own, from the phase in which the mix found it. */
export function ownPace(base: Settings, clock: LfoClock, t: number): LfoClock {
  const run = runs.get(controlOwner(base))
  if (run?.clock !== clock) return clock
  if (!run.sound || Math.abs(t - run.sound.time) > .5)
    run.sound = { time: t, ahead: aheadOf(run, channels.map((id) => frequency(base, id)), t) }
  run.sound.time = t
  return shifted(clock, run.sound.ahead)
}

// A delayed frame can straddle a tempo change. The player may even have
// queued a full pair at the previous tempo. Use its actual timestamps,
// estimating from the last tick only outside the available history.
type ScoreTime = ((time: number) => number) | null
function scoreTime(base: Settings, input: ChainSignal, end: number): ScoreTime {
  if (typeof input === 'number') return null
  const recent = input.readPulse?.(base)
  const now = recent ? recent(0) : input.readTick?.(base)
  if (now === undefined || !Number.isFinite(now)) return null
  // At 120 BPM, 125 ms is one sixteenth. Rewinding from tick 40 by that much gives
  // 39. If the tempo just doubled from 60 BPM, the recorded tick at that time is
  // 39.5.
  const offset = now - end * base.audioTempo / 15
  return time => {
    if (time === end) return now
    const tick = recent?.(end - time)
    return tick !== undefined && Number.isFinite(tick) ? tick : offset + time * base.audioTempo / 15
  }
}

function sample(
  base: Settings, t: number, plan: RoutePlan, input: ChainSignal = 0,
  out = copySettings(base), pace = running, clockOnly = false, transport?: ScoreTime,
) {
  const held = typeof input === 'number' ? undefined : input.held?.(base)
  // What someone holds stands still before a macro passes it on or an LFO
  // runs at it. So their targets do not jump when it is taken.
  const keepHeld = () => { if (held) for (const [key, setting] of held) out[key] = setting.valueIn(base) }
  const { feedback, clocks, early, driver, followers, score, direct, linked, arms, cross } = plan
  const { source, targets } = base.octopus
  if (arms) {
    // Clear a released hand and last tick's output on a reused frame.
    out[source] = base[source]
    for (const target of targets) out[target.key] = base[target.key]
  }
  // Every follower in one sample hears the same transport position.
  const timed = clockOnly ? plan.timedClock : plan.timed
  const at = transport === undefined && timed ? scoreTime(base, input, t) : transport
  const step = at?.(t)
  const run = (group: MasterGroup, signals: number[], time: number, tick: number | undefined, scene = base) => {
    if (!group.keys.length) return
    apply(base, out, group.keys, signals, input, time, tick, undefined, scene)
    keepHeld()
    for (const master of group.routes) writeMaster(base, out, master.key, master.targets)
  }
  // Only routes into oscillator controls participate in the feedback loop.
  // Walk the score at the start of each interval, including during catch-up.
  // During a multi-tick advance the live audio clock is already at the
  // end of the frame. Keep that anchor fixed while walking earlier ticks.
  const feedbackAt = (clock: LfoClock) => {
    const tick = at?.(clock.time)
    run(clocks, clock.signals, clock.time, tick)
    apply(base, out, feedback, clock.signals, input, clock.time, tick, linked)
    keepHeld()
  }
  const origin = t + 1e-10 < base.lfoClock.time ? initialClock : base.lfoClock
  let clock = origin
  if (feedback.length || clocks.keys.length) {
    const owner = controlOwner(base)
    const prior = cache.get(owner)
    if (prior && prior.time <= t + 1e-10 && prior.time >= origin.time) clock = prior
    const tick = Math.floor((t - origin.time) * samples + 1e-8)
    let start = Math.round((clock.time - origin.time) * samples)
    // Ordinary playback advances a few ticks at a time. Files always have a
    // recent checkpoint. Bound work on a discontinuous seek without history
    // by jumping the carrier forward before integrating the last second.
    if (tick - start > samples * checkpointSeconds) {
      // At 120 Hz a gap of 3600 ticks integrates all 3600. A gap of 3601
      // integrates only the final 120. A self-modulated oscillator can land at a
      // different phase here than after continuous playback.
      start = tick - samples
      const elapsed = start / samples
      clock = {
        ...origin,
        time: origin.time + elapsed,
        cycles: channels.map((id, i) => origin.cycles[i]! + elapsed * frequency(base, id)),
      }
    }
    for (let j = start; j < tick; j++) {
      out.lfoClock = clock
      feedbackAt(clock)
      const time = origin.time + (j + 1) / samples
      // Match initialClock and the song reader. Restoring a reordered clock looks like an edit to history.
      clock = {
        time,
        cycles: channels.map((id, i) => clock.cycles[i]! + frequency(out, id) / samples),
        signals: channels.map((id) => (oscillator(out, id, time) * out[`depth${id}`]) / 100),
        triggers: clock.triggers,
      }
    }
    cache.set(owner, clock)
    feedbackAt(clock)
  } else if (origin === base.lfoClock) clock = pace(base, origin, t)
  out.lfoClock = {
    ...clock,
    time: t,
    cycles: channels.map((id, i) => clock.cycles[i]! + Math.max(0, t - clock.time) * frequency(out, id)),
  }
  const signals = channels.map((id) => (oscillator(out, id, t) * out[`depth${id}`]) / 100)
  out.lfoClock.signals = signals
  // Checkpoints only need phase. The direct controls were already sampled
  // for this frame and must not poll the detector again.
  if (clockOnly) return out
  // Score sources follow the written pattern on the same transport as SC.
  // Sampling before the arms also breaks a loop back into a drum control.
  const mix = base.octopus.mix
  if (mix) sampleMix(base, out, mix, t, pace, 1 / samples, signals, lane => laneValue(lane, input, t, base, step))
  run(early, signals, t, step)
  if (score.length) apply(base, out, score, signals, input, t, step, linked)
  keepHeld()
  let beforePicture: number | undefined
  const followScore = cross && (() => {
    run(cross.late, signals, t, step, out)
    if (cross.figure.length) playOctopus(base, out, cross.figure, beforePicture)
    if (cross.written.length) apply(base, out, cross.written, signals, input, t, step, linked)
    if (cross.played.length) apply(base, out, cross.played, signals, input, t, step, linked, out)
    keepHeld()
  })
  if (followScore && !cross?.afterArms) followScore()
  let sequenced: number | undefined
  if (arms) {
    // A score feeding the input observes the pattern before the arms
    // change it. A follower downstream of an arm hears the new pattern.
    run(driver, signals, t, step, arms.writtenDriver ? base : out)
    if (arms.input.length) beforePicture = apply(base, out, arms.input, signals, input, t, step, linked, arms.writtenInput ? base : out)
    keepHeld()
    if (arms.inputLane && base.px24 && !held?.has(source)) {
      sequenced = valueAt(arms.inputLane, position(base.px24, base.audioTempo, t, step, base.audioSwing))
      if (arms.inputLane.layered && base.routes[source]) {
        // Only eligible arms hear the routed step. Keep the original input
        // for score, pitch and other destinations that PX-24 cannot drive.
        const original = out[source]
        apply(base, out, [source], signals, input, t, step, undefined, out, sequenced)
        sequenced = out[source]
        out[source] = original
      }
      // A press must retain the unsequenced input for restricted arms.
      beforePicture ??= out[source]
    }
    beforePicture = holdInput(out, base, held?.get(source), beforePicture)
    playOctopus(base, out, arms.figure, beforePicture)
    if (arms.score.length) apply(base, out, arms.score, signals, input, t, step, linked)
    if (cross?.armReads.length) apply(base, out, cross.armReads, signals, input, t, step, linked, out)
    keepHeld()
    if (cross?.afterArms) followScore?.()
  }
  run(followers, signals, t, step, out)
  if (arms) playOctopus(base, out, arms.controls, beforePicture, sequenced)
  apply(base, out, direct, signals, input, t, step, linked, out)
  keepHeld()
  if (base.px24?.on) {
    sequenceFrame(base.px24, base, out, t, input, step)
    keepHeld()
  }
  if (slideHolds('lip', base)) out.lip = base.lip
  return respectSourcePower(base, out)
}

// Resolve this after every controller, including PX-24, on the sampled
// frame only. Keep routes, the recording, shared tide and mixer independent.
export function respectSourcePower(base: Settings, out: Settings) {
  if (base.stoppedVoices) for (const key of base.stoppedVoices) if (!base[key]) out[key] = 0
  if (base.fallsOff && !base.audioRoar && !base.audioSpray && !base.audioDrops)
    out.audioRoar = out.audioSpray = out.audioDrops = 0
  return out
}

// Checkpoint a long-running feedback loop on export. Save the completed
// control tick so fractional-frame progress resumes on the same sample grid.
export function snapshotLfo(base: Settings, t: number) {
  const keys = Object.keys(base.routes) as Parameter[]
  if (!keys.some((key) => feedsBack(base, key))) {
    // Stopped or shared between two scenes, it goes on from the same phase.
    const clock = keys.length || base.octopus?.mix ? running(base, base.lfoClock, t) : base.lfoClock
    if (clock === base.lfoClock) return base
    const cycles = channels.map((id, i) => clock.cycles[i]! + (t - clock.time) * frequency(base, id))
    return { ...base, lfoClock: { ...clock, time: t, cycles } }
  }
  // External input and time spent between A/B endpoints cannot be
  // reconstructed from a static scene, even during the first bar.
  if (!cache.has(controlOwner(base)) && t - base.lfoClock.time < checkpointSeconds) return base
  sample(base, t, routesFor(base, keys), 0, draftFrame(base), running, true)
  return { ...base, lfoClock: cache.get(controlOwner(base))! }
}
// Anchor phase at the edit so changing speed never multiplies the new rate by
// the entire scene age. Envelope triggers share the same pause-aware clock.
export function retune(base: Settings, next: Settings, t: number, input: ChainSignal = 0): Settings {
  return retuneEdit(base, { ...next }, t, input)
}

/** Finish a fresh edit owned by the caller. The full patch is already a
 * private copy, so repeated drag events need no further scene copies. */
export function retuneEdit(base: Settings, next: Settings, t: number, input: ChainSignal = 0): Settings {
  const keys = Object.keys(base.routes) as Parameter[]
  // A sidechain can drive an oscillator rate through a master. Keep only
  // the clock, using a temporary frame for all other sampled values.
  const clock = sample(base, t, routesFor(base, keys), input, draftFrame(base), running, true).lfoClock
  const triggers = channels.map((id, i) =>
    next[`envelope${id}`] && (!base[`envelope${id}`] || next[`loop${id}`] !== base[`loop${id}`])
      ? t
      : next.lfoClock.triggers[i]!,
  )
  next.macroMap = routedMacros(next)
  retimePattern(base, next, t)
  next.lfoClock = { ...clock, triggers }
  if (next.octopus?.mix) {
    carryMix(base, next, running)
    carryMix(base, next, ownPace)
  }
  // In a mix the sound of the scene is in another phase, and stays in it.
  const { sound, ahead } = runs.get(controlOwner(base)) ?? {}
  if (sound) runs.set(next, { frame: next, clock: next.lfoClock, time: t, speeds: channels.map((id) => frequency(next, id)), ahead: perLfo(),
    sound: { ...sound, ahead: sound.ahead.map((cycles, i) => cycles - ahead![i]!) } })
  return next
}

// Disconnecting the last route does not release the hand. Keep a pressed
// input and its arms together without advancing an otherwise idle clock.
function unrouted(base: Settings, input: ChainSignal, copy: (scene: Settings) => Settings) {
  if (typeof input === 'number' || !base.octopus?.targets.length) return base
  const held = input.held?.(base)
  if (!held?.size) return base
  const { source, targets } = base.octopus
  const hand = held.get(source)
  if (!hand && !targets.some(t => held.has(t.key))) return base
  const out = copy(base)
  if (hand && !slideHolds(source, base)) {
    out[source] = hand.valueIn(base)
    playOctopus(base, out, targets, holdInput(out, base, hand, undefined))
  }
  for (const target of targets) {
    const child = held.get(target.key)
    if (child) out[target.key] = child.valueIn(base)
  }
  if (slideHolds('lip', base)) out.lip = base.lip
  return respectSourcePower(base, out)
}

function modulated(base: Settings, t: number, input: ChainSignal, pace: typeof running, copy: (s: Settings) => Settings) {
  const keys = Object.keys(base.routes) as Parameter[]
  if (!keys.length && !base.octopus?.mix && !base.px24?.on && t >= base.lfoClock.time) return unrouted(base, input, copy)
  return sample(base, t, routesFor(base, keys), input, copy(base), pace)
}

export function modulate(base: Settings, t: number, input: ChainSignal = 0, pace = running) {
  return modulated(base, t, input, pace, copySettings)
}

/** Writable changes over a stable patch for the audio clock. Keep this
 * view internal and materialize it before passing it to editors or workers. */
export function modulationFrame(base: Settings, t: number, input: ChainSignal) {
  const result = modulated(base, t, input, running, draftFrame)
  return result === base ? draftFrame(base) : result
}

// Only the freshly sampled settings belong to this frame. Reuse them for
// ice and mixture adjustments without mutating the editable scene.
type Clock = Pick<Simulation, 'signalTime' | 'time'> & Partial<Pick<Simulation, 'airMotion' | 'works'>>
export function liveSettings(base: Settings, sim: Clock, input: ChainSignal = 0, pace = running) {
  const state = modulate(base, sim.signalTime, input, pace)
  const live = state === base ? airState(base, sim.time, sim.airMotion) : applyAir(state, sim.time, sim.airMotion)
  return sim.works && worksRunning(live) ? bindWorks(live === base ? copySettings(base) : live, sim.works) : live
}

// The public liveSettings API returns an enumerable scene for editors,
// serialization and capture. A draw only needs a read-through view.
export function renderSettings(base: Settings, sim: Clock, input: ChainSignal = 0, pace = running) {
  const keys = Object.keys(base.routes) as Parameter[]
  if (!keys.length && !base.octopus?.mix && !base.px24?.on && sim.signalTime >= base.lfoClock.time) return frameAir(unrouted(base, input, draftFrame), sim)
  const live = applyAir(sample(base, sim.signalTime, routesFor(base, keys), input, draftFrame(base), pace), sim.time, sim.airMotion)
  return sim.works && worksRunning(live) ? bindWorks(live, sim.works) : live
}

function frameAir(source: Settings, sim: Clock) {
  const live = source.iceHours || source.iceGrowth || hasIceCone(source) || hasMixture(source) || weatherActive(source, sim.airMotion)
    ? applyAir(draftFrame(source), sim.time, sim.airMotion) : source
  return sim.works && worksRunning(live) ? bindWorks(live === source ? draftFrame(source) : live, sim.works) : live
}

/** Integrate modulated settings on the control grid, including partial
 * intervals on high refresh displays. Keep simulation and signal clocks
 * separate. A route into speed must not change the oscillator's own rate. */
export function advanceLive(
  sim: Simulation,
  seconds: number,
  base: Settings,
  first?: Settings,
  detector?: ChainDetector,
) {
  if (sim.paused || seconds <= 0) return 0
  const keys = Object.keys(base.routes) as Parameter[]
  if (!keys.length && !base.octopus?.mix && !base.px24?.on) return sim.advance(seconds, first ?? renderSettings(base, sim, detector))
  const origin = base.lfoClock.time <= sim.signalTime + 1e-10 ? base.lfoClock.time : 0
  const end = sim.signalTime + Math.min(seconds, 0.1)
  let tick = Math.floor((sim.signalTime - origin) * samples + 1e-8)
  let steps = 0
  // Reuse a single private control frame. Derived properties such as ice
  // thickness and viscosity are applied separately when a mix needs them.
  let frame: Settings | undefined
  // Share only within this advance. The next edit or deck can replace
  // any route, score lane, automatic macro bank or arm.
  let plan: RoutePlan | undefined
  // The rendered preview samples the live audio clock at the end of the
  // frame. Reconstruct the earlier score positions, including interval
  // zero. Read once even when the sound clock is currently unavailable.
  const transport = detector && ((base.px24?.on && base.px24.sync) || mixTimed(base.octopus.mix)
    || keys.some(key => listensTo(base, key)))
    ? scoreTime(base, detector, end) : null
  const start = sim.signalTime
  while (end - sim.signalTime > 1e-12) {
    const t = origin + tick / samples
    tick++
    const dt = Math.min(end, origin + tick / samples) - sim.signalTime
    if (first && !transport && Math.abs(t - start) < 1e-10) steps += sim.advance(dt, first)
    else {
      plan ??= routesFor(base, keys)
      frame = sample(base, t, plan, detector, frame ?? draftFrame(base), running, false, transport)
      steps += sim.advance(dt, frameAir(frame, sim))
    }
  }
  // Complete the last control interval with the detector that actually
  // sounded during it. A save or device disconnect can follow immediately.
  if (detector && (plan ? plan.feedback.length || plan.clocks.keys.length : keys.some(key => feedsBack(base, key))))
    sample(base, sim.signalTime, plan ?? routesFor(base, keys), detector, frame ?? draftFrame(base), running, true, transport)
  return steps
}
