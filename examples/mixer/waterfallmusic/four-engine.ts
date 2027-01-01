import {
  writeTape,
  BLOCK,
  clamp,
  type FourCommand,
  type FourConfig,
  type FourMessage,
  type FourStrip,
  makeConfig,
  RATE,
} from '@waterfallmusic/sdk/four-model'
import { Mods, Strip } from '@waterfallmusic/sdk/four-strip'
import { yieldToPage } from '@waterfallmusic/sdk/wave'
import { createPeakLimiter, type PeakSettings } from '@waterfallsim/studio/audio/peak-limiter'

const protection: PeakSettings = {
  algorithm: 'Adaptive',
  factor: 4,
  gainDb: 0,
  ceilingDb: -1,
  kneeDb: 0,
  releaseMs: 160,
  holdMs: 13,
  bypass: false,
}
const stereo = (size: number) => [new Float32Array(size), new Float32Array(size)] as const
const rmsFrames = Math.round(RATE * 0.3)

// Fade at the physical ends of the tape and as the motor comes to rest.
function read(x: Float32Array, at: number, speed: number) {
  if (at < 0 || at >= x.length) return 0
  const i = Math.floor(at)
  const sample = x[i]!
  const next = i + 1 < x.length ? x[i + 1]! : sample
  const edge = Math.min(1, Math.abs(speed) * 14, at / 125, (x.length - at) / 125)
  return (sample + (next - sample) * (at - i)) * edge
}

// A delay is a distance along the tape. One motor advances all four tracks.
// Moving a head changes the local read speed until it settles at the new offset.
class Offset {
  target = 0
  frames = 0
  previous = 0
  step = 0
  jump = false

  advance() {
    const delta = this.target - this.frames
    this.previous = this.frames
    this.jump = Math.abs(delta) > RATE / 4
    this.frames =
      this.jump || Math.abs(delta) < 0.001 ? this.target : this.frames + clamp(delta * 0.007, -3, 3)
    this.step = this.jump ? 0 : this.frames - this.previous
  }
}

class Head extends Offset {
  private old = 0
  fade = 0

  sample(x: Float32Array, at: number, speed: number, master: Offset) {
    this.advance()
    if (master.jump || this.jump) {
      // Crossfade a seek over six milliseconds instead of traversing every intervening frame.
      this.old = master.previous + this.previous
      this.fade = 1
    }
    const value = read(x, at - this.frames - master.frames, speed - this.step - master.step)
    if (!this.fade) return value
    const previous = read(x, at - this.old, speed)
    const mixed = value + (previous - value) * this.fade
    this.fade = Math.max(0, this.fade - 1 / 288)
    return mixed
  }
}

/** One cassette deck. Each call renders one stereo quantum at RATE. */
export class FourEngine {
  readonly tr = Array.from({ length: 7 }, (_, i) => new Strip(i))
  t = 0
  motor = 0
  private running = false
  private turn = 0
  private cfg: FourConfig = makeConfig()
  private data: Float32Array[] = []
  private bank?: FourStrip[]
  private readonly master = new Offset()
  private readonly heads = Array.from({ length: 4 }, () => new Head())
  private readonly offsets = [...this.heads, this.master]

  private mods = new Mods()
  private limiter = createPeakLimiter(RATE)
  private parallel = createPeakLimiter(RATE)
  private crush: PeakSettings = protection
  private readonly align = stereo(this.parallel.latencyFrames)
  private readonly room = [31, 39, 43, 47, 53, 61].map(ms => ({
    line: new Float32Array(Math.round((RATE * ms) / 1000)),
    filtered: 0,
  }))
  private frame = 0
  private dryGain = 1
  private roomGain = 1
  private parallelGain = 1

  private readonly levels = stereo(rmsFrames)
  private readonly peaks = [0, 0]
  private readonly power = [0, 0]
  private metered = 0
  private resting = 0

  constructor(private readonly post: (message: FourMessage) => void) {}

  private load(data: Float32Array[]) {
    // No gains or circuits from the previous cassette, a blank one had them too.
    for (let i = 0; i < this.tr.length; i++) this.tr[i] = new Strip(i)
    // No feedback, limiter history, stopped position or meter either.
    if (this.data.length) {
      this.mods = new Mods()
      this.limiter = createPeakLimiter(RATE)
      this.parallel = createPeakLimiter(RATE)
      for (const tap of this.room) {
        tap.line.fill(0)
        tap.filtered = 0
      }
      for (const line of this.align) line.fill(0)
      for (const ring of this.levels) ring.fill(0)
      this.peaks.fill(0)
      this.power.fill(0)
    }
    const frames = data[0]?.length ?? 0
    this.data = frames && data.length === 4 && data.every(lane => lane.length === frames) ? data : []
    this.frame = this.t = this.motor = this.metered = 0
    this.dryGain = this.roomGain = this.parallelGain = 1
    this.running = false
    for (const h of this.heads) h.fade = 0
    this.cfg = {
      ...this.cfg,
      hand: null,
      rep: false,
      delay: [0, 0, 0, 0, 0],
    }
  }

  private configure(index: number, settings: FourStrip) {
    this.tr[index]!.set(settings, !this.frame)
    if (index !== 5) return
    this.crush = {
      ...protection,
      algorithm: settings.algo,
      gainDb: settings.push,
      ceilingDb: settings.ceiling,
      kneeDb: 1,
      releaseMs: settings.release,
      holdMs: 4,
    }
  }

  command(d: FourCommand) {
    this.resting = 0
    if (d.turn !== undefined) this.turn = d.turn
    if (d.data) this.load(d.data)
    if (d.edits) writeTape(this.data, d.edits)
    if (d.bank?.length === this.tr.length) this.bank = d.bank
    if ((d.bank || d.data) && this.bank) {
      for (let i = 0; i < this.tr.length; i++) this.configure(i, this.bank[i]!)
    }
    if (d.strip && this.bank) {
      const { index, settings } = d.strip
      const channel = this.bank[index]
      if (channel) {
        // The processor owns this copy. Keep it current for a data-only reload.
        Object.assign(channel, settings)
        if ('eq' in settings) this.configure(index, channel)
        else this.tr[index]!.mix(channel, !this.frame)
      }
    }
    if (d.cfg) this.cfg = d.cfg
    if (d.data || d.cfg) {
      this.offsets.forEach((offset, i) => {
        offset.target = Math.round(((this.cfg.delay[i] ?? 0) * RATE) / 1000)
        if (!this.running && !this.motor) offset.frames = offset.target
      })
    }
    if (d.seek !== undefined) this.t = d.seek * RATE
    if (d.run !== undefined) this.running = d.run
    if (d.run === false) {
      this.stop()
      // A normal stop coasts. A stopped seek must stay exactly where it lands,
      // even if the motor and individual heads were still moving.
      if (d.seek !== undefined) {
        this.motor = 0
        for (const h of this.heads) h.fade = 0
        for (const offset of this.offsets) offset.frames = offset.target
      }
    }
  }

  private stop() {
    this.running = false
    this.mods.filled = 0
    if (this.cfg.rep) this.cfg = { ...this.cfg, rep: false }
  }

  // A delayed head can still be reading tape after the motor crosses its end.
  get endFrame() {
    const length = this.data[0]?.length ?? 0
    let end = length
    for (const head of this.heads) end = Math.max(end, length + this.master.target + head.target)
    return end
  }

  private play() {
    const c = this.cfg
    const length = this.data[0]!.length
    const end = this.running || c.hand === null ? this.endFrame : length
    for (let n = 0; n < BLOCK; n++) {
      let speed = c.hand ?? (this.running ? c.speed * c.tension : 0)
      if (c.mods && c.motor) {
        const sag =
          0.53 +
          0.31 * Math.sin((this.frame * 11 + this.t * 1.7) / RATE) +
          0.16 * Math.sin((this.t * 67) / RATE)
        speed *= 1 - 0.68 * c.sag * sag
      }
      this.motor += (speed - this.motor) * (c.hand === null ? 0.00079 : 0.003)
      if (!speed && Math.abs(this.motor) < 1e-7) this.motor = 0
      // Spin-up leaves a fractional frame. At steady 1×, interpolating that
      // fraction forever dulls the highs. Ease onto the nearest source sample.
      if (c.hand === null && speed === 1 && Math.abs(this.motor - 1) < 1e-5) {
        this.motor = 1
        const nearest = Math.round(this.t)
        const error = nearest - this.t
        this.t = Math.abs(error) < 1e-6 ? nearest : this.t + error * 0.002
      }
      if (this.t >= end || this.t < 0) {
        this.t = clamp(this.t, 0, length - 1)
        this.motor = 0
        if (this.running) {
          this.stop()
          this.post({ end: true, turn: this.turn })
        }
      }
      this.master.advance()
      for (let i = 0; i < 4; i++) {
        const x = this.tr[i]!.x
        const sample = this.heads[i]!.sample(this.data[i]!, this.t, this.motor, this.master)
        x[0][n] = x[1][n] = sample
      }
      this.t += this.motor
    }
  }

  private sends(reverb: Strip, parallel: Strip, out: Strip) {
    for (let i = 4; i < 7; i++) for (const channel of this.tr[i]!.x) channel.fill(0)
    for (let i = 0; i < 4; i++) {
      const source = this.tr[i]!
      source.run()
      for (let n = 0; n < BLOCK; n++) {
        const a = source.a.next()
        const b = source.b.next()
        for (let k = 0; k < 2; k++) {
          const sample = source.x[k]![n]!
          reverb.x[k]![n]! += a * sample
          parallel.x[k]![n]! += b * sample
          out.x[k]![n]! += sample
        }
      }
    }
  }

  private returns(reverb: Strip, parallel: Strip) {
    const { tone, decay } = reverb.c!
    for (let n = 0; n < BLOCK; n++) {
      let l = 0,
        r = 0
      for (let d = 0; d < this.room.length; d++) {
        const tap = this.room[d]!
        const i = (this.frame + n) % tap.line.length
        const sample = tap.line[i]!
        tap.filtered += tone * (sample - tap.filtered)
        const side = d % 2
        tap.line[i] = reverb.x[side]![n]! + 0.28 * reverb.x[1 - side]![n]! + tap.filtered * decay
        l += sample * (side ? -0.13 : 0.38)
        r += sample * (side ? 0.38 : 0.11)
      }
      reverb.x[0][n] = l
      reverb.x[1][n] = r
    }
    reverb.run()
    this.parallel.process(this.crush, parallel.x[0], parallel.x[1], parallel.tmp[0], parallel.tmp[1])
    parallel.x[0].set(parallel.tmp[0])
    parallel.x[1].set(parallel.tmp[1])
    parallel.run()
  }

  private sum(reverb: Strip, parallel: Strip, out: Strip) {
    const c = this.cfg
    const mode = c.solo
    const w = this.mods
    for (let n = 0; n < BLOCK; n++) {
      w.v += (this.motor * c.rate) / RATE
      const step = Math.floor(w.v)
      w.pick = ((step % 4) + 4) % 4
      w.phase = w.v - step
      w.choose += 0.005 * ((c.mods && c.selector && mode !== 1 && mode !== 2 ? 0.93 : 0) - w.choose)
      this.dryGain += 0.006 * ((mode === 0 || mode === 3 ? 1 : 0) - this.dryGain)
      this.roomGain += 0.006 * ((mode === 0 || mode === 1 ? 1 : 0) - this.roomGain)
      this.parallelGain += 0.006 * ((mode === 0 || mode === 2 ? 1 : 0) - this.parallelGain)
      // Match the parallel limiter's lookahead on both other paths.
      for (let k = 0; k < 2; k++) {
        const line = this.align[k]!
        const i = (this.frame + n) % line.length
        const delayed = line[i]!
        const dry = out.x[k]![n]!
        const selected = w.choose > 1e-7 ? w.add(this.tr, k, n, dry) : dry
        line[i] = selected * this.dryGain + reverb.x[k]![n]! * this.roomGain
        out.x[k]![n] = delayed + parallel.x[k]![n]! * this.parallelGain
      }
    }
    out.run()
    w.process(c, out.x)
  }

  private measure(left: Float32Array, right: Float32Array) {
    for (let k = 0; k < 2; k++) {
      const samples = k ? right : left
      const ring = this.levels[k]!
      let power = this.power[k]!,
        peak = this.peaks[k]!,
        i = this.frame % rmsFrames
      for (let n = 0; n < BLOCK; n++) {
        const value = samples[n]!
        peak = Math.max(peak, Math.abs(value))
        power -= ring[i]!
        ring[i] = value * value
        power += ring[i]!
        if (++i === rmsFrames) i = 0
      }
      this.power[k] = power
      this.peaks[k] = peak
    }
    this.metered += BLOCK
    if (this.metered < RATE / 35) return
    this.metered = 0
    const meter = this.limiter.meter
    this.post({
      turn: this.turn,
      t: this.t / RATE,
      v: this.motor,
      lag: this.offsets.map(h => (h.frames * 1000) / RATE),
      picked: this.mods.pick,
      rms: this.power.map(x => Math.sqrt(Math.max(0, x) / rmsFrames)),
      peak: this.peaks.slice(),
      tp: Math.max(meter.left, meter.right),
      bar: this.tr.map((s, i) => (i < 4 ? Math.sqrt(Math.max(0, s.energy) / s.hist.length) : s.max)),
      gr: this.tr.map(s => s.reduction),
      limit: meter.reduction,
      parallel: this.parallel.meter.reduction,
    })
    this.peaks.fill(0)
    for (const strip of this.tr) strip.max = 0
  }

  process(left: Float32Array, right: Float32Array) {
    // Let the motor, room and limiter decay through the maximum tail.
    // An idle desk should not keep running seven strips on the audio thread.
    if (this.running || this.cfg.hand !== null) this.resting = 0
    else this.resting += BLOCK
    if (!this.data.length || !this.bank || this.resting > RATE * 10) {
      left.fill(0)
      right.fill(0)
      return
    }
    const reverb = this.tr[4]!,
      parallel = this.tr[5]!,
      out = this.tr[6]!
    this.play()
    this.sends(reverb, parallel, out)
    this.returns(reverb, parallel)
    this.sum(reverb, parallel, out)
    this.limiter.process(protection, out.x[0], out.x[1], left, right)
    this.measure(left, right)
    this.frame += BLOCK
  }
}

/** Run the playback engine from the start, without touching the live transport.
 * The export window owns cancellation and discards the samples after encoding. */
export async function renderFour(
  data: Float32Array[],
  bank: FourStrip[],
  cfg: FourConfig,
  signal: AbortSignal,
  progress: (fraction: number) => void,
) {
  signal.throwIfAborted()
  const length = data[0]?.length
  if (!length || data.length !== 4 || data.some(track => track.length !== length))
    throw new Error('No tape to export.')
  if (!Number.isFinite(cfg.speed) || cfg.speed < 0.25 || cfg.speed > 2)
    throw new RangeError('Invalid tape speed.')
  let ended = false
  const engine = new FourEngine(message => {
    if ('end' in message) ended = true
  })
  // A tape edit or fader move during export belongs to the next file.
  engine.command(
    structuredClone({
      data,
      bank,
      cfg: { ...cfg, hand: null, tension: 1, solo: 0 },
      run: true,
    }),
  )
  const pages = []
  const pageFrames = BLOCK * 512
  let frames = 0,
    quiet = 0,
    tail = 0
  let yieldAt = performance.now() + 12
  // Let limiters and room reflections decay after the last tape frame.
  while (!ended || (quiet < RATE / 2 && tail < RATE * 10)) {
    const offset = frames % pageFrames
    if (!offset) pages.push(stereo(pageFrames))
    const page = pages[pages.length - 1]!
    const left = page[0].subarray(offset, offset + BLOCK)
    const right = page[1].subarray(offset, offset + BLOCK)
    engine.process(left, right)
    frames += BLOCK
    if (ended) {
      tail += BLOCK
      for (let i = 0; i < BLOCK; i++)
        quiet = Math.max(Math.abs(left[i]!), Math.abs(right[i]!)) < 0.0001 ? quiet + 1 : 0
    }
    if (performance.now() >= yieldAt) {
      progress(ended ? 1 : Math.min(1, engine.t / engine.endFrame))
      await yieldToPage()
      signal.throwIfAborted()
      yieldAt = performance.now() + 12
    }
  }
  const buffer = new AudioBuffer({
    numberOfChannels: 2,
    sampleRate: RATE,
    length: Math.max(frames - tail + BLOCK, frames - quiet),
  })
  for (let k = 0; k < 2; k++) {
    const out = buffer.getChannelData(k)
    for (let i = 0; i * pageFrames < out.length; i++)
      out.set(pages[i]![k]!.subarray(0, out.length - i * pageFrames), i * pageFrames)
  }
  return buffer
}
