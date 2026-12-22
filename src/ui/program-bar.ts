import { html, LitElement, nothing } from 'lit'
import type { Action } from './action-menu'
import './action-menu'
import { emit, focusWindow } from './events'
import type { FaceChoice, FacePicker } from './face-picker'
import './face-picker'
import { foundation } from './foundation'
import { icon } from './icons'
import styles from './styles/program-bar.css'

/** Asks for a name in the display. */
export interface NameRequest {
  readonly label: string
  readonly placeholder: string
  readonly value?: string
  readonly limit: number
  /** One word for what keeping this name does, and why it cannot be kept. */
  check(name: string): { action: string; problem?: string | undefined }
}

/** The one row a window needs for its presets. The name is a list, with a key
 * at either end to step through it. Keys of the window's own and a menu for
 * everything rare stand beside it. Reports `choose` and `act` with an id. */
export class ProgramBar extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    label: {},
    hint: {},
    value: {},
    placeholder: {},
    note: {},
    notice: {},
    options: { attribute: false },
    keys: { attribute: false },
    actions: { attribute: false },
    request: { state: true },
    draft: { state: true },
  }
  /** Names the list. The other keys take their names from it. */
  declare label: string
  declare hint?: string | undefined
  declare options: readonly FaceChoice[]
  declare value?: string | undefined
  /** Shown when nothing in the list is loaded. */
  declare placeholder?: string | undefined
  /** A word after the name, such as "edited". */
  declare note?: string | undefined
  /** A message in place of the name. */
  declare notice?: string | undefined
  declare keys?: readonly Action[]
  declare actions?: readonly Action[]
  declare private request: NameRequest | undefined
  declare private draft: string
  private answer: ((name?: string) => void) | undefined

  override disconnectedCallback() {
    this.reply()
    super.disconnectedCallback()
  }

  /** Turns the display into a field. Resolves to the name, or to nothing. */
  async ask(request: NameRequest) {
    this.reply()
    this.draft = request.value ?? ''
    this.request = request
    const name = new Promise<string | undefined>(resolve => { this.answer = resolve })
    await this.updateComplete
    const field = this.renderRoot.querySelector('input')
    field?.focus()
    field?.select()
    return name
  }
  private reply(name?: string) {
    const { answer } = this
    if (!answer) return
    this.answer = this.request = undefined
    answer(name)
    void this.updateComplete.then(() => {
      const list = this.renderRoot.querySelector<FacePicker>('face-picker')?.renderRoot.querySelector('button')
      if (list) focusWindow(list)
    })
  }

  private step(by: 1 | -1) {
    const { options, value } = this
    const at = options.findIndex(({ id }) => id === value)
    return options[at < 0 && by < 0 ? options.length - 1 : (at + by + options.length) % options.length]!
  }

  private naming(request: NameRequest) {
    const name = this.draft.trim()
    const { action, problem } = request.check(name)
    return html`<form class="unit wide" @submit=${(event: SubmitEvent) => {
        event.preventDefault()
        if (name && !problem) this.reply(name)
      }}>
        <input type="text" aria-label=${request.label} placeholder=${request.placeholder} maxlength=${request.limit}
          autocomplete="off" spellcheck="false" .value=${this.draft}
          @input=${(event: Event) => { this.draft = (event.target as HTMLInputElement).value }}
          @keydown=${(event: KeyboardEvent) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            this.reply()
          }}/>
        <button type="submit" class="key" ?disabled=${!name || !!problem} aria-description=${problem ?? nothing}
          data-tip=${problem ?? nothing}>${action}</button>
        <button type="button" class="key" aria-label="Cancel" @click=${() => this.reply()}>${icon('close', 15)}</button>
      </form>`
  }

  protected override render() {
    const { request, options, label } = this
    if (request) return this.naming(request)
    const subject = label.charAt(0).toLowerCase() + label.slice(1)
    const stepper = (by: 1 | -1) => html`<button type="button" class="key"
      aria-label=${`${by > 0 ? 'Next' : 'Previous'} ${subject}`} aria-description=${this.step(by).label}
      data-tip=${this.step(by).label}
      @click=${() => emit(this, 'choose', this.step(by).id)}>${icon(by > 0 ? 'right' : 'left', 16)}</button>`
    const several = options.length > 1
    const { keys = [], actions = [] } = this
    return html`<div class="unit wide">
        ${several ? stepper(-1) : nothing}
        <div class="display">
          ${options.length ? html`<face-picker .label=${label} .hint=${this.hint} .value=${this.value}
              .placeholder=${this.placeholder} .note=${this.note} .options=${options}></face-picker>`
            : html`<span class="name">${this.placeholder ?? label}</span>`}
          <span class="notice" role="status">${this.notice}</span>
        </div>
        ${several ? stepper(1) : nothing}
      </div>
      ${keys.length || actions.length ? html`<div class="unit">
        ${keys.map(({ id, symbol, label: name, hint }) => html`<button type="button" class="key"
          aria-label=${name} aria-description=${hint ?? nothing} data-tip=${hint ?? name}
          @click=${() => emit(this, 'act', id)}>${symbol ? icon(symbol, 15) : name}</button>`)}
        ${actions.length ? html`<action-menu .label=${`${label} menu`} .actions=${actions}></action-menu>` : nothing}
      </div>` : nothing}`
  }
}
customElements.define('program-bar', ProgramBar)
