import type { Motion } from '@waterfallsim/studio/ui/study/frame-player'

// Sheet order also gives the permanent numbers printed in the stable.
export const herd = [
  ['Honey', 'Drinking at the ford'],
  ['Bandit', 'Crossing stride'],
  ['Pepper', 'Grazing on sand'],
  ['Biscuit', 'Standing alert'],
  ['Sterling', 'Dapple grey'],
  ['Rusty', 'Long stride'],
  ['Dusty', 'Head on'],
  ['Domino', 'White blaze'],
  ['Ginger', 'Wind in the mane'],
  ['Copper', 'Cheek and jaw'],
  ['Pepper', 'Eye and eyelid'],
  ['Sterling', 'Soft muzzle'],
  ['Sterling', 'Front hooves'],
  ['Bandit', 'Over the hip'],
  ['Pearl', 'Windblown grey'],
] as const

export const number = (index: number) => String(index + 1).padStart(2, '0')


const run = (from: number, length: number) => Array.from({ length }, (_, i) => from + i)
export const motion: Partial<Record<number, Motion>> = {
  0: { name: 'Drink', frames: [...run(45, 15), 59, 59, 59, ...run(45, 14).reverse()], fps: 9 },
  1: { name: 'Walk', frames: run(0, 45), fps: 20 },
  10: { name: 'Blink', frames: [...run(60, 6), 65, ...run(60, 5).reverse()], fps: 12 },
}
