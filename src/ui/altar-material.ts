import type { AltarStone } from '@waterfallsim/studio/scene/altar'

type RGB = [number, number, number]
export const stoneColors: Record<AltarStone, RGB> = {
  Basalt: [105, 103, 118], Alabaster: [241, 219, 189],
  Malachite: [31, 157, 118], Bronze: [195, 113, 63], Obsidian: [48, 42, 71],
}

// One seamless field of inclusions in stone space. The narrow veins follow
// the folds of the wider bands. A different cut through it shows on each bed.
const tiles = new Map<AltarStone, Uint8ClampedArray>()
export function mineral(stone: AltarStone) {
  const cached = tiles.get(stone)
  if (cached) return cached
  const tile = new Uint8ClampedArray(256 * 256 * 4)
  const [r, g, b] = stoneColors[stone]
  const wave = Math.sin
  for (let i = 0; i < 256 * 256; i++) {
    const x = (i & 255) * Math.PI / 128, y = (i >> 8) * Math.PI / 128
    const hash = Math.imul(i ^ (i >> 5), 0x45d9f3b)
    const grit = Math.imul(hash ^ (hash >>> 16), 0x45d9f3b) / 2147483648
    const cloud = wave(x + y + wave(3*y - x)) + 0.5*wave(x*4 - y*3 + wave(x*6))
    const bend = 0.48*wave(7*x + 4*y + cloud*3) + 0.18*wave(14*y + 5*x + cloud*4)
    const fold = 2*x - 3*y + 2.1*cloud + bend + grit*0.06
    const band = wave(fold*3)
    const vein = Math.max(0, 1 - Math.abs(band)*3.3)
    const grain = grit*0.054 + 0.10*bend + 0.09*cloud
    let light = 1 + grain, fleck = 0
    switch (stone) {
      case 'Basalt':
        light += grit*0.085 - 0.16*vein + (grit < -0.94 ? -0.29 : 0)
        fleck = grit > 0.97 ? 38 : 0
        break
      case 'Alabaster':
        light -= 0.08 + 0.19*vein + 0.06*band
        fleck = 18*vein
        break
      case 'Malachite':
        light += 0.24*band + 0.16*wave(6*fold) + 0.31*vein - 0.11
        fleck = 24*vein
        break
      case 'Bronze':
        light += 0.12*wave(fold) + 0.08*grit
        fleck = -125*Math.max(0, cloud + bend + grit*0.34 - 1.02)
        break
      case 'Obsidian':
        light += 0.16*band + 0.37*vein
        fleck = 5*vein
        break
    }
    const k = i*4
    tile[k] = r*light + fleck
    tile[k+1] = g*light - Math.min(0,fleck)*0.17
    tile[k+2] = b*light - 0.48*fleck
    tile[k+3] = 180 + 26*grit + 18*cloud + 12*bend
  }
  tiles.set(stone, tile)
  return tile
}
