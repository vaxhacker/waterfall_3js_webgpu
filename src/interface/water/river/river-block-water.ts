import { riverShoal } from '../../../simulation/water/river/channel'
import { riverSurface } from '../../../simulation/core/environment'
import { type Brush, between, clamp, mix, noise, type Point, wash } from './plate-brush'
import { type Block, stationOf } from './river-block-map'
import { plants } from './river-block-plants'

/** Stones that break the surface, placed along and across the river. */
const stones = [[.67, .19, 2], [1.04, .25, 3], [1.39, .85, 2], [1.5, .2, 5], [1.46, .13, 3], [1.54, .29, 2], [1.68, .85, 5], [1.72, .76, 3],
  [1.95, .13, 4], [2.33, .15, 6], [2.4, .22, 3], [2.32, .87, 5], [2.59, .93, 3], [2.74, .35, 5], [2.79, .3, 3], [3.14, .15, 8],
  [3.2, .2, 4], [3.46, .76, 4], [3.39, .81, 2], [3.75, .29, 6], [3.79, .37, 4], [3.85, .21, 4], [3.93, .73, 5]] as const

/** The river from above: colour, bank shade, current, riffles and wakes.
 * `more` thins the strokes while something is being dragged. */
export function* paintWater(b: Brush, { s, speed, river, at, reach }: Block, more: number) {
  const { c, reseed, rnd, rand, choose, lin, shape, line, segment, dot, soft, clip } = b
  const rough = s.rapids * 1.33, riffle = s.riverRiffles, drag = s.riverShear
  // As in falls.wgsl, rapids carry the eddies and the chop, and still water has no white. A river that is off shows a flowing one.
  const [turbulence, chop, foam] = riverSurface(s), current = s.riverEnabled ? clamp(Math.abs(speed)) : 1
  const milk = foam / .85 * current, eddy = .007 + .028 * turbulence * s.rapids, wave = chop * s.rapids * current
  reseed(6047)
  shape(river, lin(211, 58, 230, 304, '#76a8a0', '#399eac', '#58bcb8', '#137885', '#5ec1be', '#168d99'), '#334d40', 1.2)
  clip(river)
  for (let i = 0; i < 73 * more; i++) {
    const [x, y] = at(rand(0, 4), rnd())
    soft(x, y, rand(18, 89), rand(10, 35),
      choose(['#7bedea9a', '#c4f5d292', '#08456698', '#25698998', '#0966829c', '#77d5c298']), rand(-.48, .34))
  }
  yield
  if (s.riverSilt > .02) {
    c.globalAlpha = s.riverSilt * .62
    shape(river, '#a3834c')
    c.globalAlpha = 1
  }
  for (const near of [false, true]) {
    const top = near ? 2.94 : 4
    for (let j = 0; j < 9; j++) {
      const v = (j + 1) * .025
      shape(reach(0, top, near ? 1 - v : v, 90).concat(reach(top, 0, near ? 1.07 : -.07, 90)), (near ? '#0e3836' : '#144950') + '2a')
    }
    for (let j = 0; j < 670 * more; j++) {
      const z = rnd() * .21, [x, y] = at(rand(.45, near ? 2.76 : 3.96), near ? 1 - z : z), r = rand(.4, 3.4)
      dot(x, y, r, choose(['#abd1995f', '#062f3b61', '#709a7153', '#d5d18d60']), r * rand(.4, .85))
    }
    yield
  }
  for (let i = 0; i < 236 * more; i++) {
    const t = rand(.02, 3.91), v = rand(.02, .98), n = rand(.08, .83), z = rand(.015, .1)
    shape(reach(t, t + n, v, 20, 0, rand(-.03, .03)).concat(reach(t + n, t, v, 20, 0, (rnd() < .5 ? -1 : 1) * z)),
      choose(['#19526c26', '#f7ffee38', '#affbe32c', '#11567125', '#beeaca29', '#00344d29']))
    if (i % 60 === 59) yield
  }
  // Drag at the banks keeps the fast streaks in the middle.
  for (let i = 0; i < 1530 * more; i++) {
    const t = rand(.05, 4), side = rand(-1, 1), v = .5 + side * .5 * (1 - drag * .3 * rnd())
    const length = rand(.008, .175) * (i < 60 ? 3 : 1) * (1 - drag * .6 * Math.abs(side))
    line(reach(t, t + length, v, 8, 0, rand(-eddy, eddy) * (1 + drag)),
      choose(['#fcfff1a0', '#d6faff8f', '#cefff9bd', '#84d7d781', '#0c4e676e', '#0a506e8d', '#cbfff494']),
      rand(.25, 1.03) * clamp(.42 + t * .25))
    if (i % 200 === 199) yield
  }
  // Chop lifts the ripples into crests.
  for (let i = 0; i < (650 + 640 * wave) * more; i++) {
    const t = rand(.12, 4), [x, y] = at(t, rnd()), l = rand(.6, 5) * clamp(t), peak = Math.min(1.5, wave) * l * .4, tip = rand(-.55, .55)
    line(Array.from({ length: 7 }, (_, k) => [x + l * (.233 * k - .4), y + tip * k / 6 - peak * Math.sin(Math.PI * k / 6)]),
      choose(['#fffed6a1', '#e1fffe8a', '#e6fff9a1', '#0c546d87']), rand(.3, .82) * (1 + .4 * peak))
  }
  yield
  // Mud colours the current as well as the water under it.
  if (s.riverSilt > .02) {
    c.globalAlpha = s.riverSilt * .56
    shape(river, '#8f6b41')
    c.globalAlpha = 1
  }
  // Rapids streak the whole river white along the current, and more so in turbulent water.
  for (let i = 0; i < 1500 * s.rapids ** 1.5 * milk * (.7 + .3 * turbulence) * more; i++) {
    const t = rand(.03, 3.96), v = rand(.03, .97)
    line(reach(t, t + rand(.015, .11), v, 6, 0, rand(-eddy, eddy)), choose(['#ffffffd9', '#f4fffbc4', '#e2fff9b0']), rand(.4, 1.9) * clamp(.42 + t * .25))
    if (i % 300 === 299) yield
  }
  // Riffles break over the same bars as in the scene, whiter in rough water.
  for (let i = 0; i < 5200 * riffle * more; i++) {
    const t = rand(.03, 3.96), v = rand(.02, .98), height = riverShoal(s, stationOf(t) * s.riverLength, .5 - v)
    if (rnd() > height * 1.5) continue
    const wide = rand(.02, .075), bow = rand(.004, .02), size = clamp(.42 + t * .25)
    line(Array.from({ length: 5 }, (_, k) => at(Math.min(4, t + Math.sin(Math.PI * k / 4) * bow), Math.min(1, v + wide * k / 4))),
      choose(rnd() < (.3 + s.rapids) * milk ? ['#ffffffe0', '#f6fffbd0'] : ['#c9f3e4a8', '#d9e8bd90']), rand(.5, 2.1) * size)
    if (i % 600 === 599) yield
  }
  const { boulder } = plants(b)
  // A split wake behind each of the exposed stones.
  for (const [t, v, size] of stones) {
    const r = size * rough, [x, y] = at(t, v)
    if (r < .35) continue
    soft(x, y, r * 2.4, r * 1.2, '#052b33ee')
    for (const side of [-1, 1]) for (let j = 0; j < (4 + 3 * milk) * more; j++) {
      const offset = side * r / (t < 2 ? 54 : 97) * rand(.57, 1.54)
      line(reach(t - .014, t + rand(.034, .14), v + offset, 10, 0, side * rand(-.03, .02)), j < 4 ? '#17393d7a' : '#fffff7d4', rand(.39, 1.24))
    }
    for (let j = 0; j < 52 * Math.min(1.5, rough) * milk * more; j++) {
      const [px, py] = at(t + rand(-.012, .15) * rnd(), v + rand(-.102, .102) * rnd())
      dot(px, py, rand(.22, 1.37), choose(['#fbfffbc4', '#c3fffdad', '#fffdf2c2']), rand(.2, .7))
    }
    boulder(x, y, r, true)
    dot(x, y + .3, r * .87, '#e9ffffcf', .57)
  }
  yield
  line(river, '#b8eee4b3', 1.3)
  for (let i = 0; i < 110 * milk * more; i++) {
    const t = rand(0, 4), v = rnd() < .5 ? rand(.003, .045) : rand(.955, 1)
    line(reach(t, t + rand(.012, .14), v, 10, .21), '#ebfff4cd', rand(.32, 1.5))
  }
  for (let i = 0; i < 70 * more; i++) {
    const x = rand(102, 512), y = rand(83, 310), v = rand(.56, 1.58)
    dot(x, y, 1.9 * v, '#fcffffe8', .68 * v)
    if (rnd() < .38) {
      segment(x, y - 2.3 * v, x, y + 2.3 * v, '#f8fff7bc', .53)
      soft(x, y, 5, 4, '#fafffbbb')
    }
  }
  if (s.freeze) {
    c.globalAlpha = s.freeze / 130
    shape(river, '#e8f6fb')
    c.globalAlpha = 1
  }
  c.restore()
}

/** The water seen through the cut, down to its bed. */
export function* paintSection(b: Brush, { s, end, cutY, bedY }: Block, more: number) {
  const { c, reseed, rand, choose, lin, shape, line, segment, dot, clip } = b
  const { boulder } = plants(b)
  reseed(133)
  const from = end - 26, depth = bedY(395) - cutY(395)
  const top = (x: number) => cutY(x) - 8 * clamp((end - x) / 26)
  const bed: Point[] = [], under: Point[] = [], surface: Point[] = []
  for (let x = from; x <= 407; x++) {
    bed.push([x, bedY(x)])
    under.push([x, bedY(x) + 9 + wash(x / 8, 50) * 2])
    surface.push([x, top(x)])
  }
  shape(bed.concat(under.reverse()), '#af8752', '#58391e', .8)
  for (let i = 0; i < 590 * more; i++) {
    const x = rand(from + 1, 408), y = bedY(x) + rand(0, 8), r = rand(.53, 2.9)
    dot(x, y, r, choose(['#674e34', '#ab8553', '#dbad70', '#e3cea5', '#ad7041', '#806443']), r * rand(.33, .88), rand(-.7, .9), '#322e209c', .48)
    if (r > 1.8) segment(x - r * .4, y - r * .44, x + r * .44, y - r * .39, '#fff5b89a', .52)
  }
  yield
  const middle = (end + 406) / 2, basin = surface.concat([...bed].reverse())
  shape(basin, lin(middle, cutY(middle) - 3, middle - .18 * depth, cutY(middle) + depth + 6,
    '#b7f6e8', '#4cbbb3', '#188490', '#145470', '#143c48'), '#123f4c', 1)
  clip(basin)
  for (let j = 0; j < 88 * more; j++) {
    const x = rand(from, 410), y = cutY(x), k = rand(1, 7), drift = rand(-19, -3)
    shape([[x, y], [x + k, y], [x + k + drift, y + depth * 1.23], [x + drift - k, y + depth * 1.23]],
      lin(x, y, x, y + depth, choose(['#f1ffdcb1', '#abf5cf6d', '#008fa555', '#eafedc56']), '#10bcbe00'))
  }
  for (let i = 0; i < 155; i++) {
    const x = rand(from, 410), y = cutY(x) + rand(0, depth * 1.12)
    segment(x, y, x + rand(2, 18), y + rand(.2, 2.9), choose(['#00446566', '#bef8ea71', '#84eadd55']), rand(.3, .76))
  }
  yield
  const span = 407 - from
  for (let i = 0; i < span * .6; i++) {
    const x = rand(from, 412)
    boulder(x, bedY(x) + rand(-.7, 3.8), rand(1.4, 8) * clamp(depth / 30, .3), true)
  }
  if (s.riverSilt) {
    c.globalAlpha = s.riverSilt
    shape(basin, lin(middle, cutY(middle) - 4, middle - 8, cutY(middle) + depth, '#a5865add', '#8f6b41'))
    c.globalAlpha = 1
  }
  for (let i = 0; i < 320 * more; i++) {
    const x = rand(from, 407), r = rand(.19, .99)
    dot(x, rand(cutY(x), bedY(x)), r, choose(['#fff9ddb0', '#adefeeb8', '#133d5050']), r * .85)
  }
  line(surface.map(([x, y]) => [x, y + 1]), '#fffdec', 2.4)
  for (let x = from + 10; x < 406; x++) {
    const y = cutY(x)
    segment(x, y + rand(.5, 1.4), x + rand(1, 3.5), y + rand(1.6, 3.4), '#c9fcf4b9', rand(.52, 1.21))
  }
  c.restore()
  line(surface, '#105063', 1.26)
  line(surface.map(([x, y]) => [x + 1, y - .7]), '#dcfffc', .77)
}

/** One place on the falling sheet, `u` from the far bank and `t` down the drop. */
export function cascade({ back, corner, s }: Block, u: number, t: number, lift = 0, dx = 0, phase = 0): Point {
  const fray = s.rapids * .86, ripple = wash(u * 16, t * 6 + phase) * fray
  const x = mix(back[0], corner[0], u), y = mix(back[1], corner[1], u)
  const run = 70 - 7 * u + noise(u * 7, 78) * 11 + noise(u * 26, 73) * 4
  return [x + run * t * (1.4 - .4 * t) + dx * t + ripple * (1 + 3 * t),
    y + t * (21 - 6 * u) + (t > 0 ? t * t * (388 + 2 * u - 21 + 6 * u - y) : 0) - lift * t * (1.4 - t) + ripple * (1.4 + 3 * t)]
}

/** The water leaving the lip. A trickle thins the sheet, and none leaves the rock bare. */
export function* paintFalls(b: Brush, block: Block, more: number) {
  const { c, reseed, rnd, rand, choose, lin, paint, shape, line, segment, dot, soft } = b
  const { back, corner, bedY, flow, speed, s } = block
  const amount = s.riverLinked && speed < 0 ? 0 : clamp(flow / .8)
  if (!amount) return
  const nappe = (u: number, t: number, lift = 0, dx = 0, phase = 0) => cascade(block, u, t, lift, dx, phase)
  const strand = (u: number, from: number, to: number, lift: number, dx: number, phase: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => nappe(u, mix(from, to, i / steps), lift, dx, phase))
  reseed(945)
  c.globalAlpha = amount
  shape([corner, back, ...strand(0, 0, 1, 0, 0, 0, 40), ...strand(1, 1, 0, 0, 0, 0, 40)],
    lin(427, 298, 491, 412, '#217984', '#0e525e', '#21606b', '#81bdc1', '#f7faf1'), '#25535a', .9)
  // Broken seams between bright sheets reveal the cliff through the water.
  for (let i = 0; i < 140 * Math.sqrt(more); i++) {
    const u = i / 140 / Math.sqrt(more), f = rand(.015, .075) / Math.sqrt(more), t0 = rand(-.16, -.01), t1 = rand(.76, 1.04)
    const light = rand(-.26, .28) + .45 + noise(u * 13, 1) * .36 + .2 * Math.cos(u * 102)
    const lift = rand(-3, 3), dx = rand(-1, 2), top = light < .28 ? '#16848ed9' : '#83d4d7bc'
    const mid = light > .71 ? '#eafff8' : light > .46 ? '#91e1e7' : light > .23 ? '#44a8bc' : '#11556b'
    const under = light > .58 ? '#f9fff8' : light > .29 ? '#b8eef1' : '#357888'
    const first = nappe(u, t0), last = nappe(u, t1)
    shape(strand(u, t0, t1, lift, dx, 0, 24).concat(strand(u + f, t1, t0, lift + rand(-2, 2), dx + rand(-2, 2), 0, 24)),
      lin(first[0], first[1], last[0] - 20, last[1], [0, top.slice(0, 7) + '00'], [.11, top], [.23, mid], [.68, under], [.93, '#d3f4f7ec'],
        [1, '#fbfff600']))
  }
  yield
  for (let i = 0; i < 609 * more; i++) {
    const u = rand(-.018, 1.01), dark = rnd() < .19, t0 = rand(-.32, .64), t1 = Math.min(1.06, t0 + rand(.12, .73))
    const lift = rand(-6, 13), dx = rand(-1.5, 3), phase = rand(-.13, .13), v = rand(.001, .024)
    const ink = choose(dark ? ['#15465a8a', '#00576871', '#16445b9b'] : ['#e4fffeab', '#c8fdffbd', '#ffffeeea', '#e9ffffed', '#eaffffc2'])
    if (i % 3) line(strand(u, t0, t1, lift, dx, phase, 14), ink, dark ? rand(.26, .74) : rand(.32, 1.18))
    else shape(strand(u, t0, t1, lift, dx, phase, 16).concat(strand(u + v, t1 - .06, t0 + .06, lift, dx, phase, 16)), ink)
    if (i % 150 === 149) yield
  }
  // The visible cross section of the outflow bows away from the bed.
  const top = strand(1, 0, .94, 0, 0, 0, 34), drop = bedY(406) - 320, under: Point[] = [[406, 320 + drop]]
  for (let i = 1; i <= 34; i++) {
    const t = i / 34
    under.push([406 + 47 * t, 320 + drop + 12 * t + (93 - drop) * t * t])
  }
  shape(under.concat([...top].reverse()), lin(410, 326, 449, 420, '#5dbec7', '#14677a', '#075269', '#488c9d', '#b1dfe4'), '#1e5158', .8)
  for (let j = 0; j < 169 * more; j++) {
    const u = rnd(), Y = 320 + u * drop, P = between(top[34] as Point, under[34] as Point, u)
    const from = rand(.01, .76), to = Math.min(from + rand(.11, .68), .99)
    line(Array.from({ length: 15 }, (_, i): Point => {
      const t = mix(from, to, i / 14)
      return [mix(405, P[0], t) + rand(-.96, .96), Y + (13 - 7 * u) * t + (P[1] - Y - 10) * t * t + rand(-1, 1)]
    }), choose(['#15455aa8', '#d2fdffae', '#e8ffffb4', '#5eb7cecd']), rand(.3, .97))
  }
  line(top, '#fcfff6', 1.5)
  for (let i = 0; i < 270 * more; i++) {
    const [x, y] = nappe(rand(-.04, 1.02), rand(-.095, .3), rand(-2, 12), rand(-3, 4), 5)
    dot(x, y, rand(.24, 1.65), choose(['#fffff0c8', '#a6eeeccd', '#fffef2e3']), rand(.2, .87))
  }
  for (let k = 0; k < 27 * more; k++) {
    const u = rand(.01, .93), from = rand(-.14, .54), to = rand(.72, .96), lift = rand(-3, 10), f = rand(.012, .087), dx = rand(-1, 3)
    const a = strand(u, from, to, lift, dx, k, 24), z = strand(u + f, to, from, lift * .9, dx, -k, 24)
    const [px, py] = a[0] as Point, [qx, qy] = a[a.length - 1] as Point, ink = k % 3 ? '#05638158' : '#f4fff8ac'
    shape(a.concat(z), lin(px, py, qx, qy, ink.slice(0, 7) + '00', ink, ink.slice(0, 7) + '00'))
  }
  yield
  // Spray disperses into the unprinted margin.
  for (let i = 0; i < 109 * more; i++) {
    const [x, y] = nappe(rnd(), rand(.78, 1.02))
    soft(x + rand(-11, 11), Math.min(y + rand(-4, 12), 431), rand(7, 27), rand(7, 22),
      choose(['#b6e0e99b', '#fff9edd4', '#fcfffac4', '#e9fbffcf']))
  }
  yield
  for (let i = 0; i < 103 * more; i++) {
    const [x, y] = nappe(rnd(), rand(.41, 1.016), rand(-6, 10), rand(-15, 21), 4), z = rand(.18, 1)
    for (let j = 0; j < 7; j++) {
      const Y = y + rand(-9, 8)
      if (Y < 447) dot(x + rand(-6, 6), Y, rand(.32, .98) * z,
        choose(['#2a767b94', '#fffef0ff', '#5788989a', '#fcfff7', '#eefeffdd']), rand(.48, 2.2) * z, -.45)
    }
  }
  for (let i = 0; i < 43; i++) {
    const [x, y] = nappe(rand(.02, 1.04), rand(.74, .99)), s = rand(-27, 26), h = rand(6, 21)
    c.beginPath()
    c.moveTo(x, y)
    c.quadraticCurveTo(x + s * .6, y - h, x + s, y + rand(-h * .9, 7))
    paint(null, choose(['#fffef4cb', '#f7fff8', '#84c6d1bb', '#ecfffa']), rand(.32, 1.2))
  }
  yield
  soft(455, 424, 22, 18, '#fff9e9ff')
  soft(461, 425, 17, 13, '#f1fcfaff')
  for (let i = 0; i < 34; i++) {
    const [x, y] = nappe(rand(.06, 1.09), rand(.58, .94), rand(0, 8), rand(-2, 9), 7)
    for (let n = 0; n < 24; n++) {
      const v = rnd(), dx = rand(-8, 8) * v, dy = rand(-11, 14) * v, r = rand(.48, 2.4) * (1 - v * .65)
      dot(x + dx, y + dy, r, choose(['#fffcf4c5', '#ecfffeb1', '#b8e9ef8e', '#ffffffcb']), r * rand(.78, 1.74), -.25)
      if (n % 4 === 0) segment(x + dx, y + dy, x + dx + 2, y + dy + rand(2, 7), '#f5fff9d9', .7)
    }
  }
  for (let i = 0; i < 70; i++) {
    const x = rand(441, 585), y = 424 - (x - 442) * .19 + rand(-4, 10), l = rand(2, 14), a = rand(-4, 1.96)
    c.beginPath()
    c.moveTo(x, y - l)
    c.quadraticCurveTo(x + a, y - 2, x - a, y + 4)
    paint(null, choose(['#fffdf1bf', '#43869b4d', '#c5e6e497', '#ffffffd4']), rand(.38, 1.24))
  }
  c.globalAlpha = 1
}
