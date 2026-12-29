import type { Settings } from '@waterfallsim/studio/scene/settings'
import { clamp, IceBrush, ripple, type Surface } from '@waterfallsim/studio/ui/ice-brush'
import type { Tip } from '@waterfallsim/studio/ui/ice-blades'
import type { Falls } from '@waterfallsim/studio/ui/ice-layout'

/** The three channels that keep running longest. */
const channels = [.147, .519, .868] as const

/** The cascade and its pool. Only a new size paints this again. */
export function paintFalls(ctx: Surface, layout: Falls) {
  const { width: W, height: H, roof, sea, foot, scale } = layout, brush = new IceBrush(ctx)
  const drop = sea - roof, wide = 640, high = Math.ceil(sea + 6)
  const image = new OffscreenCanvas(wide, high), sheet = image.getContext('2d') as OffscreenCanvasRenderingContext2D
  const data = sheet.createImageData(wide, high), px = data.data
  for (let y = 0, i = 0; y < high; y++) {
    const t = clamp((y - roof) / drop), splash = t ** 4
    for (let x = 0; x < wide; x++, i += 4) {
      const meander = ripple(x * .024, y * .014), q = x + meander * (.63 + t * 1.9) + ripple(x * .19, y * .034) * (.27 + t)
      const xr = q + Math.sin(y * .013 + 2) * 1.25, spot = ripple(xr * .36, y * .006), flute = ripple(xr * .107, 6 + y * .003), chaos = ripple(q * .47, y * .071)
      const channel = Math.max(0, 1 - Math.abs(xr - 96) / 34, .86 - Math.abs(xr - 122) / 19, 1 - Math.abs(xr - 336) / 38, .92 - Math.abs(xr - 308) / 31,
        .76 - Math.abs(xr - 355) / 28, 1 - Math.abs(xr - 556) / 42, .72 - Math.abs(xr - 536) / 31)
      const broad = Math.max(0, 1 - Math.abs(xr - 315) / 160, 1 - Math.abs(xr - 102) / 140, 1 - Math.abs(xr - 535) / 104)
      const gleam = Math.max(0, .56 + .36 * flute + .3 * spot + .13 * chaos + .2 * ripple(xr * .027, 10 + y * .004))
      const bright = channel * gleam * gleam * (.88 + .28 * meander + .12 * spot) + .055 * spot + .026 * chaos
      const fog = clamp(1.24 * splash * (.46 + .4 * channel + .3 * broad + .21 * ripple(q * .035, y * .045))) + .065 * meander * (t + .4)
      const iris = .5 + .5 * Math.sin(x * .031 + y * .006)
      px[i] = 6 + 8 * iris + 10 * broad + 110 * bright + fog * 131
      px[i + 1] = 11 + 16 * iris + 22 * broad + 177 * bright + fog * 146
      px[i + 2] = 48 + 38 * iris + 49 * broad + 161 * bright + fog * 153
      px[i + 3] = 255
    }
  }
  sheet.putImageData(data, 0, 0)
  ctx.drawImage(image, 0, 0, W, high)
  brush.seed = 32781
  // Tapered strands speed up below the lip.
  for (let j = 0; j < 780; j++) {
    const at = brush.pick([.145, .172, .487, .523, .53, .855, .88, .63, .012, .28]), x = W * (at + (brush.random() + brush.random() - 1) * .06)
    const t = brush.random(), y = roof + drop * t, length = brush.range(5, 88) * (.22 + t * .89), w = brush.range(.15, 1.15), dx = brush.range(-2.7, 2.7)
    brush.shape([x, y, x + w * .5 + dx * .42, y + length * .42, x + dx, y + length, x - w + dx * .5, y + length * .53],
      brush.pick(['#defaff', '#c1ecff', '#74dbff', '#ffffff']), brush.range(.06, .42))
  }
  for (const at of channels) {
    brush.glow(at * W, sea - 5, W * .13, 70, '178,245,255', .43)
    brush.glow(at * W, sea - 2, W * .092, 14, '239,255,255', .96)
    for (let k = 0; k < 420; k++) {
      const x = at * W + brush.range(-65, 65) * scale, d = (1 - brush.random()) ** 2, y = sea - 1 - d * brush.range(5, 93)
      const size = brush.range(.19, 1.12) * (1.22 - d * .48), alpha = brush.range(.22, .92)
      if (k % 8 === 1) brush.glow(x, y, 10, 5, '206,247,255', alpha * .3)
      brush.oval(x, y, size, size * 1.18, '#f1ffff', alpha)
    }
  }
  brush.rect(0, sea - 2, W, H - sea + 2, brush.down(sea - 5, foot + 25, ['#7ac4fb', '#367fcd', '#142f77', '#24418a', '#091a4e']))
  brush.glow(W * .5, foot + 80, 40, 125, '73,129,218', .74)
  for (let j = 0; j < 136; j++) {
    const l = brush.range(3, 24), x = W * .5 + brush.range(-42, 42), y = brush.range(foot + 15, H)
    brush.shape([x - l, y, x + 2, y - .9, x + l, y - 1, x + l * .6, y + .3, x, y + .7], brush.pick(['#76dcff', '#152269', '#a1eaff', '#16296c']), brush.range(.1, .64))
  }
  for (const at of [.14, .34, .52, .691, .89]) {
    brush.glow(at * W, sea + 10, scale * (at === .52 ? 80 : 54), 67, '104,232,255', .65)
    brush.glow((at + .086) * W, sea + 16, scale * 48, 85, '14,16,83', .66)
  }
  for (let j = 0; j < 1750; j++) {
    const t = brush.random() ** 1.65, x = brush.range(-8, W + 8), y = sea - 3 + t * (foot - sea + 63), l = brush.range(.5, 22) * (.45 + 1.6 * t)
    const ink = ripple(x * .036, y * .66) < 0 ? brush.pick(['#182561', '#071a47', '#291960']) : brush.pick(['#6dd7fc', '#ebfdff', '#bbdfff', '#91adfa'])
    brush.shape([x - l, y, x - 1, y - .22 - t * brush.random(), x + l * .87, y + .06, x + l * .4, y + brush.random() * .7], ink, brush.range(.12, .78))
  }
  for (const at of channels) {
    brush.glow(at * W, sea + 2, 56, 8, '198,242,255', .8)
    for (let i = 0; i < 18; i++) {
      const w = brush.range(6, 37)
      brush.oval(at * W + brush.range(-19, 19), sea + 1 + brush.range(-2, 10), w, w * .08, '#dbfaff', brush.range(.16, .81), brush.range(.25, 1.1))
    }
  }
  brush.shine(W * .145, sea + 4.5, 8, .99)
  brush.shine(W * .494, sea + 11, 5, .94)
  brush.shine(W * .798, sea + 7, 9, .9)
}

const light = ['#dcfaff', '#91dfff', '#fff', '#7bd9ff'] as const

/** The threads, the spray and the drops. The only part drawn again while the
 * scene runs. Both clocks count milliseconds. */
export function paintRunning(ctx: Surface, layout: Falls, live: Settings, flow: number, tips: readonly Tip[], ms: number, dripped: number) {
  const { width: W, roof, sea, span, scale: s } = layout, brush = new IceBrush(ctx)
  const open = clamp((100 - live.freeze) / 28) * clamp(flow * 1.4)
  if (flow < 1) brush.rect(0, roof, W, sea - roof, brush.down(roof, sea, ['#0c1440', '#0d1a4e', '#17306b']), .9 * (1 - flow))
  brush.seed = 84627
  if (open > 0) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, roof, W, sea - roof + 2)
    ctx.clip()
    for (let i = 0; i < 314; i++) {
      const [at, spread, bend] = ([[.154, 25, 12], [.512, 44, -9], [.862, 33, 9]] as const)[i % 3] as readonly [number, number, number]
      const u = brush.range(-1, 1), t = (brush.random() + ms / brush.range(1130, 1720)) % 1, y = roof + span * (.21 * t + .79 * t * t)
      const length = brush.range(8, 56) * (.32 + t * 1.3), w = brush.range(.18, 1.48)
      const x = at * W + s * (u * spread + (1 - t) * bend + Math.sin(t * 9 + i) * 1.9 + u * t * 6), dx = s * (brush.range(-1.3, 1.3) + u * t * 1.8)
      brush.shape([x, y - length, x + w * .62, y - length * .4, x + dx, y, x - w * .42, y - length * .31], light[i % 4] as string, brush.range(.12, .66) * open)
      if (i % 5 === 0) brush.oval(x + dx, y, w * .6, w * 1.5, '#f4ffff', .68 * open)
    }
    ctx.restore()
    for (let i = 0; i < 180; i++) {
      const t = (brush.random() + ms / brush.range(410, 850)) % 1, x = (channels[i % 3] as number) * W + s * (brush.range(-18, 18) + t * brush.range(-55, 55))
      const r = brush.range(.3, 1.37)
      brush.oval(x, sea - t * (1 - t) * brush.range(12, 105), r, r * 1.16, light[i % 4] as string, brush.range(.45, 1) * open)
    }
    for (let i = 0; i < 21; i++) {
      const t = (brush.random() + ms / brush.range(950, 2100)) % 1, w = (6 + 54 * t) * s
      brush.oval((channels[i % 3] as number) * W + brush.range(-13, 13), sea + 1 + t * 12, w, w * .091, light[i % 4] as string, (1 - t) * .86 * open, .72)
    }
  }
  // Meltwater gathers at a tip, then falls faster and faster.
  if (live.iceDrip > 0 && live.freeze < 99.5) tips.forEach(({ x, y, wet }, i) => {
    const t = (i * .37 + dripped / 2600) % 1, gather = Math.min(1, t / .55), fall = Math.max(0, (t - .55) / .45) ** 2
    brush.bead(x, y + 3.2, 1.6 + 1.7 * gather * (fall ? .2 : 1))
    if (fall && wet === 2) brush.bead(x, y + 5 + fall * (sea - y - 5), 2.3)
  })
}
