import {
  cell,
  number,
  neighbor,
  palettes,
  validateWorld,
  type Floor,
  type World,
  type Cell,
} from '@sorcerersimulator/sdk/world'

export function randomStream(seed: number) {
  let x = seed >>> 0
  return () => {
    x = (Math.imul(1664525, x) + 1013904223) >>> 0
    return x / 4294967296
  }
}

export function emptyFloor(name: string, width = 13, height = 13): Floor {
  number(width, 31, 5)
  number(height, 31, 5)
  return {
    name,
    width,
    height,
    light: 100,
    palette: palettes[0],
    cells: Array.from({ length: width * height }, (_, i) =>
      cell(
        i < width || i >= width * (height - 1) || i % width === 0 || i % width === width - 1
          ? 'wall'
          : 'floor',
      ),
    ),
  }
}

/** Grow a connected maze, carve shortcuts, then put the exit at maximum walking distance. */
export function labyrinth(seed: number, size = 15, depth = 0, last = true) {
  number(size, 31, 9)
  number(seed, 4294967295)
  const rng = randomStream(seed),
    f = emptyFloor('Hollow ' + (depth + 1), size, size)
  f.palette = palettes[depth % palettes.length]!
  f.cells = f.cells.map(() => cell('wall'))
  const start = size * (size - 2) + 1,
    stack = [start]
  f.cells[start] = cell(depth ? 'up' : 'floor')
  while (stack.length) {
    const i = stack.at(-1)!,
      choices: number[] = []
    for (const d of [1, -1, size, -size]) {
      const t = i + d * 2
      if (
        t > size &&
        t < size * (size - 1) &&
        t % size > 0 &&
        t % size < size - 1 &&
        Math.abs((t % size) - (i % size)) <= 2 &&
        f.cells[t]!.kind === 'wall'
      )
        choices.push(d)
    }
    if (!choices.length) {
      stack.pop()
      continue
    }
    const d = choices[Math.floor(rng() * choices.length)]!
    f.cells[i + d] = cell()
    f.cells[i + d * 2] = cell()
    stack.push(i + d * 2)
  }
  for (let i = size + 1; i < start; i++)
    if (
      i % size > 0 &&
      i % size < size - 1 &&
      rng() < 0.13 &&
      [1, -1, size, -size].some(d => f.cells[i + d]?.kind === 'floor')
    )
      f.cells[i] = cell()
  const open = [start],
    known = new Set(open)
  for (const i of open)
    for (let d = 0; d < 4; d++) {
      const j = neighbor(f, i, d)
      if (f.cells[j]?.kind === 'floor' && !known.has(j)) {
        known.add(j)
        open.push(j)
      }
    }
  f.cells[open.pop()!] = cell(last ? 'relic' : 'down')
  const features = [
    cell('event'),
    cell('enemy'),
    cell('spring'),
    cell('door'),
    cell('enemy', 1),
    cell('market'),
    cell('trap'),
    cell('cache', 2),
    cell('enemy', 2),
    cell('spring'),
  ]
  for (let i = 0; i < features.length; i++)
    f.cells[open[Math.floor(((i + 1) * open.length) / 11)]!] = features[i]!
  return { floor: f, start, facing: [0, 1].find(d => f.cells[neighbor(f, start, d)]!.kind !== 'wall') ?? 0 }
}

const legend: Record<string, Cell> = {
  '?': cell('event'),
  '@': cell('event', 1),
  '#': cell('wall'),
  '+': cell('door'),
  L: cell('lock'),
  k: cell('key'),
  w: cell('enemy'),
  m: cell('enemy', 1),
  s: cell('enemy', 2),
  b: cell('cache'),
  a: cell('cache', 1),
  t: cell('cache', 2),
  '!': cell('trap'),
  '~': cell('spring'),
  i: cell('inscription'),
  j: cell('inscription', 1),
  $: cell('market'),
  '>': cell('down'),
  '<': cell('up'),
  '*': cell('relic'),
  '.': cell(),
}
export function readPlan(name: string, rows: string[], palette: Floor['palette'] = palettes[0]) {
  const f = emptyFloor(name, rows[0]!.length, rows.length)
  f.palette = palette
  f.cells = rows.flatMap(row => {
    if (row.length !== f.width) throw Error('Uneven plan')
    return [...row].map(ch => {
      if (!Object.hasOwn(legend, ch)) throw Error('Unknown tile ' + ch)
      return { ...legend[ch]! }
    })
  })
  return f
}

export function campaign(): World {
  const first = readPlan('The Salt Cloister', [
    '###############',
    '#k..m..#..a..>#',
    '#.####.#.####.#',
    '#.i..#...#..#L#',
    '####.##+###.#.#',
    '#b...#...#..s.#',
    '#.####...#.####',
    '#...+..w...+..#',
    '#.####.?.####.#',
    '#..~.##.##.!.t#',
    '####.##.##.####',
    '#..$.........i#',
    '###############',
  ])
  const lower = readPlan(
    'Court of the Sunken King',
    [
      '###############',
      '#..~..#*#...b.#',
      '#.###.#s#.###.#',
      '#...#..+..#...#',
      '##m###...###.##',
      '#.t..#...#.$..#',
      '#.##.#.w.#.##.#',
      '#..j.+.@.+.!..#',
      '#.####...####.#',
      '#...a##.##..~.#',
      '####.##.##.####',
      '#......<......#',
      '###############',
    ],
    palettes[1],
  )
  const w: World = {
    name: 'The Drowned Crown',
    relic: 'Pearl of the Deep',
    quest:
      'Find the brass key in the northwest. Descend the eastern stair and recover the Pearl of the Deep.',
    ending: 'The tide retreats. For the first time in a hundred years, the bells ring above the sea.',
    start: 10 * 15 + 7,
    facing: 0,
    floors: [first, lower],
    torch: '#ff893b',
    hazard: 6,
    danger: 100,
    stride: 65,
    startingGold: 12,
    faction: 'The Lantern Guild',
    rival: 'The Red Armada',
    income: 4,
    pressure: 6,
    events: [
      {
        speaker: 'Mira · salt ferrier',
        line: 'Your lantern still burns. I know where the drowned court hid its brass key. What do you offer?',
        choices: [
          {
            label: 'Pay for the spare key',
            cost: 10,
            reward: 'key',
            amount: 1,
            reply: 'Take it. The locked passage is in the northeast.',
            next: -1,
          },
          {
            label: 'Ask about the old roads',
            cost: 0,
            reward: 'lore',
            amount: 5,
            reply: 'Seek the Cinderwing to the northwest. Its nest guards a key.',
            next: -1,
          },
          {
            label: 'Fly the white pennant',
            cost: 0,
            reward: 'truce',
            amount: 20,
            reply: 'My boats will keep the Armada busy for a while.',
            next: -1,
          },
        ],
      },
      {
        speaker: 'The exiled bell keeper',
        line: 'My bells are sleeping. Do you bring an offering for the court?',
        choices: [
          {
            label: 'Buy a blessing for everyone',
            reward: 'heal',
            amount: 36,
            cost: 8,
            reply: 'Even the fallen hear the bell.',
            next: -1,
          },
          {
            label: 'Salvage the old bronze',
            reward: 'gold',
            amount: 16,
            cost: 0,
            reply: 'Then let these bells stay silent.',
            next: -1,
          },
        ],
      },
    ],
    heroes: [
      { name: 'Ysra', role: 'Spellblade', hp: 36, mana: 15, might: 8, focus: 4, spell: 0 },
      { name: 'Fen', role: 'Cantor', hp: 25, mana: 22, might: 5, focus: 6, spell: 1 },
      { name: 'Oren', role: 'Revenant', hp: 30, mana: 14, might: 6, focus: 5, spell: 2 },
    ],
    enemies: [
      {
        name: 'Tide Wraith',
        shape: 'wraith',
        color: '#57ffdc',
        hp: 24,
        attack: 6,
        bounty: 12,
        armor: 1,
        behavior: 'leech',
      },
      {
        name: 'Cinderwing',
        shape: 'moth',
        color: '#ffb756',
        hp: 32,
        attack: 9,
        bounty: 18,
        armor: 2,
        behavior: 'guard',
      },
      {
        name: 'Reef Warden',
        shape: 'sentinel',
        color: '#ff5248',
        hp: 53,
        attack: 13,
        bounty: 29,
        armor: 4,
        behavior: 'berserk',
      },
    ],
    items: [
      { name: 'Saltsteel', effect: 'blade', weight: 4, bulk: 3, power: 4, price: 24 },
      { name: 'Mariner’s mail', effect: 'armor', weight: 8, bulk: 6, power: 3, price: 30 },
      { name: 'Bloodleaf', effect: 'tonic', weight: 1, bulk: 1, power: 18, price: 8 },
      { name: 'Star water', effect: 'ether', weight: 1, bulk: 1, power: 10, price: 10 },
      { name: 'Old coin', effect: 'gold', weight: 0, bulk: 0, power: 20, price: 26 },
    ],
    spells: [
      { name: 'Sun lance', effect: 'blast', power: 16, cost: 4, color: '#ffd574' },
      { name: 'Mercy', effect: 'mend', power: 14, cost: 5, color: '#81ff99' },
      { name: 'Night toll', effect: 'drain', power: 9, cost: 4, color: '#ce96ff' },
    ],
    inscriptions: [
      'The keeper left the key beyond the western moth. The eastern lock guards the stair.',
      'A knight of empty mail stands watch beneath the pearl. Steel falters against it. Light does not.',
    ],
  }
  validateWorld(w)
  return w
}
export function generate(seed: number, size = 15, levels = 2): World {
  number(levels, 12, 1)
  const w = campaign()
  const plans = Array.from({ length: levels }, (_, z) =>
    labyrinth((seed + z) >>> 0, size, z, z === levels - 1),
  )
  number(seed, 4294967295)
  w.floors = plans.map(p => p.floor)
  w.start = plans[0]!.start
  w.facing = plans[0]!.facing
  w.name = 'The Hollows · ' + seed
  w.quest = 'Find the pearl on the deepest floor. Springs restore the company.'
  validateWorld(w)
  return w
}

/** Start from empty rooms while retaining the caller's catalog definitions. */
export function blankWorld(size = 13, depth = 1, template: World = campaign()) {
  number(depth, 12, 1)
  number(size, 31, 9)
  const world = structuredClone(template)
  world.name = 'New realm'
  world.quest = 'Claim the relic on the final floor.'
  world.start = size * (size - 2) + 1
  world.facing = 0
  world.floors = Array.from({ length: depth }, (_, z) => {
    const floor = emptyFloor('Depth ' + (z + 1), size, size)
    if (z) floor.cells[world.start] = cell('up')
    floor.cells[size * 2 - 2] = cell(z === depth - 1 ? 'relic' : 'down')
    return floor
  })
  validateWorld(world)
  return world
}
