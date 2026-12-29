import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { Preview } from '@waterfallsim/studio/ui/browser'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { tourFlashes } from '@waterfallsim/studio/scene/flashes'
import { sceneIndex, tours, tourDuration, type Tour } from '@waterfallsim/studio/scene/tours'
import { indexNextShot, searchTours } from '@waterfallsim/studio/scene/tour-search'
import { inSpareMoments } from '@waterfallsim/studio/ui/spare-moments'
import { emit } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { withKeptFollow } from '@waterfallsim/studio/ui/tours'
import '@waterfallsim/studio/ui/thumbnail'
import tourPicker from './styles/tour-picker.css'
import previewStyles from './styles/tour-preview.css'

// The preview strip shows the actual sequence numbers, skipping only the middle
// of long tours. Repeated bookends never consume two slots on a short tour.
export class TourPreview extends LitElement {
  static override styles = [...foundation, previewStyles]
  static override properties = { renderer: { attribute: false }, tour: { attribute: false }, preview: { type: Boolean } }
  declare preview: boolean
  declare tour: Tour
  declare renderer?: Preview
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private delay = 0
  private stop: (() => void) | undefined
  private readonly cancel = () => {
    clearTimeout(this.delay)
    this.stop?.()
    this.stop = undefined
  }

  private readonly refresh = () => {
    this.cancel()
    const opener = this.tour.cues[0]
    const canvas = this.renderRoot.querySelector('canvas')
    if (!canvas || !opener || !this.renderer) return
    delete canvas.dataset.time
    const index = sceneIndex(opener.scene)
    if (index < 0 || document.hidden || this.motion.matches ||
        tourFlashes({ cues: [opener], loop: false })) return
    // Only one active preview. Fast pointer movement, muted flashes and
    // reduced motion stay on the existing thumbnail without a GPU start.
    this.delay = window.setTimeout(() => {
      if (!this.isConnected) return
      this.stop = this.renderer?.(canvas,index,undefined,undefined,opener.settings)
    }, 200)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.motion.addEventListener('change', this.refresh)
    document.addEventListener('visibilitychange', this.refresh)
    if (this.hasUpdated) this.refresh()
  }
  override disconnectedCallback() {
    this.motion.removeEventListener('change', this.refresh)
    document.removeEventListener('visibilitychange', this.refresh)
    this.cancel()
    super.disconnectedCallback()
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('renderer') || changes.has('tour')) this.refresh()
  }
  protected override render() {
    const { cues, name, after } = this.tour
    const frames = cues.flatMap(({ scene }, i) =>
      i < 2 || i >= cues.length - 2 ? [{ scene, i }] : [],
    )
    return html`<header>
        <strong title=${name || 'Untitled tour'}>${name || 'Untitled tour'}</strong>
        <span>${this.preview ? html`<b>Preview</b>` : icon('clock', 14)}${tourDuration(this.tour)}</span>
      </header>
      <div class="frames" data-count=${frames.length}>
        ${frames.map(
          ({ scene, i }) =>
            html`<figure>
              <scene-thumb priority .index=${sceneIndex(scene)}></scene-thumb>
              ${i === 0 && this.renderer ? html`<canvas data-tile width="448" height="252" aria-label="Opening scene"></canvas>` : nothing}
              <figcaption><span>${String(i + 1).padStart(2, '0')}</span><b title=${scene}>${scene}</b></figcaption>
            </figure>`,
        )}
      </div>
      <footer>
        <span>${cues.length} ${cues.length === 1 ? 'stop' : 'stops'}${this.tour.loop ? ' · Loops' : after ? ' · Then random' : ''}</span>
        <span class="timing" aria-hidden="true">
          ${cues.slice(0, 36).map(cue => html`<i style=${'flex:' + Math.max(0.5,cue.hold+cue.out+cue.in)}></i>`)}
        </span>
        ${tourFlashes(this.tour) ? html`<span class="warning">Flashes</span>` : nothing}
      </footer>`
  }
}
customElements.define('tour-preview', TourPreview)

// Preview on hover or keyboard focus. Only selection changes what Play runs.
// The tooltip has a reserved area, so it cannot obscure the next tour or the
// actions below. Touch selects a show with one tap, without starting playback.
export class TourPicker extends LitElement {
  static override styles = [...foundation, tourPicker]
  static override properties = {
    renderer: { attribute: false },
    draft: { attribute: false },
    source: { attribute: false },
    saved: { attribute: false },
    hovered: { state: true },
    query: { state: true },
  }
  declare renderer?: Preview
  declare draft: Tour
  declare source: Tour | null
  declare saved: Tour[]
  declare hovered: Tour | undefined
  declare query: string
  constructor() {
    super()
    this.query = ''
    this.saved = []
  }
  private options() {
    return searchTours([...this.saved, ...tours], this.query)
  }
  private show(tour: Tour) {
    this.hovered = tour === this.source ? undefined : withKeptFollow(tour)
  }
  private clear = () => {
    this.hovered = undefined
  }
  private navigate(e: KeyboardEvent) {
    const choices = Array.from(this.renderRoot.querySelectorAll<HTMLButtonElement>('[role=option]'))
    const current = choices.indexOf(e.target as HTMLButtonElement)
    const input = e.target instanceof HTMLInputElement
    let jump: number
    if (e.key === 'Escape' && (this.hovered || this.query)) {
      e.stopPropagation()
      e.preventDefault()
      if (this.hovered) this.clear()
      else this.query = ''
      return
    }
    if (!choices.length) return
    if (e.key === 'ArrowDown') jump = Math.min(choices.length - 1, current + 1)
    else if (e.key === 'ArrowUp') jump = current < 0 ? choices.length - 1 : Math.max(0, current - 1)
    else if (!input && e.key === 'Home') jump = 0
    else if (!input && e.key === 'End') jump = choices.length - 1
    else if (input && e.key === 'Enter') {
      e.preventDefault()
      choices[0]?.click()
      choices[0]?.focus()
      return
    } else return
    e.preventDefault()
    choices[jump]?.focus()
  }
  protected override updated(changes: PropertyValues<this>) {
    if (changes.has('source') || changes.has('saved'))
      this.renderRoot.querySelector('[aria-selected=true]')?.scrollIntoView({ block: 'nearest' })
    else if (changes.has('query')) this.renderRoot.querySelector('.choices')?.scrollTo(0, 0)
  }
  protected override render() {
    const choices = this.options()
    const tabstop = this.source && choices.includes(this.source) ? this.source : choices[0]
    return html`<div class="browse" @keydown=${inputDispatcher.focused(this.navigate)}>
        <label
          >${icon('search', 15)}
          <input
            type="search"
            aria-label="Search tours"
            placeholder="Tours, scenes, #tags"
            .value=${this.query}
            aria-description="Combine names, effects and #tags. Press Down to browse or Enter to select a tour."
            @focus=${() => inSpareMoments(indexNextShot)}
            @input=${(e: InputEvent) => {
              this.query = (e.target as HTMLInputElement).value
              this.clear()
            }}
          />
          <span role="status" aria-label="Matching tours">${choices.length}</span>
        </label>
        <div
          class="choices"
          role="listbox"
          aria-label="Tour presets"
          @pointerleave=${this.clear}
          @focusout=${this.clear}
        >
          ${repeat(
            choices,
            (t) => t,
            (t) =>
              html`<button
                role="option"
                tabindex=${t === tabstop ? '0' : '-1'}
                aria-selected=${t === this.source}
                aria-label=${this.saved.includes(t) ? `Saved · ${t.name}` : t.name}
                aria-describedby="tour-preview"
                @focus=${() => this.show(t)}
                @pointerenter=${(e: PointerEvent) => {
                  if (e.pointerType !== 'touch') this.show(t)
                }}
                @click=${() => {
                  this.clear()
                  emit(this, 'select-tour', t)
                }}
              >
                <scene-thumb .index=${sceneIndex(t.cues[0]?.scene ?? '')}></scene-thumb>
                <div>
                  <strong>${t.name}</strong
                  ><small
                    >${this.saved.includes(t) ? 'Saved · ' : ''}${t.cues.length}
                    ${t.cues.length === 1 ? 'scene' : 'scenes'} · ${tourDuration(t)}${t.openMacros ? ' · Macros' : ''}</small
                  >
                </div>
                ${this.source === t ? icon('check', 14) : nothing}
              </button>`,
          )}
        </div>
        ${
          !choices.length
            ? html`<div class="empty" role="status">
                No matching tours.
                <button
                  @click=${() => {
                    this.query = ''
                    this.renderRoot.querySelector('input')?.focus()
                  }}
                >
                  Show all
                </button>
              </div>`
            : nothing
        }
      </div>
      <div class="selected">
        <tour-preview
          id="tour-preview" .renderer=${this.renderer}
          .preview=${!!this.hovered}
          role=${this.hovered ? 'tooltip' : 'group'}
          .tour=${this.hovered ?? this.draft}
        ></tour-preview>
        <slot></slot>
      </div>`
  }
}
customElements.define('tour-picker', TourPicker)
