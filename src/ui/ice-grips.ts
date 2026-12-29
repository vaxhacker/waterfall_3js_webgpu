import { iceBlocked, iceCone } from '@waterfallsim/studio/scene/ice-cone'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { IceBrush, mix, type Surface } from '@waterfallsim/studio/ui/ice-brush'
import { warmth } from '@waterfallsim/studio/ui/ice-chest'
import { navy, red } from '@waterfallsim/studio/ui/ice-letters'
import { type Chest, fraction, halfOf, panelKeys, type Part, tipOf } from '@waterfallsim/studio/ui/ice-layout'

/** Bakelite in a chrome collar, with arrows for the way it moves. */
function ball(brush: IceBrush, x: number, y: number, r: number, upright?: boolean) {
  const { ctx } = brush
  brush.cast('rgba(5,10,40,.6)', 4, 3, () => brush.disc(x, y, r + 2.6, brush.linear(x - r, y - r, x + r, y + r, ['#fff', '#b9c4cd', '#f4f8fb', '#6e7a86'])))
  brush.disc(x, y, r, brush.radial(x, y, r * 1.15, [[0, '#ff8c80'], [.3, '#e8333a'], [.75, '#b5131d'], [1, '#6d0911']], x - r * .35, y - r * .4))
  ctx.beginPath()
  ctx.ellipse(x - r * .28, y - r * .48, r * .42, r * .22, -.4, 0, Math.PI * 2)
  brush.ink('rgba(255,255,255,.85)')
  if (upright) for (const side of [-1, 1]) {
    const arrow = [x - 4.5, y + side * (r + 6), x, y + side * (r + 11), x + 4.5, y + side * (r + 6)]
    brush.line(arrow, navy, 4.6)
    brush.line(arrow, '#fff', 2.2)
  }
}

function knob(brush: IceBrush, x: number, y: number, r: number, turn: number) {
  const { ctx } = brush, angle = (t: number) => Math.PI * (.75 + 1.5 * t)
  for (let i = 0; i <= 10; i++) {
    const a = angle(i / 10), end = r + (i % 5 ? 7 : 9)
    brush.line([x + Math.cos(a) * (r + 4), y + Math.sin(a) * (r + 4), x + Math.cos(a) * end, y + Math.sin(a) * end], i / 10 <= turn + .001 ? red : navy, i % 5 ? 1.3 : 2)
  }
  brush.cast('rgba(20,25,50,.6)', 4, 4, () => brush.disc(x, y, r, '#222'))
  brush.disc(x, y, r, brush.radial(x, y, r, ['#e9eef2', '#b9c2ca', '#5e6973']))
  brush.path(Array.from({ length: 48 }, (_, i) => {
    const a = i / 24 * Math.PI, reach = r * (i % 2 ? .82 : .9)
    return [x + Math.cos(a) * reach, y + Math.sin(a) * reach]
  }).flat(), true)
  brush.ink(brush.radial(x, y, r, ['#5a5f6a', '#262a34', '#0b0d13'], x - r * .4, y - r * .5))
  brush.disc(x, y, r * .6, brush.linear(x - r * .5, y - r * .6, x + r * .4, y + r * .6, ['#6d7380', '#2b303b', '#14171f']), 'rgba(255,255,255,.28)', .8)
  const a = angle(turn), dx = Math.cos(a) * r, dy = Math.sin(a) * r
  ctx.lineCap = 'round'
  brush.line([x + dx * .22, y + dy * .22, x + dx * .78, y + dy * .78], '#fffaf0', Math.max(2.6, r * .15))
  ctx.lineCap = 'butt'
}

function needle(brush: IceBrush, x: number, y: number, r: number, celsius: number) {
  const { ctx } = brush, a = warmth(celsius), dx = Math.cos(a) * r, dy = Math.sin(a) * r
  brush.cast('rgba(40,20,0,.45)', 2, 2, () => brush.shape([x + dx * .8, y + dy * .8, x - dy * .07, y + dx * .07, x - dx * .2, y - dy * .2, x + dy * .07, y - dx * .07], red))
  brush.disc(x, y, r * .13, brush.radial(x, y, r * .14, ['#fff', '#a8b2bb', '#5e6872'], x - 2, y - 3))
  ctx.beginPath()
  ctx.ellipse(x - r * .15, y - r * .52, r * .5, r * .2, -.3, 0, Math.PI * 2)
  brush.ink('rgba(255,255,255,.35)')
}

function control(brush: IceBrush, part: Part, turn: number, value: number) {
  if ('r' in part) {
    if (part.kind === 'knob') knob(brush, part.x, part.y, part.r, turn)
    else needle(brush, part.x, part.y, part.r, value)
  } else {
    const at = mix(part.from, part.to, turn)
    if (part.kind === 'lever') brush.round(part.x - 3, at, 6, part.from - at + 6, 3, red)
    else brush.round(part.from - 4, part.y - 3, at - part.from + 4, 6, 3, red)
    if (part.kind === 'lever') ball(brush, part.x, at, 12)
    else ball(brush, at, part.y, 10)
  }
}

/** A red pointer at the ice asked for and a dark mark at the ice there is.
 * Frost fills the rail between them when the cold has added some. */
function scale(brush: IceBrush, { rail: { from, to, y }, phone }: Chest, set: Settings, live: Settings) {
  const h = phone ? 8 : 9, w = to - from, asked = from + w * set.freeze / 100, now = from + w * live.freeze / 100, kept = Math.min(asked, now)
  brush.cast('rgba(20,30,60,.4)', 2, 1, () => brush.round(from - 4, y - h, w + 8, h * 2, 5, '#6d7985'))
  brush.round(from - 4, y - h, w + 8, h * 2, 5, '#fffdf4', navy, 1.8)
  brush.rect(from, y - h + 3, kept - from, h * 2 - 6, '#2f7fc2')
  brush.rect(kept, y - h + 3, Math.abs(asked - now), h * 2 - 6, now > asked ? '#a9dcee' : '#f0b9ae')
  brush.seed = 8
  for (let x = asked + 9; x < now - 3; x += 7) brush.fern(x, y + h - 3, 13, -1.2, .7, 1)
  for (let i = 0; i <= 20; i++) brush.line([from + w * i / 20, y + h, from + w * i / 20, y + h - (i % 5 ? 4 : 8)], navy, i % 5 ? 1 : 1.8)
  brush.rect(now - 1.3, y - h, 2.6, h * 2, navy)
  ball(brush, asked, y, phone ? 9.5 : 11.5)
}

function badge(brush: IceBrush, { badge: { x, y, r } }: Chest, live: Settings) {
  const { ctx } = brush, sans = '"Helvetica Neue", Arial, "Liberation Sans", sans-serif'
  const star = (reach: number, shift: number, ink: string) => brush.shape(Array.from({ length: 36 }, (_, i) => {
    const a = i / 18 * Math.PI, k = i % 2 ? reach * .83 : reach
    return [Math.cos(a) * k + shift, Math.sin(a) * k + shift]
  }).flat(), ink)
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(-.13)
  brush.cast('rgba(10,20,60,.5)', 5, 4, () => star(r, 0, '#fffaf0'))
  star(r * .93, 1.4, '#58b2da')
  star(r * .92, 0, red)
  brush.text('NOW', 0, -r * .38, `800 ${r * .27}px ${sans}`, '#fffaf0', 1)
  brush.text(`${Math.round(live.freeze)}%`, 0, r * .03, `900 ${r * .56}px ${sans}`, '#fffaf0', -1.5)
  brush.text('frozen', 0, r * .45, `italic 700 ${r * .27}px Georgia, serif`, '#fffaf0')
  ctx.restore()
}

/** Every moving part at its setting, and the ice that results on the badge. */
export function paintGrips(ctx: Surface, layout: Chest, set: Settings, live: Settings) {
  const brush = new IceBrush(ctx), { falls, glass, parts, phone } = layout, r = phone ? 10 : 12.5
  scale(brush, layout, set, live)
  badge(brush, layout, live)
  for (const key of panelKeys) {
    // A knob that rests is pale.
    ctx.globalAlpha = key in iceCone.defaults && iceBlocked(set) ? .4 : 1
    control(brush, parts[key], fraction(key, set[key]), set[key])
  }
  ctx.globalAlpha = 1
  ctx.save()
  ctx.beginPath()
  ctx.rect(glass.x, glass.y, glass.width, glass.height)
  ctx.clip()
  ctx.translate(glass.x, glass.y)
  const { stem, belly } = falls, half = halfOf(falls, set), bar = [belly.x - half, belly.y, belly.x + half, belly.y]
  brush.line(bar, navy, 4, .9)
  ctx.setLineDash([5, 3])
  brush.line(bar, '#fff', 1.8)
  ctx.setLineDash([])
  for (const side of [-1, 1]) ball(brush, belly.x + side * half, belly.y, r)
  ball(brush, stem.x, tipOf(falls, set), r, true)
  ctx.restore()
}
