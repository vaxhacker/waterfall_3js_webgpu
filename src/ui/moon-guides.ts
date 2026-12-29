import { controls, type Settings } from '@waterfallsim/studio/scene/settings'
import { opticKeys, spreadAt, type GlassPlan, type Optic } from '@waterfallsim/studio/ui/moon-optics'
import type { MoonbeamKey } from '@waterfallsim/studio/scene/moonlight'

export type Spot = readonly [x: number, y: number]
export const amberInk = '#ffbd76', paleInk = '#e6f0f8'

/** Position of a value between its ends. */
export function share(key: MoonbeamKey, value: number) {
  if (key === 'moonBeamWidth') return spreadAt(value)
  const [, min, max] = controls[key]
  return (value - min) / (max - min)
}

/** Where the grips and the printed names sit. The two diamonds ride on the
 * edge of the fan, so they show its width. */
export function glassLayout(plan: GlassPlan, s: Settings) {
  const { phone, width, height, moon, lens, fan } = plan
  const angle = fan.from + spreadAt(s.moonBeamWidth) * (fan.to - fan.from)
  const y = lens.y + Math.cos(angle) * fan.arc, out = Math.sin(angle) * fan.arc
  const beams: readonly Spot[] = [[lens.x - out, y], [lens.x + out, y]]
  if (!phone) return {
    angle, beams, halo: [moon.x - moon.radius * 1.7, moon.y] as Spot,
    grips: { light: [665, 151], mist: [296, 473], bow: [735, 481], glint: [536, 539] } as Record<Exclude<Optic, 'beams'>, Spot>,
    // The end of the thin line from a grip to its name.
    ties: { light: [699, 151], mist: [267, 473], bow: [769, 481], glint: [576, 539] } as Record<Exclude<Optic, 'beams'>, Spot>,
    names: { beams: [115, 285], light: [712, 134], mist: [211, 456], bow: [782, 464], glint: [589, 522] } as Record<Optic, Spot>,
  }
  const x = (at: number) => width / 2 + (at - 181) * width / 362, r = moon.radius / 107
  const low = (at: number) => at * height / 632, side = moon.y + 64 * r
  return {
    angle, beams, halo: [Math.max(22, moon.x - moon.radius * 1.33), moon.y + 10 * r] as Spot,
    grips: { light: [moon.x + 113 * r, moon.y + 29 * r], mist: [x(88), low(506)], bow: [x(238), low(483)], glint: [x(175), low(582)] } as Record<Exclude<Optic, 'beams'>, Spot>,
    ties: { light: [moon.x + 133 * r, side - 4], mist: [x(67), low(521)], bow: [x(256), low(482)], glint: [x(224), low(582)] } as Record<Exclude<Optic, 'beams'>, Spot>,
    names: { beams: [16, side], light: [width - 13, side], mist: [18, low(522)], bow: [width - 14, low(458)], glint: [x(236), low(558)] } as Record<Optic, Spot>,
  }
}
export type GlassLayout = ReturnType<typeof glassLayout>

type C = CanvasRenderingContext2D
const TAU = Math.PI * 2
export function stroke(c: C, x: number, y: number, u: number, v: number, ink: string, weight = 1) {
  c.lineWidth = weight
  c.strokeStyle = ink
  c.beginPath()
  c.moveTo(x, y)
  c.lineTo(u, v)
  c.stroke()
}
export function ring(c: C, x: number, y: number, r: number, ink: string, weight = 1, from = 0, to = TAU) {
  c.lineWidth = weight
  c.strokeStyle = ink
  c.beginPath()
  c.arc(x, y, r, from, to)
  c.stroke()
}
export function dot(c: C, x: number, y: number, r: number, ink: string) {
  c.fillStyle = ink
  c.beginPath()
  c.arc(x, y, r, 0, TAU)
  c.fill()
}
export function ray(c: C, x: number, y: number, from: number, to: number, a: number, ink: string, weight = 1) {
  stroke(c, x + from * Math.cos(a), y + from * Math.sin(a), x + to * Math.cos(a), y + to * Math.sin(a), ink, weight)
}

function mark(c: C, [x, y]: Spot, diamond: boolean, active: boolean, level: number) {
  const ink = active || level > .58 ? amberInk : paleInk, size = active ? 1 : level * .19 + .8
  c.save()
  c.translate(x, y)
  c.scale(size, size)
  c.shadowColor = '#010710'
  c.shadowBlur = 6
  dot(c, 0, 0, 10, 'rgba(4,14,25,.77)')
  c.shadowBlur = 0
  if (diamond) {
    c.rotate(Math.PI / 4)
    c.fillStyle = ink
    c.fillRect(-6, -6, 12, 12)
    c.fillStyle = '#372510'
    c.fillRect(-1.7, -1.7, 3.4, 3.4)
  } else {
    ring(c, 0, 0, 9.1, ink, 1.25)
    dot(c, 0, 0, active ? 4 : 3, ink)
  }
  c.restore()
}

export interface Guides {
  /** The optic in hand, and whether the console shows its settings. */
  active: Optic | undefined
  open: boolean
  /** The setting each optic shows on its scale. */
  sight: Record<Optic, MoonbeamKey>
  /** How strongly each scale is drawn. At rest only the grips show. */
  level: Record<Optic, number>
}
/** Scales appear around the grip that is in use, and nowhere else. */
export function paintGuides(c: C, plan: GlassPlan, layout: GlassLayout, s: Settings, { active, open, sight, level }: Guides) {
  const { phone, moon, lens, fan, width, height } = plan, at = (id: Optic) => share(sight[id], s[sight[id]])
  c.clearRect(0, 0, width, height)
  const halo = open && active === 'light'
  if (level.light) {
    c.globalAlpha = level.light
    const radius = moon.radius + (phone ? 11 : 14), start = Math.PI * .75, span = Math.PI * 1.5
    ring(c, moon.x, moon.y, radius, 'rgba(224,239,255,.58)', 1, start, start + span)
    for (let j = 0; j <= 72; j++) ray(c, moon.x, moon.y, radius + 2, radius + (j % 6 ? 5 : 10), start + span * j / 72, 'rgba(224,239,255,.83)', j % 6 ? 1 : 1.6)
    ray(c, moon.x, moon.y, radius - 5, radius + 8, start + span * at('light'), amberInk, 3)
    if (halo) {
      const r = moon.x - layout.halo[0]
      ring(c, moon.x, moon.y, r, 'rgba(221,239,255,.5)', 1, Math.PI * .9, Math.PI * 1.19)
      if (sight.light === 'moonRing') ring(c, moon.x, moon.y, r, amberInk, 1.8, Math.PI * .9, Math.PI * (.9 + .29 * at('light')))
    }
    c.globalAlpha = 1
  }
  if (halo) mark(c, layout.halo, false, sight.light === 'moonRing', 1)
  if (level.beams) {
    c.globalAlpha = level.beams
    const from = fan.from - .023, to = fan.to + .023, down = Math.PI / 2
    for (const side of [-1, 1]) {
      for (let j = 0; j <= 18; j++) ray(c, lens.x, lens.y, fan.arc + 1, fan.arc + (j % 6 ? 4 : 9), down + side * (from + (to - from) * j / 18), 'rgba(255,213,164,.77)')
      ring(c, lens.x, lens.y, fan.arc, 'rgba(255,195,122,.86)', 1, down + (side < 0 ? -to : from), down + (side < 0 ? -from : to))
      const angle = down + side * layout.angle, inner = moon.radius + 34
      ray(c, lens.x, lens.y, inner + 3, fan.arc - 12, angle, 'rgba(255,214,165,.5)')
      if (sight.beams === 'moonBeamReach') ray(c, lens.x, lens.y, inner, inner + (fan.arc - inner - 8) * at('beams'), angle, amberInk, 2)
    }
    if (!phone) {
      stroke(c, 218, 302, 238, 302, 'rgba(255,209,151,.8)')
      stroke(c, 238, 302, ...layout.beams[0]!, 'rgba(255,209,151,.8)')
    }
    c.globalAlpha = 1
  }
  for (const spot of layout.beams) mark(c, spot, true, active === 'beams', level.beams)
  for (const id of ['light', 'mist', 'bow', 'glint'] as const) {
    const spot = layout.grips[id]
    if (level[id]) {
      c.globalAlpha = level[id]
      stroke(c, ...spot, ...layout.ties[id], 'rgba(252,224,182,.8)', 1.15)
      if (id !== 'light') {
        const start = Math.PI * (id === 'mist' ? .595 : -.4), span = Math.PI * .81, r = phone ? 21 : 25
        ring(c, ...spot, r, 'rgba(242,248,255,.69)', 1, start, start + span)
        ray(c, ...spot, r - 3, r + 4, start + span * (id === 'mist' ? at(id) : 1 - at(id)), amberInk, 2.5)
      }
      c.globalAlpha = 1
    }
    mark(c, spot, false, active === id, level[id])
  }
}

/** What a tap or a drag on clear glass takes hold of. */
export function opticAt({ width, height, moon }: GlassPlan, x: number, y: number): MoonbeamKey {
  if (Math.abs(Math.hypot(x - moon.x, y - moon.y) - moon.radius * 1.705) < 22 && y < moon.y + 54) return 'moonRing'
  if (y > height * .88) return opticKeys.glint[0]
  if (y > height * .775 && x < width * .35) return opticKeys.mist[0]
  if (y > height * .725) return opticKeys.bow[0]
  return y < height * .34 ? 'moonLight' : 'moonShafts'
}
