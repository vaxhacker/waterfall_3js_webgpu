import { html } from 'lit'
import { LivePicture, showPicture, type Sheet } from '@waterfallsim/studio/ui/live-picture'
import { requiredElements } from '@waterfallsim/sdk/dom'
import styles from './styles/tube-sample.css'

/** The same numbers every time, from 0 to 1. */
export function numbers(seed: number) {
  let n = seed | 0
  return () => {
    n = (n + 0x6d2b79f5) | 0
    let t = Math.imul(n ^ (n >>> 15), 1 | n)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const inks = {
  sewage: { top: '#6d5a24', foot: '#2b2210', speck: '#1b1408' },
  toxic: { top: '#5f9a12', foot: '#1d3c08', speck: '#0f2405' },
} as const
const scumInks = ['#a98a4c', '#8b6d36', '#c4a566', '#6f5427', '#b79a5b'], foamInks = ['#9fd13c', '#78a828', '#c3ea68', '#5d8a1c', '#b1dd4e'], sludgeInks = ['#1d150b', '#2b2012', '#120d07', '#3a2b18']

/** One of a few colors, for a number from 0 to 1. */
const pick = (colors: readonly string[], at: number) => colors[Math.floor(at * colors.length)] ?? '#000'

/** What stands in a glass of waste: scum on top, sludge at the foot, and
 * specks between them. The amounts are shares of the height. */
export class TubeSample extends LivePicture {
  static override styles = styles
  static override properties = {
    scum: { type: Number }, sludge: { type: Number }, clump: { type: Number }, murk: { type: Number }, green: { type: Number },
  }
  /** Shares of the height that scum and sludge take. */
  declare scum: number
  declare sludge: number
  /** Clump scale in meters. Larger clumps make larger lumps. */
  declare clump: number
  /** Specks in the liquid, from 0 to 1. */
  declare murk: number
  /** Share of the liquid that is toxic waste. */
  declare green: number
  private drawn = ''

  constructor() {
    super()
    this.scum = this.sludge = this.murk = this.green = 0
    this.clump = 1
  }
  protected override get blank() { return !this.drawn }
  protected override *paint({ width, height, density }: Sheet) {
    const { scum, sludge, clump, murk, green } = this, all = [width, height, density, scum, sludge, clump, murk, green].join()
    if (all === this.drawn) return
    const sheet = new OffscreenCanvas(Math.round(width * density), Math.round(height * density)), c = sheet.getContext('2d')
    if (!c) return
    c.scale(density, density)
    for (const [ink, share] of [[inks.sewage, 1], [inks.toxic, green]] as const) {
      const liquid = c.createLinearGradient(0, 0, 0, height)
      liquid.addColorStop(0, ink.top)
      liquid.addColorStop(1, ink.foot)
      c.globalAlpha = share
      c.fillStyle = liquid
      c.fillRect(0, 0, width, height)
    }
    const lump = (x: number, y: number, size: number, fill: string, light: number, random: () => number) => {
      c.save()
      c.translate(x, y)
      c.rotate(random() * 3)
      c.beginPath()
      c.ellipse(0, 0, size, size * (0.55 + 0.35 * random()), 0, 0, 7)
      c.fillStyle = fill
      c.fill()
      if (light) {
        c.beginPath()
        c.ellipse(-0.22 * size, -0.24 * size, 0.55 * size, 0.3 * size, 0, 0, 7)
        c.fillStyle = `rgb(255 244 205 / ${light})`
        c.fill()
      }
      c.restore()
    }
    // Every speck has its place, and more of them show as the liquid thickens.
    const random = numbers(41)
    for (let i = 0; i < 260; i++) {
      const x = random() * width, y = random() ** 0.7 * height, size = 0.6 + 2 * random() ** 3, needs = random()
      if (needs >= murk) continue
      c.globalAlpha = 0.35 + 0.5 * random()
      c.fillStyle = green > 0.5 ? inks.toxic.speck : inks.sewage.speck
      c.fillRect(x, y, size * 1.5, size)
    }
    c.globalAlpha = 1
    yield
    const size = 3 + 6.5 * Math.sqrt(clump / 6)
    if (sludge > 0) {
      const top = height * (1 - sludge), own = numbers(7)
      const haze = c.createLinearGradient(0, top - 26, 0, top + 8)
      haze.addColorStop(0, '#150e0600')
      haze.addColorStop(1, '#150e06')
      c.fillStyle = haze
      c.fillRect(0, top - 26, width, height)
      for (let y = 0; y < height * sludge + size; y += size * 0.62)
        for (let x = -size; x < width + size; x += size * 1.15)
          lump(x + size * own(), top + y + size * (own() - 0.35), size * (0.6 + 0.6 * own()), pick(sludgeInks, own()), 0.05, own)
      yield
    }
    if (scum > 0) {
      const foot = height * scum, own = numbers(23)
      for (let y = foot; y > -size; y -= size * 0.55)
        for (let x = -size; x < width + size; x += size * 1.05)
          lump(x + size * own(), y + size * (own() - 0.6), size * (0.55 + 0.6 * own()), pick(own() < green ? foamInks : scumInks, own()), 0.16, own)
      yield
    }
    showPicture(requiredElements(this.renderRoot)<HTMLCanvasElement>('canvas'), sheet)
    this.drawn = all
  }
  protected override render() {
    return html`<canvas></canvas>`
  }
}
customElements.define('tube-sample', TubeSample)
