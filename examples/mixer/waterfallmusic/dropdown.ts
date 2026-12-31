import { css, html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { emit, watchScroll } from '@waterfallsim/studio/ui/events'

/** A live level from 0 to 1, one value for mono or two for stereo.
 * Undefined means there is nothing to measure. The row then shows no meter. */
export type DropLevel = () => readonly number[] | undefined

export interface DropRow {
  readonly id: string
  readonly label: string
  /** Rows of one group stand together. A thin line parts it from the next. */
  readonly group?: string | undefined
  /** Dimmer text after the label. */
  readonly detail?: string | undefined
  /** Marked as chosen apart from `value`, for a list with several connections.
   * Choosing it again is up to the host. */
  readonly on?: boolean | undefined
  /** Nothing in it yet. It is drawn faintly and can still be chosen. */
  readonly empty?: boolean | undefined
  /** Why this cannot be chosen. */
  readonly blocked?: string | undefined
  readonly level?: DropLevel | undefined
}

type Meter = HTMLElement & { read?: DropLevel; shown?: number[] }

const gap = 6
// Fast enough to follow a hit and slow enough to read: full scale in half a second.
const fall = 0.08

/** The transport stays in reach, so no menu covers it. */
function dockTop(from: Element) {
  let top = Infinity
  let root = from.getRootNode()
  while (root instanceof ShadowRoot || root instanceof Document) {
    const dock = root.querySelector('music-dock')?.getBoundingClientRect()
    if (dock?.height) top = Math.min(top, dock.top)
    if (root instanceof Document) break
    root = root.host.getRootNode()
  }
  return top
}

/** A flat, compact drop-down for the mixers. Rows can carry a live meter.
 * It holds no state of its own: `drop-choose` brings the id of the picked row.
 * Colours come from --drop-* variables. */
export class MusicDropdown extends LitElement {
  static override properties = {
    label: {},
    text: {},
    hint: {},
    value: {},
    more: { type: Number },
    open: { state: true },
  }
  /** The accessible name, such as MIDI channel 1 MIDI From. */
  declare label: string
  /** The current choice in full. A narrow field shortens it. */
  declare text: string
  declare hint?: string | undefined
  declare value: string
  /** How many further choices are on, shown as +1. */
  declare more?: number
  declare private open: boolean

  /** Called only while the menu is open, so a closed strip builds no list. */
  set rows(read: () => readonly DropRow[]) {
    this.read = read
    if (this.open) this.requestUpdate()
  }
  private read: () => readonly DropRow[] = () => []
  private watching: AbortController | undefined
  private typed = ''
  private typedAt = 0

  constructor() {
    super()
    this.open = false
  }

  static override styles = css`
    :host { display: block; min-width: 0; font: 500 12px/1.2 system-ui, sans-serif; }
    .field {
      display: flex;
      align-items: center;
      gap: 3px;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      min-height: 24px;
      padding: 1px 4px 1px 5px;
      color: var(--drop-ink, #e2e9ea);
      background: var(--drop-field, #1b2124);
      border: 1px solid var(--drop-line, #0c1012);
      border-radius: 2px;
      box-shadow: none;
      font: inherit;
      text-align: start;
      cursor: pointer;
    }
    .field span {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .field small { font: inherit; color: var(--drop-lit, #7ce6cd); }
    .field svg { flex: none; width: 7px; fill: currentColor; opacity: .75; }
    .field:hover { background: var(--drop-field-over, #262e32); }
    .field[aria-expanded='true'] { border-color: var(--drop-lit, #7ce6cd); }
    .field:focus-visible { outline: 2px solid var(--drop-focus, #ffd791); outline-offset: 1px; }

    #menu {
      position: fixed;
      inset: auto;
      box-sizing: border-box;
      width: max-content;
      min-width: 132px;
      max-width: min(320px, 100dvw - 12px);
      margin: 0;
      padding: 3px 0;
      overflow: hidden auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
      color: var(--drop-menu-ink, #e2e9ea);
      background: var(--drop-menu, #2b3235);
      border: 1px solid var(--drop-line, #0c1012);
      border-radius: 2px;
      box-shadow: 0 6px 18px #0009;
    }
    [role='group'] + [role='group'] {
      margin-top: 3px;
      padding-top: 3px;
      border-top: 1px solid var(--drop-rule, #ffffff24);
    }
    [role='option'] {
      display: flex;
      align-items: center;
      gap: 6px;
      box-sizing: border-box;
      min-height: 24px;
      padding: 2px 8px 2px 10px;
      cursor: default;
    }
    [role='option'] > span { flex: 1; overflow-wrap: anywhere; }
    [role='option'] small { margin-inline-start: 6px; font: inherit; opacity: .65; }
    [data-empty] > span { opacity: .6; }
    [aria-selected='true'] { color: var(--drop-lit, #7ce6cd); }
    [role='option']:focus {
      color: var(--drop-cursor-ink, #0d1f1c);
      background: var(--drop-lit, #7ce6cd);
      outline: none;
    }
    [role='option']:focus > span { opacity: 1; }
    [role='option'] > svg { flex: none; width: 8px; fill: none; stroke: currentColor; stroke-width: 1.6; }
    [aria-disabled='true'] > span { opacity: .38; }
    [aria-disabled='true']:focus { color: inherit; background: #ffffff14; }
    [aria-disabled='true']:focus > span { opacity: .5; }
    em { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
    .meter {
      flex: none;
      width: 30px;
      height: 6px;
      margin-inline-start: 8px;
      background:
        linear-gradient(to right, var(--drop-level, #7ce6cd) var(--a, 0%), transparent var(--a, 0%)) top / 100% 50% no-repeat,
        linear-gradient(to right, var(--drop-level, #7ce6cd) var(--b, 0%), transparent var(--b, 0%)) bottom / 100% 50% no-repeat,
        #0000003d;
    }
    :focus > .meter { --drop-level: #0d1f1c; }
    .meter[hidden] { display: block; visibility: hidden; }
    #menu[data-sheet] { width: calc(100dvw - 12px); max-width: none; font-size: 15px; }
    @media (pointer: coarse) {
      .field { min-height: 32px; }
      [role='option'] { min-height: 44px; padding-inline: 14px; }
      .meter { width: 56px; }
    }
    @media (forced-colors: active) {
      [role='option']:focus { outline: 2px solid Highlight; outline-offset: -2px; }
      [aria-selected='true'] { text-decoration: underline; }
      .meter { forced-color-adjust: none; --drop-level: Highlight; background-color: Canvas; }
      [aria-disabled='true'] { color: GrayText; }
    }
  `

  private get menu() {
    return this.renderRoot.querySelector<HTMLElement>('#menu')!
  }
  private get field() {
    return this.renderRoot.querySelector<HTMLButtonElement>('.field')!
  }
  private get options() {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('[role=option]')]
  }

  override disconnectedCallback() {
    this.closed()
    super.disconnectedCallback()
  }

  private async show() {
    if (this.open) return
    this.open = true
    this.menu.showPopover()
    this.watching = new AbortController()
    const { signal } = this.watching
    await this.updateComplete
    if (signal.aborted) return
    this.place()
    const { options } = this
    this.focusOption(options.find(option => option.ariaSelected === 'true') ?? options[0])
    this.paint()
    const timer = window.setInterval(this.paint, 40)
    signal.addEventListener('abort', () => window.clearInterval(timer))
    window.addEventListener('resize', this.place, { signal })
    window.visualViewport?.addEventListener('resize', this.place, { signal })
    window.visualViewport?.addEventListener('scroll', this.place, { signal })
    watchScroll(this, this.place, signal)
    const sight = new IntersectionObserver(([field]) => {
      if (!field!.isIntersecting) this.close(false)
    })
    sight.observe(this.field)
    signal.addEventListener('abort', () => sight.disconnect())
  }
  private close(refocus = true) {
    if (!this.open) return
    this.menu.hidePopover()
    if (refocus) this.field.focus({ preventScroll: true })
  }
  private closed() {
    this.watching?.abort()
    this.watching = undefined
    this.typed = ''
    this.open = false
  }

  /** Beside its field, clear of the transport. A narrow screen gets a sheet. */
  private readonly place = () => {
    if (!this.open) return
    const { menu } = this
    const view = window.visualViewport
    const x = view?.offsetLeft ?? 0
    const y = view?.offsetTop ?? 0
    const width = view?.width ?? window.innerWidth
    const height = view?.height ?? window.innerHeight
    const top = y + gap
    const bottom = Math.min(y + height, dockTop(this)) - gap
    const sheet = width <= 600
    menu.toggleAttribute('data-sheet', sheet)
    menu.style.maxHeight = Math.max(80, bottom - top) + 'px'
    const field = this.field.getBoundingClientRect()
    const want = menu.offsetHeight
    if (sheet) {
      menu.style.left = x + gap + 'px'
      menu.style.top = Math.max(top, bottom - want) + 'px'
      return
    }
    menu.style.minWidth = Math.max(132, field.width) + 'px'
    const below = bottom - field.bottom - 1
    const above = field.top - 1 - top
    const under = want <= below || below >= above
    const room = under ? below : above
    // With no useful space on either side, cover the field instead of shrinking to a slit.
    const tall = Math.min(want, room < 180 ? bottom - top : room)
    menu.style.maxHeight = tall + 'px'
    const edge = under ? field.bottom + 1 : field.top - 1 - tall
    menu.style.top = Math.max(top, Math.min(edge, bottom - tall)) + 'px'
    menu.style.left = Math.max(x + gap, Math.min(field.left, x + width - menu.offsetWidth - gap)) + 'px'
  }

  /** Read the levels straight into the rows. The list itself stays as it is. */
  private readonly paint = () => {
    if (document.hidden) return
    for (const meter of this.renderRoot.querySelectorAll<Meter>('.meter')) {
      const levels = meter.read?.()
      meter.hidden = !levels
      if (!levels) {
        delete meter.shown
        continue
      }
      const next = [levels[0] ?? 0, levels[1] ?? levels[0] ?? 0].map((level, side) =>
        Math.max(Math.min(1, level), (meter.shown?.[side] ?? 0) - fall, 0),
      )
      for (const [side, name] of ['--a', '--b'].entries())
        if (meter.shown?.[side] !== next[side])
          meter.style.setProperty(name, Math.round(next[side]! * 100) + '%')
      meter.shown = next
    }
  }

  private focusOption(option: HTMLElement | undefined) {
    option?.focus({ preventScroll: true })
    option?.scrollIntoView({ block: 'nearest' })
  }
  private pick(row: DropRow) {
    if (row.blocked) return
    this.close()
    if (row.id !== this.value || row.on !== undefined) emit(this, 'drop-choose', row.id)
  }

  private readonly fieldKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || this.open) return
    if (!['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    event.stopPropagation()
    void this.show()
  }
  private readonly menuKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.key === 'Tab') return
    const { key } = event
    const { options } = this
    const at = options.indexOf(event.target as HTMLElement)
    const typing = this.typed && performance.now() - this.typedAt < 700
    if (key === 'Escape') this.close()
    else if (key === 'ArrowDown') this.focusOption(options[at + 1])
    else if (key === 'ArrowUp') this.focusOption(options[at - 1])
    else if (key === 'Home') this.focusOption(options[0])
    else if (key === 'End') this.focusOption(options.at(-1))
    else if (key === 'Enter' || (key === ' ' && !typing)) options[at]?.click()
    else if (key.length === 1) this.find(options, at, key.toLowerCase())
    else return
    event.preventDefault()
    event.stopPropagation()
  }
  /** Match the start of any word, so a track is found by number or by name. */
  private find(options: HTMLElement[], at: number, letter: string) {
    const now = performance.now()
    this.typed = (now - this.typedAt < 700 ? this.typed : '') + letter
    this.typedAt = now
    const repeated = [...this.typed].every(char => char === letter)
    const text = ' ' + (repeated ? letter : this.typed)
    // One letter moves on to the next match. A longer word can stay where it is.
    const from = repeated ? at + 1 : at
    const order = [...options.slice(from), ...options.slice(0, from)]
    this.focusOption(order.find(option => (' ' + option.dataset.find).includes(text)))
  }

  private option(row: DropRow) {
    const { id, label, detail, blocked, level, on, empty } = row
    const words = [label, label.replaceAll('-', ' '), detail].filter(Boolean).join(' ').toLowerCase()
    return html`<div role="option" tabindex="-1" data-id=${id} data-find=${words} ?data-empty=${empty}
      aria-selected=${on ?? id === this.value} aria-disabled=${blocked ? 'true' : nothing}
      aria-label=${detail ? label + ' · ' + detail : label} aria-describedby=${blocked ? 'why-' + id : nothing}
      title=${blocked ?? nothing} @click=${() => this.pick(row)}
      @pointermove=${(event: PointerEvent) => {
        const option = event.currentTarget as HTMLElement
        if (event.pointerType === 'mouse' && !option.matches(':focus')) option.focus({ preventScroll: true })
      }}><span>${label}${detail ? html`<small>${detail}</small>` : nothing}</span>
      ${on ? html`<svg viewBox="0 0 8 8" aria-hidden="true"><path d="m1 1 6 6m0-6-6 6"/></svg>` : nothing}
      ${blocked ? html`<em id=${'why-' + id}>${blocked}</em>` : nothing}
      ${level ? html`<i class="meter" hidden aria-hidden="true" .read=${level}></i>` : nothing}
    </div>`
  }

  protected override render() {
    const { label, text, hint, more } = this
    const groups: DropRow[][] = []
    for (const row of this.open ? this.read() : []) {
      const last = groups.at(-1)
      if (last?.[0]!.group === row.group && last) last.push(row)
      else groups.push([row])
    }
    return html`<button type="button" class="field" part="field" popovertarget="menu" role="combobox"
        aria-label=${label} aria-haspopup="listbox" aria-expanded=${this.open} aria-controls="menu"
        title=${hint ?? text} @keydown=${focusedKey(this.fieldKey)}
        @click=${(event: Event) => {
          // The popover target keeps a second press from opening the menu again.
          event.preventDefault()
          if (this.open) this.close()
          else void this.show()
        }}><span>${text}</span>${more ? html`<small>+${more}</small>` : nothing}
        <svg viewBox="0 0 8 5" aria-hidden="true"><path d="M0 0h8L4 5z"/></svg></button>
      <div id="menu" popover="auto" role="listbox" aria-label=${this.open ? label : nothing} @keydown=${focusedKey(this.menuKey)}
        @focusout=${({ relatedTarget }: FocusEvent) => {
          if (relatedTarget && !this.menu.contains(relatedTarget as Node)) this.close(false)
        }}
        @beforetoggle=${(event: ToggleEvent) => {
          if (event.newState !== 'closed') return
          if (this.menu.contains(this.shadowRoot!.activeElement)) this.field.focus({ preventScroll: true })
          this.closed()
        }}>${groups.map(
          rows =>
            html`<div role="group" aria-label=${rows[0]!.group ?? nothing}>${repeat(
              rows,
              row => row.id,
              row => this.option(row),
            )}</div>`,
        )}</div>`
  }
}
customElements.define('music-dropdown', MusicDropdown)
