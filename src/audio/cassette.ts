import type { Alignment, CassetteModel } from '@waterfallsim/studio/audio/cassette-model'
import type { TapeFrame } from '@waterfallsim/studio/audio/tape-frame'

// The whole factory is serialized into the AudioWorklet. Its inputs are immutable
// design tables. Each channel owns its own filters, magnetic history and noise.
export function cassetteKernel(
  rate: number,
  model: CassetteModel,
  insert: boolean,
  stripSeed: number,
  mastering: boolean,
  trace?: Float32Array,
  modules?: { packet4: WebAssembly.Module; packet8: WebAssembly.Module },
  wraps?: readonly [Float32Array, Float32Array],
) {
  const { latency } = model
  const curves = model.curves()
  const frame = {} as TapeFrame
  const dryL = new Float32Array(latency),
    dryR = new Float32Array(latency)
  const smooth = -Math.expm1(-1 / (0.012 * rate))
  // Host frame delay is the sum of the halfband lengths at their own rates.
  const magneticDelay = mastering ? 36 : 20
  // The linked replay gain travels with the tape. Changed at once, it would meet
  // 512 frames that still have the old record gain, and play them too loud or too soft.
  const links = new Float64Array(latency)
  let linked = 1
  let blend = 0,
    fade = 0,
    filling = 0 // Frames before the fade may begin, see enter().
  const pi = Math.PI,
    tau = 2 * pi
  const pole = (hz: number) => 1 - Math.exp((-tau * hz) / rate)
  const clamp = (x: number, low: number, high: number) => Math.max(low, Math.min(high, x))
  const sanitize = (x: number) => (Number.isFinite(x) ? clamp(x, -32, 32) : 0)
  const sizes = mastering ? [28, 12, 8] : [16, 8]

  // One fixed page per deck. All offsets in this ABI are bytes, and the
  // three stereo planes are interleaved. Only the compiled code is shared.
  function createPacket() {
    if (!modules) return
    try {
      const { memory, run } = new WebAssembly.Instance(mastering ? modules.packet8 : modules.packet4).exports
      if (!(memory instanceof WebAssembly.Memory) || memory.buffer.byteLength !== 65536) return
      if (typeof run !== 'function' || run.length !== 5) return
      const buffer = memory.buffer
      for (let stage = 0; stage < sizes.length; stage++) {
        const n = sizes[stage]!
        new Float64Array(buffer, 33280 + stage * 128, n / 2).set(model.taps[n]!.subarray(0, n / 2))
      }
      return {
        buffer,
        run: run as (frames: number, memory: number, under: number, blend: number, trap: number) => void,
        curve: new Float32Array(buffer, 0, 4097),
        destination: new Float32Array(buffer, 16400, 4097),
        memories: new Float64Array(buffer, 44032, 128),
        floors: new Float64Array(buffer, 45056, 128),
        fields: new Float64Array(buffer, 46080, 256),
        knees: new Float64Array(buffer, 48128, 256),
        residual: new Float64Array(buffer, 50176, 256),
        transitions: new Float64Array(buffer, 52224, 128),
      }
    } catch {
      // The host may have prepared a module a worklet cannot instantiate.
      return
    }
  }
  type Packet = NonNullable<ReturnType<typeof createPacket>>
  const packet = createPacket()
  let accelerated = !!packet
  type Values = Alignment['values']
  let p: Values, target: Alignment
  let ramp = 0,
    write = 0,
    stock = 0,
    seed = 0
  let fields: (keyof Values)[] = []
  const keys: (keyof Values)[] = []
  const choices = new Set<string>(model.choices)
  let adjustingHead = false
  const contact = new Float64Array(17)
  const changeTime = Math.ceil(rate * 0.025)
  const curve = packet?.curve ?? new Float32Array(4097)
  function set(next: Alignment) {
    if (!target) {
      p = { ...next.values }
      linked = p.drive ** -p.link
      links.fill(linked)
      fields = Object.keys(p) as (keyof Values)[]
      contact.set(next.contact)
      curve.set(curves[next.stock]!)
      stock = next.stock
    } else {
      if (ramp && stock !== target.stock) {
        const u = 1 - ramp / changeTime,
          to = curves[target.stock]!
        for (let i = 0; i < curve.length; i++) curve[i]! += (to[i]! - curve[i]!) * u
        stock = -1
      }
      // An automated trim should not interpolate sixty unrelated controls.
      keys.length = 0
      for (const field of fields) if (p[field] !== next.values[field]) keys.push(field)
      adjustingHead = contact.some((v, i) => v !== next.contact[i])
      ramp = changeTime
    }
    if (next.seed !== target?.seed) seed = Math.imul(next.seed, 48271) ^ stripSeed || 1
    if (packet && stock !== next.stock && next.stock !== target?.stock) packet.destination.set(curves[next.stock]!)
    target = next
  }
  // The record gain moves by the same number of dB in every frame. In even steps of the gain
  // itself, a fall from +24 to −24 dB would go its last 21 dB within one millisecond. Wow and
  // the low cut at replay keep the tape slightly apart from the linked gain that undoes this,
  // and at such a pace that is enough for a click. The packets need the very same numbers.
  const toward = (now: number, drive: number, share: number) => now * (drive / now) ** share
  function glide() {
    if (!ramp) return
    const u = 1 / ramp--
    for (let i = 0; i < keys.length; i++) {
      const key = keys[i]!
      const to = target.values[key]
      p[key] = key === 'drive' ? toward(p.drive, to, u) : p[key] + (to - p[key]) * u
    }
    if (adjustingHead) for (let i = 0; i < 17; i++) contact[i] = contact[i]! + (target.contact[i]! - contact[i]!) * u
    // Change the transfer by crossfading its two evaluations. Copy the full
    // table only for an interrupted transition or at the end of the glide.
    if (!ramp && stock !== target.stock) {
      stock = target.stock
      curve.set(curves[stock]!)
    }
  }
  function random() {
    seed ^= seed << 13
    seed ^= seed >>> 17
    seed ^= seed << 5
    return (seed >>> 0) / 4294967296
  }

  // Normalized 16-tap Blackman-windowed sinc. Interpolate neighboring
  // phases so sub-sample flutter never degenerates into a stepped delay.
  const phases = 256
  const sinc = model.sinc
  function read(ring: Float32Array, offset: number) {
    const position = write - offset,
      index = Math.floor(position)
    const frac = (position - index) * phases
    const row = Math.floor(frac),
      u = frac - row
    let a = 0,
      b = 0
    for (let i = 0; i < 16; i++) {
      const v = ring[(index + i - 7) & 2047]!,
        j = row * 16 + i
      a += v * sinc[j]!
      b += v * sinc[j + 16]!
    }
    return a + (b - a) * u
  }

  const preview = {
    mono: 0,
    drive: 0,
    reference: 0,
    rec1: 0,
    rec2: 0,
    rec3: 0,
    colour: 0,
    boost: 0,
    knee: 0,
    hx: 0,
    memory: 0,
    under: 0,
  }
  const previewKeys = Object.keys(preview) as (keyof typeof preview)[]
  const turnSize = Math.ceil(rate * 6.61) + 2
  const tone = pole(2400),
    hs = pole(400)
  const biasAttack = pole(65),
    biasDecay = pole(5),
    gateUp = pole(100)
  function channel(side: number) {
    const lane = side < 0 ? 0 : 1
    const encode = model.compander(rate, false),
      decode = model.compander(rate, true)
    const borrowed = wraps?.[lane]
    const tape = new Float32Array(2048),
      wrap = borrowed && borrowed.length >= turnSize ? borrowed : new Float32Array(turnSize)
    const head = new Float32Array(64),
      plain = new Float64Array(64)
    let knee = 0,
      flux = 0,
      prev = 0,
      eq = 0,
      tilt = 0,
      bias = 0
    let hissLow = 0,
      hissHigh = 0,
      grit = 0,
      foot = 0,
      gate = 0
    let dc = 0,
      z1 = 0,
      z2 = 0,
      t1 = 0,
      t2 = 0,
      replay = 0,
      muffle = 0
    // Wasm snapshots its state here before every run. On a trap the JS
    // filters take over these exact rings, byte cursors and magnetic pin.
    const history = (offset: number, n: number) =>
      packet ? new Float64Array(packet.buffer, offset, n) : new Float64Array(n)
    const pin = history(62800 + lane * 32, 1)
    const positions = packet
      ? new Int32Array(packet.buffer, 62808 + lane * 32, sizes.length)
      : new Int32Array(sizes.length)
    const magnetic = (x: number) => {
      // A bounded play operator retains the last reversal. Underbias widens
      // its dead band. These are behavioural minor loops, not a bias oscillator.
      pin[0] = clamp(pin[0]!, x - 0.11 * knee, x + 0.11 * knee)
      const driven = x + p.memory * (pin[0]! - x)
      const mag = Math.max(0, Math.abs(driven) - p.under)
      const f = Math.min(4095.999, (256 * mag) / knee),
        i = Math.floor(f)
      let mapped = curve[i]! + (curve[i + 1]! - curve[i]!) * (f - i)
      if (stock !== target.stock) {
        const to = curves[target.stock]!
        mapped += (1 - ramp / changeTime) * (to[i]! + (to[i + 1]! - to[i]!) * (f - i) - mapped)
      }
      return Math.sign(driven) * knee * mapped - x
    }
    // Nested 4x/8x halfbands filter the nonlinear residual only. A mirrored
    // ring stepping backwards keeps all previous samples at positive offsets.
    function twice(stage: number): (x: number) => number {
      if (stage === sizes.length) return magnetic
      const n = sizes[stage]!,
        taps = model.taps[n]!,
        inner = twice(stage + 1)
      const base = 53248 + stage * 3072 + lane * 1536
      const data = history(base, 64),
        even = history(base + 512, 64),
        odd = history(base + 1024, 64)
      return (v: number) => {
        const at = positions[stage]! >> 3
        data[at] = data[at + 32] = v
        let half = 0
        for (let i = 0; i < n / 2; i++) half += taps[i]! * (data[at + i]! + data[at + n - 1 - i]!)
        even[at] = even[at + 32] = inner(data[at + n / 2]!)
        odd[at] = odd[at + 32] = inner(half)
        let total = even[at + n / 2]!
        for (let i = 0; i < n / 2; i++) total += taps[i]! * (odd[at + i + 1]! + odd[at + n - i]!)
        positions[stage] = ((at - 1) & 31) << 3
        return total * 0.5
      }
    }
    const nonlinear = twice(0)
    function preEmphasis(source: number, v: typeof preview) {
      const x = encode(source, v.rec1, v.rec2, v.rec3)
      tilt += tone * (x - tilt)
      const colored = x + (v.colour - 1) * (x - tilt)
      const edge = colored - prev
      prev = colored
      const signal = (Math.abs(edge) * rate) / 48000
      bias += (signal - bias) * (signal > bias ? biasAttack : biasDecay)
      knee = v.knee * (1 + v.hx * Math.min(0.78, bias * 0.65))
      return colored + v.boost * edge
    }
    function prepare(input: number, index: number, v: typeof preview, block: Packet) {
      const slot = 2 * index + lane
      block.fields[slot] = preEmphasis((input * v.drive) / v.reference, v)
      block.knees[slot] = knee
      // A short write must fail the packet check even on a silent channel.
      block.residual[slot] = NaN
    }
    function record(input: number, delay: number, indexInBlock: number, turn: number, block?: Packet) {
      const source = (input * p.drive) / p.reference
      const slot = 2 * (indexInBlock & 127) + lane
      const field = block ? block.fields[slot]! : preEmphasis(source, p)
      plain[write & 63] = field
      const aligned = plain[(write - magneticDelay) & 63]!
      if (block && accelerated) flux = aligned + block.residual[slot]!
      else {
        if (block) knee = block.knees[slot]!
        flux = aligned + nonlinear(field)
      }
      if (trace && side < 0) {
        trace[2 * indexInBlock] = aligned
        trace[2 * indexInBlock + 1] = flux
      }
      eq = (flux + p.boost * eq) / (1 + p.boost)

      // Store a single, band-limited layer before adding any leakage. The
      // ghost cannot feed back into the next turn.
      foot += p.printPole * (eq - foot)
      const index = write % turnSize
      wrap[index] = foot
      const pos = index + turnSize - turn,
        floor = Math.floor(pos)
      // A borrowed ring can contain the last deck's audio. Check both
      // taps separately, including the first interpolation across zero.
      const lo = floor % turnSize,
        hi = (floor + 1) % turnSize
      const echo = (lo <= write ? wrap[lo]! : 0) * (1 - (pos - floor)) + (hi <= write ? wrap[hi]! : 0) * (pos - floor)
      grit = (1 - p.grainPole) * grit + p.grainGain * (2 * random() - 1)
      const white = 2 * random() - 1
      hissLow += hs * (white - hissLow)
      hissHigh += p.ht * (white - hissLow - hissHigh)
      const active = Math.min(1, Math.abs(source) * 5000)
      gate += (active - gate) * (active > gate ? gateUp : p.gateDown)
      const bed = gate + (1 - gate) * p.continuous
      head[write & 63] = eq * (1 + p.grain * grit) + p.print * echo + p.hiss * hissHigh * p.rmsGain * bed
      const center = write - 16
      let value = contact[0]! * head[center & 63]!
      if (contact[0] !== 1)
        for (let i = 1; i <= 16; i++) value += contact[i]! * (head[(center + i) & 63]! + head[(center - i) & 63]!)
      tape[write & 2047] = value
      return read(tape, latency - magneticDelay - 16 + delay + side * p.skew)
    }

    function play(sample: number, lift: number, loss: number, hum: number, link: number) {
      muffle += tone * (sample - muffle)
      const damped = (sample + lift * (muffle - sample)) * loss
      dc += p.cut * (damped - dc)
      const dry = damped - dc
      const bump = p.bump0 * dry + z1
      z1 = p.bump1 * (dry - bump) + z2
      z2 = p.bump2 * dry - p.bump3 * bump
      const y = p.top0 * bump + t1
      t1 = 2 * p.top0 * bump - p.top1 * y + t2
      t2 = p.top0 * bump - p.top2 * y
      const filtered = y * p.eq0 + replay
      replay = y * p.eq1 + filtered * p.eq2
      const volts = filtered + hum * (gate + (1 - gate) * p.continuous)
      const out = (decode(volts * p.tracking, p.play1, p.play2, p.play3) * p.reference * p.trim * link) / p.tracking
      return Math.abs(out) <= 1.5 ? out : Math.sign(out) * (1.5 + 0.5 * Math.tanh(2 * (Math.abs(out) - 1.5)))
    }
    return { prepare, record, play }
  }

  const left = channel(-1),
    right = channel(1)

  // Preview only controls needed before the magnet. The transport, random
  // draws, curve changes and main glide still advance once per output frame.
  function renderPacket(block: Packet, l: Float32Array, r: Float32Array, start: number, count: number) {
    let steps = ramp
    const v = steps ? preview : p
    const to = target.values
    if (steps) for (const key of previewKeys) preview[key] = p[key]
    for (let i = 0; i < count; i++) {
      if (ramp) {
        if (steps) {
          const u = 1 / steps--
          v.mono += (to.mono - v.mono) * u
          v.drive = toward(v.drive, to.drive, u)
          v.reference += (to.reference - v.reference) * u
          v.rec1 += (to.rec1 - v.rec1) * u
          v.rec2 += (to.rec2 - v.rec2) * u
          v.rec3 += (to.rec3 - v.rec3) * u
          v.colour += (to.colour - v.colour) * u
          v.boost += (to.boost - v.boost) * u
          v.knee += (to.knee - v.knee) * u
          v.hx += (to.hx - v.hx) * u
          v.memory += (to.memory - v.memory) * u
          v.under += (to.under - v.under) * u
        }
        block.memories[i] = v.memory
        block.floors[i] = v.under
        // Use the exact destination lookup at completion to avoid rounding
        // differences from evaluating the crossfade with a weight of one.
        block.transitions[i] = stock === target.stock ? -1 : steps === 0 ? 2 : 1 - steps / changeTime
      }
      const L = sanitize(l[start + i]!),
        R = sanitize(r[start + i]!)
      left.prepare(L + (R - L) * v.mono * 0.5, i, v, block)
      right.prepare(R + (L - R) * v.mono * 0.5, i, v, block)
    }
    // -1 selects the current curve throughout, -2 reads the control planes.
    // The entire packet must be good before either channel consumes a sample.
    try {
      block.run(count, p.memory, p.under, ramp ? -2 : -1, 0)
      for (let i = 0; i < 2 * count; i++) {
        if (!Number.isFinite(block.residual[i])) {
          accelerated = false
          break
        }
      }
    } catch {
      // Replay the already encoded fields in record(), then stay on JS.
      accelerated = false
    }
  }

  let takeup = 0,
    supply = 1.7,
    capstan = 0,
    flutter = 0,
    hum = 0,
    slow = 0,
    fast = 0
  let drift = 0,
    rough = 0,
    remaining = 0,
    span = 0,
    side = 0,
    last = 0,
    lag = 0,
    elapsed = 0
  const factor = tau / rate,
    driftPole = pole(0.37)

  function process(s: TapeFrame, l: Float32Array, r: Float32Array, x: Float32Array, y: Float32Array) {
    const mix = s.Mix / 100
    if (!target) blend = mix
    let changed = false
    for (const key of model.keys) {
      const value = choices.has(key) ? Math.round(s[key]) : s[key]
      if (frame[key] !== value) {
        frame[key] = value
        changed = true
      }
    }
    if (changed) set(model.alignment(frame, rate))
    let block: Packet | undefined
    for (let i = 0; i < x.length; i++) {
      if ((i & 127) === 0) {
        block = accelerated ? packet : undefined
        if (block) renderPacket(block, l, r, i, Math.min(128, x.length - i))
      }
      if (ramp) {
        glide()
        linked = p.drive ** -p.link
      }
      const L = sanitize(l[i]!),
        R = sanitize(r[i]!)
      // One stereo timebase. A sinusoidal fractional speed error of amplitude
      // e needs a delay of e*Fs/(2*pi*f), not a fixed depth in milliseconds.
      const speed = 47.625 * p.speed
      const pack = Math.min(1, p.pack + elapsed)
      const f1 = speed / Math.sqrt(121 + 504 * pack),
        f2 = speed / Math.sqrt(625 - 504 * pack)
      elapsed += p.speed / (rate * 1800)
      takeup += f1 / rate
      supply += f2 / rate
      capstan += factor * p.motorHz * p.speed
      flutter += factor * p.flutterHz * p.speed
      slow += factor * p.driftHz
      fast += factor * 2.72
      hum += factor * p.mains
      drift += driftPole * (2 * random() - 1 - drift)
      rough += p.roughPole * (2 * random() - 1 - rough)
      const reel = p.wow * ((p.balance * Math.sin(takeup)) / f1 + ((1 - p.balance) * Math.sin(supply)) / f2)
      const cap = (p.motor * (Math.sin(capstan) + 0.29 * Math.sin(fast))) / (tau * p.motorHz * p.speed)
      const trem =
        (p.flutter * (Math.sin(flutter + 0.5 * Math.sin(fast)) + 0.22 * Math.sin(2.37 * flutter))) /
        (tau * p.flutterHz * p.speed)
      const wander = p.wander * (0.002 * Math.sin(slow) + 0.00017 * Math.sin(fast + drift))
      const wrinkle = p.wrinkle * Math.max(0, Math.cos(takeup * 3)) ** 12
      const excursion = rate * (reel + cap + trem + wander + rough * p.scrape * 0.000023 + wrinkle * 0.00045)
      // Reserve both ends of the sinc reader even under severe abuse.
      const limit = latency - magneticDelay - 26 - Math.abs(p.skew)
      const delay = excursion / (1 + (excursion / limit) ** 4) ** 0.25
      lag += 0.01 * (delay - last - lag)
      last = delay
      const draw = random()
      if (remaining <= 0 && draw < p.probability) {
        remaining = span = Math.max(2, Math.round(p.length * (0.35 + random() * 1.3)))
        side = 2 * random() - 1
      }
      const dip = remaining > 0 ? p.depth * Math.sin((pi * remaining--) / span) ** 2 : 0
      const dl = dip * (1 - p.edge * Math.max(0, side)),
        dr = dip * (1 + p.edge * Math.min(0, side))
      // The adjacent wrap grows along with the actual take-up pack.
      const turn = (tau * rate) / f1
      const l0 = left.record(L + (R - L) * p.mono * 0.5, delay, i, turn, block)
      const r0 = right.record(R + (L - R) * p.mono * 0.5, delay, i, turn, block)
      const mains = p.hum * (Math.sin(hum) + p.buzz * (Math.sin(2 * hum) + 0.39 * Math.sin(3 * hum)))
      const index = write % latency,
        link = links[index]!
      links[index] = linked
      const xl = left.play(l0 + p.bleed * (r0 - l0), Math.min(1, dl * 1.5 + wrinkle), 1 - dl, mains, link)
      const xr = right.play(r0 + p.bleed * (l0 - r0), Math.min(1, dr * 1.5 + wrinkle * 0.6), 1 - dr, mains, link)
      const dl0 = dryL[index]!,
        dr0 = dryR[index]!
      dryL[index] = L
      dryR[index] = R
      if (filling) filling--
      else fade += smooth * (+(mix > 0) - fade)
      if (mix <= 0 && fade < 1e-6) fade = 0
      if (mix > 0) blend += smooth * (mix - blend)
      const mono = Math.max(p.mono, p.check) * 0.5
      const wet = (insert ? blend : 1) * (1 - p.source)
      // Inserts add only the correction to the host's direct signal.
      // Blend against the aligned source and return to direct at zero.
      x[i] = fade * (dl0 + wet * (xl + mono * (xr - xl) - dl0) - (insert ? L : 0))
      y[i] = fade * (dr0 + wet * (xr + mono * (xl - xr) - dr0) - (insert ? R : 0))
      write++
    }
  }
  /** Starts from silence in the middle of the music. The first sound is out after the whole
   * delay, 512 frames. A fade that ran before that would be half open when the sound jumps in. */
  function enter() {
    filling = latency
  }
  // Source has the same latency at both magnetic rates. Rotate its small
  // delay into the fresh kernel only at activation, never at preparation.
  // The recorded signal, print layer, and filter histories stay private.
  function receiveSource(l: Float32Array, r: Float32Array, start: number, level: number, wait: number) {
    for (let i = 0; i < latency; i++) {
      const at = (start + i) % latency
      dryL[i] = l[at]!
      dryR[i] = r[at]!
    }
    fade = level
    filling = wait
  }
  function passSource(receive: typeof receiveSource) {
    if (p?.source !== 1) return false
    receive(dryL, dryR, write % latency, fade, filling)
    return true
  }
  return {
    process,
    enter,
    receiveSource,
    passSource,
    mastering,
    get accelerated() {
      return accelerated
    },
    get winding() {
      return Math.min(1, p.pack + elapsed)
    },
    get lag() {
      return lag
    },
  }
}
