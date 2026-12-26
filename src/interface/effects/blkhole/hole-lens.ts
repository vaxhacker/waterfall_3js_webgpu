import { deviceKeys, type TrackId } from '../../../simulation/sound/mixer/insert-design'
import type { Settings } from '../../../simulation/settings/settings'
import { drawHole } from './hole-sky'
import { clamp, MotionPad, tenth } from '../../controls/motion-pad'

const span = Math.log(240)
const xTravel = .48, yTravel = .36

/** Position encodes the live values. Start a grab relative to the saved
 * values so merely touching the display cannot overwrite automation. */
class HoleLens extends MotionPad {
  static override properties = {
    track: {}, active: { type: Boolean }, sample: { attribute: false },
  }
  declare track: TrackId
  declare active: boolean
  declare sample: () => Float32Array | undefined
  protected readonly label = 'BLKH0LE singularity'
  protected readonly help = 'Drag right for longer decay, up for more wet sound. Arrow keys adjust the same controls. Hold Shift for fine steps.'
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly repaint = () => this.requestUpdate()
  private energy = 0

  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.repaint)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.repaint)
    super.disconnectedCallback()
  }

  protected override watch() { return this.active }
  protected override draw(c: CanvasRenderingContext2D, w: number, h: number, dirty: boolean) {
    const values = this.active ? this.sample() : undefined
    if (!dirty && this.reduced.matches) return
    const s = this.live ?? this.settings
    const k = deviceKeys(this.track)
    const decay = s[k.audioHoleDecay], mix = s[k.audioHoleMix]
    const dx = Math.log(decay) / span - .5
    const dy = .5 - mix / 100
    const peak = Math.max(values?.[0] ?? 0, values?.[1] ?? 0)
    this.energy = values && !this.reduced.matches ? Math.min(1, Math.max(this.energy * .81, peak * 6)) : 0
    const angle = this.reduced.matches ? 0 : values?.[3] ?? 0
    const caption = w > 460 ? 'Drag the core  ·  ' : ''
    this.readout(`${caption}↔ Decay ${decay.toFixed(1)} s   ↕ Mix ${Math.round(mix)}%`)
    drawHole(c, w, h, w * (.5 + dx * xTravel), h * (.49 + dy * yTravel),
      this.energy, s[k.audioHoleLight] / 100, angle, s[k.audioHoleWidth] / 100)
  }

  protected override drag(x: number, y: number, w: number, h: number) {
    const id = this.track
    const { audioHoleDecay: decay, audioHoleMix: mix } = deviceKeys(id)
    const startDecay = this.settings[decay], startMix = this.settings[mix]
    return (px: number, py: number) => {
      if (id !== this.track) return
      const patch: Partial<Settings> = {}
      const tail = px === x ? startDecay : tenth(clamp(startDecay * Math.exp(span * (px - x) / (w * xTravel)), 1, 240))
      const amount = py === y ? startMix : Math.round(clamp(startMix + 100 * (y - py) / (h * yTravel), 0, 100))
      if (tail !== this.settings[decay]) patch[decay] = tail
      if (amount !== this.settings[mix]) patch[mix] = amount
      return Object.keys(patch).length ? patch : undefined
    }
  }

  protected override nudge(dx: number, dy: number) {
    const { audioHoleDecay: decay, audioHoleMix: mix } = deviceKeys(this.track)
    return dx ? { [decay]: tenth(clamp(this.settings[decay] + dx, 1, 240)) }
      : { [mix]: clamp(this.settings[mix] + (Math.abs(dy) < 1 ? Math.sign(dy) : dy * 5), 0, 100) }
  }
}
customElements.define('hole-lens', HoleLens)
