import { createTapeDeck, type TapeFrame } from '@waterfallsim/studio/audio/tape-deck'

/** Peak amplitude of a coherent tone in the final samples of a buffer.
 * Use an integer number of cycles so other harmonics cancel. Project on
 * both quadratures to make the result independent of transport delay.
 * No FFT buffers or time-domain copies are needed for a few test bins. */
export function toneAmplitude(data: Float32Array, hz: number, rate: number, count = data.length) {
  const step = 2 * Math.PI * hz / rate
  let a = 0, b = 0
  for (let i = data.length - count; i < data.length; i++) {
    a += data[i]! * Math.cos(step * i)
    b += data[i]! * Math.sin(step * i)
  }
  return 2 * Math.hypot(a, b) / count
}

/** Run on a short-lived worker with an independent processor, never on the
 * audio thread. The two levels are relative to this deck's 0 VU. Measure
 * pure tones for an integral number of cycles after an 80 ms warm-up.
 * Isolate the stationary response from stochastic and time-varying effects.
 * This is a transfer measurement, not an FFT of the user's performance. */
export function tapeProbe(s: TapeFrame, make = createTapeDeck, measure = toneAmplitude) {
  const rate = 48000, frames = 4800, window = 960
  const frequencies = [50, 100, 200, 500, 1000, 2000, 4000, 8000, 10000, 12000, 16000, 20000]
  const trace = new Float32Array(2 * frames)
  const x = new Float32Array(frames), y = new Float32Array(frames), z = new Float32Array(frames)
  const settings = { ...s, Mix: 100, Hiss: 0, Wear: 0, Asperity: 0, Wow: 0, Flutter: 0, Warble: 0, Flange: 0,
    ShellBed:0, ShellMains:0, ShellModNoise:0, ShellDrop:0, ShellWrinkle:0, ShellPrint:-80,
    ShellWow:0, ShellMotor:0, ShellFlutter:0, ShellWander:0, ShellScrape:0 }
  let distortion = 0, third = 0
  const loop: number[] = []
  const component = (hz: number) => measure(y, hz, rate, window)
  function sweep(db: number) {
    const peak = Math.SQRT2 * 10 ** ((s.Reference + db) / 20)
    return frequencies.map(hz => {
      const deck = make(rate, { trace, fixedQuality: s.Quality })
      for (let i = 0; i < frames; i++) x[i] = peak * Math.sin(i * 2 * Math.PI * hz / rate)
      deck.process(settings, x, x, y, z)
      const main = Math.max(1e-10, component(hz))
      if (hz === 1000 && !db) {
        for (let h = 2; h <= 20; h++) distortion += (component(h * hz) / main) ** 2
        third = 20 * Math.log10(Math.max(1e-9, component(3000) / main))
        for (let i = frames - 49; i < frames; i++) loop.push(trace[2 * i]!, trace[2 * i + 1]!)
      }
      return 20 * Math.log10(main / peak)
    })
  }
  const quiet = sweep(-20), nominal = sweep(0)
  return { frequencies, quiet, nominal, loop, thd: 100 * Math.sqrt(distortion), third }
}
