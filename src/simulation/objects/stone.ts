/**
 * Skipping stones: their shapes and colors, how well each one skips, and what
 * a stone takes along when it is thrown.
 */
import type { Settings } from '../settings/settings'

// The mesh numbers select profiles in solidVS. Keep names in saved scenes so
// reordering the picker will never change stones that are already in flight.
export const stoneProfiles = {
  Pebble: { mesh: 0, half: 0.37, lift: 1, hint: 'A smooth river stone with a balanced bounce.' },
  Disc: { mesh: 1, half: 0.16, lift: 1.24, hint: 'A thin, broad face skips at lower speeds.' },
  Oval: { mesh: 2, half: 0.32, lift: 1.08, hint: 'A long, flat stone with a little extra lift.' },
  Wedge: { mesh: 3, half: 0.41, lift: 0.87, hint: 'A tapered point needs a faster throw.' },
  Tile: { mesh: 4, half: 0.24, lift: 1.15, hint: 'Wide, square shoulders help it skim.' },
  Cobble: { mesh: 5, half: 0.78, lift: 0.63, hint: 'A round, heavy stone needs speed and a low release.' },
} as const

// Packed sRGB travels losslessly in a single f32. Zero keeps the original
// scanned rock material, including its natural mineral vein.
export const stoneTints = {
  Natural: 0,
  Obsidian: 0x424956,
  Quartz: 0xf7f1dd,
  Amber: 0xfdb54d,
  Jasper: 0xe76356,
  Jade: 0x46cf9d,
  Lapis: 0x569ff5,
  Amethyst: 0xb58afa,
} as const
export type StoneShape = keyof typeof stoneProfiles
export type StoneColor = keyof typeof stoneTints
export const stoneShapes = Object.keys(stoneProfiles) as StoneShape[]
export const stoneColors = Object.keys(stoneTints) as StoneColor[]
export const stoneDefaults = {
  skipShape: 'Pebble' as StoneShape,
  skipColor: 'Natural' as StoneColor,
  skipEnglish: 0,
}

/** The slider that settings.ts shows. A stone in a file has the same range. */
export const spinDial = ['Stone spin', 0, 60, 1, 'rev/s'] as const

export type Stone = Pick<Settings, 'skipShape' | 'skipColor' | 'skipEnglish' | 'spin'>

export function stoneAtRelease({ skipShape, skipColor, skipEnglish, spin }: Stone): Stone {
  return { skipShape, skipColor, skipEnglish, spin }
}

export function skipLift(stone: Stone, speed: number, density: number) {
  return speed * (0.28 + 0.006 * stone.spin) * Math.sqrt(density / 997) * stoneProfiles[stone.skipShape].lift
}

export function skipSpin(stone: Stone) {
  return 2 * Math.PI * stone.spin * (stone.skipEnglish < 0 ? -1 : 1)
}

// Model a glancing water contact as a turn of the horizontal velocity.
// Rim speed limits the sideways impulse. No spin means no steering.
export function skipTurn(stone: Stone, radius: number, speed: number) {
  const rim = 2 * Math.PI * radius * stone.spin
  return rim ? (18 * (stone.skipEnglish / 100) * rim) / (speed + rim) : 0
}
