import { type Brush, between, clamp, mix, type Point } from '@waterfallsim/studio/ui/plate-brush'

const wetStone = [['#d4d8b3', '#a09979', '#4d5a4e', '#26382c'], ['#e1d4aa', '#829188', '#495e56', '#243834']] as const
const dryStone = [
  ['#fff0ca', '#c6b38b', '#897452', '#483f32'], ['#f1e6c8', '#bbb29b', '#776e5c', '#373b2d'],
  ['#e7dfbb', '#b8b291', '#7b7755', '#48483a'], ['#fffad9', '#cea579', '#957953', '#484333'],
] as const
const conifers = [
  ['#092d2c', '#1e4030', '#356039', '#51916b', '#bfc55f'], ['#0b2424', '#163e38', '#255847', '#438366', '#a3b462'],
  ['#202f19', '#314623', '#546226', '#7e954a', '#e1cf68'], ['#233f3b', '#315649', '#477657', '#7b9150', '#a9bb65'],
] as const
const leaves = [
  ['#25391c', '#445d24', '#768a2e', '#a2b051', '#d7d757', '#ffea92'], ['#182f21', '#334d1b', '#506d27', '#87a336', '#b2c44e', '#dadc72'],
  ['#403719', '#785022', '#ac4723', '#d96d23', '#edb33d', '#ffdc7a'], ['#233d25', '#475d2e', '#738d39', '#9eb84a', '#c4ce5b', '#f7e27e'],
] as const

/** Stones and plants, drawn at their foot. */
export function plants({ c, rnd, rand, choose, shape, line, segment, dot }: Brush) {
  function boulder(x: number, y: number, r: number, wet = false) {
    const h = r * rand(.54, 1.02), turn = rand(-.43, .26)
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    const [bright, lit, mid, dark] = choose<readonly [string, string, string, string]>(wet ? wetStone : dryStone)
    dot(1, .4, r * 1.3, '#162e2499', h * .39, .05)
    const a: Point = [-r, 0], b: Point = [-.91 * r, -.54 * h], d: Point = [-.46 * r, -.91 * h], e: Point = [.25 * r, -h]
    const f: Point = [.7 * r, -.8 * h], g: Point = [r, -.25 * h], i: Point = [r * .62, .1 * h], j: Point = [-.25 * r, .18 * h]
    const peak: Point = [r * rand(-.59, .06), h * rand(-.69, -.22)]
    shape([a, b, d, e, f, g, i, j], mid, dark, clamp(.09 * r, .35, .85))
    shape([a, b, d, e, peak, j], lit)
    shape([b, d, e, peak], bright)
    shape([f, g, i, j, [r * .56, -h * .39]], dark + 'd4')
    if (r > 2) {
      for (let k = 0; k < r * 1.65; k++) {
        const [px, py] = between(f, g, rand(.07, .9))
        segment(px, py, px - r * rand(.16, .48), py + .29 * h, dark + 'ac', .34)
      }
      line([b, d, e], '#fff7da', .59)
      if (r > 5) line([d, peak, [peak[0] - .34 * r, peak[1] + .32 * h]], '#6252319e', .55)
    }
    c.restore()
  }
  function grass(x: number, y: number, h: number) {
    const shade = rnd() < .62 ? ['#243c17', '#757d21', '#eee78c', '#fff0a3'] : ['#142f1d', '#3c5427', '#868e31', '#bac540']
    const lean = rand(-.25, .25)
    for (let i = 0; i < 12; i++) {
      const dx = rand(-.75, .75), size = rand(.15, 1) * h, foot = x + dx * h * .45
      const X = x + size * (dx + lean), Y = y - size * (1 - Math.abs(dx) * .48)
      shape([[foot - .45, y], [mix(X, foot, .51), Y + .33 * (y - Y)], [X, Y], [foot + .59, y]], shade[Math.floor(i / 3)] ?? '#757d21')
      if (i === 7 && h > 4 && rnd() < .6) dot(X, Y, .57, '#fff2ab', 1.18, lean)
    }
  }
  function fir(x: number, y: number, h: number, tint: number) {
    const green = conifers[tint] ?? conifers[0], hue = (i: number) => green[clamp(i, 0, 4)] ?? green[0]
    const lean = rand(-.061, .06) * h, wide = rand(.185, .27)
    shape([[x - .021 * h, y], [x + lean, y - h], [x + .022 * h, y]], '#55381f', '#272d18', clamp(h * .01, .28, 1))
    segment(x - .01 * h, y, x + lean * .69 - .007 * h, y - .67 * h, '#d2a968', h * .013)
    const n = Math.round(8 + h * .13), base = rand(.07, .23)
    const boughs: { X: number; Y: number; side: number; reach: number; drop: number; tone: number }[] = []
    for (let i = 0; i < n; i++) {
      const u = mix(1 - base, .018, (i + rand(-.3, .3)) / n)
      const X = x + lean * (1 - u), Y = y - h * (1 - u), spread = h * wide * Math.max(.01, u) ** .64
      for (const side of [-1, 1]) {
        const reach = spread * rand(.55, 1.22), drop = rand(.22, .66) * reach + h * .017
        const tone = side === 1 ? (rnd() < .78 ? 0 : 1) : (rnd() < .69 ? 1 : 2)
        const bough: Point[] = [[X, Y - h * .037], [X + side * reach * .55, Y + drop * .52], [X + side * reach, Y + drop]]
        const steps = Math.ceil(4 + reach * .32)
        for (let j = steps; j >= 0; j--) {
          const v = j / steps
          bough.push([X + side * reach * v, Y + drop * v + rand(.014, .091) * h * (1 - .76 * v)])
        }
        shape(bough, hue(tone), green[0], .26)
        boughs.push({ X, Y, side, reach, drop, tone })
      }
    }
    for (const { X, Y, side, reach, drop, tone } of boughs) {
      segment(X + side * reach * .25, Y + drop * .44, X + side * reach, Y + drop, green[0], .39)
      for (let j = 0; j < reach * .55 + 2; j++) {
        const f = rnd() ** .75, a = X + side * reach * f, D = Y + drop * f
        const size = rand(.024, .071) * h * (1 - .49 * f), over = side * rand(.44, .99) * size
        const lit = side < 0 && rnd() < .38 || rnd() < .1
        shape([[a, D + size * .42], [a + over, D - size * .12], [a + over * .57, D - size], [a - over * .11, D]],
          hue(lit ? clamp(tone + 2, 2, 4) : tone + 1))
        if (lit) segment(a + over * .5, D - size, a + over * .7, D - size * .3, hue(rnd() < .63 ? 4 : 3), .4)
        segment(a, D, a + over * .64, D + size, hue(tone), .38)
      }
    }
    line([[x + lean - 1, y - h * .935], [x + lean, y - h * 1.014], [x + lean + .3, y - h * .976]], green[1], .73)
  }
  function crown(x: number, y: number, h: number, tint: number, bush = false) {
    const green = leaves[tint] ?? leaves[0], hue = (i: number) => green[clamp(i, 0, 5)] ?? green[0]
    const W = h * rand(.28, .45) * (bush ? 1.36 : 1), H = h * (bush ? .5 : .37)
    const cx = x + rand(-.18, .18) * W, cy = y - h + H
    if (!bush) {
      shape([[x - .039 * h, y], [x - .033 * h, y - .31 * h], [cx, cy], [x + .043 * h, y]], rnd() < .38 ? '#9f8250' : '#544031', '#2c261e', .5)
      segment(x - .029 * h, y - .7, x - .011 * h, y - .47 * h, '#ffe6b8', h * .024)
      for (let i = 0; i < 9; i++) {
        const f = rand(-1, 1)
        line([[x, y - rand(.06, .3) * h], [x + f * .43 * W, cy + H * .68], [cx + W * f, cy + rand(-.6, .48) * H]], '#3a2919', rand(.45, .91))
      }
    }
    dot(cx, cy, W * .9, green[0], H * .94)
    const lobes = Array.from({ length: 29 }, (_, j) => {
      const a = j * 2.4, s = Math.sqrt(j / 29), u = s * Math.cos(a), v = s * Math.sin(a)
      return { X: cx + W * u * .87, Y: cy + H * v * .85, R: rand(.21, .44) * W, shade: u + v }
    }).sort((a, b) => b.shade - a.shade)
    for (const { X, Y, R, shade } of lobes) {
      const tone = clamp(Math.floor(1.4 - (shade + rand(-.51, .39)) * 1.54), 0, 3)
      dot(X, Y, R, hue(tone), R * .83)
      for (let j = 0; j < 15 + R * 2.6; j++) {
        const f = rand(0, 2 * Math.PI), D = R * Math.sqrt(rnd()) * 1.12, dx = Math.cos(f) * D, dy = Math.sin(f) * D
        const l = Math.floor(tone + .75 - (dx + dy) * 1.3 / R + rand(-.61, .55))
        dot(X + dx, Y + dy * .9, rand(.12, .48) * Math.sqrt(R) + .18, hue(l), rand(.3, .95), rand(-1.4, 1))
        if (j % 5 === 0) segment(X + dx, Y + dy * .9, X + dx + 1, Y + dy * .9 + .9, hue(clamp(l, 0, 5) - 1), .34)
      }
    }
    if (bush) return
    for (let j = 0; j < 6; j++) {
      const u = rand(-1, 1), a = cy + rand(.27, .8) * H
      line([[x, y - h * .215], [cx + u * .34 * W, cy + H * .9], [cx + u * .71 * W, a], [cx + u * W * .72, a - 3]], '#312813c2', rand(.37, .84))
    }
  }
  return { boulder, grass, fir, crown }
}
