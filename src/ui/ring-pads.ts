import { poolDisplacement } from '../sim/ripples'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { clamp, MotionPad } from './motion-pad'

const ink = '#55ffe0', trough = '#ae83ff', faint = '#ffffff38'
const sampleAge = 0.6
const oneRing = new Float32Array([0, 0, 0, 1])
const speed = (s: Settings) => Math.sqrt(s.gravity * 0.64) * s.rippleRate
/** Distance between two crests, in metres. The equation uses 19 rad/m. */
export const crestSpacing = (s: Pick<Settings, 'rippleBands'>) => ((2 * Math.PI) / 19) * s.rippleBands
/** Seconds until a ring is dropped from the picture. */
export const ringLife = (s: Pick<Settings, 'rippleDecay'>) => 2.6 * s.rippleDecay

function limit(key: Parameter, value: number) {
  const [, min, max, step] = controls[key]
  return Number((Math.round(clamp(value, min, max) / step) * step).toFixed(4))
}
/** The ring term of the pool equation on its own, at full strength and
 * without stretch, drift, twist or tide. */
export function ringHeight(s: Settings, metresFromFront: number) {
  const plain = { ...s, ripple: 100, swell: 0, freeze: 0, rippleSkew: 1, rippleDrift: 0, rippleTwist: 0 }
  return poolDisplacement(plain, sampleAge, sampleAge * speed(s) + metresFromFront, 0, oneRing, 0)
}
function grip(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = '#08090b'
  ctx.fillRect(x - 10, y - 10, 20, 20)
  ctx.fillStyle = '#ff602f'
  ctx.fillRect(x - 8, y - 8, 16, 16)
  ctx.fillStyle = '#fff'
  ctx.fillRect(x - 1, y - 8, 2, 16)
}
function directions(ctx: CanvasRenderingContext2D, up: string, right: string, w: number) {
  ctx.font = '700 13px "Archivo Narrow", "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif'
  ctx.fillStyle = '#d5d8db'
  ctx.fillText(`↑ ${up}`, 8, 15)
  ctx.textAlign = 'right'
  ctx.fillText(`${right} →`, w - 8, 15)
}

/** A cut through one ring. Up and down sets its height, sideways the
 * distance between crests. */
export class RingShape extends MotionPad {
  protected label = 'Ring height and spacing'
  protected help = 'One ring cut through the middle, 0.6 seconds after it lands. Drag up for taller rings and right to space the crests apart. Arrow keys do the same.'
  protected watch() { return false }
  private place(s: Settings, w: number, h: number) {
    const x = (m: number) => w * (0.3 + m * 0.5)
    const y = (m: number) => h * (0.5 - m * 1.6)
    return { x, y, crest: x(crestSpacing(s) / 4), next: x(crestSpacing(s) * 1.25), top: y(0.068 * s.rippleSize) }
  }
  protected draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const s = this.live ?? this.settings
    const { y } = this.place(s, w, h)
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = faint
    ctx.fillRect(0, y(0), w, 1)
    const line = new Path2D()
    for (let px = 0; px <= w; px += 1.5) line.lineTo(px, y(ringHeight(s, (px / w - 0.3) / 0.5)))
    const paint = ctx.createLinearGradient(0, y(0.03), 0, y(-0.03))
    paint.addColorStop(0, ink)
    paint.addColorStop(1, trough)
    ctx.lineWidth = 3
    ctx.strokeStyle = paint
    ctx.stroke(line)
    const { crest, next, top } = this.place(this.settings, w, h)
    ctx.strokeStyle = '#fffc'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(crest, top)
    ctx.lineTo(next, top)
    ctx.moveTo(crest, top - 5)
    ctx.lineTo(crest, top + 5)
    ctx.stroke()
    grip(ctx, next, top)
    directions(ctx, 'taller', 'wider', w)
    this.readout(`${Math.round(crestSpacing(this.settings) * 100)} cm apart at 100%`)
  }
  protected drag(x0: number, y0: number, w: number, h: number) {
    const { rippleSize, rippleBands } = this.settings
    const perBand = w * 0.5 * 1.25 * crestSpacing({ rippleBands: 1 })
    return (x: number, y: number): Partial<Settings> => ({
      rippleBands: limit('rippleBands', rippleBands + (x - x0) / perBand),
      rippleSize: limit('rippleSize', rippleSize + (y0 - y) / (h * 1.6 * 0.068)),
    })
  }
  protected nudge(dx: number, dy: number): Partial<Settings> {
    const s = this.settings
    return dx ? { rippleBands: limit('rippleBands', s.rippleBands + dx * 0.1) }
      : { rippleSize: limit('rippleSize', s.rippleSize + dy * 0.1) }
  }
}
customElements.define('ring-shape', RingShape)

const seconds = 8
/** Metres on the upright axis. It doubles until the reach fits. */
export const reachScale = (metres: number) => 16 * 2 ** Math.max(0, Math.ceil(Math.log2(metres / 16)))
/** Where a ring's front gets to, and when it fades out. The line thins with
 * the same decay as the ring. Its slope is the speed. */
export class RingReach extends MotionPad {
  protected label = 'Ring lifetime and speed'
  protected help = 'How far a ring travels before it fades. A steeper line is a faster ring. Drag right for rings that last longer and up for faster rings. Arrow keys do the same.'
  protected watch() { return false }
  protected draw(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const floor = h - 26, x = (t: number) => 12 + (t / seconds) * (w - 28)
    const end = ringLife(this.settings), reach = end * speed(this.settings)
    const scale = reachScale(reach)
    const y = (m: number) => Math.max(22, floor - (m / scale) * (floor - 22))
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = faint
    for (let t = 0; t <= seconds; t += 2) ctx.fillRect(x(t), floor - 6, 1, 6)
    ctx.fillRect(x(0), floor, w - 28, 1)
    const s = this.live ?? this.settings
    ctx.strokeStyle = ink
    const life = ringLife(s)
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * life, b = ((i + 1) / 40) * life
      const left = Math.exp((-1.8 * a) / s.rippleDecay)
      ctx.lineWidth = 1 + 7 * left
      ctx.globalAlpha = 0.35 + 0.65 * left
      ctx.beginPath()
      ctx.moveTo(x(a), y(a * speed(s)))
      ctx.lineTo(x(b) + 0.5, y(b * speed(s)))
      ctx.stroke()
    }
    ctx.globalAlpha = 1
    grip(ctx, x(end), y(reach))
    directions(ctx, 'faster', 'lasts longer', w)
    this.readout(`${end.toFixed(1)} s, ${reach.toFixed(1)} m out`)
  }
  protected drag(x0: number, y0: number, w: number, h: number) {
    const { rippleDecay, rippleRate } = this.settings
    const life = ringLife(this.settings), base = speed(this.settings) / rippleRate
    const scale = reachScale(life * speed(this.settings))
    // Sideways changes only the lifetime, and up and down only the speed.
    return (x: number, y: number): Partial<Settings> => ({
      rippleDecay: limit('rippleDecay', rippleDecay + ((x - x0) / (w - 28)) * seconds / 2.6),
      rippleRate: limit('rippleRate', rippleRate + (((y0 - y) / (h - 48)) * scale) / (life * base)),
    })
  }
  protected nudge(dx: number, dy: number): Partial<Settings> {
    const s = this.settings
    return dx ? { rippleDecay: limit('rippleDecay', s.rippleDecay + dx * 0.1) }
      : { rippleRate: limit('rippleRate', s.rippleRate + dy * 0.1) }
  }
}
customElements.define('ring-reach', RingReach)
