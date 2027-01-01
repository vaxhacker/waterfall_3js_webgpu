import assert from 'node:assert/strict'

// Keep each pulse at sample zero. A phase shift should remain visible to the test.
export function spectrumCheck(transform, rate, frames) {
  const fft = transform(frames)
  const first = Math.ceil(20 * frames / rate)
  const last = Math.floor(20000 * frames / rate)
  const hz = Array.from({ length: last - first + 1 }, (_, i) => (i + first) * rate / frames)
  const phaseError = (x, y, re, im) => Math.abs(Math.atan2(y * re - x * im, x * re + y * im)) * 180 / Math.PI

  // A one-frame delay has unit gain but rotates phase by 90 degrees at one quarter of the sample rate.
  const delay = new Float64Array(frames)
  const imaginary = new Float64Array(frames)
  delay[1] = 1
  fft(delay, imaginary)
  const k = frames / 4
  assert.ok(Math.abs(Math.hypot(delay[k], imaginary[k]) - 1) < 1e-12)
  assert.ok(Math.abs(phaseError(delay[k], imaginary[k], 1, 0) - 90) < 1e-9)

  return (samples, pulses, response, gain) => {
    const expected = response(hz)
    const worst = {}
    function record(metric, error, bin, peak) {
      if (!worst[metric] || error > worst[metric].error) {
        worst[metric] = { error, bin, hz: bin * rate / frames, peak }
      }
    }
    for (const { frame, peak } of pulses) {
      const input = Math.fround(peak)
      const real = Float64Array.from(samples.subarray(frame, frame + frames), v => v / input)
      const imag = new Float64Array(frames)
      fft(real, imag)
      for (let bin = first; bin <= last; bin++) {
        const { re, im, db } = expected[bin - first]
        const x = real[bin]
        const y = imag[bin]
        const measured = 20 * Math.log10(Math.hypot(x, y))
        assert.ok(Number.isFinite(measured + re + im + db), `Invalid response at bin ${bin}`)
        record('complex', Math.hypot(x - re, y - im), bin, peak)
        record('magnitudeDb', Math.abs(measured - db), bin, peak)
        if (db > -60) record('phaseDegrees', phaseError(x, y, re, im), bin, peak)
        if (bin === first || bin === 512 || bin === last) {
          record('spotDb', Math.abs(measured - gain(frame, hz[bin - first])), bin, peak)
        }
      }
    }
    for (const [key, limit] of Object.entries({ complex: 1e-5, magnitudeDb: 0.001, phaseDegrees: 0.02, spotDb: 1e-5 })) {
      assert.ok(worst[key]?.error < limit, `${key} exceeded ${limit} at ${JSON.stringify(worst[key])}`)
    }
    return { first, last, worst }
  }
}
