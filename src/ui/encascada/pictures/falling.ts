import { fallenAfter, gravity } from '@waterfallsim/studio/encyclopedia/models/falling'
import { bevel, dot, fade, shadow, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { curtainSheet, deep, mist, stream } from '@waterfallsim/studio/ui/encascada/water'
import { wood } from '@waterfallsim/studio/ui/encascada/pictures/retreat'

export const size = { width: 680, height: 400, margin: 34 } as const
const top = 58
const foot = 340
/** The two lanes where the falls are timed. */
export const lanes = { free: 424, air: 560 } as const

export interface FallingView {
  height: number
  /** Drop or clump size, mm. */
  drop: number
  /** Seconds since both left the lip. */
  time: number
}
/** Gap between flashes that leaves a dozen or so marks on the picture. */
export function flash(height: number) {
  const whole = Math.sqrt((2 * height) / gravity)
  return [0.1, 0.2, 0.25, 0.5, 1, 2].find((gap) => whole / gap <= 14) ?? 2
}
export const level = (height: number, fallen: number) => top + (Math.min(height, fallen) / height) * (foot - top)

function sphere(c: Ink, x: number, y: number, r: number, hue: 'white' | 'blue', strength = 1) {
  c.globalAlpha = strength
  const glow = c.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.05, x, y, r)
  glow.addColorStop(0, '#ffffff')
  glow.addColorStop(0.35, hue === 'white' ? '#ffe9ad' : '#a7f0ff')
  glow.addColorStop(1, hue === 'white' ? '#c0660a' : '#0b6687')
  c.fillStyle = glow
  dot(c, x, y, r)
  c.globalAlpha = 1
}

export function paintFalling(c: Ink, { height, drop, time }: FallingView, seconds: number) {
  const { width, height: tall } = size
  c.fillStyle = fade(c, [0, 0], [0, foot], [[0, '#0f3a72'], [0.5, '#4d94c4'], [1, '#d9eef0']])
  c.fillRect(0, 0, width, tall)
  // Hills shrink as the cliff grows, which is the quickest cue to its size.
  const far = 26 + 40 / (1 + height / 60)
  wood(c, 0, width, foot - 4, far + 16, 40, 5, '#a9cbd8b0')
  wood(c, 0, width, foot + 2, far, 0, 9, '#86a9a06e')

  const grain = Math.max(0.2, Math.min(0.9, 0.55 / (height / 60) ** 0.28))
  const wall = shape([[-4, tall], [-4, top - 26], [150, top - 22], [226, top], [236, top + 6], [224, foot - 40], [236, foot], [228, tall]])
  shadow(c, wall, '#0009', 14, 6, 4)
  texture(c, wall, rock(height > 300 ? 'sand' : 'crag'), grain, 0, 0)
  c.fillStyle = fade(c, [0, 0], [236, 0], [[0, '#0b1a2494'], [0.6, '#0b1a2422'], [1, '#fff2cf2e']])
  c.fill(wall)
  bevel(c, wall, '#fff1c88f', '#0009', 1.6)
  const grass = shape([[-4, top - 26], [150, top - 22], [150, top - 12], [-4, top - 14]])
  texture(c, grass, rock('turf'), 0.3, 0, 0)

  // The river comes off the ledge and falls with a little forward speed.
  stream(c, [[120, top - 23], [226, top - 3], [234, top + 2], [120, top - 12]], seconds, 40, 0.5, 2)
  const out = Math.min(34, 260 / Math.sqrt(height))
  curtainSheet(c, {
    front: (t) => [226 + out * Math.sqrt(t), top - 2 + t * (foot - top + 2)],
    across: [40, 5],
    meters: height,
    time: seconds,
  })

  const pool = shape([[232, foot], [width, foot], [width, tall], [226, tall]])
  c.fillStyle = deep(c, foot, tall + 20)
  c.fill(pool)
  const lake = stream(c, [[232, foot], [width, foot], [width, foot + 16], [230, foot + 16]], seconds, 12, 0.6, 1)
  c.fillStyle = '#d5f2f26b'
  c.fill(lake)
  mist(c, { x: 246 + out, y: foot + 8, spread: 52, rise: 46, size: 26, time: seconds, amount: 1.1, count: 34 })

  // The measuring board behind both lanes.
  const board = shape([[372, top - 30], [656, top - 30], [656, foot], [372, foot]])
  c.fillStyle = '#04182570'
  c.fill(board)
  bevel(c, board, '#ffffff40', '#0008', 1)
  c.font = '700 11px Arial, Helvetica, sans-serif'
  c.textAlign = 'right'
  const step = [1, 2, 5, 10, 20, 50, 100, 200].find((gap) => height / gap <= 9) ?? 200
  for (let m = 0; m <= height + 0.001; m += step) {
    const y = level(height, m)
    c.fillStyle = '#ffffff38'
    c.fillRect(372, y, 284, 1)
    c.fillStyle = '#ffffffe0'
    c.fillText(`${m} m`, 366, y + 4)
  }
  c.textAlign = 'center'
  const gap = flash(height)
  const end = 0.0001
  const fallen = { free: (t: number) => (gravity * t * t) / 2, air: (t: number) => fallenAfter(t, drop) }
  for (const lane of ['free', 'air'] as const) {
    const x = lanes[lane]
    c.fillStyle = '#ffffff1c'
    c.fillRect(x - 0.75, top, 1.5, foot - top)
    let count = 0
    for (let t = 0; t <= time + end && count < 60; t += gap, count++) {
      const y = level(height, fallen[lane](t))
      if (fallen[lane](t) > height) break
      sphere(c, x, y, 5, lane === 'free' ? 'white' : 'blue', 0.62)
    }
    const now = Math.min(height, fallen[lane](time))
    sphere(c, x, level(height, now), 9.5, lane === 'free' ? 'white' : 'blue')
    if (now >= height) mist(c, { x, y: foot + 6, spread: 12, rise: 16, size: 12, time: seconds + (lane === 'free' ? 0 : 3), amount: 1, count: 10 })
  }
}
export const tags = (height: number, time: number, drop: number): readonly [Point, Point] => [
  [lanes.free, level(height, (gravity * time * time) / 2)], [lanes.air, level(height, fallenAfter(time, drop))],
]
