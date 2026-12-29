import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import type { MeterId, MeterReader, MeterStage } from '@waterfallsim/studio/scene/mixer'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/stereo-meter'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import styles from './styles/rack-device.css'

/** An instrument stays mounted when folded. Only its owner remembers
 * the view state, independently from power, presets and the signal graph. */
export class RackDevice extends LitElement {
  static override properties = {
    offset: { type: Number },
    length: { type: Number },
    heading: {}, track: {}, stage: {}, reader: { attribute: false },
    number: { type: Number },
    folded: { type: Boolean, reflect: true },
  }
  static override styles = [...foundation, styles]
  declare offset?: number
  declare length?: number
  declare heading: string
  declare track: MeterId
  declare stage: MeterStage
  declare reader?: MeterReader

  private drag: { pointer: number; from: number; to: number } | undefined
  private shift(to: number) {
    if (this.offset !== undefined && to !== this.offset && to >= 0 && to < (this.length ?? 0))
      emit(this, 'move-device', to)
  }
  private begin(e: PointerEvent) {
    if (e.button !== 0 || this.offset === undefined || (this.length ?? 0) < 2) return
    if ((e.target as Element).closest('button')) return
    this.drag = { pointer: e.pointerId, from: this.offset, to: this.offset }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  private over(e: PointerEvent) {
    if (!this.drag || e.pointerId !== this.drag.pointer) return
    const rows = this.parentElement?.querySelectorAll<RackDevice>(':scope > rack-device')
    if (!rows) return
    let next = this.drag.from
    for (const row of rows) {
      if (row.offset === undefined) continue
      const { top, bottom } = row.getBoundingClientRect()
      if (e.clientY >= top && e.clientY <= bottom) next = row.offset
      row.removeAttribute('data-placement')
    }
    const target = Array.from(rows).find((row) => row.offset === next)
    if (this.drag.from !== next)
      target?.setAttribute('data-placement', next < this.drag.from ? 'before' : 'after')
    this.drag.to = next
    const pane = this.closest('.editor') ?? this.parentElement
    if (!pane) return
    const rect = pane.getBoundingClientRect()
    if (e.clientY < rect.top + 28) pane.scrollTop -= 24
    else if (e.clientY > rect.bottom - 28) pane.scrollTop += 24
  }
  private end(e: PointerEvent) {
    if (!this.drag || e.pointerId !== this.drag.pointer) return
    const { to } = this.drag
    this.drag = undefined
    this.parentElement?.querySelectorAll('rack-device[data-placement]').forEach((el) => {
      el.removeAttribute('data-placement')
    })
    if (e.type === 'pointerup') this.shift(to)
  }
  declare number: number
  declare folded: boolean

  private toggle() {
    emit(this, 'fold-device', !this.folded)
  }

  protected override render() {
    const point = `${this.heading} output${this.track === 'Master' ? '' : ' before fader'}`
    return html`<header ?data-movable=${(this.length ?? 0) > 1} @pointerdown=${this.begin} @pointermove=${this.over}
      @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end} @dblclick=${(
        event: MouseEvent,
      ) => {
        if (!(event.target as Element).closest('button')) this.toggle()
      }}>
      <button type="button" aria-controls="face" aria-expanded=${!this.folded}
        aria-label=${(this.folded ? 'Expand ' : 'Fold ') + this.heading}
        @click=${(event: MouseEvent) => {
          if (event.detail <= 1) this.toggle()
        }}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="m3 5 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7"/>
        </svg>
      </button>
      <span>${String(this.number).padStart(2, '0')}</span>
      <div class="heading">
        <h3>${this.heading}</h3><small class="role">${this.offset === undefined ? 'Fixed' : 'Insert'}</small>
        <stereo-meter compact .bus=${this.track} .stage=${this.stage} .reader=${this.reader}
          .label=${point} title=${`${point} · L/R peak in dBFS`}></stereo-meter>
      </div>
      <div class="tools">${
        this.offset === undefined
          ? nothing
          : html`
        ${
          (this.length ?? 0) > 1
            ? html`<span class="grip" tabindex="0" role="slider"
          aria-label=${'Position of ' + this.heading} aria-valuenow=${this.offset + 1} aria-valuemin="1"
          aria-valuemax=${this.length} aria-orientation="vertical"
          title="Drag to reorder, or use the up and down keys."
          @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
            const i = this.offset ?? 0
            const to = new Map([
              ['ArrowUp', i - 1],
              ['ArrowDown', i + 1],
              ['Home', 0],
              ['End', (this.length ?? 1) - 1],
            ]).get(e.key)
            if (to === undefined) return
            e.preventDefault()
            e.stopPropagation()
            this.shift(to)
          })}>⠿</span>`
            : nothing
        }
        <button class="remove" type="button" aria-label=${'Remove ' + this.heading}
          title=${'Remove ' + this.heading + ' from the chain. Keeps its settings.'}
          @click=${() => emit(this, 'remove-device', this.heading)}>−</button>`
      }</div>
    </header>
    <div id="face" ?hidden=${this.folded}><slot></slot></div>`
  }
}
customElements.define('rack-device', RackDevice)
