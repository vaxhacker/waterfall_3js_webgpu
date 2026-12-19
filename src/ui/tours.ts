import { LitElement, css, html, nothing } from 'lit'
import { emit } from './fields'
import { shared } from './shared'
import { presets, type Settings } from '../sim/settings'
import { cue, parseTour, tours, type Cue, type Tour } from '../sim/tours'
import './morph'
import { minHold, type MorphShape, transitions, type Transition } from '../sim/slides'

const storageKey = 'cascade.tours.v1'
function savedTours(): Tour[] {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(data) ? data.map((item) => parseTour(JSON.stringify(item))) : []
  } catch {
    return []
  }
}
export class TourEditor extends LitElement {
  static override properties = {
    draft: { state: true },
    saved: { state: true },
    message: { state: true },
    json: { state: true },
    index: { type: Number },
    settings: { attribute: false },
  }
  declare draft: Tour
  declare saved: Tour[]
  declare message: string
  declare json: string | null
  declare index: number
  declare settings?: Settings
  constructor() {
    super()
    this.saved = savedTours()
    this.draft = structuredClone(tours[0]!)
    this.message = ''
    this.json = null
    this.index = 0
  }
  static override styles = [
    shared,
    css`
      :host {
        display: grid;
        gap: 12px;
        font-size: 12px;
      }
      select,
      input,
      textarea {
        font: inherit;
        color: inherit;
        background: #061719ad;
        border: 1px solid #b3e0ee33;
        min-width: 0;
        padding: 8px;
        border-radius: 8px;
      }
      option {
        background: #102227;
        color: white;
      }
      button {
        background: #ffffff12;
        padding: 8px 10px;
        border-radius: 9px;
      }
      button:hover {
        background: #a9dcec2c;
      }
      button:disabled {
        opacity: 0.4;
      }
      .play {
        color: #06241f;
        background: var(--aqua);
        font-weight: 650;
      }
      .play:hover {
        background: white;
      }
      .row {
        display: flex;
        gap: 7px;
        align-items: center;
        flex-wrap: nowrap;
      }
      .row > * {
        flex: 1;
        min-width: 0;
      }
      .row .icon {
        flex: 0 0 auto;
      }
      .cue {
        background: #0b151771;
        border-radius: 11px;
        padding: 10px;
        display: grid;
        gap: 8px;
      }
      .cue:focus-within {
        outline: 1px solid var(--aqua);
      }
      .row .num {
        font: 11px monospace;
        color: var(--aqua);
        flex: 0 0 auto;
      }
      label {
        display: grid;
        gap: 4px;
        min-width: 0;
        color: #deeaeb;
      }
      input[type='number'] {
        width: 100%;
      }
      .row .saved {
        flex: 0 0 auto;
        color: var(--aqua);
      }
      .note {
        line-height: 1.4;
        color: #bfd4db;
      }
      .strip {
        display: grid;
        gap: 8px;
        max-height: min(40dvh, 420px);
        overflow: auto;
        scrollbar-width: thin;
        padding: 2px;
      }
      textarea {
        font: 12px monospace;
        resize: vertical;
      }
    `,
  ]
  private replace(tour: Tour) {
    this.draft = structuredClone(tour)
    this.message = ''
    this.json = null
  }
  private edit(i: number, patch: Partial<Cue>) {
    const next = { ...this.draft.cues[i]!, ...patch }
    next.hold = Math.max(minHold(next), next.hold)
    this.draft = { ...this.draft, cues: this.draft.cues.map((c, j) => (i === j ? next : c)) }
    this.message = ''
  }
  private move(i: number, step: number) {
    const cues = [...this.draft.cues]
    const removed = cues.splice(i, 1)[0]!
    if (step) cues.splice(i + step, 0, removed)
    this.draft = { ...this.draft, cues }
  }
  private add(capture = false) {
    const item = cue(presets[this.index]!.name)
    if (capture && this.settings) item.settings = structuredClone(this.settings)
    this.draft = { ...this.draft, cues: [...this.draft.cues, item] }
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector('.cue:last-child')?.scrollIntoView({ block: 'nearest' }),
    )
  }
  private run(save: boolean) {
    try {
      const tour = parseTour(JSON.stringify(this.draft))
      if (!save) {
        emit(this, 'play-tour', tour)
        return
      }
      const next = [tour, ...this.saved.filter((t) => t.name !== tour.name)]
      localStorage.setItem(storageKey, JSON.stringify(next))
      this.saved = next
      this.message = `Saved “${tour.name}” in this browser.`
    } catch (error) {
      this.message = String(error)
    }
  }
  private number(i: number, key: 'hold' | 'out' | 'in') {
    const label = { hold: 'Hold', out: 'Out', in: 'In' }[key]
    const item = this.draft.cues[i]!
    return html`<label
      >${label} · s<input
        type="number"
        aria-label=${`${label} seconds ${i + 1}`}
        min=${key === 'hold' ? minHold(item) : 0}
        max=${key === 'hold' ? 180 : 10}
        step=".1"
        .value=${String(item[key])}
        @change=${(e: Event) => this.edit(i, { [key]: (e.target as HTMLInputElement).valueAsNumber })}
    /></label>`
  }
  private row(item: Cue, i: number) {
    return html`<div class="cue">
      <div class="row">
        <span class="num">${String(i + 1).padStart(2, '0')}</span>
        <select
          aria-label=${`Scene ${i + 1}`}
          @change=${(e: Event) => {
            const { settings, ...current } = item
            if (current.scene === (e.target as HTMLSelectElement).value) return
            this.draft = {
              ...this.draft,
              cues: this.draft.cues.map((c, j) =>
                i === j ? { ...current, scene: (e.target as HTMLSelectElement).value } : c,
              ),
            }
          }}
        >
          ${presets.map(({ name }) => html`<option .selected=${item.scene === name}>${name}</option>`)}
        </select>
        ${item.settings ? html`<span class="saved">Custom</span>` : nothing}
      </div>
      <div class="row">
        <select
          aria-label=${`Transition ${i + 1}`}
          @change=${(e: Event) => this.edit(i, { mode: (e.target as HTMLSelectElement).value as Transition })}
        >
          ${Object.keys(transitions).map((mode) => html`<option .selected=${item.mode === mode}>${mode}</option>`)}
        </select>
        ${[-1, 1, 0].map((n) => html`<button class="icon" ?disabled=${n === 0 ? this.draft.cues.length === 1 : !this.draft.cues[i + n]} aria-label=${`${n === 0 ? 'Remove' : n < 0 ? 'Move up' : 'Move down'} cue ${i + 1}`} @click=${() => this.move(i, n)}>${n === 0 ? '×' : n < 0 ? '↑' : '↓'}</button>`)}
      </div>
      <div class="row">
        ${this.number(i, 'hold')}${item.mode === 'Cut' ? nothing : html`${this.number(i, 'out')}${this.number(i, 'in')}`}
      </div>
      ${item.mode.endsWith('morph') ? html`<morph-controls .options=${item} @shape-change=${(e: CustomEvent<Partial<MorphShape>>) => this.edit(i, e.detail)}></morph-controls>` : nothing}
    </div>`
  }
  protected override render() {
    const all = [...tours, ...this.saved]
    return html`<div class="row">
        <select
          aria-label="Tour presets"
          @change=${(e: Event) => {
            const node = e.target as HTMLSelectElement
            this.replace(all[Number(node.value)]!)
            node.selectedIndex = 0
          }}
        >
          <option disabled selected>Tour presets</option>
          ${all.map((t, i) => html`<option value=${i}>${i >= tours.length ? 'Saved · ' : ''}${t.name}</option>`)}</select
        ><button
          class="icon"
          @click=${() => this.replace({ name: 'My tour', loop: true, cues: [cue(presets[this.index]!.name)] })}
        >
          New
        </button>
      </div>
      <div class="row">
        <input
          aria-label="Tour name"
          .value=${this.draft.name}
          @input=${(e: Event) => (this.draft = { ...this.draft, name: (e.target as HTMLInputElement).value })}
        />
        <label class="row icon"
          ><input
            type="checkbox"
            .checked=${this.draft.loop}
            @change=${() => (this.draft = { ...this.draft, loop: !this.draft.loop })}
          />Loop</label
        >
      </div>
      <div class="row">
        <button class="play" @click=${() => this.run(false)}>Play tour</button
        ><button @click=${() => this.run(true)}>Save</button>
        <button
          @click=${() => (this.json = this.json === null ? JSON.stringify(this.draft, null, 2) : null)}
        >
          JSON
        </button>
      </div>
      ${this.message ? html`<div role="status">${this.message}</div>` : nothing}
      ${
        this.json === null
          ? nothing
          : html`<textarea
                aria-label="Tour JSON"
                rows="7"
                .value=${this.json}
                @input=${(e: Event) => (this.json = (e.target as HTMLTextAreaElement).value)}
              ></textarea>
              <div class="row">
                <button
                  @click=${async () => {
                    try {
                      await navigator.clipboard.writeText(this.json!)
                      this.message = 'Copied tour.'
                    } catch {
                      this.renderRoot.querySelector('textarea')?.select()
                      this.message = 'Use the copy shortcut to copy the selected text.'
                    }
                  }}
                >
                  Copy JSON</button
                ><button
                  @click=${() => {
                    try {
                      this.replace(parseTour(this.json!))
                    } catch (e) {
                      this.message = String(e)
                    }
                  }}
                >
                  Import tour
                </button>
              </div>`
      }
      <div class="note">
        Each scene holds, then transitions to the next. For morphs, Out and In time the first and second
        halves. Save by name to keep a copy on this device.
      </div>
      <div class="strip">${this.draft.cues.map((c, i) => this.row(c, i))}</div>
      <div class="row">
        <button @click=${() => this.add()}>+ Scene</button
        ><button @click=${() => this.add(true)}>+ Current settings</button>
      </div>`
  }
}
customElements.define('tour-editor', TourEditor)
