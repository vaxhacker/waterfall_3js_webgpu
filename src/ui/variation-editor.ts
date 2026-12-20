import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import {
  captureTake,
  editTake,
  improvise,
  takeLimit,
  takeNameLimit,
  variationPatch,
  type MacroLibrary,
} from '../sim/macro-library'
import { macroKeys } from '../sim/macro-dials'
import { macros } from '../sim/macros'
import type { Settings } from '../sim/settings'
import { foundation } from './foundation'
import { emit } from './fields'
import './performance-pad'
import { icon } from './icons'
import variationStyles from './styles/variation-editor.css'

/** Editable rack performance memory. Settings own the positions, labels,
 * locks and launch behavior. This view owns only its selection and draft. */
export class VariationEditor extends LitElement {
  static override properties = {
    base: { attribute: false },
    settings: { attribute: false },
    scene: {},
    audition: { attribute: false },
    selected: { state: true },
    note: { state: true },
    undo: { state: true },
  }
  static override styles = [...foundation, variationStyles]
  declare base: Settings
  declare settings: Settings
  declare scene?: string
  declare audition?: (patch: Partial<Settings>) => () => void
  declare private selected: number
  declare private note: string
  declare private undo: MacroLibrary | undefined
  private draft = ''
  constructor() {
    super()
    this.selected = -1
    this.note = ''
  }

  protected override willUpdate(changed: PropertyValues) {
    if (changed.has('scene')) {
      this.selected = -1
      this.draft = this.note = ''
      this.undo = undefined
    }
    if (this.selected >= this.base.macroLibrary.takes.length) this.selected = -1
  }
  private patch(lib: Partial<MacroLibrary>) {
    emit(this, 'tune', { macroLibrary: { ...this.base.macroLibrary, ...lib } })
  }
  private select(i: number) {
    this.selected = i
    this.draft = this.base.macroLibrary.takes[i]?.name ?? ''
    this.note = ''
  }
  private change(action: 'new' | 'earlier' | 'later' | 'delete' | 'rename' | 'replace') {
    const lib = this.base.macroLibrary
    const index = action === 'new' ? lib.takes.length : this.selected
    const name = this.draft.trim()
    if (action === 'new' && !name) {
      this.note = 'Type a short name to save these eight positions.'
      this.renderRoot.querySelector<HTMLInputElement>('.name')?.focus()
      return
    }
    try {
      const result =
        action === 'new' || action === 'replace'
          ? captureTake(this.base, name, index)
          : editTake(lib, index, action, name)
      this.undo = lib
      const next =
        action === 'new' || action === 'delete'
          ? -1
          : action === 'earlier'
            ? index - 1
            : action === 'later'
              ? index + 1
              : index
      this.selected = next
      this.draft = result.takes[next]?.name ?? ''
      this.note = action === 'new' ? `Captured ${name}.` : action === 'replace' ? `Updated ${name}.` : ''
      this.patch(result)
    } catch {
      this.note = 'Choose a unique, nonempty name.'
    }
  }
  private amount(key: 'amount' | 'spread', name: string, tip: string) {
    const n = this.base.macroLibrary[key]
    return html`<label class="amount" title=${tip}>${name}
      <input type="range" aria-label=${name} min="0" max="100" step="1" .value=${String(n)}
        @input=${(e: Event) => this.patch({ [key]: (e.target as HTMLInputElement).valueAsNumber })}>
      <output>${n}%</output>
    </label>`
  }
  protected override render() {
    const { base, scene } = this
    const lib = base.macroLibrary
    const allLocked = lib.locks === 255
    const slots = macros(base)
    const chosen = lib.takes[this.selected]
    return html`<details>
      <summary title="Capture personal variations, protect faders and shape how much a pad changes the scene.">
        Variations ${lib.takes.length ? `· ${lib.takes.length} saved` : nothing}
        ${lib.locks ? html`<small>${macroKeys.filter((_, i) => lib.locks & (1 << i)).length} locked</small>` : nothing}
      </summary>
      <div class="work">
        <div class="personal" role="group" aria-label="Personal variations">
          ${repeat(
            lib.takes,
            (t) => `${scene}/${t.name}`,
            ({ name, positions }) => {
              const patch = variationPatch(base, positions)
              return html`<performance-pad .label=${name} .levels=${positions} .hint=${`Recall ${name} at ${lib.amount}% on unlocked faders.`}
              .active=${macroKeys.every((key, i) => Math.abs(this.settings[key] - positions[i]!) < 0.051)}
              .preview=${this.audition && (() => this.audition!(patch))}
              @activate=${() => {
                if (this.scene === scene) emit(this, 'tune', patch)
              }}></performance-pad>`
            },
          )}
        </div>
        ${
          lib.takes.length
            ? html`<select aria-label="Edit personal variation" @change=${(e: Event) => this.select(+(e.target as HTMLSelectElement).value)}>
          <option value="-1" ?selected=${!chosen}>New variation</option>
          ${lib.takes.map((t, i) => html`<option value=${i} ?selected=${i === this.selected}>${t.name}</option>`)}
        </select>`
            : nothing
        }
        <div class="new">
          <input class="name" aria-label="Variation name" title="Name the eight fader positions you want to recall together." maxlength=${takeNameLimit} placeholder="Name this move" .value=${this.draft}
            @input=${(e: Event) => (this.draft = (e.target as HTMLInputElement).value)}
            @keydown=${(e: KeyboardEvent) => {
              if (e.key === 'Enter' && !e.isComposing) {
                e.preventDefault()
                e.stopPropagation()
                this.change(chosen ? 'rename' : 'new')
              }
            }}>
          ${
            chosen
              ? html`<button @click=${() => this.change('rename')}>Rename</button>`
              : html`<button class="capture" ?disabled=${lib.takes.length >= takeLimit} title="Save the current eight base positions before modulation." @click=${() => this.change('new')}>${icon('plus', 13)}Capture</button>`
          }
        </div>
        ${
          chosen
            ? html`<div class="edit">
          <button @click=${() => this.change('replace')} title="Replace the stored positions with the current faders.">Overwrite</button>
          <button ?disabled=${!this.selected} @click=${() => this.change('earlier')} aria-label="Move variation earlier">${icon('left', 15)}</button>
          <button ?disabled=${this.selected === lib.takes.length - 1} @click=${() => this.change('later')} aria-label="Move variation later">${icon('right', 15)}</button>
          <button @click=${() => this.change('delete')}>Delete</button>
        </div>`
            : nothing
        }
        ${
          this.undo || this.note
            ? html`<div class="note">
          <small role="status">${this.note}</small>
          ${
            this.undo
              ? html`<button @click=${() => {
                  this.patch({ takes: this.undo!.takes })
                  this.undo = undefined
                  this.select(-1)
                }} title="Restore the last set of personal variations.">Undo</button>`
              : nothing
          }
        </div>`
            : nothing
        }
        <small>Locks protect faders from pads, centering and random changes. You can still play or automate them.</small>
        <div class="locks" role="group" aria-label="Fader locks">
          ${macroKeys.map(
            (_, i) => html`<button aria-label=${`Lock ${slots[i]!.label}`}
            title=${slots[i]!.label} aria-pressed=${!!(lib.locks & (1 << i))}
            @click=${() => this.patch({ locks: lib.locks ^ (1 << i) })}>${i + 1}</button>`,
          )}
        </div>
        ${this.amount('amount', 'Pad amount', 'Recall part of a variation from your current settings. At 100% it reaches all stored positions.')}
        ${this.amount('spread', 'Random range', 'Maximum distance a variation can travel from the current positions.')}
        <div class="edit">
          <button ?disabled=${allLocked || !lib.spread} title="Make a large move, an answering move and smaller changes. Keep one fader still when possible." @click=${() => emit(this, 'tune', improvise(base))}>${icon('shuffle', 14)}Randomize</button>
          <button title="Let pads and random changes move all eight faders again." ?disabled=${!lib.locks} @click=${() => this.patch({ locks: 0 })}>Unlock all</button>
        </div>
      </div>
    </details>`
  }
}
customElements.define('variation-editor', VariationEditor)
