// Sum powers, never samples. A wide room can put the same reflection in
// opposite polarity on its two outputs. For the spectral probes run one
// constant-Q bandpass per ear, using the actual clock of the room.
export function roomPower({ l, r }, rate, hz = 0) {
  if (l.length !== r.length) throw Error('Unequal room channels')
  const power = new Float64Array(l.length)
  if (!hz) {
    for (let i = 0; i < l.length; i++) power[i] = l[i] ** 2 + r[i] ** 2
    return power
  }
  if (!(hz > 0 && hz < rate / 2)) throw RangeError('Invalid room band')
  const angle = 2 * Math.PI * hz / rate
  const alpha = Math.sin(angle) / (2 * Math.SQRT2)
  const b = alpha / (1 + alpha), a1 = -2 * Math.cos(angle) / (1 + alpha), a2 = (1 - alpha) / (1 + alpha)
  for (const ear of [l, r]) {
    let z1 = 0, z2 = 0
    for (let i = 0; i < ear.length; i++) {
      const input = b * ear[i], sample = input + z1
      z1 = z2 - a1 * sample
      z2 = -input - a2 * sample
      power[i] += sample ** 2
    }
  }
  return power
}
