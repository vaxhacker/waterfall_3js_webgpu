import { generate } from '@sorcerersimulator/sdk/generate'
import { check, number, words } from '@sorcerersimulator/sdk/world'
import type { Book } from '@sorcerersimulator/sdk/project'

export interface Colony {
  seed: number
  columns: number
  rows: number
  system: number
  planet: number
  name: string
  color: string
}
/** A receiving campaign is responsible for ownership and single-use redemption. */
export function expedition(colony: Colony) {
  const { seed, columns, rows, system, planet, name, color } = colony
  number(seed, 4294967295, -2147483648)
  number(columns, 20, 6)
  number(rows, 12, 6)
  number(system, columns * rows - 1)
  number(planet, 7)
  words(name, 80)
  check(/^#[a-f0-9]{6}$/i.test(color), 'Use a hex faction color')
  const key = [seed, columns, rows, system, planet].join('/')
  const world = generate((seed + Math.imul(system, 4903) + planet * 313 + columns * 17 + rows) >>> 0, 13, 1)
  world.name = name.slice(0, 40) + ' ruins'
  world.torch = color
  const preview = { credits: 12 + planet, ore: 3 + (system % 6), science: 4 }
  return {
    key,
    world,
    preview,
    report: (b: Book) => {
      check(
        b.run.won && JSON.stringify(b.world) === JSON.stringify(world),
        'Complete the original expedition first',
      )
      return { key, reward: { ...preview } }
    },
  }
}
