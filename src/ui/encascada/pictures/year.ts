import { dice, fade, shape, texture, type Ink } from '@waterfallsim/studio/ui/reference/brush'
import { clamp, smooth } from '@waterfallsim/studio/ui/reference/relief'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { deep, fallingStrip, mist, stream } from '@waterfallsim/studio/ui/encascada/water'
import { dapple, ragged } from '@waterfallsim/studio/ui/encascada/pictures/montage'

export const size = { width: 680, height: 320, margin: 0 } as const
export interface YearView {
  /** Flow as a multiple of the river's own mean. */
  share: number
  /** 0–11. */
  month: number
}
/** How deep in winter a month is, 0–1, and how far into fall color. */
const winter = [1, 0.95, 0.5, 0.1, 0, 0, 0, 0, 0, 0, 0.25, 0.8] as const
const autumn = [0, 0, 0, 0, 0, 0, 0, 0, 0.35, 1, 0.55, 0] as const

/** One northern fall through the year. Only the water is data: the sheet
 * widens and thickens with the month's flow. */
export function paintYear(c: Ink, { share, month }: YearView, time: number) {
  const { width: w, height: h } = size
  const cold = winter[month]!
  const gold = autumn[month]!
  const lip = 92
  const pool = 262
  c.fillStyle = fade(c, [0, 0], [0, lip], [[0, cold > 0.4 ? '#7f9cb8' : '#3475b6'], [1, cold > 0.4 ? '#e4ebf0' : '#d4ebf0']])
  c.fillRect(0, 0, w, h)
  const hills = shape([...ragged([[0, 64], [130, 40], [290, 58], [420, 36], [560, 54], [w, 38]], 9, 5), [w, lip + 8], [0, lip + 8]])
  texture(c, hills, rock('wood'), 0.13, 0, 0)
  c.fillStyle = cold > 0.4 ? '#dbe6eec4' : gold > 0.4 ? '#c98a4a7a' : '#9dc2c280'
  c.fill(hills)
  // Rows of trees on the bank above the fall.
  const random = dice(1777)
  for (let i = 0; i < 64; i++) {
    const x = random() * w
    const y = lip - 1 + random() * 5
    const tall = 16 + random() * 22
    const pine = random() > 0.55
    if (pine) {
      c.fillStyle = fade(c, [x - 6, 0], [x + 6, 0], [[0, '#3c7040'], [1, '#0d2c1b']])
      c.fill(shape([[x - tall * 0.24, y], [x, y - tall], [x + tall * 0.24, y]]))
      if (cold > 0.2) {
        c.fillStyle = `rgb(250 252 255 / ${cold * 0.85})`
        c.fill(shape([[x - tall * 0.2, y - tall * 0.1], [x, y - tall], [x + tall * 0.06, y - tall * 0.5], [x - tall * 0.05, y - tall * 0.24]]))
      }
      continue
    }
    c.fillStyle = '#4a3a2a'
    c.fillRect(x - 0.8, y - tall * 0.6, 1.6, tall * 0.6)
    const leaf = 1 - cold
    if (leaf > 0.15) {
      const crown = c.createRadialGradient(x - 3, y - tall * 0.8, 1, x, y - tall * 0.62, tall * 0.42)
      const warm = gold > 0.2
      crown.addColorStop(0, warm ? '#ffcf5a' : month < 4 ? '#b9dc6a' : '#8fbf56')
      crown.addColorStop(1, warm ? '#a8431a' : '#1f5228')
      c.globalAlpha = leaf
      c.fillStyle = crown
      c.beginPath()
      c.ellipse(x, y - tall * 0.62, tall * 0.34, tall * 0.4, 0, 0, 7)
      c.fill()
      c.globalAlpha = 1
    } else {
      c.strokeStyle = '#5a4a3a'
      c.lineWidth = 0.8
      for (let k = -2; k <= 2; k++) {
        c.beginPath()
        c.moveTo(x, y - tall * 0.42)
        c.lineTo(x + k * tall * 0.12, y - tall * 0.95 + Math.abs(k) * tall * 0.09)
        c.stroke()
      }
    }
  }
  const wall = shape([...ragged([[0, lip - 4], [150, lip + 1], [530, lip + 1], [w, lip - 6]], 2, 9, 2), [w, h], [0, h]])
  texture(c, wall, rock('crag'), 0.4, 0, 0)
  c.save()
  c.clip(wall)
  dapple(c, w, h, 3, 0.6)
  c.restore()
  c.fillStyle = fade(c, [0, lip], [0, h], [[0, '#0b1a2412'], [1, '#04121a99']])
  c.fill(wall)
  const bank = shape([...ragged([[0, lip - 5], [152, lip - 1]], 1.4, 3, 2), [150, lip + 6], [0, lip + 4]])
  const bank2 = shape([...ragged([[528, lip - 1], [w, lip - 7]], 1.4, 5, 2), [w, lip + 3], [530, lip + 6]])
  for (const edge of [bank, bank2]) {
    texture(c, edge, rock('turf'), 0.26)
    c.fillStyle = `rgb(250 252 255 / ${cold * 0.94})`
    c.fill(edge)
  }

  // A brink with high and low spots. The low ones run first and dry last.
  const from = 154
  const span = 374
  const count = 170
  let covered = 0
  for (let i = 0; i < count; i++) {
    const u = i / count
    const sill = 0.5 + 0.34 * Math.sin(u * 9.4 + 1.1) + 0.2 * Math.sin(u * 23 + 0.4) + 0.12 * Math.sin(u * 57)
    const wet = smooth(-0.14, 0.34, share * 0.78 - sill * 0.62)
    if (wet < 0.03) continue
    covered += wet
    c.globalAlpha = 0.22 + 0.78 * wet
    fallingStrip(c, { x: from + u * span, width: span / count + 0.7, top: lip + sill * 2.4 - 1, bottom: pool + 3, lean: (u - 0.5) * 20, meters: 23, time, column: u * 3.1 })
  }
  c.globalAlpha = 1
  const part = covered / count
  stream(c, [[142, lip - 7], [540, lip - 7], [532, lip + 1.4], [150, lip + 1.4]], time, 24, 0.4, 0)
  const lake = shape([[0, pool + 6], ...ragged([[0, pool + 6], [150, pool - 2], [530, pool - 2], [w, pool + 4]], 2, 4, 3), [w, h], [0, h]])
  c.fillStyle = deep(c, pool - 4, h + 40)
  c.fill(lake)
  c.save()
  c.clip(lake)
  stream(c, [[0, pool - 4], [w, pool - 4], [w, h], [0, h]], time, 14, 0.7, 0)
  c.fillStyle = fade(c, [0, pool - 4], [0, h], [[0, '#e6f6f4a0'], [0.4, '#2f7f8620'], [1, '#062a3390']])
  c.fillRect(0, pool - 4, w, h)
  c.restore()
  // Boulders that the pool drowns in a wet month.
  const rocks = dice(99)
  for (let i = 0; i < 26; i++) {
    const x = 120 + rocks() * 440
    const r = 5 + rocks() * 13
    const y = pool + 8 + rocks() * 12 + clamp(share - 0.7, -0.6, 1.6) * 10
    const stone = shape(Array.from({ length: 9 }, (_, k) => [x + Math.cos(k * 0.7) * r * (0.8 + rocks() * 0.3), y - Math.max(0, Math.sin(k * 0.7)) * r * 0.8] as const))
    texture(c, stone, rock('basalt'), 0.3, x, y)
    c.fillStyle = fade(c, [0, y - r], [0, y], [[0, cold > 0.4 ? '#ffffffd9' : '#fff3cc40'], [0.5, '#0000'], [1, '#02101680']])
    c.fill(stone)
  }
  mist(c, { x: w / 2, y: pool + 4, spread: 60 + 170 * part, rise: 20 + 52 * share, size: 16 + 16 * Math.sqrt(share), time, amount: clamp(0.34 + share * 0.42), count: 60 })
  mist(c, { x: w / 2, y: pool - 10, spread: 110 + 120 * part, rise: 110, size: 44, time: time * 0.6, amount: 0.24 * clamp(share), count: 26 })
  if (cold > 0.6) {
    c.fillStyle = '#ffffffd0'
    for (let i = 0; i < 90; i++) {
      const y = ((i * 47.3 + time * (14 + (i % 5) * 3)) % (h + 10)) - 5
      const x = (i * 83.7 + Math.sin(time * 0.7 + i) * 9) % w
      c.fillRect(x, y, 1.5 + (i % 3) * 0.5, 1.5 + (i % 3) * 0.5)
    }
  }
}
