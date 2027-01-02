import type { Plan, roll } from '@waterfallmusic/sdk/constellation/riffle-map'

type Cue = { at: number; step: number; seconds: number; offset?: number }
/** One recorded pass. The offsets are the frames by which each sixteenth came late. */
export type Page = { parts: readonly Float32Array[]; offsets: Float64Array }
export type Command =
  /** With the page that a Hold brings back. In a message of its own it could come after a
   * block that had already reported the page heard now, and the host would keep that one. */
  | { plan: Plan; tempo: number; held?: Page | undefined }
  | Cue
  | { cancelFrom: number }
  | { foldTail: true }
  | { reset: true; keepHeld?: boolean }
  /** The frame from which the song comes in, or Infinity while none does. */
  | { hear: number }
export type Trace = {
  input: Float32Array
  output: Float32Array
  rows: number[][]
  phase: number
  pattern: number
  count: number
  step: number
  hold: number
  lock: boolean
  size: number
  clipped: boolean
}

// Shared by the inline worklet, fallback and offline mixer. Do not close over
// the page here. One pass is playing, the next one is filling and a third
// preserves the previous pass for stutters. A held page is never overwritten.
export function captureKernel(rate: number, dice: typeof roll, report?: (t: Trace) => void) {
  const capacity = Math.ceil(rate * 30)
  const bank = () => [new Float32Array(capacity), new Float32Array(capacity)] as const
  const pages = [bank(), bank(), bank()]
  // Up to 24 beats per page. Remember the recorded position of each
  // swung sixteenth so moving a slice does not apply swing a second time.
  const offsets = pages.map(() => new Float64Array(24 * 4 + 1))
  let foldTail = false
  const bins = 192
  const traces = pages.map(() => new Float32Array(bins * 2))
  const result = new Float32Array(bins * 2)
  const events: Cue[] = []
  let p: Plan | undefined,
    tempo = 0,
    count = 0,
    writing = 0,
    reading = -1,
    past = -1,
    frames = 0,
    lastFrames = 0,
    size = 0
  // A partial first pass must never become a playback source.
  let headless = false
  // The pinned page that the host has a copy of, or -1.
  let told = -1
  // Whether the page comes from an earlier processor. It can be silent then.
  let handed = false
  // Until this frame silence says nothing about the song.
  let arrival = -Infinity
  // Whether the page that plays is such a silence. A Hold waits for the next page then.
  let blank = false
  const silent = (page: number) => !traces[page]!.some(v => v > 1e-5)
  let at = 0,
    exact = 1,
    carry = 0,
    slot = -1,
    segment = -1,
    active = -1,
    head = 0
  let clock = -Infinity,
    clockSpan = 1,
    clockStep = 0,
    until = 0,
    limit = false
  let rows: number[][] = [],
    prior: number[][] = [],
    played: number[][] = []
  // Invert round(k * size / count) so a frame on a rounded boundary
  // belongs to the next column, including when the grid is uneven.
  const column = (frame: number, size: number, count: number) =>
    Math.floor(((2 * frame + 1) * count - 1) / (2 * size))
  let random = 1
  const draw = () => {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0
    return random / 4294967296
  }
  const side = () => ({
    position: 0,
    detune: 1,
    first: 0,
    length: 1,
    reverse: false,
    direct: false,
    muted: false,
    level: 1,
    previous: 1,
    pan: 1,
    fragment: 0,
    last: 0,
    saved: 0,
    bank: 0,
  })
  const sides = [side(), side()] as const
  let repeats = 1,
    gate = 1,
    pitch = 1,
    shift = 0,
    amplitude = 1,
    angle = 0,
    balance = 0,
    panRate = 1
  let targetPitch = 1,
    targetShift = 0,
    targetAmp = 1,
    fromPitch = 1,
    fromShift = 0,
    fromAmp = 1
  // Smooth is a curve over one step. The shift and amplitude lanes
  // use the reciprocal shape when moving up.
  const glide = (from: number, to: number, t: number, exponent: number, reciprocal = false) =>
    !exponent || from === to
      ? to
      : from + (to - from) * t ** (reciprocal && to > from ? 1 / exponent : exponent)
  let cut = 0,
    open = 1,
    duration = 1,
    smooth = 0,
    edge = 0,
    release = 0
  // Windowed analytic low-pass pairs, computed once outside the render loop.
  // A short real filter is enough for pitch alone. The quadrature filter
  // needs a fixed span in seconds to reject low-frequency mirror images.
  const bands = 64
  const half = Math.max(32, Math.ceil(rate * 0.003))
  const filters = Array.from({ length: bands + 1 }, (_, band) => {
    const real = new Float64Array(half + 1)
    const imag = new Float32Array(half + 1)
    real[0] = band / bands
    let dc = real[0]
    for (let k = 1; k <= half; k++) {
      const w = Math.PI * k
      const theta = (w * band) / bands
      if (k <= 32) real[k] = (Math.sin(theta) * (0.5 + 0.5 * Math.cos(w / 32))) / w
      dc += 2 * real[k]!
      imag[k] = ((1 - Math.cos(theta)) * (0.54 + 0.46 * Math.cos(w / half))) / w
    }
    // Keep the gain of a sustained input constant across pitch changes.
    if (dc > 0) for (let k = 0; k <= 32; k++) real[k] = real[k]! / dc
    return { real, imag }
  })
  function resetHistory() {
    prior = rows.slice(0, 4).map(row => row.slice())
    played = rows.slice(0, 4).map(row => row.slice())
  }
  function restartRows(plan: Plan) {
    rows = plan.lines.map(line => line.row)
    if (plan.link) {
      rows[1] = rows[0]!
      rows[3] = rows[2]!
    }
    resetHistory()
    random = plan.seed + 1
  }
  function reset(clearEvents = true) {
    if (p) restartRows(p)
    count = 0
    writing = 0
    reading = past = -1
    headless = handed = blank = false
    at = frames = lastFrames = 0
    slot = segment = active = -1
    clock = -Infinity
    carry = 0
    angle = 0
    if (clearEvents) events.length = 0
    pitch = amplitude = 1
    shift = 0
    until = 0
    for (const x of traces) x.fill(0)
    for (const row of offsets) row.fill(0)
    result.fill(0)
    for (const ch of sides) {
      ch.last = ch.saved = 0
      ch.pan = 1
      ch.fragment = 0
    }
    if (p) nextLength()
  }
  function nextLength() {
    size = Math.max(32, Math.min(capacity, Math.round(exact + carry)))
    carry += exact - size
  }
  // A page that comes back while another one plays starts at the level of the last
  // sample. The difference then fades with a time constant of 4 ms.
  const seam = new Float64Array(2),
    heard = new Float64Array(2)
  const closing = Math.exp(-1 / (0.004 * rate))
  let running = false,
    joining = false
  /** Go on with a page that an earlier processor held, or that Undo brings back. Another
   * tempo asks for another length. Then a new pass is recorded, as after a change of tempo
   * while it plays. */
  function load({ parts, offsets: marks }: Page) {
    const length = parts[0]!.length
    if (!p || length > capacity || Math.abs(length - exact) > 2) return
    // Stay at this place in the bar. The pass that is being recorded has a gap, so skip it.
    const place = { clock, clockSpan, clockStep, at }
    reset(false)
    if (place.clock !== -Infinity) {
      clock = place.clock
      clockSpan = place.clockSpan
      clockStep = place.clockStep
      at = Math.min(place.at, size - 1)
      headless = at !== 0
    }
    joining = running
    for (let c = 0; c < 2; c++) pages[0]![c]!.set(parts[c]!)
    offsets[0]!.set(marks)
    const peaks = traces[0]!
    for (let i = 0; i < length; i++) {
      const bin = Math.floor((i * bins) / length)
      for (let c = 0; c < 2; c++)
        peaks[bin + c * bins] = Math.max(peaks[bin + c * bins]!, Math.abs(parts[c]![i]!))
    }
    reading = told = 0
    writing = 1
    frames = length
    handed = true
  }
  /** The page that Hold or Freeze pins, once each time. */
  function held(): Page | undefined {
    const pinned = p && !blank && (p.lock || p.hold >= 0) ? reading : -1
    if (pinned === told) return
    told = pinned
    if (pinned < 0) return
    return { parts: pages[pinned]!.map(data => data.slice(0, frames)), offsets: offsets[pinned]!.slice() }
  }
  function command(m: Command) {
    if ('foldTail' in m) {
      foldTail = true
      return
    }
    if ('hear' in m) {
      arrival = m.hear
      return
    }
    if ('reset' in m) {
      if (m.keepHeld && reading >= 0 && !blank && p && (p.lock || p.hold >= 0)) return
      reset()
      return
    }
    if ('at' in m || 'cancelFrom' in m) {
      // Both commands use absolute sample frames. Keep earlier cues and the take in progress.
      const from = 'at' in m ? m.at : m.cancelFrom
      while (events.length && events[events.length - 1]!.at >= from) events.pop()
      if ('at' in m) events.push(m)
      return
    }
    const after = m.plan
    // The host forgets its copy here, even if the same page is pinned again at once.
    if (!after.lock && after.hold < 0) told = -1
    const period = (rate * 60 * after.beats) / m.tempo
    limit = period > capacity
    const span = Math.min(capacity, Math.max(32, period))
    const timing = !p || after.beats !== p.beats || tempo !== m.tempo
    const changed = !p || p.steps !== after.steps || p.pattern !== after.pattern
    const newRows = after.lines.map((line, i) => {
      const old = p?.lines[i]
      return !changed &&
        old?.auto &&
        line.auto &&
        !(p?.seed !== after.seed && after.editedLane === i) &&
        (!(i === 1 || i === 3) || p?.link === after.link) &&
        old.limit === line.limit &&
        line.row.every((v, j) => v === old.row[j])
        ? rows[i]!
        : line.row
    })
    if (changed || p?.seed !== after.seed) random = after.seed + 1
    if (after.link) {
      newRows[1] = newRows[0]!
      newRows[3] = newRows[2]!
    }
    rows = newRows
    p = after
    tempo = m.tempo
    exact = span
    if (timing) reset()
    else if (changed) resetHistory()
    slot = -1
    if (m.held) load(m.held)
  }
  function complete(plan: Plan, frame: number) {
    const pinning = plan.lock || plan.hold >= 0
    const empty = frame <= arrival && silent(writing)
    if (headless) {
      // Playing it would leave a gap, and Hold or Freeze would keep that gap for
      // good. Until the next pass is there in full the input goes on sounding, or
      // the page that was held before.
      past = -1
    } else if (pinning && empty && (reading < 0 || blank)) {
      // Nothing has come in yet. Go on without a page, so that the input sounds.
      reading = past = -1
      blank = false
    } else if (reading < 0 || !pinning || blank) {
      past = reading
      lastFrames = frames
      reading = writing
      frames = size
      writing = (writing + 1) % 3
      blank = empty
      handed = false
    } else {
      // Discard only the completed write. Do not replace the pinned read page.
      past = -1
    }
    headless = false
    traces[writing]!.fill(0)
    offsets[writing]!.fill(0)
    at = 0
    slot = -1
    segment = -1
    nextLength()
    // The display and Auto both advance only after a complete pass.
    if (reading < 0) return
    count++
    // Keep the order and direction that actually ran in each column.
    // Editing a finished column must not retroactively change its tail.
    const spare = prior
    prior = played
    played = spare
    if (plan.lines.some(l => l.auto)) {
      rows = plan.lines.map((line, i) =>
        line.auto && !(plan.hold >= 0 && (i < 4 || plan.holdFX))
          ? dice(rows[i]!, line.limit, line.mode, line.mask, plan.seed + count * 17 + i)
          : rows[i]!,
      )
      if (plan.link) {
        rows[1] = rows[0]!
        rows[3] = rows[2]!
      }
    }
  }
  function value(plan: Plan, lane: number, index: number, neutral: number) {
    const l = plan.lines[lane]!
    if (!l.on) return neutral
    return l.scale[rows[lane]![index]!]!
  }
  function boundary(page: number, n: number, index: number, plan: Plan) {
    const pulse = (index * plan.beats * 4) / plan.steps
    const k = Math.floor(pulse)
    const marks = offsets[page]!
    const delta = marks[k]! + (pulse - k) * ((marks[k + 1] ?? 0) - marks[k]!)
    return Math.max(0, Math.min(n, Math.round((n * index) / plan.steps + delta)))
  }
  function begin(plan: Plan, i: number, span: number) {
    slot = i
    segment = -1
    active = plan.hold >= 0 ? plan.hold : i
    const fx = plan.holdFX ? active : i
    duration = span
    gate = Math.min(1, Math.max(0, value(plan, 5, fx, 100) * 0.01))
    open = gate * duration
    repeats = Math.max(1, Math.round(value(plan, 4, fx, 1)))
    fromPitch = pitch
    fromShift = shift
    fromAmp = amplitude
    targetPitch = 2 ** (value(plan, 6, fx, 0) / 12)
    targetShift = (value(plan, 7, fx, 0) * Math.PI * 2) / rate
    // The pan phase runs from the upper endpoint down to the lower.
    const pan = plan.lines[8]!
    const point = pan.on ? pan.bounds[0] + pan.bounds[1] - value(plan, 8, fx, 0) : 0
    balance = ((50 + point) * Math.PI) / 200
    targetAmp = (value(plan, 9, fx, 100) / 100) ** plan.curve
    const reuse =
      repeats > 1 &&
      plan.reuse > 0 &&
      sides[0].fragment > 0 &&
      sides[0].bank !== writing &&
      draw() < plan.reuse
    smooth = Math.min(Math.round(rate * plan.smooth * 0.00025), (duration / repeats) * 0.45)
    release = Math.min(open * 0.5, plan.gateFade * rate * 0.001)
    for (let c = 0; c < 2; c++) {
      const ch = sides[c]!
      played[c]![i] = rows[c]![active]!
      played[2 + c]![i] = rows[2 + c]![active]!
      const tail = plan.tail && repeats > 1
      const usePrior = tail && plan.hold < 0 && past >= 0 && prior[c]!.length === plan.steps
      const line = usePrior ? prior : rows
      const source = line[c]![active]!
      const direction = line[2 + c]![active]!
      const n = usePrior ? lastFrames : frames
      const page = usePrior ? past : reading
      const start = Math.min(n - 1, boundary(page, n, source, plan))
      const len = Math.max(1, boundary(page, n, source + 1, plan) - start)
      // Pitch variation reuses an earlier capture at the new repeat
      // rate. Never read back a page being filled on this pass.
      const length = Math.max(1, Math.round(len / repeats))
      ch.detune = reuse ? ch.fragment / length : 1
      if (!reuse) {
        ch.bank = page
        ch.length = length
        ch.fragment = repeats > 1 ? length : 0
        ch.first = start + (tail !== (direction === 1) ? len - ch.length : 0)
        ch.reverse = direction === 1
      }
      ch.previous = ch.pan
      const gain = c === 0 ? Math.cos(balance) : Math.sin(balance)
      ch.muted = direction === 2
      ch.level = gain < 1e-10 ? 0 : Math.SQRT2 * gain
      // The recording already contains the host's swing. Gate and automation
      // follow swung pulses, but a straight slice must not replay an attack.
      ch.direct = source === i && direction === 0 && repeats === 1 && plan.hold < 0
    }
  }
  function sample(data: Float32Array, ch: ReturnType<typeof side>, pos: number) {
    const length = ch.length
    let x = pos % length
    if (ch.reverse) x = length - 1 - x
    if (x < 0) x += length
    const i = Math.floor(x)
    const frac = x - i
    const a = data[ch.first + i]!
    const b = data[ch.first + (i + 1 === length ? 0 : i + 1)]!
    const input = a + (b - a) * frac
    const shifting = Math.abs(shift) > 1e-9
    const speed = pitch * ch.detune
    if (!shifting && speed <= 1) return input
    const cutoff = (1 - Math.max(0, shift) / Math.PI) / speed
    if (cutoff <= 0) return 0
    const { real, imag } = filters[Math.min(bands, Math.floor(cutoff * bands))]!
    let y = input * real[0]!,
      q = 0,
      lower = i,
      upper = i,
      prev = a,
      next = b
    // Walk around this slice only, even for fragments shorter than the
    // filter. Interpolate both components at the same fractional position.
    const taps = shifting ? half : 32
    for (let k = 1; k <= taps; k++) {
      if (--lower < 0) lower = length - 1
      if (++upper === length) upper = 0
      const left = data[ch.first + lower]!
      const right = data[ch.first + (upper + 1 === length ? 0 : upper + 1)]!
      const before = left + (prev - left) * frac
      const after = next + (right - next) * frac
      y += real[k]! * (before + after)
      q += imag[k]! * (before - after)
      prev = left
      next = right
    }
    return shifting ? y * Math.cos(angle) - (ch.reverse ? -q : q) * Math.sin(angle) : y
  }
  function voice(c: number, t: number, fade: number, volume: number) {
    const ch = sides[c]!,
      data = pages[ch.bank]![c]!
    let x: number
    if (ch.direct && pitch === 1 && fromPitch === 1 && !shift) x = data[Math.min(at, frames - 1)]!
    else if (repeats === 1 && targetPitch === 1 && fromPitch === 1 && ch.length < duration) {
      // A moved offbeat can be shorter than its destination. End that
      // copy at its own edge, without wrapping into a second attack.
      const remaining = ch.length - t
      x = remaining <= 0 ? 0 : sample(data, ch, t)
      if (smooth && remaining < smooth) x *= Math.max(0, remaining / smooth)
    } else x = sample(data, ch, t)
    // A pitched-up voice may wrap inside a column. Ease into the first
    // sample inside the same fragment, leaving unpitched copies untouched.
    if (smooth && pitch * ch.detune > 1) {
      const width = Math.min(ch.length * 0.25, smooth * pitch * ch.detune)
      const pos = t % ch.length
      // Fade on both sides of the join. Fractional playback may land past
      // sample zero, where the pitch filter still sees part of the old tail.
      const nearEnd = (ch.length - pos) / width
      const distance = t < ch.length ? nearEnd : Math.min(nearEnd, pos / Math.min(32, width))
      if (distance < 1) {
        const u = 1 - distance
        x += (sample(data, ch, 0) - x) * u * u * (3 - 2 * u)
      }
    }
    ch.pan = ch.previous + (ch.level - ch.previous) * panRate
    const y = ch.muted ? 0 : x * ch.pan * volume
    ch.last = ch.saved * (1 - fade) + y * fade
    return ch.last
  }
  function process(
    l: Float32Array | undefined,
    r: Float32Array | undefined,
    left: Float32Array,
    right: Float32Array,
    time: number,
  ) {
    const plan = p
    if (!plan) {
      left.set(l ?? left.fill(0))
      right.set(r ?? left)
      return
    }
    const start = Math.round(time * rate)
    const pulses = plan.beats * 4
    for (let i = 0; i < left.length; i++) {
      const frame = start + i
      // Do not let one invalid upstream sample poison the held page and fades.
      const a = l && Number.isFinite(l[i]) ? l[i]! : 0
      const b = r ? (Number.isFinite(r[i]) ? r[i]! : 0) : a
      while (events.length && events[0]!.at <= frame) {
        const cue = events.shift()!
        // An initial scheduled pulse follows any preroll silence. Start a full
        // capture on that sample. Later pulses interpolate the host's swing.
        const newRun = clock === -Infinity
        // An insert can be connected after several cues were scheduled.
        // Anchor its first sample to the most recent cue already due.
        if (newRun && events.length && events[0]!.at <= frame) continue
        // A delayed host callback is not a transport restart. Keep writing
        // and reading the existing pages. The sample clock can run on its
        // own until another pulse arrives on the grid.
        const late = Math.abs(cue.at - clock - clockSpan) > rate * 0.01
        // Monitoring can run for minutes before Play. An armed Hold or
        // Freeze may keep a real take, but never pin silent preroll.
        if (newRun) {
          const pinned = reading >= 0 && (plan.lock || plan.hold >= 0)
          // Discard monitored stutter fragments as well as the recording,
          // preserving the future pulses already scheduled by the host.
          if (!pinned || (!handed && silent(reading))) reset(false)
          else slot = segment = -1
          // A seek, a mid-step insert or a late worklet can start us inside a
          // take. Keep the page on the host grid, even when monitoring dry. A held
          // page plays on from the same place in the bar.
          clockStep = ((cue.step % pulses) + pulses) % pulses
          const boundary = Math.round(((clockStep + (cue.offset ?? 0)) * size) / pulses)
          at = (boundary + frame - cue.at) % size
          // Even half a pulse can contain several slices. Discard this partial
          // page at the boundary instead of clearing or replaying the missing audio.
          headless = at !== 0
        }
        // The song can wrap a short loop inside a longer capture. Follow
        // consecutive pulses, keeping the recording and playback in phase.
        if (!newRun && late) clockStep = Math.round((at * pulses) / size) % pulses
        else if (!newRun && cue.at > clock) clockStep = (clockStep + 1) % pulses
        clock = cue.at
        clockSpan = cue.seconds * rate
        if (late && !newRun && Math.abs(clockStep / pulses - at / size) * size > rate * 0.01) clockSpan = 0
      }
      if (at >= size) complete(plan, frame)
      if (frame === clock && !limit && clockStep && Math.abs(clockSpan - size / pulses) > 1) {
        const delta = at - (clockStep * size) / pulses
        if (Math.abs(delta) <= (size / pulses) * 0.5 + 1) offsets[writing]![clockStep] = delta
      }
      pages[writing]![0][at] = a
      pages[writing]![1][at] = b
      const bin = Math.min(bins - 1, Math.floor((at * bins) / size))
      const input = traces[writing]!
      input[bin] = Math.max(input[bin]!, Math.abs(a))
      input[bin + bins] = Math.max(input[bin + bins]!, Math.abs(b))
      // Only the wet route is muted while a loop fills. The final page
      // arrives here through the exporter's normal tail fold.
      let x = foldTail ? 0 : a,
        y = foldTail ? 0 : b
      const elapsed = frame - clock
      const synced = clock !== -Infinity && elapsed >= 0 && elapsed < clockSpan && !limit
      head = synced ? (clockStep + elapsed / clockSpan) / pulses : at / size
      if (reading >= 0) {
        // Invert the same rounded boundaries used to cut the source. Choosing
        // columns by floor(phase * steps) loses a sample at uneven joins.
        const endOfPulse = synced ? Math.round(((clockStep + 1) * size) / pulses) : size
        // A slightly low half-frame can otherwise wrap to the preceding column.
        const grid = Math.min(endOfPulse - 1, Math.round(head * size + 2 * Number.EPSILON * size))
        const col = column(grid, size, plan.steps)
        const first = Math.round((col * size) / plan.steps)
        const width = Math.max(1, Math.round(((col + 1) * size) / plan.steps) - first)
        if (col !== slot) begin(plan, col, width)
        const local = grid - first
        const part = column(local, duration, repeats)
        const pulse = duration / repeats
        const t = Math.max(0, local - Math.round((part * duration) / repeats))
        if (part !== segment) {
          segment = part
          cut = repeats > 1 ? Math.max(smooth, pulse * Math.max(0.01, plan.rollFade)) : smooth
          edge = repeats > 1 ? 1 - plan.variation * draw() : 1
          for (const ch of sides) {
            ch.position = t * targetPitch * ch.detune
            ch.saved = ch.last
          }
        }
        const phase = Math.min(1, (local + 1) / duration)
        pitch = glide(fromPitch, targetPitch, phase, plan.pitchFade)
        shift = glide(fromShift, targetShift, phase, plan.shiftFade, true)
        amplitude = glide(fromAmp, targetAmp, phase, plan.ampFade, true)
        panRate = plan.panFade ? phase ** plan.panFade : 1
        const fade = cut ? Math.min(1, t / cut) : 1
        const end = repeats > 1 ? Math.min(1, (pulse - t) / Math.max(1, cut)) : 1
        const env =
          (local >= open ? 0 : gate < 1 && release ? Math.min(1, (open - local) / release) : 1) *
          Math.max(0, end) *
          edge *
          plan.gain *
          amplitude
        x = voice(0, sides[0].position, fade, env)
        y = voice(1, sides[1].position, fade, env)
        sides[0].position += pitch * sides[0].detune
        sides[1].position += pitch * sides[1].detune
        angle = (angle + shift) % (2 * Math.PI)
      } else {
        sides[0].last = foldTail ? a : x
        sides[1].last = foldTail ? b : y
      }
      if (joining) {
        joining = false
        seam[0] = heard[0]! - x
        seam[1] = heard[1]! - y
      }
      if (seam[0] || seam[1]) {
        x += seam[0]!
        y += seam[1]!
        for (let c = 0; c < 2; c++) seam[c] = Math.abs(seam[c]!) < 1e-6 ? 0 : seam[c]! * closing
      }
      left[i] = x
      right[i] = y
      if (!at || Math.floor(((at - 1) * bins) / size) !== bin) {
        result[bin] = 0
        result[bin + bins] = 0
      }
      result[bin] = Math.max(result[bin]!, Math.abs(x))
      result[bins + bin] = Math.max(result[bins + bin]!, Math.abs(y))
      at++
    }
    if (left.length) {
      running = true
      heard[0] = left[left.length - 1]!
      heard[1] = right[right.length - 1]!
    }
    if (report && start >= until) {
      until = start + Math.round(rate / 25)
      report({
        input: traces[reading >= 0 ? reading : writing]!,
        output: result,
        rows,
        phase: head,
        pattern: plan.pattern,
        count,
        step: slot,
        hold: plan.hold,
        lock: plan.lock,
        size,
        clipped: limit,
      })
    }
  }
  return { command, process, held }
}
