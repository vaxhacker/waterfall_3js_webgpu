import { clamp, css, mix, smooth, stigmaInk, type plantInk } from '@waterfallsim/studio/ui/growroom-ink'
import { add, dot, lamp, paintBlade, sequence, turn, unit, type Blade, type Brush, type Vec } from '@waterfallsim/studio/ui/growroom-leaf'

type PlantInk = ReturnType<typeof plantInk>
type Project = (at: Vec) => readonly [number, number]

export interface ColaShape {
  /** Height and the widest radius, in plant units. */
  height: number
  radius: number
  /** 0 is a tight young top, 1 is a stacked ripe one. */
  fullness: number
  seed: number
  /** 1 for a close-up. A distant flower needs fewer scales. */
  detail?: number
}
interface Bract { kind: 'bract'; at: Vec; along: Vec; size: number; light: number; look: number }
interface Thread { kind: 'thread'; at: Vec; along: Vec; bend: Vec; size: number; age: number }
interface Sugar { kind: 'sugar'; at: Vec; blade: Blade; light: number }
type Part = Bract | Thread | Sugar

const golden = Math.PI * (3 - Math.sqrt(5))
// Three swollen bracts and one slim leafy scale.
const looks = 4

/** Any two directions at right angles to this one. */
function around(axis: Vec): [Vec, Vec] {
  const helper: Vec = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]
  const u = unit([axis[1] * helper[2] - axis[2] * helper[1], axis[2] * helper[0] - axis[0] * helper[2], axis[0] * helper[1] - axis[1] * helper[0]])
  return [u, [axis[1] * u[2] - axis[2] * u[1], axis[2] * u[0] - axis[0] * u[2], axis[0] * u[1] - axis[1] * u[0]]]
}

/**
 * A flower top is a spiral of short side shoots. Each shoot carries swollen
 * bracts that overlap like scales, a pair of stigmas from each bract, and a
 * narrow leaf below. Nothing here knows about a canvas or a color.
 */
export function colaPlan({ height, radius, fullness, seed, detail = 1 }: ColaShape): Part[] {
  const rand = sequence(seed), parts: Part[] = []
  const shoots = Math.round(mix(12, 16 + 3.4 * height / radius, fullness) * mix(0.62, 1, detail))
  for (let i = 0; i < shoots; i++) {
    const t = (i + 0.4) / shoots, spin = i * golden + rand() * 0.4
    const taper = mix(0.78, 1, smooth(0, 0.22, t)) * (1 - 0.8 * t ** 1.7)
    const reach = radius * taper * (0.88 + rand() * 0.26)
    const out: Vec = [Math.cos(spin), 0, Math.sin(spin)]
    const along = unit([out[0], 0.5 + 2.4 * t ** 2, out[2]])
    const root: Vec = [out[0] * reach * 0.24, height * (0.04 + 0.86 * t), out[2] * reach * 0.24]
    const long = reach * mix(0.5, 0.78, fullness) * (1 + 0.5 * t), fat = long * 0.4
    const [u, v] = around(along)
    const count = Math.round(mix(5, 14, fullness) * (0.8 + rand() * 0.4) * mix(0.55, 1, detail))
    for (let j = 0; j < count; j++) {
      // From the outer foot of the shoot up to its point.
      const s = (j + 0.3) / count, round = j * golden + rand() * 0.6
      const ring = unit(add([u[0] * Math.cos(round), u[1] * Math.cos(round), u[2] * Math.cos(round)], v, Math.sin(round)))
      const at = add(add(root, along, long * (0.32 + 0.66 * s)), ring, fat * (1 - 0.72 * s))
      const pointing = unit(add(add(along, ring, 0.75 * (1 - 0.7 * s)), [0, 1, 0], 0.28))
      const leafy = rand() < 0.24
      const size = fat * mix(1.2, 1, detail) * mix(1.05, 0.8, s) * (leafy ? 1.35 : 0.9 + 0.3 * rand()) * mix(0.8, 1, fullness)
      parts.push({ kind: 'bract', at, along: pointing, size, look: leafy ? looks - 1 : Math.floor(rand() * (looks - 1)),
        light: clamp(0.36 + 0.46 * dot(unit(add(ring, out, 0.9)), lamp) + 0.26 * s + 0.1 * rand()) })
      if (leafy || rand() > mix(0.8, 0.5, fullness) * mix(0.4, 1, detail)) continue
      const old = clamp(fullness * 1.2 - 0.3 - 0.36 * t + rand() * 0.36)
      for (const side of [-1, 1]) parts.push({ kind: 'thread', at: add(at, pointing, size * 0.44), age: old,
        along: unit(add(add(pointing, u, side * (0.25 + 0.6 * rand())), v, rand() - 0.5)),
        bend: unit([rand() - 0.5, mix(0.55, -0.4, old) + rand() * 0.4 - 0.2, rand() - 0.5]),
        size: radius * mix(0.5, 0.3, old) * (0.65 + 0.7 * rand()) })
    }
    // Older leaves sit lower and hang further. The top pair stays upright.
    for (let k = t < 0.7 ? 2 : 1; k--;) {
      const yaw = spin + (k ? 0.75 : -0.35) * (0.6 + rand() * 0.8)
      const away: Vec = [Math.cos(yaw), 0, Math.sin(yaw)]
      const size = radius * mix(1.5, 0.75, t) * (k ? 0.72 : 1) * (0.72 + 0.5 * rand())
      const lean = unit([away[0], mix(0.24, 1.5, t ** 1.5), away[2]])
      parts.push({ kind: 'sugar', at: add(root, away, reach * (k ? 0.55 : 0.72)), light: 0,
        blade: { root: add(root, away, reach * 0.3), along: lean, face: unit([-away[0] * lean[1], 1, -away[2] * lean[1]]),
          length: size, width: size * 0.1, droop: mix(0.62, 0.12, t) * (0.6 + rand() * 0.7), teeth: 8 } })
    }
  }
  // Lower scales overlap the feet of the ones above them.
  const order = ({ at }: Part) => at[2] - at[1] * 0.3
  return parts.sort((a, b) => order(a) - order(b))
}

/** One swollen bract, point up, in a square of `size` pixels. */
function bractStamp(ink: PlantInk, light: number, look: number, size: number) {
  const canvas = new OffscreenCanvas(size, size), c = canvas.getContext('2d')
  if (!c) return canvas
  const rand = sequence(look * 977 + 5), leafy = look === looks - 1
  c.scale(size, size)
  c.translate(0.5, 0.5)
  const lean = (rand() - 0.5) * 0.14, fat = leafy ? 0.13 : 0.225 + rand() * 0.04, low = leafy ? 0 : 0.12
  const body = new Path2D(`M${lean} -.46C${lean + 0.02} -.3 ${fat} ${low - 0.3} ${fat} ${low}C${fat} .32 .1 .42 0 .42C-.1 .42 ${-fat} .32 ${-fat} ${low}C${-fat} ${low - 0.28} ${lean - 0.05} -.28 ${lean} -.46Z`)
  // The foot is in the shade of the scale below. The point catches the lamp.
  const fall = c.createLinearGradient(0, 0.42, 0, -0.46)
  fall.addColorStop(0, css(ink.bract(light * 0.12, 1)))
  fall.addColorStop(0.34, css(ink.bract(light * 0.5, 0.8)))
  fall.addColorStop(0.68, css(ink.bract(light, 0.2)))
  fall.addColorStop(1, css(ink.leaf(Math.min(1, light + 0.3))))
  c.fillStyle = fall
  c.fill(body)
  c.save()
  c.clip(body)
  const edge = c.createLinearGradient(-fat, 0, fat, 0)
  const dark = css(ink.bract(light * 0.1, 1), 0.62), clear = css(ink.bract(light, 1), 0)
  edge.addColorStop(0, dark)
  edge.addColorStop(0.3, clear)
  edge.addColorStop(0.62, clear)
  edge.addColorStop(1, dark)
  c.fillStyle = edge
  c.fillRect(-0.5, -0.5, 1, 1)
  c.lineWidth = 0.014
  c.strokeStyle = css(ink.leaf(Math.min(1, light + 0.35)), 0.5)
  c.beginPath()
  for (const x of leafy ? [0] : [-0.15, -0.05, 0.07, 0.16]) {
    c.moveTo(lean, -0.42)
    c.quadraticCurveTo(x * 1.4, -0.1, x, 0.34)
  }
  c.stroke()
  c.restore()
  // Stalked glands. The ones on the rim stand clear of the outline.
  const glands = Math.round(170 * clamp(ink.frost / 1.5))
  const heads = new Path2D(), stalks = new Path2D()
  for (let i = 0; i < glands; i++) {
    const rim = i % 5 < 2
    const y = mix(-0.4, 0.3, rand()), half = fat * Math.max(0.06, Math.sqrt(clamp(1 - ((y - low) / (y < low ? 0.6 : 0.32)) ** 2)))
    const x = rim ? (rand() < 0.5 ? -half : half) : (rand() * 2 - 1) * half * 0.9
    const tall = rim ? 0.028 + rand() * 0.04 : 0.012 + rand() * 0.014
    const dx = rim ? Math.sign(x) * tall : (rand() - 0.5) * tall, dy = rim ? -tall * (0.2 + 0.7 * rand()) : -tall
    stalks.moveTo(x, y)
    stalks.lineTo(x + dx, y + dy)
    const r = 0.008 + rand() * 0.007
    heads.moveTo(x + dx + r, y + dy)
    heads.arc(x + dx, y + dy, r, 0, turn)
  }
  c.lineWidth = 0.009
  c.strokeStyle = css(ink.resin, 0.34)
  c.stroke(stalks)
  c.fillStyle = css(ink.resin, mix(0.3, 1, light))
  c.fill(heads)
  return canvas
}

const tones = 6
export type BractStamp = (light: number, look: number) => OffscreenCanvas
/** The stamps for one plant color, each drawn when it is first needed. */
export function bractStamps(ink: PlantInk, size: number): BractStamp {
  const drawn: OffscreenCanvas[] = []
  return (light, look) => {
    const step = Math.round(clamp(light) * (tones - 1)), kind = look % looks, at = step * looks + kind
    const stamp = drawn[at] ?? bractStamp(ink, 0.14 + 0.8 * step / (tones - 1), kind, size)
    drawn[at] = stamp
    return stamp
  }
}

export function* paintCola(c: Brush, parts: readonly Part[], ink: PlantInk, stamp: BractStamp, scale: number, project: Project) {
  c.lineCap = 'round'
  const front = parts.reduce((far, { at }) => Math.max(far, at[2]), 0.001)
  for (const [i, part] of parts.entries()) {
    if (i % 40 === 39) yield
    // The far side only shows between the shoots, in their shade.
    const depth = part.at[2] / front
    if (part.kind === 'bract') {
      const [x, y] = project(part.at), [tx, ty] = project(add(part.at, part.along, part.size))
      const flat = Math.hypot(tx - x, ty - y) / (part.size * scale)
      const size = part.size * scale * 1.75
      c.save()
      c.translate(x, y)
      c.rotate(Math.atan2(tx - x, y - ty))
      c.scale(1, mix(0.62, 1, flat))
      c.drawImage(stamp(part.light * mix(0.42, 1, clamp(depth * 0.7 + 0.6)), part.look), -size / 2, -size / 2, size, size)
      c.restore()
    } else if (part.kind === 'sugar') {
      const shade = mix(0.5, 1, clamp(depth + 0.7))
      paintBlade(c, part.blade, { detail: scale * part.blade.width > 5 ? 0.7 : 0.25, scale,
        tone: light => { const leaf = ink.leaf(light * shade * 0.8), frost = clamp(ink.frost * 0.16); return [mix(leaf[0], 0.62 * light * shade, frost), mix(leaf[1], 0.68 * light * shade, frost), mix(leaf[2], 0.56 * light * shade, frost)] } }, project)
    } else {
      const { at, along, bend, size, age } = part
      const middle = add(at, along, size * 0.5), end = add(add(at, along, size * 0.85), bend, size * 0.5)
      const curl = add(add(at, along, size * 0.86), bend, size * mix(0.1, -0.2, age))
      const thick = Math.max(0.5, size * scale * mix(0.05, 0.035, age))
      for (const [extra, tone, alpha] of [[thick * 0.8, 0.3, 0.45], [0, 1, 1]] as const) {
        c.beginPath()
        c.moveTo(...project(at))
        c.bezierCurveTo(...project(middle), ...project(curl), ...project(end))
        c.lineWidth = thick + extra
        const color = stigmaInk(age), lit = tone * mix(0.55, 1, clamp(depth + 0.6))
        c.strokeStyle = css([color[0] * lit, color[1] * lit, color[2] * lit], alpha)
        c.stroke()
      }
    }
  }
}
