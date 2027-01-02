// Loaded only in the benchmark worklet. The release build uses FourEngine.sends.
import { makeBank, makeConfig } from '@waterfallmusic/sdk/four-model'

function install(deck, program, fused, check) {
  const { memory, mix, mixSteady } = new WebAssembly.Instance(program).exports
  const state = new Float64Array(memory.buffer, 7168, 24)
  const planes = Array.from({ length: 14 }, (_, i) => new Float32Array(memory.buffer, i * 512, 128))
  const share = -Math.expm1(-1 / (.002 * 48000))
  const glides = Array(8)
  function bind() {
    for (let i = 0; i < 7; i++) {
      const strip = deck.tr[i]
      strip.x[0] = planes[2 * i]
      strip.x[1] = planes[2 * i + 1]
      if (i < 4) {
        glides[2 * i] = strip.a
        glides[2 * i + 1] = strip.b
      }
    }
  }
  let calls = 0, steady = 0
  deck.sends = function () {
    if (this.tr[0].x[0] !== planes[0]) throw Error('Tape load missed its rebind')
    for (let i = 0; i < 4; i++) this.tr[i].run()
    for (let j = 0; j < 8; j++) {
      const s = glides[j], p = (j >> 1) * 6 + (j & 1)
      state[p] = s.value
      state[p + 2] = s.middle
      state[p + 4] = s.target
    }
    if (fused) {
      const used = mixSteady(share)
      if (check && used !== Number(glides.every(g => g.value === g.target && g.middle === g.target)))
        throw Error('Wrong SIMD branch at block ' + calls)
      steady += used
    } else mix(share)
    for (let j = 0; j < 8; j++) {
      const s = glides[j], p = (j >> 1) * 6 + (j & 1)
      // Glide.next returns a settled target without writing either state.
      // Retain the original zero signs if only the other send was moving.
      if (s.value !== s.target || s.middle !== s.target) {
        s.value = state[p]
        s.middle = state[p + 2]
      }
      s.heard = true
    }
    calls++
  }
  bind()
  return { bind, count: () => calls, steady: () => steady }
}

// Record both ears before the return effects or limiter can hide any
// difference. No copies or trace storage in the timed processor.
function observe(deck, blocks) {
  const sums = new Float32Array(blocks * 6 * 128)
  const glides = new Float64Array(blocks * 8 * 4)
  const sends = deck.sends
  let sum = 0, field = 0
  deck.sends = function (a, b, dry) {
    sends.call(this, a, b, dry)
    for (let j = 4; j < 7; j++) for (let ear = 0; ear < 2; ear++) {
      sums.set(this.tr[j].x[ear], sum)
      sum += 128
    }
    for (let j = 0; j < 8; j++) {
      const strip = this.tr[j >> 1], g = j % 2 ? strip.b : strip.a
      glides[field++] = g.value
      glides[field++] = g.middle
      glides[field++] = g.target
      glides[field++] = Number(g.heard)
    }
  }
  return { sums, glides, full: () => sum === sums.length && field === glides.length }
}

export function registerBenchmark(TapeProcessor) {
  class Experiment extends TapeProcessor {
    constructor(options) {
      super(options)
      const { vintage, blocks, check, program, sound, changes, fused, steady } = options.processorOptions
      this.blocks = blocks
      this.index = 0
      this.signal = [0, 0]
      this.previousEnd = 0
      this.changes = changes
      const deck = this.tape
      if (!deck) throw Error('Missing real Four engine')
      const bank = makeBank(vintage)
      // Preserve the original sends even if the strip bank later changes.
      // The same mute, fader and pan edits still occur at the same blocks.
      if (!check && steady) {
        for (const change of changes) if (change?.strip) {
          const { index, settings } = change.strip
          settings.a = bank[index].a
          settings.b = bank[index].b
        }
      }
      deck.command({ data: sound, bank, cfg: makeConfig(), run: true })
      if (program) this.kernel = install(deck, program, fused, check)
      if (check) this.trace = observe(deck, blocks)
      this.times = !check && typeof globalThis.performance?.now === 'function' ? new Float64Array(blocks) : null
    }
    process(inputs, outputs) {
      const i = this.index++, deck = this.tape
      if (i === 0) this.startFrame = currentFrame
      if (i >= this.blocks) return false
      if (this.startFrame + i * 128 !== currentFrame) throw Error('Audio clock discontinuity')
      const start = this.times ? performance.now() : 0
      const change = this.changes[i % this.changes.length]
      if (change) {
        deck.command(change)
        if (change.data) this.kernel?.bind()
      }
      if (this.trace) {
        if (i === 1) deck.tr[0].a.jump(0)
        if (i === 2) deck.tr[0].a.move(-0)
        if (i === 3) {
          const g = deck.tr[0].a
          if (!Object.is(g.value, 0) || !Object.is(g.middle, 0) || !Object.is(g.target, -0))
            throw Error('Glide lost its signed zero')
        }
        // One send crosses the snap threshold partway through this block.
        if (i === 4) deck.tr[0].a.move(1.4e-7)
        if (i === 5) {
          // At a reversal the outer value alone can equal the target.
          const g = deck.tr[0].a
          if (g.value !== 1.4e-7 || g.middle !== g.value) throw Error('Missing mid-block snap')
          g.jump(0)
          g.middle = .25
        }
      }
      const alive = super.process(inputs, outputs)
      if (!alive) return false
      if (this.times) {
        const end = performance.now()
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < this.previousEnd || end < start)
          this.times = null
        else {
          this.times[i] = end - start
          this.previousEnd = end
        }
      }
      // A running virtual sink can consume silence without any underruns.
      // Sample a stereo block every 32 calls, outside the optional DSP timer.
      if ((i & 31) === 0) {
        for (let ear = 0; ear < 2; ear++) {
          const samples = outputs[0][ear]
          let peak = this.signal[ear]
          for (let n = 0; n < samples.length; n++) peak = Math.max(peak, Math.abs(samples[n]))
          this.signal[ear] = peak
        }
      }
      if (i + 1 === this.blocks) {
        if (this.trace && !this.trace.full()) throw Error('Missing dry or send samples')
        this.port.postMessage({
          done: true, frames: currentFrame + 128 - this.startFrame, calls: this.kernel?.count() ?? 0,
          steady: this.kernel?.steady() ?? 0,
          sums: this.trace?.sums, glides: this.trace?.glides, times: this.times, signal: this.signal,
        })
      }
      return true
    }
  }
  registerProcessor('four-bench', Experiment)
}
