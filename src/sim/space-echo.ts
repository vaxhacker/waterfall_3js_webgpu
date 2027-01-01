import { delayLine } from '@waterfallsim/studio/audio/delay-line'
import { dispersion } from '@waterfallsim/studio/audio/room-diffusion'
import { springTank } from '@waterfallsim/studio/audio/room-springs'
import { delayCircuit } from '@waterfallsim/studio/audio/delay-circuit'
import { oxide } from '@waterfallsim/studio/audio/oxide'
import { tapeRate } from '@waterfallsim/studio/audio/tape-rate'
import { echoRecorder } from '@waterfallsim/studio/scene/echo-reel'
import { createTapeDeck, neutralTape } from '@waterfallsim/studio/audio/tape-deck'
import { workletBindings } from '@waterfallsim/studio/scene/worklet-bindings'
import { tapeDeckSource } from '@waterfallsim/studio/scene/tape-kernel'
import type { echoTime, echoTransport, SpaceFrame } from '@waterfallsim/studio/scene/space-design'

type Frame = SpaceFrame

// Three pairs of first-order all-passes. With no feedback, mixing their
// output equally with the input makes a notch at each odd half-turn.
// The state rotation stays orthogonal as the frequency moves.
function phaseSweep(rate: number, clock: typeof echoTime, module?: WebAssembly.Module) {
  const tau = 2 * Math.PI, glide = 1 - Math.exp(-1 / (.008 * rate))
  const slowStep = tau * .173 / rate, limit = rate * .43
  let centre = 0, depth = 0, drift = 0, spread = 0, step = 0, feedback = 0, gate = 0
  let target = 0, interval = 0, main = 0, slow = 0, fresh = true
  let nextDepth = 0, nextDrift = 0, nextSpread = 0, nextFeedback = 0, nextGate = 0
  function update(s: Frame) {
    target = Math.log2(s.audioDubCenter)
    interval = tau * 1000 / (rate * clock(s.audioEchoTime, s.audioEchoClock, s.audioTempo, 7))
    nextDepth = .02 * s.audioEchoAge
    nextDrift = .01 * s.audioEchoFlutter
    nextSpread = Math.PI * .01 * s.audioEchoCross
    nextFeedback = .88 * s.audioEchoFeedback / 108
    nextGate = +(s.audioDubCut < .5)
  }
  // The host can share the compiled program. Each sweep owns one fixed
  // page. The first 128 bytes hold eight f64x2 pairs, left then right.
  // Byte 0 is the mixed return, 16 is feedback, 32..127 are the six
  // delay elements. Read the return in place and clear all pairs on reset.
  function prepare() {
    // Only direct reference callers omit the module. A selected WebAssembly
    // sweep never runs the reference, even if setup fails before playback.
    if (module === undefined) return { six: undefined, state: new Float64Array(16) }
    try {
      const memory = new WebAssembly.Memory({ initial: 1, maximum: 1 })
      const { six } = new WebAssembly.Instance(module, { env: { memory } }).exports
      if (typeof six !== 'function') throw new Error('Missing six export')
      return { six, state: new Float64Array(memory.buffer, 0, 16) }
    } catch (cause) {
      throw new Error('SPACEDUB phaser · WebAssembly setup failed · ' + String(cause), { cause })
    }
  }
  const { six, state } = prepare()
  let failure: Error | undefined
  // Generate sweep frequencies in Hz and prewarp each pole here so both
  // paths use exactly the same trigonometry through clock and depth edits.
  function frequency(offset: number) {
    return 2 ** (centre + depth * Math.sin(main + offset) + drift * Math.sin(slow - offset))
  }
  function pole(hz: number) {
    return Math.tan(Math.PI * Math.max(18, Math.min(limit, hz)) / rate)
  }
  function voice(input: number, hz: number, ear: number) {
    let x = input * (1 - feedback) + feedback * state[2 + ear]!
    for (let i = 0; i < 6; i += 2) {
      const k = pole(i === 0 ? hz / 2.53 : i === 2 ? hz : hz * 2.53)
      const u = (1 - k) / (1 + k), v = 2 * Math.sqrt(k) / (1 + k)
      for (let j = i; j < i + 2; j++) {
        const index = 4 + 2 * j + ear, z = state[index]!
        state[index] = v * x + u * z
        x = v * z - u * x
      }
    }
    state[2 + ear] = x
    state[ear] = .5 * (input + x)
  }
  function sweep(l: number, r: number) {
    const a = frequency(0), b = spread === 0 ? a : frequency(spread)
    if (six) {
      try {
        // In-phase sweeps share the poles. Their histories stay separate.
        const low = pole(a / 2.53), mid = pole(a), high = pole(a * 2.53)
        state[0] = state[1] = NaN
        if (a === b) six(l, r, feedback, low, low, mid, mid, high, high)
        else six(l, r, feedback, low, pole(b / 2.53), mid, pole(b), high, pole(b * 2.53))
        if (!Number.isFinite(state[0]) || !Number.isFinite(state[1]))
          throw new Error('Invalid or incomplete stereo output from six')
      } catch (cause) {
        // A trap may have rotated only part of the history. Even a later
        // circuit reset must not make this instance eligible for reuse.
        failure = new Error('SPACEDUB phaser · WebAssembly processing failed · ' + String(cause), { cause })
        throw failure
      }
      return
    }
    voice(l, a, 0)
    voice(r, b, 1)
  }
  function saturate(y: number) {
    return Math.abs(y) <= .8 ? y : Math.sign(y) * (.8 + .2 * Math.tanh(5 * (Math.abs(y) - .8)))
  }
  const out = { l: 0, r: 0 }
  function tick(l: number, r: number) {
    if (failure) throw failure
    const g = fresh ? 1 : glide
    fresh = false
    centre += g * (target - centre)
    depth += g * (nextDepth - depth)
    drift += g * (nextDrift - drift)
    spread += g * (nextSpread - spread)
    feedback += g * (nextFeedback - feedback)
    gate += g * (nextGate - gate)
    step += g * (interval - step)
    sweep(l * gate, r * gate)
    out.l = saturate(state[0]!)
    out.r = saturate(state[1]!)
    main += step
    slow += slowStep
    if (main >= tau) main -= tau
    if (slow >= tau) slow -= tau
    return out
  }
  function reset() {
    main = slow = 0
    fresh = true
    state.fill(0)
  }
  return { update, tick, reset }
}
export const echoParts = {
  phaser: phaseSweep,
  circuit: delayCircuit, coating: oxide, recorder: echoRecorder, tape: createTapeDeck, defaults: neutralTape,
  springBank: springTank, line: delayLine, scatter: dispersion, tapeRate,
} as const

// Keep the feedback worklet lean. It shares the same recorder factory
// as the rack, with a fixed sample rate and no second transport.
export function echoPartsSource() {
  return workletBindings(echoParts, { tape: tapeDeckSource(true) })
}

/** One circular tape per channel. The input gate is upstream of the
 * tape and spring, leaving the tape feedback and spring free to ring out. */
export function echoKernel(rate: number, initial: Frame & { fourierModule?: WebAssembly.Module }, clock: typeof echoTime,
  transport: ReturnType<typeof echoTransport>, parts = echoParts) {
  const { recorder, tape, springBank, line, scatter, defaults } = parts
  const reel = recorder(rate, tape, defaults)
  // Leave headroom for the shortest CE-2 sweep, even at 8 kHz. The
  // record filter is shared by the two ears, each with its own history.
  const half = rate < 12000 ? 4 : rate < 24000 ? 8 : 16
  const bank = initial.extraOversampling ? parts.tapeRate(rate < 80000 ? 4 : 2, half) : undefined
  const guard = bank && parts.tapeRate(2, half)
  const latency = bank?.delay ?? 0
  const levels = new Float64Array(latency)
  let prior = 0
  const stage = { restore: 1, gain: 0, cross: 0, feedback: 0, tank: 0, h1: 0, h2: 0, h3: 0, low: 0, high: 0, shift2: 0, shift3: 0 }
  // The reel writes its results eight frames back. At 8 kHz the shortest
  // CE-2 head can arrive after just 32 frames. Flush in smaller chunks at
  // low rates, retaining a guard while an advancing pitch head crosses it.
  const chunk = Math.min(128, Math.max(1, Math.floor(rate * .0035) - 8 - 2 * latency))
  const rampIn = 1 / (.012 * rate)
  let send = 0, route = 0
  const coils = springBank(rate, line, scatter, guard, latency)
  const ramp = 1 / (.022 * rate)
  let contact = 0, target = 0
  const meter = new Float32Array(1)
  const volume = 1 - Math.exp(-1 / (.012 * rate))
  const glide = 1 - Math.exp(-1 / (.066 * rate))
  const release = 1 - Math.exp(-1 / (.22 * rate))
  const pole = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / rate)
  const tapeLength = Math.ceil(4.6 * rate) + 2
  let blank = true
  let valid = 0, cursor = 0, phase = 0, envelope = 0
  // With the old clock these three corrections are exactly zero. The
  // physical mode slews each head separately, sharing the same motor.
  let offset2 = 0, offset3 = 0
  let interval = 0, color = 0, bass = 0, wow = 0, drive = 0
  let first = 0, second = 0, third = 0, spring = 0, mono = 0
  let time = 0, flutter = 0
  let fold = 0
  let input = 0, duck = 0
  // Independent flutter has a 14 Hz excursion of at most 0.2 ms.
  const flutterStep = 23 * 2 * Math.PI * .61 / rate
  let intensity = 0, fast = 0
  let s = initial
  function updateTape(frame: Frame) {
    if (valid) blank = false
    s = frame
    const mode = Math.round(s.audioEchoMode), model = Math.round(s.audioEchoModel)
    const deck = transport.decks[model] ?? transport.decks[1]
    const heads = transport.masks[mode] ?? 0
    // Share a fixed total gain across the active heads. At 120 BPM in sixteenths
    // with age, feedback and spring at zero, mode 11 gives three small-signal
    // copies at 125, 250 and 375 ms. Each is a third of the level from that head
    // alone.
    const n = (heads & 1) + ((heads >> 1) & 1) + (heads >> 2) || 1
    first = (heads & 1) / n
    second = ((heads >> 1) & 1) / n
    third = (heads >> 2) / n
    spring = mode >= 4 && mode <= 11 ? s.audioEchoSpring / 100 : 0
    mono = deck.mono
    const age = s.audioEchoAge / 100
    reel.tune(s, !valid)
    coils.tune(s.audioEchoDecay ?? 2.1, age, age)
    target = +(s.audioEchoCoils >= .5 && spring > 0)
    if (!valid) contact = target
    const machine = Math.round(s.audioEchoMachine ?? 0)
    route = +!!machine
    if (!valid) send = route
    l.circuit.tune(machine, age, s.audioEchoPitch ?? 0, !valid)
    r.circuit.tune(machine, age, s.audioEchoPitch ?? 0, !valid)
    intensity = (s.audioEchoFlutter ?? 0) * .000002 * rate
    interval = clock(s.audioEchoTime, s.audioEchoClock, s.audioTempo, machine) * rate / 1000
    if (s.audioEchoDistance >= .5) {
      // Corrections are measured from the old 1:2:3 grid. Slewing each
      // correction with the same pole as head one is equivalent to
      // slewing all three absolute times, even when their order flips.
      const free = s.audioEchoDistance >= 1.5
      interval = rate * transport.seconds(s.audioEchoInch1, s.audioEchoSpeed, free ? s.audioEchoTime : undefined)
      offset2 = rate * transport.seconds(s.audioEchoInch2, s.audioEchoSpeed, free ? s.audioEchoTime2 : undefined) - 2 * interval
      offset3 = rate * transport.seconds(s.audioEchoInch3, s.audioEchoSpeed, free ? s.audioEchoTime3 : undefined) - 3 * interval
    } else offset2 = offset3 = 0
    if (!valid) {
      stage.shift2 = offset2
      stage.shift3 = offset3
    }
    color = pole(Math.min(s.audioEchoTreble, deck.treble) * (1 - age * .65))
    bass = pole(s.audioEchoBass)
    drive = deck.drive + s.audioEchoDrive * .045
    // The choruses have their own modulation clocks. Avoid a common tape
    // wobble that masks the stereo movement or swamps MicroPitch at one cent.
    wow = machine >= 4 ? 0 : rate * age * deck.wow
    // Glide live changes. An empty tape has no earlier sound to bend,
    // and must honor the selected heads, clock and input cut immediately.
    if (valid) return
    fast = intensity
    time = interval
    stage.low = bass
    stage.high = color
    flutter = wow
    stage.gain = drive
    stage.h1 = first
    stage.h2 = second
    stage.h3 = third
    stage.tank = spring
    fold = mono
    input = +(s.audioDubCut < .5)
    stage.feedback = s.audioEchoFeedback / 100
    stage.cross = s.audioEchoCross / 100
    duck = s.audioEchoDuck / 100
  }
  function read(line: Float32Array, at: number) {
    // A fractional read just before the first recording still includes
    // part of sample zero. The earlier neighbor is silence, even on reset.
    if (cursor - at > valid) {
      const weight = 1 - (cursor - at - valid)
      if (!valid || weight <= 0) return 0
      const start = cursor - valid
      return weight * line[start < 0 ? start + line.length : start]!
    }
    if (at < 0) at += line.length
    // A read just shy of zero can round to one whole turn on wrap.
    if (at >= line.length) at = 0
    const i = Math.floor(at)
    return line[i]! + (at - i) * (line[i + 1 === line.length ? 0 : i + 1]! - line[i]!)
  }
  // Soft saturation has unity slope around zero in the regenerating path.
  function clip(x: number) { return x / Math.sqrt(1 + x * x) }
  // Both the spring driver and the output guard can generate another
  // folded third harmonic after the record electronics have removed it.
  function limiter() {
    const path = guard?.channel()
    function tick(x: number) {
      if (!path) return clip(x)
      path.push(x)
      path.store(0, clip(path.sample(0)))
      path.store(1, clip(path.sample(1)))
      return path.read()
    }
    return { tick, clear: () => path?.clear() }
  }
  function channel(span: number, side: number) {
    const tape = new Float32Array(tapeLength)
    const direct = new Float64Array(latency)
    const loop = new Float64Array(latency), reflection = new Float64Array(latency)
    const springDrive = limiter(), output = limiter()
    const coil = new Float32Array(Math.round(rate * span) - 2 * latency), scatter = new Float64Array(12)
    const damp = pole(4400)
    let at = 0
    const z = { bottom: 0, memory: 0, delayed: 0 }
    const circuit = parts.circuit(rate, side, (offset, move) => {
      // While gliding out of a short chorus, the advancing pitch head must
      // never read ahead of the write cursor. The slowest clock spans 4.5 s,
      // leaving 100 ms for motion and the 18.25 ms half-window.
      const minimum = reel.active ? chunk + 8 : 1
      // Independent heads can exchange places. Limit against the earliest
      // one, then move them together so every repeat has the same detune.
      const earliest = Math.min(offset, 2 * offset + stage.shift2, 3 * offset + stage.shift3)
      const shift = Math.max(minimum - earliest, move - latency)
      return stage.h1 * read(tape, cursor - offset - shift) + stage.h2 * read(tape, cursor - offset * 2 - stage.shift2 - shift) +
        stage.h3 * read(tape, cursor - offset * 3 - stage.shift3 - shift)
    }, parts.coating, bank, guard)
    function heads(offset: number) {
      const playback = circuit.play(offset)
      // Bandwidth belongs to playback, even with feedback at zero. Feed
      // that same signal back so each trip loses treble exactly once.
      z.delayed += stage.high * (playback - z.delayed)
      return z.delayed
    }
    function sample(x: number, other: number, block: Float32Array, slot: number) {
      const source = x
      // Read early for the output filter, but keep feedback at its original
      // time. Otherwise each repeat advances by another filter length.
      let echo = z.delayed + stage.cross * (other - z.delayed)
      if (latency) {
        const previous = loop[prior]!
        loop[prior] = echo
        echo = previous
      }
      z.bottom += stage.low * (echo - z.bottom)
      const magnetic = (source + stage.feedback * (echo - z.bottom)) * stage.gain
      const recorded = circuit.record(magnetic)
      tape[cursor] = recorded / stage.restore
      // Align the unprocessed reel input with the filtered circuit during
      // a live swap to Original. Both use the gain at recording time.
      const plain = latency ? direct[prior]! : magnetic
      if (latency) direct[prior] = magnetic
      // In Original the reel replaces the soft clip, just as before. In the
      // other circuits feed their output into the optional reel so that a
      // valve or stock edit can never bypass the selected converter.
      if (slot >= 0) block[slot] = plain + send * (recorded - plain)
      // All-pass dispersion makes the spring chirp. Its loop is independent
      // of tape feedback and stays below unity even at maximum spring level.
      let wave = valid < coil.length ? 0 : coil[at]!
      for (let i = 0; i < scatter.length; i++) {
        // Each stage has response (z⁻¹ − .67)/(1 − .67 z⁻¹). The first sample
        // takes the direct path twelve times, shrinking by (−.67)^12. The
        // nominal arrivals at 48 kHz are 1522 and 1781 frames. A filtered
        // impulse has pre-ringing but keeps the same peak time.
        const next = scatter[i]! - .67 * wave
        scatter[i] = wave + .67 * next
        wave = next
      }
      const reflected = latency ? reflection[prior]! : wave
      if (latency) reflection[prior] = wave
      z.memory += damp * (reflected - z.memory)
      coil[at] = springDrive.tick(source + .81 * z.memory)
      if (++at === coil.length) at = 0
      return z.delayed + (1 - contact) * stage.tank * wave * .7
    }
    function reset() {
      circuit.clear()
      direct.fill(0)
      loop.fill(0)
      reflection.fill(0)
      springDrive.clear()
      output.clear()
      scatter.fill(0)
      z.bottom = z.memory = z.delayed = 0
    }
    return { heads, sample, reset, circuit, tape, output }
  }
  const l = channel(.0317, 1), r = channel(.0371, -1)

  // Keep one straight flutter segment per 128 samples of tape. A caller
  // that cuts the segment in two inherits its slope and phase exactly.
  const period = 128
  let position = 0, motion = 0, slope = 0, flutterPhase = 0
  function segment() {
    motion = flutter * transport.motion(phase)
    const end = (phase + 2 * Math.PI * .61 * period / rate) % (2 * Math.PI)
    slope = (flutter * transport.motion(end) - motion) / period
    flutterPhase = 23 * phase
    phase = end
  }
  function silent(input: Float32Array | undefined) {
    if (input) for (let i = 0; i < input.length; i++) if (input[i] !== 0) return false
    return true
  }
  function processTape(left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array, frames: number) {
    // An untouched Original deck can wait for its first note without running
    // the filters and springs. Keep the tape and flutter clock in sync even
    // for partial blocks. Once sound or automation arrives, drain every tail.
    if (blank && !route && !target && !reel.active && silent(left) && silent(right)) {
      for (let i = 0; i < frames;) {
        if (!position) segment()
        const n = Math.min(period - position, frames - i)
        position = (position + n) % period
        i += n
      }
      if (latency) {
        levels.fill(stage.gain)
        prior = (prior + frames) % latency
      }
      valid = Math.min(valid + frames, tapeLength)
      cursor = (cursor + frames) % tapeLength
      outL.fill(0)
      outR.fill(0)
      return
    }
    blank = false
    let peak = 0, start = cursor, slot = reel.active ? 0 : -1
    for (let i = 0; i < frames; i++) {
      if (!position) segment()
      stage.shift2 += glide * (offset2 - stage.shift2)
      stage.shift3 += glide * (offset3 - stage.shift3)
      time += glide * (interval - time)
      stage.low += volume * (bass - stage.low)
      stage.high += volume * (color - stage.high)
      flutter += volume * (wow - flutter)
      stage.gain += volume * (drive - stage.gain)
      stage.h1 += volume * (first - stage.h1)
      stage.h2 += volume * (second - stage.h2)
      stage.h3 += volume * (third - stage.h3)
      fold += volume * (mono - fold)
      stage.tank += volume * (spring - stage.tank)
      input += volume * (+(s.audioDubCut < .5) - input)
      stage.feedback += volume * (s.audioEchoFeedback / 100 - stage.feedback)
      stage.cross += volume * (s.audioEchoCross / 100 - stage.cross)
      duck += volume * (s.audioEchoDuck / 100 - duck)
      const x = left?.[i] ?? 0, y = right?.[i] ?? x
      const level = Math.max(Math.abs(x), Math.abs(y))
      envelope += (level > envelope ? volume : release) * (level - envelope)
      const attenuate = 1 / (1 + 20 * duck * duck * envelope)
      const side = (y - x) * fold * .5
      let offset = time + motion + slope * position
      if (fast || intensity) {
        fast += volume * (intensity - fast)
        if (!intensity && fast < 1e-7) fast = 0
        offset += fast * Math.sin(flutterPhase + flutterStep * position)
      }
      if (++position === period) position = 0
      if (send !== route) send += Math.max(-rampIn, Math.min(rampIn, route - send))
      const a = l.heads(offset), b = r.heads(offset)
      stage.restore = latency ? levels[prior]! || 1 : stage.gain
      const feedL = input * (x + side), feedR = input * (y - side)
      let wetL = l.sample(feedL, b, reel.left, slot), wetR = r.sample(feedR, a, reel.right, slot)
      if (slot >= 0) {
        reel.gains[slot++] = stage.restore
        if (slot === chunk || i + 1 === frames) {
          reel.write(l.tape, r.tape, start, slot)
          slot = reel.active ? 0 : -1
          start = (cursor + 1) % tapeLength
        }
      }
      if (latency) {
        levels[prior] = stage.gain
        if (++prior === latency) prior = 0
      }
      if (target || contact) {
        const wet = coils.tick(feedL, feedR)
        wetL += contact * stage.tank * wet.l
        wetR += contact * stage.tank * wet.r
        contact += Math.max(-ramp, Math.min(ramp, target - contact))
        if (!contact) coils.clear()
      }
      outL[i] = l.output.tick(wetL) * attenuate
      outR[i] = r.output.tick(wetR) * attenuate
      peak = Math.max(peak, Math.abs(wetL), Math.abs(wetR))
      if (valid < tapeLength) valid++
      if (++cursor === tapeLength) cursor = 0
    }
    meter[0] = Math.max(peak, meter[0]! * .97)
  }
  function resetTape() {
    // Reset invalidates the old tape without erasing its samples.
    blank = false
    levels.fill(0)
    position = prior = 0
    valid = envelope = meter[0] = 0
    l.reset()
    r.reset()
    reel.clear()
    coils.clear()
    contact = target
  }
  // Crossfade only when entering or leaving the phaser. The original
  // circuits retain their tape, and never pay for an idle sweep.
  const sweep = parts.phaser(rate, clock, initial.fourierModule)
  const fade = Math.ceil(.012 * rate)
  let selected = false, progress = 0, played = false
  function update(frame: Frame) {
    selected = Math.round(frame.audioEchoMachine) === 7
    if (!played) progress = selected ? fade : 0
    if (selected) sweep.update(frame)
    else updateTape(frame)
  }
  update(initial)
  function process(_time: number, left: Float32Array | undefined, right: Float32Array | undefined,
    outL: Float32Array, outR: Float32Array) {
    played = true
    // Park the reel at the same sample for any caller block size.
    const remaining = fade - progress
    if (!selected) processTape(left, right, outL, outR, outL.length)
    else if (remaining) processTape(undefined, undefined, outL, outR, Math.min(remaining, outL.length))
    if (!selected && !progress) return
    let peak = 0
    for (let i = 0; i < outL.length; i++) {
      progress = selected ? Math.min(fade, progress + 1) : progress - 1
      if (!progress) { sweep.reset(); break }
      const blend = progress / fade
      const x = left?.[i] ?? 0
      const wet = selected ? sweep.tick(x, right?.[i] ?? x) : sweep.tick(0, 0)
      outL[i] = blend === 1 ? wet.l : outL[i]! * (1 - blend) + wet.l * blend
      outR[i] = blend === 1 ? wet.r : outR[i]! * (1 - blend) + wet.r * blend
      peak = Math.max(peak, Math.abs(outL[i]!), Math.abs(outR[i]!))
    }
    if (remaining && progress === fade) resetTape()
    meter[0] = Math.max(peak, meter[0]! * (selected ? .97 : 1))
  }
  function reset() {
    resetTape()
    sweep.reset()
    played = false
    progress = selected ? fade : 0
  }
  return { update, process, meter, reset, get valves() { return reel.valves }, get faults() { return reel.faults } }
}
