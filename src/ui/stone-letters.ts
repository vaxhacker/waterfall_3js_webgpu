// BOULDER in fitted stones: outlines, counters and joints in units, one letter 100 tall.
type Point = readonly [number, number]
interface Letter {
  w: number
  outer: readonly Point[]
  holes: readonly (readonly Point[])[]
  /** Where one stone ends and the next begins: from x, y to x, y. */
  joints: readonly (readonly [number, number, number, number])[]
}
export const margin = 24, tall = 100
const letters = {
  B: {
    w: 74, outer: [[0, 0], [59, 0], [73, 12], [73, 41], [65, 51], [71, 61], [71, 88], [58, 100], [0, 100]],
    holes: [[[28, 60], [43, 60], [48, 65], [48, 75], [43, 80], [28, 80]], [[28, 20], [44, 20], [50, 26], [50, 37], [45, 42], [28, 42]]],
    joints: [[-6, 45, 28, 50], [28, 50, 82, 52], [32, 106, 28, 79], [28, 62, 28, 50], [28, 50, 28, 40], [28, 22, 34, -6]],
  },
  O: {
    w: 80, outer: [[15, 0], [65, 0], [80, 15], [80, 85], [65, 100], [15, 100], [0, 85], [0, 15]],
    holes: [[[33, 25], [47, 25], [52, 31], [52, 69], [47, 75], [33, 75], [28, 69], [28, 31]]],
    joints: [[42, 106, 38, 75], [45, 25, 40, -6], [-6, 45, 28, 52], [52, 46, 86, 52]],
  },
  U: {
    w: 76, outer: [[0, 100], [29, 100], [29, 31], [34, 25], [42, 25], [47, 31], [47, 100], [76, 100], [76, 15], [61, 0], [15, 0], [0, 15]],
    holes: [],
    joints: [[-6, 58, 29, 53], [47, 72, 82, 67], [34, 25, 39, -6]],
  },
  L: {
    w: 59, outer: [[0, 0], [59, 0], [59, 26], [30, 26], [30, 100], [0, 100]],
    holes: [],
    joints: [[-6, 54, 30, 58], [30, 26, 25, -6]],
  },
  D: {
    w: 78, outer: [[0, 0], [60, 0], [78, 17], [78, 83], [60, 100], [0, 100]],
    holes: [[[30, 24], [43, 24], [49, 31], [49, 69], [43, 76], [30, 76]]],
    joints: [[-6, 53, 30, 48], [39, 106, 36, 76], [41, 24, 37, -6], [49, 54, 84, 50]],
  },
  E: {
    w: 61, outer: [[0, 0], [61, 0], [61, 24], [30, 24], [30, 39], [55, 39], [55, 61], [30, 61], [30, 76], [61, 76], [61, 100], [0, 100]],
    holes: [],
    joints: [[-6, 51, 30, 55], [33, 106, 30, 76], [30, 61, 30, 39], [30, 24, 35, -6]],
  },
  R: {
    w: 78, outer: [[0, 0], [29, 0], [29, 33], [36, 33], [47, 0], [79, 0], [65, 40], [74, 51], [74, 86], [60, 100], [0, 100]],
    holes: [[[28, 54], [43, 54], [48, 60], [48, 73], [43, 79], [28, 79]]],
    joints: [[-6, 43, 29, 47], [32, 106, 28, 78], [28, 56, 29, 32], [36, 32, 72, 44]],
  },
} satisfies Record<string, Letter>
const word: readonly Letter[] = [...'BOULDER'].map(l => letters[l as keyof typeof letters])
// The open side of the L already leaves room.
const after = [9, 9, 9, 1, 9, 9, 0]
const starts = word.map((_, i) => word.slice(0, i).reduce((sum, letter, k) => sum + letter.w + after[k]!, 0))
export const width = starts.at(-1)! + word.at(-1)!.w

export interface StoneField {
  w: number
  h: number
  /** Two numbers a cell, top row last: how far inside its stone it is, and the stone's number. */
  data: Float32Array
  /** For each stone, where its middle is and the way its face leans. */
  lean: Float32Array
}

/** Three box blurs, `r` cells wide each way, which together look round. */
function blur(source: Float32Array<ArrayBuffer>, w: number, h: number, r: number) {
  let a = source, b = new Float32Array(source.length)
  for (let n = 0; n < 3; n++) for (const [step, count, lines, hop] of [[1, w, h, w], [w, h, w, 1]] as const) {
    for (let l = 0; l < lines; l++) {
      const row = l * hop
      let sum = 0
      for (let i = 0; i <= r && i < count; i++) sum += a[row + i * step]!
      for (let i = 0; i < count; i++) {
        b[row + i * step] = sum / (2 * r + 1)
        if (i + r + 1 < count) sum += a[row + (i + r + 1) * step]!
        if (i >= r) sum -= a[row + (i - r) * step]!
      }
    }
    [a, b] = [b, a]
  }
  return a
}

/** Numbers the stones between the joints, from 1. */
function number(ink: Uint8Array, cut: Uint8Array, w: number) {
  const id = new Uint8Array(ink.length)
  let count = 0
  for (let i = 0; i < id.length; i++) if (ink[i] && !cut[i] && !id[i]) {
    const todo = [i]
    id[i] = ++count
    for (let j = todo.pop(); j !== undefined; j = todo.pop()) {
      const x = j % w
      for (const k of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w]) {
        if (k < 0 || k >= id.length || !ink[k] || cut[k] || id[k]) continue
        id[k] = count
        todo.push(k)
      }
    }
  }
  return { id, count }
}

/** Every stone's own mask, blurred apart from its neighbors: a cushion with no
 * crease down its middle, and corners worn round. */
function* cushions(ink: Uint8Array, id: Uint8Array, count: number, w: number, h: number, scale: number) {
  const soft = new Float32Array(w * h), pad = Math.ceil(12 * scale)
  const boxes = Array.from({ length: count + 1 }, () => [w, h, 0, 0] as [number, number, number, number])
  for (let i = 0; i < id.length; i++) if (id[i]) {
    const box = boxes[id[i]!]!, x = i % w, y = Math.floor(i / w)
    box[0] = Math.min(box[0], x)
    box[1] = Math.min(box[1], y)
    box[2] = Math.max(box[2], x)
    box[3] = Math.max(box[3], y)
  }
  for (let k = 1; k <= count; k++) {
    const [x0, y0, x1, y1] = boxes[k]!, W = x1 - x0 + 1 + 2 * pad, H = y1 - y0 + 1 + 2 * pad, mask = new Float32Array(W * H)
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (id[y * w + x] === k) mask[(y - y0 + pad) * W + x - x0 + pad] = 1
    const own = blur(mask, W, H, Math.round(3.6 * scale))
    // Its own cells, and a little beyond them, so that its side has somewhere to fall.
    for (let y = Math.max(0, y0 - pad); y < Math.min(h, y1 + pad); y++) for (let x = Math.max(0, x0 - pad); x < Math.min(w, x1 + pad); x++) {
      const i = y * w + x, v = own[(y - y0 + pad) * W + x - x0 + pad]!
      if (id[i] === k || (!ink[i] && v > soft[i]!)) soft[i] = v
    }
    yield
  }
  return soft
}

/** The word as a field that a shader can march through, `scale` cells a unit.
 * It takes a fifth of a second, and yields wherever that may pause. */
export function* letterField(scale: number): Generator<undefined, StoneField> {
  const w = Math.round((width + 2 * margin) * scale), h = Math.round((tall + 2 * margin) * scale)
  const mask = (draw: (g: CanvasRenderingContext2D) => void) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const g = canvas.getContext('2d', { willReadFrequently: true }), on = new Uint8Array(w * h)
    if (!g) return on
    g.scale(scale, scale)
    g.translate(margin, margin)
    draw(g)
    const { data } = g.getImageData(0, 0, w, h)
    for (let i = 0; i < on.length; i++) on[i] = data[4 * i + 3]! > 127 ? 1 : 0
    return on
  }
  const ink = mask(g => {
    for (const [i, letter] of word.entries()) {
      g.beginPath()
      for (const path of [letter.outer, ...letter.holes]) {
        for (const [x, y] of path) g.lineTo(starts[i]! + x, y)
        g.closePath()
      }
      g.fill('evenodd')
    }
  })
  yield
  const cut = mask(g => {
    g.lineWidth = .8
    for (const [i, letter] of word.entries()) for (const [x0, y0, x1, y1] of letter.joints) {
      g.beginPath()
      g.moveTo(starts[i]! + x0, y0)
      g.lineTo(starts[i]! + x1, y1)
      g.stroke()
    }
  })
  yield
  const { id, count } = number(ink, cut, w)
  yield
  const soft = yield* cushions(ink, id, count, w, h, scale)
  const data = new Float32Array(2 * w * h), sums = Array.from({ length: count + 1 }, () => [0, 0, 0] as [number, number, number])
  for (let i = 0; i < w * h; i++) {
    data[2 * i] = soft[i]!
    data[2 * i + 1] = id[i]!
    const sum = sums[id[i]!]!
    sum[0] += i % w
    sum[1] += Math.floor(i / w)
    sum[2]++
  }
  const lean = new Float32Array(4 * 32), chance = (v: number) => {
    const r = Math.sin(v * 91.7 + 2.3) * 43758.5453
    return r - Math.floor(r) - .5
  }
  for (let k = 1; k <= Math.min(count, 31); k++) {
    const [x, y, cells] = sums[k]!
    lean.set([x / cells / scale - margin, y / cells / scale - margin, .30 * chance(k), .30 * chance(k + 40)], 4 * k)
  }
  return { w, h, data, lean }
}
