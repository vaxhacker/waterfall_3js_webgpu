import { controls } from '@waterfallsim/studio/scene/settings'
import { MotionPad } from '@waterfallsim/studio/ui/motion-pad'
import { sliderValue } from '@waterfallsim/studio/ui/shroomz-play'
import type { ShroomPage, ShroomSlider } from '@waterfallsim/studio/ui/shroomz-settings'

type Page = Exclude<ShroomPage, 'Grove'>
const axes = {
  Shape: ['capTilt', 'capCurl', 'Tilt', 'Rim curl'],
  Color: ['capHue', 'capSaturation', 'Hue shift', 'Saturation'],
  Motion: ['shroomSway', 'shroomBreath', 'Sway', 'Breathe'],
} as const

function fraction(key: ShroomSlider, value: number) {
  const [, low, high] = controls[key]
  return (value - low) / (high - low)
}

function level(key: ShroomSlider, at: number) {
  const [, low, high] = controls[key]
  return sliderValue(key, low + at * (high - low))
}

const inset = 11, caption = 26

/** Two sliders in one gesture. The sliders remain available for exact values.
 * Uses the scene clock only through the settings. No animation loop of its own. */
class ShroomPad extends MotionPad {
  static override properties = { page: { attribute: false } }
  declare page: Page
  protected override get padMode() { return this.page }
  protected get label() { return `${this.page} pad` }
  protected get help() {
    const [, , x, y] = axes[this.page]
    return `Drag or use the arrows. Left and right adjust ${x}. Up and down adjust ${y}. Hold Shift for fine steps.`
  }

  protected watch() { return false }

  protected drag(_x: number, _y: number, w: number, h: number) {
    const [a, b] = axes[this.page]
    return (x: number, y: number) => ({
      [a]: level(a, (x - inset) / (w - 2 * inset)),
      [b]: level(b, 1 - (y - inset) / (h - caption - 2 * inset)),
    })
  }

  protected nudge(dx: number, dy: number) {
    const [a, b] = axes[this.page], key = dx ? a : b
    const [, low, high, step] = controls[key]
    const distance = Math.max(step, (high - low) / 20 * Math.abs(dx || dy))
    return { [key]: sliderValue(key, this.settings[key] + Math.sign(dx || dy) * distance) }
  }

  protected draw(c: CanvasRenderingContext2D, w: number, height: number) {
    const [a, b, horizontal, vertical] = axes[this.page], s = this.live ?? this.settings
    const [left, up] = this.page === 'Color' && w < 248 ? ['Hue', 'Sat.'] : [horizontal, vertical]
    const h = height - caption, x = fraction(a, s[a]), y = fraction(b, s[b])
    const px = inset + x * (w - inset * 2), py = inset + (1 - y) * (h - inset * 2)
    c.fillStyle = '#1f1635'
    c.fillRect(0, 0, w, height)
    if (this.page === 'Color') {
      const hues = c.createLinearGradient(inset, 0, w - inset, 0)
      for (let i = 0; i <= 12; i++) hues.addColorStop(i / 12, `hsl(${i * 30 - 180} 80% 58%)`)
      c.fillStyle = hues
      c.fillRect(0, 0, w, h)
      const wash = c.createLinearGradient(0, inset, 0, h - inset)
      wash.addColorStop(0, '#80719100')
      wash.addColorStop(1, '#656273')
      c.fillStyle = wash
      c.fillRect(0, 0, w, h)
    } else {
      const shape = this.page === 'Shape'
      // Contours echo the rim profile or the two motions as the point moves.
      for (let i = 0; i < 10; i++) {
        c.beginPath()
        for (let j = 0; j <= 64; j++) {
          const t = j / 32 - 1, k = (i + .5) / 10
          const curve = shape ? (.5 - y) * t * t + (.5 - x) * t
            : (.06 + .12 * y) * Math.sin((t + x) * Math.PI * 1.6 + k * 4)
          c.lineTo((t + 1) * w / 2, (k + curve * Math.sin(Math.PI * k)) * h)
        }
        c.strokeStyle = `hsl(${164 + i * 14} 88% 70% / .72)`
        c.stroke()
      }
    }
    c.strokeStyle = '#ffffff66'
    c.beginPath()
    c.moveTo(px, 0)
    c.lineTo(px, h)
    c.moveTo(0, py)
    c.lineTo(w, py)
    c.stroke()
    c.beginPath()
    c.arc(px, py, 7, 0, 2 * Math.PI)
    c.fillStyle = '#100b1a'
    c.fill()
    c.strokeStyle = '#fff'
    c.lineWidth = 2
    c.stroke()
    const display = (k: ShroomSlider) => `${s[k].toFixed(controls[k][3] < 1 ? 2 : 0)}${controls[k][4]}`
    this.readout(`↔ ${left} ${display(a)}  ↕ ${up} ${display(b)}`)
  }
}
customElements.define('shroom-pad', ShroomPad)
