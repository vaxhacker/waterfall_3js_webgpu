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
/** A place for every 20 cm of the ground that a scene opens with. Some banks are no deeper. */
const places = Array.from({ length: 61 * 61 }, (_, i) => ({ x: -6.7 + .2 * (i % 61), z: -3.6 + .2 * Math.floor(i / 61) }))
/** This far up, every tree that a picture shows whole is in it, the least and the tallest. */
const always = .08 * treeHeights[1]

/** What the picture in use counts for. All that the other one adds is less. */
const main = 10

/** The trees of these settings, brought to where the opening picture of the
 * scene shows them whole, on a phone and on a computer. The one in use, `upright`
 * or not, comes first. They leave the falls and each other in sight, and the
 * first one stands clear of the window. One that is too tall for the banks in
 * the picture gets smaller, and one that no bank shows whole stands where most
 * of it is seen. */
export function treesInView(s: Settings, terrain: Terrain, upright: boolean) {
  const land = landOf(s, terrain), cover = coverOf(s, terrain, land), water = openFalls(s)
  const [phone, wide] = openingShots(s, terrain) as [Shot, Shot], [shown, other] = upright ? [phone, wide] : [wide, phone]
  const falls = [.6, 2, 3.4, 4.8, 6.1].flatMap((y) => water(y).filter((_, i) => i % 8 === 4).map(({ x, z }): Point => [x, y, z]))
  const trees: ChristmasTree[] = []
  const slots = readTrees(s.xmasTrees).map((wish, slot) => {
    if (!wish) return null
    const sizes = smaller(wish.height).map((height) => growTree(s, slot, { height, turn: wish.turn }, 0, 0, 0, () => 0)), near = around(wish, land)
    const visible = near.filter(({ x, z }) => [shown, other].some((shot) => inside(shot, [x, land.ground(x, z) + always, z])))
    /** The nearest of these places that show the most, up to `most`. A tree gets smaller only for a whole `step` more. */
    const search = (places: typeof near, value: (tree: Body) => number, most: number, step: number) => {
      let best: { placed: PlacedTree, tree: ChristmasTree, count: number } | undefined
      for (const size of sizes) {
        let least = best ? step * (Math.floor(best.count / step) + 1) : Number.MIN_VALUE
        for (const { x, z } of places) {
          if (value({ ...size, x, y: land.ground(x, z), z }) < least) continue
          const near = treeSpot(land, { ...wish, height: size.height, x, z }, trees, .3)
          if (!near) continue
          // Firm ground can be a step away, and a saved place is rounded. What counts is where the tree then stands.
          const [placed] = readTrees(writeTrees([{ ...wish, height: size.height, ...near }])), spot = placed && treeSpot(land, placed, trees)
          if (!spot) continue
          const tree = { ...size, ...spot, y: land.ground(spot.x, spot.z) }, count = value(tree)
          if (count < least) continue
          best = { placed, tree, count }
          if (count >= most) return best
          least = count + .1
        }
      }
      return best
    }
    const worth = (shot: Shot, tree: Body) => {
      if (!isWhole(shot, tree, land) || crowds(shot, tree, falls, trees, .1)) return 0
      const points = outline(tree), clear = !slot && shot === wide && points.every((point) => left(shot, point) < free)
      return 1 + (clear ? 1 : 0) + ([points[0]!, points[1]!].every((point) => bare(shot, point, cover)) ? .5 : 0)
    }
    const whole = search(visible, (tree) => main * worth(shown, tree) + worth(other, tree), (main + 1) * 1.5 + (slot ? 0 : upright ? 1 : main), main)
    const best = whole && (slot || whole.count >= main) ? whole
      : search(near, (tree) => crowds(shown, tree, falls, trees, .35) ? 0 : glimpse(shown, tree, land), 5, 1) ?? whole
    if (best) trees.push(best.tree)
    return best?.placed ?? wish
  })
  return writeTrees(slots)
}

/** The heights that a tree can take in a picture, from its own down to the least. */
function smaller(height: number) {
  const heights: number[] = [], [least] = treeHeights
  for (let next = height; next > least; next *= .8) heights.push(next === height ? height : treeHeight(next))
  return [...heights, least]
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
/** Whether a picture has all of a tree in it, and nothing solid in front. */
export const isWhole = (shot: Shot, tree: Body, land: Land) => outline(tree).every((point) => inside(shot, point) && open(shot, point, land))
/** Whether a tree hides another one or stands in it, or hides more than `most` of the falls. */
const crowds = (shot: Shot, tree: Body, falls: readonly Point[], others: readonly ChristmasTree[], most: number) => share(shot, tree, falls) > most || others.some((other) =>
  Math.hypot(other.x - tree.x, other.z - tree.z) < .85 * (other.radius + tree.radius) || share(shot, tree, outline(other)) > .3 || share(shot, other, outline(tree)) > .3)
/** How many points of a tree a picture shows, the topper and the middle always among them. */
export function glimpse(shot: Shot, tree: Body, land: Land) {
  const seen = (point: Point) => inside(shot, point) && open(shot, point, land), points = outline(tree)
  return seen(points[1]!) && seen([tree.x, tree.y + .5 * tree.height, tree.z]) ? 1 + points.filter(seen).length : 0
}
/** Where a point is across the picture, from -1 at the left to 1. */
const left = ({ vp: { elements: e } }: Shot, [x, y, z]: Point) => (e[0] * x + e[4] * y + e[8] * z + e[12]) / (e[3] * x + e[7] * y + e[11] * z + e[15])
