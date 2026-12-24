import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { ScopeReader } from '../gpu/color-scope'
import type { Settings } from '../sim/settings'
import type { AppId } from './app-directory'
import './app-finder'
import type { AppFinder, AppLook } from './app-finder'
import type { AppPreviewRenderer } from './app-preview'
import './app-showcase'
import { emit } from './events'
import { foundation } from './foundation'
import { icon } from './icons'
import type { MenuAudio } from './menu-meters'
import looks from './styles/app-menu-looks.css'
import styles from './styles/instrument-menu.css'
import { launcherFinish } from './waterfall-orb'

const studios = ['color', 'timeline', 'mixer', 'input'] as const
const studioKeys = studios.map((id) => `${id}Open` as const)

/** The Apps button and its menu: a finder on the left, a preview on the right.
 * The launcher owns navigation only. All sound state belongs to the deck. */
export class InstrumentMenu extends LitElement {
  static override properties = {
    open: { attribute: false },
    settings: { attribute: false },
    audio: { attribute: false },
    scope: { attribute: false },
    colorOpen: { type: Boolean },
    timelineOpen: { type: Boolean },
    mixerOpen: { type: Boolean },
    inputOpen: { type: Boolean },
    preview: { attribute: false },
    expanded: { type: Boolean, reflect: true },
    look: { state: true },
    query: { state: true },
    roomy: { state: true },
  }
  static override styles = [...foundation, styles, looks]
  declare settings?: Settings
  declare audio?: MenuAudio
  declare scope?: ScopeReader
  declare colorOpen?: boolean
  declare timelineOpen?: boolean
  declare mixerOpen?: boolean
  declare inputOpen?: boolean
  declare open?: ReadonlySet<AppId>
  declare preview?: AppPreviewRenderer
  declare private expanded: boolean
  /** Kept between visits, so the menu opens on the last app it showed. */
  declare private look: AppLook | undefined
  /** The last one with something in it. A search that finds nothing has none. */
  private last: AppLook = { app: 'designer' }
  declare private query: string
  declare private roomy: boolean
  private opened: ReadonlySet<AppId> = new Set()
  private readonly canPreview = matchMedia('(hover: hover) and (min-height: 411px) and (min-width: 700px)')

  constructor() {
    super()
    this.expanded = false
    this.look = this.last
    this.query = ''
    this.roomy = this.canPreview.matches
  }
  protected override shouldUpdate(changes: PropertyValues) {
    if (changes.size !== 1 || !changes.has('settings')) return true
    const before = changes.get('settings') as Settings | undefined
    return this.expanded || before?.theme !== this.settings?.theme
  }
  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('open') || studioKeys.some((key) => changes.has(key)))
      this.opened = new Set([...this.open ?? [], ...studios.filter((id) => this[`${id}Open`])])
  }
  private get drawer() {
    return this.renderRoot.querySelector<HTMLElement>('#launcher')!
  }
  private get trigger() {
    return this.renderRoot.querySelector<HTMLButtonElement>('.trigger')!
  }
  private get finder() {
    return this.renderRoot.querySelector<AppFinder>('app-finder')
  }
  override focus(options?: FocusOptions) {
    this.trigger.focus(options)
  }
  private listen(enabled: boolean) {
    const method = enabled ? 'addEventListener' : 'removeEventListener'
    window[method]('resize', this.place)
    window.visualViewport?.[method]('resize', this.place)
    window.visualViewport?.[method]('scroll', this.place)
  }
  override disconnectedCallback() {
    this.listen(false)
    this.expanded = false
    super.disconnectedCallback()
  }
  private place = () => {
    const button = this.trigger.getBoundingClientRect()
    if (!button.width) {
      this.drawer.hidePopover()
      return
    }
    const view = window.visualViewport
    const width = view?.width ?? window.innerWidth
    const height = view?.height ?? window.innerHeight
    const left = view?.offsetLeft ?? 0
    const top = view?.offsetTop ?? 0
    const style = this.drawer.style
    // The mobile launcher may be low in the controls sheet. Fill the
    // visual viewport when a keyboard or landscape orientation leaves no room.
    const y = height - (button.bottom - top) > 300 ? Math.max(top + 8, button.bottom + 8) : top + 8
    const room = Math.max(95, top + height - y - 9)
    this.roomy = !!this.preview && this.canPreview.matches
    // The preview keeps the shape of a typical face at every size.
    const w = Math.min(this.roomy ? 400 + Math.min(920, Math.max(300, (Math.min(room, 900) - 190) * 1.27)) : 460, width - 16)
    style.width = `${w}px`
    style.left = `${Math.max(left + 8, Math.min(left + width - w - 8, button.right - w))}px`
    style.top = `${y}px`
    style.setProperty('--room', `${room}px`)
  }
  private async show(event?: MouseEvent) {
    if (this.drawer.matches(':popover-open')) {
      this.dismiss()
      return
    }
    this.query = ''
    this.look ??= this.last
    this.expanded = true
    this.drawer.showPopover()
    this.place()
    this.listen(true)
    await this.updateComplete
    // Tapping the orb must not summon the phone keyboard. Keyboard users
    // can type straight away, including on a tablet.
    const touch = event?.detail && matchMedia('(hover: none) and (pointer: coarse)').matches
    ;(touch ? this.drawer : this.finder)?.focus({ preventScroll: true })
  }
  private toggle(e: ToggleEvent) {
    if (e.newState === 'closed' && !this.drawer.matches(':popover-open')) {
      this.expanded = false
      this.listen(false)
    }
  }
  private dismiss() {
    this.drawer.hidePopover()
    this.expanded = false
    this.listen(false)
    this.focus({ preventScroll: true })
  }
  private choose(event: CustomEvent<AppId>) {
    event.stopPropagation()
    this.dismiss()
    emit(this, 'open-instrument', event.detail)
  }
  private key(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.isComposing || e.key !== 'Escape') return
    e.preventDefault()
    if (!this.finder?.back()) this.dismiss()
  }
  private directory() {
    // The bar, the strip and the key list belong to the desktops that have
    // them. app-menu-looks.css decides which to show.
    return html`
      <header class="cap"><button type="button" class="box" aria-label="Close Apps" title="Close" tabindex="-1"
        @click=${this.dismiss}>${icon('close', 14)}</button><b>Apps</b></header>
      <div class="side" aria-hidden="true"><b>Waterfall</b><span>Sim</span></div>
      <app-finder .settings=${this.settings} .audio=${this.audio} .scope=${this.scope} .opened=${this.opened} .look=${this.look}
        @app-query=${(e: CustomEvent<string>) => { this.query = e.detail }}></app-finder>
      ${this.roomy ? html`<app-showcase .look=${this.look} .preview=${this.preview} .query=${this.query}
        @pointerenter=${() => this.finder?.settle()}
        @keyword=${(e: CustomEvent<string>) => {
          this.finder?.toggleKeyword(e.detail)
          this.finder?.focus({ preventScroll: true })
        }}></app-showcase>` : nothing}
      <footer class="foot" aria-hidden="true"><span><kbd>↑↓</kbd> Look</span><span><kbd>←→</kbd> Fold</span><span><kbd>Enter</kbd>
        Open</span><span><kbd>Alt+S</kbd> Star</span><span><kbd>Esc</kbd> Close</span></footer>`
  }
  protected override render() {
    const finish = launcherFinish(this.settings?.theme ?? '')
    return html`<button class="trigger" data-finish=${finish} type="button" aria-haspopup="dialog" aria-expanded=${this.expanded}
        aria-controls="launcher" aria-label="Apps" title="Apps · Open an app or bring its window forward" popovertarget="launcher"
        @click=${(e: MouseEvent) => {
          e.preventDefault()
          void this.show(e)
        }}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            void this.show()
          }
        }}>
        <waterfall-orb finish=${finish} aria-hidden="true" ?flow=${this.expanded}></waterfall-orb>
      </button>
      <div class="glass" id="launcher" popover="auto" role="dialog" aria-label="Apps" tabindex="-1" ?data-roomy=${this.roomy}
          @toggle=${this.toggle} @keydown=${this.key} @open-app=${this.choose}
          @app-look=${(e: CustomEvent<AppLook | undefined>) => {
            this.look = e.detail
            this.last = e.detail ?? this.last
          }}>
        ${this.expanded ? this.directory() : nothing}
      </div>`
  }
}
customElements.define('instrument-menu', InstrumentMenu)
