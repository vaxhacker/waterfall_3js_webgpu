import { brinkDepth, brinkSpeed, cubeEdge, discharge } from '@waterfallsim/studio/encyclopedia/models/channel'
import { smoothLine } from '@waterfallsim/studio/ui/reference/arrow'
import { bevel, fade, shadow, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { curtainSheet, mist, stream } from '@waterfallsim/studio/ui/encascada/water'
import { wood } from '@waterfallsim/studio/ui/encascada/pictures/retreat'

export const size = { width: 680, height: 400, margin: 34 } as const
export interface ChannelView {
  width: number
  depth: number
  speed: number
}
const lean = [0.66, 0.36] as const
/** Where the river meets the near cut, down the picture. */
const y0 = 236

/** The scale that fits a river, and where things fall on the picture. The
 * near bank is the front of the block; width runs away from it. */
export function place({ width, depth, speed }: ChannelView) {
  const edge = cubeEdge(discharge(width, depth, speed))
  const scale = Math.min(300 / width, 40 / 0.5, 330 / Math.max(speed + 2, edge * 2.4), 150 / Math.max(depth, edge))
    const at = (x: number, y: number, z = 0): Point => [178 + x * scale + z * scale * lean[0], y0 - y * scale - z * scale * lean[1]]
  return { at, scale, edge }
}

export function paintChannel(c: Ink, view: ChannelView, time: number) {
  const { width: wide, depth, speed } = view
  const { at, scale, edge } = place(view)
  const { width, height } = size
  c.fillStyle = fade(c, [0, 0], [0, 150], [[0, '#174a80'], [0.6, '#7db4d2'], [1, '#e9f0dc']])
  c.fillRect(0, 0, width, height)
  // Open valley beyond the edge: woods far below, then air.
  const horizon = 104
  wood(c, 0, width, horizon + 4, 30, 20, 13, '#b4d0dab8')
  const valley = shape([[0, horizon], [width, horizon], [width, height], [0, height]])
  texture(c, valley, rock('wood'), 0.16, 0, horizon)
  c.fillStyle = fade(c, [0, horizon], [0, height], [[0, '#c2dae0e6'], [0.35, '#7fa9b0b8'], [1, '#1d4a4e99']])
  c.fill(valley)
  const course = smoothLine([[70, height + 20], [128, 330], [64, 268], [146, 214], [104, 172], [170, 142], [150, 122], [196, 108]])
  const banks = course.map(([x, y]) => [x, y, 1.2 + ((y - horizon) / 300) ** 1.5 * 30] as const)
  const ribbon = shape([...banks.map(([x, y, half]) => [x - half, y] as const), ...banks.reverse().map(([x, y, half]) => [x + half, y] as const)])
  c.fillStyle = fade(c, [0, horizon], [0, height], [[0, '#eef8f6'], [0.5, '#8fc6cc'], [1, '#3c8590']])
  c.fill(ribbon)
  // The plateau the river crosses. It ends along the slanting edge.
  const far = (y0 - horizon) / (scale * lean[1])
  const plateau = shape([at(0, 0), at(0, 0, far), [width, horizon], [width, height], at(0, -400 / scale)])
  shadow(c, plateau, '#00121a99', 16, -8, 6)
  texture(c, plateau, rock('turf'), 0.42, 0, horizon)
  c.fillStyle = fade(c, [0, horizon], [0, 260], [[0, '#dfe8c9b0'], [0.4, '#dfe8c920'], [1, '#03130a4d']])
  c.fill(plateau)
  bevel(c, plateau, '#f4f8d0a0', '#0000', 1.4)

  // The river, running left to the edge of the block and away over it.
  const right = (width + 40 - at(0, 0)[0]) / scale
  const surface = [at(0, 0), at(right, 0), at(right, 0, wide), at(0, 0, wide)] as const
  const water = stream(c, surface, time, speed * scale * 1.0, Math.min(1.1, Math.max(0.28, scale / 26)), 1.8)
  c.fillStyle = fade(c, at(0, 0, wide), at(0, 0), [[0, '#e3f3ef8f'], [0.4, '#4b9aa22e'], [1, '#083b4c8f']])
  c.fill(water)
  // Far bank, a low step in shade.
  const rim = shape([at(0, 0, wide), at(right, 0, wide), at(right, 7 / scale, wide), at(0, 7 / scale, wide)])
  texture(c, rim, rock('sand'), 0.3, 0, 0)
  c.fillStyle = '#1c120899'
  c.fill(rim)

  // Water leaves the edge at its brink depth.
  const perMeter = depth * speed
  const lip = Math.min(depth, brinkDepth(perMeter))
  const out = brinkSpeed(perMeter)
  const drop = 210 / scale
  curtainSheet(c, {
    front: (t) => at(-out * Math.sqrt((2 * t * drop) / 9.81), lip - depth - t * drop),
    across: [wide * scale * lean[0], -wide * scale * lean[1]],
    meters: drop,
    time,
    copies: Math.max(1, Math.min(4, Math.round((wide * scale) / 130))),
  })

  // Near bank, cut away so the depth shows.
  const front = shape([at(0, 0), at(right, 0), at(right, -depth), at(0, -depth)])
  c.fillStyle = fade(c, at(0, 0), at(0, -depth), [[0, '#9ce4e0'], [0.18, '#3e9fa8'], [1, '#0d4c5e']])
  c.fill(front)
  const bed = shape([at(0, -depth), at(right, -depth), [width + 4, height + 4], at(0, -400 / scale)])
  texture(c, bed, rock('lime'), 0.4, 0, at(0, -depth)[1])
  c.fillStyle = fade(c, at(0, -depth), [0, height], [[0, '#0000'], [1, '#00081299']])
  c.fill(bed)
  bevel(c, bed, '#fff4d677', '#0009', 1.3)

  // One second of river: a slab as long as the water travels in a second.
  const slab = (x0: number, x1: number, y0: number, y1: number, z1: number, tint: string, lift = 0) => {
    const p = (x: number, y: number, z: number) => at(x, y + lift, z)
    const top = shape([p(x0, y1, 0), p(x1, y1, 0), p(x1, y1, z1), p(x0, y1, z1)])
    const near = shape([p(x0, y0, 0), p(x1, y0, 0), p(x1, y1, 0), p(x0, y1, 0)])
    const side = shape([p(x1, y0, 0), p(x1, y0, z1), p(x1, y1, z1), p(x1, y1, 0)])
    c.fillStyle = tint
    for (const path of [side, near, top]) c.fill(path)
    c.fillStyle = '#ffffff38'
    c.fill(top)
    c.fillStyle = '#3a200026'
    c.fill(side)
    c.lineJoin = 'round'
    c.lineWidth = 1.8
    c.strokeStyle = '#fff3c4'
    for (const path of [side, near, top]) c.stroke(path)
  }
  slab(1.2 * 20 / scale, 1.2 * 20 / scale + speed, -depth, 0, wide, '#ffb42e6e')
  // The same water stood up as a cube on the grass, beside a person.
  const [cx, cy] = [width - 46 - edge * scale * 1.0, height - 26]
  c.save()
  const base = at(0, 0)
  c.translate(cx - base[0], cy - base[1])
  const cast = shape([at(-0.02 * edge, 0), at(edge, 0), at(edge, 0, edge * 0.62), at(0, 0, edge * 0.62)])
  shadow(c, cast, '#000c', 14, 8, 6)
  slab(0, edge, 0, edge, edge * 0.62, '#ffb42ec9')
  c.restore()
  person(c, cx - 15, cy, 1.7 * scale)
  mist(c, { x: at(0, -drop, wide / 2)[0] - 40, y: height + 6, spread: 90, rise: 60, size: 34, time, amount: 0.9, count: 26 })
}

/** A standing figure at true height, for scale. */
export function person(c: Ink, x: number, foot: number, tall: number) {
  const s = tall / 10
  c.save()
  c.translate(x, foot)
  c.scale(s, s)
  c.fillStyle = '#ffe8c0'
  c.strokeStyle = '#1a1206'
  c.lineWidth = Math.min(0.9, 0.9 / s)
  const body = new Path2D('M0-10a1.05 1.05 0 1 1-.01 0ZM-1.5-7.4q1.5-.8 3 0l.5 3.4-.8.2-.4-1.8V0H.2v-3.6h-.4V0h-1.2v-5.6l-.4 1.8-.8-.2Z')
  c.stroke(body)
  c.fill(body)
  c.restore()
}
