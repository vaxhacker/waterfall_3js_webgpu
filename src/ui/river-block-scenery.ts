import type { Block } from '@waterfallsim/studio/ui/river-block-map'
import { type Brush, clamp, mix, noise, type Point, wash } from '@waterfallsim/studio/ui/plate-brush'

const skyline: readonly (readonly Point[])[] = [
  [[134, 90], [180, 57], [212, 52], [237, 27], [246, 33], [254, 24], [279, 47], [316, 16], [324, 21], [332, 18], [366, 46], [381, 31],
    [414, 55], [455, 64], [480, 81]],
  [[125, 98], [190, 60], [207, 67], [246, 47], [261, 51], [289, 64], [307, 51], [316, 54], [344, 39], [377, 60], [419, 49], [477, 102]],
  [[106, 126], [172, 74], [206, 76], [228, 63], [248, 55], [291, 72], [337, 63], [367, 51], [414, 66], [455, 77], [499, 131]],
]
const slopes = [['#8aa3b2', '#b3c8c9', '#dde1c9'], ['#638895', '#97b3a7', '#dde3c2'], ['#577b75', '#7c9980', '#afbc79']] as const

/** The distant landscape is printed once, behind the moving banks. */
export function* paintMountains({ rnd, rand, choose, reseed, c, lin, shape, segment, dot, soft, clip }: Brush, more: number) {
  reseed(71)
  soft(301, 58, 210, 45, '#bfdbe792')
  for (let i = 0; i < 56; i++) {
    const x = rand(146, 446)
    soft(x, rand(18, 44) + Math.abs(301 - x) * .09, rand(24, 85), rand(3, 16), choose(['#87b9d22a', '#98cced21', '#fffef881']))
  }
  yield
  for (const [k, peaks] of skyline.entries()) {
    const ridge: [number, number][] = []
    const from = peaks[0]?.[0] ?? 0, to = peaks[peaks.length - 1]?.[0] ?? 0
    for (let i = from, p = 0; i <= to; i++) {
      if (i > (peaks[p + 1]?.[0] ?? to)) p++
      const a = peaks[p] as Point, b = peaks[p + 1] as Point
      ridge.push([i, mix(a[1], b[1], (i - a[0]) / (b[0] - a[0])) + wash(i * .178, k + 1) * 5.5 + rand(-.85, .85)])
    }
    const hill: Point[] = [...ridge, [to, 180], [from, 180]]
    shape(hill, lin(300, 15, 300, 93, ...slopes[k] ?? slopes[0]))
    clip(hill)
    for (const [i, a] of ridge.entries()) {
      if (!i) continue
      const [x, y] = a, lit = y < (ridge[Math.max(0, i - 5)]?.[1] ?? y)
      const tone = choose(lit ? ['#fff7cf6e', '#fdf9d481', '#eff8ec5e'] : ['#28465c46', '#2e607335', '#213e5360']), len = rand(6, 34)
      if (k) {
        segment(x, y + 1, x - 3, y + len, tone, .55)
        if (rnd() < .45) dot(x, y + rand(1, 9), rand(1, 9), tone, rand(1, 5))
        continue
      }
      const z = lit ? -1.1 : .46
      shape([a, [x + rand(1, 5), y + rand(-1, 1)], [x + len * z * .45 + rand(0, 6), y + .4 * len], [x + len * z, y + len],
        [x + len * z * .5 - 1, y + len * .42]], tone)
      if (y < 39 && rnd() < .73) {
        const m = (43 - y) * rand(.26, 1.5)
        shape([[x - 1, y], [x + 2, y], [x + z * m * .73 + 1, y + m * .7], [x + z * m - 3, y + m], [x + z * m * .55, y + m * .34]],
          lit ? '#fffdf2cc' : '#eff8f481')
      }
    }
    yield
    for (let i = 0; i < 80 * more; i++) {
      soft(rand(from, to), rand(40, 94), rand(8, 42), rand(3, 12), choose(['#fdfbe966', '#6a918342', '#b4c6ad55', '#88acbb40']))
    }
    c.restore()
    if (k) for (const [x, y] of ridge) {
      shape([[x - 1.2, y + 2], [x, y + 1 - rand(1, 4) * k], [x + 1.2, y + 2]], k === 2 ? '#395d54a8' : '#577b74a0')
    }
    yield
  }
  soft(282, 57, 83, 14, '#e7efd8d6')
  soft(129, 71, 89, 74, '#fff9e9ff')
  soft(479, 68, 70, 71, '#fff9e9ff')
}

/** Grass, light and shade for the whole sheet. The land is cut out of it. */
export function* paintMeadow({ rand, choose, reseed, c, lin, line, dot, soft }: Brush, more: number) {
  reseed(4123)
  c.fillStyle = lin(240, 57, 247, 272, '#a5b680', '#b2bd72', '#889a4a', '#c2bc62', '#b8ab58')
  c.fillRect(0, 0, 628, 460)
  for (let i = 0; i < 750 * more; i++) {
    soft(rand(40, 580), rand(50, 289), rand(9, 65), rand(4, 21),
      choose(['#23452aab', '#5877318c', '#ece178aa', '#fff297a0', '#45602280', '#44886971', '#ffdfa780']), rand(-.25, .21))
    if (i % 40 === 0) yield
  }
  for (let i = 0; i < 1500 * more; i++) {
    const x = rand(44, 585), y = rand(58, 311), len = rand(1, 11)
    line([[x - len, y + rand(-1, 1)], [x, y], [x + len, y + rand(.1, 2)]],
      choose(['#f9ef8791', '#fffbd877', '#304d2a67', '#263f286b', '#73914da1']), rand(.18, .65))
    if (i % 500 === 499) yield
  }
  for (let i = 0; i < 4600 * more; i++) {
    dot(rand(40, 585), rand(58, 310), rand(.3, 1.6), choose(['#efcb6577', '#fff4aa8c', '#23382177', '#151f1c76']), rand(.15, .8))
    if (i % 1500 === 1499) yield
  }
}

const earth = ['#946040', '#ddad74', '#e1b67e', '#ac7044', '#d59458', '#f6cf8c', '#9b653e', '#c2864c', '#855437', '#6e4629', '#4d3725']
const seams = [-15, 7, 14, 20, 26, 41, 49, 56, 72, 89, 97, 123, 170]
/** Layered earth. The front of the block is cut out of it. */
export function* paintEarth({ rnd, rand, choose, reseed, c, shape, line, segment, dot, soft }: Brush, more: number) {
  reseed(870)
  c.fillStyle = '#4d3725'
  c.fillRect(40, 180, 540, 260)
  const seam = (x: number, offset: number, k: number) => {
    const base = x < 144 ? 328 + (x - 46) * 42 / 98 : x < 406 ? 370 + (x - 144) * 48 / 262 : 418 - (x - 406) * 80 / 167
    return base - offset + wash(x / 54, 16 + k * .38) * 7 + noise(x / 4, k * 1.3) * 1.1
  }
  for (const [k, tone] of earth.entries()) {
    const low = seams[k] ?? 0, high = seams[k + 1] ?? 0, under: Point[] = [], over: Point[] = []
    for (let x = 44; x <= 575; x += 2) {
      under.push([x, seam(x, low, k)])
      over.push([x, seam(x, high, k + 1)])
    }
    shape(under.concat(over.reverse()), tone, '#654525', .65)
    line(under.map(([x, y]) => [x, y - 1]), '#fce0a56b', .85)
    for (let i = 0; i < 230 * more; i++) {
      const x = rand(45, 575), d = rand(1, 11), u = rand(low, high)
      line([[x - d, seam(x - d, u, k)], [x, seam(x, u, k)], [x + d * .5, seam(x + d * .5, u, k)]],
        choose(['#54332666', '#492a1869', '#ffe9b678', '#ffce817c']), rand(.25, .8))
    }
    yield
  }
  for (let i = 0; i < 880 * more; i++) {
    soft(rand(45, 568), rand(240, 418), rand(3, 23), rand(2, 12), choose(['#71371752', '#fdcd824b', '#472c2559', '#ffd49562']), .21)
    if (i % 80 === 0) yield
  }
  for (let i = 0; i < 5200 * more; i++) {
    const x = rand(46, 570), y = rand(242, 417), l = rnd()
    if (l < .39) segment(x, y, x + rand(1, 4.4), y - rand(2, 6), choose(['#401f1466', '#f9db9678', '#2b1a1580']), rand(.18, .6))
    else if (l > .82) {
      const r = rand(.55, 2.9)
      dot(x, y, r, choose(['#aa7747', '#795033', '#dcb679', '#bf915c', '#8c623c']), r * rand(.26, .69), .2, '#55371fb3', .42)
      segment(x - r * .65, y - .56, x + .5 * r, y - .36, '#f6dab18f', .52)
    } else dot(x, y, rand(.2, .9), choose(['#39251e9f', '#ffda9f8c']))
    if (i % 1300 === 1299) yield
  }
}

export function paintShadow({ shape, soft }: Brush, { foot }: Block) {
  for (let i = 23; i > 0; i--) {
    shape(foot.concat(foot.map(([x, y]): Point => [x + i * .64, y + i * .46]).reverse()), '#60433107')
  }
  soft(290, 375, 255, 31, '#59452d40', .18)
  soft(181, 359, 153, 15, '#49382334', .235)
  soft(438, 382, 134, 24, '#453b2844', -.27)
}

/** A cedar canoe on the dry shelf gives the clearing a sense of scale. */
export function paintCanoe({ c, soft, lin, paint, segment, line, shape }: Brush, block: Block) {
  const x = 174, y = block.topY(x) - 19
  c.save()
  c.translate(x, y)
  c.rotate(-.19)
  soft(3, 7, 34, 8, '#292514c9')
  c.beginPath()
  c.moveTo(-30, -5)
  c.bezierCurveTo(-23, 1, 18, 4, 31, -5)
  c.bezierCurveTo(25, 12, -23, 11, -30, -5)
  paint(lin(0, -4, 0, 8, '#ce2916', '#ee5532', '#841b12'), '#4c2217', .95)
  c.beginPath()
  c.moveTo(-30, -5)
  c.bezierCurveTo(-11, -8, 12, -6, 31, -5)
  c.bezierCurveTo(19, 4, -17, 5, -30, -5)
  paint(lin(0, -6, 0, 3, '#452815', '#94562b', '#df9950'), '#ffe3ab', 1)
  for (const a of [-15, 0, 16]) segment(a, -5, a - 1, a ? 0 : 1, '#f8d394', a ? 2 : 1)
  line([[-24, 2], [-16, 4], [-5, 5]], '#ffb678', .78)
  segment(-16, 8, 9, -8, '#633019', 2)
  segment(-16, 7.5, 9, -8.5, '#ffe3a0', .96)
  shape([[-13, 7], [-19, 13], [-22, 10], [-14, 6]], '#eda447', '#683f1c', .8)
  c.restore()
}

/** The front of the block, its dark side faces, and the turf and roots along the cut. */
export function paintFace({ rnd, rand, reseed, c, lin, shape, line, segment, clip }: Brush, block: Block, rock: OffscreenCanvas) {
  const { topY, cutY, face, end, foot, cut } = block
  const front = [...cut, ...[...foot].reverse()]
  clip(front)
  c.drawImage(rock, 0, 0, 628, 460)
  shape([[45, 180], [144, 180], [144, 380], [44, 370]], lin(47, 258, 146, 267, '#472e2396', '#49281555', '#26160a74'))
  shape([[406, 180], [590, 180], [590, 431], [406, 431]], '#301c17af')
  reseed(871)
  for (let i = 0; i < 32; i++) {
    const x = rand(415, 573), y = rand(250, 397)
    segment(x, y, x + 3, y + rand(2, 11), '#220f0978', .54)
  }
  segment(144, topY(144), 144, 370, '#ffe6938c', 1.4)
  const brow = face.filter(([x]) => x < end + 4)
  const soil = brow.map(([x, y]): Point => [x, y + (13 + wash(x / 11, 4) * 8) * clamp((end + 4 - x) / 24)])
  shape(brow.concat(soil.reverse()), lin(138, topY(138), 170, cutY(170) + 22, '#45401c', '#543420', '#885730'), '#2e2116', .8)
  for (let i = 0; i < 22; i++) {
    let x = rand(46, end - 2), y = topY(x)
    const n = rand(6, 32) * clamp((end - x) / 30, .3)
    for (let k = 0; k < n; k += 3) {
      const a = rand(-1.6, 1.6)
      segment(x, y, x + a, y + 1.6, i % 2 ? '#251a10ce' : '#e9b877be', 1.03 - k / 44)
      if (rnd() < .32) segment(x, y, x + rand(-4, 4), y + rand(2, 7), '#321c14b0', .49)
      x += a
      y += 1.5
    }
  }
  c.restore()
  line(front, '#4d3a28', 1.1)
}
