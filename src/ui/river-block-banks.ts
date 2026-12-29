import type { Block } from '@waterfallsim/studio/ui/river-block-map'
import { type Brush, brush, clamp, dice, mix, type Point, type Surface } from '@waterfallsim/studio/ui/plate-brush'
import { plants } from '@waterfallsim/studio/ui/river-block-plants'

/** Fixed stations keep the stones and tufts attached to the moving banks. */
export function paintShore({ c, reseed, rnd, rand, line, clip }: Brush, { land, river, right, left }: Block, nursery: Nursery) {
  clip(land)
  const ring = river.slice(0, -1)
  line(ring, '#19342085', 23)
  line(ring, '#a88b58', 12)
  line(ring, '#e2c285', 6)
  for (const side of [right, left]) {
    reseed(side === right ? 656 : 729)
    for (let j = 1; j < side.length - 1; j += 2) {
      const t = 4 * (side === right ? j : side.length - 1 - j) / (side.length - 1)
      if (side === left && t > 2.85) continue
      const a = side[j - 1] as Point, b = side[j + 1] as Point, [x, y] = side[j] as Point
      const out = Math.atan2(b[1] - a[1], b[0] - a[0]) - .5 * Math.PI
      const size = clamp(.27 + t * .28), r = rand(1, 6) * size
      nursery.stamp(c, nursery.gravel, rnd(), x + r * Math.cos(out), y + r * Math.sin(out), rand(5, 13) * size)
    }
  }
  c.restore()
}

type Sprite = { picture: ImageBitmap; height: number }
const tall = 62
/** Every tree and tuft is painted once and stamped wherever it grows. */
export class Nursery {
  readonly trees: Sprite[][] = []
  readonly bushes: Sprite[][] = []
  readonly gravel: Sprite[] = []
  constructor(readonly scale: number) {}
  private sprite(seed: number, height: number, draw: (kit: ReturnType<typeof plants>) => void) {
    const picture = new OffscreenCanvas(Math.ceil(height * 1.5 * this.scale), Math.ceil(height * 1.3 * this.scale))
    const c = picture.getContext('2d') as OffscreenCanvasRenderingContext2D
    c.setTransform(this.scale, 0, 0, this.scale, picture.width / 2, height * 1.15 * this.scale)
    c.lineCap = c.lineJoin = 'round'
    const b = brush(c, seed)
    b.soft(height * .22, 0, height * .49, height * .128, '#12261cce', .07)
    b.dot(0, 0, height * .16, '#12261c91', height * .04)
    draw(plants(b))
    return { picture: picture.transferToImageBitmap(), height }
  }
  *grow() {
    for (let kind = 0; kind < 8; kind++) {
      const trees: Sprite[] = [], bushes: Sprite[] = []
      this.trees.push(trees)
      this.bushes.push(bushes)
      for (let i = 0; i < 2; i++) {
        const seed = 174 + kind * 31 + i * 7
        trees.push(this.sprite(seed, tall, ({ fir, crown }) => kind < 4 ? fir(0, 0, tall, kind) : crown(0, 0, tall, kind - 4)))
        yield
        if (kind > 3 && i === 0) bushes.push(this.sprite(seed + 3, 24, ({ crown }) => crown(0, 0, 24, kind - 4, true)))
      }
    }
    for (let i = 0; i < 12; i++) {
      this.gravel.push(this.sprite(900 + i, 14, ({ grass, boulder }) => {
        grass(-3, 0, 5 + i % 7)
        boulder(3, 0, 2 + i % 5)
        boulder(-4, 0, 1 + i % 3)
      }))
    }
  }
  stamp(c: Surface, list: readonly Sprite[] | undefined, pick: number, x: number, y: number, height: number) {
    const sprite = list?.[Math.floor(pick * list.length)]
    if (!sprite) return
    const k = height / sprite.height, w = sprite.picture.width / this.scale * k, h = sprite.picture.height / this.scale * k
    c.drawImage(sprite.picture, x - w / 2, y - height * 1.15, w, h)
  }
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
  for (let i = 0; i < 122; i++) plant(far, rand(172, 446), rand(66, 93), rand(6, 25), choose([0, 2, 3, 3, 1, 4, 5]))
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
  cluster(near, 162, 186, 43, 19, 41, 24, [0, 3, 5, 0, 1])
  cluster(near, 188, 219, 49, 13, 26, 19, [5, 3, 1, 7, 6])
  for (const [x, y, h, kind] of [[128, 199, 79, 1], [151, 207, 65, 0], [138, 210, 48, 3],
    [173, 205, 33, 6], [211, 231, 46, 0], [223, 234, 34, 1], [241, 223, 26, 5]] as const) plant(near, x, y, h, kind)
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
  for (const [x, y, h, kind] of [[65, 232, 58, 0], [83, 228, 76, 1], [98, 232, 53, 0], [59, 240, 31, 6], [105, 243, 22, 7],
    [98, 247, 15, 4]] as const) plant(near, x, y, h, kind)
  for (const group of [far, near]) group.sort((a, b) => a.y - b.y)
  return { far, near }
})()

/** A small grid of horizontal scan lines avoids testing every tree against
 * every edge. Fade cover over the last few units of ground at the water. */
function margin(ring: readonly Point[], outside = false) {
  const rows: number[][] = []
  let a = ring[ring.length - 1] as Point
  for (const b of ring) {
    const low = Math.ceil(Math.min(a[1], b[1])), high = Math.max(a[1], b[1])
    for (let y = low; y < high; y++) {
      const row = rows[y] ?? []
      rows[y] = row
      row.push(a[0] + (y - a[1]) * (b[0] - a[0]) / (b[1] - a[1]))
    }
    a = b
  }
  return (x: number, y: number) => {
    const row = rows[y]
    let inside = false, distance = 20
    if (row) for (const edge of row) {
      if (edge > x) inside = !inside
      distance = Math.min(distance, Math.abs(x - edge))
    }
    return inside !== outside ? 0 : clamp(distance / 9)
  }
}

export function paintTrees({ c, soft, rad }: Brush, { river, hill, land, narrow }: Block, nursery: Nursery) {
  const ground = margin(river), field = margin(land, true)
  const clear = (x: number, y: number) => {
    const i = Math.floor(y)
    return mix(ground(x, i), ground(x, i + 1), y - i)
  }
  for (const group of [wood.far, wood.near]) {
    for (const tree of group) {
      const [x, y] = hill(tree.x, tree.y), { h, luck, kind } = tree
      if (x < (narrow ? 126 : 108) && y - h < (narrow ? 132 : 121)) continue
      if (x > 134 && x < 193 && y - h < 69) continue
      if (x < 250 && y < 142 && luck < .44) continue
      const foot = Math.min(clear(x, y), clear(x, y + 3), field(x, Math.round(y - 1)))
      if (!foot) continue
      const amount = h > 9 && luck < (x > 420 ? .55 : .9) ? Math.min(foot, clear(x, y - h * .48)) : foot
      if (!amount) continue
      const small = h < 16 && kind > 3
      c.globalAlpha = amount
      nursery.stamp(c, (small ? nursery.bushes : nursery.trees)[kind], luck * 97 % 1, x, y, h)
    }
    c.globalAlpha = 1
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
