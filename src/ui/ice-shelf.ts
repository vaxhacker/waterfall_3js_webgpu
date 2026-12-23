import type { Parameter, Settings } from '../sim/settings'
import { IceBrush, mix, type Surface } from './ice-brush'
import { faderOf, fraction, halfOf, type IceLayout, tipOf } from './ice-layout'

/** A broken bevel shows a second, slightly shifted edge under the ice. */
function bevel(brush: IceBrush, a: readonly number[], b: readonly number[], bright: boolean) {
  for (let i = 2; i < a.length; i += 2) {
    const [p, q] = [a.slice(i - 2, i), a.slice(i, i + 2)], [u, v] = [b.slice(i - 2, i), b.slice(i, i + 2)]
    const [x = 0, y = 0] = p, [x2 = 0, y2 = 0] = u
    brush.shape([...p, ...q, ...v, ...u], brush.linear(x, y, x2 + 1, y2 + .3, bright
      ? brush.pick([['#ffffff', '#cdf1ff', '#669edb'], ['#edffff', '#bbd5ff', '#eaffff'], ['#b1e0ff', '#ffffff', '#86c3eb']])
      : brush.pick([['#79c6f8', '#394aa2', '#b5d9ff'], ['#eefbff', '#69c5e9', '#3658a8'], ['#cfe8ff', '#705fb9', '#a2ddff'], ['#ccfaff', '#6198d5', '#21256e']])))
    brush.shape([...p, ...q, ...v], brush.pick(['#aef9ff', '#d6eeff', '#364b9b', 'white']), brush.range(.08, .48))
    brush.line([...p, ...v], brush.pick(['#94eaff', 'white', '#add6f0']), brush.range(.4, 1), brush.range(.36, .97))
    brush.line([...q, ...v], 'white', .7, .62)
  }
  brush.line(a, 'white', 1.45, .95)
  brush.line(b, bright ? '#84b4ec' : '#e5fcff', .83, .89)
}
function uneven(brush: IceBrush, from: number, to: number, y: number, step: number, height: number) {
  const edge = [from, y]
  for (let x = from; x < to;) {
    x = Math.min(x + brush.range(step * .35, step * 1.5), to)
    edge.push(x, y + brush.range(-height, height))
  }
  return edge
}
function flake(brush: IceBrush, edge: readonly number[], shift: number, depth: number) {
  const out = edge.map((v, i) => i % 2 ? v + depth * brush.range(.5, 1.27) : v)
  for (let i = 2; i < out.length - 2; i += 2) out[i] = (out[i] as number) + shift * brush.range(-.35, .37)
  return out
}
const moved = (points: readonly number[], x: number, y: number) => points.map((v, i) => v + (i % 2 ? y : x))

function crown(brush: IceBrush, { width: W, roof, phone }: IceLayout) {
  brush.seed = 128453
  const { ctx } = brush, edge = uneven(brush, -4, W + 4, roof - 5, W / 19, 3), b = flake(brush, edge, 32, 9), c = flake(brush, b, 40, 11)
  bevel(brush, b, c, false)
  bevel(brush, edge, b, true)
  const face = [...edge, W + 4, -1, -4, -1]
  brush.shape(face, brush.linear(W * .01, 0, W, roof, ['#c9ddff', '#f9fdff', '#e0f2ff', '#fafdff', '#eaf5ff', '#dbeaff']))
  ctx.save()
  brush.path(face, true)
  ctx.clip()
  brush.glow(W * .43, -5, W * .52, roof * 1.55, '255,255,255', .85)
  for (let j = 0; j < 31; j++) {
    const x = brush.range(-18, W), z = brush.range(34, 173), up = j % 3 === 0, y = up ? roof : -5
    brush.shape([x, y, x + z, y, x - z * .41, y + (up ? -1 : 1) * brush.range(7, 42)], brush.pick(['white', '#9fc5ff', '#98cdec', '#c3d3fd']), brush.range(.09, .32))
  }
  for (const sign of [-1, 1]) for (let j = 0; j < 12; j++) {
    const e = sign === -1 ? W : 0, h = brush.range(0, roof)
    const facet = [e, h, e + sign * brush.range(3, 19), h + brush.range(-10, 28), e + sign * brush.range(1, phone ? 16 : 39), h + brush.range(-43, 30)]
    brush.shape(facet, brush.pick(['#fff', '#efffff', '#7bb8f1', '#6b82c6']), brush.range(.13, .54))
    brush.line(facet, 'white', 1, .83)
  }
  const x = W * .303, seam = [x, roof - 4, x + W * .009, roof * .37, x + W * .025, 0]
  brush.line(seam, '#6593c6', .9, .56)
  brush.line(moved(seam, -1, 0), 'white', 1.8, .87)
  brush.shape([...moved(seam, -1, 0), x - W * .016, 0], '#819ef1', .14)
  ctx.restore()
  brush.line(edge, '#fff', 1.86)
  brush.line([-4, 1, W + 4, 1], '#fff', 2)
  for (let i = 1; i < 5; i++) brush.shine(i * W / 5, roof + brush.range(-3, 8), brush.range(4, 11), .84)
}

function floe(brush: IceBrush, layout: IceLayout, right: boolean) {
  const { width: W, height: H, foot, phone, columns } = layout, { ctx } = brush, p = phone ? .77 : 1
  brush.seed = right ? 1176803 : 6172
  ctx.save()
  if (right) {
    ctx.translate(W, 0)
    ctx.scale(-1, 1)
  }
  const half = W * .5, x = half - (phone ? 15 : 19), base = foot + (right ? 1 : -1), h = H - base
  const rim = [x - 17 * p, base + 1, x + 3, base + 12, x - 6 * p, base + .24 * h, x + 2, base + .32 * h, x - 5, base + .42 * h, x + 5 * p, base + .56 * h,
    x - 10 * p, base + .69 * h, x - 3, base + .77 * h, x - 9, base + .91 * h, x - 24 * p, H - 18]
    .map((v, i, { length }) => right && i % 2 && i < length - 1 ? v + brush.range(-11, 14) : v)
  const ridge = uneven(brush, -3, rim[0] as number, base, W / 21, 6)
  rim[1] = ridge.at(-1) as number
  const side = rim.map((v, i) => i % 2 ? v + brush.range(3, 11) : v + brush.range(5, 10) * p)
  const dark = side.map((v, i) => i % 2 ? v + brush.range(2, 12) : v + brush.range(4, 9) * p)
  const front = [...rim.slice(18), x - 55, H - 17, x - 89, H - 20, x * .48, H - 15, x * .23, H - 18, -3, H - 15], under = flake(brush, front, 27, 6)
  const face = [...ridge, ...rim.slice(2), ...front.slice(2)]
  brush.shape([-5, base + 7, x - 10, base + 10, x + 1, H, -5, H], brush.down(base, H, ['#4174b6', '#5595d6', '#253b80']))
  bevel(brush, under, flake(brush, under, 27, 15), false)
  bevel(brush, front, under, true)
  bevel(brush, side, dark, false)
  bevel(brush, rim, side, true)
  brush.shape(face, brush.linear(1, base - 16, x, H + 28, ['#b2e4ff', '#f4fcff', '#c4dfff', '#dcefff', '#96b2ff']))
  ctx.save()
  brush.path(face, true)
  ctx.clip()
  brush.rect(0, base - 6, half, h, brush.down(base, H - 16, ['#fff', '#f4fbff', 'rgba(130,170,245,.3)', '#84a5fc']), .69)
  for (let j = 0; j < 28; j++) {
    const ax = brush.range(-18, x + 5), ay = j % 2 ? H : base - 10
    brush.shape([ax, ay, ax + brush.range(2, 117), ay, ax + brush.range(-62, 112), ay + brush.range(38, 159) * (j % 2 ? -1 : 1)],
      brush.pick(['white', '#ebffff', '#98bef6', '#b6b3f7']), brush.range(.04, .19))
  }
  const split = W * (phone && !right ? .263 : .25), seam = [split + 12, base + 12, split, base + 52, split - 1, H - 52, split - 14, H - 10]
  brush.shape([...seam, split + 1, H - 14, split + 7, H - 57], '#b2d1fa', .47)
  brush.line(seam, '#829acb', .87, .44)
  brush.line(moved(seam, 1, 0), '#fff', 1, .86)
  for (const column of columns) if (column > half === right) {
    const cx = right ? W - column : column
    brush.glow(cx, base + 44, W * .15, 76, '255,255,255', .83)
    brush.glow(cx, H - 47, W * .13, 53, '248,253,255', .87)
  }
  for (let j = 0; j < rim.length - 2; j += 2) {
    const a = rim[j] as number, b = rim[j + 1] as number, dy = brush.range(-26, 27)
    const facet = [a + 4, b - 8, a - brush.range(13, 40) * p, b + dy, ...rim.slice(j + 2, j + 4)]
    brush.shape(facet, brush.pick(['#a0cbff', '#e1fcff', '#697ad0', '#67bfe8']), brush.range(.12, .62))
    brush.line(facet, '#ffffff', 1.26, .84)
    if (j % 4 === 0) brush.fracture(a, b, -brush.range(21, 56) * p, dy, .95, 1)
  }
  for (let j = 0; j < 7; j++) {
    const y = base + h * brush.random(), facet = [-6, y, brush.range(15, 37) * p, y + brush.range(-52, 49), -2, y + brush.range(6, 52)]
    brush.shape(facet, brush.pick(['#8fcaff', '#a0b9ef', 'white', '#a7eafa']), .43)
    brush.line(facet, 'white', .8, .88)
  }
  for (let j = 2; j < ridge.length; j += 2) {
    const [a = 0, b = 0, c = 0, d = 0] = ridge.slice(j - 2, j + 2)
    const lump = [a, b, c, d, c - brush.range(-8, 27), d + brush.range(4, 15), a - 6, b + brush.range(4, 11)]
    brush.shape(lump, brush.linear(a, b, c, d + 4, ['#88b5ed', '#fff', '#c0e5fd', '#f9ffff', '#88bde9']), .85)
    brush.line(lump, '#fff', 1.04, .94)
  }
  ctx.restore()
  brush.line(ridge, '#eefeff', 2.7, .98)
  brush.line(rim, 'white', 1.8, .9)
  brush.shine(x - 16, base + 1, 10, .98)
  brush.shine(x * (right ? .38 : .3), base, 9, .85)
  ctx.restore()
}

/** Ice drifts out from both shores as the pool glazes over. */
function glaze(brush: IceBrush, { width: W, sea, foot, scale }: IceLayout, live: Settings) {
  const cover = live.iceGlaze * Math.min(1, live.freeze / 60)
  brush.seed = 5521
  for (let i = 0; i < 26; i++) {
    const side = i % 2, at = (i + brush.random()) / 26, y = brush.range(sea + 9, foot - 3), depth = (y - sea) / (foot - sea)
    const w = brush.range(26, 58) * scale * (.6 + depth * .7), h = brush.range(3, 6) * (.6 + depth), x = W * (side ? 1 - at * .55 : at * .55)
    const tilt = brush.range(-.3, .3), turns = [0, .8, 1.7, 2.8, 3.6, 4.5, 5.4].map(a => a + brush.range(-.2, .2))
    if (at > cover) continue
    const plate = turns.flatMap(a => [x + Math.cos(a) * w, y + Math.sin(a + tilt) * h])
    brush.shape(moved(plate, 0, 2.6), '#2f64b4', .85)
    brush.shape(plate, brush.linear(x - w, y - h, x + w, y + h, ['#ffffff', '#bfe2ff', '#f1fbff', '#8fbcf0']), .93)
    brush.line([...plate, ...plate.slice(0, 2)], 'white', .9, .9)
  }
}

/** Rime feathers along the lip and up both banks. */
function rime(brush: IceBrush, { width: W, roof, foot, span, scale }: IceLayout, live: Settings) {
  const frost = live.frost / 100
  if (!frost) return
  brush.seed = 9091
  brush.rect(0, roof, W, span * .34, brush.down(roof, roof + span * .34, ['#f2fbff', 'rgba(222,242,255,0)']), .5 * frost)
  for (const side of [0, 1]) brush.glow(side * W, roof + span * .4, W * .1, span * .7, '232,247,255', .75 * frost)
  for (let i = 0; i < 90 * frost; i++) {
    const side = brush.random() < .5 ? 0 : 1, size = brush.range(7, 20) * (.6 + .5 * scale) * (.5 + .6 * frost)
    if (i % 2) brush.fern(side * W, brush.range(roof, foot - 90), size, (side ? Math.PI : 0) + brush.range(-1, 1), .5, 1)
    else brush.fern(W * brush.random(), roof + 4, size, Math.PI / 2 + brush.range(-.8, .8), .5, 1)
  }
}

/** The ice that frames the falls and carries the controls. */
export function paintFrame(ctx: Surface, layout: IceLayout, live: Settings) {
  const brush = new IceBrush(ctx)
  rime(brush, layout, live)
  glaze(brush, layout, live)
  crown(brush, layout)
  floe(brush, layout, false)
  floe(brush, layout, true)
}

function gem(brush: IceBrush, x: number, y: number, w: number, h: number, sideways: boolean) {
  const { ctx } = brush
  brush.glow(x, y + 3, w * 1.44, h * 1.31, '18,23,79', .62)
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(w / 14, h / 14)
  const facet = (ink: string, ...points: number[]) => brush.shape(points, ink)
  brush.shape([-14, 2, 0, -12, 14, 2, 0, 16], brush.down(-12, 16, ['#5c8cde', '#4b6a9e', '#131950']))
  brush.shape([-14, 0, 0, -14, 14, 0, 0, 14], brush.linear(0, -14, 6, 12, ['#fbffff', '#b2d6ff', '#f9ffff', '#7f99c0']))
  brush.line([-14, 0, 0, -14, 14, 0, 0, 14, -14, 0], '#263b7c', .71, .87)
  brush.shape([-11.6, 0, 0, -11.6, 11.6, 0, 0, 11.6], brush.linear(4, -10, -1, 11, ['#352396', '#334efa', '#1c2496', '#100c66']))
  facet('#96eaff', -11.6, 0, -6.1, -5.5, 0, -11.6, -1, -5.6, -5.8, -.4)
  facet('#568cfc', -11.6, 0, -6.1, -5.5, -5.8, -.4)
  facet('#987dff', 0, -11.6, 11.6, 0, 6.5, -.5, -1, -5.6)
  facet('#5841d8', 0, -11.6, -1, -5.6, 5.6, -5.7)
  facet('#151270', 11.6, 0, 0, 11.6, 4.6, 1.7)
  facet('#363ac1', -11.6, 0, 0, 11.6, -5, 1.5)
  facet('#3c9fff', -5, 1.5, 0, 11.6, 5.3, 1.2, -.5, 4)
  facet('#7062ff', 0, 11.6, 5.3, 1.2, 7, 4.8)
  brush.shape([-7, 0, -1, -6, 6, 0, -.3, 5.76], brush.linear(0, -6, 1, 5, ['#2b49f0', '#2927bd', '#120d7a']))
  brush.line([-11.6, 0, 0, -11.6, 11.6, 0, 0, 11.6, -11.6, 0], '#120c64', .75)
  brush.line([-12.3, -.5, 0, -12.78, 12.25, -.48], 'white', 1.14)
  brush.line([-5.8, 6.22, 0, 12.3, 6, 6], '#ceefff', .85)
  brush.line(sideways ? [0, -5.1, 0, 5.1] : [-5.36, 0, 5.36, 0], '#fff', 1.77)
  brush.shine(-6.9, -5.7, 3.1, .81)
  ctx.restore()
}

function rail(brush: IceBrush, layout: IceLayout, set: Settings, live: Settings) {
  const { rail: { from: x, to, y }, phone } = layout, { ctx } = brush, w = to - x, d = phone ? 10 : 12
  const fixed = x + w * set.freeze / 100, now = x + w * live.freeze / 100, kept = Math.min(fixed, now), far = Math.max(fixed, now)
  const slot = [x - 4, y - d + 4, x, y - d, to, y - d, to + 4, y - d + 4, to + 4, y + d - 4, to, y + d, x, y + d, x - 4, y + d - 4]
  brush.seed = 77
  brush.shape(moved(slot, 0, 1.7), 'white')
  brush.shape(slot, brush.down(y - d, y + d, ['#122057', '#243169', '#224786', '#17275b']))
  brush.line(slot, '#5d84bc', .95)
  ctx.save()
  brush.path(slot, true)
  ctx.clip()
  brush.rect(x - 4, y - d, kept - x + 4, d * 2, brush.down(y - d, y + d, ['#252884', '#604ecd', '#96bbff', '#4856c4', '#2a277c']))
  brush.rect(x - 3, y - d + 2, w + 6, 1, '#efffff', .43)
  brush.rect(x - 3, y + 2, kept - x + 3, 2, '#b9e8ff', .55)
  for (let i = 0; i <= 50; i++) {
    const u = x + i * w / 50, major = i % 5 === 0
    brush.line([u, y + d, u, y + d - (major ? 8 : 4)], '#e5fcff', major ? 1.3 : .64, major ? .9 : .64)
  }
  const ridge = [x - 4, y - d, x - 4, y]
  for (let i = x; i < kept; i += 3) ridge.push(i, y + brush.range(-2.4, 3.6))
  ridge.push(kept, y, kept, y - d)
  brush.shape(ridge, brush.down(y - d, y, ['#d0e6ff', '#f0ffff']), .62)
  brush.line(ridge, '#eefbff', .8, .8)
  // Frost grows from Set out to Now. A thaw leaves wet, empty rail instead.
  brush.rect(kept, y - d, far - kept, d * 2, brush.down(y - d, y + d, now > fixed ? ['#122458', '#396aa4', '#21407b'] : ['#0f3f63', '#1d7d9c', '#0f4a70']))
  ctx.beginPath()
  ctx.rect(kept, y - d, far - kept, d * 2)
  ctx.clip()
  brush.seed = 88
  if (now > fixed) {
    brush.glow(fixed + 8, y, now - fixed, 17, '145,225,255', .46)
    for (let i = 2; i < now - fixed - 8; i += 16) {
      brush.fern(fixed + i, y + d + 2, brush.range(22, 30), brush.range(-1.02, -.68), 1.12, 1)
      brush.fern(fixed + i + 6, y - d - 2, brush.range(11, 19), brush.range(.54, .86), .72, 1)
    }
    brush.fern(fixed + 2, y + 4, Math.max(1, now - fixed - 3), -.105, 1.13, 1)
  } else for (let i = now + 7; i < fixed; i += 11) brush.bead(i, y + brush.range(-3, 4), brush.range(1.6, 2.8))
  ctx.restore()
  for (let i = 0; i <= 10; i++) brush.line([x + i * w / 10, y + d + 1, x + i * w / 10, y + d + 4], '#668bb8', i % 5 === 0 ? 1.4 : 1, .82)
  brush.line([now, y - d - 1, now, y + d + 1], '#0b315c', 4)
  brush.line([now, y - d - 1, now, y + d + 1], '#86faff', 2.3)
  brush.shape([now - 5, y - d - 3, now + 5, y - d - 3, now, y - d + 3], '#0c6079')
  brush.shape([now - 4, y + d + 3, now + 4, y + d + 3, now, y + d - 2], '#087b9a')
  gem(brush, fixed, y, phone ? 12.5 : 15, phone ? 14 : 16.5, true)
}

function fader(brush: IceBrush, layout: IceLayout, x: number, key: Parameter, set: Settings) {
  const { fader: { top, bottom, value }, phone } = layout, y = faderOf(layout, key, set), a = top - 6, b = bottom + 6
  for (let i = 0; i <= 16; i++) {
    const at = mix(top, bottom, i / 16), d = i % 4 ? i % 2 ? 11 : 14 : 20
    for (const s of [-1, 1]) {
      brush.line([x + 7 * s, at + 1, x + d * s, at + 1], 'white', 1.16)
      brush.line([x + 7 * s, at, x + d * s, at], '#354677', i % 4 ? .93 : 1.24, i % 4 ? .65 : .89)
    }
  }
  brush.glow(x, y + 5, 36, 25, '46,82,173', .32)
  const slot = [x - 4, a + 3, x, a, x + 4, a + 3, x + 4, b - 3, x, b, x - 4, b - 3]
  brush.shape(moved(slot, .44, 1.66), 'white')
  brush.shape(slot, brush.across(x - 4, x + 4, ['#809cbe', '#263470', '#131c45', '#3a5789', '#abbfea']))
  brush.line([...slot, ...slot.slice(0, 2)], '#647faf', .63)
  brush.rect(x - 1.78, y, 3.56, b - y - 3, brush.across(x - 2, x + 2, ['#6469e9', '#6746dd', '#5399ff']))
  brush.line([x + 1, y, x + 1, b - 3], '#8be7ff', 1.2, .88)
  gem(brush, x, y, phone ? 15 : 17, phone ? 14 : 16, false)
  // The facet the value is engraved on.
  const w = phone ? 65 : 80, l = x - w / 2, r = x + w / 2, t = value - 14, u = value + 14
  const plate = [l, t + 6, l + 6, t, r - 5, t, r, t + 5, r, u - 6, r - 6, u, l + 5, u, l, u - 5, l, t + 6]
  brush.shape(moved(plate, 0, 2), '#ffffff')
  brush.shape(plate, brush.down(t, u, ['#466497', '#93b1db', '#c5d8ee', '#ffffff']))
  brush.shape([l + 1, t + 7, l + 7, t + 2, r - 5, t + 2, r - 1, t + 6, r - 1, u - 6, r - 7, u - 1, l + 6, u - 1, l + 1, u - 6], '#fbfdff')
}

function guide(brush: IceBrush, x: number, y: number, dx: number, dy: number) {
  const { ctx } = brush, length = Math.hypot(dx, dy), n = Math.max(1, Math.round(length / 6))
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(Math.atan2(dy, dx))
  brush.line([0, 1, length, 1], '#182463', 2.7, .73)
  brush.line([0, 0, length, 0], '#f6ffff', 1.85)
  for (let i = 1; i < n; i++) {
    const u = i * length / n, h = i % 4 ? 2.8 : 5
    brush.line([u + .5, 1.2 - h, u + .5, 1.2 + h], '#273f94', 1.3, .79)
    brush.line([u, -h, u, h], '#f4ffff', 1.15)
  }
  ctx.restore()
}
function arrow(brush: IceBrush, x: number, y: number, angle: number) {
  const { ctx } = brush
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(angle)
  brush.line([-3, -5, 2, 0, -3, 5], '#162053', 4, .88)
  brush.line([-3, -5, 2, 0, -3, 5], 'white', 2.18)
  ctx.restore()
}

/** Every grip at its setting, with the ice that results marked on the rail. */
export function paintGrips(ctx: Surface, layout: IceLayout, set: Settings, live: Settings, keys: readonly Parameter[]) {
  const brush = new IceBrush(ctx), { phone, roof, stem, belly, columns } = layout, r = phone ? 12.5 : 14
  rail(brush, layout, set, live)
  for (const [i, key] of keys.entries()) fader(brush, layout, columns[i] as number, key, set)
  const tip = tipOf(layout, set), ruler = Math.min(phone ? 86 : 115, (tip - roof) * .54), half = halfOf(layout, set)
  guide(brush, stem.x, tip - ruler, 0, ruler)
  gem(brush, stem.x, tip, r, r + 1, false)
  arrow(brush, stem.x, tip + r + 6, Math.PI / 2)
  guide(brush, belly.x - half, belly.y, half * 2, 0)
  for (const side of [-1, 1]) {
    gem(brush, belly.x + side * half, belly.y, r, r, true)
    if (fraction('iceRidge', set.iceRidge) < 1) arrow(brush, belly.x + side * (half + r + 7), belly.y, side === 1 ? 0 : Math.PI)
  }
}
