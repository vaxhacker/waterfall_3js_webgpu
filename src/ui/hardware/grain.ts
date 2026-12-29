import { grit } from '@waterfallsim/studio/ui/hardware/lathe'

export type Grain = 'brushed' | 'painted'

const tiles = new Map<string, string>()
/** Noise that joins up with itself after `period` steps. */
const wave = (seed: number, x: number, period: number, stretch: number) => {
  const p = x / stretch, i = Math.floor(p), t = p - i, whole = Math.round(period / stretch)
  const a = grit(seed + i % whole), b = grit(seed + (i + 1) % whole)
  return a + (b - a) * t * t * (3 - 2 * t)
}

/** The finest texture of a surface, one grain to a device pixel. It is light
 * and dark specks on nothing, so it works over any colour. Returns a CSS
 * background layer with its size. */
export function grain(kind: Grain, density: number) {
  const key = `${kind}/${density}`
  const known = tiles.get(key)
  if (known) return known
  const wide = kind === 'brushed' ? 512 : 128, high = 128
  const canvas = document.createElement('canvas')
  canvas.width = wide
  canvas.height = high
  const context = canvas.getContext('2d')!
  const picture = context.createImageData(wide, high)
  // On a coarse screen each speck is larger, so it has to be fainter.
  const strength = 11 + 5 * Math.min(1, density - 1)
  for (let y = 0; y < high; y++) {
    for (let x = 0; x < wide; x++) {
      const speck = kind === 'brushed'
        // Every row was scratched by its own bristles, some for longer than others.
        ? (grit(y * 7 + 3) - 0.5) * 0.7 + (wave(y * 131, x, wide, 64) - 0.5) * 0.5 + (wave(y * 617 + 9, x, wide, 16) - 0.5) * 0.7
        : (grit(y * wide + x) - 0.5) * 1.1 + (grit((y >> 1) * wide + (x >> 1) + 77777) - 0.5) * 0.7
      const at = (y * wide + x) * 4
      picture.data.fill(speck > 0 ? 255 : 0, at, at + 3)
      picture.data[at + 3] = Math.min(255, Math.round(Math.abs(speck) * strength) * 8)
    }
  }
  context.putImageData(picture, 0, 0)
  const layer = `url(${canvas.toDataURL()}) 0 0 / ${wide / density}px ${high / density}px`
  tiles.set(key, layer)
  return layer
}
