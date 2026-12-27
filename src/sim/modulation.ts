import { playOctopus } from './octopus'
import { modulationClocks as internal } from './setting-options'
import { controlOwner } from './control-owner'
export { sameControls, carryFeedback } from './control-owner'
import { grainSource, type GrainScore } from './grain-score'
import { drumVelocityKeys } from './break-score'
import { bindWorks } from './headworks'
import { worksRunning } from './headworks-design'
import { slideHolds } from './rock-slide'
import { weatherActive } from './forecast-cycle'
import { isMacro, macroKeys, type MacroKey, type MacroTarget } from './macro-dials'
import { logarithmicDial } from './dials'
import { macros, routedMacros, writeMaster } from './macros'
import type { Simulation } from './dynamics'
import { holdInput, type Held } from './drivers'
import { hasMixture } from './liquid-mix'
import { applyAir, airState } from './environment'
import { hasIceCone } from './ice-cone'
import { firstSceneLane, isPictureLane, pictureTarget, scoreSource } from './scene-signals'
import { copySettings, draftFrame } from './frames'
import { channels, controls, initialClock, type ChainLane, type Channel, type LfoClock, type Parameter, type RouteRange, type Settings } from './settings'
export { channels, type Channel }

export { assignable } from './destinations'

export function destination(key: Parameter) {
  return (internal.has(key) && key !== 'tempo' ? 'LFO ' + key.slice(-1) + ' · ' : '') + controls[key][0]
}
export function frequency(s: Settings, id: Channel) {
  return s[`sync${id}`] ? s.tempo / 60 / s[`division${id}`] : s[`rate${id}`]
}

export function envelopeTimes(s: Settings, id: Channel, t: number) {
  const attack = s[`attack${id}`],
    decay = s[`decay${id}`],
    sustain = s[`sustain${id}`] / 100
  const hold = s[`hold${id}`],
    release = s[`release${id}`]
  const duration = attack + decay + hold + release
  const elapsed = Math.max(0, t - s.lfoClock.triggers[channels.indexOf(id)]!)
  const position = s[`loop${id}`] ? elapsed % duration : Math.min(duration, elapsed)
  return { attack, decay, sustain, hold, release, duration, position }
}

export function lfoEnvelope(s: Settings, id: Channel, t: number) {
  if (!s[`envelope${id}`]) return 1
  const { attack, decay, sustain, release, duration, position } = envelopeTimes(s, id, t)
  if (position < attack) return position / attack
  if (position < attack + decay) return 1 - ((1 - sustain) * (position - attack)) / decay
  return sustain * Math.min(1, (duration - position) / release)
}

export function oscillator(s: Settings, id: Channel, t: number) {
  const i = channels.indexOf(id)
  const clock = s.lfoClock
  const raw = clock.cycles[i]! + (t - clock.time) * frequency(s, id) + s[`phase${id}`] / 360
  // A control sample landing exactly on a wrap or half-cycle must choose
  // the same side of the discontinuity after fractional frame additions.
  const boundary = Math.round(2 * raw) / 2
  const phase = Math.abs(raw - boundary) < 1e-10 ? boundary : raw
  return waveform(s[`shape${id}`], id, phase, lfoEnvelope(s, id, t))
}

/** The unwrapped phase seeds each random step. Menus sample this function
 * at unity without consulting the transport or advancing the scene. */
export function waveform(shape: Settings['shapeA'], id: Channel, phase: number, level = 1) {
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
    case 'Hold':
    case 'Smooth random': {
      const random = (index: number) => {
        const x = Math.sin(index * 17.87 + id.charCodeAt(0)) * 32442
        return 2 * (x - Math.floor(x)) - 1
      }
      const index = Math.floor(phase)
      const here = random(index)
      return (
        level * (shape === 'Hold' ? here : here + (random(index + 1) - here) * f * f * (3 - 2 * f))
      )
    }
  }
}

export type MappingEdit = {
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
  const lane = base.chainLanes[key]
  const score = lane && scoreSource(lane)
  if (score) return score.signal(scene, tick ?? (t * scene.audioTempo) / 15, score.id)
  if (typeof input === 'number') return input
  return lane && input.lane ? input.lane(lane) : input.value
}

/** The scale at which a source of this depth reaches both ends of a range. */
export const fittingScale = (depth: number) => Math.min(100, 100 / (Math.abs(depth) || 100))

export type Wiring = Pick<Settings, 'routes' | 'routeAmounts' | 'routeRanges' | 'chainLanes'>
/** Edit a mapping without sharing a nested object with the original preset. */
export function editMapping(base: Wiring, { key, bit, amount, range, lane }: MappingEdit) {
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

const unit = (v: number) => Math.min(1, Math.max(0, v))
/** Depth is already applied to both source signals. Oscillators are bipolar,
 * the detector opens from silence. Reverse a route before shaping its curve. */
export function rangePosition(range: RouteRange, signal: number, mic: boolean, reverse: boolean) {
  let u = mic ? unit(Math.abs(signal) * range.scale) : unit(0.5 + 0.5 * signal * range.scale)
  if (reverse) u = 1 - u
  return u ** range.curve
}

// Absolute mappings share the destination proportionally. Keep the
// original value for any unused weight, then add relative modulation.
function combined(key: Parameter, source: number, mapped: number, weight: number, delta: number) {
  const [, min, max, step] = controls[key]
  const origin = weight > 1 ? mapped / weight : source * (1 - weight) + mapped
  const x = logarithmicDial(key) ? origin * (max / min) ** delta : origin + (max - min) * delta
  return Math.max(min, Math.min(max, step === 1 ? Math.round(x) : x))
}

function apply(
  base: Settings,
  out: Settings,
  keys: Parameter[],
  signals: number[],
  input: ChainSignal,
  t: number,
  tick: number | undefined,
  linked?: Set<Parameter>,
  score = base,
) {
  let beforePicture: number | undefined
  for (const key of keys) {
    const mask = base.routes[key]!
    const amounts = base.routeAmounts[key]
    const ranges = base.routeRanges[key]
    const source = linked?.has(key) ? out[key] : base[key]
    let delta = 0,
      mapped = 0,
      weight = 0
    for (let i = 0; i <= channels.length; i++) {
      const bit = 1 << i
      if (!(mask & bit)) continue
      const amount = amounts?.[bit] ?? 1
      const mic = bit === 16
      if (mic && isPictureLane(base.chainLanes[key] ?? 0)) {
        if (!pictureTarget(key)) continue
        // The detector is the last bit. Keep the unhindered LFO and macro
        // result for arms that cannot listen to a picture, even at a clip.
        if (key === base.octopus.source) beforePicture = combined(key, source, mapped, weight, delta)
      }
      const signal = mic ? signalFor(base, key, input, t, score, tick) : signals[i]!
      const range = ranges?.[bit]
      if (!range) {
        delta += signal * amount
        continue
      }
      const scene = (base.chainLanes[key] ?? 0) >= firstSceneLane
      const flip = mic && (signal < 0 || (!scene && signal === 0 && base.chainDepth < 0))
      const u = rangePosition(range, signal, mic, flip !== amount < 0)
      const target = logarithmicDial(key)
        ? range.min * (range.max / range.min) ** u
        : range.min + (range.max - range.min) * u
      mapped += target * Math.abs(amount)
      weight += Math.abs(amount)
    }
    out[key] = combined(key, source, mapped, weight, delta)
  }
  return beforePicture
}

// A mapping back into the score reads the written pattern, avoiding a
// cycle. Ordinary followers hear the played accents and grain windows.
const grainInputs = [
  'audioTempo', 'audioPitch', 'audioGrainSize', 'audioGrainHistory', 'audioGrainLive',
  'audioGrainRise', 'audioGrainHold', 'audioGrainFigure', 'audioGrainStride', 'audioGrainRoll',
] satisfies (keyof GrainScore)[]
const scoreInputs = new Set<Parameter>([
  ...grainInputs, 'audioSwing', 'audioBreaks', 'audioBreakPattern', 'audioBreakShift', 'audioBreakSeed', 'audioBreakGhost',
  'audioBreakKick', 'audioBreakSnare', 'audioBreakHats', 'audioBreakFall', ...drumVelocityKeys,
])

// The scores share the audio clock. Neither can supply a new tempo to
// itself in the same sample. A one-way connection between their other
// controls can follow the played score, including an upstream arm.
const grain = 1, drums = 2
const grainControls = new Set<Parameter>(grainInputs)
const family = (key: Parameter) => key === 'audioTempo' ? grain | drums
  : grainControls.has(key) ? grain : scoreInputs.has(key) ? drums : 0
function listensTo(base: Settings, key: Parameter) {
  const lane = base.chainLanes[key]
  if (!lane || !(base.routes[key]! & 16) || !scoreSource(lane)) return 0
  return grainSource(lane) ? grain : drums
}
const crossing = (from: number, into: number) => into && !(from & into) ? from : 0

interface MasterRoute {
  key: MacroKey
  targets: MacroTarget[]
}

function masters() {
  return { keys: [] as MacroKey[], routes: [] as MasterRoute[] }
}

// Ordinary LFO-only scenes share these empty groups. Only a plan with
// routed macros or connected arms gets writable groups of its own.
const noMasters = masters()
const noLinks = new Set<Parameter>()

interface Arms {
  writtenInput: boolean
  writtenDriver: boolean
  input: Parameter[]
  score: Parameter[]
  figure: MacroTarget[]
  controls: MacroTarget[]
}

// A cycle in either score reads the written controls as before. With
// exactly one upstream score, defer its followers until that score has
// settled. Keep the order master → arm → direct route on a shared target.
function sequenceScores(base: Settings, upstream: number, early: ReturnType<typeof masters>,
  score: Parameter[], arms: Arms | undefined, clocks: ReturnType<typeof masters>) {
  const afterArms = !!arms?.figure.some(t => family(t.key) & upstream)
  const late = masters()
  const pending = new Set<Parameter>()
  for (const route of early.routes) {
    const { key, targets } = route
    if (listensTo(base, key) !== upstream || clocks.keys.includes(key) ||
      targets.some(t => family(t.key) & upstream || (afterArms && t.key === base.octopus.source))) continue
    late.keys.push(key)
    late.routes.push(route)
    for (const t of targets) pending.add(t.key)
  }
  if (late.keys.length) {
    early.keys = early.keys.filter(key => !late.keys.includes(key))
    early.routes = early.routes.filter(route => !late.keys.includes(route.key))
  }
  const written: Parameter[] = [], played: Parameter[] = [], armReads: Parameter[] = []
  const take = (keys: Parameter[], reads: Parameter[], deferChildren = true) => {
    for (let i = keys.length - 1; i >= 0; i--) {
      const key = keys[i]!
      if (crossing(listensTo(base, key), family(key)) === upstream) reads.push(key)
      else if (deferChildren && pending.has(key)) written.push(key)
      else continue
      keys.splice(i, 1)
    }
  }
  take(score, played)
  let figure: MacroTarget[] = []
  if (arms) {
    // Only an arm downstream of a deferred fader needs to wait for it.
    if (afterArms && pending.size) {
      figure = arms.figure.filter(t => pending.has(t.key))
      arms.figure = arms.figure.filter(t => !pending.has(t.key))
    }
    take(arms.score, afterArms ? played : armReads, afterArms)
  }
  return { afterArms, late, written, played, figure, armReads }
}

function routesFor(base: Settings, keys: Parameter[]) {
  const { source, targets } = base.octopus
  const routed = keys.some(isMacro) ? routedMacros(base) : undefined
  const linked = routed || targets.length ? new Set<Parameter>() : noLinks
  const feedback: Parameter[] = [], score: Parameter[] = [], direct: Parameter[] = []
  const arms: Arms | undefined = targets.length ? {
    input: [], score: [], figure: [], controls: [], writtenInput: false, writtenDriver: false,
  } : undefined
  if (arms) for (const target of targets) {
    linked.add(target.key)
    if (scoreInputs.has(target.key)) arms.figure.push(target)
    else arms.controls.push(target)
  }
  const clocks = routed ? masters() : noMasters, early = routed ? masters() : noMasters
  const driver = routed && arms ? masters() : noMasters, followers = routed ? masters() : noMasters
  let timed = false, timedClock = false, upstream = 0, feedsInput = 0
  for (const key of keys) {
    const lane = listensTo(base, key)
    const follows = !!lane
    if (lane && arms && key === source) feedsInput |= lane
    timed ||= follows
    if (routed && isMacro(key)) {
      // A saved route can outlive an optional fader on another A/B deck.
      const fields = routed[macroKeys.indexOf(key)]?.targets ?? []
      for (const field of fields) linked.add(field.key)
      const clock = fields.filter(t => internal.has(t.key))
      if (clock.length) {
        timedClock ||= follows
        clocks.keys.push(key)
        clocks.routes.push({ key, targets: clock })
      }
      if (lane && !clock.length) for (const target of fields) {
        upstream |= crossing(lane, family(target.key))
        if (arms && target.key === source) feedsInput |= lane
      }
      const group = !follows || clock.length || fields.some(t => scoreInputs.has(t.key)) ? early
        : arms && fields.some(t => t.key === source) ? driver : followers
      group.keys.push(key)
      group.routes.push({ key, targets: fields.filter(t => !internal.has(t.key)) })
    } else if (internal.has(key)) {
      timedClock ||= follows
      feedback.push(key)
    } else if (scoreInputs.has(key)) {
      if (lane) upstream |= crossing(lane, family(key))
      const group = arms && arms.figure.some(t => t.key === key) ? arms.score : score
      group.push(key)
    } else if (arms && key === source) arms.input.push(key)
    else direct.push(key)
  }
  if (upstream && arms) {
    // A score can reach the other one directly and come back through
    // an arm. Only its return path must read the written score. The
    // input and the one macro driving it can listen to different lanes.
    const back = arms.figure.reduce((mask, t) => mask | family(t.key), 0) & upstream
    const reverse = (back & grain ? drums : 0) | (back & drums ? grain : 0)
    const returns = (key: Parameter) => !!(listensTo(base, key) & reverse)
    arms.writtenInput = arms.input.some(returns)
    arms.writtenDriver = driver.keys.some(returns)
    upstream |= (feedsInput | family(source)) & reverse
  }
  const cross = upstream && upstream !== (grain | drums) ? sequenceScores(base, upstream, early, score, arms, clocks) : undefined
  return { timed, timedClock, feedback, clocks, early, driver, followers, score, direct, linked, arms, cross }
}

function feedsBack(base: Settings, key: string) {
  if (internal.has(key)) return true
  return isMacro(key) && !!macros(base)[macroKeys.indexOf(key)]?.targets.some((t) => internal.has(t.key))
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
    run = { frame: base, clock, time: t, speeds: channels.map((id) => frequency(base, id)), ahead: [0, 0, 0, 0] }
  else if (before.frame !== base) {
    const speeds = channels.map((id) => frequency(base, id))
    run = { ...before, frame: base, time: t, speeds, ahead: aheadOf(before, speeds, t) }
  }
  if (run !== before) runs.set(owner, run!)
  return shifted(clock, run!.ahead)
}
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
  const offset = now - end * base.audioTempo / 15
  return time => {
    if (time === end) return now
    const tick = recent?.(end - time)
    return tick !== undefined && Number.isFinite(tick) ? tick : offset + time * base.audioTempo / 15
  }
}

function sample(
  base: Settings, t: number, plan: ReturnType<typeof routesFor>, input: ChainSignal = 0,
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
  const run = (group: ReturnType<typeof masters>, signals: number[], time: number, tick: number | undefined, scene = base) => {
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
      clock = {
        time,
        triggers: clock.triggers,
        cycles: channels.map((id, i) => clock.cycles[i]! + frequency(out, id) / samples),
        signals: channels.map((id) => (oscillator(out, id, time) * out[`depth${id}`]) / 100),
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
  run(early, signals, t, step)
  if (score.length) apply(base, out, score, signals, input, t, step, linked)
  keepHeld()
  let beforePicture: number | undefined
  const followScore = cross && (() => {
    run(cross.late, signals, t, step, out)
    if (cross.figure.length) playOctopus(base, out, linked, cross.figure, beforePicture)
    if (cross.written.length) apply(base, out, cross.written, signals, input, t, step, linked)
    if (cross.played.length) apply(base, out, cross.played, signals, input, t, step, linked, out)
    keepHeld()
  })
  if (followScore && !cross?.afterArms) followScore()
  if (arms) {
    // A score feeding the input observes the pattern before the arms
    // change it. A follower downstream of an arm hears the new pattern.
    run(driver, signals, t, step, arms.writtenDriver ? base : out)
    if (arms.input.length) beforePicture = apply(base, out, arms.input, signals, input, t, step, linked, arms.writtenInput ? base : out)
    keepHeld()
    beforePicture = holdInput(out, base, held?.get(source), beforePicture)
    playOctopus(base, out, linked, arms.figure, beforePicture)
    if (arms.score.length) apply(base, out, arms.score, signals, input, t, step, linked)
    if (cross?.armReads.length) apply(base, out, cross.armReads, signals, input, t, step, linked, out)
    keepHeld()
    if (cross?.afterArms) followScore?.()
  }
  run(followers, signals, t, step, out)
  if (arms) playOctopus(base, out, linked, arms.controls, beforePicture)
  apply(base, out, direct, signals, input, t, step, linked, out)
  keepHeld()
  if (slideHolds('lip', base)) out.lip = base.lip
  return out
}

// Checkpoint a long-running feedback loop on export. Save the completed
// control tick so fractional-frame progress resumes on the same sample grid.
export function snapshotLfo(base: Settings, t: number) {
  const keys = Object.keys(base.routes) as Parameter[]
  if (!keys.some((key) => feedsBack(base, key))) {
    // Stopped or shared between two scenes, it goes on from the same phase.
    const clock = keys.length ? running(base, base.lfoClock, t) : base.lfoClock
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
  next.lfoClock = { ...clock, triggers }
  // In a mix the sound of the scene is in another phase, and stays in it.
  const { sound, ahead } = runs.get(controlOwner(base)) ?? {}
  if (sound) runs.set(next, { frame: next, clock: next.lfoClock, time: t, speeds: channels.map((id) => frequency(next, id)), ahead: [0, 0, 0, 0],
    sound: { ...sound, ahead: sound.ahead.map((cycles, i) => cycles - ahead![i]!) } })
  return next
}
export function modulate(base: Settings, t: number, input: ChainSignal = 0, pace = running) {
  const keys = Object.keys(base.routes) as Parameter[]
  if (!keys.length && t >= base.lfoClock.time) return base
  return sample(base, t, routesFor(base, keys), input, undefined, pace)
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
  if (!keys.length && sim.signalTime >= base.lfoClock.time) return frameAir(base, sim)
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
  if (!keys.length) return sim.advance(seconds, first ?? renderSettings(base, sim, detector))
  const origin = base.lfoClock.time <= sim.signalTime + 1e-10 ? base.lfoClock.time : 0
  const end = sim.signalTime + Math.min(seconds, 0.1)
  let tick = Math.floor((sim.signalTime - origin) * samples + 1e-8)
  let steps = 0
  // Reuse a single private control frame. Derived properties such as ice
  // thickness and viscosity are applied separately when a mix needs them.
  let frame: Settings | undefined
  // Share only within this advance. The next edit or deck can replace
  // any route, score lane, automatic macro bank or arm.
  let plan: ReturnType<typeof routesFor> | undefined
  // The rendered preview samples the live audio clock at the end of the
  // frame. Reconstruct the earlier score positions, including interval
  // zero. Read once even when the sound clock is currently unavailable.
  const transport = detector && keys.some(key => listensTo(base, key)) ? scoreTime(base, detector, end) : null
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
