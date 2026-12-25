import type { Point, Sculpture } from './altar-sculpt'
import { chacMoolFigure, chacMoolFinishes } from './terraces'

const { shell, rain, red, jade, ochre, dark } = chacMoolFinishes
const inlay = new Map([
  [shell, 3.94],
  [dark, 5.51],
  [rain, 10.74],
  [jade, 12.84],
  [ochre, 2.84],
  [red, 6.76],
])

// Fit the terrace carving to the top face. The original seat is at 0.62,
// with the long axis running from the turned head to the sandal tips.
const seat = ([x, y, z]: Point): Point => [(x - 0.087) * 0.871, 1.68 + (y - 0.62) * 0.879, z * 0.915]

export function chacmool({ box, tri, quad }: Sculpture) {
  box([0, 1.6, 0], [1.241, 0.053, 0.586], 0.58)
  box([0, 1.666, 0], [1.265, 0.014, 0.593], 0.92)
  // Stepped turquoise fret along both edges of the low bench. The tiny
  // inlay only needs exposed faces, leaving its back in the stone.
  for (const side of [-1, 1]) {
    const at = (x: number, y: number): Point => [side * x, y, side * 0.587]
    for (let i = -7; i <= 7; i++) {
      const x = i * 0.16
      const tile = (u: number, y: number, w: number, tone: number) =>
        quad(at(x + u, y), at(x + u + w, y), at(x + u + w, y + 0.027), at(x + u, y + 0.027), tone)
      tile(-0.065, 1.581, 0.085, 12.8)
      tile(-0.02, 1.608, 0.085, 12.8)
      tile(-0.065, 1.608, 0.025, 2.8)
    }
  }
  chacMoolFigure((a, b, c, material, shade) => {
    const tone = inlay.get(material) ?? 0.8 * (typeof shade === 'number' ? shade : shade[0])
    tri(seat(a), seat(b), seat(c), tone)
  }, 74)
}
