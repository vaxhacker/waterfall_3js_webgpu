import styles from '../styles/frame-player.css'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'

export interface Motion {
  name: string
  frames: readonly number[]
  fps: number
}

/** Play a finite sequence of frame IDs once. The consumer supplies the artwork
 * and can hold the clock with pending while the first frame decodes.
 * @fires frame-change The requested frame ID, including repeated holds.
 */
export class FramePlayer extends LitElement {
  static override properties = {
    clip: { attribute: false }, pending: { type: Boolean }, disabled: { type: Boolean },
    step: { state: true }, playing: { state: true },
  }
  static override styles = styles
  declare clip?: Motion
  declare pending?: boolean
  declare disabled?: boolean
  declare private step: number
  declare private playing: boolean
  private ticker = 0
  private start = 0

  override disconnectedCallback() {
    this.pause()
    super.disconnectedCallback()
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('clip')) {
      this.pause()
      this.step = -1
    }
    if (this.disabled) this.pause()
    if (changes.has('pending') && !this.pending && this.playing && this.clip) {
      this.start = performance.now() - this.step * 1000 / this.clip.fps
    }
  }

  pause() {
    cancelAnimationFrame(this.ticker)
    this.playing = false
  }

  private show(step: number) {
    this.step = step
    emit(this, 'frame-change', this.clip!.frames[step]!)
  }

  private readonly tick = (now: number) => {
    const clip = this.clip
    if (!clip || !this.isConnected || this.disabled || !this.playing) return this.pause()
    if (!this.pending) {
      const step = Math.max(0, Math.floor((now - this.start) * clip.fps / 1000))
      const last = clip.frames.length - 1
      if (step !== this.step) this.show(Math.min(last, step))
      if (step >= last) return this.pause()
    }
    this.ticker = requestAnimationFrame(this.tick)
  }

  private toggle() {
    if (this.playing) return this.pause()
    const clip = this.clip!
    if (this.step < 0 || this.step === clip.frames.length - 1) this.show(0)
    this.playing = true
    this.start = performance.now() - this.step * 1000 / clip.fps
    this.ticker = requestAnimationFrame(this.tick)
  }

  private scrub(event: Event) {
    this.pause()
    this.show((event.currentTarget as HTMLInputElement).valueAsNumber)
  }

  protected override render() {
    const clip = this.clip
    if (!clip?.frames.length || !(clip.fps > 0)) return nothing
    const count = clip.frames.length
    return html`<button type="button" part="play" ?disabled=${this.disabled} @click=${this.toggle}>
        ${this.playing ? html`${icon('pause')}Pause` : html`${icon('play')}${clip.name}`}
      </button>
      <input type="range" aria-label="Motion frame" min="0" max=${count - 1} ?disabled=${this.disabled}
        .value=${String(Math.max(0, this.step))} @input=${this.scrub}>
      <span>${this.step < 0 ? `${count} frames` : `${this.step + 1} / ${count}`}</span>`
  }
}
customElements.define('frame-player', FramePlayer)
