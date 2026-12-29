// 20 Hz to 20 kHz spans three decades. 720 equal steps give 240 per decade, with
// both endpoints included. The centre sits at √(20 × 20000) ≈ 632.46 Hz.
export const plotFrequencies = Object.freeze(Array.from({ length: 721 }, (_, i) => 20 * 1000 ** (i / 720)))

export const plotX = (hz: number) => 4 + (92 * Math.log10(hz / 20)) / 3
export const plotY = (gain: number, span = 18) => 50 - Math.max(-span, Math.min(span, gain)) * (43.2 / span)

// The studio inserts exact band frequencies into the grid to show narrow peaks.
export function plotPoints(values: readonly number[], frequencies: readonly number[], span = 18): string {
  return values.map((gain, i) => {
    const hz = frequencies[i]
    if (hz === undefined) throw new RangeError('Missing EQ plot frequency')
    return `${plotX(hz).toFixed(2)},${plotY(gain, span).toFixed(2)}`
  }).join(' ')
}

/** SVG path data for a 0 0 100 100 viewBox. Pass eqCurve's dB values at plotFrequencies. */
export function plotCurve(values: readonly number[]): string {
  if (values.length !== plotFrequencies.length)
    throw new RangeError(`Expected ${plotFrequencies.length} EQ curve samples`)
  for (const gain of values) if (!Number.isFinite(gain)) throw new TypeError('Invalid EQ curve sample')
  // Coordinate pairs after the initial move are implicit straight line segments.
  return `M${plotPoints(values, plotFrequencies)}`
}
