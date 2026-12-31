import { css, html, LitElement, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { emit, watchScroll } from '@waterfallsim/studio/ui/events'

/** A live level from 0 to 1, one value for mono or two for stereo.
 * Undefined means there is nothing to measure. The row then shows no meter. */
export type RouteLevel = () => readonly number[] | undefined

export interface RoutePoint {
  readonly id: string
  readonly label: string
  /** Why this cannot be chosen. It stays in the list with the reason. */
  readonly blocked?: string | undefined
  readonly level?: RouteLevel | undefined
}

/** The first step: where a signal comes from or goes to. */
export interface RouteRow extends RoutePoint {
  readonly group?: string
  /** A name after the number, such as the track's own. */
  readonly detail?: string | undefined
  /** The second step, such as Pre FX and Post FX. */
  readonly points?: readonly RoutePoint[]
}

/** Something else already connected here. It can only be unplugged. */
export interface RouteLink {
  readonly id: string
  readonly label: string
  readonly hint: string
}

export interface RouteChoice {
  readonly id: string
  readonly point?: string
}

type Step = 'rows' | 'points'
type Meter = HTMLElement & { read?: RouteLevel; shown?: number[] }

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

/** A routing choice in one or two steps, with a live meter on every row that
 * carries a signal. The host owns the routes. It gets `route-choose` with a
 * RouteChoice, and `route-unplug` with the id of a link. */
export class MusicRouteMenu extends LitElement {
  static override properties = {
    label: {},
    caption: {},
    text: {},
    hint: {},
    value: {},
    point: {},
    pointLabel: {},
    pointText: {},
    usual: {},
    links: { attribute: false },
    open: { state: true },
    active: { state: true },
  }
  /** The accessible name of the first step, such as MIDI channel 1 MIDI From. */
  declare label: string
  declare caption: string
  /** The current choice in full. A narrow field shortens it. */
  declare text: string
  declare hint?: string
  declare value: string
  /** The current second step. Leave it out for a choice with one step. */
  declare point?: string
  declare pointLabel?: string
  declare pointText?: string
  /** The point a new source starts on. */
  declare usual?: string
  declare links?: readonly RouteLink[]
  declare private open: boolean
  declare private active: string | undefined

  /** Called only while the menu is open, so a closed strip builds no list. */
  set rows(read: () => readonly RouteRow[]) {
    this.read = read
    if (this.open) this.requestUpdate()
  }
  private read: () => readonly RouteRow[] = () => []
  private opener: Step = 'rows'
  private watching: AbortController | undefined
  private typed = ''
  private typedAt = 0

  constructor() {
    super()
    this.open = false
  }

  static override styles = css`
    :host {
      display: grid;
      gap: 2px;
      min-width: 0;
      font: 600 11px/1.2 var(--route-font, system-ui, sans-serif);
    }
    .caption { font-size: 10px; letter-spacing: .03em; }
    .field {
      display: flex;
      align-items: center;
      gap: 2px;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      min-height: 26px;
      padding: 2px 3px;
      color: var(--route-ink, #e0e8ef);
      background: var(--route-field, #122027);
      border: 1px solid var(--route-line, #4b5c65);
      border-radius: 3px;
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
    .field svg { flex: none; width: 7px; fill: none; stroke: currentColor; stroke-width: 1.6; }
    .field:hover, .field[aria-expanded='true'] { border-color: var(--route-lit, #7ce6cd); }
    :focus-visible { outline: 2px solid var(--route-focus, #ffd791); outline-offset: 1px; }

    #menu {
      position: fixed;
      inset: auto;
      box-sizing: border-box;
      width: max-content;
      min-width: 190px;
      max-width: min(420px, 100dvw - 12px);
      margin: 0;
      padding: 4px;
      overflow: clip;
      color: var(--route-menu-ink, #e6eef2);
      background: var(--route-menu, #17242b);
      border: 1px solid var(--route-line, #4b5c65);
      border-radius: 5px;
      box-shadow: 0 12px 34px #000a, 0 2px 6px #0007;
      font-size: 13px;
    }
    #menu:popover-open { display: flex; flex-direction: column; }
    .title { display: none; padding: 6px 8px 8px; font-size: 14px; }
    .steps { display: flex; min-height: 0; }
    [role='listbox'] {
      min-width: 0;
      overflow: hidden auto;
      overscroll-behavior: contain;
      scrollbar-width: thin;
    }
    #rows { flex: 1 1 auto; }
    #points {
      flex: 0 0 auto;
      width: calc(var(--widest, 8) * 1ch + 76px);
      margin-inline-start: 4px;
      padding-inline-start: 4px;
      border-inline-start: 1px solid color-mix(in srgb, currentColor 28%, transparent);
    }
    .group {
      padding: 7px 8px 3px;
      font-size: 10px;
      letter-spacing: .08em;
      text-transform: uppercase;
      opacity: .8;
    }
    [role='option'] {
      display: grid;
      grid-template-columns: 9px minmax(0, 1fr) auto;
      align-items: center;
      gap: 5px;
      box-sizing: border-box;
      min-height: 28px;
      padding: 3px 7px 3px 4px;
      border-radius: 3px;
      cursor: pointer;
    }
    [role='option']::before { content: ''; }
    [role='option'][aria-selected='true']::before { content: '●'; font-size: 8px; }
    [role='option'] > span { display: flex; flex-wrap: wrap; column-gap: 8px; min-width: 0; overflow-wrap: anywhere; }
    [role='option'] small { font: inherit; font-weight: 400; }
    [role='option'] em {
      flex-basis: 100%;
      font-size: 11px;
      font-style: normal;
      font-weight: 400;
    }
    [role='option']:hover { background: color-mix(in srgb, currentColor 14%, transparent); }
    [role='option']:focus, [role='option'][data-active] {
      color: var(--route-cursor-ink, #10191d);
      background: var(--route-cursor, #7ce6cd);
      outline: none;
    }
    [role='option'][data-active]:not(:focus) { opacity: .82; }
    [aria-disabled='true'] { cursor: default; }
    [aria-disabled='true'] > span { opacity: .72; }
    .meter {
      width: 40px;
      height: 9px;
      border: 1px solid color-mix(in srgb, currentColor 40%, #0b0d0e);
      border-radius: 2px;
      background:
        linear-gradient(to right, var(--route-level, #7ce6cd) var(--a, 0%), transparent var(--a, 0%)) top / 100% 3px no-repeat,
        linear-gradient(to right, var(--route-level, #7ce6cd) var(--b, 0%), transparent var(--b, 0%)) bottom / 100% 3px no-repeat,
        #16211c;
    }
    .meter[hidden] { display: block; visibility: hidden; }
    .links {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 5px;
      margin-top: 4px;
      padding: 6px 4px 3px;
      border-top: 1px solid color-mix(in srgb, currentColor 28%, transparent);
      font-size: 11px;
    }
    .links button {
      min-height: 26px;
      padding: 2px 8px;
      color: inherit;
      background: transparent;
      border: 1px solid currentColor;
      border-radius: 3px;
      font: inherit;
      cursor: pointer;
    }
    #menu[data-sheet] { width: calc(100dvw - 12px); max-width: none; font-size: 15px; }
    #menu[data-sheet] .title { display: block; }
    @media (pointer: coarse) {
      .field { min-height: 32px; }
      [role='option'] { min-height: 44px; }
      .links button { min-height: 40px; }
    }
    @media (forced-colors: active) {
      [role='option']:focus, [role='option'][data-active] { outline: 2px solid Highlight; outline-offset: -2px; }
      .meter { forced-color-adjust: none; --route-level: Highlight; border-color: CanvasText; background-color: Canvas; }
      [aria-disabled='true'] { color: GrayText; }
    }
  `

  private get menu() {
    return this.renderRoot.querySelector<HTMLElement>('#menu')!
  }
  private get field() {
    const fields = this.renderRoot.querySelectorAll<HTMLButtonElement>('.field')
    return (this.opener === 'points' && fields[1]) || fields[0]!
  }

  override disconnectedCallback() {
    this.closed()
    super.disconnectedCallback()
  }

  private async show(step: Step) {
    if (this.open) return
    this.opener = step
    this.active = this.value
    this.open = true
    this.menu.showPopover()
    this.watching = new AbortController()
    const { signal } = this.watching
    await this.updateComplete
    if (signal.aborted) return
    this.place()
    this.enter(step)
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
    const below = bottom - field.bottom - 4
    const above = field.top - 4 - top
    const under = want <= below || below >= above
    const room = under ? below : above
    // With no useful space on either side, cover the field instead of shrinking to a slit.
    const tall = Math.min(want, room < 180 ? bottom - top : room)
    menu.style.maxHeight = tall + 'px'
    const edge = under ? field.bottom + 4 : field.top - 4 - tall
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

  private options(step: Step) {
    return [...this.renderRoot.querySelectorAll<HTMLElement>('#' + step + ' [role=option]')]
  }
  private focusOption(option: HTMLElement | undefined) {
    option?.focus({ preventScroll: true })
    option?.scrollIntoView({ block: 'nearest' })
  }
  private enter(step: Step) {
    const options = this.options(step)
    const start = options.find(option => option.dataset.start === 'true') ?? options[0]
    if (start) this.focusOption(start)
    else if (step === 'points') this.enter('rows')
  }
  private pick(row: RouteRow, point?: RoutePoint) {
    if (row.blocked || point?.blocked) return
    if (row.points && !point) {
      this.active = row.id
      void this.updateComplete.then(() => this.enter('points'))
      return
    }
    this.close()
    if (row.id === this.value && point?.id === this.point) return
    emit<RouteChoice>(this, 'route-choose', { id: row.id, ...(point ? { point: point.id } : {}) })
  }

  private fieldKey(step: Step, event: KeyboardEvent) {
    if (event.ctrlKey || event.altKey || event.metaKey || this.open) return
    if (!['Enter', ' ', 'ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    event.stopPropagation()
    void this.show(step)
  }
  private readonly rowsKey = (event: KeyboardEvent) => this.fieldKey('rows', event)
  private readonly pointsKey = (event: KeyboardEvent) => this.fieldKey('points', event)

  private readonly menuKey = (event: KeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.key === 'Tab') return
    const { key } = event
    const target = event.target as HTMLElement
    const step = target.closest<HTMLElement>('[role=listbox]')?.id as Step | undefined
    if (key === 'Escape') this.close()
    else if (!step) {
      // An unplug button keeps its own Enter and Space.
      event.stopPropagation()
      return
    } else {
      const options = this.options(step)
      const at = options.indexOf(target)
      const typing = this.typed && performance.now() - this.typedAt < 700
      if (key === 'ArrowDown') this.focusOption(options[at + 1])
      else if (key === 'ArrowUp') this.focusOption(options[at - 1])
      else if (key === 'Home') this.focusOption(options[0])
      else if (key === 'End') this.focusOption(options.at(-1))
      else if (key === 'ArrowLeft' && step === 'points')
        this.focusOption(this.renderRoot.querySelector<HTMLElement>('#rows [data-active]') ?? undefined)
      else if (key === 'ArrowRight' && step === 'rows') {
        if (this.options('points').length) this.enter('points')
      } else if (key === 'Enter' || (key === ' ' && !typing)) target.click()
      else if (key.length === 1) this.find(options, at, key.toLowerCase())
      else return
    }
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

  private option(
    row: RoutePoint & { detail?: string | undefined },
    selected: boolean,
    start: boolean,
    active: boolean,
    pick: () => void,
    focus: () => void,
  ) {
    const { id, label, detail, blocked, level } = row
    return html`<div role="option" tabindex="-1" data-id=${id} data-start=${start}
      data-find=${(label + ' ' + (detail ?? '')).toLowerCase()}
      aria-selected=${selected} aria-disabled=${blocked ? 'true' : nothing} ?data-active=${active}
      aria-label=${detail ? label + ' · ' + detail : label} aria-describedby=${blocked ? 'why-' + id : nothing}
      @click=${pick} @focus=${focus}>
      <span>${label}${detail ? html`<small>${detail}</small>` : nothing}${blocked ? html`<em id=${'why-' + id}>${blocked}</em>` : nothing}</span>
      ${level ? html`<i class="meter" hidden aria-hidden="true" .read=${level}></i>` : nothing}
    </div>`
  }

  private button(step: Step, label: string, text: string, tip: string) {
    const count = step === 'rows' ? this.links?.length : 0
    return html`<button type="button" class="field" part="field" popovertarget="menu" role="combobox"
      aria-label=${label} aria-haspopup="listbox" aria-expanded=${this.open} aria-controls=${step} title=${tip}
      @keydown=${focusedKey(step === 'rows' ? this.rowsKey : this.pointsKey)}
      @click=${(event: Event) => {
        // The popover target keeps a second press from opening the menu again.
        event.preventDefault()
        if (this.open) this.close()
        else void this.show(step)
      }}><span>${text}</span>${count ? html`<b>+${count}</b>` : nothing}
      <svg viewBox="0 0 8 5" aria-hidden="true"><path d="m1 1 3 3 3-3"/></svg></button>`
  }

  protected override render() {
    const { label, caption, text, hint, value, point, pointText, links } = this
    const rows = this.open ? this.read() : []
    const active = rows.find(row => row.id === this.active) ?? rows.find(row => row.id === value)
    const stepped = rows.some(row => row.points)
    // Sized for every row at once, so moving through the list never resizes the menu.
    const widest = Math.max(...rows.flatMap(row => row.points?.map(p => p.label.length) ?? []), 6)
    const full = [caption + ' ' + text, pointText, ...(links ?? []).map(link => '+ ' + link.label), hint]
      .filter(Boolean)
      .join(' · ')
    // A row that offers the current point keeps it. Others start on the usual one.
    const start = active?.points?.some(p => p.id === point) && active.id === value ? point : this.usual
    return html`<span class="caption" aria-hidden="true">${caption}</span>
      ${this.button('rows', label, text, full)}
      ${pointText ? this.button('points', this.pointLabel ?? label, pointText, full) : nothing}
      <div id="menu" popover="auto" @keydown=${focusedKey(this.menuKey)}
        @focusout=${({ relatedTarget }: FocusEvent) => {
          if (relatedTarget && !this.menu.contains(relatedTarget as Node)) this.close(false)
        }}
        @beforetoggle=${(event: ToggleEvent) => {
          if (event.newState !== 'closed') return
          if (this.menu.contains(this.shadowRoot!.activeElement)) this.field.focus({ preventScroll: true })
          this.closed()
        }}>
        <strong class="title" aria-hidden="true">${label}</strong>
        <div class="steps">
          <div id="rows" role="listbox" aria-label=${label}>
            ${repeat(
              rows,
              row => row.id,
              (row, i) =>
                html`${
                  row.group && row.group !== rows[i - 1]?.group
                    ? html`<div class="group" role="presentation">${row.group}</div>`
                    : nothing
                }${this.option(
                  row,
                  row.id === value,
                  row.id === value,
                  stepped && row === active,
                  () => this.pick(row),
                  () => (this.active = row.id),
                )}`,
            )}
          </div>
          ${
            stepped
              ? html`<div id="points" style=${'--widest:' + widest} role="listbox" aria-label=${this.pointLabel ?? label}>
            ${
              active?.blocked
                ? nothing
                : active?.points?.map(p =>
                    this.option(
                      p,
                      active.id === value && p.id === point,
                      p.id === start,
                      false,
                      () => this.pick(active, p),
                      () => {},
                    ),
                  )
            }
          </div>`
              : nothing
          }
        </div>
        ${
          this.open && links?.length
            ? html`<div class="links" role="group" aria-label=${label + ' layers'}>Also here
            ${links.map(
              link => html`<button type="button" title=${link.hint} aria-label=${link.hint}
                @click=${() => {
                  this.close()
                  emit(this, 'route-unplug', link.id)
                }}>${link.label} ×</button>`,
            )}</div>`
            : nothing
        }
      </div>`
  }
}
customElements.define('music-route-menu', MusicRouteMenu)
