import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing } from 'lit'
import { controlStyles, labelStyles, sameLook, wallpapers, type MacroLook } from '@waterfallsim/studio/scene/macro-look'
import { automaticScheme, matchingScheme, schemes } from '@waterfallsim/studio/scene/macro-schemes'
import { emit, focusWindow } from '@waterfallsim/studio/ui/events'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import '@waterfallsim/studio/ui/face-picker'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { nameList, sampleWidth } from '@waterfallsim/studio/ui/look-sample'
import { titleStripes } from '@waterfallsim/studio/ui/title-stripes'
import styles from './styles/macro-look-picker.css'

/** Room to stand beside the panel instead of over it. */
const beside = 340

/** Chooses what a scene's Macros panel is made of. A choice changes the panel
 * at once and leaves this open, so looks can be compared on the panel itself.
 * It has no button of its own: call `show` with the one that was pressed. */
export class MacroLookPicker extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    look: { attribute: false },
    scene: {},
    names: nameList,
    open: { state: true },
  }
  /** The saved choice. Without one, the scene picks for itself. */
  declare look?: MacroLook | undefined
  declare scene?: string | undefined
  /** A macro name from each group, to write on the samples. */
  declare names: readonly string[]
  declare private open?: boolean
  private watching: AbortController | undefined
  private opener: HTMLElement | undefined
  private readonly stripes = titleStripes(this)

  constructor() {
    super()
    // Escape closes this sheet. Left alone, it would go on to close the window.
    this.addEventListener('keydown', inputDispatcher.focused(event => {
      if (event.key !== 'Escape' || !this.open) return
      event.preventDefault()
      event.stopPropagation()
      this.sheet.hidePopover()
    }))
  }
  show(opener: HTMLElement) {
    this.opener = opener
    this.sheet.showPopover()
  }
  private get sheet() {
    return this.renderRoot.querySelector<HTMLElement>('#sheet')!
  }
  override disconnectedCallback() {
    this.closed()
    super.disconnectedCallback()
  }
  /** Hand the focus back, unless a press outside has already moved it. */
  private closing() {
    if (this.opener && this.sheet.contains(this.shadowRoot!.activeElement)) focusWindow(this.opener)
    this.closed()
  }
  private closed() {
    this.watching?.abort()
    this.watching = undefined
    this.open = false
  }

  private readonly place = () => {
    const { sheet } = this
    const root = this.getRootNode()
    const panel = (root instanceof ShadowRoot ? root.host : this).getBoundingClientRect()
    const wide = window.innerWidth, high = window.innerHeight
    const left = panel.left - 34, right = wide - panel.right - 34
    const side = Math.max(left, right) >= beside
    const width = Math.min(526, side ? Math.max(left, right) : wide - 12)
    sheet.style.width = `${width}px`
    sheet.style.maxHeight = `${side ? high - 16 : Math.round(high * 0.62)}px`
    // Two tiles in a row or more, each drawn as wide as its column. The grid
    // has 10px of padding at either side, and a tile has 4px.
    const grid = sheet.querySelector<HTMLElement>('.grid')
    if (grid) {
      const room = grid.clientWidth - 20
      const columns = Math.max(2, Math.floor(room / 146))
      grid.style.setProperty('--columns', String(columns))
      grid.style.setProperty('--tile', String((room / columns - 8) / sampleWidth))
    }
    const { height } = sheet.getBoundingClientRect()
    sheet.style.left = `${side ? (right >= left ? panel.right + 24 : panel.left - 24 - width)
      : Math.max(6, Math.min(wide - width - 6, panel.left - 15))}px`
    sheet.style.top = `${side ? Math.max(8, Math.min(panel.top - 60, high - height - 8)) : high - height - 6}px`
  }
  /** Fill the sheet just before it shows, so its first frame is complete. */
  private opening() {
    this.open = true
    this.watching = new AbortController()
    const { signal } = this.watching
    // The samples draw themselves one after another, and the sheet grows.
    const size = new ResizeObserver(this.place)
    size.observe(this.sheet)
    signal.addEventListener('abort', () => size.disconnect())
    window.addEventListener('resize', this.place, { signal })
  }
  /** Only a sheet that is showing can take the focus. */
  private async opened() {
    await this.updateComplete
    const tile = this.open && this.renderRoot.querySelector<HTMLElement>('[role=option][tabindex="0"]')
    if (!tile) return
    focusWindow(tile)
    tile.scrollIntoView({ block: 'nearest' })
  }

  private choose(look: MacroLook | undefined) {
    const now = this.look
    if (look && now ? sameLook(look, now) : look === now) return
    emit(this, 'tune', {
      macroLook: look && { wallpaper: look.wallpaper, control: look.control, label: look.label },
    })
  }

  /** Arrow keys walk the grid as it is laid out. Choosing is a separate act. */
  private walk(event: KeyboardEvent) {
    const tiles = [...this.renderRoot.querySelectorAll<HTMLElement>('[role=option]')]
    const at = tiles.indexOf(event.target as HTMLElement)
    if (at < 0) return
    const row = tiles.filter(tile => tile.offsetTop === tiles[0]!.offsetTop).length
    const to = {
      ArrowLeft: at - 1, ArrowRight: at + 1, ArrowUp: at - row, ArrowDown: at + row, Home: 0, End: tiles.length - 1,
    }[event.key]
    if (to === undefined) return
    event.preventDefault()
    event.stopPropagation()
    tiles[to]?.focus()
  }

  private tile(name: string, look: MacroLook, choice: MacroLook | undefined, chosen: boolean, note: string, reachable: boolean) {
    return html`<button type="button" role="option" aria-selected=${chosen} tabindex=${reachable ? 0 : -1}
      aria-label=${choice ? name : `Automatic · ${name}`} aria-description=${note} @click=${() => this.choose(choice)}>
      <look-sample .look=${look} .names=${this.names} .roll=${this.scene}></look-sample>
      <span>${choice ? name : html`Automatic <small>${name}</small>`}</span>
    </button>`
  }

  private mix<K extends keyof MacroLook>(part: K, label: string, options: readonly MacroLook[K][], now: MacroLook) {
    const choices: FaceChoice<MacroLook[K]>[] = options.map(id => ({
      id, label: id,
      diagram: html`<look-sample only=${part} .look=${{ ...now, [part]: id }} .names=${this.names} .roll=${this.scene}></look-sample>`,
    }))
    return html`<label><span>${label}</span><face-picker .label=${label} .value=${now[part]}
      .options=${choices as FaceChoice[]}
      @choose=${(event: Event) => this.choose({ ...now, [part]: (event as CustomEvent<MacroLook[K]>).detail })}></face-picker></label>`
  }

  protected override render() {
    const { look, scene } = this
    const automatic = automaticScheme(scene)
    const now = look ?? automatic
    const match = look && matchingScheme(look)
    const name = look ? match?.name ?? 'Custom' : automatic.name
    return html`<div class="glass" id="sheet" popover="auto" role="dialog" aria-label="Look of this panel" aria-describedby="chosen"
        @beforetoggle=${(event: ToggleEvent) => {
          // The menus inside are popovers of their own.
          if (event.target !== event.currentTarget) return
          // Closing cannot wait for the toggle event. That comes some time
          // after the sheet has gone, or never when it is opened again.
          if (event.newState === 'open') this.opening()
          else this.closing()
        }}
        @toggle=${(event: ToggleEvent) => {
          if (event.target === event.currentTarget && event.newState === 'open') void this.opened()
        }}>
        ${this.open ? html`<header>
            <h2 class="handle" ${this.stripes}><span class="grip" aria-hidden="true"></span>Panel look<small id="chosen">${look ? name : `Automatic · ${name}`}</small></h2>
            <button type="button" class="square" aria-label="Close panel look" @click=${() => this.sheet.hidePopover()}>${icon('close', 17)}</button>
          </header>
          <div class="grid" id="content" role="listbox" aria-label="Looks" @keydown=${inputDispatcher.focused(this.walk)}>
            ${this.tile(automatic.name, automatic, undefined, !look, 'The look this scene picks for itself.', !look || !match)}
            ${schemes.map(scheme => this.tile(scheme.name, scheme, scheme, scheme === match, scheme.note, scheme === match))}
          </div>
          <footer>
            ${this.mix('wallpaper', 'Wallpaper', wallpapers, now)}
            ${this.mix('control', 'Controls', controlStyles, now)}
            ${this.mix('label', 'Labels', labelStyles, now)}
          </footer>` : nothing}
      </div>`
  }
}
customElements.define('macro-look-picker', MacroLookPicker)
