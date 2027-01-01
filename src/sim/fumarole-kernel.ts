/**
 * The sound of FUMAR0LE: two filters whose frequencies follow the hits of the
 * strip and a sweep in time with the music. The same code runs on the audio
 * thread and in the measurements. Nothing here makes an object while it plays.
 */
import type { VentFrame, shapeVent, emptyVent } from '@waterfallsim/studio/scene/fumarole-design'
import type { filterCircuit } from '@waterfallsim/studio/audio/filter-circuit'
import type { halfBand } from '@waterfallsim/studio/scene/half-band'

/** The dials and the beat to sweep by: at `beatTime` seconds of the audio
 * clock the music was at sixteenth note `beatStep`, each `beatSeconds` long.
 * `loudness` is how loud the sound arrives beside a volume of 55, 1 when it is
 * not said. On Master the volume comes first. Turning it down must turn down a
 * filter that sounds by itself too, and leave the warmth of a peak as it is. */
export type VentMessage = VentFrame & {
  beatStep: number; beatTime: number; beatSeconds: number; loudness?: number
  /** The transistor ladder bends in every stage and sings at full Peak. See
   * filterCircuit. The kernel reads it once, from its first frame. */
  ladderBendsEveryStage?: boolean
}

/** Lengths of the sweep in sixteenth notes, by position in the list of the dial. */
type Lengths = readonly number[]

export function ventKernel(
  rate: number, initial: VentMessage, lengths: Lengths,
  shape: typeof shapeVent, empty: typeof emptyVent, half: typeof halfBand, weights: Float64Array, circuit: typeof filterCircuit,
) {
  // Frequencies and levels are worked out once for so many frames, and glide between.
  const span = 16
  const times = rate < 80000 ? 2 : 1, fast = times * rate
  // The two-pole section uses tan(π f / fast). On a 16 kHz export
  // the internal clock runs at 32 kHz. A 20 kHz request would put
  // the tangent on its negative branch and turn damping into gain.
  // Leave the authored dial alone. Report the corner we actually use.
  const top = Math.min(20000, .499 * fast)
  const ease = (seconds: number) => -Math.expm1(-span / (seconds * rate))
  const handEase = ease(.022) // for what a hand, a macro or an LFO moves, sent with each picture
  const moveEase = ease(.0025) // for hits and the sweep, which are worked out here
  const doze = ease(1.2) // how soon a filter that sounds by itself runs out of breath
  const slowTop = 1.5 * span / rate, slowBottom = 3 * span / rate // dB in one span

  // Two ears, two vents, two filters in each vent.
  const ways = [half(weights), half(weights)] as const
  const sound = [new Float64Array(times * span), new Float64Array(times * span)] as const
  const clean = [new Float64Array(times * span), new Float64Array(times * span)] as const
  const second = new Float64Array(times * span), whole = new Float64Array(times * span)
  const singing = !!initial.ladderBendsEveryStage
  const voices = Array.from({ length: 4 }, () => circuit(fast, singing))
  const transition = new Float64Array(times * span)
  const held = Array.from({ length: 8 }, () => ({ one: 0, two: 0, last: 0 }))
  const parts = [empty(), empty()] as const
  const count = 5 // numbers for each filter: damping, through, band, resist, low
  const was = new Float64Array(4 * count), now = new Float64Array(4 * count), goal = new Float64Array(4 * count)
  const cornerWas = new Float64Array(4), corner = new Float64Array(4), curb = new Float64Array(4)

  // Where the vents stand, in octaves above 1 Hz
  const home = new Float64Array(2), homeGoal = new Float64Array(2)
  const moved = new Float64Array(4)
  const moment = { time: 0, sweep: 0 }
  // The last sample of each ear ahead of the drive, and how hard it was pressed
  const before = new Float64Array(2), pressed = new Float64Array(2).fill(1)
  // The dials that glide
  const levels = { spread: 0, push: 0, mix: 0, beside: 0, twice: 0, volume: 1 }
  const goals = { ...levels }
  let s = initial
  let rise = 0, fall = 0, turn = 32, wave = 0
  // The hits: the level now, the loud and the quiet parts of the last seconds in dB, how far this one
  // stands out, and whether any sound comes in. Kept in one object, which is written in place.
  const hits = { envelope: 0, top: -90, bottom: -90, follow: 0, awake: 1 }
  // What the ladder of every stage has to live on, 0 to 1. It sings only on a sound that
  // lasts. It rings on any hit, until a tail goes on for seconds after the music. The
  // rest is how loud the sound was, how long that still counts, how loud the tail is now
  // and was in the last window, how far that window is, and how high Peak may go.
  const breath = { sings: 0, rings: 1, level: 0, hold: 0, tail: 0, before: 0, window: 0, cap: .94 }
  const inhale = Math.log(.98) * 48000 / (16 * rate) // for one sample, 17 ms at every rate
  const grace = Math.round(.001 * rate) // a sound goes on between two of its peaks
  const swing = Math.round(.026 * rate) // half a turn of the lowest note, 20 Hz, and a little more
  let quiet = true, begun = false
  const silence = new Float32Array(span)
  // Left and right frequency of each vent in Hz, the hit, the sweep, level in and out
  const meter = new Float32Array(8)

  function take(next: VentMessage) {
    s = next
    shape(s.audioVentShapeA, s.audioVentPeakA, parts[0])
    shape(s.audioVentShapeB, s.audioVentPeakB, parts[1])
    for (let vent = 0; vent < 2; vent++) {
      for (let part = 0; part < 2; part++) {
        const from = part ? parts[vent]!.peak : parts[vent]!.first, at = count * (2 * vent + part)
        goal[at] = from.damping
        goal[at + 1] = from.through
        goal[at + 2] = from.band
        goal[at + 3] = from.resist
        goal[at + 4] = from.low
      }
    }
    homeGoal[0] = Math.log2(s.audioVentHzA)
    homeGoal[1] = Math.log2(s.audioVentHzB)
    const alone = Math.round(s.audioVentShapeA) === 0 || Math.round(s.audioVentShapeB) === 0
    goals.beside = !alone && s.audioVentRoute >= .5 ? 1 : 0
    // Two that both let the rest of the sound through would double it.
    goals.twice = goals.beside && Math.min(s.audioVentShapeA, s.audioVentShapeB) >= 6.5 ? 1 : 0
    goals.spread = s.audioVentSpread
    goals.push = 10 ** (s.audioVentDrive / 20) - 1
    goals.mix = s.audioVentMix / 100
    goals.volume = s.loudness ?? 1
    // A fall of 24 dB, all that a hit can move the vents, takes the time on the dial.
    fall = ease(s.audioVentFall / 2800)
    rise = ease(Math.min(.06, Math.max(.0012, s.audioVentFall / 14000)))
    turn = lengths[Math.round(s.audioVentLength)] ?? 32
    wave = Math.round(s.audioVentWave)
  }
  function settle() {
    now.set(goal)
    was.set(goal)
    home.set(homeGoal)
    Object.assign(levels, goals)
  }
  take(initial)
  settle()

  const chance = (index: number) => {
    const x = Math.sin(index * 12.9898 + 4.1) * 43758.5453
    return 2 * (x - Math.floor(x)) - 1
  }
  /** Where the sweep stands at a turn, -1 to 1. */
  function sweepAt(turns: number) {
    const f = turns - Math.floor(turns)
    switch (wave) {
      case 1: return 2 * f - 1
      case 2: return 1 - 2 * f
      case 3: {
        // Eight places that make a phrase, low on the first beat and high before the last.
        const place = Math.floor(8 * f)
        return place === 0 ? -1 : place === 1 ? .2 : place === 2 ? -.5 : place === 3 ? .7
          : place === 4 ? -.8 : place === 5 ? .4 : place === 6 ? 1 : -.1
      }
      case 4: {
        const index = Math.floor(2 * turns), x = 2 * turns - index
        const from = chance(index)
        return from + (chance(index + 1) - from) * x * x * (3 - 2 * x)
      }
      default: return -Math.cos(2 * Math.PI * f)
    }
  }

  /** How far a hit stands out, 0 to 1, between the quiet and the loud parts of
   * the last seconds. A steady sound narrows that room and comes to rest. */
  function hear(peak: number, lasts: number, left: number) {
    hits.envelope += (peak - hits.envelope) * (peak > hits.envelope ? rise : fall)
    hits.awake += ((peak > .0005 ? 1 : 0) - hits.awake) * (peak > .0005 ? .02 : doze)
    if (singing) {
      // From -72 to -66 dB the sound counts more and more. One threshold would switch
      // the note on and off by 50 dB.
      if (peak > .00025) breath.level = peak
      else if (!lasts) breath.level = 0
      const heard = Math.min(1, Math.max(0, breath.level / .00025 - 1)), loose = Math.min(1, 2 * heard)
      breath.sings += (heard - breath.sings) * (heard > breath.sings ? -Math.expm1(inhale * lasts) : doze)
      // Only a tail that is louder than what comes in closes the filter. Once it is gone
      // the filter opens again, so that the next hit finds it open.
      const tail = left > 1e-4 && left > 4 * peak
      if (loose > breath.rings) breath.rings = loose
      else breath.rings += tail ? (loose - breath.rings) * doze : (1 - breath.rings) * handEase
      // What a tail has closed does not sing again when the filter opens. With breath left,
      // the last trace of the note would grow back to full level. At .38 and below the
      // loop cannot hold a note, and from .44 on nothing is held back.
      breath.sings = Math.min(breath.sings, Math.max(0, (breath.rings - .38) / .06))
    }
    if (hits.envelope < .0003) {
      hits.follow -= hits.follow * fall
      return
    }
    const db = 20 * Math.log10(hits.envelope)
    hits.top = Math.max(db, hits.top - slowTop)
    hits.bottom = Math.max(hits.top - 24, Math.min(db, hits.bottom + slowBottom))
    hits.follow = Math.min(1, Math.max(0, (db - hits.bottom) / Math.max(6, hits.top - hits.bottom)))
  }

  /** One filter over one span, in the topology-preserving form: two integrators
   * and no delay in the loop, so it stays put however fast its corner moves. */
  function pass(from: Float64Array, to: Float64Array, frames: number, ear: number, vent: number, part: number) {
    const at = count * (2 * vent + part), cell = held[4 * ear + 2 * vent + part]!, side = 2 * ear + vent
    let k = was[at]!, through = was[at + 1]!, band = was[at + 2]!, resist = was[at + 3]!, low = was[at + 4]!
    const dk = (now[at]! - k) / frames, dThrough = (now[at + 1]! - through) / frames
    const dBand = (now[at + 2]! - band) / frames, dResist = (now[at + 3]! - resist) / frames
    const dLow = (now[at + 4]! - low) / frames
    let g = cornerWas[side]!
    const dg = (corner[side]! - g) / frames
    // The louder the ring, the more it is held back. That is the warmth of the
    // peak, and what keeps a filter that sounds by itself at a safe level.
    const hold = part ? curb[side]! : 0
    let { one, two, last } = cell
    for (let i = 0; i < frames; i++) {
      g += dg
      k += dk
      through += dThrough
      band += dBand
      resist += dResist
      low += dLow
      const x = from[i]!
      const damping = k + hold * last * last
      // The two integrators give band-pass v1 and low-pass v2. Solve their feedback
      // together using the current damping, then advance both states. The output
      // weights select the filter shape without replacing those states.
      const v1 = (one + g * (x - two)) / (1 + g * (g + damping))
      const v2 = two + g * v1
      one = 2 * v1 - one
      two = 2 * v2 - two
      last = v1
      to[i] = through * x + (band + resist * damping) * v1 + low * v2
    }
    cell.one = one
    cell.two = two
    cell.last = last
  }
  const idle = (list: Float64Array, at: number) =>
    list[at + 1] === 1 && !list[at + 2] && !list[at + 3] && !list[at + 4]
  /** A filter that has let everything through for a while needs no work. */
  function plain(vent: number, part: number) {
    const at = count * (2 * vent + part)
    return idle(was, at) && idle(now, at)
  }
  const skipped = [false, false, false, false]
  function reference(from: Float64Array, to: Float64Array, frames: number, ear: number, vent: number) {
    let source = from
    for (let part = 0; part < 2; part++) {
      if (skipped[2 * vent + part]) {
        const cell = held[4 * ear + 2 * vent + part]!
        cell.one = cell.two = cell.last = 0
        continue
      }
      pass(source, to, frames, ear, vent, part)
      source = to
    }
    if (source === from && from !== to) for (let i = 0; i < frames; i++) to[i] = from[i]!
  }

  // Preserve the original transfer and its inexpensive idle path. Only
  // compute both responses while entering or leaving Original. The vents
  // run in place, so a single scratch buffer can serve all four fades.
  function vents(samples: Float64Array, frames: number, ear: number, vent: number, capWas: number) {
    const side = 2 * ear + vent, voice = voices[side]!
    const id = Math.round(s.audioVentMachine ?? 0)
    const kind = Math.round(vent ? s.audioVentShapeB : s.audioVentShapeA)
    const peak = (vent ? s.audioVentPeakB : s.audioVentPeakA) / 100
    // Peak also travels through the Z-Plane bank. A two-octave excursion
    // in either direction can scan halfway to the other end of that bank.
    const morph = Math.min(1, Math.max(0, peak + .25 * moved[side]!))
    voice.prepare(id, kind, peak, morph)
    if (voice.onlyReference) return reference(samples, samples, frames, ear, vent)
    const both = voice.needsReference
    if (both) reference(samples, transition, frames, ear, vent)
    else {
      // Do not replay a previous ring when a scene recalls Original.
      for (let i = 0; i < 2; i++) {
        const cell = held[2 * side + i]!
        cell.one = cell.two = cell.last = 0
      }
    }
    let g = cornerWas[side]!
    const step = (corner[side]! - g) / frames, dCap = (breath.cap - capWas) / frames
    let cap = capWas
    for (let i = 0; i < frames; i++) {
      g += step
      cap += dCap
      samples[i] = voice.tick(samples[i]!, both ? transition[i]! : 0, g, peak, morph, cap)
    }
  }

  /** Move the vents one step toward where the dials, the hits and the sweep want them. */
  function aim(hand: number, move: number) {
    moment.sweep = sweepAt((s.beatStep + (moment.time - s.beatTime) / s.beatSeconds) / turn)
    const motion = s.audioVentFollow * hits.follow + s.audioVentSweep * moment.sweep
    levels.spread += (goals.spread - levels.spread) * hand
    for (let vent = 0; vent < 2; vent++) {
      home[vent] = home[vent]! + (homeGoal[vent]! - home[vent]!) * hand
      const along = vent ? s.audioVentSecond / 100 : 1
      const ring = Math.min(1, Math.max(0, 1 - now[count * (2 * vent + 1)]! / Math.SQRT2))
      for (let ear = 0; ear < 2; ear++) {
        const side = 2 * ear + vent
        moved[side] = moved[side]! + (motion * along - moved[side]!) * move
        // Add modulation in octaves so the sweep has the same pitch span at any centre
        // frequency. Opposite half-spreads keep the geometric mean fixed until either
        // ear hits a frequency limit.
        const octave = home[vent]! + moved[side]! + (ear ? .5 : -.5) * levels.spread
        const hz = Math.min(top, Math.max(20, 2 ** octave))
        corner[side] = Math.tan(Math.PI * hz / fast)
        // High notes are held back earlier. They are the ones that hurt.
        curb[side] = (.16 + .5 * ring) * Math.min(8, Math.sqrt(1 + (hz / 1600) ** 2))
        meter[2 * vent + ear] = hz
      }
    }
    meter[4] = hits.follow
    meter[5] = moment.sweep
  }
  /** Empty the filters. The next sound starts at the dials as they are then. */
  function clear() {
    for (const cell of held) cell.one = cell.two = cell.last = 0
    for (const way of ways) way.clear()
    for (const voice of voices) voice.clear()
    before.fill(0)
    pressed.fill(1)
    breath.sings = breath.level = breath.hold = breath.tail = breath.before = breath.window = 0
    breath.rings = 1
    breath.cap = .94
    quiet = true
  }
  function forget() {
    clear()
    hits.envelope = hits.follow = 0
    hits.top = hits.bottom = -90
    hits.awake = 1
    moved.fill(0)
  }

  function process(
    time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array,
  ) {
    const frames = outL.length
    let loud = 0
    if (left) {
      const r = right ?? left
      for (let i = 0; i < frames; i++) loud = Math.max(loud, Math.abs(left[i]!), Math.abs(r[i]!))
    }
    // Nothing comes in and nothing rings on. Only the picture has to move.
    if (quiet && !(loud > 1e-9)) {
      outL.fill(0)
      outR.fill(0)
      const left = (1 - doze) ** (frames / span)
      hits.awake *= left
      breath.sings *= left
      hits.follow = 0
      settle()
      moment.time = time
      aim(1, 1)
      begun = false
      meter[6] = meter[7] = 0
      return
    }
    quiet = false
    let out = 0, sum = 0
    for (let start = 0; start < frames; start += span) {
      const some = Math.min(span, frames - start), many = times * some
      const volumeWas = +levels.volume, raiseWas = 1 / volumeWas
      // The loudest sample, and how many of them belong to a sound that can be heard.
      // Counted one by one, a short hit is as long wherever a span begins.
      let peak = 0, lasts = 0
      if (left) {
        const r = right ?? left, faint = .00025 * volumeWas
        for (let i = 0; i < some; i++) {
          const size = Math.max(Math.abs(left[start + i]!), Math.abs(r[start + i]!))
          peak = Math.max(peak, size)
          if (size > faint) breath.hold = grace
          if (breath.hold > 0) {
            breath.hold--
            lasts++
          }
        }
      } else {
        // A source that ends takes its input away. The last peak still counts as long.
        lasts = Math.min(breath.hold, some)
        breath.hold -= lasts
      }
      // The tail is the loudest of this window and the last. A slow wave crosses zero in
      // between, and the filter must not open there.
      hear(peak * raiseWas, lasts, Math.max(breath.tail, breath.before) * raiseWas)
      breath.window += some
      if (breath.window >= swing) {
        breath.before = breath.tail
        breath.tail = breath.window = 0
      }
      // A ladder that sings by itself runs out of breath once the music stops. Its loop
      // is at 3.9 with Peak at .94, and it sings from 4 on. Two low vents in a row would
      // still ring for seconds there, so a longer silence takes Peak down to .56. This
      // does not glide with the dial, or a short hit would find the filter closed.
      const capWas = breath.cap
      breath.cap = Math.min(.94 + .06 * breath.sings, .56 + breath.rings)

      // Move everything one step toward its goal.
      was.set(now)
      cornerWas.set(corner)
      for (let i = 0; i < now.length; i++) {
        const missing = goal[i]! - now[i]!
        now[i] = Math.abs(missing) < 1e-6 ? goal[i]! : now[i]! + missing * handEase
      }
      const pushWas = levels.push, mixWas = levels.mix, besideWas = levels.beside, twiceWas = levels.twice
      levels.push += (goals.push - levels.push) * handEase
      levels.mix += (goals.mix - levels.mix) * handEase
      levels.beside += (goals.beside - levels.beside) * handEase
      levels.twice += (goals.twice - levels.twice) * handEase
      levels.volume += (goals.volume - levels.volume) * handEase
      if (Math.abs(levels.beside - goals.beside) < 1e-4) levels.beside = goals.beside
      if (Math.abs(levels.push - goals.push) < 1e-5) levels.push = goals.push

      moment.time = time + (start + some) / rate
      aim(handEase, moveEase)
      // A filter that would sound by itself needs sound to live on.
      for (let own = count; own < now.length; own += 2 * count) {
        if (goal[own]! < .02) now[own] = now[own]! + .036 * (1 - hits.awake) * handEase
      }
      for (let i = 0; i < 4; i++) skipped[i] = plain(i >> 1, i & 1)
      if (!begun) {
        begun = true
        was.set(now)
        cornerWas.set(corner)
      }

      const dPush = (levels.push - pushWas) / many, dMix = (levels.mix - mixWas) / many
      const dBeside = (levels.beside - besideWas) / many, dTwice = (levels.twice - twiceWas) / many
      const dVolume = (levels.volume - volumeWas) / many, dRaise = (1 / levels.volume - raiseWas) / many
      for (let ear = 0; ear < 2; ear++) {
        const input = ear ? right ?? left : left, dry = clean[ear]!, wet = sound[ear]!
        if (!input) dry.fill(0)
        if (times === 2) ways[ear]!.up(input ?? silence, input ? start : 0, some, dry)
        else if (input) for (let i = 0; i < some; i++) dry[i] = input[start + i]!

        // A sound at about -15 dB keeps its level, louder ones are pressed together. Each
        // step takes the mean of the bend between two samples and not its value at one of
        // them, or driven high notes would fold back as new low ones.
        let push = pushWas, raise = raiseWas
        if (pushWas || levels.push) {
          let last = before[ear]!, root = pressed[ear]!
          for (let i = 0; i < many; i++) {
            push += dPush
            raise += dRaise
            const x = dry[i]! * raise, hot = push * x, even = push * .18
            const next = Math.sqrt(1 + hot * hot), lift = Math.sqrt(1 + even * even)
            const plain = x / next, mean = (x + last) / (next + root)
            wet[i] = lift * (plain + Math.min(1, push) * (mean - plain))
            last = x
            root = next
          }
          before[ear] = last
          pressed[ear] = root
        } else {
          for (let i = 0; i < many; i++) {
            raise += dRaise
            wet[i] = dry[i]! * raise
          }
        }

        const beside = besideWas > 0 || levels.beside > 0
        if (beside) {
          // The second vent hears the first one, the whole sound, or both on the way.
          for (let i = 0; i < many; i++) second[i] = whole[i] = wet[i]!
          vents(wet, many, ear, 0, capWas)
          let share = besideWas
          for (let i = 0; i < many; i++) {
            share += dBeside
            second[i] = wet[i]! + share * (whole[i]! - wet[i]!)
          }
          vents(second, many, ear, 1, capWas)
          share = besideWas
          let twice = twiceWas
          for (let i = 0; i < many; i++) {
            share += dBeside
            twice += dTwice
            wet[i] = second[i]! + share * wet[i]! - twice * whole[i]!
          }
        } else {
          vents(wet, many, ear, 0, capWas)
          vents(wet, many, ear, 1, capWas)
        }

        let mix = mixWas, volume = volumeWas
        for (let i = 0; i < many; i++) {
          mix += dMix
          volume += dVolume
          let y = wet[i]! * volume
          // Straight up to full scale, then a soft stop below 1.5.
          const over = Math.abs(y) - 1
          if (over > 0) y = Math.sign(y) * (1 + over / (1 + 2 * over))
          wet[i] = dry[i]! + mix * (y - dry[i]!)
        }
        const output = ear ? outR : outL
        if (times === 2) ways[ear]!.down(wet, some, output, start)
        else for (let i = 0; i < some; i++) output[start + i] = wet[i]!
        for (let i = start; i < start + some; i++) {
          // The way back down can lift a loud peak again.
          const y = output[i]!, over = Math.abs(y) - 1
          if (over > 0) output[i] = Math.sign(y) * (1 + over / (1 + 2 * over))
          const size = Math.abs(output[i]!)
          sum += size
          if (size > out) out = size
          if (size > breath.tail) breath.tail = size
        }
      }
    }
    // A broken sample from outside must not stay in the filters.
    if (!(sum < 1e9)) {
      forget()
      outL.fill(0)
      outR.fill(0)
      out = 0
    } else if (loud <= 1e-9 && out <= 1e-9) clear()
    meter[6] = loud
    meter[7] = Math.max(out, meter[7]! * .96)
  }
  return { process, update: take, meter }
}
