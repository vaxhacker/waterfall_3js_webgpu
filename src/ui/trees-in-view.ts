import { landOf, type Land } from '../gpu/deer-sites'
import { carriesTrain } from '../gpu/christmas/gifts'
import type { ChristmasTree } from '../gpu/christmas/shape'
import { growTree, treeSpot } from '../gpu/christmas/sites'
import type { Point } from '../sim/bent-space'
import { readTrees, treeHeight, treeHeights, writeTrees, type PlacedTree } from '../sim/placed-trees'
import { openFalls } from '../sim/rock-seat'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { bare, coverOf, inPicture, inside, open, openingShot, screens, type Screen, type Shot } from './herd-view'

type Body = Pick<ChristmasTree, 'x' | 'y' | 'z' | 'height' | 'radius'>
type Place = Pick<ChristmasTree, 'x' | 'y' | 'z'>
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
/** A place for every 20 cm of the ground that a scene opens with. Some banks are no deeper. */
const places = Array.from({ length: 61 * 61 }, (_, i) => ({ x: -6.7 + .2 * (i % 61), z: -3.6 + .2 * Math.floor(i / 61) }))
/** This far up, every tree that a picture shows whole is in it, the least and the tallest. */
const always = .08 * treeHeights[1]

/** What the picture in use counts for. All that the other one adds is less. */
const main = 10
/** So many places are tried for the toy train, this far apart, if they count at most a point less. */
const tries = 5, apart = .25
/** A place for a tree as a scene keeps it, the tree that then stands there, and what the pictures show of it. */
interface Spot { placed: PlacedTree; tree: Body; count: number }
type Value = (tree: Body, least: number) => number

/** The trees of these settings, brought to where the opening picture of the
 * scene shows them whole, on a phone and on a computer. The screen in use comes
 * first. They leave the falls and each other in sight, and the first one stands
 * clear of the window. The first one gets smaller if it is too tall for the
 * banks in the picture, and stands where most of it is seen if none shows it whole.
 * With the toy train on, ground that carries its track comes before other places as good. */
export function treesInView(s: Settings, terrain: Terrain, screen: Screen = screens.computer) {
  const land = landOf(s, terrain), cover = coverOf(s, terrain, land), water = openFalls(s)
  const [from, to] = screen.free, beside = to - from < 2
  const [shown, other] = [screen.aspect, (screen.aspect < 1 ? screens.computer : screens.phone).aspect].map((aspect) => openingShot(s, terrain, aspect)) as [Shot, Shot]
  const falls = [.6, 2, 3.4, 4.8, 6.1].flatMap((y) => water(y).filter((_, i) => i % 8 === 4).map(({ x, z }): Point => [x, y, z]))
  const banks = places.map(({ x, z }) => ({ x, y: land.ground(x, z), z })).filter(({ y }) => y < highest)
  // Where a high foot is hidden, every lower one is too.
  const seen = banks.filter(({ x, y, z }) => [shown, other].some((shot) => inside(shot, [x, y + always, z]) && open(shot, [x, y + always, z], land)))
  const trees: ChristmasTree[] = [], train = s.xmasTrain > 0 || !!s.routes.xmasTrain
  const slots = readTrees(s.xmasTrees).map((wish, slot) => {
    if (!wish) return null
    const grow = (height: number, { x, y, z }: Place) => growTree(s, slot, { height, turn: wish.turn }, x, y, z, (dx, dz) => land.ground(x + dx, z + dz) - y)
    const slender = grow(1, { x: 0, y: 0, z: 0 }).radius
    /** The tree at a place, if it is worth at least so much there. `value` may return nothing for less. */
    const stand = (value: Value, height: number, { x, y, z }: Place, least: number): Spot | undefined => {
      const body = { height, radius: slender * height }
      if (value({ ...body, x, y, z }, least) < least) return
      const firm = treeSpot(land, { ...wish, height, x, z }, trees, .3)
      if (!firm) return
      // Firm ground can be a step away, and a saved place is rounded. What counts is where the tree then stands.
      const [placed] = readTrees(writeTrees([{ ...wish, height, ...firm }])), spot = placed && treeSpot(land, placed, trees)
      if (!spot) return
      const tree = { ...body, ...spot, y: land.ground(spot.x, spot.z) }, count = value(tree, least)
      return count < least ? undefined : { placed, tree, count }
    }
    /** The nearest of the best places. A tree gets smaller only for a whole `step` more. */
    const search = (places: readonly Place[], value: Value, step: number) => {
      const near = around(wish, places)
      let best: Spot | undefined
      for (const height of smaller(wish.height)) {
        if (best && slot) break
        let least = best ? step * (Math.floor(best.count / step) + 1) : Number.MIN_VALUE
        for (const place of near) {
          const spot = stand(value, height, place, least)
          if (!spot) continue
          best = spot
          least = spot.count + .1
        }
      }
      return best && train ? withTrack(best, places, value) : best
    }
    /** Another place about as good that carries a track, the levelest ground
     * first. The first tree may be a step smaller for it. */
    const withTrack = (best: Spot, places: readonly Place[], value: Value) => {
      const carries = ({ tree }: Spot) => carriesTrain(grow(tree.height, tree), s.xmasGifts), least = best.count - 1
      if (carries(best)) return best
      for (const height of smaller(best.tree.height).slice(0, slot ? 1 : 2)) {
        const radius = slender * height, tried: Body[] = []
        const level = places.filter((place) => value({ height, radius, ...place }, least) >= least).map((place) => ({ ...place, rough: rough(land, place, radius) })).sort((a, b) => a.rough - b.rough)
        for (const place of level) {
          const spot = tried.length < tries && stand(value, height, place, least)
          if (!spot || tried.some(({ x, z }) => Math.hypot(spot.tree.x - x, spot.tree.z - z) < apart)) continue
          if (carries(spot)) return spot
          tried.push(spot.tree)
        }
      }
      return best
    }
    /** What a picture shows of a tree at most, by its place alone. */
    const most = (shot: Shot, tree: Body) => {
      const points = outline(tree)
      if (!points.every((point) => inside(shot, point)) || crowds(shot, tree, falls, trees, .1)) return 0
      return !slot && beside && shot === shown && points.every((point) => { const { x } = inPicture(shot, point); return x > from && x < to }) ? 2.5 : 1.5
    }
    /** That much, if nothing solid is in front of it. Leaves and spray before its foot or its tip count a half. */
    const worth = (shot: Shot, tree: Body, count: number) => {
      if (!count || !isWhole(shot, tree, land)) return 0
      const [foot, tip] = outline(tree) as [Point, Point]
      return bare(shot, foot, cover) && bare(shot, tip, cover) ? count : count - .5
    }
    const whole = search(seen, (tree, least) => {
      const here = most(shown, tree), there = most(other, tree)
      if (main * here + there < least) return 0
      const count = main * worth(shown, tree, here)
      return count + there < least ? 0 : count + worth(other, tree, there)
    }, main)
    const best = whole && (slot || whole.count >= main) ? whole
      : search(banks, (tree) => crowds(shown, tree, falls, trees, .35) ? 0 : glimpse(shown, tree, land), 1) ?? whole
    if (best) trees.push(grow(best.tree.height, best.tree))
    return best?.placed ?? wish
  })
  return writeTrees(slots)
}

/** How far the ground goes up and down around a tree, in meters. */
function rough({ ground }: Land, { x, y, z }: Place, radius: number) {
  const heights = [y, ...Array.from({ length: 12 }, (_, i) => ground(x + radius * Math.cos(Math.PI * i / 6), z + radius * Math.sin(Math.PI * i / 6)))]
  return Math.max(...heights) - Math.min(...heights)
}
/** The heights that a tree can take in a picture, from its own down to the least. */
function smaller(height: number) {
  const heights: number[] = [], [least] = treeHeights
  for (let next = height; next > least; next *= .8) heights.push(next === height ? height : treeHeight(next))
  return [...heights, least]
}

/** Places from the nearest to a wish on. Closer to the viewer a tree is
 * larger, so a step that way counts for less than one back. */
function around({ x, z }: PlacedTree, places: readonly Place[]) {
  const away = (place: Place) => {
    const near = place.z - z
    return Math.hypot(place.x - x, near > 0 ? near / 2 : 2 * near) + Math.max(0, place.y - .8)
  }
  return places.map((place) => ({ ...place, away: away(place) })).sort((a, b) => a.away - b.away)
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
