import { deviceKeys, type TrackId } from '../sim/insert-design'
import { spaceControls, type SpaceEffect, type SpaceKey } from '../sim/space-design'
import type { StripReading } from '../sim/strip-worklet'
import { clamp, MotionPad } from './motion-pad'

type Axis = readonly [SpaceKey, SpaceKey]
const axes: Record<string, Axis> = {
  comb: ['audioCombPitch', 'audioCombRing'],
  tape: ['audioEchoTreble', 'audioEchoFeedback'],
  spring: ['audioEchoDrive', 'audioEchoSpring'],
  cloud: ['audioDubCenter', 'audioDubRegen'],
}

/** The pad uses the same bounds as the precision dials. Frequency axes are
 * logarithmic so a drag covers an octave at the same speed anywhere. */
class SpacePad extends MotionPad {
  static override properties = {
    ...super.properties, track: {}, effect: {}, active: { type: Boolean }, sample: { attribute: false },
  }
  declare track: TrackId
  declare effect: SpaceEffect
  declare active: boolean
  declare sample: () => StripReading | undefined
  protected label = 'Performance pad'
  protected help = 'Drag or use arrow keys to adjust the two displayed controls. Hold Shift for fine steps.'
  protected override watch() { return this.active }
  private get mode() {
    const k = deviceKeys(this.track)
    if (this.effect === 'Comb') return 'comb'
    if (Math.round(this.settings[k.audioDubModel]) !== 2) return 'cloud'
    return Math.round(this.settings[k.audioEchoMode]) === 11 ? 'spring' : 'tape'
  }
  private axis(key: SpaceKey) {
    const [title, low, high, , unit] = spaceControls[key], field = deviceKeys(this.track)[key]
    const value = (this.live ?? this.settings)[field], log = unit === 'Hz'
    const position = log ? Math.log(value / low) / Math.log(high / low) : (value - low) / (high - low)
    const move = (v: number) => Math.round(clamp(log ? low * (high / low) ** v : low + (high - low) * v, low, high))
    const nudge = (d: number) => clamp(this.settings[field] + d * (log ? 10 : 1), low, high)
    return { field, position, move, nudge, text: title + ' ' + Math.round(value) + unit }
  }
  protected override draw(c: CanvasRenderingContext2D, w: number, h: number) {
    const level = this.active ? this.sample()?.values[0] ?? 0 : 0
    const [a, b] = axes[this.mode]!, x = this.axis(a), y = this.axis(b)
    const px = 12 + x.position * (w - 30), py = h - 34 - y.position * (h - 46)
    const peak = Math.min(1, level * 3)
    c.fillStyle = '#071819'
    c.fillRect(0, 0, w, h)
    if (this.mode === 'cloud') {
      for (let i = 1; i <= 125; i++) {
        c.fillStyle = i % 3 ? '#97b8cb88' : '#99eace'
        c.fillRect((i * i * 41.73) % w, (i * 79.3) % h, 1 + i % 2, 1)
      }
      c.strokeStyle = '#6aa293'
      for (let j = 1; j <= 3; j++) {
        c.beginPath()
        c.ellipse(w / 2, h * .43, w * .14 * j, h * .093 * j, -.11, 0, Math.PI * 2)
        c.stroke()
      }
    } else {
      c.fillStyle = '#62e6b49e'
      const gap = this.mode === 'comb' ? 5 + 34 * x.position : Math.max(10, w / 14)
      for (let i = 1; i * gap < w - 30; i++) {
        const strength = this.mode === 'comb' ? Math.abs(y.position * 2 - 1) : y.position ** (i - 1)
        c.fillRect(12 + i * gap, h - 34, 3, -(h - 46) * (.45 + .52 * peak) * strength)
      }
    }
    c.fillStyle = '#8ee4c2'
    c.fillRect(w - 7, h - 34, 3, -(h - 46) * peak)
    c.strokeStyle = '#fbdb99'
    c.beginPath()
    c.arc(px, py, 8 + peak * 4, 0, Math.PI * 2)
    c.stroke()
    c.fillStyle = '#ffb66f'
    if (this.mode === 'cloud') {
      c.beginPath()
      c.moveTo(px, py - 8)
      c.lineTo(px + 6, py + 6)
      c.lineTo(px, py + 3)
      c.lineTo(px - 6, py + 6)
      c.fill()
    } else c.fillRect(px - 3, py - 3, 6, 6)
    this.readout(x.text + ' · ' + y.text)
  }
  protected override drag(_x: number, _y: number, w: number, h: number) {
    const mode = this.mode, track = this.track, [a, b] = axes[mode]!
    const x = this.axis(a), y = this.axis(b)
    return (px: number, py: number) => {
      if (track !== this.track || mode !== this.mode) return
      return { [x.field]: x.move((px - 12) / (w - 30)), [y.field]: y.move((h - 34 - py) / (h - 46)) }
    }
  }
  protected override nudge(dx: number, dy: number) {
    const [a, b] = axes[this.mode]!, x = this.axis(a), y = this.axis(b)
    return { [x.field]: x.nudge(dx), [y.field]: y.nudge(dy) }
  }
}
customElements.define('space-pad', SpacePad)
