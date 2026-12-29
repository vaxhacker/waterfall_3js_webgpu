import { spaceControls, type SpaceEffect, type SpaceKey } from '@waterfallsim/studio/scene/space-design'
import { pitchName } from '@waterfallsim/studio/scene/note'
import { headPositions, noteHz, orbits, ship, tape, teeth } from '@waterfallsim/studio/ui/space-display'
import { InsertPad } from '@waterfallsim/studio/ui/insert-pad'
import { clamp } from '@waterfallsim/studio/ui/motion-pad'

type Axis = readonly [SpaceKey, SpaceKey]
const axes = {
  comb: ['audioCombPitch', 'audioCombRing'],
  tape: ['audioEchoTreble', 'audioEchoFeedback'],
  // Spring only takes its feed ahead of the record amplifier. With no
  // tape head selected Drive has no sound. Duck controls the space left
  // for the next attack on either tank, even with the reel parked.
  spring: ['audioEchoDuck', 'audioEchoSpring'],
  cloud: ['audioDubCenter', 'audioDubRegen'],
} as const satisfies Record<string, Axis>

/** The pad uses the same bounds as the precision dials. Frequency axes are
 * logarithmic so a drag covers an octave at the same speed anywhere. */
class SpacePad extends InsertPad {
  static override properties = { ...super.properties, effect: {} }
  declare effect: SpaceEffect
  protected label = 'Performance pad'
  protected help = 'Drag or use arrow keys to adjust the two displayed controls. Hold Shift for fine steps.'
  private get mode(): keyof typeof axes {
    const k = this.keys, s = this.shown
    if (this.effect === 'Comb') return 'comb'
    if (Math.round(s[k.audioDubModel]) !== 2) return 'cloud'
    return Math.round(s[k.audioEchoMode]) === 11 ? 'spring' : 'tape'
  }
  private axis(key: SpaceKey) {
    const [title, low, high, , unit] = spaceControls[key], field = this.keys[key]
    const value = this.shown[field], log = unit === 'Hz'
    // At halfway, low × (high/low)^0.5 = √(low × high). For the 400–16000 Hz tape
    // filter that gives 2530 Hz after rounding. A keyboard nudge still moves 10 Hz
    // anywhere on that axis.
    const position = log ? Math.log(value / low) / Math.log(high / low) : (value - low) / (high - low)
    const move = (v: number) => Math.round(clamp(log ? low * (high / low) ** v : low + (high - low) * v, low, high))
    const nudge = (d: number) => clamp(this.settings[field] + d * (log ? 10 : 1), low, high)
    const text = key === 'audioCombPitch' ? 'Note ' + pitchName(noteHz(value)) + ' (' + Math.round(value) + ')'
      : title + ' ' + Math.round(value) + (log ? ' ' : '') + unit
    return { field, position, move, nudge, text }
  }
  protected override draw(c: CanvasRenderingContext2D, w: number, h: number) {
    const level = this.values?.[0] ?? 0
    const k = this.keys, s = this.shown, mode = this.mode
    const [a, b] = axes[mode], x = this.axis(a), y = this.axis(b)
    const px = 12 + x.position * (w - 30), py = h - 34 - y.position * (h - 46)
    const peak = Math.min(1, level * 3)
    c.fillStyle = mode === 'comb' ? '#0c1727' : '#071819'
    c.fillRect(0, 0, w, h)
    if (mode === 'cloud') orbits(c, w, h - 26, Math.round(s[k.audioDubModel]) === 1, s[k.audioDubSize], peak)
    else if (mode === 'comb') teeth(c, w, h - 26, Math.round(s[k.audioCombVoice]), s[k.audioCombPitch], s[k.audioCombRing])
    else tape(c, w, h - 26, Math.round(s[k.audioEchoMode]), s[k.audioEchoFeedback], s[k.audioEchoSpring],
      headPositions(s, k))
    c.fillStyle = '#8ee4c2'
    c.fillRect(w - 7, h - 34, 3, -(h - 46) * peak)
    if (mode === 'cloud') ship(c, px, py, peak)
    else {
      c.fillStyle = '#091a21'
      c.strokeStyle = '#fbdb99'
      c.beginPath()
      c.arc(px, py, 8 + peak * 4, 0, Math.PI * 2)
      c.fill()
      c.stroke()
      c.fillStyle = '#ffb66f'
      c.fillRect(px - 3, py - 3, 6, 6)
    }
    const caption = x.text + ' · ' + y.text
    this.readout(w < 275 ? caption.replace('Band centre', 'Centre').replace('Regenerate', 'Regen') : caption)
  }
  protected override drag(_x: number, _y: number, w: number, h: number) {
    const mode = this.mode, track = this.track, [a, b] = axes[mode]
    const x = this.axis(a), y = this.axis(b)
    return (px: number, py: number) => {
      if (track !== this.track || mode !== this.mode) return
      return { [x.field]: x.move((px - 12) / (w - 30)), [y.field]: y.move((h - 34 - py) / (h - 46)) }
    }
  }
  protected override nudge(dx: number, dy: number) {
    const [a, b] = axes[this.mode], x = this.axis(a), y = this.axis(b)
    return { [x.field]: x.nudge(dx), [y.field]: y.nudge(dy) }
  }
}
customElements.define('space-pad', SpacePad)
