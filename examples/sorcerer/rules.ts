import {
  cell,
  check,
  neighbor,
  number,
  words,
  type Cell,
  type World,
  type Item,
} from '@sorcerersimulator/sdk/world'
export const moves = [
  'forward',
  'back',
  'left',
  'right',
  'west',
  'east',
  'use',
  'attack',
  'cast',
  'next',
] as const
export type Move = (typeof moves)[number]
export interface Member {
  hp: number
  mana: number
  blade: number
  armor: number
  weapon: number
  suit: number
  belt: number
  xp: number
  rear: boolean
  spell: number
}
export interface Battle {
  enemy: number
  foe: number
  positions: number[]
  used: boolean[]
  round: number
}
export interface Run {
  battle: Battle | null
  z: number
  p: number
  d: number
  active: number
  party: Member[]
  turn: number
  gold: number
  key: boolean
  won: boolean
  ground: { z: number; p: number; item: number }[]
  bag: number[]
  discussion: number
  outposts: number[][]
  lore: number
  threat: number
  tech: number
  log: string[]
  seen: boolean[][]
  spent: boolean[][]
  wounds: number[][]
}
export const level = (m: Member) => 1 + Math.floor(m.xp / 40)
export function at(w: World, r: Run, i = r.p, z = r.z): Cell {
  const c = w.floors[z]?.cells[i]
  return !c ? cell('wall') : r.spent[z]![i] ? cell() : c
}
export function ahead(w: World, r: Run, d = r.d) {
  return neighbor(w.floors[r.z]!, r.p, d)
}
export function reveal(w: World, r: Run) {
  const f = w.floors[r.z]!,
    seen = r.seen[r.z]!
  seen[r.p] = true
  for (let d = 0; d < 4; d++) {
    let i = r.p
    for (let j = 0; j < (d === r.d ? 7 : 1); j++) {
      i = neighbor(f, i, d)
      if (i < 0) break
      seen[i] = true
      if (['door', 'wall', 'lock'].includes(at(w, r, i).kind)) break
    }
  }
}
export function start(w: World): Run {
  const matrix = <T>(v: T) => w.floors.map(f => f.cells.map(() => v))
  const r: Run = {
    battle: null,
    z: 0,
    p: w.start,
    d: w.facing,
    active: 0,
    turn: 0,
    gold: w.startingGold,
    key: false,
    won: false,
    ground: [],
    bag: w.items.map(t =>
      t.effect === 'tonic' ? 2 : t.effect === 'ether' || t.effect === 'blade' || t.effect === 'armor' ? 1 : 0,
    ),
    discussion: -1,
    outposts: matrix(0),
    lore: 0,
    threat: 0,
    tech: 0,
    log: [w.quest],
    seen: matrix(false),
    spent: matrix(false),
    wounds: matrix(0),
    party: w.heroes.map((h, i) => ({
      weapon: -1,
      suit: -1,
      belt: -1,
      rear: i > 0,
      spell: h.spell,
      hp: h.hp,
      mana: h.mana,
      blade: 0,
      armor: 0,
      xp: 0,
    })),
  }
  reveal(w, r)
  return r
}
export function validateRun(w: World, r: Run) {
  number(r.z, w.floors.length - 1)
  number(r.p, w.floors[r.z]!.cells.length - 1)
  number(r.d, 3)
  number(r.turn, 1e9)
  number(r.gold, 1e9)
  number(r.active, w.heroes.length - 1)
  check(typeof r.key === 'boolean' && typeof r.won === 'boolean', 'Invalid objective')
  check(Array.isArray(r.party) && r.party.length === w.heroes.length, 'Missing hero')
  check(Array.isArray(r.log) && r.log.length > 0 && r.log.length <= 50, 'Invalid log')
  for (const line of r.log) words(line, 600)
  r.party.forEach((m, i) => {
    number(m.hp, w.heroes[i]!.hp)
    number(m.mana, w.heroes[i]!.mana)
    number(m.xp, 1e9)
    number(m.blade)
    number(m.armor)
  })
  if (r.battle !== null) {
    const b = r.battle
    check(
      Array.isArray(b.positions) &&
        Array.isArray(b.used) &&
        b.positions.length === r.party.length &&
        b.used.length === r.party.length,
      'Invalid formation',
    )
    number(b.round, 1e9, 1)
    number(b.foe, 41)
    for (const pos of b.positions) number(pos, 41)
    check(
      b.used.every(v => typeof v === 'boolean') &&
        new Set([...b.positions, b.foe]).size === r.party.length + 1,
      'Overlapping combatants',
    )
    check(b.enemy === ahead(w, r) && at(w, r, b.enemy).kind === 'enemy', 'Encounter no longer present')
  }
  check(r.party[r.active]!.hp || !alive(r), 'Choose a living hero')
  number(r.discussion, w.events.length - 1, -1)
  number(r.lore, 1e9)
  number(r.tech, 10)
  number(r.threat, 99)
  check(Array.isArray(r.bag) && r.bag.length === w.items.length, 'Invalid inventory')
  for (const n of r.bag) number(n, 1e9)
  check(Array.isArray(r.ground) && r.ground.length <= 2048, 'Too many dropped items')
  for (const drop of r.ground) {
    number(drop.z, w.floors.length - 1)
    number(drop.p, w.floors[drop.z]!.cells.length - 1)
    number(drop.item, w.items.length - 1)
  }
  for (const m of r.party) {
    for (const slot of ['weapon', 'suit', 'belt'] as const) {
      number(m[slot], w.items.length - 1, -1)
      const t = w.items[m[slot]]
      if (t)
        check(
          slot === 'weapon'
            ? t.effect === 'blade'
            : slot === 'suit'
              ? t.effect === 'armor'
              : ['tonic', 'ether'].includes(t.effect),
          'Remove gear before changing its type',
        )
    }
    number(m.spell, w.spells.length - 1)
    check(typeof m.rear === 'boolean', 'Invalid rank')
  }
  for (const a of [r.seen, r.spent, r.wounds, r.outposts]) {
    check(Array.isArray(a) && a.length === w.floors.length, 'Missing progress')
    w.floors.forEach((f, z) => {
      const row = a[z]!
      check(Array.isArray(row) && row.length === f.cells.length, 'Incomplete progress')
      row.forEach((v, i) => {
        if (a === r.outposts) number(v as number, 3)
        else if (a === r.wounds) number(v as number, 9999)
        else check(typeof v === 'boolean', 'Invalid tile flags')
        if (a === r.spent && v)
          check(
            ['enemy', 'key', 'cache', 'door', 'lock', 'trap', 'event'].includes(f.cells[i]!.kind),
            'Invalid spent tile',
          )
      })
    })
  }
  check(!['enemy', 'wall', 'door', 'lock'].includes(at(w, r).kind), 'Clear the ground under the party')
}
export const alive = (r: Run) => r.party.some(h => h.hp > 0)
export function note(r: Run, line: string) {
  r.log.unshift(line)
  r.log.length = Math.min(50, r.log.length)
}
export function choose(r: Run, i: number) {
  number(i, r.party.length - 1)
  check(r.party[i]!.hp > 0, 'Hero is down')
  r.active = i
}
function rotate(r: Run) {
  for (let j = 1; j <= r.party.length; j++) {
    const i = (r.active + j) % r.party.length
    if (r.party[i]!.hp) {
      r.active = i
      return
    }
  }
}
function hit(w: World, r: Run, n: number, index = r.active) {
  const m = r.party[index]!,
    damage = Math.max(0, Math.round((n * w.danger) / 100) - m.armor)
  m.hp = Math.max(0, m.hp - damage)
  if (!m.hp && index === r.active) rotate(r)
  return damage
}
function item(w: World, r: Run, t: Item) {
  if (t.effect === 'gold') r.gold += t.power
  else {
    const i = w.items.indexOf(t)
    if (!fits(w, r, t)) {
      r.ground.push({ z: r.z, p: r.p, item: i })
      note(r, 'Pack full · ' + t.name + ' left here')
      return
    }
    r.bag[i] = r.bag[i]! + 1
  }
  note(r, 'Recovered ' + t.name)
}
export function useItem(w: World, r: Run, i: number) {
  const t = w.items[i],
    h = w.heroes[r.active]!,
    m = r.party[r.active]!
  check(t && r.bag[i]! > 0 && alive(r) && !r.won, 'Item unavailable')
  if (t.effect === 'blade' || t.effect === 'armor') {
    const slot = t.effect === 'blade' ? 'weapon' : 'suit'
    if (m[slot] !== -1) r.bag[m[slot]] = r.bag[m[slot]]! + 1
    m[slot] = i
    m[t.effect] = t.power
  }
  if (t.effect === 'tonic') {
    check(m.hp < h.hp, 'Already healthy')
    m.hp = Math.min(h.hp, m.hp + t.power)
  }
  if (t.effect === 'ether') {
    check(m.mana < h.mana, 'Mana already full')
    m.mana = Math.min(h.mana, m.mana + t.power)
  }
  if (t.effect === 'gold') r.gold += t.power
  r.bag[i] = r.bag[i]! - 1
  note(r, h.name + ' used ' + t.name)
}
export function buy(w: World, r: Run, i: number) {
  const t = w.items[i]
  check(t && alive(r) && !r.won && at(w, r).kind === 'market', 'Stand on a market tile to trade')
  check(r.gold >= t.price, 'More gold needed')
  check(fits(w, r, t), 'Pack full')
  r.gold -= t.price
  item(w, r, t)
}
export function target(w: World, r: Run, range = 1) {
  let i = r.p
  for (let n = 0; n < range; n++) {
    i = neighbor(w.floors[r.z]!, i, r.d)
    const c = at(w, r, i)
    if (c.kind === 'enemy') return { index: i, enemy: w.enemies[c.ref]!, distance: n + 1 }
    if (['wall', 'door', 'lock'].includes(c.kind)) break
  }
}
function fight(w: World, r: Run, cast: boolean, tactical = false) {
  const h = w.heroes[r.active]!,
    m = r.party[r.active]!,
    spell = cast ? w.spells[m.spell] : undefined
  const foe = target(w, r, spell ? 4 : 1)
  if (spell && m.mana < spell.cost) return note(r, 'Insufficient mana')
  if (!foe && spell?.effect !== 'mend')
    return note(r, spell ? 'No enemy in the next four spaces' : 'No foe within striking distance')
  if (spell) m.mana -= spell.cost
  const power =
    level(m) -
    1 +
    r.tech +
    (spell ? spell.power + h.focus : Math.ceil((h.might + m.blade) * (m.rear ? 0.5 : 1)))
  let line = ''
  if (spell?.effect === 'mend') {
    for (const [i, hero] of r.party.entries()) hero.hp = Math.min(w.heroes[i]!.hp, hero.hp + power)
    line = `${spell.name} · party heals ${power}`
  } else if (foe) {
    const { index, enemy } = foe,
      damage = Math.max(1, power - (spell ? 0 : enemy.armor))
    const wounds = r.wounds[r.z]!
    wounds[index] = wounds[index]! + damage
    if (spell?.effect === 'drain') m.hp = Math.min(h.hp, m.hp + Math.ceil(damage / 2))
    line = `${spell?.name ?? h.name} hits ${enemy.name} for ${damage}`
    if (wounds[index]! >= enemy.hp) {
      wounds[index] = 0
      r.spent[r.z]![index] = true
      r.gold += enemy.bounty
      for (const hero of r.party) hero.xp += enemy.bounty
      note(r, `${enemy.name} falls · +${enemy.bounty} gold and XP`)
      return
    }
  }
  if (!tactical && foe && foe.distance === 1) {
    const { enemy, index } = foe,
      wounds = r.wounds[r.z]!,
      taken = wounds[index]!
    const retaliation =
      enemy.behavior === 'berserk' && taken * 2 >= enemy.hp ? Math.ceil(enemy.attack * 1.5) : enemy.attack
    const front = r.party.findIndex(v => !v.rear && v.hp > 0)
    const defender = m.rear && front >= 0 ? front : r.active
    const damage = hit(w, r, retaliation, defender)
    if (enemy.behavior === 'leech') wounds[index] = Math.max(0, taken - Math.floor(damage / 3))
    line += ' · ' + w.heroes[defender]!.name + ' takes ' + damage
  }
  note(r, line)
}
function interact(w: World, r: Run, entering = false) {
  const c = at(w, r)
  switch (c.kind) {
    case 'key':
      r.key = true
      r.spent[r.z]![r.p] = true
      note(r, 'Brass key recovered · gates can now be opened')
      break
    case 'cache':
      r.spent[r.z]![r.p] = true
      item(w, r, w.items[c.ref]!)
      break
    case 'trap':
      r.spent[r.z]![r.p] = true
      note(r, `Pressure plate · ${hit(w, r, w.hazard)} damage`)
      break
    case 'spring':
      r.party.forEach((m, i) => {
        m.hp = w.heroes[i]!.hp
        m.mana = w.heroes[i]!.mana
      })
      note(r, 'Spring water restores the entire party')
      break
    case 'inscription':
      note(r, w.inscriptions[c.ref]!)
      break
    case 'event':
      r.discussion = c.ref
      r.spent[r.z]![r.p] = true
      note(r, w.events[c.ref]!.line)
      break
    case 'market':
      note(r, 'Market · trade here with the quartermaster')
      break
    case 'up':
    case 'down': {
      if (entering) {
        note(r, 'Stairway · use to travel')
        break
      }
      const z = r.z + (c.kind === 'down' ? 1 : -1),
        floor = w.floors[z]
      const dest = floor?.cells.findIndex(v => v.kind === (c.kind === 'down' ? 'up' : 'down')) ?? -1
      if (!floor || dest < 0) {
        note(r, 'No matching stair on the adjacent floor')
        break
      }
      r.z = z
      r.p = dest
      r.d = [0, 1, 2, 3].find(d => at(w, r, ahead(w, r, d)).kind !== 'wall') ?? 0
      note(r, floor.name)
      break
    }
    case 'relic':
      r.won = true
      note(r, w.relic + ' · ' + w.ending)
      break
    default:
      if (!entering) note(r, 'Only cold stone')
  }
}
/** Mutates only the supplied expedition. Movement never changes the authored plan. */
export function act(w: World, r: Run, move: Move) {
  check(moves.includes(move), 'Unknown move')
  if (r.won || !alive(r)) return
  if (r.discussion >= 0 || r.battle) return
  r.turn++
  if (r.turn % 8 === 0) season(w, r)
  const front = ahead(w, r),
    k = at(w, r, front).kind
  if (move === 'next') rotate(r)
  else if (move === 'left' || move === 'right') r.d = (r.d + (move === 'right' ? 1 : 3)) % 4
  else if (move === 'cast' || move === 'attack' || (k === 'enemy' && (move === 'forward' || move === 'use')))
    fight(w, r, move === 'cast')
  else if (
    (move === 'use' || move === 'forward') &&
    (k === 'door' || k === 'lock') &&
    !(move === 'use' && ['up', 'down'].includes(at(w, r).kind))
  ) {
    if (k === 'lock' && !r.key) note(r, 'Locked · find the brass key')
    else {
      r.spent[r.z]![front] = true
      note(r, 'The door swings open')
    }
  } else if (move === 'use') interact(w, r)
  else {
    const d = (r.d + ({ forward: 0, back: 2, west: 3, east: 1 } as Record<string, number>)[move]!) % 4
    const dest = ahead(w, r, d),
      tile = at(w, r, dest)
    if (['wall', 'door', 'lock', 'enemy'].includes(tile.kind))
      note(r, tile.kind === 'wall' ? 'Stone blocks the way' : 'Turn to face the obstacle')
    else {
      r.p = dest
      interact(w, r, true)
    }
  }
  if (!alive(r)) note(r, 'The company fell. Undo the last turn or restart the expedition.')
  reveal(w, r)
}

export function answer(w: World, r: Run, index: number) {
  const c = w.events[r.discussion]?.choices[index]
  check(c && c.cost <= r.gold, 'Choice unavailable')
  r.gold -= c.cost
  if (c.reward === 'key') r.key = true
  if (c.reward === 'gold') r.gold += c.amount
  if (c.reward === 'lore') r.lore += c.amount
  if (c.reward === 'truce') r.threat = Math.max(0, r.threat - c.amount)
  if (c.reward === 'harm') hit(w, r, c.amount)
  if (c.reward === 'heal')
    r.party.forEach((m, i) => {
      m.hp = Math.min(w.heroes[i]!.hp, m.hp + c.amount)
    })
  r.discussion = alive(r) ? c.next : -1
  note(r, c.label + ' · ' + c.reply)
}
export function holdings(r: Run) {
  return r.outposts.flat().reduce((a, b) => a + b, 0)
}
export function season(w: World, r: Run) {
  const total = holdings(r)
  r.gold += total * w.income
  r.lore += total
  r.threat += Math.max(0, w.pressure - r.tech)
  if (r.threat >= 100) {
    r.threat -= 100
    const floor = r.outposts.find(row => row.some(Boolean))
    if (floor) {
      const i = floor.findIndex(Boolean)
      floor[i] = floor[i]! - 1
      note(r, w.rival + ' raided an outpost')
    } else {
      r.gold = Math.max(0, r.gold - 10)
      note(r, w.rival + ' raided the treasury')
    }
  }
}
export const policies = ['settle', 'study', 'negotiate', 'recall'] as const
export function govern(w: World, r: Run, action: (typeof policies)[number]) {
  check(alive(r) && !r.won && !r.battle && r.discussion < 0, 'Finish the encounter first')
  if (action === 'settle') {
    const row = r.outposts[r.z]!,
      level = row[r.p]!
    check(level < 3 && at(w, r).kind === 'floor', 'Choose clear ground below rank three')
    check(r.gold >= 10, 'Need 10 gold')
    r.gold -= 10
    row[r.p] = level + 1
    const f = w.floors[r.z]!
    f.cells.forEach((_, i) => {
      if (
        Math.abs((i % f.width) - (r.p % f.width)) <= 2 &&
        Math.abs(Math.floor(i / f.width) - Math.floor(r.p / f.width)) <= 2
      )
        r.seen[r.z]![i] = true
    })
    note(r, 'Outpost rank ' + (level + 1) + ' · surveyed the surrounding land')
  } else if (action === 'study') {
    check(r.lore >= 5 && r.tech < 10, 'Need 5 lore and research below 10')
    r.lore -= 5
    r.tech++
    note(r, 'Improved arms and wards')
  } else if (action === 'negotiate') {
    check(r.gold >= 5 && r.threat > 0, 'Need 5 gold and a rival threat')
    r.gold -= 5
    r.threat = Math.max(0, r.threat - 25)
    note(r, 'Ceasefire negotiated')
  } else if (action === 'recall') {
    check(r.gold >= 4, 'Need 4 gold')
    r.gold -= 4
    r.p = w.start
    r.z = 0
    r.d = w.facing
    reveal(w, r)
    note(r, 'Returned to the entrance')
  } else throw Error('Unknown policy')
}

/** Seven files and six ranks. Each living hero spends one action before the enemy moves. */
export function deploy(w: World, r: Run) {
  const t = target(w, r)
  check(t && alive(r) && !r.battle && r.discussion < 0 && !r.won, 'Face an adjacent creature to deploy')
  r.battle = {
    enemy: t.index,
    foe: 10,
    positions: r.party.map((m, i) => (m.rear ? 35 : 28) + [3, 2, 4, 1, 5, 6][i]!),
    used: r.party.map(() => false),
    round: 1,
  }
}
export function distance(a: number, b: number) {
  return Math.abs((a % 7) - (b % 7)) + Math.abs(Math.floor(a / 7) - Math.floor(b / 7))
}
export function tactics(w: World, r: Run, order: 'move' | 'strike' | 'cast' | 'wait' | 'withdraw', dest = 0) {
  const b = r.battle
  check(b, 'Deploy first')
  if (order === 'withdraw') {
    r.battle = null
    act(w, r, 'back')
    return
  }
  const i = r.active,
    pos = b.positions[i]!,
    spell = w.spells[r.party[i]!.spell]!
  check(!b.used[i], 'That hero has acted')
  if (order === 'move') {
    number(dest, 41)
    check(
      distance(pos, dest) === 1 && dest !== b.foe && !b.positions.includes(dest),
      'Step into an adjacent empty square',
    )
    b.positions[i] = dest
  } else if (order === 'cast' || order === 'strike') {
    const cast = order === 'cast'
    check(!cast || r.party[i]!.mana >= spell.cost, 'Insufficient mana')
    check((cast && spell.effect === 'mend') || distance(pos, b.foe) <= (cast ? 5 : 1), 'Target out of reach')
    fight(w, r, cast, true)
    if (r.spent[r.z]![b.enemy]) {
      r.battle = null
      return
    }
  } else check(order === 'wait', 'Unknown tactical action')
  b.used[i] = true
  const ready = () => r.party.findIndex((m, j) => m.hp > 0 && !b.used[j])
  if (ready() < 0) {
    b.round++
    b.used.fill(false)
    r.turn++
    if (r.turn % 8 === 0) season(w, r)
    const e = w.enemies[at(w, r, b.enemy).ref]!
    const nearest = b.positions
      .map((p, j) => ({ p, j }))
      .filter(o => r.party[o.j]!.hp > 0)
      .sort((a, v) => distance(a.p, b.foe) - distance(v.p, b.foe))[0]!
    if (distance(nearest.p, b.foe) === 1) {
      const lost = hit(
        w,
        r,
        e.behavior === 'berserk' && r.wounds[r.z]![b.enemy]! * 2 >= e.hp
          ? Math.ceil(e.attack * 1.5)
          : e.attack,
        nearest.j,
      )
      if (e.behavior === 'leech')
        r.wounds[r.z]![b.enemy] = Math.max(0, r.wounds[r.z]![b.enemy]! - Math.floor(lost / 3))
      note(r, e.name + ' hits ' + w.heroes[nearest.j]!.name + ' for ' + lost)
    } else {
      const steps = [-1, 1, -7, 7]
        .map(d => b.foe + d)
        .filter(v => v >= 0 && v < 42 && distance(v, b.foe) === 1 && !b.positions.includes(v))
      b.foe = steps.sort((a, v) => distance(a, nearest.p) - distance(v, nearest.p))[0] ?? b.foe
    }
  }
  if (!alive(r)) {
    r.battle = null
    note(r, 'The company fell. Undo or restart.')
  } else r.active = ready()
}

export function loadout(w: World, r: Run) {
  const sum = (key: 'bulk' | 'weight') => r.bag.reduce((a, n, i) => a + n * w.items[i]![key], 0)
  return {
    weight: sum('weight'),
    bulk: sum('bulk'),
    maxWeight: 20 + w.heroes.reduce((sum, h) => sum + h.might, 0),
    maxBulk: 24,
  }
}
function fits(w: World, r: Run, item: Item) {
  const bag = loadout(w, r)
  return bag.weight + item.weight <= bag.maxWeight && bag.bulk + item.bulk <= bag.maxBulk
}
export type Transfer = 'use' | 'drop' | 'belt' | 'take' | 'weapon' | 'suit' | 'unbelt' | 'quaff'
export function transfer(w: World, r: Run, op: Transfer, i: number) {
  const m = r.party[r.active]!,
    t = w.items[i],
    market = at(w, r).kind === 'market'
  check(alive(r) && !r.won, 'Expedition ended')
  if (op === 'use') return useItem(w, r, i)
  if (op === 'take') {
    if (market) return buy(w, r, i)
    const j = r.ground.findIndex(v => v.p === r.p && v.z === r.z && v.item === i)
    check(j >= 0 && t && fits(w, r, t), 'No room or missing item')
    r.ground.splice(j, 1)
    item(w, r, t)
    return
  }
  if (op === 'weapon' || op === 'suit' || op === 'unbelt' || op === 'quaff') {
    const slot = op === 'unbelt' || op === 'quaff' ? 'belt' : op
    const n = m[slot]
    check(n >= 0 && (op === 'quaff' || fits(w, r, w.items[n]!)), 'Empty slot or full pack')
    m[slot] = -1
    r.bag[n] = r.bag[n]! + 1
    if (slot === 'weapon') m.blade = 0
    if (slot === 'suit') m.armor = 0
    if (op === 'quaff') useItem(w, r, n)
    return
  }
  check(t && r.bag[i]! > 0, 'Item unavailable')
  if (op === 'belt') {
    check(t.effect === 'tonic' || t.effect === 'ether', 'Only vials fit the belt')
    if (m.belt >= 0) r.bag[m.belt] = r.bag[m.belt]! + 1
    m.belt = i
  } else if (market) r.gold += Math.floor(t.price / 2)
  else r.ground.push({ z: r.z, p: r.p, item: i })
  r.bag[i] = r.bag[i]! - 1
}
