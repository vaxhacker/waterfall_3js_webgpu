import type { Preview } from './browser'
import { jsonFiles, readJSON } from './json-files'
import { beginCopy } from './clipboard'
import './link-button'
import { guard } from 'lit/directives/guard.js'
import toursStyles from './styles/tours.css'
import { foundation } from './foundation'
import './tour-picker'
import './tour-sequence'
import './cue-rhythm'
import './shot-controls'
import type { ShotMove } from '../sim/shot'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { emit } from './fields'
import { icon } from './icons'
import { presets, type Settings } from '../sim/settings'
import {
  cue,
  tourDuration,
  parseTour,
  sameTour,
  tourShelf,
  tours,
  type Cue,
  type Tour,
  type TourPlayer,
} from '../sim/tours'
import './morph'
import { minHold, type TransitionShape, transitions, type Transition } from '../sim/slides'

const storageKey = 'cascade.tours.v1'

export function cueChooser(player: TourPlayer, jump: (position: number) => void) {
  const { position, held, departing, current, remaining, progress, tour } = player
  const count = `${position + 1}/${tour.cues.length}`
  return html`<label class="scene cues" title=${`${tour.name} · Go to cue`}>
    <b>${count}</b>
    <span aria-live="polite">${current.scene}</span>
    <small>${departing ? current.mode : held ? 'Live' : Math.ceil(remaining) + ' s'}</small>
    ${icon('down', 15)}
    <i style=${`transform:scaleX(${progress})`}></i>
    <select
      aria-label="Go to cue"
      @change=${(e: Event) => {
        const select = e.target as HTMLSelectElement
        jump(select.selectedIndex)
        select.blur()
      }}
    >
      ${guard([tour, position], () => tour.cues.map((c, i) => html`<option .selected=${i === position}>${i + 1}. ${c.scene}${c.wait ? ' · Wait' : ''}</option>`))}
    </select>
  </label>`
}

export function tourHold(player: TourPlayer, toggle: () => void) {
  return html`<button
    class="auto"
    aria-label=${player.held ? 'Resume tour' : 'Hold tour'}
    title=${player.held ? 'Resume automatic timing (T)' : 'Hold on a live scene (T)'}
    @click=${toggle}
  >
    ${icon(player.held ? 'play' : 'pause', 14)}<span>${player.held ? 'Play' : 'Hold'}</span>
  </button>`
}

export function tourLoop(loop: boolean, toggle: () => void) {
  return html`<button
    class="loop icon"
    type="button"
    aria-label="Loop tour"
    aria-pressed=${loop}
    data-tip=${loop ? 'Repeat from the first scene. Turn off to stop after the final scene.' : 'Stop after the final scene. Turn on to repeat.'}
    @click=${toggle}
  >
    ${icon('repeat', 16)}<span>Loop</span>
  </button>`
}

function savedTours(): Tour[] {
  try {
    return tourShelf(localStorage.getItem(storageKey)).tours
  } catch {
    return []
  }
}
export class TourEditor extends LitElement {
  static override properties = {
    draft: { state: true },
    editing: { type: Boolean, reflect: true },
    activeCue: { state: true },
    saved: { state: true },
    message: { state: true },
    json: { state: true },
    index: { type: Number },
    settings: { attribute: false },
    renderer: { attribute: false },
    activeTour: { attribute: false },
  }
  declare draft: Tour
  declare editing: boolean
  declare activeCue: number
  declare saved: Tour[]
  declare message: string
  declare json: string | null
  declare index: number
  declare settings?: Settings
  declare renderer?: Preview
  declare activeTour?: Tour
  private fileRevision = 0
  private source: Tour | null = tours[0]!
  constructor() {
    super()
    this.saved = savedTours()
    this.editing = false
    this.activeCue = 0
    this.draft = structuredClone(this.source!)
    this.message = ''
    this.json = null
    this.index = 0
  }
  static override styles = [...foundation, toursStyles]
  protected override willUpdate(changes: PropertyValues<this>) {
    const active = this.activeTour
    if (changes.has('activeTour') && active) {
      if (changes.get('activeTour') && sameTour(this.draft, active)) return
      const source = [...tours, ...this.saved].find((t) => sameTour({ ...t, loop: active.loop }, active))
      this.replace(active, source)
    }
  }
  private replace(tour: Tour, source: Tour | null = null) {
    this.source = source
    this.draft = structuredClone(tour)
    this.message = ''
    this.json = null
    this.activeCue = 0
  }
  private updateDraft(patch: Partial<Tour>, source: Tour | null = null) {
    // A generated export follows the controls. A hand-edited buffer belongs
    // to the pending import and must survive changes such as toggling Loop.
    const pending = this.json !== null && this.json !== JSON.stringify(this.draft, null, 2)
    this.source = source
    this.draft = { ...this.draft, ...patch }
    if (this.json !== null && !pending) this.json = JSON.stringify(this.draft, null, 2)
    this.message = pending ? 'Choose Import tour to use your edited JSON.' : ''
  }
  private edit(i: number, patch: Partial<Cue>) {
    const next = { ...this.draft.cues[i]!, ...patch }
    next.hold = Math.max(minHold(next), next.hold)
    this.updateDraft({ cues: this.draft.cues.map((c, j) => (i === j ? next : c)) })
  }
  private move(i: number, step: number) {
    const cues = [...this.draft.cues]
    const removed = cues.splice(i, 1)[0]!
    if (step) cues.splice(i + step, 0, removed)
    this.activeCue = Math.min(cues.length - 1, i + step)
    this.updateDraft({ cues })
  }
  private add(capture = false) {
    const item = cue(presets[this.index]!.name)
    item.keepVolume = !capture
    if (capture && this.settings) item.settings = structuredClone(this.settings)
    this.updateDraft({ cues: [...this.draft.cues, item] })
    this.activeCue = this.draft.cues.length - 1
  }
  private run(mode: 'play' | 'save' | 'present') {
    try {
      const tour = parseTour(JSON.stringify(this.draft))
      if (mode !== 'save') {
        emit(this, mode === 'play' ? 'play-tour' : 'present-tour', tour)
        return
      }
      const shelf = tourShelf(localStorage.getItem(storageKey))
      const next = [tour, ...shelf.tours.filter((t) => t.name !== tour.name)]
      localStorage.setItem(storageKey, JSON.stringify([...next, ...shelf.unavailable]))
      this.saved = next
      this.source = tour
      this.message = `Saved “${tour.name}” in this browser.`
    } catch (error) {
      this.editing = true
      this.message = error instanceof Error ? error.message : String(error)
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
        step=".01"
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
            this.updateDraft({
              cues: this.draft.cues.map((c, j) =>
                i === j ? { ...current, scene: (e.target as HTMLSelectElement).value } : c,
              ),
            })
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
      <label class="level">
        Master volume
        <select aria-label=${`Master volume on cue ${i+1}`}
          aria-description="Keep the listener’s current volume or load the level saved with this scene. Channel balances always follow the scene."
          @change=${(e:Event) => this.edit(i,{keepVolume:(e.currentTarget as HTMLSelectElement).value==='keep'})}>
          <option value="keep" .selected=${!!item.keepVolume}>Keep current volume</option>
          <option value="scene" .selected=${!item.keepVolume}>Use scene volume</option>
        </select>
      </label>
      <label class="wait">
        <input
          type="checkbox"
          aria-label=${`Wait for presenter on cue ${i + 1}`}
          .checked=${!!item.wait}
          @change=${() => this.edit(i, { wait: !item.wait })}
        />
        Wait for presenter
      </label>
      <shot-controls .move=${item.shot} .hold=${item.hold}
        @edit-shot=${({ detail }: CustomEvent<ShotMove | null>) => {
          const next = { ...item }
          if (detail) next.shot = detail
          else delete next.shot
          this.updateDraft({ cues: this.draft.cues.map((c, j) => i === j ? next : c) })
        }}></shot-controls>
      <cue-rhythm .options=${item} @edit-window=${(e: CustomEvent<number>) =>
        this.edit(i, { accentWindow: e.detail })}></cue-rhythm>
      <morph-controls
        .options=${item}
        @shape-change=${(e: CustomEvent<Partial<TransitionShape>>) => this.edit(i, e.detail)}
      ></morph-controls>
    </div>`
  }
  private toggleLoop = () => {
    const loop = !this.draft.loop
    const live = this.activeTour && sameTour(this.activeTour, this.draft)
    this.updateDraft({ loop }, this.source)
    if (live) emit(this, 'tour-loop', loop)
  }
  private select = (event: CustomEvent<Tour>) => {
    const tour = event.detail
    if (tour !== this.source) this.replace(tour, tour)
    emit(this, 'cue-tour', this.draft)
  }

  private actions() {
    return html`<div class="row actions">
        <button
          class="play"
          @click=${() => this.run('play')}
          aria-description="Play this tour with its own timing and transitions."
        >
          ${icon('play', 14)}Play tour
        </button>
        <button
          @click=${() => this.run('present')}
          aria-description="Advance scenes yourself with the arrow keys. Esc leaves presentation view."
        >
          ${icon('slideshow', 17)}Present
        </button>
        ${tourLoop(this.draft.loop, this.toggleLoop)}
        <library-link class="icon" .item=${this.draft}></library-link>
      </div>
      <button
        class="disclosure"
        aria-label="Edit tour"
        aria-controls="edit"
        aria-expanded=${this.editing}
        @click=${async () => {
          this.editing = !this.editing
          await this.updateComplete
          this.renderRoot.querySelector<HTMLButtonElement>('.disclosure')?.focus({ preventScroll: true })
        }}
      >
        ${icon('sliders', 16)}Edit tour ${icon(this.editing ? 'up' : 'down', 15)}
      </button>`
  }
  protected override render() {
    const { cues } = this.draft
    return html`
      ${
        this.editing
          ? html`<div class="edit-title">
                <strong>${this.draft.name || 'Untitled tour'}</strong>
                <span
                  >${cues.length} ${cues.length === 1 ? 'scene' : 'scenes'} ·
                  ${tourDuration(this.draft)}</span
                >
              </div>
              ${this.actions()}`
          : html` <tour-picker .renderer=${this.renderer}
              .source=${this.source}
              .saved=${this.saved}
              .draft=${this.draft}
              @select-tour=${this.select}
            >
              ${this.actions()}
            </tour-picker>`
      }
      <div id="edit" ?hidden=${!this.editing}>${this.editing ? this.editor() : nothing}</div>
    `
  }
  private async read(file: File) {
    const revision = ++this.fileRevision
    const { draft, json } = this
    const current = () => this.isConnected && this.editing && this.fileRevision === revision &&
      draft === this.draft && json === this.json
    try {
      const text = await readJSON(file)
      if (!current()) return
      const tour = parseTour(text)
      this.replace(tour)
      this.json = JSON.stringify(tour, null, 2)
      this.message = 'Opened “' + tour.name + '”. Save keeps it in this browser.'
    } catch (error) {
      if (current()) this.message = 'Could not open tour. ' + String(error)
    }
  }
  private editor() {
    return html`<div class="row edit">
        <button
          @click=${() => this.replace({ name: 'My tour', loop: true, cues: [{...cue(presets[this.index]!.name),keepVolume:true}] })}
        >
          New
        </button>
        <button @click=${() => this.run('save')}>Save</button>
        <button
          aria-expanded=${this.json !== null}
          @click=${() => (this.json = this.json === null ? JSON.stringify(this.draft, null, 2) : null)}
        >
          JSON
        </button>
      </div>
      <div class="row">
        <input
          aria-label="Tour name"
          .value=${this.draft.name}
          @input=${(e: Event) => this.updateDraft({ name: (e.target as HTMLInputElement).value })}
        />
      </div>
      <label class="wait" data-tip="Show the faders on play. Adjust one to take control for this cue.">
        <input type="checkbox" .checked=${!!this.draft.openMacros}
          @change=${() => this.updateDraft({openMacros: !this.draft.openMacros})}/>
        Open Macros on play
      </label>
      <div class="tour-status" role="status" title=${this.message}>${this.message}</div>
      ${
        this.json === null
          ? nothing
          : html`<textarea
                aria-label="Tour JSON"
                rows="7"
                .value=${this.json}
                @input=${(e: Event) => (this.json = (e.target as HTMLTextAreaElement).value)}
              ></textarea>
              <div class="transfer">
                ${jsonFiles({ kind: 'tour', text: () => this.json ?? '', read: file => this.read(file) })}
                <button
                  @click=${async () => {
                    try {
                      beginCopy()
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
      <tour-sequence
        .cues=${this.draft.cues}
        .active=${this.activeCue}
        @edit-cue=${(e: CustomEvent<number>) => (this.activeCue = e.detail)}
      ></tour-sequence>
      ${this.row(this.draft.cues[this.activeCue]!, this.activeCue)}
      <div class="row">
        <button @click=${() => this.add()}>+ Scene</button
        ><button @click=${() => this.add(true)}>+ Current settings</button>
      </div>
      <div class="note">
        Hold sets the time on screen. Out and In set the two halves of the transition. Save keeps a copy in
        this browser.
      </div>`
  }
}
customElements.define('tour-editor', TourEditor)
