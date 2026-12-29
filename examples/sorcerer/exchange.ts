import { MapProject, type Atlas } from '@mapsimulator/sdk/model'
import { cell, check, type World } from '@sorcerersimulator/sdk/world'
import { book, type Book } from '@sorcerersimulator/sdk/project'
import { campaign, emptyFloor } from '@sorcerersimulator/sdk/generate'

/** An editable MapSimulator chart of one floor. A chart is deliberately smaller than a save game. */
export function toMap({ world: w, run: r }: Book, z = r.z) {
  const f = w.floors[z]!
  check(f.width >= 6 && f.height >= 6 && f.height <= 28, 'MapSimulator needs 6–31 columns and 6–28 rows')
  const m: Atlas = {
    kind: 'dungeon',
    columns: f.width,
    rows: f.height,
    seed: 0,
    stacking: false,
    units: [],
    cities: [],
    links: [],
    cells: [],
  }
  f.cells.forEach((c, i) => {
    const rank = r.outposts[z]![i]!
    m.cells.push({
      x: ((i % f.width) + 0.5) / f.width,
      y: (Math.floor(i / f.width) + 0.5) / f.height,
      elevation: c.kind === 'wall' ? 1 : 0,
      terrain: c.kind === 'wall' ? 'wall' : 'floor',
      region: rank ? 1 : 0,
    })
    if (rank)
      m.cities.push({
        id: 'post-' + i,
        cell: i,
        name: w.faction,
        color: '#edd482',
        population: rank * 100,
        radius: rank,
      })
    const e = c.kind === 'enemy' ? w.enemies[c.ref] : undefined
    const marker = z === 0 && i === w.start ? 'entry' : c.kind === 'relic' ? 'goal' : e ? 'foe' : ''
    if (marker)
      m.units.push({
        id: marker + '-' + i,
        cell: i,
        name: e?.name ?? (marker === 'entry' ? 'Entrance' : w.relic),
        color: e?.color ?? '#ffe790',
        symbol: e ? 'guard' : 'scout',
        speed: 1,
        strength: e?.hp ?? 0,
        route: [],
      })
  })
  const chart = new MapProject()
  chart.load(JSON.stringify(m))
  return chart.save()
}
export function fromMap(json: string, template: World = campaign()) {
  const chart = new MapProject()
  chart.load(json)
  const m = chart.state
  check(m.kind === 'dungeon' && m.columns <= 31, 'Choose a dungeon with at most 31 columns')
  check(!m.links.length, 'Remove shortcut links before importing')
  check(new Set(m.units.map(u => u.cell)).size === m.units.length, 'Separate stacked units first')
  const w = structuredClone(template),
    f = emptyFloor('Imported vault', m.columns, m.rows)
  w.floors = [f]
  w.name = 'The Cartographer’s Vault'
  w.quest = 'Find the relic on this chart.'
  f.cells = m.cells.map(t => cell(t.terrain === 'wall' ? 'wall' : 'floor'))
  const entry = m.units.find(u => u.id.startsWith('entry-')),
    goal = m.units.find(u => u.id.startsWith('goal-'))
  for (const u of m.units) {
    if (u === entry || u === goal) continue
    let k = w.enemies.findIndex(e => e.name === u.name && e.color === u.color)
    if (k < 0) {
      k = w.enemies.length
      w.enemies.push({
        ...w.enemies[0]!,
        name: u.name.slice(0, 48),
        color: u.color,
        hp: Math.min(9999, Math.max(1, Math.round(u.strength))),
      })
    }
    f.cells[u.cell] = cell('enemy', k)
  }
  w.start = entry?.cell ?? f.cells.findIndex((c, i) => c.kind === 'floor' && i !== goal?.cell)
  const end = goal?.cell ?? f.cells.findLastIndex((c, i) => c.kind === 'floor' && i !== w.start)
  check(w.start >= 0 && end >= 0, 'Leave space for an entrance and a goal')
  f.cells[end] = cell('relic')
  const b = book(w)
  for (const city of m.cities)
    b.run.outposts[0]![city.cell] = Math.max(1, Math.min(3, Math.round(city.population / 100)))
  return b
}
