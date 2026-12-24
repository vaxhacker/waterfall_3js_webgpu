import { landOf, type Land } from '../gpu/deer-sites'
import type { ChristmasTree } from '../gpu/christmas/shape'
import { growTree, treeSpot } from '../gpu/christmas/sites'
import { readTrees, treeHeight, treeHeights, writeTrees, type PlacedTree } from '../sim/placed-trees'
import { openFalls } from '../sim/rock-seat'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { bare, coverOf, inside, open, openingShots, type Point, type Shot } from './opening-view'

type Body = Pick<ChristmasTree, 'x' | 'y' | 'z' | 'height' | 'radius'>
/** The foot, the topper and the widest boughs on both sides. */
const outline = ({ x, y, z, height, radius }: Body): Point[] =>
  [[x, y + .08 * height, z], [x, y + 1.1 * height, z], [x - radius, y + .2 * height, z], [x + radius, y + .2 * height, z]]
/** Whether a tree stands between the viewer and a point. */
function hides({ camera: { position: eye } }: Shot, { x, y, z, height, radius }: Body, [px, py, pz]: Point) {
  const dx = px - eye.x, dz = pz - eye.z, t = ((x - eye.x) * dx + (z - eye.z) * dz) / (dx * dx + dz * dz)
  if (t <= 0 || t >= 1) return false
  const up = (eye.y + (py - eye.y) * t - y) / height
  return up > 0 && up < 1.1 && Math.hypot(eye.x + dx * t - x, eye.z + dz * t - z) < radius * Math.max(0, 1 - up) + .04 * height
}
const share = (shot: Shot, tree: Body, points: readonly Point[]) => points.filter((point) => hides(shot, tree, point)).length / points.length

/** A tree goes no higher than this up the cliffs. */
const highest = 2.4
/** The part of a wide picture that an open window leaves free, from -1 at the left. */
const free = -.06
/** A place for every 40 cm of the ground that a scene opens with. */
const places = Array.from({ length: 31 * 31 }, (_, i) => ({ x: -6.7 + .4 * (i % 31), z: -3.6 + .4 * Math.floor(i / 31) }))

/** The trees of these settings, brought to where the opening picture of the
 * scene shows them whole, on a phone and on a computer. The one in use, `upright`
 * or not, comes first. They leave the falls and each other in sight, and
 * the first one stands clear of the window. One that is too tall gets smaller. */
export function treesInView(s: Settings, terrain: Terrain, upright: boolean) {
  const land = landOf(s, terrain), cover = coverOf(s, terrain, land), water = openFalls(s)
  const [phone, wide] = openingShots(s, terrain) as [Shot, Shot], views = [{ shot: phone, weight: upright ? 3 : 1, beside: false }, { shot: wide, weight: upright ? 1 : 3, beside: true }]
  const falls = [.6, 2, 3.4, 4.8, 6.1].flatMap((y) => water(y).filter((_, i) => i % 8 === 4).map(({ x, z }): Point => [x, y, z]))
  const trees: ChristmasTree[] = []
  const slots = readTrees(s.xmasTrees).map((wish, slot) => {
    if (!wish) return null
    const most = slot ? 10 : 10 + (upright ? 1 : 3)
    let best: { placed: PlacedTree, tree: ChristmasTree } | undefined, count = 0
    for (const scale of [1, .8, .64, .5, .4]) {
      const height = treeHeight(Math.max(treeHeights[0], wish.height * scale)), body = growTree(s, slot, { height, turn: wish.turn }, 0, 0, 0, () => 0)
      for (const { x, z } of around(wish, land)) {
        const seen = worth(views, { ...body, x, y: land.ground(x, z), z }, land, cover, falls, trees, !slot)
        // It gets smaller only where the picture in use gains by it.
        if (seen <= count + (best && best.tree.height > height ? 2.5 : 0)) continue
        const spot = treeSpot(land, { ...wish, height, x, z }, trees, .3)
        if (!spot) continue
        count = seen
        best = { placed: { ...wish, height, ...spot }, tree: { ...body, ...spot, y: land.ground(spot.x, spot.z) } }
        if (count >= most) break
      }
      if (count >= most) break
    }
    if (best) trees.push(best.tree)
    return best?.placed ?? wish
  })
  return writeTrees(slots)
}

/** The places near a wish, the nearest first. Closer to the viewer a tree is
 * larger, so a step that way counts for less than one back. */
function around({ x, z }: PlacedTree, { ground }: Land) {
  const away = (place: { x: number, z: number }) => {
    const near = place.z - z
    return Math.hypot(place.x - x, near > 0 ? near / 2 : 2 * near) + Math.max(0, ground(place.x, place.z) - .8)
  }
  return places.filter((place) => ground(place.x, place.z) < highest).map((place) => ({ ...place, away: away(place) })).sort((a, b) => a.away - b.away)
}
/** What the pictures show of a tree: all of it, nothing solid in front of it,
 * and few leaves and little spray. */
function worth(views: readonly { shot: Shot, weight: number, beside: boolean }[], tree: Body, land: Land, cover: ReturnType<typeof coverOf>, falls: readonly Point[], others: readonly ChristmasTree[], first: boolean) {
  const points = outline(tree), [foot, tip] = points as [Point, Point]
  if (others.some((other) => Math.hypot(other.x - tree.x, other.z - tree.z) < .85 * (other.radius + tree.radius))) return 0
  return views.reduce((sum, { shot, weight, beside }) => {
    if (!points.every((point) => inside(shot, point)) || share(shot, tree, falls) > .1) return sum
    if (others.some((other) => share(shot, tree, outline(other)) > .3 || share(shot, other, points) > .3)) return sum
    const clear = first && beside && points.every((point) => left(shot, point) < free)
    return sum + weight * (1 + (clear ? 1 : 0) + (points.every((point) => open(shot, point, land)) ? 1 : 0) + ([foot, tip].every((point) => bare(shot, point, cover)) ? .5 : 0))
  }, 0)
}
/** Where a point is across the picture, from -1 at the left to 1. */
const left = ({ vp: { elements: e } }: Shot, [x, y, z]: Point) => (e[0] * x + e[4] * y + e[8] * z + e[12]) / (e[3] * x + e[7] * y + e[11] * z + e[15])
