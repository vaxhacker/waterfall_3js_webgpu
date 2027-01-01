/** A one-second sign-alternating probe for numerical tests. Keep it off the monitors. */
export function burst({ sampleRate, driveDb, frames, high, low }) {
  const edge = sampleRate / 2
  const drive = 2 ** (driveDb / 6)
  return Float32Array.from({ length: sampleRate }, (_, i) => {
    const level = i >= edge - frames && i < edge ? high : low
    return (i % 2 ? -level : level) / drive
  })
}

/** Compare time-aligned mono signals in the same amplitude units. */
export function difference(model, reference) {
  if (model.length !== reference.length || !model.length)
    throw new RangeError('Expected equal nonempty takes')
  let energy = 0
  let error = 0
  let maximum = 0
  for (let i = 0; i < model.length; i++) {
    const delta = model[i] - reference[i]
    error += delta * delta
    maximum = Math.max(maximum, Math.abs(delta))
    energy += reference[i] ** 2
  }
  if (!Number.isFinite(error + energy) || energy === 0)
    throw new RangeError('Nonfinite data or silent reference')
  return { residualDb: 10 * Math.log10(error / energy), maximum }
}
