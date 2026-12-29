import { boughPoint, dice, type ChristmasTree } from '@waterfallsim/studio/graphics/christmas/shape'
import { themeColors } from '@waterfallsim/studio/graphics/christmas/baubles'
import { lampColors } from '@waterfallsim/studio/graphics/christmas/lights'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { pageColor } from '@waterfallsim/studio/ui/page-color'

/** Radius of a tree on a map, in pixels. Small ones are drawn larger than
 * their ground, to be seen and pressed. */
export const mapRadius = (radius: number) => 8 + radius

/** Christmas trees from straight above: their real boughs, the highest last,
 * with the lights and the glass of the settings. */
export function drawTrees(pen: CanvasRenderingContext2D, s: Settings, trees: readonly ChristmasTree[], x: (meters: number) => number, y: (meters: number) => number, unit: number) {
  const lamps = lampColors[s.xmasLightColor].map((color) => pageColor(color, 1.5)), glass = themeColors[s.xmasTheme].map((color) => pageColor(color, 1.4))
  for (const { x: across, z, radius, boughs, seed } of trees) {
    const size = mapRadius(radius * unit), scale = size / radius, roll = dice(seed)
    pen.save()
    pen.translate(x(across), y(z))
    pen.shadowColor = '#000b'
    pen.shadowBlur = 6
    pen.shadowOffsetY = 3
    pen.fillStyle = '#10271c'
    pen.beginPath()
    pen.arc(0, 0, .82 * size, 0, 7)
    pen.fill()
    pen.shadowColor = '#0000'
    pen.lineCap = 'round'
    const dot = (color: string, r: number, wide: number) => {
      const bough = boughs[Math.floor(roll() * boughs.length)]!, [px, , pz] = boughPoint(bough, .55 + .42 * roll())
      pen.fillStyle = color
      pen.beginPath()
      pen.arc(px * scale, pz * scale, r, 0, 7)
      pen.globalAlpha = wide
      pen.fill()
    }
    for (const bough of [...boughs].sort((a, b) => a.tier - b.tier)) {
      const [px, , pz] = boughPoint(bough, 1), high = .35 + .65 * bough.tier, white = .5 * Math.min(1, s.xmasSnow) * high, shade = (from: number, to: number) => Math.round(from + (232 - from) * white + to * high)
      pen.strokeStyle = `rgb(${shade(26, 36)} ${shade(56, 62)} ${shade(40, 34)})`
      pen.lineWidth = Math.max(1.1, .15 * bough.length * scale * (.6 + .5 * s.xmasFull))
      pen.beginPath()
      pen.moveTo(0, 0)
      pen.lineTo(px * scale, pz * scale)
      pen.stroke()
    }
    for (let i = 0; i < Math.min(16, s.xmasBaubles / 7); i++) dot(glass[i % glass.length]!, Math.max(1.2, .055 * size), .95)
    pen.globalCompositeOperation = 'lighter'
    for (let i = 0; i < Math.min(60, s.xmasLights / 7); i++) dot(lamps[i % lamps.length]!, .9, .6 + .4 * roll())
    pen.restore()
  }
}
