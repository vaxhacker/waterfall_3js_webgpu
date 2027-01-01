import type { Settings } from '@waterfallsim/studio/scene/settings'

export type FilmStock = Settings['stock']
export type Sample = readonly [number, number, number]

// Reflectance patches for the miniature contact sheet. These are the
// inputs to stockColor, before the user's gain, grain and mixing choices.
export const filmPatches = [
  [0.15, 0.44, 0.85],
  [0.82, 0.84, 0.92],
  [0.99, 0.67, 0.2],
  [0.12, 0.22, 0.18],
  [0.35, 0.53, 0.13],
  [0.92, 0.93, 0.89],
  [0.18, 0.52, 0.68],
  [0.08, 0.1, 0.09],
  [0.81, 0.17, 0.09],
] as const satisfies readonly Sample[]

// Independent CPU reference for printed samples. The WebGPU comparison
// in tests/film-palette.mjs keeps each roll matched to its contact sheet.
export function printSample(stock: FilmStock, [r, g, b]: Sample): Sample {
  const mono = (y: number): Sample => [y, y, y]
  switch (stock) {
    case 'Neutral':
      return [r, g, b]
    case 'Kodak Portra 400':
      return [0.98 * r + 0.042, 0.92 * g + 0.045, 0.87 * b + 0.059]
    case 'Kodak Gold 200':
      return [1.04 * r ** 0.92, g, 0.96 * b ** 1.14]
    case 'Fujifilm Velvia 50': {
      const gray = -0.32 * (0.2126 * r + 0.7152 * g + 0.0722 * b)
      return [
        (gray + 1.32 * r) * 1.04 - 0.052,
        (gray + 1.32 * g) * 1.06 - 0.052,
        (gray + 1.32 * b) * 1.11 - 0.052,
      ]
    }
    case 'CineStill 800T':
      return [1.04 * r + 0.008 * (1 - r), 0.97 * g + 0.054 * (1 - g), 0.93 * b + 0.097 * (1 - b)]
    case 'Ilford HP5 Plus':
      return mono((0.31 * r + 0.59 * g + 0.1 * b) * 1.12 - 0.053)
    case 'ILFORD DELTA 400': {
      const y = 0.265 * r + 0.615 * g + 0.12 * b
      return mono(y + 0.33 * (y - 0.46) * y * (1 - y))
    }
    case 'ILFORD DELTA 3200': {
      const y = 0.32 * r + 0.56 * g + 0.12 * b
      return mono(0.035 + 0.905 * y + 0.09 * y * (1 - y))
    }
    case 'ILFORD ORTHO PLUS':
      return mono((0.012 * r + 0.625 * g + 0.363 * b) * 1.05 - 0.025)
    case 'ILFORD SFX 200': {
      const step = (x: number, d: number) => {
        const t = Math.min(1, Math.max(0, (x - 0.01) / (d - 0.01)))
        return t * t * (3 - 2 * t)
      }
      const leaf = step(g - Math.max(r, b), 0.18) * 0.92
      const y = (0.76 * r + 0.22 * g + 0.02 * b) * (1 - 0.72 * step(b - r, 0.32))
      return mono((1 - leaf) * y + leaf * 0.94)
    }
    case 'LomoChrome Purple':
    case 'LomoChrome Turquoise': {
      // For r ≥ g ≥ b, split the sample into b of grey, g−b of yellow and r−g of
      // red. These weights sum to the peak r. Pairwise minima and maxima handle
      // all six channel orders and leave grey unchanged.
      const gray = Math.min(r, g, b)
      const w = [
        Math.max(0, r - Math.max(g, b)),
        Math.max(0, g - Math.max(b, r)),
        Math.max(0, b - Math.max(r, g)),
        Math.min(r, g) - gray,
        Math.min(g, b) - gray,
        Math.min(b, r) - gray,
      ]
      const primaries: readonly Sample[] =
        stock === 'LomoChrome Purple'
          ? [
              [0.96, 0.12, 0.075],
              [0.7, 0.17, 0.86],
              [0.1, 0.7, 0.41],
              [1, 0.39, 0.68],
              [0.46, 0.72, 0.84],
              [0.86, 0.41, 0.29],
            ]
          : [
              [0.045, 0.33, 0.94],
              [0.02, 0.49, 0.28],
              [1, 0.7, 0.11],
              [0.06, 0.86, 0.84],
              [0.67, 0.78, 0.34],
              [0.56, 0.29, 0.21],
            ]
      const channel = (i: 0 | 1 | 2) => primaries.reduce((sum, c, j) => sum + c[i] * (w[j] ?? 0), gray)
      return [channel(0), channel(1), channel(2)]
    }
  }
}
