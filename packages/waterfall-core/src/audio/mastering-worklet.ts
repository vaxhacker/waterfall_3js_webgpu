export const masteringProcessor = 'cascade-mastering-iir'

type Biquad = readonly [number, number, number, number, number, number]

/** A fixed cascade for one ear. At 2×, filter each input and its inserted
 * zero in sequence. The host recombines the resulting phases with the
 * same halfband filters as the native path. Only the final outputs are
 * rounded to float32, even between narrow, high-gain sections. */
function channel(sections: readonly Biquad[], doubled: boolean) {
  const stages = sections.map(([b0, b1, b2, , a1, a2]) => ({ b0, b1, b2, a1, a2, u: 0, v: 0 }))
  const capacity = 128
  const block = new Float64Array(capacity * (doubled ? 2 : 1))
  let ringing = false
  function filter(length: number) {
    // Transposed direct form II. Keep each section's coefficients and
    // two delay registers local across a whole run of samples.
    // Cascade two sections per pass. Their independent delay registers
    // let the second section use the first result without a buffer round trip.
    for (let i = 0; i < stages.length; i += 2) {
      const first = stages[i]!, second = stages[i + 1]
      const { b0, b1, b2, a1, a2 } = first
      let { u, v } = first
      if (second) {
        const { b0: d0, b1: d1, b2: d2, a1: c1, a2: c2 } = second
        let { u: p, v: q } = second
        for (let k = 0; k < length; k++) {
          const x = block[k]!
          const y = b0 * x + u
          u = b1 * x - a1 * y + v
          v = b2 * x - a2 * y
          const z = d0 * y + p
          p = d1 * y - c1 * z + q
          q = d2 * y - c2 * z
          block[k] = z
        }
        second.u = p
        second.v = q
      } else {
        for (let k = 0; k < length; k++) {
          const x = block[k]!
          const y = b0 * x + u
          u = b1 * x - a1 * y + v
          v = b2 * x - a2 * y
          block[k] = y
        }
      }
      first.u = u
      first.v = v
    }
  }
  return (input: Float32Array | undefined, even: Float32Array, odd?: Float32Array) => {
    // Connected but silent strips still receive all-zero input blocks.
    // Worklet outputs start cleared, so skip leading silence at rest.
    let start = 0
    if (!ringing) {
      if (!input) return
      while (start < input.length && input[start] === 0) start++
      if (start === input.length) return
    }
    // Larger render quanta reuse the same scratch space without waiting
    // for a block to fill or rounding between sections.
    while (start < even.length) {
      const end = Math.min(start + capacity, even.length)
      let n = 0
      for (let i = start; i < end; i++) {
        const x = input?.[i] ?? 0
        block[n++] = Number.isFinite(x) ? x : 0
        if (doubled && odd) block[n++] = 0
      }
      filter(n)
      n = 0
      for (let i = start; i < end; i++) {
        even[i] = block[n++]!
        if (doubled && odd) odd[i] = block[n++]!
      }
      start = end
    }
    // A source can end seconds before a high-Q bass filter decays.
    // Test the entire cascade, since a zero crossing can hide its energy.
    ringing = false
    for (let i = 0; i < stages.length; i++) {
      const stage = stages[i]!
      if (Math.abs(stage.u) > 1e-30 || Math.abs(stage.v) > 1e-30) {
        ringing = true
        return
      }
    }
    for (const stage of stages) {
      stage.u = 0
      stage.v = 0
    }
  }
}

export function masteringSource() {
  return `
  const channel = ${channel.toString()}
  registerProcessor('${masteringProcessor}', class extends AudioWorkletProcessor {
    constructor({processorOptions, outputChannelCount}) {
      super()
      const {sections, doubled} = processorOptions
      this.channels = Array.from({length: outputChannelCount?.[0] ?? 2}, () => channel(sections, doubled))
      this.open = true
      this.failed = false
      this.renderEnd = processorOptions.renderEnd
      this.port.onmessage = ({data}) => {
        if (data !== 'close') return
        this.open = false
        if (this.renderEnd && !this.failed) this.finish()
      }
    }
    finish() {
      this.renderEnd = 0
      this.port.postMessage('finished')
    }
    process(inputs, outputs) {
      if (!this.open) return false
      if (!this.failed) {
        try {
          for (let i = 0; i < outputs[0].length; i++) {
            this.channels[i](inputs[0]?.[i], outputs[0][i], outputs[1]?.[i])
          }
          if (this.renderEnd && currentFrame + outputs[0][0].length >= this.renderEnd) this.finish()
          return true
        } catch {
          this.failed = true
          this.port.postMessage('failed')
        }
      }
      // Overwrite even a partly written block in both ears. The host
      // already delays the even phase and applies Natural correction.
      // At 2× the other output holds the inserted zeros.
      for (let i = 0; i < outputs[0].length; i++) {
        const x = inputs[0]?.[i], y = outputs[0][i]
        for (let k = 0; k < y.length; k++) y[k] = Number.isFinite(x?.[k]) ? x[k] : 0
        outputs[1]?.[i].fill(0)
      }
      return true
    }
  })`
}
