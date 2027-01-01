import { riverShoal } from '@waterfallsim/studio/scene/channel'
import { riverSurface } from '@waterfallsim/studio/scene/environment'
import { type Brush, between, clamp, mix, noise, type Point, wash } from '@waterfallsim/studio/ui/plate-brush'
import { type Block, beyond, corner, sheetHeight, sheetWidth, stationOf } from '@waterfallsim/studio/ui/river-block-map'
import { plants } from '@waterfallsim/studio/ui/river-block-plants'

/** Stones that break the surface, placed along and across the river. */
const stones = [[.67, .19, 2], [1.04, .25, 3], [1.39, .85, 2], [1.5, .2, 5], [1.46, .13, 3], [1.54, .29, 2], [1.68, .85, 5], [1.72, .76, 3],
  [1.95, .13, 4], [2.33, .15, 6], [2.4, .22, 3], [2.32, .87, 5], [2.59, .93, 3], [2.74, .35, 5], [2.79, .3, 3], [3.14, .15, 8],
  [3.2, .2, 4], [3.46, .76, 4], [3.39, .81, 2], [3.75, .29, 6], [3.79, .37, 4], [3.85, .21, 4], [3.93, .73, 5]] as const

/** Fine grain on the water. The currents on top of it
 * follow the live channel, including the eddies behind individual stones. */
export function* paintGrain({ reseed, rand, choose, segment, soft }: Brush) {
  reseed(6047)
  for (let i = 0; i < 92; i++) {
    soft(rand(115, 545), rand(55, 331), rand(22, 75), rand(9, 32),
      choose(['#70ddd58e', '#c4f5d272', '#08456685', '#25698987', '#0966828c', '#77d5c285']), rand(-.48, .34))
  }
  yield
  for (let i = 0; i < 3800; i++) {
    const x = rand(70, 575), y = rand(50, 354)
    segment(x, y, x + rand(.4, 6), y + rand(-.7, 1), choose(['#103c536b', '#e6ffff79', '#b6f0de62']), rand(.3, 1))
    if (i % 900 === 899) yield
  }
}

/** Keep the same streaks through a drag. Changes to one kind of stroke
 * mustn't reshuffle the random sequence for another. */
export function paintWater(b: Brush, { s, speed, river, at, reach }: Block, grain: OffscreenCanvas) {
  const { c, reseed, rnd, rand, choose, lin, shape, line, segment, dot, clip } = b
  const [turbulence, chop, foam] = riverSurface(s)
  const current = s.riverEnabled ? clamp(Math.abs(speed)) : 1
  const milk = clamp(foam / .85 * current, 0, 2.35), eddy = .007 + .035 * turbulence * s.rapids
  const wave = Math.min(1.5, chop * s.rapids * current), drag = s.riverShear
  shape(river, lin(211, 58, 230, 304, '#80b4a5', '#308685', '#459f9c', '#116578', '#56bab0', '#187c84'), '#233f3a', 1.4)
  clip(river)
  c.drawImage(grain, 0, 0, sheetWidth, sheetHeight)
  // Deeper channels lose the reflected light from the gravel bed.
  const depth = s.riverDepth - .75
  c.globalAlpha = .58 * Math.tanh(1.35 * Math.abs(depth))
  c.fillStyle = depth > 0 ? '#001c39' : '#d1d891'
  c.fillRect(0, 0, sheetWidth, sheetHeight)
  c.globalAlpha = 1
  for (const near of [false, true]) {
    const top = near ? 2.94 : 4
    for (const v of [.04, .09, .17, .24]) {
      shape(reach(0, top, near ? 1 - v : v, 50).concat(reach(top, 0, near ? 1.07 : -.07, 50)), '#072f3d37')
    }
  }
  if (s.riverSilt) {
    c.globalAlpha = s.riverSilt * .78
    shape(river, '#976e3b')
    c.globalAlpha = 1
  }
  reseed(523)
  for (let i = 0; i < 210; i++) {
    const t = rand(.05, 4), side = rand(-1, 1), v = .5 + side * .5 * (1 - drag * .3 * rnd())
    const length = rand(.021, .245) * (i < 44 ? 2.6 : 1) * (1 - drag * .6 * Math.abs(side))
    const path = reach(t, t + length, v, 5, 0, rand(-eddy, eddy) * (1 + drag))
    line(path, choose(['#fcfff1ac', '#d6faff99', '#cefff9bd', '#84d7d781', '#0c4e678e', '#0a506e8d', '#cbfff494']),
      rand(.35, 1.1) * clamp(.42 + t * .25) * (i < 44 ? 2.1 : 1))
    const [x, y] = at(t, v), l = rand(1.5, 6.2) * clamp(t) * (.8 + .45 * wave)
    const crest: Point = [x, y - l * wave * .55], tip: Point = [x + l, y + rand(-.5, .5)]
    // As the chop rises a dark lee appears under the curling white cap.
    if (wave > .1) shape([crest, tip, [x - l * .36, y + l * wave * .56]], '#073d508f')
    line([[x - l, y], crest, tip], choose(['#fffed6cb', '#e1fffebf', '#e6fff9dc', '#0c546d87']), .42 + wave * 1.17)
  }
  reseed(1103)
  for (let i = 0; i < 268 * s.rapids ** 1.5 * milk * (.7 + .3 * turbulence); i++) {
    const t = rand(.03, 3.96), v = rand(.03, .97)
    line(reach(t, t + rand(.015, .13), v, 4, 0, rand(-eddy, eddy)), '#ffffffe3', rand(.46, 2.2) * clamp(.42 + t * .25))
  }
  // Riffles break over the same bars as in the scene.
  reseed(493)
  for (let i = 0; i < 810 * s.riverRiffles; i++) {
    const t = rand(.03, 3.96), v = rand(.02, .98), wide = rand(.02, .085), bow = rand(.006, .025)
    const width = rand(.55, 2) * clamp(.42 + t * .25), white = rnd() < (.3 + s.rapids) * milk
    if (rnd() > riverShoal(s, stationOf(t) * s.riverLength, .5 - v) * 1.5) continue
    line([at(t, v), at(t + bow, v + wide * .5), at(t, v + wide)], white ? '#ffffffe0' : '#c9f3e4a8', width)
  }
  const { boulder } = plants(b)
  for (const [t, v, size] of stones) {
    const r = size * s.rapids * 1.33, [x, y] = at(t, v)
    if (r < .35) continue
    reseed(140 + size)
    dot(x, y, r * 1.9, '#052b3377', r * .7)
    for (const side of [-1, 1]) {
      const offset = side * r / (t < 2 ? 54 : 97)
      line(reach(t - .014, t + .12, v + offset, 6, 0, side * .02), '#17393d9a', r * .45)
      if (milk) line(reach(t, t + .1, v + offset, 5, 0, side * .017), '#fffff7ce', milk * .92)
    }
    boulder(x, y, r, true)
    segment(x - r, y + .3, x + r, y, '#e9ffffcf', .85)
  }
  line(river, '#b8eee4c9', 1.6)
  if (s.freeze) {
    c.globalAlpha = s.freeze / 130
    shape(river, '#e8f6fb')
    c.globalAlpha = 1
  }
  c.restore()
}

/** The water seen through the cut, down to its bed. */
export function paintSection(b: Brush, { s, end, cutY, bedY }: Block) {
  const { c, reseed, rand, choose, lin, shape, line, segment, dot, clip } = b
  const { boulder } = plants(b)
  reseed(133)
  const from = end - 26, depth = bedY(395) - cutY(395)
  const top = (x: number) => cutY(x) - 8 * clamp((end - x) / 26)
  const bed: Point[] = [], under: Point[] = [], surface: Point[] = []
  for (let x = from; x <= 407; x += 2) {
    bed.push([x, bedY(x)])
    under.push([x, bedY(x) + 9 + wash(x / 8, 50) * 2])
    surface.push([x, top(x)])
  }
  shape(bed.concat(under.reverse()), '#af8752', '#58391e', .8)
  for (let i = 0; i < 72; i++) {
    const x = rand(from + 1, 408), y = bedY(x) + rand(0, 8), r = rand(.53, 2.9)
    dot(x, y, r, choose(['#674e34', '#ab8553', '#dbad70', '#e3cea5', '#ad7041', '#806443']), r * rand(.33, .88), rand(-.7, .9), '#322e209c', .48)
    if (r > 1.8) segment(x - r * .4, y - r * .44, x + r * .44, y - r * .39, '#fff5b89a', .52)
  }
  const middle = (end + 406) / 2, basin = surface.concat([...bed].reverse())
  shape(basin, lin(middle, cutY(middle) - 3, middle - .18 * depth, cutY(middle) + depth + 6,
    '#b7f6e8', '#4cbbb3', '#188490', '#145470', '#143c48'), '#123f4c', 1)
  clip(basin)
  for (let j = 0; j < 34; j++) {
    const x = rand(from, 410), y = cutY(x), k = rand(1, 7), drift = rand(-19, -3)
    shape([[x, y], [x + k, y], [x + k + drift, y + depth * 1.23], [x + drift - k, y + depth * 1.23]],
      lin(x, y, x, y + depth, choose(['#f1ffdcb1', '#abf5cf6d', '#008fa555', '#eafedc56']), '#10bcbe00'))
  }
  for (let i = 0; i < 40; i++) {
    const x = rand(from, 410), y = cutY(x) + rand(0, depth * 1.12)
    segment(x, y, x + rand(2, 18), y + rand(.2, 2.9), choose(['#00446566', '#bef8ea71', '#84eadd55']), rand(.3, .76))
  }
  // A thin shaft of refracted light catches the pebbles just above the bed.
  line(bed.map(([x, y]) => [x, y - 2]), '#87d0baaa', 2.5)
  const span = 407 - from
  // Larger stones take more strokes. Keep the next stone in the same place as depth changes.
  for (let i = 0; i < span * .19; i++) {
    reseed(371 + i * 7919)
    const x = rand(from, 412)
    boulder(x, bedY(x) + rand(-.7, 3.8), rand(1.4, 8) * clamp(depth / 30, .3), true)
  }
  if (s.riverSilt) {
    c.globalAlpha = s.riverSilt
    shape(basin, lin(middle, cutY(middle) - 4, middle - 8, cutY(middle) + depth, '#a5865add', '#8f6b41'))
    c.globalAlpha = 1
  }
  reseed(647)
  for (let i = 0; i < 45; i++) {
    const x = rand(from, 407), r = rand(.19, .99)
    dot(x, rand(cutY(x), bedY(x)), r, choose(['#fff9ddb0', '#adefeeb8', '#133d5050']), r * .85)
  }
  line(surface.map(([x, y]) => [x, y + 1]), '#fffdec', 2.4)
  for (let x = from + 10; x < 406; x += 3) {
    const y = cutY(x)
    segment(x, y + rand(.5, 1.4), x + rand(1, 3.5), y + rand(1.6, 3.4), '#c9fcf4b9', rand(.52, 1.21))
  }
  c.restore()
  line(surface, '#105063', 1.26)
  line(surface.map(([x, y]) => [x + 1, y - .7]), '#dcfffc', .77)
}

/** One place on the falling sheet, `u` from the far bank and `t` down the drop. */
export function cascade(rapids: number, u: number, t: number, lift = 0, dx = 0, phase = 0): Point {
  const fray = rapids * .86, ripple = wash(u * 16, t * 6 + phase) * fray
  const x = mix(beyond[0], corner[0], u), y = mix(beyond[1], corner[1], u)
  const run = 70 - 7 * u + noise(u * 7, 78) * 11 + noise(u * 26, 73) * 4
  return [x + run * t * (1.4 - .4 * t) + dx * t + ripple * (1 + 3 * t),
    y + t * (21 - 6 * u) + (t > 0 ? t * t * (388 + 2 * u - 21 + 6 * u - y) : 0) - lift * t * (1.4 - t) + ripple * (1.4 + 3 * t)]
}

/** The brink is fixed in this projection. Paint the detailed curtain and
 * spray once. The wet edge below it still follows the actual bed. */
export function* paintCurtain(b: Brush) {
  const { c, reseed, rnd, rand, choose, lin, paint, shape, line, segment, dot, soft } = b
  const nappe = (u: number, t: number, lift = 0, dx = 0, phase = 0) => cascade(.3, u, t, lift, dx, phase)
  const strand = (u: number, from: number, to: number, lift: number, dx: number, phase: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => nappe(u, mix(from, to, i / steps), lift, dx, phase))
  reseed(945)
  shape([corner, beyond, ...strand(0, 0, 1, 0, 0, 0, 40), ...strand(1, 1, 0, 0, 0, 0, 40)],
    lin(427, 298, 491, 412, '#217984', '#0e525e', '#21606b', '#81bdc1', '#f7faf1'), '#25535a', .9)
  // Broken seams between bright sheets reveal the cliff through the water.
  for (let i = 0; i < 140; i++) {
    const u = i / 140, f = rand(.015, .075), t0 = rand(-.16, -.01), t1 = rand(.76, 1.04)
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
  for (let i = 0; i < 609; i++) {
    const u = rand(-.018, 1.01), dark = rnd() < .19, t0 = rand(-.32, .64), t1 = Math.min(1.06, t0 + rand(.12, .73))
    const lift = rand(-6, 13), dx = rand(-1.5, 3), phase = rand(-.13, .13), v = rand(.001, .024)
    const ink = choose(dark ? ['#15465a8a', '#00576871', '#16445b9b'] : ['#e4fffeab', '#c8fdffbd', '#ffffeeea', '#e9ffffed', '#eaffffc2'])
    if (i % 3) line(strand(u, t0, t1, lift, dx, phase, 14), ink, dark ? rand(.26, .74) : rand(.32, 1.18))
    else shape(strand(u, t0, t1, lift, dx, phase, 16).concat(strand(u + v, t1 - .06, t0 + .06, lift, dx, phase, 16)), ink)
    if (i % 150 === 149) yield
  }
  for (let i = 0; i < 270; i++) {
    const [x, y] = nappe(rand(-.04, 1.02), rand(-.095, .3), rand(-2, 12), rand(-3, 4), 5)
    dot(x, y, rand(.24, 1.65), choose(['#fffff0c8', '#a6eeeccd', '#fffef2e3']), rand(.2, .87))
  }
  for (let k = 0; k < 27; k++) {
    const u = rand(.01, .93), from = rand(-.14, .54), to = rand(.72, .96), lift = rand(-3, 10), f = rand(.012, .087), dx = rand(-1, 3)
    const a = strand(u, from, to, lift, dx, k, 24), z = strand(u + f, to, from, lift * .9, dx, -k, 24)
    const [px, py] = a[0] as Point, [qx, qy] = a[a.length - 1] as Point, ink = k % 3 ? '#05638158' : '#f4fff8ac'
    shape(a.concat(z), lin(px, py, qx, qy, ink.slice(0, 7) + '00', ink, ink.slice(0, 7) + '00'))
  }
  yield
  // Spray disperses into the unprinted margin.
  for (let i = 0; i < 109; i++) {
    const [x, y] = nappe(rnd(), rand(.78, 1.02))
    soft(x + rand(-11, 11), Math.min(y + rand(-4, 12), 431), rand(7, 27), rand(7, 22),
      choose(['#b6e0e99b', '#fff9edd4', '#fcfffac4', '#e9fbffcf']))
  }
  yield
  for (let i = 0; i < 103; i++) {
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
}

/** A trickle thins the sheet, and no flow leaves the rock bare. */
export function paintFalls({ c, reseed, rnd, rand, choose, shape, lin, line }: Brush, { s, bedY, flow, speed }: Block, curtain: OffscreenCanvas) {
  const amount = s.riverLinked && speed < 0 ? 0 : clamp(flow / .8)
  if (!amount) return
  reseed(945)
  c.globalAlpha = amount
  // The visible cross section of the outflow bows away from the bed.
  const top = Array.from({ length: 35 }, (_, i) => cascade(.3, 1, .94 * i / 34)), drop = bedY(406) - 320, under: Point[] = [[406, 320 + drop]]
  for (let i = 1; i <= 34; i++) {
    const t = i / 34
    under.push([406 + 47 * t, 320 + drop + 12 * t + (93 - drop) * t * t])
  }
  shape(under.concat([...top].reverse()), lin(410, 326, 449, 420, '#5dbec7', '#14677a', '#075269', '#488c9d', '#b1dfe4'), '#1e5158', .8)
  for (let j = 0; j < 21; j++) {
    const u = rnd(), Y = 320 + u * drop, P = between(top[34] as Point, under[34] as Point, u)
    const from = rand(.01, .76), to = Math.min(from + rand(.11, .68), .99)
    line(Array.from({ length: 8 }, (_, i): Point => {
      const t = mix(from, to, i / 7)
      return [mix(405, P[0], t) + rand(-.96, .96), Y + (13 - 7 * u) * t + (P[1] - Y - 10) * t * t + rand(-1, 1)]
    }), choose(['#15455aa8', '#d2fdffae', '#e8ffffb4', '#5eb7cecd']), rand(.3, .97))
  }
  line(top, '#fcfff6', 1.5)
  c.drawImage(curtain, 0, 0, sheetWidth, sheetHeight)
  c.globalAlpha = 1
}
