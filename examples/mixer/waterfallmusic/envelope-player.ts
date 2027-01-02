// The running side of Envelope Factory: it listens to the sounds that the
// followers go with, and says what each of the eight sources is at this moment.
// Play and export each have one of their own, fed from their own mixer.
import {
  followerLanes,
  isEnvelope,
  shapeLanes,
  type EnvelopeLane,
} from '@waterfallsim/studio/scene/envelope-lanes'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import {
  gateLevel,
  sourceKind,
  sourceNumber,
  type EnvelopeRack,
  type Follower,
  type FollowerSource,
  type Gate,
  type Shape,
} from '@waterfallmusic/sdk/envelope-rack'

/** A copy of a sound, until somebody closes it. */
export interface Tap {
  readonly node: AudioNode
  close(): void
}
interface PeakMeter {
  /** The highest sample of each ear since about the last read. */
  peaks(): ArrayLike<number>
  disconnect(): void
}
/** Where a player gets its sounds: the desk while the song plays, or a render. */
export interface Hearing {
  /** The audio clock that a source runs on. Undefined while there is none. */
  context(source: FollowerSource): BaseAudioContext | undefined
  open(source: FollowerSource): Tap | undefined
  meter(context: BaseAudioContext, node: AudioNode): PeakMeter
}

/** The ends of the two cuts, in Hz. They are also the ends of hearing. */
const lowest = 20
const highest = 20000

/** The two cuts of a follower behind a tap, and the peaks after them. */
function openEar({ node, close }: Tap, hearing: Hearing) {
  const ctx = node.context
  const low = ctx.createBiquadFilter()
  low.type = 'highpass'
  low.frequency.value = lowest
  // A filter has to stay below half of the sample rate. That leaves 21.6 kHz at 44.1 kHz.
  const top = ctx.sampleRate * 0.49
  const high = ctx.createBiquadFilter()
  high.type = 'lowpass'
  high.frequency.value = Math.min(top, highest)
  node.connect(low).connect(high)
  const meter = hearing.meter(ctx, high)
  return {
    context: ctx,
    peak() {
      const peak = Math.max(0, ...Array.from(meter.peaks()))
      return Number.isFinite(peak) ? peak : 0
    },
    tune(from: number, to: number) {
      if (low.frequency.value !== from) low.frequency.value = from
      const until = Math.min(top, to)
      if (high.frequency.value !== until) high.frequency.value = until
    },
    close() {
      meter.disconnect()
      high.disconnect()
      low.disconnect()
      try {
        node.disconnect(low)
      } catch {
        // The sound went away first, and its connections with it.
      }
      close()
    },
  }
}

/** The envelopes that something listens to: a dial's SC socket or a row of Octopus. */
export function usedEnvelopes({ routes, chainLanes, octopus }: Settings): ReadonlySet<EnvelopeLane> {
  const used = new Set<EnvelopeLane>()
  for (const key of Object.keys(chainLanes) as Parameter[]) {
    const lane = chainLanes[key]
    // Bit 16 is the SC socket. A dial that was taken off keeps its last source.
    if ((routes[key] ?? 0) & 16 && isEnvelope(lane)) used.add(lane)
  }
  for (const { lane } of octopus.mix?.sources ?? []) if (isEnvelope(lane)) used.add(lane)
  return used
}

/** The followers that have to run for these envelopes, by their place in the rack. An
 * envelope that a sound starts needs its follower even if no dial takes that one. */
export function neededFollowers(
  { shapes }: EnvelopeRack,
  used: ReadonlySet<EnvelopeLane>,
): ReadonlySet<number> {
  const needed = new Set<number>()
  followerLanes.forEach((lane, i) => {
    if (used.has(lane)) needed.add(i)
  })
  shapes.forEach(({ from }, i) => {
    if (used.has(shapeLanes[i]!) && sourceKind(from) === 'sound') needed.add(sourceNumber(from) - 1)
  })
  return needed
}

// A sound starts its envelope halfway up and has to come down to a third before it can start
// it again. The gap keeps the ripple of one bass note from firing over and over.
const fires = 1 / 2
const rearms = 1 / 3

interface Running {
  level: number
  ear?: ReturnType<typeof openEar> | undefined
  source?: FollowerSource
}

export class EnvelopePlayer {
  /** The place in the song, in seconds. It goes back when a loop comes round. */
  private at = 0
  /** Seconds since this player began. It only goes forward. */
  private clock = 0
  private readonly running: Running[] = followerLanes.map(() => ({ level: 0 }))
  /** The last start of each envelope that a sound sets off, on `clock`. */
  private readonly gates: (Gate | undefined)[] = shapeLanes.map(() => undefined)
  private watchers = 0

  constructor(
    private readonly rack: () => EnvelopeRack,
    /** The level of an envelope that depends on nothing but the song and the time. */
    private readonly written: (index: number, seconds: number) => number,
    private readonly hearing: Hearing,
  ) {}

  /** Keeps all followers listening for as long as a window shows them. */
  watch() {
    this.watchers++
    let open = true
    return () => {
      if (open) this.watchers--
      open = false
    }
  }

  /** From 0 to 1. */
  level(id: EnvelopeLane) {
    const follower = followerLanes.findIndex(lane => lane === id)
    if (follower >= 0) return this.running[follower]!.level
    const index = shapeLanes.findIndex(lane => lane === id)
    const shape = this.rack().shapes[index]!
    if (sourceKind(shape.from) !== 'sound') return this.written(index, this.at)
    const gate = this.gates[index]
    return gate ? gateLevel(shape, gate, this.clock) : 0
  }

  /** Moves on to `seconds` in the song, `dt` seconds after the last step. */
  advance(seconds: number, dt: number, used: ReadonlySet<EnvelopeLane>) {
    const rack = this.rack()
    this.at = seconds
    this.clock += dt
    const needed = this.watchers ? undefined : neededFollowers(rack, used)
    this.running.forEach((state, i) => {
      if (needed && !needed.has(i)) this.release(state)
      else this.follow(state, rack.followers[i]!, dt)
    })
    rack.shapes.forEach((shape, i) => this.trigger(shape, i))
  }

  private follow(state: Running, { from, gain, attack, release, low, high }: Follower, dt: number) {
    const ctx = this.hearing.context(from)
    // A stopped song closes its audio clock, and another output brings a new one.
    if (state.ear && (state.source !== from || state.ear.context !== ctx)) this.release(state)
    if (!state.ear) {
      const tap = ctx && this.hearing.open(from)
      if (!tap) return
      state.ear = openEar(tap, this.hearing)
      state.source = from
    }
    state.ear.tune(low, high)
    const input = Math.min(1, state.ear.peak() * 10 ** (gain / 20))
    const ms = input > state.level ? attack : release
    // One step of a low-pass filter, for whatever time has passed. At 0 ms it is there at once.
    state.level += (input - state.level) * (ms ? -Math.expm1((-1000 * dt) / ms) : 1)
  }

  private trigger(shape: Shape, i: number) {
    const state = sourceKind(shape.from) === 'sound' ? this.running[sourceNumber(shape.from) - 1] : undefined
    if (!state?.ear) {
      this.gates[i] = undefined
      return
    }
    const gate = this.gates[i]
    const open = gate?.end === Infinity
    if (!open && state.level >= fires)
      this.gates[i] = {
        start: this.clock,
        end: Infinity,
        from: gate ? gateLevel(shape, gate, this.clock) : 0,
        peak: 1,
      }
    else if (gate && open && state.level < rearms) this.gates[i] = { ...gate, end: this.clock }
  }

  private release(state: Running) {
    state.ear?.close()
    state.ear = undefined
    state.level = 0
  }
  /** Lets go of every sound. */
  close() {
    for (const state of this.running) this.release(state)
    this.gates.fill(undefined)
  }
}
