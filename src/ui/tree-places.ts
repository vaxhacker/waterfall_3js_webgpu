import { herdOf, landOf, type Land } from '@waterfallsim/studio/graphics/deer-sites'
import { carriesTrain } from '@waterfallsim/studio/graphics/christmas/gifts'
import { habits, type ChristmasTree } from '@waterfallsim/studio/graphics/christmas/shape'
import { growTree, treeSpot, treeClearance } from '@waterfallsim/studio/graphics/christmas/sites'
import type { Point } from '@waterfallsim/studio/scene/bent-space'
import { readTrees, treeHeight, treeHeights, writeTrees, type PlacedTree } from '@waterfallsim/studio/scene/placed-trees'
import { openFalls, seatRocks } from '@waterfallsim/studio/scene/rock-seat'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import type { Place } from '@waterfallsim/studio/ui/chosen'
import { backdropOf, bare, coverOf, fallsIn, inPicture, lightOf, openingShot, screened, screens, shapeStep, tallOf, type Cover, type Frame, type Shot } from '@waterfallsim/studio/ui/herd-view'
import { alongWalk, apart, bankTop, deerTreeGap, framed, grade, grounds, mirrored, named, placesKey, reaches, spread, type Group, type Offer, type Site, type Spot } from '@waterfallsim/studio/ui/sites'
import { hides, isWhole, outline, type Body } from '@waterfallsim/studio/ui/trees-in-view'

/** One tree of an arrangement. Its height and where it stands are in heights of
 * the first one: toward the middle of the pool, and toward the viewer. */
interface Part { tall: number, inward: number, near: number }
interface Arrangement {
  id: string
  parts: readonly Part[]
  /** So many have to be there. */
  core: number
  /** How much of the height of the picture the first one takes. */
  high: number
  /** Where the first one stands: with its mirror image in the pool, or on the edge above with the sky behind it. */
  where?: 'water' | 'edge'
  /** The second one stands on the other bank. */
  across?: boolean
}
const part = (tall = 1, inward = 0, near = 0): Part => ({ tall, inward, near })
export const arrangements: readonly Arrangement[] = [
  { id: 'One tall tree', core: 1, high: .54, parts: [part()] },
  { id: 'By the water', core: 1, high: .44, where: 'water', parts: [part()] },
  { id: 'Big and small', core: 2, high: .44, parts: [part(), part(.6, .55, .3)] },
  { id: 'Three', core: 3, high: .44, parts: [part(), part(.7, -.7, .1), part(.45, .5, .4)] },
  { id: 'Both sides', core: 2, high: .44, across: true, parts: [part(), part(.8)] },
  { id: 'Forest edge', core: 4, high: .44, parts: [part(), part(.8, -.62, .25), part(.55, .48, .3), part(.9, -2, -.4), part(.5, -1.5, .4), part(.7, -1.3, -.6)] },
  { id: 'On the edge', core: 1, high: .3, where: 'edge', parts: [part()] },
]
const enough = 50, plenty = 74
/** How far a tree of an arrangement may look for its ground, in heights of the first one, and in how many directions. */
const rings = [[0, 1], [.1, 6], [.2, 8], [.32, 10]].flatMap(([far, count]) => Array.from({ length: count! }, (_, i) => [far! * Math.sin(2 * Math.PI * (i + .3) / count!), far! * Math.cos(2 * Math.PI * (i + .3) / count!)] as const))

type Seen = ReturnType<typeof inPicture>
type Tree = Body & Spot & { placed: PlacedTree }

/** Ground occupied by deer, their walks and boulders. Height edits need
 * this even before the survey has found the first mark. */
export function treeSpace(s: Settings, terrain: Terrain) {
  const herd = s.deer ? herdOf(s, terrain).map(deer => ({ size: deer.size, tall: tallOf(deer), path: [...alongWalk(deer)] })) : []
  const rocks = seatRocks(s)
  return (tree: Body) => {
    if (rocks.some(rock => apart(rock, tree) < .6 * rock.size + .7 * tree.radius)) return 'Too close together'
    for (const { size, tall, path } of herd) {
      const gap = deerTreeGap(tree.radius, size, tall)
      if (path.some(at => apart(at, tree) < gap)) return 'Too close together'
    }
    return
  }
}

/** What the opening picture of one scene makes of a Christmas tree. */
class TreeView {
  readonly land: Land
  readonly shot: Shot
  private readonly other: Shot
  private readonly frame: Frame
  private readonly cover: Cover
  private readonly behind: ReturnType<typeof backdropOf>
  private readonly falls: readonly Point[]
  private readonly space: ReturnType<typeof treeSpace>
  readonly slender: number
  private readonly level = new Map<string, boolean>()
  constructor(readonly s: Settings, terrain: Terrain, screen: number, land: Land, cover: Cover, private readonly upright?: number) {
    this.land = land
    this.shot = openingShot(s, terrain, screen)
    this.other = openingShot(s, terrain, upright ?? (screen < screens.tablet ? screens.computer : screens.phone))
    this.frame = fallsIn(this.shot, this.land)
    this.cover = cover
    this.behind = backdropOf(this.shot, s, this.land, lightOf(s, this.land))
    const water = openFalls(s)
    this.falls = [.6, 2, 3.4, 4.8, 6.1].flatMap((y) => water(y).filter((_, i) => i % 4 === 2).map(({ x, z }): Point => [x, y, z]))
    this.space = treeSpace(s, terrain)
    this.slender = habits[s.xmasKind].wide * s.xmasWidth
  }
  get middle() { const { left, right } = this.land.splash; return (left + right) / 2 }
  /** A tree of this height at a place. */
  body({ x, z }: Place, height: number): Body { return { x, y: this.land.ground(x, z), z, height, radius: this.slender * height } }
  /** The height that takes a share of the picture there and stays inside it. */
  heightFor({ x, z }: Place, high: number) {
    const y = this.land.ground(x, z), foot = inPicture(this.shot, [x, y, z]), one = inPicture(this.shot, [x, y + 1, z])
    if (!foot.ahead || Math.abs(foot.x) > .95 || foot.y < -.95 || foot.y > .8) return 0
    const meter = (one.y - foot.y) / 2, height = Math.min(high / meter, (.93 - foot.y) / 2 / meter / 1.12, treeHeights[1])
    return height < 1.25 ? 0 : treeHeight(height)
  }
  private frameOf(tree: Body, shot = this.shot): Frame {
    const [, tip, left, right] = outline(tree).map((point) => inPicture(shot, point)) as [Seen, Seen, Seen, Seen]
    // The presents lie in front of the trunk.
    const presents = inPicture(shot, [tree.x, tree.y, tree.z + tree.radius])
    return { left: Math.min(left.x, right.x), right: Math.max(left.x, right.x), bottom: presents.y, top: tip.y }
  }
  plain(tree: Body, high: number) {
    const frame = this.frameOf(tree), tall = (frame.top - frame.bottom) / 2
    const points = framed(frame, this.frame, Math.min(grade(tall, .1, Math.min(.9 * high, .42)), grade(tall, .9, .68)))
    // A Christmas tree wants to be tall more than anything else.
    return points && points + 14 * grade(tall, .1, .85 * high) + 4 * +mirrored(this.shot, this.land, tree.x, tree.y + .6 * tree.height, tree.z)
  }
  /** Its points, about 100 for the best. Nothing where it is cut off, hidden, over an edge or before the falls. */
  count(tree: Body, high = .5) {
    const { shot, other, land } = this, { x, y, z, height } = tree, plain = this.plain(tree, high)
    if (!plain || y < land.water + treeClearance || this.space(tree)) return 0
    // An upright picture never shows half a tree.
    if (this.upright && reaches(this.frameOf(tree, other))) return 0
    if (hides(shot, tree, this.falls) > .1 || !isWhole(shot, tree, land) || screened(shot, tree, .7 * tree.radius, land)) return 0
    // Whatever lies under the boughs stays on the ground. A wall behind them does no harm, a trunk in the rock does.
    const drop = (y - Math.min(...this.around(tree, .2))) / height
    if (drop > .17 || Math.max(...this.around(tree, .07)) - y > .17 * height) return 0
    const points: Point[] = [[x, y + .12 * height, z], [x, y + .5 * height, z], [x, y + height, z]], open = points.filter((point) => bare(shot, point, this.cover)).length
    if (open < 2) return 0
    const tones = [.35, .6, .85, 1.02].map((up) => this.behind([x, y + up * height, z]).tone), tone = tones.reduce((sum, one) => sum + one) / tones.length
    return plain + 25 * grade(tone, .85, .35) + 8 * open / 3 + 12 * grade(drop, .17, .07) + (isWhole(other, tree, land) ? 6 : 0)
  }
  /** The ground in a circle around a trunk, so many heights of the tree away. */
  private around({ x, z, height }: Body, far: number) {
    return Array.from({ length: 10 }, (_, i) => this.land.ground(x + far * height * Math.cos(.628 * i), z + far * height * Math.sin(.628 * i)))
  }
  /** Whether a toy train can run around a tree. */
  carries({ x, y, z, placed }: Tree) {
    const { s, land, level } = this, key = [x, z, placed.height].join(), known = level.get(key)
    if (known !== undefined) return known
    const runs = carriesTrain(growTree(s, 0, placed, x, y, z, (dx, dz) => land.ground(x + dx, z + dz) - y), s.xmasGifts)
    level.set(key, runs)
    return runs
  }
  mirrors(tree: Body) { return [.35, .7].every((up) => mirrored(this.shot, this.land, tree.x, tree.y + up * tree.height, tree.z)) }
  against(tree: Body) { return this.behind([tree.x, tree.y + .9 * tree.height, tree.z]).what === 'sky' }
  /** Whether two trees leave each other in sight. */
  clearOf(a: Body, b: Body) { return apart(a, b) > .8 * (a.radius + b.radius) && hides(this.shot, a, outline(b)) < .3 && hides(this.shot, b, outline(a)) < .3 }
  flaw = (tree: Body, only?: 'space') => {
    const blocked = this.space(tree)
    if (blocked || only === 'space') return blocked
    if (hides(this.shot, tree, this.falls) > .12) return 'It hides the falls here'
    return isWhole(this.shot, tree, this.land) && !(this.upright && reaches(this.frameOf(tree, this.other))) ? undefined : 'Out of sight here'
  }
}

/** A tree on the ground nearest to a wish, as a scene keeps it. */
function stand(view: TreeView, wish: Place, height: number, others: readonly Tree[], high: number, reach: number): Tree | undefined {
  const firm = treeSpot(view.land, { ...wish, height, turn: 0 }, others, reach, view.land.water + treeClearance)
  if (!firm) return
  // A saved place is rounded. What counts is where the tree then stands.
  const [placed] = readTrees(writeTrees([{ ...firm, height, turn: 0 }])), spot = placed && treeSpot(view.land, placed, others, .3)
  if (!spot || apart(spot, placed) > 1e-6) return
  const tree = view.body(spot, placed.height), count = view.count(tree, high)
  return count ? { ...tree, placed, count } : undefined
}

/** Every spot where a tree stands well at this share of the picture, best first. */
function* spotsFor(view: TreeView, high: number): Generator<undefined, Tree[]> {
  const { land } = view, wishes: { at: Place, height: number, plain: number }[] = [], found: Tree[] = []
  for (const [i, at] of grounds.entries()) {
    if (i % 24 === 0) yield
    if (land.ground(at.x, at.z) < land.water + treeClearance) continue
    // A tree that would hide the falls or be cut off may still fit there smaller.
    for (let height = view.heightFor(at, high); height > 0; height = height < 1.7 ? 0 : treeHeight(.74 * height)) {
      const plain = view.plain(view.body(at, height), high)
      if (plain > 18) wishes.push({ at, height, plain })
    }
  }
  wishes.sort((a, b) => b.plain - a.plain)
  for (const { at, height } of wishes) {
    if (found.length >= 120) break
    if (found.some((other) => apart(other, at) < .32)) continue
    yield
    if (view.count(view.body(at, height), high) < enough - 5) continue
    yield
    const tree = stand(view, at, height, [], high, .15)
    if (tree && tree.count >= enough - 5) found.push(tree)
  }
  return found.sort((a, b) => b.count - a.count)
}

/** Finds ground for one tree of an arrangement around the first one. */
function* place(view: TreeView, { tall, inward, near }: Part, first: Tree, others: readonly Tree[], high: number): Generator<undefined, Tree | undefined> {
  const { position: eye } = view.shot.camera, toward = Math.atan2(eye.x - first.x, eye.z - first.z), way = first.x < view.middle ? 1 : -1, { height } = first
  const wish = { x: first.x + height * (way * inward * Math.cos(toward) + near * Math.sin(toward)), z: first.z + height * (-way * inward * Math.sin(toward) + near * Math.cos(toward)) }
  let best: Tree | undefined
  for (const [dx, dz] of rings) {
    yield
    const tree = stand(view, { x: wish.x + height * dx, z: wish.z + height * dz }, treeHeight(Math.max(treeHeights[0], tall * height)), others, high * tall, .1)
    if (!tree || tree.count <= (best?.count ?? enough) || !others.every((other) => view.clearOf(tree, other))) continue
    best = tree
    if (tree.count > plenty) break
  }
  return best
}

/** The best way to put up an arrangement in this scene, if there is any. */
function* arrange(view: TreeView, { parts, core, high, where, across }: Arrangement, spots: readonly Tree[], train: boolean): Generator<undefined, string | undefined> {
  const { middle } = view, banks = spots.filter(({ y }) => y <= bankTop)
  const fit = where === 'edge' ? spots.filter((tree) => tree.y > bankTop && view.against(tree)) : where === 'water' ? banks.filter((tree) => view.mirrors(tree)) : banks.length ? banks : spots
  let best: { text: string, count: number } | undefined
  for (const lead of spread(fit, .7, parts.length > 1 || train ? 10 : 3, middle)) {
    yield
    const runs = train && view.carries(lead)
    // Only a single tree may do without the train.
    if (train && !runs && parts.length > 1) continue
    const trees = [lead]
    if (across) {
      // Beside an arch or a gate both stand about as far from the falls.
      const over = banks.filter((tree) => tree.x < middle !== lead.x < middle).map((tree) => ({ ...tree, count: tree.count - 6 * Math.abs(Math.abs(tree.x - middle) - Math.abs(lead.x - middle)) }))
      for (const from of spread(over, .7, 3, middle)) if (trees.length < 2) {
        yield
        const tree = stand(view, from, treeHeight(Math.min(from.height, parts[1]!.tall * lead.height)), trees, high * .8, .2)
        if (tree && view.clearOf(tree, lead)) trees.push(tree)
      }
    } else for (const [i, one] of parts.entries()) if (i) {
      const tree = yield* place(view, one, lead, trees, high)
      if (tree) trees.push(tree)
      else if (i < Math.min(core, 2)) break
    }
    if (trees.length < core) continue
    const count = trees.reduce((sum, tree) => sum + tree.count, 0) / trees.length + 1.5 * trees.length + (runs ? 15 : 0)
    if (count > (best?.count ?? enough + 5)) best = { count, text: writeTrees(trees.map(({ placed }, i) => ({ ...placed, turn: 47 * i % 360 }))) }
  }
  return best?.text
}

const runs = (s: Settings) => s.xmasTrain > 0 || !!s.routes.xmasTrain
export const treesKey = (s: Settings, terrain: Terrain, screen: number) =>
  ['trees', s.xmasKind, s.xmasWidth, runs(s) && s.xmasGifts, s.deer, s.deerKind, s.deerSize, placesKey(s, terrain, screen)].join()
function* placesOn(s: Settings, terrain: Terrain, screen: number, upright?: number): Generator<Offer<ChristmasTree> | undefined, Offer<ChristmasTree>> {
  const ground = landOf(s, terrain)
  yield
  const view = new TreeView(s, terrain, screen, ground, yield* coverOf(s, terrain, ground), upright), { land, middle, flaw } = view, aside = !!upright, sized = new Map<number, Tree[]>()
  yield
  const usual = yield* spotsFor(view, .54)
  sized.set(.54, usual)
  const sites: Site[] = named(spread(usual, 1.5, 10, middle).map(({ x, y, z, count, height }) => ({ x, y, z, count, height, heading: 0 })), land)
  if (!sites.length) return { sites, groups: [], flaw, done: true, aside }
  yield { sites, groups: [], flaw, done: false, aside }
  const groups: Group[] = []
  for (const arrangement of arrangements) {
    const { high, id } = arrangement, spots = sized.get(high) ?? (yield* spotsFor(view, high))
    sized.set(high, spots)
    const text = yield* arrange(view, arrangement, spots, runs(s))
    if (text && !groups.some((group) => group.text === text)) groups.push({ id, text })
    yield { sites, groups: [...groups], flaw, done: false, aside }
  }
  // The first marked tree already fits, at the height tested for this spot.
  if (!groups.length) groups.push({ id: 'One tall tree', text: writeTrees([usual[0]!.placed]) })
  return { sites, groups, flaw, done: true, aside }
}
/** The good places for Christmas trees in a scene, and then the arrangements that fit it. */
export function* treePlaces(s: Settings, terrain: Terrain, screen: number) {
  const offer = yield* placesOn(s, terrain, screen)
  // The window may be a little wider than the shape that stands for it.
  return offer.sites.length || screen >= screens.tablet ? offer : yield* placesOn(s, terrain, screens.computer, screen + shapeStep)
}
