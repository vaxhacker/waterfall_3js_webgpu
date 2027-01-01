import { cassettePad, fourDeck } from '@waterfallmusic/sdk/four-coating'
import {
  BLOCK,
  type FourConfig,
  type FourStrip,
  RATE,
  clamp,
  coefs,
  studioStock,
  warmStock,
} from '@waterfallmusic/sdk/four-model'
import { filterCircuit } from '@waterfallsim/studio/audio/filter-circuit'
import { neutralTape, type TapeFrame } from '@waterfallsim/studio/audio/tape-deck'
import { triode } from '@waterfallsim/studio/audio/triode'
import { glueCell } from '@waterfallsim/studio/scene/glue-cell'
import { glue } from '@waterfallsim/studio/scene/glue-design'
import { glueAttack, glueRelease } from '@waterfallsim/studio/scene/glue-models'

const stockFade = Math.round(RATE * 0.012)
type Deck = ReturnType<typeof fourDeck>
type Stereo = [Float32Array, Float32Array]
const pair = (frames: number): Stereo => [new Float32Array(frames), new Float32Array(frames)]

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

/** Four mono tape strips, two stereo returns, then the stereo output. */
export class Strip {
  readonly x = pair(BLOCK)
  readonly tmp = pair(BLOCK)
  readonly tube = [triode(RATE), triode(RATE)]
  readonly cell = glueCell(RATE, glueAttack, glueRelease)
  readonly z = Array.from({ length: 6 }, (): [number, number] => [0, 0])
  readonly hist = new Float32Array(Math.round(RATE * 0.3))
  readonly g: [number, number] = [0, 0]
  max = 0
  energy = 0
  hp = 0
  c!: FourStrip
  k: number[][] = []
  program: TapeFrame = neutralTape
  deck: Deck | undefined
  private aligned = false
  private previous: { deck: Deck; program: TapeFrame; age: number } | undefined

  readonly i: number
  private eq = 0

  constructor(i: number) {
    this.i = i
  }

  set(c: FourStrip) {
    if (this.eq !== c.eq) {
      for (const state of this.z) state.fill(0)
      this.eq = c.eq
    }
    this.c = c
    this.k = coefs(c)
    const angle = ((c.pan + 1) * Math.PI) / 4
    const gain = c.mute ? 0 : c.level
    this.g[0] = gain * (this.i < 4 ? Math.cos(angle) : Math.min(1, 1 - c.pan))
    this.g[1] = gain * (this.i < 4 ? Math.sin(angle) : Math.min(1, 1 + c.pan))
    const machine = programs[c.tape]
    if (machine) {
      const [speed, saturation, bump, stock, wow, flutter] = machine
      const aligned = (c.stock === studioStock || c.stock === warmStock) && c.tape !== 6
      if (!this.deck || this.program.Machine !== c.tape) {
        this.previous = undefined
        this.deck = fourDeck(speed, aligned)
      } else if (this.aligned !== aligned) {
        // A quick second switch reverses the fade using both running decks.
        const back = this.previous
        const age = back ? BLOCK + stockFade - Math.max(0, back.age - BLOCK) : 0
        this.previous = age >= BLOCK + stockFade ? undefined : { deck: this.deck, program: this.program, age }
        this.deck = back?.deck ?? fourDeck(speed, aligned)
      }
      this.aligned = aligned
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
    } else {
      this.previous = undefined
      this.deck = undefined
      this.program = neutralTape
    }
    if (this.cell.model !== c.comp - 1) this.cell.reset(c.comp - 1, 0)
    this.cell.configure({
      ...glue.defaults,
      audioGlueThreshold: -6 - c.sq * 52,
      audioGlueAttack: c.attack,
      audioGlueRelease: 150,
      audioGlueRatio: c.ratio,
      audioGlueKnee: 5,
      audioGlueAuto: 65,
    })
    for (const valve of this.tube) valve.set(c.tube, c.heat, c.cathode / 100, c.sag / 100)
  }

  run() {
    const [left, right] = this.x
    const { c, cell } = this
    for (let side = 0; side < 2; side++) {
      const samples = this.x[side]!
      const valve = this.tube[side]!
      if (this.i !== 6 && valve.active) {
        for (let n = 0; n < BLOCK; n++) samples[n] = valve.tick(samples[n]!)
      }
      // Each channel keeps its own state across blocks and frequency sweeps.
      for (let band = 0; band < this.k.length; band++) {
        const b = this.k[band]!
        const state = this.z[side * 3 + band]!
        let [u, w] = state
        for (let n = 0; n < BLOCK; n++) {
          const x = samples[n]!
          const y = b[0]! * x + u
          u = x * b[1]! - b[3]! * y + w
          w = b[2]! * x - b[4]! * y
          samples[n] = y
        }
        state[0] = u
        state[1] = w
      }
    }
    if (c.comp && c.sq > 0) {
      for (let n = 0; n < BLOCK; n++) {
        const l = left[n]!
        const r = right[n]!
        cell.process(l, r, Math.max(Math.abs(l), Math.abs(r)), true, 24, 0.5)
        left[n] = cell.left
        right[n] = cell.right
      }
    }
    if (this.deck) {
      this.deck.process(this.program, left, right, this.tmp[0], this.tmp[1])
      const old = this.previous
      if (old) {
        // Keep playing the outgoing head while the incoming one fills.
        old.deck.process(old.program, left, right, left, right)
        for (let n = 0; n < BLOCK; n++) {
          const gain = clamp((old.age++ - BLOCK) / stockFade, 0, 1)
          left[n]! += gain * (this.tmp[0][n]! - left[n]!)
          right[n]! += gain * (this.tmp[1][n]! - right[n]!)
        }
        if (old.age >= BLOCK + stockFade) this.previous = undefined
      } else {
        left.set(this.tmp[0])
        right.set(this.tmp[1])
      }
    }
    // Meter mono tracks after the fader, before the pan law splits their energy.
    if (this.i < 4) {
      for (let n = 0; n < BLOCK; n++) {
        const x = c.mute ? 0 : left[n]! * c.level
        this.energy -= this.hist[this.hp]!
        this.hist[this.hp] = x * x
        this.energy += this.hist[this.hp]!
        this.hp = (this.hp + 1) % this.hist.length
      }
    }
    for (let side = 0; side < 2; side++) {
      const samples = this.x[side]!
      const valve = this.tube[side]!
      const gain = this.g[side]!
      // The stereo bus puts its valve after the tape stage.
      if (this.i === 6 && valve.active) {
        for (let n = 0; n < BLOCK; n++) samples[n] = valve.tick(samples[n]!)
      }
      for (let n = 0; n < BLOCK; n++) {
        samples[n] = samples[n]! * gain
        this.max = Math.max(this.max, Math.abs(samples[n]!))
      }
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
  cur = 0
  count = 0
  looped = 0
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

  process(c: FourConfig, x: Stereo) {
    const boost = c.mods && c.od ? 10 ** (c.grind / 20) : 1
    const filter = c.mods && c.ladder
    const length = clamp(Math.round((RATE * c.repeat) / 1000), 1, memory)
    const rewind = c.mods && c.rep && this.filled >= length
    const cutoff = 32 * (18000 / 32) ** c.freq
    const resonance = 0.92 * c.res
    if (rewind && !this.once) {
      this.looped = this.cur
      this.count = 0
    }
    this.once = rewind
    for (const ladder of this.fi) ladder.prepare(3, 2, resonance, 0)
    let g = 0
    for (let n = 0; n < BLOCK; n++) {
      this.cut += 0.008 * (Number(c.mods && c.sub) - this.cut)
      this.gain += 0.003 * (boost - this.gain)
      this.gate = clamp(this.gate + (filter && c.freq === 0 ? -1 : 1) / 240, 0, 1)
      this.freq += 0.003 * (cutoff - this.freq)
      if (n % 4 === 0) g = Math.tan((Math.PI * this.freq) / (RATE * 2))
      this.blend += 0.005 * (Number(filter) - this.blend)
      this.grow += 0.008 * (Number(rewind) - this.grow)
      const mix = clamp(this.blend, 0, 1)
      const hot = Math.min(1, (this.gain - 1) * 3)
      const trim = 1 / Math.sqrt(this.gain)
      this.count %= length
      const at = (this.looped - length + this.count + memory) % memory
      const edge = Math.min(1, this.count / 48, (length - this.count) / 48)
      for (let side = 0; side < 2; side++) {
        const samples = x[side]!
        const ring = this.mem[side]!
        const z = this.x[side]!
        let y = samples[n]!
        const freeze = ring[at]! * edge
        if (!rewind) ring[this.cur] = y
        y += this.grow * (freeze - y)
        const high = b * y + z[0]!
        z[0] = b1 * y + z[1]! - a1 * high
        z[1] = b * y - a2 * high
        y += (high - y) * this.cut
        const pressed = y * this.gain
        let raw = y + (Math.tanh(pressed) * trim - y) * hot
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
