import { coreDepth, sheetThickness } from '@waterfallsim/studio/encyclopedia/models/pool'
import { arrow } from '@waterfallsim/studio/ui/reference/arrow'
import { bevel, dice, fade, shadow, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { clamp, smooth } from '@waterfallsim/studio/ui/reference/relief'
import { rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { curtainSheet, deep, mist, stream } from '@waterfallsim/studio/ui/encascada/water'
import { person } from '@waterfallsim/studio/ui/encascada/pictures/channel'
import { wood } from '@waterfallsim/studio/ui/encascada/pictures/retreat'

export const size = { width: 680, height: 400, margin: 34 } as const
const surface = 128
const strike = 214

export interface PoolView {
  height: number
  perMeter: number
  depth: number
  /** Largest stone the water can shift at the bed, m. */
  stone: number
}
/** Pixels to a meter, so any pool fills the same part of the plate. */
const poolScale = (depth: number) => 206 / Math.max(depth, 1.2)
export function place({ perMeter, height, depth }: PoolView) {
  const scale = poolScale(depth)
  // A thin sheet is drawn no finer than this, so that it can be seen.
  const thick = Math.max(10, Math.min(64, sheetThickness(perMeter, height) * scale))
  const core = Math.min(depth * 1.04, coreDepth(sheetThickness(perMeter, height)))
  return { scale, thick, core: core * scale, strike, surface, bed: surface + depth * scale }
}
/** Level of the bed across the picture. It is deepest under the jet, a
 * little downstream, and rises to a bar where the stones are dropped. */
function bedLine(bottom: number) {
  return (x: number) => {
    const upstream = smooth(150, 236, x)
    const down = smooth(292, 560, x)
    const bar = Math.exp(-(((x - 566) / 62) ** 2)) * 0.14
    return surface + (bottom - surface) * clamp(0.12 + 0.88 * upstream - 0.72 * down - bar, 0.07, 1)
  }
}

export function paintPool(c: Ink, view: PoolView, time: number) {
  const { width, height } = size
  const { scale, thick, core, bed: bottom } = place(view)
  c.fillStyle = fade(c, [0, 0], [0, surface], [[0, '#1d548f'], [0.6, '#79b3d6'], [1, '#e6f1e8']])
  c.fillRect(0, 0, width, height)
  wood(c, 0, width, surface - 8, 40, 60, 7, '#a9cbd8a0')
  wood(c, 0, width, surface + 1, 27, 0, 17, '#86a9a040')
  const line = bedLine(bottom)
  const back = stream(c, [[0, surface - 7], [width, surface - 7], [width, surface + 1], [0, surface + 1]], time, -14, 0.6, 0)
  c.fillStyle = '#dff4f266'
  c.fill(back)

  // Looking into the pool through its near side.
  const water: Point[] = [[0, surface], [width, surface], [width, line(width)]]
  for (let x = width; x >= 0; x -= 8) water.push([x, line(x)])
  const tank = shape(water)
  c.fillStyle = deep(c, surface, Math.max(bottom, surface + 160))
  c.fill(tank)
  c.save()
  c.clip(tank)
  // Shafts of light, bent downstream.
  for (let i = 0; i < 9; i++) {
    const x = 270 + i * 52
    const ray = shape([[x, surface], [x + 20, surface], [x - 40, bottom + 30], [x - 96, bottom + 30]])
    c.fillStyle = fade(c, [0, surface], [0, bottom], [[0, '#e6fffb1f'], [1, '#e6fffb00']])
    c.fill(ray)
  }
  bubbles(c, view, thick, bottom, time)
  // The core: water still moving as fast as when it struck.
  const cone = shape([[strike - thick / 2, surface], [strike + thick / 2, surface], [strike + 2, surface + core]])
  c.fillStyle = fade(c, [0, surface], [0, surface + core], [[0, '#ffffffd9'], [1, '#ffe08a99']])
  c.fill(cone)
  c.strokeStyle = '#fff6cc'
  c.lineWidth = 1.2
  c.stroke(cone)
  c.restore()

  // Rock: the wall behind the fall and the bed, cut through.
  const ground: Point[] = [[0, surface - 128], [118, surface - 128], [128, surface - 40], [140, surface + 6]]
  for (let x = 146; x <= width; x += 6) ground.push([x, line(x)])
  ground.push([width, height + 3], [0, height + 3])
  const cut = shape(ground)
  shadow(c, cut, '#000a', 12, 4, -3)
  texture(c, cut, rock('basalt'), 0.62, 0, 0)
  c.fillStyle = fade(c, [0, 0], [width, height], [[0, '#fff2cc2e'], [0.4, '#0000'], [1, '#00081299']])
  c.fill(cut)
  bevel(c, cut, '#fff1c88f', '#0009', 1.5)
  const lawn = shape([[0, surface - 133], [118, surface - 131], [120, surface - 122], [0, surface - 120]])
  texture(c, lawn, rock('turf'), 0.3)

  curtainSheet(c, {
    front: (t) => [strike - thick / 2 - (1 - t) ** 2 * 62, surface - 131 + t * 133],
    across: [thick, 0], meters: view.height * 0.6, time, strips: 60,
  })
  mist(c, { x: strike, y: surface + 5, spread: 40 + thick, rise: 34, size: 20, time, amount: 1.1, count: 34 })
  mist(c, { x: strike + 30, y: surface - 8, spread: 80, rise: 84, size: 30, time: time * 0.6, amount: 0.4, count: 18, drift: 50 })

  stones(c, view, line, scale, time)

  // Which way the water goes: down with the jet, out along the bed, up at the
  // boil, and back to the fall along the top.
  const drop = bottom - surface
  const turn = (points: readonly Point[], wide: number, light = '#f2ffff', dark = '#36b3cf') => arrow(c, points, wide, light, dark, 0.86)
  turn([[strike + thick / 2 + 16, surface + drop * 0.3], [strike + 32 + thick / 2, surface + drop * 0.62], [strike + 84, surface + drop * 0.84], [strike + 160, surface + drop * 0.72]], 13)
  turn([[strike + 186, surface + drop * 0.62], [strike + 216, surface + drop * 0.36], [strike + 196, surface + 25], [strike + 128, surface + 17], [strike + thick / 2 + 44, surface + 19]], 11)
  turn([[strike + 232, surface + drop * 0.4], [strike + 286, surface + 26], [strike + 380, surface + 18]], 11, '#ffffff', '#7fd0a8')
  turn([[strike - thick / 2 - 11, surface + drop * 0.4], [strike - thick / 2 - 16, surface + drop * 0.62], [strike - thick / 2 - 34, surface + drop * 0.54], [strike - thick / 2 - 35, surface + drop * 0.2], [strike - thick / 2 - 12, surface + 14]], 8)
  c.fillStyle = fade(c, [0, height - 44], [0, height], [[0, '#0000'], [1, '#00060f80']])
  c.fillRect(0, height - 44, width, 44)
  person(c, 632, line(632) < surface + 14 ? surface : surface, Math.max(3, 1.7 * scale))
}

/** Air dragged under. Fine bubbles rise slowly, so they show where the water
 * is really going. */
function bubbles(c: Ink, { height }: PoolView, thick: number, bottom: number, time: number) {
  const drop = bottom - surface
  const rate = 0.1 + 0.05 * Math.min(2, Math.sqrt(height) / 8)
  for (let i = 0; i < 230; i++) {
    const a = (i * 0.61803) % 1
    const b = (i * 0.75487) % 1
    const side = (i * 0.5698) % 1
    const life = (time * rate * (0.7 + 0.6 * b) + a) % 1
    const dive = Math.sin(Math.PI * Math.min(1, life * 1.15) ** 0.7) * drop * (0.35 + 0.62 * side)
    const along = side < 0.2 ? -1 : 1
    const x = strike + (b - 0.5) * thick + along * (6 + life ** 1.6 * (along < 0 ? 44 : 60 + 150 * side))
    const r = 1 + 5.5 * (1 - life) * b + 1.4
    c.globalAlpha = 0.62 * (1 - life) ** 0.6
    const glow = c.createRadialGradient(x - r * 0.3, surface + dive - r * 0.3, 0, x, surface + dive, r)
    glow.addColorStop(0, '#ffffff')
    glow.addColorStop(0.55, '#d8f7f8b0')
    glow.addColorStop(1, '#d8f7f800')
    c.fillStyle = glow
    c.fillRect(x - r, surface + dive - r, 2 * r, 2 * r)
  }
  c.globalAlpha = 1
}

/** Stones on the bed at true size. Those the water can lift roll and hop;
 * the rest sit still. */
function stones(c: Ink, { stone }: PoolView, line: (x: number) => number, scale: number, time: number) {
  const sizes = [0.1, 0.2, 0.35, 0.6, 1, 1.6, 2.6]
  sizes.forEach((across, i) => {
    const r = Math.max(1.5, (across * scale) / 2)
    if (r > 34) return
    const loose = across <= stone
    const phase = (time * 0.5 + i * 0.37) % 1
    const x = 250 + i * 25 + (loose ? Math.sin(phase * Math.PI * 2) * 8 : 0)
    const y = line(x) - r * 0.8 - (loose ? Math.abs(Math.sin(phase * Math.PI * 4)) * Math.min(14, 5 + r) : 0)
    const random = dice(i * 311 + 5)
    const edge: Point[] = Array.from({ length: 11 }, (_, k) => {
      const angle = (k / 11) * 2 * Math.PI + (loose ? time * 0.9 : i)
      const reach = r * (0.82 + 0.26 * random())
      return [x + Math.cos(angle) * reach, y + Math.sin(angle) * reach * 0.86]
    })
    const body = shape(edge)
    shadow(c, body, '#000b', 5, 1, 2)
    c.fillStyle = fade(c, [x - r, y - r], [x + r, y + r], loose ? [[0, '#ffe2a8'], [1, '#8a5a1e']] : [[0, '#dadfe2'], [1, '#4b545c']])
    c.fill(body)
    c.strokeStyle = '#0008'
    c.lineWidth = 0.8
    c.stroke(body)
  })
}
