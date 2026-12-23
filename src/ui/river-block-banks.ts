import type { Block } from './river-block-map'
import { type Brush, brush, clamp, dice, noise, type Point, type Surface } from './plate-brush'
import { plants } from './river-block-plants'

/** Wet sand, gravel and turf along both sides of the water. */
export function* paintShore({ c, reseed, rand, choose, line, dot, clip }: Brush, { land, river, right, left }: Block, more: number) {
  reseed(656)
  clip(land)
  const ring = river.slice(0, -1)
  for (const [width, ink] of [[32, '#2832197a'], [18, '#988044'], [8, '#e0c77e']] as const) line(ring, ink, width)
  for (const [side, near] of [[right, false], [[...left].reverse(), true]] as const) {
    for (let i = 0; i < side.length; i += more < 1 ? 5 : .5) {
      const n = Math.floor(i), t = i * 4 / (side.length - 1)
      if (near && t > 2.85) break
      const p = side[n] as Point, a = side[Math.min(side.length - 1, n + 1)] as Point, b = side[Math.max(0, n - 1)] as Point
      const out = Math.atan2(a[1] - b[1], a[0] - b[0]) + (near ? .5 : -.5) * Math.PI
      const size = clamp(.17 + .28 * t), cos = Math.cos(out), sin = Math.sin(out)
      const band = 5 + noise(i * .054, near ? 2 : 1) * 4, r = rand(2, 12) * size + band
      dot(p[0] + r * cos, p[1] + r * sin, rand(4, 13) * size, choose(['#464b24c2', '#7e8731e0', '#abac4cca', '#e6d6788e']),
        rand(2, 6) * size, out - Math.PI * .5)
      for (let k = 0; k < 4; k++) {
        const s = rand(0, band + 2)
        dot(p[0] + s * cos, p[1] + s * sin, rand(.25, 1.9) * size,
          choose(['#443a23be', '#8a7544', '#fff1c1d4', '#efe6ab', '#3c4c30', '#a0885a']), rand(.21, 1.26) * size)
      }
      if (i % 100 === 99.5) yield
    }
    yield
  }
  c.restore()
}

type Sprite = { picture: ImageBitmap; height: number }
const tall = 62
/** Every tree and tuft is painted once and stamped wherever it grows. */
export class Nursery {
  readonly trees: Sprite[][] = []
  readonly bushes: Sprite[][] = []
  readonly tufts: Sprite[] = []
  constructor(readonly scale: number) {}
  private sprite(seed: number, height: number, draw: (kit: ReturnType<typeof plants>) => void) {
    const picture = new OffscreenCanvas(Math.ceil(height * 1.5 * this.scale), Math.ceil(height * 1.3 * this.scale))
    const c = picture.getContext('2d') as OffscreenCanvasRenderingContext2D
    c.setTransform(this.scale, 0, 0, this.scale, picture.width / 2, height * 1.15 * this.scale)
    c.lineCap = c.lineJoin = 'round'
    draw(plants(brush(c, seed)))
    return { picture: picture.transferToImageBitmap(), height }
  }
  *grow(more: number) {
    for (let kind = 0; kind < 8; kind++) {
      const trees: Sprite[] = [], bushes: Sprite[] = []
      this.trees.push(trees)
      this.bushes.push(bushes)
      for (let i = 0; i < 6 * more; i++) {
        const seed = 174 + kind * 31 + i * 7
        trees.push(this.sprite(seed, tall, ({ fir, crown }) => kind < 4 ? fir(0, 0, tall, kind) : crown(0, 0, tall, kind - 4)))
        yield
        if (kind > 3 && i < 3 * more) bushes.push(this.sprite(seed + 3, 24, ({ crown }) => crown(0, 0, 24, kind - 4, true)))
      }
    }
    for (let i = 0; i < 14 * more; i++) this.tufts.push(this.sprite(900 + i, 14, ({ grass }) => grass(0, 0, 14)))
  }
  stamp(c: Surface, list: readonly Sprite[] | undefined, pick: number, x: number, y: number, height: number, flip = false) {
    const sprite = list?.[Math.floor(pick * list.length)]
    if (!sprite) return
    const k = height / sprite.height, w = sprite.picture.width / this.scale * k, h = sprite.picture.height / this.scale * k
    if (!flip) return c.drawImage(sprite.picture, x - w / 2, y - height * 1.15, w, h)
    c.save(); c.translate(x, y); c.scale(-1, 1)
    c.drawImage(sprite.picture, -w / 2, -height * 1.15, w, h)
    c.restore()
  }
}

export function* paintEdge({ c, reseed, rnd, rand }: Brush, { river, right, left, hill, face, end, narrow }: Block, nursery: Nursery, front: boolean, more: number) {
  const ring = river.filter((_, i) => i % 5 === 0)
  const { boulder } = plants(brush(c, front ? 184 : 430))
  reseed(front ? 183 : 429)
  for (const [side, near] of [[right, false], [[...left].reverse(), true]] as const) {
    for (let j = 1; j < side.length - 1; j += more < 1 ? 4 : 1) {
      const t = j * 4 / (side.length - 1)
      if (near && t > 2.86) break
      const a = side[j - 1] as Point, b = side[j + 1] as Point, p = side[j] as Point
      if ((b[0] > a[0] === near) !== front) continue
      const out = Math.atan2(b[1] - a[1], b[0] - a[0]) + (near ? .5 : -.5) * Math.PI
      const size = clamp(t * .3 + .15, .24, 1.04), s = rand(4, 13) * size
      // A tight bend folds the drawn bank under the water.
      if (within(ring, p[0] + 5 * Math.cos(out), p[1] + 5 * Math.sin(out))) continue
      if (rnd() < .66) nursery.stamp(c, nursery.tufts, rnd(), p[0] + s * Math.cos(out), p[1] + s * Math.sin(out), rand(2.2, 8) * size)
      if (rnd() < .55) boulder(p[0] + rand(-2, 2), p[1] + rand(-1, 2), (rnd() < .081 ? rand(3.5, 9) : rand(.65, 3.7)) * size, rnd() < .35)
      if (j % 100 === 99) yield
    }
    yield
  }
  if (!front) return
  // Stones and grass on the brow of the cut, and along the far edge.
  reseed(596)
  for (let i = 0; i < 118; i++) {
    const p = face[Math.floor(rand(0, face.length - 1))] as Point, y = p[1] + rand(-1, 2)
    if (p[0] > end + 3) continue
    if (rnd() < .28) boulder(p[0], y, rand(1.5, 6))
    else nursery.stamp(c, nursery.tufts, rnd(), p[0], y, rand(2, 9))
  }
  for (const [x, y, r] of [[549, 240, 12], [566, 238, 9], [525, 237, 9], [narrow ? 80 : 63, 244, 7], [125, 252, 4]] as const) {
    const at = x < 200 ? hill(x, y) : [x, y] as const
    boulder(at[0], at[1], r)
  }
  for (let i = 0; i < 22; i++) nursery.stamp(c, nursery.tufts, rnd(), rand(512, 566), 237 + rand(-7, 2), rand(2, 9))
}

interface Tree { x: number; y: number; h: number; kind: number; luck: number }
/** Kinds 0 to 3 are firs and 4 to 7 are broadleaf trees. */
const wood = (() => {
  const { rnd, rand, choose } = dice(174)
  const far: Tree[] = [], near: Tree[] = []
  const plant = (group: Tree[], x: number, y: number, h: number, kind: number) => group.push({ x, y, h, kind, luck: rnd() })
  const cluster = (group: Tree[], x: number, y: number, w: number, h: number, size: number, many: number, kinds: readonly number[]) => {
    for (let i = 0; i < many; i++) {
      const v = rand(0, 2 * Math.PI), d = Math.sqrt(rnd())
      plant(group, x + Math.cos(v) * d * w, y + Math.sin(v) * d * h, size * rand(.43, 1.05), choose(kinds))
    }
  }
  for (let i = 0; i < 190; i++) plant(far, rand(172, 446), rand(66, 93), rand(6, 25), choose([0, 2, 3, 3, 1, 4, 5]))
  cluster(far, 211, 87, 46, 14, 28, 58, [0, 3, 3, 5, 7])
  cluster(far, 242, 98, 28, 12, 22, 34, [5, 7, 0, 3, 3])
  cluster(far, 181, 109, 53, 14, 25, 60, [0, 1, 2, 3, 4, 7])
  cluster(far, 151, 130, 42, 15, 35, 43, [0, 1, 1, 2, 5, 7, 7])
  cluster(far, 226, 126, 28, 11, 22, 24, [0, 4, 7])
  cluster(far, 289, 109, 27, 7, 17, 9, [5, 4, 7])
  cluster(far, 432, 94, 20, 4, 20, 15, [0, 1, 3])
  cluster(far, 465, 121, 19, 21, 31, 25, [0, 1, 3, 5, 7])
  cluster(far, 112, 169, 21, 27, 40, 36, [0, 1, 4, 7, 8 - 1])
  cluster(far, 88, 211, 24, 26, 59, 21, [0, 1, 4, 5])
  // Ground the river gives up when it bends the other way or shortens.
  cluster(far, 350, 84, 70, 14, 22, 46, [0, 3, 4, 5, 7])
  cluster(far, 410, 128, 45, 22, 30, 42, [0, 1, 3, 5, 7])
  cluster(far, 275, 142, 70, 15, 25, 40, [4, 7, 5, 0])
  cluster(near, 170, 186, 48, 24, 34, 36, [4, 7, 5, 0, 1])
  cluster(near, 205, 226, 52, 14, 28, 26, [4, 5, 7])
  for (const [x, y, h, kind] of [[149, 133, 56, 0], [135, 148, 46, 1], [168, 122, 46, 3], [232, 128, 31, 5], [203, 126, 34, 0],
    [249, 117, 25, 3], [315, 115, 16, 4]] as const) plant(far, x, y, h, kind)
  // A steep, wooded point on the inside of the lower bend.
  cluster(near, 435, 172, 34, 20, 40, 34, [0, 3, 5, 7])
  cluster(near, 473, 162, 26, 27, 52, 28, [0, 1, 1, 2, 4])
  cluster(near, 502, 190, 28, 20, 56, 35, [0, 1, 1, 2, 3, 5, 7])
  cluster(near, 532, 216, 24, 19, 39, 17, [0, 1, 4, 5, 7])
  cluster(near, 333, 197, 40, 12, 22, 24, [4, 7, 5])
  cluster(near, 423, 211, 28, 15, 38, 12, [1, 3, 4, 5, 7])
  for (const [x, y, h, kind] of [[526, 198, 79, 0], [487, 180, 84, 1], [511, 202, 70, 1], [468, 186, 63, 0], [458, 202, 84, 0],
    [447, 202, 63, 1], [434, 207, 56, 2], [391, 201, 48, 4], [360, 201, 42, 7], [375, 209, 31, 5], [263, 210, 15, 4],
    [554, 235, 56, 0], [540, 221, 68, 1], [515, 226, 69, 4], [531, 232, 42, 5]] as const) plant(near, x, y, h, kind)
  cluster(near, 480, 226, 49, 7, 24, 23, [4, 5, 7, 6])
  cluster(near, 85, 233, 26, 9, 29, 16, [4, 5, 7])
  for (const [x, y, h, kind] of [[65, 232, 58, 0], [83, 228, 76, 1], [95, 232, 49, 0], [59, 240, 31, 7], [105, 243, 22, 7],
    [98, 247, 15, 4]] as const) plant(near, x, y, h, kind)
  for (const group of [far, near]) group.sort((a, b) => a.y - b.y)
  return { far, near }
})()

function within(ring: readonly Point[], x: number, y: number) {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i] as Point, b = ring[j] as Point
    if (a[1] > y !== b[1] > y && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside
  }
  return inside
}

export function* paintTrees({ c, clip, soft, dot, rad }: Brush, { river, land, hill, narrow }: Block, nursery: Nursery, more: number) {
  const ring = river.filter((_, i) => i % 5 === 0)
  for (const group of [wood.far, wood.near]) {
    const standing = group.flatMap(tree => {
      const [x, y] = hill(tree.x, tree.y), { h, luck } = tree
      // Keep the labels and the water in view.
      if (x < (narrow ? 126 : 108) && y - h < (narrow ? 132 : 121)) return []
      if (x > 134 && x < 193 && y - h < 69) return []
      if (x < 78 && y > 160 && y < 192) return []
      if (x < 250 && y < 142 && luck < .44) return []
      if (within(ring, x, y) || within(ring, x, y + 2) || !within(land, x, y - 1)) return []
      if (h > 9 && within(ring, x, y - h * .5) && luck < (x > 420 ? .55 : .9)) return []
      return [{ ...tree, x, y }]
    })
    clip(land)
    for (const { x, y, h } of standing) {
      if (more === 1) soft(x + h * .26, y + h * .03, h * .62, h * .121, '#202a1692', .077)
      dot(x, y, h * .18, '#1c311e9c', h * .04)
    }
    c.restore()
    yield
    for (const { x, y, h, kind, luck } of standing) {
      const small = h < 16 && kind > 3
      nursery.stamp(c, (small ? nursery.bushes : nursery.trees)[kind], luck * 97 % 1, x, y, h, luck * 13 % 1 < .4 && kind > 3)
    }
    yield
    if (group === wood.near) {
      // The wood thins into bare paper behind the labels.
      const [x, y] = hill(narrow ? 57 : 38, 86)
      c.save()
      c.translate(x, y)
      c.scale(.92, .72)
      c.fillStyle = rad(0, 0, 96, [0, '#fff9e9'], [.61, '#fff9e9'], [.81, '#fff9e9cf'], [1, '#fff9e900'])
      c.fillRect(-96, -96, 192, 192)
      c.restore()
    }
    if (group === wood.far) {
      soft(254, 64, 138, 43, '#e4eabd99')
      soft(388, 61, 125, 38, '#e9e7c495')
    }
  }
}
