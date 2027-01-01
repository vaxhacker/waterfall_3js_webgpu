import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type TemplateResult } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { emit, watchScroll } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { AppPreviewRenderer } from '@waterfallsim/studio/ui/app-preview'
import '@waterfallsim/studio/ui/app-preview'
import styles from './styles/face-picker.css'

export interface FaceChoice<T extends string = string> {
  id: T
  label: string
  diagram?: TemplateResult
  thumbnail?: TemplateResult
  sample?: TemplateResult
  alias?: string
  /** The distinctive part of a long label for the closed field and typeahead. */
  shortLabel?: string
  group?: string
  /** A shortcut to this position in a long list. Browsing leaves the value alone. */
  jump?: string
}

/** A single-select dropdown. Browsing only paints an inert preview. */
export class FacePicker<T extends string = string> extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    label: {},
    setting: {},
    hint: {},
    placeholder: {},
    placeholderImage: { attribute: false },
    note: {},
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
  declare placeholderImage?: TemplateResult
  /** A word about the choice, after its name. */
  declare note?: string
  declare value?: T
  declare options: readonly FaceChoice<T>[]
  declare preview?: AppPreviewRenderer<T>
  declare private active: T | undefined
  declare private expanded: boolean
  private listening: AbortController | undefined
  private typeahead = ''
  private typed = 0
  // Re-anchor a keyboard choice on resize. A wheel, drag or touch gesture
  // owns its own list position until the next keyboard navigation.
  private keepInView = false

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

  private readonly reveal = (first = false) => {
    const list = this.picker.querySelector<HTMLElement>('#list')
    const active = list?.querySelector<HTMLElement>('[role=option][data-active]')
    if (!list || !active) return
    const item = active.getBoundingClientRect(), box = list.getBoundingClientRect()
    if (first || item.top < box.top) list.scrollTop += item.top - box.top
    else if (item.bottom > box.bottom) list.scrollTop += item.bottom - box.bottom
  }

  private readonly place = () => {
    if (!this.expanded) return
    const anchor = this.trigger.getBoundingClientRect()
    const view = window.visualViewport
    const x = view?.offsetLeft ?? 0
    const y = view?.offsetTop ?? 0
    const width = view?.width ?? window.innerWidth
    const height = view?.height ?? window.innerHeight
    if (!anchor.width || anchor.bottom <= y || anchor.top >= y + height ||
        anchor.right <= x || anchor.left >= x + width) {
      this.dismiss()
      return
    }
    // Leave the trigger accessible, even when a full list won't fit on either side.
    const menu = this.picker
    const compact = this.hasAttribute('compact')
    const gap = compact ? 2 : 5
    if (compact) menu.style.setProperty('--trigger-width', `${anchor.width}px`)
    const below = y + height - anchor.bottom - gap - 6
    const above = anchor.top - y - gap - 6
    // The list and its picture share the visual viewport, including at pinch zoom.
    menu.toggleAttribute('data-stack', width < 596 && (height >= 360 || width <= 380 || this.hasAttribute('frames')))
    menu.toggleAttribute('data-short', height < 303)
    menu.style.maxWidth = `${width - 12}px`
    menu.style.maxHeight = `${Math.min(height - 12, Math.max(above, below, 80))}px`
    const box = menu.getBoundingClientRect()
    const top = below >= box.height ? anchor.bottom + gap : anchor.top - box.height - gap
    // Align the other edge instead of sliding a narrow field's menu against the screen.
    const rightLimit = x + width - box.width - 6
    const left = compact && anchor.left > rightLimit ? anchor.right - box.width : anchor.left
    menu.style.left = `${Math.max(x + 6, Math.min(left, rightLimit))}px`
    menu.style.top = `${Math.max(y + 6, top)}px`
    if (this.keepInView) this.reveal()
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
    // Only what contains this trigger, never a scroll inside the popover.
    watchScroll(this, this.place, opts.signal)
    if (this.hasAttribute('compact')) {
      // A scrolled instrument can hide the field inside a still-visible window.
      const visibility = new IntersectionObserver(([entry]) => {
        if (!opts.signal.aborted && entry && !entry.isIntersecting) this.dismiss()
      })
      visibility.observe(this.trigger)
      opts.signal.addEventListener('abort', () => visibility.disconnect())
    }
    // Focus can move away without a click, as a jump to a setting does.
    this.addEventListener('focusout', ({ relatedTarget }) => {
      if (relatedTarget && relatedTarget !== this) this.dismiss()
    }, opts)
    const resize = new ResizeObserver(this.place)
    resize.observe(this.trigger)
    resize.observe(this.picker)
    opts.signal.addEventListener('abort', () => resize.disconnect())
    this.browse(Math.max(0, this.options.findIndex((item) => item.id === this.value)), false)
    this.keepInView = true
    this.picker.addEventListener('pointerdown', () => { this.keepInView = false }, opts)
    // Keep wheel gestures on the popup. A passive preview or the gap
    // between panes would otherwise scroll the mixer underneath.
    this.picker.addEventListener('wheel', event => {
      if (event.ctrlKey || !event.deltaY) return
      this.keepInView = false
      const list = this.picker.querySelector<HTMLElement>('#list')
      if (!list || event.composedPath().includes(list)) return
      event.preventDefault()
      event.stopPropagation()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? list.clientHeight : 1
      list.scrollTop += event.deltaY * unit
    }, { ...opts, passive: false })
    void this.updateComplete.then(this.place)
  }

  private dismiss() {
    this.picker.hidePopover()
    this.reset()
  }

  private browse(index: number, reveal = true, first = false) {
    const item = this.options[index]
    if (!item || !this.expanded) return
    this.active = item.id
    this.keepInView = reveal
    if (reveal) void this.updateComplete.then(() => this.reveal(first))
  }

  private toggle(event: MouseEvent) {
    // The native target ties this button to the popover for light dismissal.
    // Keep keyboard and pointer opening on the same initialization path.
    event.preventDefault()
    if (this.expanded) this.dismiss()
    else this.show()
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
        return label.startsWith(this.typeahead) || (opt.alias ?? opt.shortLabel)?.toLowerCase().startsWith(this.typeahead)
      }))
    } else return
    event.preventDefault()
    event.stopPropagation()
  }

  protected override render() {
    // Options can scroll under a stationary pointer during keyboard
    // browsing. Only actual pointer movement may supersede that choice.
    const selected = this.options.find((opt) => opt.id === this.value)
    const image = selected?.thumbnail ?? this.placeholderImage
    const active = this.options.findIndex((opt) => opt.id === this.active)
    return html`
      <button type="button" part="trigger" popovertarget="picker" data-setting=${this.setting ?? nothing}
        aria-description=${this.hint ?? nothing} role="combobox" aria-haspopup="listbox" aria-label=${this.label}
        aria-controls="list" aria-expanded=${!!this.expanded}
        ?data-illustrated=${!!image}
        aria-activedescendant=${active >= 0 ? `choice-${active}` : nothing}
        ?disabled=${!this.options.length}
        @keydown=${inputDispatcher.focused(this.key)} @click=${this.toggle}>
        ${image ?? nothing}<span>${selected?.shortLabel ?? selected?.label ?? this.placeholder ?? this.label}</span>
        ${this.note ? html`<small part="note">${this.note}</small>` : nothing}
        <svg viewBox="0 0 12 8" aria-hidden="true"><path d="m1 1 5 5 5-5"/></svg>
      </button>
      <div id="picker" popover="auto" ?data-illustrated=${this.options.some((opt) => opt.thumbnail)} class=${this.preview ? 'with-preview' : ''}
        @beforetoggle=${(event: ToggleEvent) => {
          if (event.newState === 'closed') this.reset()
        }}>
        ${this.expanded && this.options.some(opt => opt.jump) ? html`
          <div class="jumps" @mousedown=${(e: MouseEvent) => e.preventDefault()}>
            ${this.options.flatMap(({ jump }, i) => jump ? [html`
              <button type="button" tabindex="-1" aria-label=${'Browse ' + jump}
                ?data-active=${this.options[active]?.group === jump}
                @click=${() => this.browse(i, true, true)}>${jump}</button>`] : [])}
          </div>` : nothing}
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
