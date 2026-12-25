import { html, LitElement, nothing } from 'lit'
import {
  copyVideoTransition, defaultVideoTransition, readVideoTransition, switcherFor,
  videoMoves, videoWipes, type Switcher, type VideoName, type VideoTransition,
} from '../sim/switcher'
import { emit, focusWindow } from './events'
import { foundation } from './foundation'
import { requiredElements } from './required-element'
import { switchMark } from './switcher-marks'
import { videoDiagram } from './video-diagram'
import { videoFields } from './video-fields'
import styles from './styles/video-transition.css'

const banks = { Wipes: videoWipes, Moves: videoMoves }
type Bank = keyof typeof banks
const bankOf = (name: VideoName): Bank => videoMoves.some(n => name === n) ? 'Moves' : 'Wipes'

/** Both A/B and a tour cue supply a destination and receive a single edited
 * copy. No live commands, armed timers or running scene references go back.
 *
 * @fires video-change the confirmed VideoTransition
 */
export class VideoTransitionPicker extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    recipe: { attribute: false }, live: { attribute: false }, label: {}, action: {},
    owner: { attribute: false }, destination: { attribute: false }, compact: { type: Boolean },
    draft: { state: true }, bank: { state: true }, position: { state: true }, warning: { state: true },
  }
  declare recipe?: VideoTransition | undefined
  declare live?: Switcher | (() => Switcher | undefined) | undefined
  declare label?: string
  declare action?: string
  declare owner?: unknown
  declare destination?: unknown
  declare compact?: boolean
  declare private draft?: VideoTransition | undefined
  declare private bank: Bank
  declare private position: number
  declare private warning: string
  private start: { from: unknown, to: unknown, label: string | undefined, look: string } | undefined
  private opener: HTMLElement | undefined
  private watches: AbortController | undefined

  private get sheet() { return requiredElements(this.renderRoot)('#sheet') }
  private get changed() {
    const saved = this.start
    return saved && (this.owner !== saved.from || this.destination !== saved.to ||
      saved.label !== this.label || saved.look !== JSON.stringify(this.recipe))
  }
  async open(opener?: HTMLElement) {
    this.opener = opener ?? this.renderRoot.querySelector<HTMLElement>('.edit') ?? undefined
    this.start = { from: this.owner, to: this.destination, label: this.label, look: JSON.stringify(this.recipe) }
    this.warning = ''
    this.position = 50
    this.select(this.recipe ?? defaultVideoTransition)
    await this.updateComplete
    if (!this.isConnected || !this.start) return
    this.watches?.abort()
    this.watches = new AbortController()
    const { signal } = this.watches
    const size = new ResizeObserver(this.place)
    size.observe(this.sheet)
    signal.addEventListener('abort', () => size.disconnect())
    window.addEventListener('resize', this.place, { signal })
    window.visualViewport?.addEventListener('resize', this.place, { signal })
    this.sheet.showPopover()
    this.place()
    const tile = this.renderRoot.querySelector<HTMLButtonElement>('.grid [aria-pressed=true]')
    if (tile) {
      focusWindow(tile)
      tile.scrollIntoView({ block: 'nearest' })
    }
  }
  private readonly place = () => {
    const frame = this.opener?.getBoundingClientRect()
    const wide = window.visualViewport?.width ?? window.innerWidth
    const high = window.visualViewport?.height ?? window.innerHeight
    if (!frame || !this.start) return
    // Prefer the edge of the whole A/B settings panel over its narrower
    // select. Leave the live fader and Stop exposed when there is room.
    const root = this.getRootNode()
    const panel = root instanceof ShadowRoot ? root.host.closest('aside') : undefined
    const anchor = panel?.getBoundingClientRect() ?? frame
    const left = anchor.left - 16, right = wide - anchor.right - 16
    const beside = Math.max(left, right) >= 350
    const width = Math.min(526, beside ? Math.max(left, right) : wide - 12)
    const sheet = this.sheet
    sheet.style.width = width + 'px'
    const rail = panel?.parentElement?.getBoundingClientRect()
    const bottom = rail && rail.top > 245 ? rail.top-6 : high-6
    const space = beside ? bottom - 10 : Math.min(bottom-6, Math.max(240, high*.62))
    sheet.style.maxHeight = space + 'px'
    sheet.style.left = (beside ? (left > right ? anchor.left-width-8 : anchor.right+8) : (wide-width)/2) + 'px'
    const y = beside ? Math.min(frame.top-80, bottom-2-sheet.offsetHeight) : bottom-sheet.offsetHeight
    sheet.style.top = Math.max(6, y) + 'px'
  }
  override disconnectedCallback() {
    this.clean()
    super.disconnectedCallback()
  }
  private clean() {
    this.watches?.abort()
    this.watches = this.start = undefined
    this.opener = undefined
    this.draft = undefined
  }
  private dismiss() {
    const opener = this.opener
    this.sheet.hidePopover()
    if (opener?.isConnected) focusWindow(opener)
  }
  private apply() {
    if (!this.draft || this.changed) return
    const recipe = readVideoTransition(this.draft)
    this.dismiss()
    emit(this, 'video-change', recipe)
  }
  private select(look: VideoTransition) {
    this.draft = { ...look }
    this.bank = bankOf(look.name)
    this.warning = ''
  }
  private copy() {
    const live = typeof this.live === 'function' ? this.live() : this.live
    const value = live && copyVideoTransition(live)
    if (value) this.select(value)
    else this.warning = 'Choose a live wipe or move first.'
  }
  private key(e: KeyboardEvent) {
    e.stopPropagation()
    if (e.key === 'Escape') {
      e.preventDefault()
      this.dismiss()
      return
    }
    const tiles = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.grid button')]
    const at = tiles.findIndex(el => el === e.target)
    if (at < 0) return
    const cols = tiles.filter(el => el.offsetTop === tiles[0]?.offsetTop).length
    const goal = { ArrowLeft: at-1, ArrowRight: at+1, ArrowUp: at-cols, ArrowDown: at+cols,
      Home: 0, End: tiles.length-1 }[e.key]
    if (goal === undefined) return
    e.preventDefault()
    tiles[goal]?.focus()
  }
  private contents(draft: VideoTransition) {
    const names = banks[this.bank]
    const currentBank = this.bank === bankOf(draft.name)
    return html`<header>
        <h2>Video transition</h2>
        <span>${this.start?.label}</span>
      </header>
      <div class="body">
        <div class="banks" role="group" aria-label="Video styles">
          ${(['Wipes', 'Moves'] as const).map(bank => html`<button type="button" aria-pressed=${bank === this.bank}
            @click=${() => { this.bank = bank }}>${bank}</button>`)}
          ${this.live ? html`<button type="button" class="copy" @click=${this.copy}>Copy from live</button>` : nothing}
        </div>
        <div class="grid" role="group" aria-label=${this.bank}>
          ${names.map((name, i) => html`<button type="button" aria-pressed=${name === draft.name}
            tabindex=${(currentBank ? name === draft.name : !i) ? 0 : -1}
            @click=${() => this.select(copyVideoTransition({ ...switcherFor(draft), name }) ?? { name })}>
            ${switchMark(name)}<span>${name}</span></button>`)}
        </div>
        <div class="preview">
          ${videoDiagram(draft, this.position)}
          <label><strong>${draft.name}</strong>Illustration · ${this.position}%
            <input type="range" min="0" max="100" aria-label="Scrub illustration"
              .value=${String(this.position)} @input=${(e: Event) => { this.position = (e.target as HTMLInputElement).valueAsNumber }} />
          </label>
        </div>
        <div class="trim">${videoFields(switcherFor(draft), (key, value) => { this.draft = { ...draft, [key]: value } })}</div>
        ${this.warning ? html`<p role="status">${this.warning}</p>` : nothing}
      </div>
      <footer>
        ${this.changed ? html`<span role="alert">Destination changed. Reopen to edit.</span>` : nothing}
        <slot name="transport"></slot>
        <button type="button" @click=${this.dismiss}>Cancel</button>
        <button class="apply" type="button" ?disabled=${!!this.changed} @click=${this.apply}>${this.action ?? 'Apply'}</button>
      </footer>`
  }
  protected override render() {
    return html`${this.compact ? nothing : html`<button type="button" class="edit" aria-haspopup="dialog" aria-expanded=${!!this.start}
        @click=${() => this.open()}>${this.recipe ? html`${switchMark(this.recipe.name)}${this.recipe.name} · Edit` : 'Video transition…'}</button>`}
      <div id="sheet" popover="auto" role="dialog" aria-label=${'Video transition · ' + (this.label ?? '')}
        @keydown=${this.key} @beforetoggle=${(event: ToggleEvent) => { if (event.newState === 'closed') this.clean() }}>
        ${this.draft ? this.contents(this.draft) : nothing}
      </div>`
  }
}
customElements.define('video-transition', VideoTransitionPicker)
