export const masteringProcessor = 'cascade-mastering-iir'

/** A fixed cascade for one ear. At 2×, filter each input and its inserted
 * zero in sequence. The host recombines the resulting phases with the
 * same halfband filters as the native path. Only the final outputs are
 * rounded to float32, even between narrow, high-gain sections. */
function channel(sections: readonly (readonly number[])[], doubled: boolean) {
  const coefficients = new Float64Array(sections.flat())
  const history = new Float64Array(sections.length * 2)
  let ringing = false
  function filter(input: number) {
    let sample = input
    // Transposed direct form II with normalized a0 = 1.
    for (let i = 0, j = 0; i < coefficients.length; i += 6, j += 2) {
      const output = coefficients[i]! * sample + history[j]!
      history[j] = coefficients[i + 1]! * sample - coefficients[i + 4]! * output + history[j + 1]!
      history[j + 1] = coefficients[i + 2]! * sample - coefficients[i + 5]! * output
      sample = output
    }
    return sample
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
    for (let i = start; i < even.length; i++) {
      const x = input?.[i] ?? 0
      even[i] = filter(Number.isFinite(x) ? x : 0)
      if (doubled && odd) odd[i] = filter(0)
    }
    // A source can end seconds before a high-Q bass filter decays.
    // Test the entire cascade, since a zero crossing can hide its energy.
    ringing = false
    for (let i = 0; i < history.length; i++) {
      if (Math.abs(history[i]!) > 1e-30) {
        ringing = true
        return
      }
    }
    history.fill(0)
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
      this.port.onmessage = ({data}) => {
        if (data === 'close') this.open = false
      }
    }
    process(inputs, outputs) {
      if (!this.open) return false
      for (let i = 0; i < outputs[0].length; i++) {
        this.channels[i](inputs[0]?.[i], outputs[0][i], outputs[1]?.[i])
      }
      return true
    }
  })`
}
