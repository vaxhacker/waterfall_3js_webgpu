import { cassettePad, fourDeck } from '@waterfallmusic/sdk/four-coating'
import {
  BLOCK,
  type FourConfig,
  type FourStrip,
  RATE,
  clamp,
  eqBands,
  studioStock,
  warmStock,
} from '@waterfallmusic/sdk/four-model'
import { type Circuit, Glide, pair, Socket, type Stereo } from '@waterfallmusic/sdk/four-socket'
import { filterCircuit } from '@waterfallsim/studio/audio/filter-circuit'
import { neutralTape, type TapeFrame } from '@waterfallsim/studio/audio/tape-deck'
import { triode } from '@waterfallsim/studio/audio/triode'
import { glueCell } from '@waterfallsim/studio/scene/glue-cell'
import { glue } from '@waterfallsim/studio/scene/glue-design'
import { glueAttack, glueRelease } from '@waterfallsim/studio/scene/glue-models'

// Speed (ips), saturation (%), head bump (dB), stock, wow and flutter (%).
// The last machine uses the DAT path. Zero bypasses the whole recorder.
const programs = [
  null,
  [15, 32, 2.4, 2, 7, 6],
  [15, 24, 1.8, 1, 8, 5],
  [30, 17, 0.8, 2, 3, 2],
  [15, 37, 1.4, 1, 13, 11],
  [3.75, 46, 1.8, 1, 23, 15],
  [15, 0, 0, 0, 0, 0],
] as const

/** Frames that a turned knob of the EQ takes to arrive, about 11 ms. */
const sweep = 4 * BLOCK
const steady = [0, 0, 0, 0, 0]

/** Both stores of a band are solved together by the trapezoidal rule. Without input their
 * energy u² + w² can only fall, whatever g and k do, so a knob cannot make the filter ring up.
 * The coefficients of a biquad have no such limit: moved often enough, they overflow. */
class Equalizer implements Circuit {
  private bands: number[][] | undefined
  private goal: number[][] = []
  // Scratch belongs to this socket. A sweep can be redirected on every
  // block, so neither the increments nor the current bands need new rows.
  private readonly steps = Array.from({ length: 3 }, () => steady.slice())
  /** Frames until the bands reach the goal. */
  private left = 0
  private readonly z = Array.from({ length: 6 }, (): [number, number] => [0, 0])

  set(c: FourStrip) {
    const goal = eqBands(c)
    if (this.bands && goal.every((band, i) => band.every((x, k) => x === this.goal[i]![k]))) return
    this.goal = goal
    this.left = this.bands ? sweep : 0
  }
  run(left: Float32Array, right: Float32Array) {
    const { goal } = this
    const bands = this.bands ?? goal
    if (this.left) {
      for (let i = 0; i < bands.length; i++) {
        const from = bands[i]!,
          to = goal[i]!,
          step = this.steps[i]!
        for (let k = 0; k < from.length; k++) step[k] = (to[k]! - from[k]!) / this.left
      }
    }
    for (let side = 0; side < 2; side++) {
      const samples = side ? right : left
      // Each channel keeps its own state across blocks and frequency sweeps.
      for (let band = 0; band < bands.length; band++) {
        let [g, k, high, mid, low] = bands[band] as [number, number, number, number, number]
        const step = this.left ? this.steps[band]! : steady
        const state = this.z[side * 3 + band]!
        let [u, w] = state
        for (let n = 0; n < BLOCK; n++) {
          g += step[0]!
          k += step[1]!
          high += step[2]!
          mid += step[3]!
          low += step[4]!
          const x = samples[n]!
          const h = (x - (g + k) * u - w) / (1 + g * (g + k))
          const b = u + g * h
          const l = w + g * b
          u = b + g * h
          w = l + g * b
          samples[n] = x + high * h + mid * b + low * l
        }
        state[0] = u
        state[1] = w
      }
    }
    if (this.left) this.left -= BLOCK
    // Both ears start at the same coefficients. Advance them only after
    // both have run. The current rows are the previous, retired goal.
    if (this.left) {
      for (let i = 0; i < bands.length; i++) {
        const row = bands[i]!,
          step = this.steps[i]!
        for (let k = 0; k < row.length; k++) row[k] = row[k]! + BLOCK * step[k]!
      }
    } else this.bands = goal
  }
}

class Compressor implements Circuit {
  readonly cell = glueCell(RATE, glueAttack, glueRelease)

  /** A new type takes over with the gain reduction of the old one. */
  constructor(type: number, reduction: number) {
    this.cell.reset(type - 1, reduction)
  }
  set(c: FourStrip) {
    this.cell.configure({
      ...glue.defaults,
      audioGlueThreshold: -6 - c.sq * 52,
      audioGlueAttack: c.attack,
      audioGlueRelease: 150,
      audioGlueRatio: c.ratio,
      audioGlueKnee: 5,
      audioGlueAuto: 65,
    })
  }
  run(left: Float32Array, right: Float32Array) {
    const { cell } = this
    for (let n = 0; n < BLOCK; n++) {
      const l = left[n]!
      const r = right[n]!
      cell.process(l, r, Math.max(Math.abs(l), Math.abs(r)), true, 24, 0.5)
      left[n] = cell.left
      right[n] = cell.right
    }
  }
}

const alignedStock = (c: FourStrip) => (c.stock === studioStock || c.stock === warmStock) && c.tape !== 6

class Recorder implements Circuit {
  readonly deck: ReturnType<typeof fourDeck>
  private program: TapeFrame = neutralTape

  constructor(c: FourStrip) {
    this.deck = fourDeck(programs[c.tape]![0], alignedStock(c))
  }
  set(c: FourStrip) {
    const [speed, saturation, bump, stock, wow, flutter] = programs[c.tape]!
    const aligned = alignedStock(c)
    const cassette = aligned && speed === 3.75
    this.program = {
      ...neutralTape,
      Machine: c.tape,
      Speed: speed,
      Saturation: Math.min(100, (aligned ? 50 : saturation) * c.drive),
      Record: cassette ? cassettePad : 0,
      Makeup: cassette ? 1 : 0,
      Bump: cassette ? 0.6 : bump,
      Stock: aligned ? Number(c.stock === warmStock) : c.stock === 0 || c.tape === 6 ? stock : c.stock - 1,
      Bias: c.bias,
      Wear: c.wear,
      Wow: wow * c.wow,
      Flutter: flutter * c.wow,
    }
  }
  run(left: Float32Array, right: Float32Array) {
    this.deck.process(this.program, left, right, left, right)
  }
}

/** Four mono tape strips, two stereo returns, then the stereo output. */
export class Strip {
  readonly x = pair(BLOCK)
  readonly tmp = pair(BLOCK)
  readonly tube = [triode(RATE), triode(RATE)]
  private readonly equalizer = new Socket<Equalizer>()
  private readonly compressor = new Socket<Compressor>()
  private readonly tape = new Socket<Recorder>()
  readonly hist: Float32Array
  readonly gains = [new Glide(), new Glide()] as const
  /** The two sends. */
  readonly a = new Glide()
  readonly b = new Glide()
  /** What a mono track's meter shows, the fader before the pan law. */
  private readonly fader = new Glide()
  private readonly pan = new Glide()
  private lastPan = NaN
  private leftScale = 1
  private rightScale = 1
  max = 0
  energy = 0
  hp = 0
  c: FourStrip | undefined

  readonly i: number

  constructor(i: number) {
    this.i = i
    this.hist = new Float32Array(i < 4 ? Math.round(RATE * 0.3) : 0)
  }

  get deck() {
    return this.tape.now?.deck
  }
  /** Gain reduction in dB. */
  get reduction() {
    return this.compressor.now?.cell.reduction ?? 0
  }

  /** Leave the three circuits, the valves and every glide history intact
   * while the user changes only the routing gains of this strip. */
  mix(c: FourStrip, initial = false) {
    const go = initial || !this.c ? 'jump' : 'move'
    this.c = c
    this.fader[go](c.mute ? 0 : c.level)
    this.pan[go](c.pan)
    this.a[go](c.a)
    this.b[go](c.b)
  }

  set(c: FourStrip, initial = false) {
    this.mix(c, initial)
    this.equalizer.plug(c.eq ? String(c.eq) : '', c, () => new Equalizer())
    this.compressor.plug(
      c.comp && c.sq > 0 ? String(c.comp) : '',
      c,
      (c, old) => new Compressor(c.comp, old?.cell.reduction ?? 0),
    )
    this.tape.plug(
      programs[c.tape] ? c.tape + (alignedStock(c) ? ' aligned' : '') : '',
      c,
      c => new Recorder(c),
    )
    for (const valve of this.tube) valve.set(c.tube, c.heat, c.cathode / 100, c.sag / 100)
  }

  run(master?: Mods) {
    const [left, right] = this.x
    if (this.i !== 6) this.heat()
    this.equalizer.run(left, right)
    this.compressor.run(left, right)
    this.tape.run(left, right)
    // The stereo bus puts its valve after the tape stage.
    if (this.i === 6) this.heat()
    const mono = this.i < 4
    let l = 0
    let r = 0
    for (let n = 0; n < BLOCK; n++) {
      // Glide the knob itself. Interpolating the two channel gains
      // independently loses power halfway across a quick pan.
      const pan = this.pan.next()
      if (pan !== this.lastPan) {
        this.lastPan = pan
        const angle = ((pan + 1) * Math.PI) / 4
        this.leftScale = mono ? Math.cos(angle) : Math.min(1, 1 - pan)
        this.rightScale = mono ? Math.sin(angle) : Math.min(1, 1 + pan)
      }
      const gain = this.fader.next()
      if (mono) {
        const x = left[n]! * gain
        this.energy -= this.hist[this.hp]!
        this.hist[this.hp] = x * x
        this.energy += this.hist[this.hp]!
        this.hp = (this.hp + 1) % this.hist.length
      }
      l = gain * this.leftScale
      r = gain * this.rightScale
      // A held slice must follow the knobs as they move. Keep the
      // pre-fader samples without dividing by a quiet or muted channel.
      if (master) {
        this.tmp[0][n] = gain ? left[n]! : 0
        this.tmp[1][n] = gain ? right[n]! : 0
        master.balance[0][n] = l
        master.balance[1][n] = r
      }
      left[n] = left[n]! * l
      right[n] = right[n]! * r
      this.max = Math.max(this.max, Math.abs(left[n]!), Math.abs(right[n]!))
    }
    this.gains[0].jump(l)
    this.gains[1].jump(r)
  }

  private heat() {
    for (let side = 0; side < 2; side++) {
      const samples = this.x[side]!
      const valve = this.tube[side]!
      if (valve.active) for (let n = 0; n < BLOCK; n++) samples[n] = valve.tick(samples[n]!)
    }
  }
}

// Fixed 50 Hz second-order high-pass. Slew the wet level when PHATCAMP latches.
const wc = (2 * Math.PI * 50) / RATE
const alpha = Math.sin(wc) / Math.SQRT2
const inv = 1 / (1 + alpha)
const b = (1 + Math.cos(wc)) * 0.5 * inv
const b1 = -2 * b
const a1 = -2 * Math.cos(wc) * inv
const a2 = (1 - alpha) * inv
const memory = 16384 // Fits the longest 320 ms repeat at 48 kHz.

/** The selector taps the individual tracks. All other modifications act on the stereo output. */
export class Mods {
  phase = 0
  pick = 0
  choose = 0
  v = 0
  gain = 1
  gate = 1
  freq = 18000
  blend = 0
  cut = 0
  readonly pre = [0, 0]
  readonly hp = [0, 0]
  readonly bp = [0, 0]
  readonly x = pair(2)
  readonly fi = [filterCircuit(RATE * 2, true), filterCircuit(RATE * 2, true)]
  readonly mem = pair(memory)
  readonly balance = [new Float64Array(BLOCK), new Float64Array(BLOCK)] as const
  cur = 0
  count = 0
  looped = 0
  /** Frames of the slice that Stutter repeats. */
  slice = 0
  grow = 0
  once = false
  filled = 0

  add(strips: readonly Strip[], side: number, n: number, dry: number) {
    // Wipe across adjacent contacts before filtering the selected track.
    const raw = strips[this.pick]!.x[side]![n]!
    const previous = strips[(this.pick + 3) % 4]!.x[side]![n]!
    const input = raw + (previous - raw) * Math.max(0, 1 - this.phase * 60)
    const low = this.hp[side]!
    const band = this.bp[side]!
    this.hp[side] = low + 0.044 * (input - low)
    this.bp[side] = band + 0.31 * (input - this.hp[side]! - band)
    return dry + (Math.tanh(this.bp[side]! * 9) * 0.27 - dry * 0.58) * this.choose
  }

  process(c: FourConfig, x: Stereo, beforeMaster?: Stereo) {
    const boost = c.mods && c.od ? 10 ** (c.grind / 20) : 1
    // The last fraction of the release can round back to itself forever.
    // Land at unity so a bypassed drive stops saturating both ears.
    if (boost === 1 && Math.abs(this.gain - 1) < 1e-12) this.gain = 1
    const filter = c.mods && c.ladder
    const length = clamp(Math.round((RATE * c.repeat) / 1000), 1, memory)
    // Turning Slice past the available history must not start recording
    // a new moment while the button is still held.
    const rewind = c.mods && c.rep && this.filled > 0 && (this.once || this.filled >= length)
    const cutoff = 32 * (18000 / 32) ** c.freq
    const resonance = 0.92 * c.res
    if (rewind && !this.once) {
      this.looped = this.cur
      this.count = 0
      this.slice = length
    }
    this.once = rewind
    for (const ladder of this.fi) ladder.prepare(3, 2, resonance, 0)
    let g = 0
    for (let n = 0; n < BLOCK; n++) {
      this.cut += 0.008 * (Number(c.mods && c.sub) - this.cut)
      this.gain += 0.003 * (boost - this.gain)
      this.gate = clamp(this.gate + (filter && c.freq === 0 ? -1 : 1) / 240, 0, 1)
      this.freq += 0.003 * (cutoff - this.freq)
      this.blend += 0.005 * (Number(filter) - this.blend)
      this.grow += 0.008 * (Number(rewind) - this.grow)
      const mix = clamp(this.blend, 0, 1)
      if (mix > 1e-6 && n % 4 === 0) g = Math.tan((Math.PI * this.freq) / (RATE * 2))
      const hot = Math.min(1, (this.gain - 1) * 3)
      const trim = 1 / Math.sqrt(this.gain)
      // A new length waits for the end of this slice. Only there the sound is at zero.
      if (this.count >= this.slice) {
        this.count = 0
        this.slice = rewind ? Math.min(length, this.filled) : length
      }
      const at = (this.looped - this.slice + this.count + memory) % memory
      const edge = Math.min(1, this.count / 48, (this.slice - this.count) / 48)
      for (let side = 0; side < 2; side++) {
        const samples = x[side]!
        const ring = this.mem[side]!
        const z = this.x[side]!
        let y = samples[n]!
        if (this.grow > 0) {
          const held = ring[at]!
          const freeze = beforeMaster ? Math.fround(held * this.balance[side]![n]!) : held
          y += this.grow * (freeze * edge - y)
        }
        if (!rewind) ring[this.cur] = (beforeMaster ?? x)[side]![n]!
        const high = b * y + z[0]!
        z[0] = b1 * y + z[1]! - a1 * high
        z[1] = b * y - a2 * high
        y += (high - y) * this.cut
        const pressed = y * this.gain
        // Keep the gain and ladder histories moving through a bypass, but
        // skip the saturator when it contributes nothing to the output.
        let raw = hot === 0 ? y : y + (Math.tanh(pressed) * trim - y) * hot
        if (mix > 1e-6) {
          // Run the four nonlinear stages twice per sample with linked controls.
          const ladder = this.fi[side]!
          const half = ladder.tick((this.pre[side]! + pressed) * 0.5, y, g, resonance, 0, 0.92)
          const full = ladder.tick(pressed, y, g, resonance, 0, 0.92)
          raw += mix * ((half + full) * 0.5 * trim - raw)
        }
        this.pre[side] = pressed
        samples[n] = raw * this.gate
      }
      if (!rewind) {
        this.cur = (this.cur + 1) % memory
        if (Math.abs(x[0][n]!) + Math.abs(x[1][n]!) > 1e-6 || this.filled > 0)
          this.filled = Math.min(memory, this.filled + 1)
      }
      this.count++
    }
  }
}
