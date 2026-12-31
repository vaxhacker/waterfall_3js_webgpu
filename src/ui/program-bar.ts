import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import type { Action } from '@waterfallsim/studio/ui/action-menu'
import '@waterfallsim/studio/ui/action-menu'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import type { FaceChoice, FacePicker } from '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/face-picker'
import { controlStyles } from '@waterfallsim/studio/ui/control-styles'
import { icon } from '@waterfallsim/studio/ui/icons'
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
 * at either end to step through it, and one menu holds everything else.
 * Reports `choose` and `act` with an id. */
export class ProgramBar extends LitElement {
  static override styles = [...controlStyles, styles]
  static override properties = {
    label: {},
    hint: {},
    value: {},
    placeholder: {},
    note: {},
    notice: {},
    options: { attribute: false },
    actions: { attribute: false },
    relative: { type: Boolean, reflect: true },
    request: { state: true },
    draft: { state: true },
  }
  /** Names the list. The keys beside it take their names from it. */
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
  declare actions?: readonly Action[]
  /** The owner knows what comes next. The keys stay for a list of one, and
   * report `step-program` with -1 or 1 in place of `choose`. */
  declare relative?: boolean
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
    return options[at < 0 && by < 0 ? options.length - 1 : (at + by + options.length) % options.length]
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
          @keydown=${inputDispatcher.focused((event: KeyboardEvent) => {
            if (event.key !== 'Escape') return
            event.preventDefault()
            event.stopPropagation()
            this.reply()
          })}/>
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
      aria-label=${`${by > 0 ? 'Next' : 'Previous'} ${subject}`} aria-description=${this.step(by)?.label ?? nothing}
      data-tip=${this.step(by)?.label ?? nothing}
      @click=${() => this.relative ? emit(this, 'step-program', by) : emit(this, 'choose', this.step(by)?.id)}>${icon(by > 0 ? 'right' : 'left', 16)}</button>`
    const several = options.length > 1 || this.relative
    const { actions = [] } = this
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
      ${actions.length ? html`<div class="unit"><action-menu .label=${`${label} menu`} .actions=${actions}></action-menu></div>` : nothing}`
  }
}
customElements.define('program-bar', ProgramBar)
