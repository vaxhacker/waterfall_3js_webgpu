// Offline, non-streaming reference. Reconstruct every sixteenth of a
// sample with a different window from the real-time phase bank.
export function reference(width) {
  const weights = Array.from({ length: 15 }, (_, phase) => {
    const h = Float64Array.from({ length: width }, (_, i) => {
      const x = Math.PI * (i + 1 - width / 2 - (phase + 1) / 16)
      return Math.sin(x) / x * Math.cos(x / width) ** 4
    })
    const sum = h.reduce((a, b) => a + b)
    return h.map(v => v / sum)
  })
  return x => {
    let peak = x.reduce((v, y) => Math.max(v, Math.abs(y)), 0)
    for (let i = 0; i <= x.length - width; i++) {
      for (const h of weights) {
        let sum = 0
        for (let k = 0; k < width; k++) sum += h[k] * x[i + k]
        peak = Math.max(peak, Math.abs(sum))
      }
    }
    return peak
  }
}
