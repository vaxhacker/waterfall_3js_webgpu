import type { Settings } from '../../../simulation/settings/settings'

// The same three sensor bands and two-pass optical path as slickFilm()
// in common.wgsl. Build one spectral strip only when oil is first shown.
const bands = [[640, .055], [545, .048], [453, .043]] as const
const size = 6144
let colors: Float32Array | undefined

export function spectrum() {
  if (colors) return colors
  colors = new Float32Array(size * 3)
  for (const [k, [band, sigma]] of bands.entries()) {
    for (let j = 0; j < size; j++) {
      const phase = 2 * Math.PI * (2 * j) / band
      const coherence = Math.exp(-.5 * (phase * sigma) ** 2)
      colors[j * 3 + k] = .5 - .5 * Math.cos(phase) * coherence
    }
  }
  return colors
}

export const opticalPath = (n: number, thickness: number, cosine: number) =>
  thickness * Math.sqrt(Math.max(0, n * n + cosine * cosine - 1))

export function opticalIndex(path: number) {
  return 3 * Math.max(0, Math.min(size - 1, Math.round(path)))
}

// A film sample stays visible on a selected but closed inlet, separate
// from the mixed pour. Use the oil endpoint for the preset swatches.
export function filmColor(s: Pick<Settings, 'filmNm' | 'oilShine' | 'slickBands'>, position: number, n: number) {
  const colors = spectrum()
  const i = opticalIndex(opticalPath(n, s.filmNm * Math.max(.06, 1 + s.slickBands * .62 * (position - .5)), .36 + .56 * position))
  const channel = (offset: number) =>
    Math.min(255, Math.round(255 * Math.sqrt(.034 + .49 * s.oilShine * (colors[i + offset] ?? 0))))
  return `rgb(${channel(0)} ${channel(1)} ${channel(2)})`
}
