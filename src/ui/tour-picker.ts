import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { sceneIndex, tours, type Tour } from '../sim/tours'
import { searchTours } from '../sim/tour-search'
import { transitionDuration } from '../sim/transition'
import { presets } from '../sim/settings'
import { emit } from './fields'
import { icon } from './icons'
import { foundation } from './foundation'
import './thumbnail'
import tourPicker from './styles/tour-picker.css'
import previewStyles from './styles/tour-preview.css'

export function tourDuration({ cues, loop }: Tour) {
  if (cues.some((c) => c.wait)) return 'Manual stops'
  const total = Math.round(
    cues.reduce(
      (sum, cue, i) => sum + cue.hold + (loop || i < cues.length - 1 ? transitionDuration(cue) : 0),
      0,
    ),
  )
  if (!Number.isFinite(total)) return 'Check timing'
  if (total < 60) return `${total} s`
  return `${Math.floor(total / 60)} min${total % 60 ? ` ${total % 60} s` : ''}`
}

// The preview strip shows the actual sequence numbers, skipping only the middle
// of long tours. Repeated bookends never consume two slots on a short tour.
export class TourPreview extends LitElement {
  static override styles = [...foundation, previewStyles]
  static override properties = { tour: { attribute: false } }
  declare tour: Tour
  protected override render() {
    const { cues, name } = this.tour
    const frames = cues.flatMap(({ scene, settings }, i) =>
      i < 2 || i >= cues.length - 2 ? [{ scene, i, edited: !!settings }] : [],
    )
    return html`<header>
        <strong>${name || 'Untitled tour'}</strong><span>${tourDuration(this.tour)}</span>
      </header>
      <div class="frames" data-count=${frames.length}>
        ${frames.map(
          ({ scene, i }) =>
            html`<figure>
              <scene-thumb .index=${sceneIndex(scene)}></scene-thumb>
              <figcaption><span>${String(i + 1).padStart(2, '0')}</span>${scene}</figcaption>
            </figure>`,
        )}
      </div>
      <footer>
        ${cues.length} ${cues.length === 1 ? 'scene' : 'scenes'}${this.tour.loop ? ' · Loops' : ''}
        ${cues.some((c) => (c.settings ?? presets[sceneIndex(c.scene)]?.options)?.lightning) ? html`<span class="warning">Flashes</span>` : nothing}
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
    draft: { attribute: false },
    source: { attribute: false },
    saved: { attribute: false },
    hovered: { state: true },
    query: { state: true },
  }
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
    this.hovered = tour === this.source ? undefined : tour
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
    return html`<div class="browse" @keydown=${this.navigate}>
        <label
          >${icon('search', 15)}
          <input
            type="search"
            aria-label="Search tours"
            placeholder="Tours, scenes, #tags"
            .value=${this.query}
            aria-description="Combine names, effects and #tags. Press Down to browse or Enter to select a tour."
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
                    ${t.cues.length === 1 ? 'scene' : 'scenes'} · ${tourDuration(t)}</small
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
          id="tour-preview"
          role=${this.hovered ? 'tooltip' : 'group'}
          .tour=${this.hovered ?? this.draft}
        ></tour-preview>
        <slot></slot>
      </div>`
  }
}
customElements.define('tour-picker', TourPicker)
