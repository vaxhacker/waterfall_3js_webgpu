/**
 * The picture of FUMAR0LE: a waterfall at dusk whose ridge is the response of
 * the filter. The sound glows inside the rock as far as it is loud, and steam
 * rises where the two vents stand now. Everything follows real numbers, and
 * nothing jumps in brightness.
 */
import { VentValley } from '@waterfallsim/studio/ui/vent-landscape'
import type { ventPlace as place } from '@waterfallsim/studio/scene/fumarole-design'

export const emberInk = '#ff8148', sulphurInk = '#ecd873'
export const ventInks = [emberInk, sulphurInk] as const

/** Frame of the plot in pixels, and its range in dB. */
const edge = { side: 18, top: 16, bottom: 24 }
const highest = 30, lowest = -42

export const plotX = (at: number, w: number) => edge.side + at * (w - 2 * edge.side)
export const plotY = (db: number, h: number) =>
  edge.top + (highest - Math.min(highest + 6, Math.max(lowest, db))) / (highest - lowest) * (h - edge.top - edge.bottom)
/** Where the handle of a vent stands: about as high as its peak rises. */
export const peakDb = (peak: number) => -3 + .33 * peak
export const plotSpan = (w: number, h: number) => ({
  across: w - 2 * edge.side,
  up: (h - edge.top - edge.bottom) * 33 / (highest - lowest),
})

export interface VentView {
  /** Response in dB, evenly along the logarithmic scale: both ears, and what lies between. */
  middle: Float32Array
  left: Float32Array
  right: Float32Array
  /** The ears stand apart far enough to draw each. */
  apart: boolean
  /** Loudness along the same scale, 0 to 1 for the lowest 84 dB. */
  heat: Float32Array
  /** Where each vent stands now, 0 to 1 along the scale: middle, left, right. */
  vents: readonly (readonly [number, number, number])[]
  /** Which vents filter at all. */
  open: readonly boolean[]
  /** How strongly each steams, 0 to 1. */
  steam: readonly number[]
}

const stars = Array.from({ length: 70 }, (_, i) => {
  const hash = (n: number) => { const x = Math.sin(n * 91.7 + 7.3) * 9157.3; return x - Math.floor(x) }
  return [hash(i), hash(i + 200) ** 1.5 * .21, .1 + .5 * hash(i + 400) ** 4] as const
})

let puff: HTMLCanvasElement | undefined
function puffSprite() {
  const layer = document.createElement('canvas')
  layer.width = layer.height = 64
  const c = layer.getContext('2d')!
  const mist = c.createRadialGradient(32, 32, 0, 32, 32, 32)
  mist.addColorStop(0, '#e7dfe6aa')
  mist.addColorStop(.45, '#cfc3cf4a')
  mist.addColorStop(1, '#b9adbd00')
  c.fillStyle = mist
  c.fillRect(0, 0, 64, 64)
  return layer
}

/** Puffs of steam. Each keeps the place and the strength it was born with, so
 * a sweeping vent leaves a leaning trail. */
export class Steam {
  readonly valley = new VentValley()
  private static readonly count = 34
  private readonly puffs = Array.from({ length: 2 * Steam.count }, (_, i) => ({
    age: (i % Steam.count) / Steam.count, x: 0, y: 0, strength: 0, lean: Math.sin(i * 2.4), size: .7 + .5 * Math.abs(Math.sin(i * 5.1)),
  }))
  private last = 0

  clear() {
    for (const one of this.puffs) one.strength = 0
  }
  draw(c: CanvasRenderingContext2D, h: number, now: number, spots: readonly (readonly [number, number])[], steam: readonly number[]) {
    puff ??= puffSprite()
    const passed = Math.min(.1, Math.max(0, (now - this.last) / 1000))
    this.last = now
    c.save()
    c.globalCompositeOperation = 'lighter'
    for (const [i, one] of this.puffs.entries()) {
      const vent = i < Steam.count ? 0 : 1, [x, y] = spots[vent]!
      one.age += passed * (.17 + .04 * one.lean)
      if (one.age >= 1) {
        one.age %= 1
        one.x = x
        one.y = y
        one.strength = steam[vent]!
      }
      if (one.strength < .02) continue
      // Thin and wide, so that the puffs run together into one plume that the wind bends.
      const { age } = one, size = (13 + 105 * age) * one.size
      const across = one.x + one.lean * (2 + 9 * age) + 85 * age ** 1.7, above = one.y - 6 - h * .42 * age ** .8
      c.globalAlpha = .3 * one.strength * Math.sin(Math.PI * Math.sqrt(age)) ** 1.2
      c.drawImage(puff, across - size / 2, above - size / 2, size, size)
    }
    c.restore()
  }
}

function trace(c: CanvasRenderingContext2D, line: Float32Array, w: number, h: number, down = 0) {
  c.beginPath()
  for (let i = 0; i < line.length; i++) c.lineTo(plotX(i / (line.length - 1), w), plotY(line[i]!, h) + down)
}
const at = (line: Float32Array, place: number) => line[Math.round(Math.min(1, Math.max(0, place)) * (line.length - 1))]!

export function drawVents(c: CanvasRenderingContext2D, w: number, h: number, view: VentView, steam: Steam, now: number, scale: typeof place) {
  const floor = h - edge.bottom

  steam.valley.paint(c, w, h, now * .001, Math.max(...view.steam))
  c.fillStyle = '#efe6ea'
  for (const [x, y, light] of stars) {
    c.globalAlpha = light
    c.fillRect(Math.round(x * w), Math.round(y * h), 1, 1)
  }
  c.globalAlpha = 1

  const spots = view.vents.map(([middle]) => [plotX(middle, w), Math.min(floor, plotY(at(view.middle, middle), h))] as const)
  steam.draw(c, h, now, spots, view.steam)

  // The rock, down to the ground
  trace(c, view.middle, w, h)
  c.lineTo(w - edge.side, floor)
  c.lineTo(edge.side, floor)
  c.closePath()
  const rock = c.createLinearGradient(0, edge.top, 0, floor)
  rock.addColorStop(0, '#082833a0')
  rock.addColorStop(.55, '#07303785')
  rock.addColorStop(1, '#091f2797')
  c.fillStyle = rock
  c.fill()
  c.save()
  c.clip()
  // Its layers, and the sound that glows between them
  c.lineWidth = 1
  for (let i = 1; i < 8; i++) {
    trace(c, view.middle, w, h, i * 13 + i * i * 1.4)
    c.strokeStyle = '#b9f8e4'
    c.globalAlpha = .14 - .016 * i
    c.stroke()
  }
  c.restore()
  c.save()
  const heat = c.createLinearGradient(0, h * .2, 0, floor)
  heat.addColorStop(0, '#ffcf8d')
  heat.addColorStop(.35, '#ff7a3c')
  heat.addColorStop(1, '#8f1f1c')
  c.beginPath()
  c.moveTo(edge.side, floor)
  for (let i = 0; i < view.heat.length; i++) c.lineTo(plotX(i / (view.heat.length - 1), w), floor - view.heat[i]! * (floor - edge.top))
  c.lineTo(w - edge.side, floor)
  c.closePath()
  c.fillStyle = heat
  c.globalAlpha = .2
  c.fill()
  trace(c, view.middle, w, h)
  c.lineTo(w - edge.side, floor)
  c.lineTo(edge.side, floor)
  c.closePath()
  c.clip()
  c.beginPath()
  c.moveTo(edge.side, floor)
  for (let i = 0; i < view.heat.length; i++) c.lineTo(plotX(i / (view.heat.length - 1), w), floor - view.heat[i]! * (floor - edge.top))
  c.lineTo(w - edge.side, floor)
  c.closePath()
  c.globalAlpha = .5
  c.fill()
  c.restore()

  // Zero dB and three places on the scale
  c.save()
  c.fillStyle = c.strokeStyle = '#fff3d0'
  c.font = '12px "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif'
  c.globalAlpha = .34
  c.setLineDash([2, 5])
  c.beginPath()
  c.moveTo(edge.side, plotY(0, h))
  c.lineTo(w - edge.side, plotY(0, h))
  c.stroke()
  c.setLineDash([])
  c.textAlign = 'center'
  for (const [hz, name] of [[50, '50'], [200, '200'], [1000, '1k'], [5000, '5k'], [15000, '15k']] as const) {
    const x = plotX(scale(hz), w)
    c.globalAlpha = .3
    c.fillRect(x, floor, 1, 4)
    c.globalAlpha = 1
    c.shadowColor = '#03151c'
    c.shadowBlur = 4
    c.fillText(name, x, h - 7)
  }
  c.restore()

  // The ridge, lit by its vents
  if (view.apart) {
    c.lineWidth = 1
    c.strokeStyle = '#f0ddd4'
    c.globalAlpha = .4
    trace(c, view.left, w, h)
    c.stroke()
    trace(c, view.right, w, h)
    c.stroke()
    c.globalAlpha = 1
  }
  trace(c, view.middle, w, h)
  c.lineJoin = 'round'
  c.lineWidth = 5
  c.strokeStyle = '#081922ba'
  c.stroke()
  c.lineWidth = 2
  c.strokeStyle = '#e7ffeb'
  c.stroke()
  for (const [i, [x, y]] of spots.entries()) {
    if (!view.open[i]) continue
    const reach = 74, light = c.createRadialGradient(x, y, 0, x, y, reach)
    light.addColorStop(0, ventInks[i]!)
    light.addColorStop(1, ventInks[i]! + '00')
    c.strokeStyle = light
    c.lineWidth = 3
    trace(c, view.middle, w, h)
    c.stroke()
    c.save()
    c.globalCompositeOperation = 'lighter'
    c.globalAlpha = .2 + .4 * view.steam[i]!
    c.fillStyle = light
    c.beginPath()
    c.arc(x, y, reach, 0, 2 * Math.PI)
    c.fill()
    c.restore()
    // How far the ears stand apart, on the ground below
    const [, left, right] = view.vents[i]!
    c.fillStyle = ventInks[i]!
    c.fillRect(plotX(Math.min(left, right), w) - 1, floor + 1 + 3 * i, Math.abs(right - left) * (w - 2 * edge.side) + 2, 2)
    c.beginPath()
    c.arc(x, y, 3.5, 0, 2 * Math.PI)
    c.fill()
  }
}
