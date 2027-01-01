import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { dialOptions } from '@waterfallsim/sdk/parameters'
import { indexedSelect, rangeInput, toggleButton } from '@waterfallsim/sdk/controls'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { motifs, update, type Design, type Gesture as Edit } from '@calastudio/sdk/document'
import { glazeKeys, penDials, strokeLimit, trail, type Glaze, type Tip } from '@calastudio/sdk/ink'
import type { StudioState } from '@calastudio/sdk/state'
import { installSheet } from '@calastudio/sdk/sheet'
import { capturePointer } from '@calastudio/sdk/controls'
import styles from './tools.css'

type Gesture = { id: number; session: Edit; points: readonly number[] }
const clamp = (n: number) => Math.min(100, Math.max(0, Math.round(n)))
const directions: Record<string, Tip> = {
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

/** The easel is a single tile before rotation. It can also be used without the desktop. */
export class CalaPainter extends LitElement {
  static override properties = { state: { attribute: false } }
  static override styles = [...foundation, styles]
  declare state: StudioState
  private unwatch: (() => void) | undefined
  private gesture: Gesture | undefined
  private anchor: Tip | undefined
  private tip: Tip = [50, 50]
  private shape: 'Brush' | 'Line' = 'Brush'
  private ink: Glaze = 'Accent'
  private size = penDials.defaults.size
  private repeat = false
  private pending: number | undefined
  private keyboard = false

  private watch() {
    this.unwatch?.()
    if (this.state)
      this.unwatch = this.state.subscribe(() => {
        if (this.gesture && !this.gesture.session.active) this.cancel()
        this.requestUpdate()
      })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch()
    window.addEventListener('blur', this.cancel)
    document.addEventListener('visibilitychange', this.checkHidden)
  }
  override disconnectedCallback() {
    this.unwatch?.()
    this.unwatch = undefined
    this.cancel()
    window.removeEventListener('blur', this.cancel)
    document.removeEventListener('visibilitychange', this.checkHidden)
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('state')) this.watch()
  }
  private checkHidden = () => {
    if (document.hidden) this.cancel()
  }
  private cancel = () => {
    if (this.pending !== undefined) cancelAnimationFrame(this.pending)
    this.pending = undefined
    this.anchor = undefined
    if (this.gesture) {
      const { session } = this.gesture
      this.gesture = undefined
      session.cancel()
    }
    this.requestUpdate()
  }
  private point(e: PointerEvent): Tip {
    const { left, top, width, height } = (e.currentTarget as HTMLElement).getBoundingClientRect()
    return [clamp(((e.clientX - left) * 100) / width), clamp(((e.clientY - top) * 100) / height)]
  }
  private room() {
    if (this.state.workshop.saved.design.strokes.length < strokeLimit) return true
    this.state.notify('The tile has 24 marks. Remove one before adding more.')
    return false
  }
  private preview(session: Edit, points: readonly number[]) {
    session.preview({
      strokes: [...session.base.strokes, { ink: this.ink, size: this.size, repeat: this.repeat, points }],
    })
  }
  private place() {
    if (!this.room() || this.state.workshop.previewing) return
    if (this.shape === 'Line' && !this.anchor) {
      this.anchor = this.tip
      this.requestUpdate()
      return
    }
    const points = this.anchor ? [...this.anchor, ...this.tip] : [...this.tip]
    this.anchor = undefined
    const session = this.state.workshop.beginGesture()
    if (!session) return
    this.preview(session, points)
    session.commit()
  }
  private start = (e: PointerEvent) => {
    if (e.button || !e.isPrimary || this.gesture || !this.room()) return
    this.keyboard = false
    this.tip = this.point(e)
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    const session = this.state.workshop.beginGesture()
    if (!session) return
    if (!capturePointer(target, e.pointerId)) {
      session.cancel()
      return
    }
    this.gesture = { id: e.pointerId, session, points: this.tip }
    if (this.shape === 'Brush') this.preview(session, this.tip)
    this.requestUpdate()
  }
  private lost = (e: PointerEvent) => {
    if (this.gesture?.id === e.pointerId) this.cancel()
  }
  private move = (e: PointerEvent) => {
    if (!e.isPrimary || (this.gesture && this.gesture.id !== e.pointerId)) return
    this.tip = this.point(e)
    this.keyboard = false
    const g = this.gesture
    if (g?.id === e.pointerId && this.shape === 'Brush') {
      g.points = trail(g.points, this.tip)
      if (this.pending === undefined)
        this.pending = requestAnimationFrame(() => {
          this.pending = undefined
          if (this.gesture === g) this.preview(g.session, g.points)
        })
    }
    this.requestUpdate()
  }
  private end = (e: PointerEvent) => {
    const g = this.gesture
    if (!g || g.id !== e.pointerId) return
    this.gesture = undefined
    if (this.pending !== undefined) cancelAnimationFrame(this.pending)
    this.pending = undefined
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (
      !box.width ||
      !box.height ||
      !g.session.active ||
      e.clientX < box.left ||
      e.clientX > box.right ||
      e.clientY < box.top ||
      e.clientY > box.bottom
    ) {
      g.session.cancel()
      return
    }
    this.tip = this.point(e)
    if (this.shape === 'Line') {
      g.session.cancel()
      this.place()
      return
    }
    this.preview(g.session, trail(g.points, this.tip))
    g.session.commit()
  }
  private key = focusedKey((event: KeyboardEvent) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const delta = directions[event.key]
    if (event.key === 'Escape' && (this.anchor || this.gesture)) {
      event.preventDefault()
      this.cancel()
      return
    }
    if (this.gesture) return
    this.keyboard = true
    if (delta) {
      event.preventDefault()
      const step = event.shiftKey ? 10 : 1
      this.tip = [clamp(this.tip[0] + step * delta[0]), clamp(this.tip[1] + step * delta[1])]
      this.requestUpdate()
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) this.place()
    }
  })
  private renderTile(d: Design) {
    return guard(
      [d.motif, d.colors, d.strokes],
      () => html`<cala-sheet shape="tile" finish="flat" .still=${true}
      .design=${update(d, { turns: Array(16).fill(0), grout: 0 })}></cala-sheet>`,
    )
  }
  protected override render() {
    if (!this.state) return nothing
    const state = this.state,
      book = state.workshop,
      d = state.design
    const change = (value: number) => {
      this.size = value
      this.requestUpdate()
    }
    const control = dialOptions(penDials, 'size', this.size, change)
    const tip = this.tip
    const n = d.strokes.length
    const hint =
      this.shape === 'Brush'
        ? 'Draw or tap to add a dot.'
        : this.anchor
          ? 'Tap the end. Esc cancels.'
          : 'Tap the start, then the end.'
    return html`<div class="pad paint-face">
      <div class="lineup">
        <div class="switch">${(['Brush', 'Line'] as const).map(text =>
          toggleButton({ text, pressed: this.shape === text }, () => {
            this.cancel()
            this.shape = text
          }),
        )}</div>
        ${toggleButton(
          { text: 'Fourfold', hint: 'Repeat the next mark around the center.', pressed: this.repeat },
          () => {
            this.repeat = !this.repeat
            this.requestUpdate()
          },
        )}
      </div>
      <div class="easel" tabindex="0" role="application"
        aria-label="Paint the source tile. Move with arrows and press Space or Enter to place. Shift moves ten."
        @pointerdown=${this.start} @pointermove=${this.move} @pointerup=${this.end} @pointercancel=${this.lost}
        @lostpointercapture=${this.lost} @keydown=${this.key}
        @focus=${() => {
          this.keyboard = true
          this.requestUpdate()
        }}
        @blur=${() => {
          this.keyboard = false
          this.cancel()
        }}>
        ${this.renderTile(d)}
        <svg aria-hidden="true" viewBox="0 0 100 100">

          <line x1=${this.anchor?.[0] ?? tip[0]} y1=${this.anchor?.[1] ?? tip[1]} x2=${tip[0]} y2=${tip[1]}
             stroke=${d.colors[this.ink]} stroke-width=${this.anchor ? this.size : 0} stroke-linecap="round" opacity=".8" />
          <circle cx=${tip[0]} cy=${tip[1]} r=${this.size / 2} fill="none" stroke="#142331" stroke-width="1.2"/>
          <circle cx=${tip[0]} cy=${tip[1]} r=${this.size / 2} fill="none" stroke="white" stroke-width=".65"/>
        </svg>
      </div>
      <div class="lineup"><span>${hint}</span><span class="muted">${n}/${strokeLimit}</span></div>
      ${this.keyboard ? html`<span class="sr" role="status">${tip.join(', ')}. ${hint}</span>` : nothing}
      <div class="inks">${glazeKeys.map(
        ink => html`<button aria-pressed=${this.ink === ink}
        @click=${() => {
          this.ink = ink
          this.requestUpdate()
        }}><i style=${`background:${d.colors[ink]}`}></i>${ink}</button>`,
      )}</div>
      <div class="linear">${rangeInput(control)}${numberField(control.label, this.size, control.min, control.max, control.tip, change, true)}<span class="unit">${control.unit}</span></div>
      <div class="lineup">
        <label class="motif"><span>Base</span>${indexedSelect({ label: 'Base' }, motifs, motifs.indexOf(d.motif), i => book.patch({ motif: motifs[i]! }))}</label>
        <button class="quiet" ?disabled=${!n} @click=${() => book.patch({ strokes: d.strokes.slice(0, -1) })}>Last ${icon('undo', 14)}</button>
        <button class="quiet" ?disabled=${!n} @click=${() => book.patch({ strokes: [] })}>Clear</button>
      </div>
      <p>Every mark follows all 96 tiles. Choose Plain to start on a bare surface.</p>

    </div>`
  }
}
export function installPainter() {
  installSheet()
  if (!customElements.get('cala-painter')) customElements.define('cala-painter', CalaPainter)
}
