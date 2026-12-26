import { html } from 'lit'
import { occupied } from '../../placement/scene'
import { cm, distance, World, type Point } from '../../placement/world'
import { automaticSite, colonies, readReef, shallowest, writeReef, type Colony } from '../../sim/placed-reef'
import type { Settings } from '../../sim/settings'
import type { Terrain } from '../../sim/terrain'
import type { LandArea } from '../deer-land'
import type { Board, Piece } from './map'

const motifs = {
  seaStars: 'M16 2l4 10 11 1-9 7 3 10-9-6-9 6 3-10-9-7 11-1Z',
  anemones: 'M4 10q5 4 5 11L8 28h16l-1-7q1-7 5-11l-7 6 2-11-6 10-2-12-3 12-5-9 4 11Z',
  seaSlugs: 'M6 22q-5-4 1-9L4 6l7 5 5-7-1 9 5-3 1 6 6-2-2 6 5 3q-13 6-24-1Z',
  sculpins: 'M2 16Q12 4 23 14L30 9v14l-7-5Q12 28 2 16ZM10 13a2 2 0 1 0 .1 0',
  crabs: 'M8 16L2 10l1-6 4 5 3-4 2 6-1 3h10l-1-4 2-5 3 4 4-5 1 6-6 6 6 6-7-2 4 8-8-6h-6l-8 6 4-8-7 2Z',
  octopus: 'M9 16a9 9 0 1 1 14 0q3 7 8 5-4 6-10 0l4 8-8-7-2 8-2-8-8 7 5-9q-6 6-9 1 6 1 8-5Z',
  shrimp: 'M3 14Q15 0 26 12Q33 25 16 26l-6 3 2-8 6 2q8-5-2-5l-5 4 1-5Z',
  shellfish: 'M4 16a12 12 0 1 1 23 6l3 5H10Z M20 15a5 5 0 1 0-5 6l1-3a2 2 0 1 1 2-3Z',
  urchins: 'M16 1l3 8 8-5-3 9 7 3-7 3 3 9-8-5-3 8-3-8-8 5 3-9-7-3 7-3-3-9 8 5Z',
}
const radius = (id: number) => colonies[id]!.width * .48 + .035
export function reefBoard(s: Settings, terrain: Terrain, selected: number, select: (id: number) => void,
  owner?: object, area?: LandArea) {
  const list = readReef(s.reefLayout)
  const active = colonies[selected]!
  const world = new World(terrain, 0, occupied(s, terrain))
  const home = automaticSite(selected, s.reefZ)
  const here = list[selected] ?? home
  const pieces: Piece[] = []
  const taken: (Point & { radius: number })[] = []
  const stocked = s[active.key] >= active.count
  colonies.forEach(({ key, count, name }, id) => {
    const loc = list[id] ?? automaticSite(id, s.reefZ)
    const live = s[key] >= count
    if (id !== selected && (live || key === active.key && count < active.count)) taken.push({ ...loc, radius: radius(id) })
    if (!live) return
    pieces.push({ ...loc, id, label: name, art: html`<svg aria-hidden="true" viewBox="0 0 32 32">
      <path stroke="#031e29" stroke-width="1.4" stroke-linejoin="round" fill-rule="evenodd"
        fill=${list[id] ? '#7cffe1' : '#ffbf8a'} d=${motifs[key]}/></svg>` })
  })
  const r = radius(selected)
  const box = { wide: r, deep: r }
  function limit(p: Point) {
    if (s.hardFloor || Math.abs(p.x) > 8 || p.z < -2 || p.z > 12 ||
      taken.some(o => distance(o, p) < o.radius + r)) return 0
    // Test the whole base against the authored pool at its normal waterline.
    return Math.max(0, Math.min(3, Math.floor((-world.floor(p, box) - .04) * 100) / 100))
  }
  const change = (p?: Colony) => {
    const next = list.slice()
    next[selected] = p
    return { reefLayout: writeReef(next) }
  }
  function valid(p: Point) {
    return limit({ x: cm(p.x), z: cm(p.z) }) >= here.depth
  }
  const start = { reefLayout: s.reefLayout, ...Object.fromEntries(colonies.map(({ key }) => [key, s[key]])) }
  const board: Board = {
    terrain, opening: s.opening, owner, pieces, selected, select, snap: 9, valid,
    area: area ?? { x: -3.78, z: s.reefZ - 3.25, across: 6.5 },
    start,
    sites: valid(home) ? [home] : [],
    maskKey: [selected, here.depth, s.hardFloor, JSON.stringify(taken), JSON.stringify(world.objects)].join(),
    resolve(point) {
      if (!valid(point)) return
      const p = { x: cm(point.x), z: cm(point.z), depth: here.depth }
      return { x: p.x, z: p.z, value: { ...start, ...change(p), [active.key]: Math.max(s[active.key], active.count) } }
    },
  }
  return { board, here, change, min: shallowest(selected), max: limit(here), stocked, manual: !!list[selected] }
}
