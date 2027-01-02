import { css, html, LitElement, nothing, type TemplateResult } from 'lit'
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
  /** Decorative picture. The label and detail describe the choice to screen readers. */
  readonly preview?: TemplateResult | undefined
  /** Dimmer text after the label. */
  readonly detail?: string | undefined
  /** Marked as chosen apart from `value`, for a list with several connections.
   * Choosing it again is up to the host. */
  readonly on?: boolean | undefined
  /** An explicit choice of a displayed fallback replaces a stored preference. */
  readonly reselect?: boolean
  /** Nothing in it yet. It is drawn faintly and can still be chosen. */
  readonly empty?: boolean | undefined
  /** Why this cannot be chosen, or true when that needs no words. */
  readonly blocked?: string | boolean | undefined
  readonly level?: DropLevel | undefined
}

type Meter = HTMLElement & { read?: DropLevel; shown?: number[] }

const gap = 6
/** On a closed field in a panel these step through the choices, to hear one after another. */
const arrows: Readonly<Record<string, 1 | -1>> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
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

/** A flat, compact drop-down for the mixers and device panels. Rows can carry a
 * live meter. It holds no state of its own: `drop-choose` brings the id of the
 * picked row. Colours come from --drop-* variables.
 * @slot icon A picture of the current choice on the closed button.
 */
export class MusicDropdown extends LitElement {
  // A label around it names it to a pointer, and :disabled applies.
  static readonly formAssociated = true
  static override properties = {
    label: {},
    text: {},
    hint: {},
    value: {},
    more: { type: Number },
    disabled: { type: Boolean, reflect: true },
    setting: { attribute: 'data-setting', reflect: true },
    fit: { reflect: true, converter: { toAttribute: (fit?: string) => (fit === undefined ? null : '') } },
    open: { state: true },
    barred: { state: true },
  }
  /** The accessible name, such as MIDI channel 1 MIDI From. */
  declare label: string
  /** The current choice in full. A narrow field shortens it. */
  declare text: string
  declare hint?: string | undefined
  declare value: string
  /** How many further choices are on, shown as +1. */
  declare more?: number
  declare disabled: boolean
  /** The setting this edits, for mapping and help. */
  declare setting?: string | undefined
  /** Every label, one per line. The field is then laid out like a native
   * select: as wide as its longest label, with the box, font and colours that
   * the panel gives this element. The open list keeps the shared look. */
  declare fit?: string | undefined
  declare private open: boolean
  /** Off through a fieldset around it. */
  declare private barred: boolean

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
    this.disabled = false
    this.barred = false
    // A press on the label around it arrives here as a click of its own.
    this.addEventListener('click', event => {
      if (event.composedPath()[0] === this) this.focus()
    })
  }

  static override styles = css`
      :host([data-tape]) #menu { border-radius:6px; box-shadow:0 12px 28px #000a,inset 0 1px #fff1;
        min-width:min(256px,100dvw - 12px) !important; padding:5px }
      :host([data-tape]) [role=option] { padding:7px 9px; min-height:41px; border-radius:4px; font-weight:650; font-size:13px }
      :host([data-tape]) [role=option] small { display:block; margin:2px 0 0; opacity:.79; font-size:11px; font-weight:450 }
      :host([data-tape]) [role=option][aria-selected=true]:after { content:"✓"; font-size:15px }
      :host([data-tape]) [role=group][aria-label]::before { content:attr(aria-label); display:block; padding:5px 9px 3px;
        font:700 10px monospace; color:#b6c8d6; letter-spacing:1px; text-transform:uppercase }
      :host([data-tape]) .field { padding:3px 4px 3px 6px; gap:5px; font:700 12px/1.2 monospace; border-radius:3px; min-height:28px }
      :host([data-tape]) .field:disabled { opacity:.48 }
      :host([data-tape]) .field span { white-space:normal; text-wrap:balance }
      @container selector (max-width:184px) {
        :host([data-tape]) .field { font:700 11px/1.15 Arial; min-height:34px; padding-inline:4px; gap:3px }
      }
      :host([data-tape]) .field svg { background:linear-gradient(#f2ebd7,#b4b09f); border-radius:2px;
        color:#1b2328; padding:6px 4px; opacity:1; box-shadow:0 1px 1px #0009 }
      @media(max-width:600px) { :host([data-tape]) [role=option] { min-height:46px } }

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

    :host([fit]) {
      /* Chrome leaves 4px before the text of a native select and 16px after it. */
      --inset: min(4px, var(--drop-arrow, 16px));
      position: relative;
      display: inline-flex;
      align-items: center;
      box-sizing: border-box;
      color: fieldtext;
      background: field;
      border: 1px solid light-dark(#767676, #858585);
      font: 13.3333px Arial, sans-serif;
      letter-spacing: normal;
      text-align: start;
      text-shadow: none;
      text-transform: none;
      cursor: default;
    }
    :host([fit]:disabled) { opacity: .7; }
    .size {
      display: block;
      flex: 0 1 auto;
      min-width: 0;
      /* A native select rounds its text up to whole pixels. */
      width: calc-size(max-content, round(up, size, 1px));
      height: 1lh;
      padding: 1px var(--drop-arrow, 16px) 1px var(--inset);
      overflow: hidden;
      visibility: hidden;
      line-height: normal;
      white-space: pre;
    }
    .size::before { content: attr(data-text); }
    :host([fit]) .field {
      position: absolute;
      inset: 0;
      height: 100%;
      min-height: 0;
      gap: 0;
      padding: inherit;
      color: inherit;
      background: none;
      border: 0;
      border-radius: inherit;
      letter-spacing: inherit;
      line-height: normal;
      text-align: inherit;
      text-overflow: inherit;
      text-shadow: inherit;
      text-transform: inherit;
      cursor: inherit;
    }
    :host([fit]) .field:focus-visible { outline-offset: 2px; }
    :host([fit]) .field span { padding-inline-start: var(--inset); text-overflow: inherit; }
    :host([fit]) .field svg {
      width: min(8px, var(--drop-arrow, 8px));
      margin-inline: min(4px, var(--drop-arrow, 4px));
      opacity: 1;
    }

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
      font: 500 12px/1.2 system-ui, sans-serif;
      letter-spacing: normal;
      text-align: start;
      text-shadow: none;
      text-transform: none;
      cursor: default;
    }
    [role='group'] + [role='group'] {
      margin-top: 3px;
      padding-top: 3px;
      border-top: 1px solid var(--drop-rule, #ffffff24);
    }
    :host([data-grouped]) [role='group'][aria-label]::before {
      display:block;
      content:attr(aria-label);
      position:sticky;
      top:0;
      z-index:1;
      padding:6px 10px;
      background:var(--drop-field, #20292c);
      color:var(--drop-lit, #7ce6cd);
      font-weight:700;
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
    .preview { display:flex; flex:none; margin-inline-end:7px }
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

  formDisabledCallback(off: boolean) {
    this.barred = off
  }
  // Chrome calls formDisabledCallback while Lit reflects disabled, after
  // render() has already read barred. Use the final state of both flags.
  protected override updated() {
    const off = this.disabled || this.barred
    const field = this.field
    if (field.disabled !== off) field.disabled = off
  }
  protected override willUpdate() {
    if (this.disabled || this.barred) this.close(false)
  }
  override disconnectedCallback() {
    this.closed()
    super.disconnectedCallback()
  }
  override focus(options?: FocusOptions) {
    if (this.hasUpdated) this.field.focus(options)
  }

  private async show() {
    if (this.open || this.disabled || this.barred) return
    this.open = true
    this.menu.showPopover()
    this.watching = new AbortController()
    const { signal } = this.watching
    await this.updateComplete
    if (signal.aborted) return
    this.place()
    const { options } = this
    this.focusOption(options.find(option => option.ariaSelected === 'true') ?? options[0])
    if (signal.aborted) return
    this.paint()
    const timer = window.setInterval(this.paint, 40)
    signal.addEventListener('abort', () => window.clearInterval(timer))
    window.addEventListener('resize', this.place, { signal })
    window.visualViewport?.addEventListener('resize', this.place, { signal })
    window.visualViewport?.addEventListener('scroll', this.place, { signal })
    watchScroll(this, this.place, signal)
    const sight = new IntersectionObserver(([field]) => {
      if (!signal.aborted && !field!.isIntersecting) this.close(false)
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
    menu.style.minWidth = sheet ? '' : Math.max(132, field.width) + 'px'
    const want = menu.offsetHeight
    if (sheet) {
      menu.style.left = x + gap + 'px'
      menu.style.top = Math.max(top, bottom - want) + 'px'
      return
    }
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
    if (!this.open || this.disabled || this.barred || row.blocked) return
    this.close()
    if (row.id !== this.value || row.on !== undefined || row.reselect) emit(this, 'drop-choose', row.id)
  }

  private readonly fieldKey = (event: KeyboardEvent) => {
    const { key, altKey } = event
    const along = arrows[key]
    if (event.ctrlKey || event.metaKey || this.open || (altKey && !along)) return
    const letter = key.length === 1 && key !== ' '
    const steps = along && !altKey && this.fit !== undefined
    if (!letter && !steps && !['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(key)) return
    event.preventDefault()
    event.stopPropagation()
    if (steps) {
      const rows = this.read().filter(({ blocked }) => !blocked)
      const next = rows[rows.findIndex(({ id }) => id === this.value) + along]
      if (next) emit(this, 'drop-choose', next.id)
      return
    }
    void this.show().then(() => {
      if (letter) this.find(this.options, -1, key.toLowerCase())
    })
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
    else if (key === 'PageDown') this.focusOption(options[at + 10] ?? options.at(-1))
    else if (key === 'PageUp') this.focusOption(options[at - 10] ?? options[0])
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

  /** The list lies inside its panel for the browser, but not for the player.
   * A press or a turn of the wheel in it must not reach a drawing behind it,
   * nor the label around the field. */
  private readonly keep = (event: Event) => {
    event.stopPropagation()
    if (event.type === 'click') event.preventDefault()
  }

  private option(row: DropRow) {
    const { id, label, detail, blocked, level, on, empty } = row
    const why = typeof blocked === 'string' && blocked
    const words = [label, label.replaceAll('-', ' '), detail].filter(Boolean).join(' ').toLowerCase()
    return html`<div role="option" tabindex="-1" data-id=${id} data-find=${words} ?data-empty=${empty}
      aria-selected=${on ?? id === this.value} aria-disabled=${blocked ? 'true' : nothing}
      aria-label=${detail ? label + ' · ' + detail : label} aria-describedby=${why ? 'why-' + id : nothing}
      title=${why || nothing} @click=${() => this.pick(row)}
      @pointermove=${(event: PointerEvent) => {
        const option = event.currentTarget as HTMLElement
        if (event.pointerType === 'mouse' && !option.matches(':focus')) option.focus({ preventScroll: true })
      }}>${row.preview ? html`<i class="preview" aria-hidden="true">${row.preview}</i>` : nothing}
      <span>${label}${detail ? html`<small>${detail}</small>` : nothing}</span>
      ${on ? html`<svg viewBox="0 0 8 8" aria-hidden="true"><path d="m1 1 6 6m0-6-6 6"/></svg>` : nothing}
      ${why ? html`<em id=${'why-' + id}>${why}</em>` : nothing}
      ${level ? html`<i class="meter" hidden aria-hidden="true" .read=${level}></i>` : nothing}
    </div>`
  }

  protected override render() {
    const { label, text, hint, more, fit } = this
    const groups: DropRow[][] = []
    for (const row of this.open ? this.read() : []) {
      const last = groups.at(-1)
      if (last && last[0]!.group === row.group) last.push(row)
      else groups.push([row])
    }
    return html`${fit === undefined ? nothing : html`<span class="size" data-text=${fit}></span>`}
      <button type="button" class="field" part="field" popovertarget="menu" role="combobox"
        aria-label=${label} aria-haspopup="listbox" aria-expanded=${this.open} aria-controls="menu"
        title=${hint ?? text} @keydown=${focusedKey(this.fieldKey)}
        @click=${(event: Event) => {
          // The popover target keeps a second press from opening the menu again.
          event.preventDefault()
          if (this.open) this.close()
          else void this.show()
        }}><slot name="icon"></slot><span>${text}</span>${more ? html`<small>+${more}</small>` : nothing}
        <svg viewBox="0 0 8 5" aria-hidden="true"><path d="M0 0h8L4 5z"/></svg></button>
      <div id="menu" popover="auto" role="listbox" aria-label=${this.open ? label : nothing} title="" @keydown=${focusedKey(this.menuKey)}
        @click=${this.keep} @dblclick=${this.keep} @pointerdown=${this.keep} @pointermove=${this.keep} @pointerup=${this.keep} @wheel=${this.keep}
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
