import { html, LitElement, nothing } from 'lit'
import { mosaicHeight as rows, mosaicWidth as cols, pickedHue, pictureBounds, type PictureSignals } from '../../../simulation/modulation/synesthesia/picture-signals'
import type { Settings } from '../../../simulation/settings/settings'
import type { Sidechain } from '../../../simulation/modulation/sidechain/sidechain'
import { emit } from '../../controls/events'
import { foundation } from '../../controls/foundation'
import { HeldSettings } from '../../settings/held-value'
import { VisibleMeter } from '../../controls/visible-meter'
import styles from './picture-sampler.css'

const clamp = (n: number, max: number) => Math.max(0, Math.min(max, n))
const percent = (n: number) => Math.round(n * 1000) / 10

/** Show the detector's own mosaic. Picking holds just this display so the
 * color under a finger can't change while the simulation keeps running. */
class PictureSampler extends LitElement {
  static override properties = {
    settings: { attribute: false }, chain: { attribute: false }, paused: { type: Boolean },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare chain?: Sidechain
  declare paused: boolean
  private readonly held = new HeldSettings(this)
  private readonly frame = new ImageData(cols, rows)
  private source: PictureSignals | undefined
  private revision = 0
  private aspect = cols / rows
  private pointer: number | undefined
  private pick: { x: number; y: number } | undefined
  private gray = false

  constructor() {
    super()
    new VisibleMeter(this, 80, () => !!this.chain && !this.paused, () => this.draw())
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
    this.frame.data.set(picture.image)
    paint.putImageData(this.frame, 0, 0)
    if (!this.source || this.aspect !== picture.aspect) this.requestUpdate()
    this.aspect = picture.aspect
    this.source = picture
    this.revision = picture.revision
  }
  private get area() {
    const { settings: s, held } = this
    return {
      pictureX: held.value('pictureX', s.pictureX), pictureY: held.value('pictureY', s.pictureY),
      pictureSize: held.value('pictureSize', s.pictureSize),
    }
  }
  private position(pictureX: number, pictureY: number) {
    // A full-frame selection has nowhere to move. A tap starts a spot.
    const pictureSize = this.area.pictureSize === 100 ? 25 : this.area.pictureSize
    this.held.move('pictureX', pictureX)
    this.held.move('pictureY', pictureY)
    this.held.move('pictureSize', pictureSize)
    emit(this, 'tune', { pictureX, pictureY, pictureSize })
    this.requestUpdate()
  }
  private coordinate(event: PointerEvent) {
    const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
    const x = clamp((event.clientX - rect.left) / rect.width, 1)
    const y = clamp((event.clientY - rect.top) / rect.height, 1)
    if (this.pick) {
      this.pick = { x: Math.min(cols - 1, Math.floor(x * cols)), y: Math.min(rows - 1, Math.floor(y * rows)) }
      this.gray = false
      this.requestUpdate()
    } else this.position(percent(x), percent(y))
  }
  private press(event: PointerEvent) {
    if (event.button || event.ctrlKey || !event.isPrimary || this.pointer !== undefined) return
    const button = event.currentTarget as HTMLButtonElement
    button.setPointerCapture(event.pointerId)
    this.pointer = event.pointerId
    if (!this.pick) {
      for (const key of ['pictureX', 'pictureY', 'pictureSize'] as const) this.held.press(event, key, this.settings[key])
    }
    this.coordinate(event)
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
  private key(event: KeyboardEvent) {
    const { key, shiftKey } = event
    if (key === 'Escape' && this.pick) this.togglePicker()
    else if (key.startsWith('Arrow')) {
      const step = shiftKey ? 5 : 1
      const dx = key === 'ArrowLeft' ? -step : key === 'ArrowRight' ? step : 0
      const dy = key === 'ArrowUp' ? -step : key === 'ArrowDown' ? step : 0
      if (this.pick) {
        this.pick = { x: clamp(this.pick.x + dx, cols - 1), y: clamp(this.pick.y + dy, rows - 1) }
        this.gray = false
        this.requestUpdate()
      } else {
        const { pictureX, pictureY } = this.area
        this.position(percent(clamp(pictureX / 100 + dx / cols, 1)), percent(clamp(pictureY / 100 + dy / rows, 1)))
      }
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
          emit(this, 'tune', { pictureX: 50, pictureY: 50, pictureSize: 100 })
        }}>Full frame</button>
      </div>
      <div class="monitor">
        <button type="button" class="image" style=${'--ratio:' + this.aspect} aria-label="Sample area"
          aria-description=${hint + ' Use arrows to move. Press Enter to select.'}
          @keydown=${this.key} @pointerdown=${this.press}
          @pointermove=${(e: PointerEvent) => {
            if (this.pointer === e.pointerId || (this.pick && e.pointerType === 'mouse')) this.coordinate(e)
          }}
          @lostpointercapture=${() => { this.pointer = undefined }}
          @pointerup=${(e: PointerEvent) => {
            if (this.pointer === e.pointerId && this.pick) this.collect()
          }}
          @click=${(e: MouseEvent) => {
            if (!e.detail) {
              if (this.pick) this.collect()
              else this.position(this.area.pictureX, this.area.pictureY)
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
