import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, type PropertyValues } from 'lit'
import { mosaicHeight as rows, mosaicWidth as cols, pickedHue, pictureBounds, type PictureSignals } from '@waterfallsim/studio/scene/picture-signals'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { PadControl } from '@waterfallsim/studio/ui/pad-control'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/picture-sampler.css'

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n))
const percent = (n: number) => Math.round(n * 1000) / 10

/** Show the detector's own mosaic. Picking holds just this display so the
 * color under a finger can't change while the simulation keeps running. */
class PictureSampler extends PadControl {
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, chain: { attribute: false }, paused: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare base?: Settings
  declare chain?: Sidechain
  declare paused: boolean
  private readonly frame = new ImageData(cols, rows)
  private source: PictureSignals | undefined
  private revision = 0
  private aspect = cols / rows
  private pick: { x: number; y: number } | undefined
  private gray = false

  constructor() {
    super()
    new VisibleMeter(this, 80, () => !!this.chain && !this.paused, () => this.draw())
  }
  protected get padSettings() { return this.base ?? this.settings }
  protected override get padMode() { return !!this.pick }
  protected override get fineStep() { return 5 }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('scene')) {
      this.pick = undefined
      this.gray = false
    }
    super.willUpdate(changed)
  }
  private draw() {
    if (this.pick) return
    const live = this.chain?.scene?.picture
    const picture = live?.image ? live : this.chain?.previewPicture
    if (picture === this.source && picture?.revision === this.revision && picture.image) return
    if (!picture?.image) {
      if (this.source) {
        this.source = undefined
        this.requestUpdate()
      }
      return
    }
    const paint = this.renderRoot.querySelector('canvas')?.getContext('2d')
    if (!paint) return
    // The detector can refill its byte array while the picker is open. Using this
    // copy for both painting and picking keeps the sampled color tied to the frame
    // on screen.
    this.frame.data.set(picture.image)
    paint.putImageData(this.frame, 0, 0)
    if (!this.source || this.aspect !== picture.aspect) this.requestUpdate()
    this.aspect = picture.aspect
    this.source = picture
    this.revision = picture.revision
  }
  private get area() {
    const { settings: s, hands } = this
    return {
      pictureX: hands.value('pictureX', s.pictureX), pictureY: hands.value('pictureY', s.pictureY),
      pictureSize: hands.value('pictureSize', s.pictureSize),
    }
  }
  // Only a saved full frame needs a smaller spot. Leave any other size
  // alone, even when the live detector is looking at the entire frame.
  private get spot() {
    return this.padSettings.pictureSize === 100 ? { pictureSize: 25 } : {}
  }
  protected nudge(dx: number, dy: number) {
    const { pictureX, pictureY } = this.padSettings
    return dx ? { ...this.spot, pictureX: percent(clamp(pictureX / 100 + dx / cols, 1)) }
      : { ...this.spot, pictureY: percent(clamp(pictureY / 100 - dy / rows, 1)) }
  }
  protected project() {
    const spot = this.spot
    return (event: PointerEvent) => this.coordinate(event, spot)
  }
  private coordinate(event: PointerEvent, spot: { pictureSize?: number } = {}) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const x = clamp((event.clientX - rect.left) / rect.width, 1)
    const y = clamp((event.clientY - rect.top) / rect.height, 1)
    if (this.pick) {
      // A cell spans [i/N, (i+1)/N). The marker sits at (i+1/2)/N. A pointer on
      // the far edge can reach exactly 1, which belongs in the last cell (63, 35)
      // at the bottom right.
      this.pick = { x: Math.min(cols - 1, Math.floor(x * cols)), y: Math.min(rows - 1, Math.floor(y * rows)) }
      this.gray = false
      this.requestUpdate()
      return
    }
    return { ...spot, pictureX: percent(x), pictureY: percent(y) }
  }
  private release(event: PointerEvent) {
    if (!this.dragging) return
    this.stop(event)
    if (this.pick && !this.dragging) this.collect()
  }
  private togglePicker() {
    const { left, top, w, h } = pictureBounds(this.area)
    this.pick = this.pick ? undefined : { x: left + Math.floor(w / 2), y: top + Math.floor(h / 2) }
    this.gray = false
    this.requestUpdate()
    if (this.pick) this.renderRoot.querySelector<HTMLButtonElement>('.image')?.focus({ preventScroll: true })
  }
  private collect() {
    if (!this.pick) return
    // RGBA rows run left to right. The lower-right cell starts at 4 × (35 × 64 +
    // 63) = byte 9212. Even a single byte of chroma, as in (128, 127, 127), can
    // yield a hue here.
    const offset = (this.pick.y * cols + this.pick.x) * 4
    const p = this.frame.data
    const color = pickedHue(p[offset]!, p[offset + 1]!, p[offset + 2]!)
    if (color === undefined) {
      this.gray = true
      this.requestUpdate()
      return
    }
    this.togglePicker()
    emit(this, 'sample-hue', color)
  }
  private pressKey(event: KeyboardEvent) {
    if (!this.pick) return this.key(event)
    const { key, shiftKey } = event
    if (key === 'Escape') this.togglePicker()
    else if (key.startsWith('Arrow')) {
      const step = shiftKey ? 5 : 1
      const dx = key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0
      const dy = key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0
      this.pick = { x: clamp(this.pick.x + dx, cols - 1), y: clamp(this.pick.y + dy, rows - 1) }
      this.gray = false
      this.requestUpdate()
    } else return
    event.preventDefault()
    event.stopPropagation()
  }

  protected override render() {
    const { left, top, w, h } = pictureBounds(this.area)
    const { pick } = this
    const hint = this.gray ? 'Gray has no hue. Pick a color.' : pick ? 'Pick a color in the still frame.'
      : this.area.pictureSize === 100 ? 'Tap to sample a smaller area.' : 'Drag to move the sample area.'
    return html`<div class="sampler" ?data-portrait=${this.aspect < .9}>
      <div class="tools">
        <button type="button" ?disabled=${!this.source} aria-pressed=${!!pick} @click=${this.togglePicker}>
          <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 14l9-9 3 3-9 9H3zM10 4l6 6M13 6l3-3 1 1-3 3"></path></svg>Pick hue
        </button>
        <button type="button" @click=${() => {
          if (this.pick) this.togglePicker()
          this.stop()
          this.tune({ pictureX: 50, pictureY: 50, pictureSize: 100 })
        }}>Full frame</button>
      </div>
      <div class="monitor">
        <button type="button" class="image" style=${'--ratio:' + this.aspect} aria-label="Sample area"
          aria-description=${hint + ' Use arrows to move. Press Enter to select.'}
          @keydown=${inputDispatcher.focused(this.pressKey)} @pointerdown=${this.start}
          @pointermove=${(e: PointerEvent) => {
            if (this.pick && !this.dragging && e.pointerType === 'mouse' && !e.buttons) this.coordinate(e)
            else this.move(e)
          }}
          @pointerup=${this.release} @pointercancel=${this.stop}
          @click=${(e: MouseEvent) => {
            if (!e.detail) {
              if (this.pick) this.collect()
              else if (this.padSettings.pictureSize === 100) this.tune(this.spot)
            }
          }}>
          <canvas width=${cols} height=${rows} ?hidden=${!this.source}></canvas>
          ${!this.source ? html`<span class="status">${this.paused ? 'Paused' : 'Waiting for scene'}</span>` : nothing}
          ${pick ? html`<i class="pip" style="left:${100 * (pick.x + .5) / cols}%;top:${100 * (pick.y + .5) / rows}%"></i>`
            : html`<i class="bounds" style="left:${100 * left / cols}%;top:${100 * top / rows}%;width:${100 * w / cols}%;height:${100 * h / rows}%"></i>`}
        </button>
      </div>
      <small role="status">${hint}</small>
    </div>`
  }
}
customElements.define('picture-sampler', PictureSampler)
