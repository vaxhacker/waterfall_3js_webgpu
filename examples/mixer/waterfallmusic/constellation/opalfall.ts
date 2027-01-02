import { fourier, fourierNode, prepareFourier, workletFourier } from '@waterfallsim/sdk/audio/fourier'
import { audioModule } from '@waterfallsim/sdk/audio/module'
import { processorLost } from '@waterfallmusic/sdk/constellation/voices'
import { streamOutput } from '@waterfallmusic/sdk/constellation/fourotters'
import { pulseQueue } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Dial, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'

/** The editor and the audio thread reconstruct the same weighted path from the host clock. */
export function opalBoard() {
  const periods = [0, 0.5, 1, 1.5, 2, 3, 4]
  const walks = [0, 2, 4, 8, 16, 32]
  const scales = [
    [],
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    [0, 2, 4, 5, 7, 9, 11],
    [0, 2, 3, 5, 7, 8, 10],
    [0, 2, 4, 7, 9],
  ]
  function roll(seed: number, event: number, lane: number) {
    let x = Math.imul(seed + 1, 7331) ^ Math.imul(event + 1, 0x7f4a7c15) ^ Math.imul(lane + 1, 0x85ebca77)
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
    x = Math.imul(x ^ (x >>> 16), 0x45d9f3b)
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296
  }
  // Four decimal digits per group. Unused chords retain their own weights.
  const bank = (row: number, to: number) => 'route' + row + '_' + (to >> 2)
  function weight(p: Patch, row: number, to: number) {
    return Math.floor(p[bank(row, to)]! / 10 ** (to % 4)) % 10
  }
  function setWeight(p: Patch, row: number, to: number, value: number) {
    const key = bank(row, to)
    return { [key]: p[key]! + (value - weight(p, row, to)) * 10 ** (to % 4) }
  }
  // One late pulse can retrace 127 moves. Unpack each visited row just
  // once per walk, even for a route that always draws the last chord.
  const repeats = Array.from({ length: 16 }, (_, row) => 'repeat' + row)
  const routes = Array.from({ length: 64 }, (_, i) => bank(i >> 2, (i & 3) * 4))
  const weights = new Uint8Array(16 * 16)
  const sums = new Uint8Array(16)
  let visited = 0
  function move(p: Patch, row: number, event: number) {
    const draw = roll(p.seed!, event, 18)
    if (draw < p.bias! / 100) return p.home! % p.chords!
    const start = row * 16
    if (!(visited & (1 << row))) {
      let sum = 0,
        digits = 0
      for (let j = 0; j < p.chords!; j++) {
        if (!(j & 3)) digits = Math.floor(p[routes[(start + j) >> 2]!]!)
        const value = digits % 10
        weights[start + j] = value
        sum += value
        digits = Math.floor(digits / 10)
      }
      sums[row] = sum
      visited |= 1 << row
    }
    let choice = (sums[row]! * (draw * 100 - p.bias!)) / (100 - p.bias!)
    for (let j = 0; j < p.chords!; j++) {
      choice -= weights[start + j]!
      if (choice < 0) return j
    }
    return row
  }
  function next(p: Patch, row: number, event: number) {
    visited = 0
    return move(p, row, event)
  }
  function chord(p: Patch, tick: number) {
    visited = 0
    const span = walks[p.walk!]!
    let row = p.home! % p.chords!,
      visits = 0
    if (!span) return row
    const turn = Math.max(0, Math.floor(tick / span))
    // A new deal every 128 moves bounds work after a seek or a long session.
    for (let i = turn - (turn % 128); i < turn; i++) {
      if (++visits < p[repeats[row]!]!) continue
      row = move(p, row, i)
      visits = 0
    }
    return row
  }
  function interval(p: Patch, tempo: number) {
    return p.division ? (periods[p.division]! * 15) / tempo : p.millis! / 1000
  }
  function delay(p: Patch, lane: number, period: number, swing: number) {
    return Math.round(period * (lane + 1 + (p.notes && !(lane % 2) ? swing : 0)))
  }
  function tuned(offset: number, input: number, root: number, scale: number) {
    if (!scale || !input || !root) return offset
    const source = 12 * Math.log2(input / root)
    let closest = Infinity
    for (const degree of scales[scale]!) {
      const pitch = degree + 12 * Math.round((source + offset - degree) / 12) - source
      if (Math.abs(pitch - offset) < Math.abs(closest - offset)) closest = pitch
    }
    return closest
  }
  return { roll, weight, setWeight, next, chord, interval, delay, tuned }
}

/** When a head wraps, match the incoming waveform to the one still playing.
 * Search once per handoff, using short decimated windows and no allocations. */
export function matchedShifter(rate: number, window: number) {
  const range = Math.min(Math.floor(window / 6), Math.round(rate * 0.006))
  const span = window - 2 * range
  const stride = Math.max(1, Math.round(rate / 8000))
  let phase = 0.5,
    a = 0,
    b = 0
  function match(line: Float32Array, write: number, incoming: number, current: number) {
    // Look towards the middle of the history on either side of the wrap.
    const step = incoming < current ? -stride : stride
    const start = write - Math.round(incoming)
    const ref = write - Math.round(current)
    let best = 0,
      score = 0.5
    for (let pass = 0; pass < 2; pass++) {
      const lo = pass ? Math.max(-range, best - stride) : -range
      const hi = pass ? Math.min(range, best + stride) : range
      for (let shift = lo; shift <= hi; shift += pass ? 1 : stride) {
        let power = 1e-12,
          cross = 0
        for (let j = 0; j < 32; j++) {
          const u = start - shift + j * step
          const v = ref + j * step
          const x = line[u < 0 ? u + line.length : u]!
          const y = line[v < 0 ? v + line.length : v]!
          cross += x * y
          power += x * x + y * y
        }
        const fit = (2 * cross) / power
        if (fit > score) {
          best = shift
          score = fit
        }
      }
    }
    return best
  }
  function read(line: Float32Array, pos: number) {
    if (pos < 0) pos += line.length
    const i = Math.floor(pos)
    return line[i]! + (line[i + 1 === line.length ? 0 : i + 1]! - line[i]!) * (pos - i)
  }
  return {
    reset() {
      phase = 0.5
      a = b = 0
    },
    tick(line: Float32Array, write: number, delta: number) {
      const previous = phase
      phase += delta / span
      const wrap = phase < 0 || phase >= 1
      phase -= Math.floor(phase)
      const first = 2 + range + phase * span
      const other = first + (phase < 0.5 ? 0.5 : -0.5) * span
      if (wrap) a = match(line, write, first, other + b)
      else if (previous < 0.5 !== phase < 0.5) b = match(line, write, other, first + a)
      const blend = 0.5 - 0.5 * Math.cos(2 * Math.PI * phase)
      return blend * read(line, write - first - a) + (1 - blend) * read(line, write - other - b)
    },
  }
}

/** One mono analysis shared by eight pitch shifters. Each channel gets a separate
 * regeneration line and pan. No copy of the unprocessed signal reaches the return. */
export function opalKernel(
  rate: number,
  fft: typeof fourier,
  board: ReturnType<typeof opalBoard>,
  shifter = matchedShifter,
  makeQueue: typeof pulseQueue = pulseQueue,
  module?: WebAssembly.Module,
  output = streamOutput,
) {
  const leftOut = output(rate),
    rightOut = output(rate)
  const size = 2 ** Math.round(Math.log2(rate * 0.021))
  const hop = size / 4,
    half = size / 2,
    tau = 2 * Math.PI
  const transform = fft(size),
    re = new Float64Array(size),
    im = new Float64Array(size)
  const window = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((tau * i) / size))
  // The FFT plan can be shared across processors. These phases belong to
  // this instrument alone and must survive between hops, even in silence.
  // Put the analysis and all eight histories in one fixed allocation so
  // changing the voice count never creates a new view on the audio thread.
  // tools/audio-wasm/kernels.wat, advance. Plane 0 is measured frequency
  // in bins, planes 1..8 accumulate radians for one tap apiece. Each plane
  // includes Nyquist for the JS view. Its stride can be 8 mod 16, which
  // is legal for v128.load. The byte limit below excludes Nyquist. Counting
  // unused DC yields an even number of f64 lanes with no scalar tail.
  // A fixed memory keeps those views valid for the lifetime of the node.
  function phaseBank() {
    if (!module || half < 2 || half > 4096) return
    const stride = (half + 1) * Float64Array.BYTES_PER_ELEMENT
    const pages = Math.ceil((9 * stride) / 65536)
    const memory = new WebAssembly.Memory({ initial: pages, maximum: pages })
    const { advance } = new WebAssembly.Instance(module, { env: { memory } }).exports
    if (typeof advance !== 'function') throw Error('Opal phase kernel missing')
    return { memory, advance }
  }
  const bank = phaseBank()
  const plane = (i: number) =>
    bank
      ? new Float64Array(bank.memory.buffer, i * (half + 1) * Float64Array.BYTES_PER_ELEMENT, half + 1)
      : new Float64Array(half + 1)
  const power = new Float64Array(half + 1),
    frequency = plane(0)
  const magnitude = new Float64Array(half + 1),
    previous = new Float64Array(half + 1)
  let lastBin = 0
  const peaks = new Uint16Array(half + 1)
  // In samples. The longest spacing is a quarter note at 30 BPM, the slowest song.
  const maxPeriod = Math.ceil(rate * 2)
  const loop = new Float32Array(maxPeriod)
  // Only taps 1, 3, 5 and 7 swing, by at most half a period. Tap 8
  // and the longest feedback cycle both fit with one guard frame.
  const capacity = 8 * maxPeriod + 1
  const source = new Float32Array(2 * size)
  // Even at unity pitch the source spends one window in the shifter.
  // Keep the chosen free delay with its input until the tap consumes it.
  const spacing = new Uint32Array(size)
  // The repeat head reads one window behind the echo. Give the fixed
  // head the same latency, keeping the original gain and due time.
  const transition = Math.round(rate * 0.004)
  const repeatGain = new Float64Array(size)
  const repeatCycle = new Uint32Array(size)
  let direct = false,
    sending = 0
  const edge = Math.round(rate * 0.0015)
  const pulses = makeQueue<{ step: number; time: number; swing: number }>()
  const limit = (v: number) => Math.max(-1, Math.min(1, v))
  const voices = Array.from({ length: 8 }, (_, i) => ({
    wheel: new Float32Array(0),
    // A reset invalidates the whole delay, including echoes not due for
    // seconds. Clear only the pages we actually write on the audio thread.
    pages: new Uint8Array(Math.ceil(capacity / 256)),
    feedback: new Float32Array(size * 2),
    phase: plane(i + 1),
    /** What goes into the wheel, without the jump when the taps change. */
    entry: output(rate),
    lastShifted: 0,
    blendFrom: 0,
    blendBack: 0,
    overlap: new Float32Array(size),
    // Keep four doubles per delayed frame until finish() can replay both
    // wheel writes in order. Tap zero may be audible immediately. At a
    // 256-frame hop only taps 2 and up can land in the second group.
    // Reserve once here so the audio thread never grows a staging buffer.
    due: 0,
    pitch: 1,
    pending: new Float64Array(hop >= 512 && i ? 4 * 384 : hop === 256 && i >= 2 ? 4 * 128 : 0),
    note: 0,
    goal: 0,
    ratio: 1,
    rate: 1,
    direct: shifter(rate, size * 2 - 4),
    repeat: shifter(rate, size * 2 - 4),
    left: 1,
    right: 1,
    /** Where the two gains above go. */
    toLeft: 1,
    toRight: 1,
    delay: 0,
    gate: 1,
    level: 1,
  }))
  let patch: Patch | undefined,
    period = 1,
    cycle = 1,
    root = 0,
    count = 0
  let head = 0,
    cursor = 0,
    slot = 0,
    draws = 0,
    step = 0,
    row = 0
  let straight = 0,
    swing = 0,
    detected = 0,
    blend = 1,
    gain = 1,
    voiceGain = 1,
    feedback = 0,
    feedbackStep = 0,
    feedbackLeft = 0
  let held = 0,
    releaseFrom = 0,
    releaseLeft = 0,
    pointer = 0,
    recording = false,
    repeats = 0
  let envelope = 0,
    threshold = 1,
    armed = true
  const decay = Math.exp(-1 / (0.05 * rate)),
    splice = Math.round(rate * 0.002)
  const fade = 1 - Math.exp(-1 / (0.003 * rate))

  // Normalized difference at about 8 kHz. A local minimum with reliable
  // periodicity is refined parabolically. Silence and noise leave pitches alone.
  const stride = Math.max(1, Math.round(rate / 8000))
  const longest = Math.min(Math.floor(size / stride), Math.ceil(rate / (65 * stride)))
  const samples = new Float32Array(2 * longest),
    difference = new Float64Array(longest + 1)
  function detect() {
    const length = source.length
    for (let i = 0; i < samples.length; i++)
      samples[i] = source[(cursor - stride * (i + 1) + length) % length]!
    let total = 0
    for (let lag = 1; lag <= longest; lag++) {
      let sum = 0
      for (let i = 0; i < longest; i++) {
        const d = samples[i]! - samples[i + lag]!
        sum += d * d
      }
      total += sum
      difference[lag] = total > 1e-7 ? (lag * sum) / total : 1
      if (lag < rate / (1200 * stride) + 1) continue
      const a = difference[lag - 2]!,
        b = difference[lag - 1]!,
        c = difference[lag]!
      if (b < 0.16 && b < a && b <= c) return rate / (stride * (lag - 1 + (0.5 * (a - c)) / (a + c - 2 * b)))
    }
    return 0
  }

  function timing(p: Patch) {
    for (let i = 0; i < count; i++) voices[i]!.delay = Math.max(1, board.delay(p, i, period, swing) - size)
  }
  function targets(p: Patch, first: boolean) {
    for (let i = 0; i < count; i++) {
      const v = voices[i]!
      const offset = p['pitch' + row + '_' + i]!
      v.goal = p.notes ? board.tuned(offset, detected, root, p.correct!) : 0
      if (first || !p.glide || !p.notes) v.note = v.goal
      const pan =
        p.pan === 0
          ? i % 2
            ? 1
            : -1
          : p.pan === 1
            ? (2 * i) / Math.max(1, count - 1) - 1
            : board.roll(p.seed!, row, i) * 2 - 1
      const position = count > 1 ? (pan * p.width!) / 100 : 0
      v.toLeft = Math.sqrt(1 - position)
      v.toRight = Math.sqrt(1 + position)
      if (first) {
        v.left = v.toLeft
        v.right = v.toRight
      }
    }
  }
  function pitches(p: Patch) {
    for (let i = 0; i < count; i++) {
      const v = voices[i]!
      v.note += (v.goal - v.note) * blend
      if (Math.abs(v.goal - v.note) < 0.001) v.note = v.goal
      const ratio = 2 ** (v.note / 12)
      const next = p.shift === 2 ? ratio : p.shift === 1 ? 2 ** (p.increment! / 12) : 1
      // A moving head can be anywhere in the window when it returns
      // to centre. Ease that join and start the next move at centre.
      if (v.ratio !== 1 && ratio === 1) {
        if (!p.algorithm) v.entry.switchMode()
        v.direct.reset()
      }
      if (v.rate !== 1 && next === 1) {
        v.blendFrom = v.lastShifted
        v.blendBack = feedback ? transition : 0
        v.repeat.reset()
      }
      v.ratio = ratio
      v.rate = next
    }
  }
  function gates(p: Patch) {
    for (let i = 0; i < count; i++) {
      const v = voices[i]!
      v.gate = !p.notes || board.roll(p.seed!, draws, i) * 100 < p['chance' + i]! ? 1 : 0
    }
  }
  function prepare(v: (typeof voices)[number], index: number) {
    const page = index >>> 8
    if (v.pages[page]) return
    v.wheel.fill(0, page * 256, (page + 1) * 256)
    v.pages[page] = 1
  }
  function primeSpacing() {
    sending = voices[0]!.delay
    spacing.fill(sending)
  }
  // Estimate only the sustained part of a seam. Exclude isolated strikes
  // from the correction, never from the signal sent to the delay. A sixth
  // difference predicts the centre of a smooth wave from three pairs.
  // Use alternate samples so a two-frame attack cannot mask its neighbour.
  function sustain(at: number) {
    const mask = source.length - 1
    const x = source[at & mask]!
    const a = source[(at - 2) & mask]!
    const b = source[(at + 2) & mask]!
    const c = source[(at - 4) & mask]!
    const d = source[(at + 4) & mask]!
    const e = source[(at - 6) & mask]!
    const f = source[(at + 6) & mask]!
    // Three or four adjacent samples can include one of the inner pair.
    // Only bridge them if both sides settle to the same quiet background.
    const distance = Math.min(Math.abs(x - c), Math.abs(x - d))
    const spread = Math.abs(c - d) + Math.abs(c - e) + Math.abs(d - f)
    if (distance > 4 * spread) {
      const variation =
        Math.abs(c - source[(at - 5) & mask]!) +
        Math.abs(d - source[(at + 5) & mask]!) +
        Math.abs(e - source[(at - 7) & mask]!) +
        Math.abs(f - source[(at + 7) & mask]!)
      if (distance > 4 * (spread + variation)) return (c + d) / 2
    }
    if ((x - a) * (x - b) <= 0) return x
    const slope = Math.abs(a - b) + Math.abs(a - c) + Math.abs(b - d) + Math.abs(c - e) + Math.abs(d - f)
    if (Math.min(Math.abs(x - a), Math.abs(x - b)) <= 2 * slope) return x
    return limit((15 * (a + b) - 6 * (c + d) + e + f) / 20)
  }
  // Ease the two edges of a free-time change in opposite directions.
  // Both are still in the future. Stop each taper at the first zero crossing.
  function join(v: (typeof voices)[number], before: number, after: number) {
    const pos = cursor + size
    const value = sustain(pos - 1)
    if (!value) return
    const radius = Math.min(edge, before - 1, after - 1)
    for (let side = -1; side <= 1; side += 2) {
      let level = value
      for (let j = 0; j < radius; j++) {
        const n = side < 0 ? -1 - j : j
        const y = sustain(pos + n)
        if (level * y <= 0) break
        if (Math.abs(y) < Math.abs(level)) level = y
        const t = (j + 0.5) / (2 * radius) + 0.5
        const x = side * level * (1 - t * t * (3 - 2 * t))
        const from = (head + before + n) % capacity
        const to = (head + after + n) % capacity
        prepare(v, from)
        prepare(v, to)
        v.wheel[from] = limit(v.wheel[from]! + x)
        v.wheel[to] = limit(v.wheel[to]! - x)
      }
    }
  }
  function clear() {
    head = cursor = slot = draws = 0
    detected = held = releaseLeft = envelope = 0
    armed = true
    source.fill(0)
    previous.fill(0)
    repeatGain.fill(0)
    for (const v of voices) {
      v.due = 0
      v.entry.reset()
      v.blendBack = v.lastShifted = 0
      v.pages.fill(0)
      v.feedback.fill(0)
      v.phase.fill(0)
      v.overlap.fill(0)
      v.direct.reset()
      v.repeat.reset()
    }
  }
  function releaseLatch() {
    if (!held) return
    // Ease from the last sample heard. Reading the loop head again
    // would play a fifth attack after the four automatic repeats.
    if (!recording || held - pointer < splice) {
      releaseFrom = loop[(pointer || held) - 1]!
      releaseLeft = transition
    }
    held = 0
  }
  function capture() {
    releaseLeft = 0
    held = period
    recording = true
    repeats = pointer = 0
    // The end of the loop dissolves into the audio preceding the attack.
    // This keeps a one-sample transient intact and avoids a false extra hit.
    for (let i = 0; i < splice; i++)
      loop[held - splice + i] = source[(cursor + source.length - splice + i) % source.length]!
  }
  function input(sample: number, p: Patch) {
    if (p.trigger && !p.latch) {
      envelope = Math.max(Math.abs(sample), envelope * decay)
      if (envelope < threshold * 0.5) armed = true
      if (!held && armed && envelope >= threshold) {
        armed = false
        capture()
      }
    }
    if (!held) {
      return releaseLeft ? sample + (releaseFrom - sample) * (releaseLeft-- / transition) : sample
    }
    let value = recording ? sample : loop[pointer]!
    if (recording) {
      if (held - pointer < splice) value += (loop[pointer]! - value) * (1 - (held - pointer) / splice)
      loop[pointer] = value
    }
    if (++pointer === held) {
      pointer = 0
      if (recording) recording = false
      else if (!p.latch && (p.trigger === 1 ? ++repeats >= 4 : envelope < threshold * 0.5)) releaseLatch()
    }
    return value
  }
  function configure(p: Patch, tonic: number, tempo: number) {
    const reset = !patch || patch.panic !== p.panic
    const active = Math.max(1, p.notes!)
    const algorithmChanged = !!p.notes && patch?.algorithm !== p.algorithm
    const changed = patch?.notes !== p.notes || algorithmChanged
    const resize = count !== active
    // Only taps that survive the edit need their last sample for a crossfade.
    // Panic discards every pending write, including any unfinished fade.
    if (reset) clear()
    else if (changed) {
      for (let i = 1; i < Math.min(count, active); i++) {
        const v = voices[i]!
        if (v.due) finish(v)
      }
    }
    // Smooth the audible cut separately. Never feed the last output back
    // into a delay line that the listener has just cleared.
    if (reset || resize) {
      leftOut.switchMode()
      rightOut.switchMode()
    }
    if (changed) {
      for (let i = 0; i < active; i++) voices[i]!.entry.switchMode()
    }
    for (let i = 0; i < voices.length; i++) {
      const v = voices[i]!
      if (i < active && !v.wheel.length) {
        // Taps are added in order and keep their storage while muted.
        // At 88.2 and 96 kHz, eight separate allocations can cost several
        // audio blocks at startup. Allocate only the new taps together.
        // Each gets disjoint samples. Earlier echoes never need a copy.
        // Smaller buffers showed no consistent benefit from grouping.
        const end = Math.min(voices.length, Math.ceil(active))
        if (hop < 512 || end === i + 1) v.wheel = new Float32Array(capacity)
        else {
          const bytes = capacity * Float32Array.BYTES_PER_ELEMENT
          const buffer = new ArrayBuffer((end - i) * bytes)
          for (let j = i; j < end; j++) {
            voices[j]!.wheel = new Float32Array(buffer, (j - i) * bytes, capacity)
          }
        }
      }
      if (i >= active && i < count) {
        v.due = 0
        v.entry.reset()
        v.blendBack = v.lastShifted = 0
        v.pages.fill(0)
        v.feedback.fill(0)
      }
      // Plain delay keeps tap zero but stops consuming its spectral overlap.
      const disabled = i === 0 && patch?.notes && !p.notes
      if (algorithmChanged || disabled || (i >= active && i < count)) {
        v.overlap.fill(0)
        v.phase.fill(0)
      }
    }
    root = tonic
    straight = 15 / tempo
    period = Math.max(size + 1, Math.min(maxPeriod, Math.round(rate * board.interval(p, tempo))))
    count = active
    cycle = count * period
    threshold = 10 ** (p.threshold! / 20)
    if (p.latch) {
      if (reset || !patch?.latch) capture()
    } else if (!p.trigger || patch?.latch || p.trigger !== patch?.trigger) {
      releaseLatch()
      envelope = 0
      armed = true
    }
    if (!p.correct) detected = 0
    blend = p.glide ? 1 - Math.exp(-96 / ((rate * p.glide!) / 1000)) : 1
    // The dial changes both the level heard now and the next repeat.
    // Ease both together or the click comes back one cycle later.
    voiceGain = 0.83 / Math.sqrt(count)
    if (reset || resize) {
      feedback = p.feedback!
      feedbackLeft = 0
    } else if (p.feedback !== patch?.feedback) {
      feedbackLeft = Math.max(1, Math.round(0.003 * rate))
      feedbackStep = (p.feedback! - feedback) / feedbackLeft
    }
    gain = voiceGain * (1 - (0.5 * feedback) / 100)
    timing(p)
    row = board.chord(p, step)
    targets(p, reset)
    pitches(p)
    gates(p)
    // Only an unshifted, ungated direct tap has this one-to-one source
    // clock. Leave sync, spectral windows and regeneration on their clocks.
    const plain =
      !p.division &&
      !p.trigger &&
      !p.latch &&
      !p.feedback &&
      (!p.notes ||
        (p.notes === 1 &&
          !p.algorithm &&
          !p.correct &&
          !p.walk &&
          p.chance0 === 100 &&
          voices[0]!.ratio === 1 &&
          voices[0]!.goal === 0))
    if (plain && (reset || changed || !direct)) primeSpacing()
    direct = plain
    if (reset) for (const v of voices) v.level = v.gate
    patch = p
  }

  // Use the measured phase advance of the strongest nearby partial for
  // each group of bins. Translate the group as a unit about the window centre.
  function analyze() {
    for (let n = 0; n < size; n++) {
      re[n] = window[n]! * source[(cursor + size + n) % (2 * size)]!
      im[n] = 0
    }
    transform(re, im)
    for (let k = 0; k <= half; k++) {
      const a = re[k]!,
        b = im[k]!,
        phase = Math.atan2(b, a)
      const cycles = (phase - previous[k]!) / tau - k / 4
      frequency[k] = k + (cycles - Math.round(cycles)) * 4
      previous[k] = phase
      power[k] = a * a + b * b
    }
    // Use the same power floor as synthesis. A quiet bin can still
    // influence the frequency analysis above, but needs no peak lookup.
    lastBin = 0
    for (let k = 1; k < half; k++) {
      if (power[k]! < 1e-14) continue
      lastBin = k
      magnitude[k] = Math.sqrt(power[k]!)
      let strongest = k
      for (let j = Math.max(1, k - 2); j <= Math.min(half - 1, k + 2); j++)
        if (power[j]! > power[strongest]!) strongest = j
      peaks[k] = strongest
    }
  }
  function synthesize(v: (typeof voices)[number], ratio: number) {
    v.overlap.copyWithin(0, hop).fill(0, size - hop)
    if (bank) {
      // A partial phase write invalidates this processor. Propagate the
      // trap so the host cannot play the next block with different history.
      bank.advance(v.phase.byteOffset, half * Float64Array.BYTES_PER_ELEMENT, ratio - 1)
    } else {
      for (let k = 1; k < half; k++) {
        const d = frequency[k]! * (ratio - 1)
        v.phase[k] = (v.phase[k]! + (d * tau) / 4) % tau
      }
    }
    // The old overlap still drains, and phases keep advancing while
    // silent. Only the new inverse transform and its scratch can be
    // skipped. Echoes already in the delay line keep playing normally.
    if (!lastBin) return
    // The mirror loop overwrites the upper half.
    re.fill(0, 0, half + 1)
    im.fill(0, 0, half + 1)

    // The peak is within two bins of k and its measured frequency
    // differs by at most another two. When shifting up, every bin
    // at or beyond half / ratio + 4 must land past Nyquist. Stop
    // here only after advancing ALL phases for the next pitch change.
    const end = ratio > 1 ? Math.min(lastBin + 1, Math.ceil(half / ratio) + 4) : lastBin + 1
    for (let k = 1; k < end; k++) {
      if (power[k]! < 1e-14) continue
      const peak = peaks[k]!
      const move = Math.round(frequency[peak]! * (ratio - 1))
      const j = k + move
      if (j <= 0 || j >= half) continue
      const phi = previous[k]! + v.phase[peak]!
      const amplitude = magnitude[k]! * (move & 1 ? -1 : 1)
      re[j] = re[j]! + Math.cos(phi) * amplitude
      im[j] = im[j]! + Math.sin(phi) * amplitude
    }
    for (let k = 1; k < half; k++) {
      re[size - k] = re[k]!
      im[size - k] = -im[k]!
    }
    transform(im, re)
    for (let n = 0; n < size; n++) v.overlap[n] = v.overlap[n]! + (window[n]! * re[n]!) / (size * 1.5)
  }

  // A late tap sees the same analysis planes until the next hop. Replay
  // its pending frames in order. Each record holds the wheel index, gate
  // gain, feedback index (-1 for none) and feedback sample. Keep doubles
  // until the original Float32 wheel writes, even when both hit one slot.
  function finish(v: (typeof voices)[number]) {
    synthesize(v, v.pitch)
    const pending = v.pending,
      wheel = v.wheel
    const frames = cursor & (hop - 1)
    for (let n = 0; n < frames; n++) {
      const slot = n * 4,
        at = pending[slot]!,
        to = pending[slot + 2]!
      prepare(v, at)
      wheel[at] = limit(wheel[at]! + v.entry.sample(v.overlap[n]!) * pending[slot + 1]!)
      if (to >= 0) {
        prepare(v, to)
        wheel[to] = limit(wheel[to]! + pending[slot + 3]!)
      }
    }
    v.due = 0
  }

  function process(
    left: Float32Array | undefined,
    right: Float32Array | undefined,
    outL: Float32Array,
    outR: Float32Array,
    time: number,
  ) {
    const p = patch
    if (!p) return
    // Reject invalid samples in each channel before mixing to mono.
    // Even a single NaN in the phase history can mute later notes.
    const spectral = p.algorithm && p.notes
    for (let n = 0; n < outL.length; n++) {
      while (pulses.next && pulses.next.time <= time + n / rate) {
        const beat = pulses.take()!
        step = beat.step
        if (beat.swing !== swing) {
          swing = beat.swing
          timing(p)
          if (direct && p.notes && !swing) primeSpacing()
        }
        if (p.walk) {
          const next = board.chord(p, step)
          if (next !== row) {
            row = next
            targets(p, false)
          }
        }
      }
      if (!(cursor % 32)) pitches(p)
      if (!(cursor % hop) && spectral) {
        analyze()
        for (let i = 0; i < count; i++) {
          const v = voices[i]!
          // The first tap can be a single sample away. All other taps
          // and their feedback are at least size samples in the future.
          // At 44.1 and 48 kHz a hop spans two typical render blocks. With
          // eight taps the first block used to do all nine transforms. Keep
          // analysis and the early taps together, then synthesize the rest
          // 128 samples later, before their first possible output. The saved
          // pitch and shared analysis still describe the original hop.
          v.due = 0
          if (lastBin) {
            if (hop >= 512) v.due = Math.floor((i * 4) / count) * 128
            else if (hop === 256 && count >= 4 && i * 2 >= count) v.due = 128
          }
          if (v.due) v.pitch = v.ratio
          else synthesize(v, v.ratio)
        }
      }
      const l = left?.[n] ?? 0,
        r = right?.[n] ?? l
      const sample = 0.5 * ((Number.isFinite(l) ? l : 0) + (Number.isFinite(r) ? r : 0))
      source[cursor] = limit(input(sample, p))
      if (feedbackLeft) {
        feedback = --feedbackLeft ? feedback + feedbackStep : p.feedback!
        gain = voiceGain * (1 - (0.5 * feedback) / 100)
      }
      const index = cursor & (size - 1)
      const amount = repeatGain[index]!
      const distance = repeatCycle[index]! - size
      repeatGain[index] = feedback
      repeatCycle[index] = cycle
      let a = 0,
        b = 0
      for (let i = 0; i < count; i++) {
        const v = voices[i]!,
          wheel = v.wheel
        const frame = cursor & (hop - 1)
        if (v.due && frame === v.due) finish(v)
        const echo = v.pages[head >>> 8] ? wheel[head]! : 0
        wheel[head] = 0
        v.left += (v.toLeft - v.left) * fade
        v.right += (v.toRight - v.right) * fade
        a += echo * v.left
        b += echo * v.right
        v.feedback[cursor] = echo
        // A fixed return was sent before the current tap. Preserve that
        // order when the last tap lands in the same Float32 wheel slot.
        if (v.rate === 1 && amount) {
          let value = v.feedback[cursor ^ size]!
          if (v.blendBack) value += (v.blendFrom - value) * (v.blendBack-- / transition)
          let to = head + distance
          if (to >= capacity) to -= capacity
          prepare(v, to)
          wheel[to] = limit(wheel[to]! + (value * amount) / 100)
        } else if (!feedback) v.blendBack = 0
        let delay = v.delay
        if (direct && (!p.notes || !swing)) {
          delay = spacing[index]!
          spacing[index] = v.delay
          if (sending !== delay) join(v, sending, delay)
          sending = delay
        }
        // Both writes can wrap only once.
        let at = head + delay
        if (at >= capacity) at -= capacity
        let voice: number
        if (spectral) voice = v.overlap[cursor & (hop - 1)]!
        else if (v.ratio === 1) voice = source[(cursor + size) % (size * 2)]!
        else voice = v.direct.tick(source, cursor, 1 - v.ratio)
        if (!v.due) voice = v.entry.sample(voice)
        v.level += (v.gate - v.level) * fade
        if (v.due) {
          v.pending[frame * 4] = at
          v.pending[frame * 4 + 1] = v.level
          v.pending[frame * 4 + 2] = -1
        } else {
          prepare(v, at)
          wheel[at] = limit(wheel[at]! + voice * v.level)
        }
        if (v.rate !== 1 && feedback) {
          let regenerated = v.repeat.tick(v.feedback, cursor, 1 - v.rate)
          // A quick reversal can restart the moving head mid-fade.
          if (v.blendBack) regenerated += (v.blendFrom - regenerated) * (v.blendBack-- / transition)
          v.lastShifted = regenerated
          let to = head + cycle - size
          if (to >= capacity) to -= capacity
          const add = (regenerated * feedback) / 100
          if (v.due) {
            v.pending[frame * 4 + 2] = to
            v.pending[frame * 4 + 3] = add
          } else {
            prepare(v, to)
            wheel[to] = limit(wheel[to]! + add)
          }
        }
      }
      outL[n] = leftOut.sample(limit(a * gain))
      outR[n] = rightOut.sample(limit(b * gain))
      if (++head === capacity) head = 0
      if (++cursor === size * 2) cursor = 0
      if (p.correct && cursor % size === 0) {
        detected = detect()
        targets(p, false)
      }
      if (++slot >= period) {
        slot = 0
        draws++
        gates(p)
      }
    }
  }
  function pulse(time: number, tick: number, seconds: number, _late = 0, amount?: number) {
    // Apply the clock at its audible edge. Future steps can be withdrawn.
    // Older pulse senders supply the swung span and the configured tempo.
    const displacement = amount ?? (straight && Math.abs(seconds / straight - 1))
    pulses.push({ step: tick, time, swing: Math.max(0, Math.min(0.5, displacement)) })
  }
  return { configure, process, pulse, cancel: pulses.cancel, detect }
}

export function opalSource() {
  return `
    const createKernel = ${opalKernel.toString()}
    const transform = ${fourier.toString()}
    const selectFFT = (${workletFourier.toString()})(transform)
    const controls = (${opalBoard.toString()})()
    registerProcessor('wf-opalfall', class extends AudioWorkletProcessor {
      constructor(options) {
        super()
        const module = options?.processorOptions?.fourierModule
        const plan = selectFFT(module)
        this.engine = createKernel(sampleRate, plan, controls, ${matchedShifter.toString()}, ${pulseQueue.toString()}, module, ${streamOutput.toString()})
        const receive = data => {
          if (!data) this.engine = null
          else if (data.patch) this.engine.configure(data.patch, data.root, data.tempo)
          else if ('cancel' in data) this.engine.cancel(data.cancel)
          else this.engine.pulse(data.time, data.step, data.seconds, data.late, data.swing)
        }
        for (const data of options?.processorOptions?.initial ?? []) receive(data)
        this.port.onmessage = ({ data }) => receive(data)
      }
      process(inputs, outputs) {
        if (!this.engine) return false
        this.engine.process(inputs[0][0], inputs[0][1], outputs[0][0], outputs[0][1], currentTime)
        return true
      }
    })
  `
}
const install = audioModule(opalSource)
function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  type Message =
    | { patch: Patch; root: number; tempo: number }
    | { step: number; time: number; seconds: number; late: number | undefined; swing: number | undefined }
    | { cancel: number }
  const input = ctx.createGain()
  const queue: Message[] = []
  let closed = false,
    last: Patch | undefined,
    bpm = 0,
    tonic = 0
  let node: AudioWorkletNode | undefined
  let write = (m: Message) => {
    queue.push(m)
  }
  function start(unit: AudioWorkletNode, send: (m: Message) => void) {
    input.connect(unit)
    unit.connect(output)
    node = unit
    write = send
    queue.forEach(write)
    queue.length = 0
  }
  const ready = Promise.all([install(ctx), prepareFourier()]).then(() => {
    if (closed) return
    // Apply queued settings and cues in order before the first audio block.
    const live = fourierNode(ctx, 'wf-opalfall', {
      outputChannelCount: [2],
      processorOptions: { initial: queue.splice(0) },
    })
    // A crash leaves only silence. An export without this sound is void. On a live desk
    // fourierNode already shows the cause.
    live.onprocessorerror = () => processorLost(ctx, device.title, output)
    start(live, m => live.port.postMessage(m))
  })
  return {
    input,
    ready,
    update(p, root, tempo) {
      if (
        closed ||
        (bpm === tempo && root === tonic && last && device.dials.every(d => last?.[d.key] === p[d.key]))
      )
        return
      last = { ...p }
      bpm = tempo
      tonic = root
      write({ patch: last, root, tempo })
    },
    pulse(_p, { time, step, seconds, late, swing }) {
      if (!closed) write({ time, step, seconds, late, swing })
    },
    cancelPulses(from) {
      if (!closed) write({ cancel: from })
    },
    close() {
      closed = true
      queue.length = 0
      input.disconnect()
      if (node) {
        node.port.postMessage(null)
        node.port.close()
      }
      node?.disconnect()
      node = undefined
      write = () => {}
    },
  }
}

const dials: Dial[] = []
function knob(
  key: string,
  label: string,
  min: number,
  max: number,
  value: number,
  unit = '',
  hidden = false,
) {
  dials.push({ key, label, value, min, max, step: 1, unit, hidden })
}
function menu(key: string, label: string, value: number, choices: string[]) {
  dials.push({ key, label, value, min: 0, max: choices.length - 1, step: 1, choices })
}
knob('notes', 'Shifted taps', 0, 8, 5)
menu('division', 'Spacing', 2, ['Free ms', '1/32', '1/16', 'Dotted 1/16', '1/8', 'Dotted 1/8', '1/4'])
knob('millis', 'Free time', 40, 1500, 174, ' ms')
knob('feedback', 'Feedback', 0, 92, 45, '%')
menu('algorithm', 'Pitch shifter', 0, ['Doppler', 'Spectral'])
knob('glide', 'Pitch glide', 0, 1200, 36, ' ms')
menu('correct', 'Correct to root', 0, ['Off', 'Chromatic', 'Major', 'Minor', 'Pentatonic'])
menu('shift', 'Shift feedback', 0, ['Off', 'Fixed step', 'Tap interval'])
knob('increment', 'Fixed step', -12, 12, 2, ' st')
menu('pan', 'Pan taps', 0, ['Alternate', 'Spread', 'Scatter'])
knob('width', 'Stereo width', -100, 100, 72, '%')
knob('chords', 'Chords', 1, 16, 4)
knob('bias', 'Home bias', 0, 100, 8, '%')
knob('seed', 'Chance seed', 0, 999, 17)
menu('trigger', 'Auto latch', 0, ['Off', '4 repeats', 'Until quiet'])
knob('threshold', 'Latch threshold', -60, 0, -24, ' dB')

knob('edit', 'Edit chord', 0, 15, 0, '', true)
knob('home', 'First chord', 0, 15, 0, '', true)
knob('walk', 'Change chord', 0, 5, 3, '', true)
knob('tap', 'Edit tap', 0, 7, 1, '', true)
knob('latch', 'Latch one interval', 0, 1, 0, '', true)
knob('panic', 'Clear echoes', 0, 255, 0, '', true)
for (let i = 0; i < 8; i++)
  knob('chance' + i, 'Tap ' + (i + 1) + ' chance', 0, 100, [100, 90, 80, 72, 100, 60, 55, 90][i]!, '%', true)
const shapes = [
  [7, 12, 4, 9, 16, -5, 2, 19],
  [5, 9, 12, 17, 7, 0, -3, 21],
  [4, 7, 11, 14, 2, -8, -5, 12],
  [2, 7, -5, 9, 14, 12, 19, -10],
]
for (let i = 0; i < 16; i++) {
  const chord = String.fromCharCode(65 + i)
  knob('repeat' + i, chord + ' visits', 1, 8, 1, '', true)
  for (let j = 0; j < 8; j++) {
    const pitch = shapes[i % 4]![(j + (i >> 2)) % 8]! - (i >= 8 ? 12 : 0)
    knob('pitch' + i + '_' + j, chord + ' tap ' + (j + 1), -24, 24, pitch, ' st', true)
  }
  for (let j = 0; j < 4; j++) {
    const weight = j === i >> 2 ? [1382, 3712, 5126, 1458][i % 4]! : 1111
    knob('route' + i + '_' + j, chord + ' weights ' + (j + 1), 0, 9999, weight, '', true)
  }
}
const defaults: Patch = Object.fromEntries(dials.map(d => [d.key, d.value]))
export const device: Module = {
  tone: ['feedback', 'glide', 'pan', 'width'],
  id: 'opalfall',
  title: 'Opal Falls Arcade',
  accent: '#87f7da',
  kind: 'effect',
  bufferFrames: 512,
  patterns: true,
  help: 'Pick a bumper to tune a tap. Its ring shows the chance of an echo. Set Shifted taps to zero for plain delay. Alternate taps follow clock swing. Latch records the next interval, then loops it.',
  dials,
  // The last of eight taps. An LFO can move their number and the free time, so these count
  // at their highest.
  longestEcho: (p, tempo) => 8 * opalBoard().interval({ ...p, millis: 1500 }, tempo),
  presets: [
    { name: 'Opal run', patch: defaults },
    {
      name: 'Glass stairs',
      patch: {
        ...defaults,
        algorithm: 1,
        notes: 3,
        division: 4,
        walk: 4,
        home: 2,
        edit: 2,
        increment: 2,
        shift: 1,
        pan: 1,
        glide: 205,
        feedback: 58,
      },
    },
    {
      name: 'Tilt!',
      patch: {
        ...defaults,
        notes: 8,
        division: 0,
        millis: 81,
        walk: 2,
        chords: 12,
        home: 8,
        edit: 8,
        pan: 2,
        shift: 2,
        feedback: 54,
        glide: 8,
        width: -95,
        seed: 103,
      },
    },
    {
      name: 'Coin return',
      patch: { ...defaults, notes: 0, division: 0, millis: 238, walk: 0, feedback: 64, tap: 0, seed: 62 },
    },
  ],
  create,
}
