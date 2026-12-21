import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit } from './events'
import { foundation } from './foundation'
import type { AppPreviewRenderer } from './app-preview'
import './app-preview'
import styles from './styles/face-picker.css'

export interface FaceChoice<T extends string = string> {
  id: T
  label: string
  diagram?: TemplateResult
  thumbnail?: TemplateResult
  sample?: TemplateResult
  alias?: string
  group?: string
}

/** A single-select dropdown. Browsing only paints an inert preview. */
export class FacePicker<T extends string = string> extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    label: {},
    setting: {},
    hint: {},
    placeholder: {},
    value: {},
    options: { attribute: false },
    preview: { attribute: false },
    active: { state: true },
    expanded: { state: true },
  }

  declare label: string
  declare setting?: string
  declare hint?: string
  declare placeholder?: string
  declare value?: T
  declare options: readonly FaceChoice<T>[]
  declare preview?: AppPreviewRenderer<T>
  declare private active: T | undefined
  declare private expanded: boolean
  private listening: AbortController | undefined
  private typeahead = ''
  private typed = 0

  private get picker() {
    return this.renderRoot.querySelector<HTMLElement>('#picker')!
  }
  private get trigger() {
    return this.renderRoot.querySelector<HTMLButtonElement>('button')!
  }

  override disconnectedCallback() {
    this.reset()
    super.disconnectedCallback()
  }

  protected override willUpdate() {
    if (this.expanded && !this.options.some((option) => option.id === this.active)) {
      if (!this.options.length) this.dismiss()
      else
        this.browse(
          Math.max(
            0,
            this.options.findIndex((option) => option.id === this.value),
          ),
        )
    }
  }

  private reset() {
    this.listening?.abort()
    this.listening = undefined
    this.expanded = false
    this.active = undefined
    this.typeahead = ''
  }

  private readonly place = () => {
    const anchor = this.trigger.getBoundingClientRect()
    if (!anchor.width) {
      this.dismiss()
      return
    }
    const view = window.visualViewport
    const x = view?.offsetLeft ?? 0
    const y = view?.offsetTop ?? 0
    const width = view?.width ?? window.innerWidth
    const height = view?.height ?? window.innerHeight
    const menu = this.picker
    const maxX = x + width - menu.offsetWidth - 6
    const maxY = y + height - menu.offsetHeight - 6
    const below = anchor.bottom + 5
    const above = anchor.top - menu.offsetHeight - 5
    menu.style.left = `${Math.max(x + 6, Math.min(anchor.left, maxX))}px`
    menu.style.top = `${Math.max(y + 6, below <= maxY ? below : above >= y + 6 ? above : maxY)}px`
  }

  /** Search can point to an absent effect without installing it. */
  previewChoice(id: T) {
    const index = this.options.findIndex(item => item.id === id)
    if (index < 0) return false
    this.trigger.focus()
    this.show()
    this.browse(index)
    return true
  }
  private show() {
    if (this.expanded || !this.options.length) return
    this.expanded = true
    this.picker.showPopover()
    this.listening = new AbortController()
    const opts = { signal: this.listening.signal }
    window.addEventListener('resize', this.place, opts)
    window.visualViewport?.addEventListener('resize', this.place, opts)
    window.visualViewport?.addEventListener('scroll', this.place, opts)
    this.browse(
      Math.max(
        0,
        this.options.findIndex((item) => item.id === this.value),
      ),
    )
    void this.updateComplete.then(() => {
      if (this.expanded) this.place()
    })
  }

  private dismiss() {
    this.picker.hidePopover()
    this.reset()
  }

  private browse(index: number, reveal = true) {
    const item = this.options[index]
    if (!item || !this.expanded) return
    this.active = item.id
    if (reveal)
      void this.updateComplete.then(() => {
        this.renderRoot.querySelector(`#choice-${index}`)?.scrollIntoView({ block: 'nearest' })
      })
  }

  private pick(id: T | undefined) {
    if (!this.expanded || !this.options.some((opt) => opt.id === id)) return
    this.dismiss()
    this.trigger.focus({ preventScroll: true })
    emit(this, 'choose', id)
  }

  private key(event: KeyboardEvent) {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const { key } = event
    if (key === 'Tab') {
      if (this.expanded) this.dismiss()
      return
    }
    if (key === 'Escape' && !this.expanded) return
    const index = this.options.findIndex((opt) => opt.id === this.active)
    const last = this.options.length - 1
    if (key === 'Escape') this.dismiss()
    else if (key === 'Enter' || key === ' ') {
      if (this.expanded) this.pick(this.active)
      else this.show()
    } else if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) {
      if (!this.expanded) this.show()
      else if (key === 'ArrowUp') this.browse(Math.max(0, index - 1))
      else if (key === 'ArrowDown') this.browse(Math.min(last, index + 1))
      if (key === 'Home' || key === 'End') this.browse(key === 'Home' ? 0 : last)
    } else if (key.length === 1) {
      const now = performance.now()
      this.typeahead = (now - this.typed < 600 ? this.typeahead : '') + key.toLowerCase()
      this.typed = now
      this.show()
      this.browse(this.options.findIndex((opt) => {
        const label = opt.label.toLowerCase()
        return label.startsWith(this.typeahead) || opt.alias?.toLowerCase().startsWith(this.typeahead)
      }))
    } else return
    event.preventDefault()
    event.stopPropagation()
  }

  protected override render() {
    // Options can scroll under a stationary pointer during keyboard
    // browsing. Only actual pointer movement may supersede that choice.
    const selected = this.options.find((opt) => opt.id === this.value)
    const active = this.options.findIndex((opt) => opt.id === this.active)
    return html`
      <button type="button" part="trigger" data-setting=${this.setting ?? nothing}
        aria-description=${this.hint ?? nothing} role="combobox" aria-haspopup="listbox" aria-label=${this.label}
        aria-controls="list" aria-expanded=${!!this.expanded}
        ?data-illustrated=${!!selected?.thumbnail}
        aria-activedescendant=${active >= 0 ? `choice-${active}` : nothing}
        ?disabled=${!this.options.length}
        @keydown=${this.key} @click=${() => (this.expanded ? this.dismiss() : this.show())}>
        ${selected?.thumbnail ?? nothing}<span>${selected?.label ?? this.placeholder ?? this.label}</span>
        <svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5"/></svg>
      </button>
      <div id="picker" popover="auto" ?data-illustrated=${!!selected?.thumbnail} class=${this.preview ? 'with-preview' : ''}
        @beforetoggle=${(event: ToggleEvent) => {
          if (event.newState === 'closed') this.reset()
        }}>
        <div role="listbox" id="list" aria-label=${this.label} @mousedown=${(e: MouseEvent) => e.preventDefault()}>
          ${
            this.expanded
              ? repeat(
                  this.options,
                  (opt) => opt.id,
                  (opt, i) => html`
            ${opt.group && opt.group !== this.options[i - 1]?.group ? html`<div class="group" role="presentation">${opt.group}</div>` : nothing}
            <div id=${`choice-${i}`} role="option" aria-label=${opt.label} aria-selected=${opt.id === this.value}
              ?data-active=${opt.id === this.active} data-id=${opt.id}
              @pointermove=${(evt: PointerEvent) => {
                if (evt.pointerType !== 'touch' && this.active !== opt.id) this.browse(i, false)
              }}
              @click=${() => this.pick(opt.id)}>
              ${opt.diagram ?? nothing}<span>${opt.label}</span>${opt.sample ?? nothing}
            </div>`,
                )
              : nothing
          }
        </div>
        ${
          this.preview && this.expanded && this.active
            ? html`
          <app-preview passive aria-hidden="true" .app=${this.active} .preview=${this.preview}></app-preview>`
            : nothing
        }
      </div>`
  }
}
customElements.define('face-picker', FacePicker)
