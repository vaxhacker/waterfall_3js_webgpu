import type { Settings } from '@waterfallsim/studio/scene/settings'
import { IceBrush, mix, type Surface } from '@waterfallsim/studio/ui/ice-brush'
import { navy, paintLettering, paintSlogan, red } from '@waterfallsim/studio/ui/ice-letters'
import type { Chest, Falls, Part } from '@waterfallsim/studio/ui/ice-layout'

const chrome = ['#ffffff', '#c3ccd4', '#f7fafc', '#77838f', '#e3e9ee', '#aab5bf', '#ffffff', '#6d7884'] as const
const bands = [0, .14, .3, .38, .46, .7, .82, 1] as const

function plate(brush: IceBrush, x: number, y: number, w: number, h: number, r: number, thick: number) {
  brush.cast('rgba(25,35,60,.5)', 7, 4, () => brush.round(x, y, w, h, r, '#8c98a4'))
  brush.round(x, y, w, h, r, brush.linear(x, y, x + w * .35, y + h, chrome.map((color, i) => [bands[i] ?? 1, color] as const)), '#59646f', .8)
  brush.round(x + thick * .42, y + thick * .42, w - thick * .84, h - thick * .84, r - thick * .4, undefined, 'rgba(255,255,255,.95)', 1.6)
}
/** A screw that has wept a little rust down the enamel. */
function screw(brush: IceBrush, x: number, y: number, turn: number) {
  brush.rect(x - 11, y - 11, 22, 26, brush.radial(x, y, 11, ['rgba(150,74,22,.42)', 'rgba(150,74,22,.13)', 'rgba(150,74,22,0)'], x, y + 1))
  brush.disc(x, y, 4.6, brush.radial(x, y, 5, ['#fff', '#b7bfc6', '#6d757d'], x - 1.5, y - 1.5), '#4f565d', .7)
  const dx = 3.2 * Math.cos(turn), dy = 3.2 * Math.sin(turn)
  brush.line([x - dx, y - dy, x + dx, y + dy], '#4f565d', 1.3)
}

function sign(brush: IceBrush, { width: W, sign: bottom, margin: m, letters, slogan, phone }: Chest) {
  const h = bottom - 8, middle = bottom * .62
  brush.cast('rgba(30,30,60,.35)', 4, 2, () => brush.round(m, 8, W - m * 2, h, 14, '#fff'))
  brush.round(m, 8, W - m * 2, h, 14)
  brush.clipped(() => {
    brush.rect(0, 0, W, bottom, brush.down(0, bottom, ['#7fc6e2', '#b9e0ea', '#e8f1e6']))
    for (let i = 0; i < 40; i += 2) {
      const a = i / 40 * Math.PI * 2, b = a + Math.PI / 20
      brush.shape([W / 2, middle, W / 2 + Math.cos(a) * W, middle + Math.sin(a) * W, W / 2 + Math.cos(b) * W, middle + Math.sin(b) * W], '#fffffa', .5)
    }
    // Years of afternoon sun from one side.
    brush.rect(0, 0, W, bottom, brush.radial(W * .95, 0, W * .7, ['rgba(255,247,214,.85)', 'rgba(255,247,214,.25)', 'rgba(255,247,214,0)']))
    brush.seed = 77
    for (let i = 0; i < 260; i++) brush.oval(brush.range(0, W), brush.range(0, bottom), brush.range(.3, 1.6), brush.range(.3, 1.1), i % 3 ? '#fffdf0' : '#8a7850', brush.range(.1, .4))
  })
  brush.round(m + 3, 11, W - m * 2 - 6, h - 6, 11, undefined, navy, phone ? 2.2 : 2.6)
  brush.round(m + 7.5, 15.5, W - m * 2 - 15, h - 15, 8, undefined, red, 1.2)
  paintLettering(brush, letters)
  paintSlogan(brush, slogan.x, slogan.y, slogan.size)
}

function slot(brush: IceBrush, part: Part) {
  if (part.kind === 'lever') {
    const { x, from, to } = part
    for (let i = 0; i <= 8; i++) for (const side of [-1, 1]) {
      const y = mix(from, to, i / 8), long = i % 4 === 0
      brush.line([x + side * 10, y, x + side * (long ? 19 : 15), y], navy, long ? 2 : 1.2)
    }
    brush.round(x - 6, to - 9, 12, from - to + 18, 6, brush.across(x - 6, x + 6, ['#7b8691', '#fbfdfe', '#929da8']))
    brush.round(x - 3, to - 6, 6, from - to + 12, 3, '#14182a')
  } else if (part.kind === 'slide') {
    const { y, from, to } = part
    brush.round(from - 8, y - 5, to - from + 16, 10, 5, brush.down(y - 5, y + 5, ['#7b8691', '#fff', '#929da8']))
    brush.round(from - 4, y - 3, to - from + 8, 6, 3, '#14182a')
  }
}
/** The scale of the thermometer runs from -55 to 35 °C. */
export const warmth = (celsius: number) => Math.PI * .8 + (celsius + 55) / 90 * Math.PI * 1.4
function thermometer(brush: IceBrush, x: number, y: number, r: number) {
  const { ctx } = brush
  plate(brush, x - r, y - r, r * 2, r * 2, r, 10)
  brush.disc(x, y, r - 7, brush.radial(x, y, r, ['#fffdf5', '#f8f1dd', '#dccfa9'], x - r * .2, y - r * .3), '#6d7680')
  for (const [from, to, color] of [[-55, 0, '#3f8fcb'], [0, 35, red]] as const) {
    ctx.beginPath()
    ctx.arc(x, y, r * .74, warmth(from), warmth(to))
    brush.ink(undefined, color, r * .1)
  }
  for (let c = -55; c <= 35; c += 5) {
    const a = warmth(c), cos = Math.cos(a) * r, sin = Math.sin(a) * r, big = c % 10 === 0, inner = big ? .69 : .78
    if (r < 50 && !big) continue
    brush.line([x + cos * .85, y + sin * .85, x + cos * inner, y + sin * inner], navy, big ? 1.8 : 1)
    if (r > 50 && c % 20 === 0) brush.text(String(c).replace('-', '−'), x + cos * .53, y + sin * .53, '700 11px "Helvetica Neue", Arial, sans-serif', navy)
  }
}

/** The enamel chest and its sign: everything that never moves. */
export function paintChest(ctx: Surface, layout: Chest) {
  const { width: W, height: H, margin: m, door, frame, glass, panel, parts, strip, phone } = layout, brush = new IceBrush(ctx)
  brush.rect(0, 0, W, H, brush.linear(0, 0, W, H, ['#fbfaf3', '#f1eee0', '#f9f7ee', '#e3dfcd']))
  sign(brush, layout)
  plate(brush, door.x, door.y, door.width, door.height, phone ? 20 : 26, frame)
  brush.round(glass.x - 3, glass.y - 3, glass.width + 6, glass.height + 6, phone ? 13 : 15, '#262c3d')
  const hinge = phone ? 12 : 17, x = door.x + door.width + (phone ? 1 : 3), y = door.y + door.height * .3, long = door.height * .42
  for (const at of [y + 8, y + long - 23]) plate(brush, x - 5, at, hinge, 15, 4, 4)
  plate(brush, x + (phone ? 1 : 4), y, phone ? 11 : 14, long, 7, 5)

  brush.cast('rgba(30,30,60,.4)', 4, 2, () => brush.round(m, panel.y, W - m * 2, panel.height, 14, '#fff'))
  brush.round(m, panel.y, W - m * 2, panel.height, 14, brush.down(panel.y, H, ['#fffef8', '#f6f2e4', '#e8e3d1']))
  brush.round(m + 4, panel.y + 4, W - m * 2 - 8, panel.height - 8, 10, undefined, navy, 2)
  const rule = strip.y - strip.height / 2 - 2
  brush.line([m + 12, rule, W - m - 12, rule], red, 1.2)
  for (const part of Object.values(parts)) slot(brush, part)
  const { airTemp } = parts
  if ('r' in airTemp) thermometer(brush, airTemp.x, airTemp.y, airTemp.r)
  if (phone) return
  brush.line([m + 310, panel.y + 16, m + 310, rule - 6], red, 1.4)
  for (const [sx, sy, turn] of [[m + 15, panel.y + 15, .4], [W - m - 15, panel.y + 15, 1.9]] as const) screw(brush, sx, sy, turn)
}

function cube(brush: IceBrush, x: number, y: number, s: number, turn: number) {
  const { ctx } = brush
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(turn)
  brush.round(-s / 2, -s / 2, s, s, s * .24,
    brush.linear(-s / 2, -s / 2, s / 2, s / 2, ['rgba(255,255,255,.96)', 'rgba(176,220,246,.82)', 'rgba(98,166,220,.8)', 'rgba(226,246,255,.95)']), 'rgba(255,255,255,.95)', 1.4)
  brush.round(-s * .27, -s * .27, s * .54, s * .54, s * .18, brush.radial(0, 0, s * .4, ['rgba(255,255,255,.75)', 'rgba(190,228,250,.25)']), 'rgba(60,120,190,.35)')
  brush.line([-s * .34, -s * .1, -s * .3, -s * .32, -s * .05, -s * .38], 'white', 2.2, .95)
  brush.line([s * .1, s * .4, s * .38, s * .34, s * .41, s * .05], '#2f6fb5', 1.2, .5)
  ctx.restore()
}

/** How much of the pool has frozen: the pool ice asked for, once the falls
 * hold enough ice to make any. */
export const poolCover = (live: Settings) => live.iceGlaze * Math.min(1, live.freeze / 50)

/** Bagged cubes at the foot of the door and frost creeping in from its seal. */
export function paintGlass(ctx: Surface, { width: w, height: h, pool }: Falls, live: Settings) {
  const brush = new IceBrush(ctx), cover = poolCover(live), frost = live.frost / 100
  brush.seed = 311
  for (let i = 0; i < Math.round(w / 11 * cover); i++)
    cube(brush, i * .618 % 1 * w, h - pool * .62 + i % 3 * pool * .27 + brush.range(-3, 3), brush.range(.42, .56) * pool, brush.range(-.7, .7))
  // The bag creases and catches the light.
  for (let i = 0; i < 46 * cover; i++) {
    const x = brush.range(0, w), y = h - brush.range(0, pool), q = brush.range(8, 30)
    brush.line([x, y, x + q * .4, y - brush.range(2, 9), x + q, y + brush.range(-6, 6)], 'white', brush.range(.6, 2.2), brush.range(.25, .9))
  }
  if (cover > .05) brush.line([0, .98, .2, 1.06, .44, .95, .7, 1.05, 1, .96].map((v, i) => i % 2 ? h - pool * v : w * v), 'white', 1.6, .65)
  for (const [x, y, rx, ry] of [[0, .5, 46, h * .7], [1, .5, 46, h * .7], [.5, 0, w * .6, 24], [0, 0, 90, 70], [1, 0, 90, 70], [0, 1, 90, 60], [1, 1, 90, 60]] as const)
    brush.glow(x * w, y * h, rx, ry, '240,250,255', .3 + .7 * frost)
  brush.seed = 5
  for (let i = 0; i < 114 * frost; i++) {
    const side = i % 2
    brush.fern(side * w, brush.range(-4, h), brush.range(8, 27) * (.6 + frost * .6), (side ? Math.PI : 0) + brush.range(-.9, .9), .55, 1)
  }
  for (const [at, wide] of [[.5, .12], [.65, .025]] as const)
    brush.shape([w * at, 0, w * (at + wide), 0, w * (at + wide - .22), h, w * (at - .22), h], 'white', .13)
}
