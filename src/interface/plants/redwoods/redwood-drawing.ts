import type { RedwoodKind } from '../../../simulation/plants/redwoods/redwoods'
import { clamp, dice, mix, noise, type Surface } from '../../water/river/plate-brush'

type Ink = readonly [red: number, green: number, blue: number]
/** One redwood as the settings describe it. Lengths are in metres. */
export interface RedwoodLook {
  kind: RedwoodKind
  height: number
  girth: number
  /** Where the living branches begin, as a share of the height. */
  limbs: number
  crown: number
  lean: number
  flare: number
  hollow: number
  bark: number
  color: number
  moss: number
}
interface Limb {
  /** Height at which it leaves the trunk, and its length. */
  z: number, length: number
  /** Its bearing: right, and toward the viewer. */
  right: number, near: number
  rise: number
}

/** A canvas with its origin at a foot on the ground. */
export interface Ground { c: Surface, x: number, y: number, /** Pixels in a metre. */ scale: number }

const css = (ink: Ink, light = 1) => `rgb(${ink.map(v => Math.round(clamp(v * light, 0, 255))).join()})`
const blend = (a: Ink, b: Ink, t: number): Ink => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
/** Smooth noise from zero to one. */
const drift = (x: number, y: number) => .5 + .5 * noise(x, y)

const gray: Ink = [148, 132, 118], cinnamon: Ink = [178, 84, 56], furrow: Ink = [38, 16, 11], lichen: Ink = [84, 104, 46]
/** Leaves from full light to the shade underneath. */
const leaves: Readonly<Record<RedwoodKind, readonly [Ink, Ink, Ink, Ink]>> = {
  'Coast redwood': [[118, 134, 82], [70, 92, 56], [42, 62, 42], [24, 38, 30]],
  'Giant sequoia': [[134, 150, 96], [84, 110, 72], [48, 72, 54], [26, 42, 36]],
}

/** Half the width of a foot on the ground. */
export const footRadius = ({ girth, flare }: Pick<RedwoodLook, 'girth' | 'flare'>) => girth / 2 * (.92 + .64 * flare)

/** The middle and the half width of the trunk at any height. */
function trunk({ kind, height, girth, lean, flare }: RedwoodLook) {
  const column = kind === 'Giant sequoia'
  return {
    axis: (z: number) => {
      const t = z / height
      return .07 * lean * height * t ** 1.5 + .35 * Math.sin(5 * t) * t
    },
    radius: (z: number) => {
      const left = clamp(1 - z / height)
      return girth / 2 * ((column ? .8 * left ** .52 : .86 * left ** .8) + .06 * left ** .3 +
        flare * (.52 * Math.exp(-z / 2.2) + .12 * Math.exp(-z / 9)))
    },
  }
}

/** How far the branches reach at each part of the crown, from its foot at 0 to its top at 1. */
const outline: Readonly<Record<RedwoodKind, (t: number) => number>> = {
  'Coast redwood': t => 1.12 * clamp(t / .16) ** .7 * (1 - t) ** .62 + .07,
  // An old sequoia ends in a round head.
  'Giant sequoia': t => 1.1 * clamp(t / .2) ** .6 * (1 - t ** 4) ** .7 + .05,
}

function grow({ kind, height, limbs, crown }: RedwoodLook, spread: number, { rnd }: ReturnType<typeof dice>, seed: number) {
  const first = height * limbs, reach = spread * (height / 100) ** .8, list: Limb[] = []
  for (let i = Math.round(230 * Math.sqrt(height / 100) * (.55 + .45 * crown)); i > 0; i--) {
    const t = rnd() ** .9, z = mix(first, height, t), bearing = 2 * Math.PI * rnd()
    list.push({
      z, right: Math.cos(bearing), near: Math.sin(bearing),
      length: Math.max(.5, reach * outline[kind](t) * (.4 + .9 * drift(z * .16, seed)) * mix(.55, 1.25, rnd())),
      rise: mix(-.42, .1, rnd()) + .8 * t ** 3,
    })
  }
  // The far side is painted first.
  return list.sort((a, b) => a.near - b.near)
}

/** A bough, and the sprays that hang from it. Light falls from the upper left. */
function paintLimb({ c, x, y, scale }: Ground, limb: Limb, look: RedwoodLook, { rnd }: ReturnType<typeof dice>) {
  const { axis, radius } = trunk(look), { z, length, right, near, rise } = limb
  const front = .5 + .5 * near, way = right < 0 ? -1 : 1, foot = axis(z) + .8 * right * radius(z), tufted = look.kind === 'Giant sequoia'
  const at = (t: number) => [
    x + scale * (foot + right * length * t),
    y - scale * (z + Math.sin(rise) * length * t - .13 * length * t * t + (tufted ? .16 : .09) * length * t ** 3),
  ] as const
  c.lineCap = 'round'
  c.strokeStyle = css(tufted ? [104, 58, 40] : [74, 48, 36], mix(.55, 1, front))
  c.lineWidth = Math.max(.5, scale * (.03 + (tufted ? .028 : .018) * length))
  c.beginPath()
  for (let t = 0; t < 1.01; t += .2) c.lineTo(...at(t))
  c.stroke()
  const shades = leaves[look.kind]
  for (let i = Math.round((10 + 13 * length) * (.35 + .65 * look.crown) * mix(1, 1.5, front) * clamp(scale / 6, .5, 2.2)); i > 0; i--) {
    const t = tufted ? mix(.4, 1.04, rnd() ** .7) : mix(.12, 1.04, rnd() ** .8), [px, py] = at(t)
    const wide = .3 + .2 * length * (1 - .6 * t), drop = rnd() ** 1.3 * wide * 1.15
    const sx = px + scale * (.8 * wide * (2 * rnd() - 1) + .4 * right * rnd()), sy = py + scale * (drop - (tufted ? .35 * wide : .1))
    const light = clamp(.62 - .58 * drop / wide - .22 * right + .5 * (rnd() - .5)) * mix(.45, 1, front)
    const long = scale * mix(.28, .72, rnd()), turn = tufted ? mix(-2.2, 2.2, rnd()) : mix(.2, 1.25, rnd()) * way
    c.strokeStyle = css(light > .55 ? shades[0] : light > .3 ? shades[1] : light > .14 ? shades[2] : shades[3], mix(.85, 1.15, rnd()))
    c.lineWidth = Math.max(.55, scale * mix(.07, .14, rnd()))
    c.beginPath()
    c.moveTo(sx, sy)
    c.quadraticCurveTo(sx + .6 * Math.sin(turn) * long, sy + .1 * long, sx + Math.sin(turn) * long, sy + .8 * Math.cos(turn) * long)
    c.stroke()
  }
}

/** `fine` makes thinner ridges, and more of them. A trunk that is `alone` on its sheet is trimmed
 * once at the end. A clip would trim every ridge, and that takes twenty times as long. */
function* paintBark({ c, x, y, scale }: Ground, look: RedwoodLook, { rnd }: ReturnType<typeof dice>, seed: number, { fine = 1, alone = false } = {}) {
  const { axis, radius } = trunk(look), { height, girth, color, moss, bark, hollow } = look
  const X = (z: number, across: number) => x + scale * (axis(z) + radius(z) * across), Y = (z: number) => y - scale * z
  const trace = () => {
    c.beginPath()
    for (const side of [-1, 1]) for (let i = 0; i <= 140; i++) {
      const z = height * (side < 0 ? i : 140 - i) / 140
      c.lineTo(X(z, side), Y(z))
    }
    c.closePath()
  }
  c.save()
  trace()
  if (!alone) c.clip()
  const base = blend(gray, cinnamon, color)
  c.fillStyle = css(base, .66)
  c.fillRect(x - 40 * scale, Y(height), 80 * scale, height * scale + 4)
  // Long ridges with dark furrows between them, worn gray in places.
  for (let i = Math.round(30 * girth * scale * fine); i > 0; i--) {
    const across = 2 * rnd() - 1, from = height * rnd() ** 1.5, long = mix(1.5, 9, rnd())
    const light = clamp(.95 - .78 * (across + .35) ** 2 - (across > .3 ? .18 : 0)), worn = .7 * clamp(1.6 * drift(from * .06, 2 * across + seed) - .72)
    const deep = rnd() < .12 + .25 * bark, green = !deep && rnd() < .8 * moss * Math.exp(-from / 9)
    c.globalAlpha = deep ? .75 : .8
    c.strokeStyle = css(deep ? furrow : green ? lichen : blend(base, gray, worn), mix(.32, 1.12, light) * mix(.85, 1.15, rnd()))
    c.lineWidth = scale * girth * mix(.012, .034, rnd()) / fine + .2
    c.beginPath()
    for (let j = 0; j <= 5; j++) {
      const z = from + long * j / 5
      c.lineTo(X(z, across + .03 * Math.sin(1.3 * z + i)), Y(z))
    }
    c.stroke()
    if (i % 80 === 0) yield
  }
  c.globalAlpha = 1
  if (hollow) {
    const tall = scale * mix(1.5, 7, hollow), wide = scale * girth * mix(.1, .21, hollow), middle = x + .1 * scale * girth
    c.fillStyle = '#0b0a09'
    c.beginPath()
    c.moveTo(middle - wide, y + 4)
    c.bezierCurveTo(middle - .9 * wide, y - .5 * tall, middle - .35 * wide, y - .8 * tall, middle + .1 * wide, y - tall)
    c.bezierCurveTo(middle + .35 * wide, y - .6 * tall, middle + .8 * wide, y - .4 * tall, middle + wide, y + 4)
    c.fill()
  }
  if (alone) {
    c.globalCompositeOperation = 'destination-in'
    trace()
    c.fill()
  }
  c.restore()
}

/** A redwood from the side, standing at the origin of the ground. `spread`
 * is the reach of the longest branches of a tree of 100 m. */
export function* paintRedwood(ground: Ground, look: RedwoodLook, { seed = 5, spread = 8.4 } = {}) {
  const chance = dice(seed * 7919), limbs = grow(look, spread, chance, seed)
  const behind = limbs.findIndex(limb => limb.near > -.05)
  for (const limb of limbs.slice(0, behind)) { paintLimb(ground, limb, look, chance); yield }
  yield* paintBark(ground, look, chance, seed)
  for (const limb of limbs.slice(behind)) { paintLimb(ground, limb, look, chance); yield }
}

/** The foot of a redwood up close on an empty sheet, `tall` metres of it. The trunk narrows toward the top, as for someone who looks up at it. */
export const paintFoot = (ground: Ground, look: RedwoodLook, tall: number) =>
  paintBark(ground, { ...look, height: 1.45 * tall, moss: .3 * look.moss }, dice(5 * 7919), 5, { fine: 3, alone: true })

/** The falls from the front, 6 m from lip to pool, between two banks of
 * broken rock. The origin is the middle of the pool's edge. */
export function* paintFalls({ c, x, y, scale }: Ground) {
  const { rnd } = dice(4), high = 6, wide = 4.2
  const X = (m: number) => x + scale * m, Y = (m: number) => y - scale * m
  type Corner = readonly [across: number, up: number]
  const area = (corners: readonly Corner[], fill: string) => {
    c.fillStyle = fill
    c.beginPath()
    for (const [across, up] of corners) c.lineTo(X(across), Y(up))
    c.fill()
  }
  const rock = (left: number, right: number, foot: number, top: number, dark: boolean) => {
    const loose = () => .75 * (rnd() - .5), edge = mix(.16, .36, rnd())
    const a: Corner = [left + loose(), top + loose()], b: Corner = [right + loose(), top + loose()]
    const d: Corner = [left + loose(), foot], e: Corner = [right + loose(), foot]
    area([a, b, e, d], dark ? '#4a5550' : '#69756d')
    area([a, b, [b[0], b[1] - edge], [a[0], a[1] - edge]], dark ? '#6b7a56' : '#8d9b70')
    area([[mix(a[0], b[0], .72), a[1] - edge], [b[0], b[1] - edge], e, [mix(d[0], e[0], .72), foot]], '#0d15124d')
  }
  for (const side of [-1, 1]) for (let top = high * 1.02; top > 0;) {
    const tall = Math.min(top, mix(1.3, 2.9, rnd())), out = wide * (.82 + .34 * (1.25 - top / high) + .3 * rnd())
    for (let from = .43 * wide; from < out;) {
      const to = from + mix(1.1, 2.4, rnd()), end = Math.min(out, to)
      rock(side < 0 ? -end : from, side < 0 ? -from : end, Math.max(0, top - tall - .5), top, side > 0)
      from = to
    }
    top -= tall
    yield
  }
  const lip = .98 * high
  area([[-.46 * wide, lip], [.46 * wide, lip], [.56 * wide, 0], [-.56 * wide, 0]], '#c9d6d6')
  c.lineCap = 'round'
  c.lineWidth = Math.max(.35, .11 * scale)
  for (let i = 0; i < 170; i++) {
    const across = .46 * wide * (2 * rnd() - 1), t = rnd(), up = high * (.98 - t)
    c.strokeStyle = rnd() < .7 ? '#ffffff' : '#93a9ab'
    c.beginPath()
    c.moveTo(X(across * (1 + .2 * t)), Y(up))
    c.lineTo(X(across * (1.03 + .2 * t)), Y(Math.max(0, up - mix(.5, 1.8, rnd()))))
    c.stroke()
  }
  c.fillStyle = '#ffffff8c'
  for (let i = 0; i < 40; i++) {
    c.beginPath()
    c.arc(X(.72 * wide * (rnd() + rnd() - 1)), Y(1.1 * rnd() ** 2), scale * mix(.12, .38, rnd()), 0, 7)
    c.fill()
  }
}

/** Ferns about a metre high along the ground, from the origin to the right. */
export function* paintFerns({ c, x, y, scale }: Ground, width: number, amount: number) {
  const { rnd } = dice(12)
  c.lineCap = 'round'
  c.lineWidth = Math.max(.6, .1 * scale)
  for (let i = Math.round(.9 * width * amount); i > 0; i--) {
    const root = x + width * rnd(), fronds = 5 + 5 * rnd(), tall = mix(.5, 1.5, rnd()) * scale * (.5 + .7 * drift(root * .03, 8))
    for (let k = 0; k < fronds; k++) {
      const turn = mix(-1.25, 1.25, k / fronds + .1 * rnd()), long = tall * mix(.7, 1.1, rnd()), shade = rnd()
      c.strokeStyle = shade < .3 ? '#26352a' : shade < .7 ? '#3f5a38' : '#6c8550'
      c.beginPath()
      c.moveTo(root, y + 1)
      c.quadraticCurveTo(root + .5 * Math.sin(turn) * long, y - .9 * long, root + 1.1 * Math.sin(turn) * long, y - .75 * Math.cos(turn) * long)
      c.stroke()
    }
    if (i % 10 === 0) yield
  }
}

/** A person of 1.8 m from behind, looking up, in a box of 100 by 180. */
export const personPath = 'M50 2C57 2 61 8 60.5 15C60 21 57.5 25 55.5 27L56 32C64 34 71 36 73 45C75 56 76 70 76.5 84C77 92 76 98 73 100C70.5 100 70 96 70 92L67.5 66L66.5 92C67.5 110 66.5 126 65 142C64 156 64.5 166 65 172C68 175 70 178 68 180H54.5C53 176 54.5 170 54 162C54 146 52.5 130 51 114H49C47.5 130 46 146 46 162C45.5 170 47 176 45.5 180H32C30 178 32 175 35 172C35.5 166 36 156 35 142C33.5 126 32.5 110 33.5 92L32.5 66L30 92C30 96 29.5 100 27 100C24 98 23 92 23.5 84C24 70 25 56 27 45C29 36 36 34 44 32L44.5 27C42.5 25 40 21 39.5 15C39 8 43 2 50 2Z'
