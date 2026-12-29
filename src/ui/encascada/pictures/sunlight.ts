import { across, grainHeight, haze, mirrorPath } from '@waterfallsim/studio/encyclopedia/models/sunlight'
import { dot, fade, line, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { broadFall } from '@waterfallsim/studio/ui/encascada/pictures/montage'

export const size = { width: 680, height: 400, margin: 34 }
export const scale = 66
export const position = (x: number, y: number): Point => [72 + scale * x, 200 - scale * y]

function trace(c: Ink, points: Point[], color: string, width = 3) {
  c.strokeStyle = color
  c.lineWidth = width
  c.stroke(line(points))
}

function shaft(c: Ink, x: number, height: number, time: number, power: number) {
  c.save()
  c.translate(x, 0)
  c.transform(1, 0, -.48, 1, 0, 0)
  c.globalAlpha = power
  c.fillStyle = fade(c, [-96, 0], [96, 0], [[0, '#ffba5000'], [.4, '#ffcb6277'], [.5, '#fff4cecc'], [.7, '#ffcb6266'], [1, '#ffba5000']])
  c.fillRect(-96, 0, 192, height)
  c.fillStyle = '#fff9ce'
  for (let i = 0; i < 72; i++) {
    const t = time * (.3 + .15 * (i % 4)) + i
    dot(c, 54 * Math.sin(i * 73) + 11 * Math.sin(t), (time * (4 + i % 12) + i * 47) % height, 1.1 + .8 * Math.cos(t))
  }
  c.restore()
}

export function paintMirror(c: Ink, height: number, time: number) {
  const { hit, fraction } = mirrorPath(height)
  const eye = position(0, height)
  const twin = position(0, -height)
  const grain = position(across, grainHeight)
  const bounce = position(hit, 0)
  broadFall(c, 680, 210, time)
  c.fillStyle = '#0a292eb6'
  c.fillRect(0, 0, 680, 200)
  shaft(c, grain[0] + grain[1] * .48, 200, time, .8)
  c.fillStyle = fade(c, [0, 200], [0, 400], [[0, '#136574'], [1, '#081e32']])
  c.fillRect(0, 200, 680, 200)
  trace(c, [[0, 200], [680, 200]], '#b7fff0', 2)
  c.setLineDash([5, 6])
  trace(c, [twin, bounce], '#ecc88d', 2)
  trace(c, [[bounce[0], 135], [bounce[0], 265]], '#f5f5e8a0', 2)
  c.setLineDash([])
  trace(c, [grain, eye], '#b8ffee')
  trace(c, [grain, bounce], '#ffcf67', 4)
  trace(c, [bounce, eye], '#ffd977', 1.5 + fraction * 15)
  c.fillStyle = '#fff9ca'
  dot(c, ...grain, 7)
  dot(c, ...bounce, 5)
  for (const [x, y] of [eye, twin]) {
    c.fillStyle = y < 200 ? '#ebfffb' : '#96bcbf'
    c.beginPath()
    c.ellipse(x, y, 17, 10, 0, 0, Math.PI * 2)
    c.fill()
    c.fillStyle = '#0c3441'
    dot(c, x + 4, y, 7)
    c.fillStyle = 'white'
    dot(c, x + 6, y - 2, 2)
  }
}

export function paintHaze(c: Ink, extinction: number, g: number, angle: number, time: number) {
  const { light, through } = haze(10, extinction, g, angle)
  broadFall(c, 680, 219, time)
  c.fillStyle = '#112b32'
  c.globalAlpha = .35 + .65 * (1 - through)
  c.fillRect(0, 0, 680, 220)
  c.globalAlpha = 1
  shaft(c, 272, 220, time, light / (1 + light))
  shaft(c, 436, 220, time, .72 * light / (1 + light))
  c.fillStyle = '#0e303c'
  c.fillRect(0, 220, 680, 180)
  for (const y of [240, 303, 366]) trace(c, [[40, y], [640, y]], '#44737a', 1)
  const green: Point[] = []
  const gold: Point[] = []
  for (let i = 0; i <= 120; i++) {
    const sample = haze(i / 12, extinction, g, angle)
    green.push([40 + i * 5, 366 - sample.through * 126])
    gold.push([40 + i * 5, 366 - sample.light / (1 + sample.light) * 126])
  }
  trace(c, green, '#8cead6', 4)
  c.setLineDash([9, 4])
  trace(c, gold, '#ffcd62', 4)
  c.setLineDash([])
  c.font = '18px system-ui'
  c.fillStyle = '#faf4d9'
  c.textAlign = 'center'
  for (const distance of [0, 5, 10]) c.fillText(distance + ' m', 40 + 60 * distance, 390)
}
