import { css, html, LitElement, nothing, type TemplateResult } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { modRows, type ModDial, type ModRow, type ModTarget } from '@waterfallmusic/sdk/device-modulation'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { mixerDials } from '@waterfallmusic/sdk/mod-dials'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { isReturn, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixKey } from '@waterfallsim/studio/scene/mixer'
import { studioReturns } from '@waterfallmusic/sdk/returns'
import { mixerAddress } from '@waterfallsim/studio/ui/mixer-address'
import { placeLabel } from '@waterfallmusic/sdk/chain-place'
import { focusedKey } from '@waterfallsim/sdk/input/focus'
import { channels } from '@waterfallsim/studio/scene/modulation'
import { watchScroll } from '@waterfallsim/studio/ui/events'
import { icon } from '@waterfallsim/studio/ui/icons'
import { percent } from '@waterfallsim/studio/ui/input-routing'
import { lfoColors } from '@waterfallsim/studio/ui/parameter-routes'
import '@waterfallsim/studio/ui/route-amount'
import '@waterfallsim/studio/ui/search-field'

const sources = [
  ...channels.map((name, i) => ({ name, bit: 1 << i, label: 'LFO ' + name, color: lfoColors[name] })),
  { name: 'EF', bit: 16, label: 'Envelope follower', color: '#fa91bc' },
]
type Source = (typeof sources)[number]
const keep = (event: Event) => event.stopPropagation()

/** A closed device needs only its key. Read the available parameters on demand,
 * including the current model and connections on bypassed devices. */
export function modPanel(project: MusicProject, device: ModTarget): TemplateResult {
  return html`<music-mod-panel .project=${project} .device=${device}></music-mod-panel>`
}

// Use the same ownership as the mixer's control search. Build the index
// once, only when someone actually asks to see strip modulation.
const strips = new Map<string, ModDial[]>()
function stripDials(project: MusicProject, place: TrackId, uid: string) {
  if (!strips.size) {
    for (const key of Object.keys(controls) as Parameter[]) {
      if (!key.startsWith('audio')) continue
      const owner = mixerAddress(key)
      if (!owner || owner.device === 'Source') continue
      const address = owner.track + '/' + (owner.device ?? '')
      const [label, min, max, step] = controls[key]
      const dials = strips.get(address) ?? []
      dials.push({ key, label, min, max, step, studioKey: key })
      strips.set(address, dials)
    }
  }
  const dials = strips.get(uid) ?? []
  if (place === 'Master' || isReturn(place) || uid !== place + '/') return dials
  // A return may be removed, or its output may already play into this
  // strip. Do not offer sends that the strip itself cannot turn up.
  const returns = project.returns
  const muted = (['A', 'B'] as const)
    .filter(
      id => !returns.includes(id) || !project.tracks.audio.includes(place) || !project.canSend(place, id),
    )
    .map(id => mixKey(place, studioReturns[id]))
  return dials.filter(d => !muted.some(key => d.key === key))
}

export function mixerPanel(project: MusicProject, place: number | TrackId, stage = '', title?: string) {
  const uid = typeof place === 'number' ? place + ':mixer' : place + '/' + stage
  const id = project.trackId(place)
  return modPanel(project, {
    uid,
    id,
    entry: {
      title:
        title ??
        (typeof place === 'number' ? project.sequence.channelLabel(place) : placeLabel(project, place)),
    },
    dials: () => (typeof place === 'number' ? mixerDials : stripDials(project, place, uid)),
    present: () =>
      id === project.trackId(place) &&
      (typeof place === 'number' ? project.tracks.midi.includes(place) : project.hasStrip(place)),
  })
}

class MusicModPanel extends LitElement {
  static override properties = {
    project: { attribute: false },
    device: { attribute: false },
  }
  declare project: MusicProject
  declare device: ModTarget
  private watching: AbortController | undefined
  private scene?: object
  private owner = ''
  private query = ''
  private assigned = false
  private target = ''
  private source = sources[0]!

  private get panel() {
    return this.renderRoot.querySelector<HTMLElement>('#panel')!
  }
  private get trigger() {
    return this.renderRoot.querySelector<HTMLButtonElement>('.trigger')!
  }
  private readonly redraw = () => this.requestUpdate()

  private closed() {
    this.watching?.abort()
    this.watching = undefined
    delete this.scene
    this.target = this.query = ''
    this.source = sources[0]!
    this.assigned = false
    this.requestUpdate()
  }
  override disconnectedCallback() {
    if (this.watching) this.closed()
    super.disconnectedCallback()
  }

  private async toggle(event: Event) {
    event.preventDefault()
    if (this.watching) return this.panel.hidePopover()
    this.scene = this.project.scene
    this.owner = this.device.uid
    this.watching = new AbortController()
    const { signal } = this.watching
    this.panel.showPopover()
    this.project.addEventListener('change', this.redraw, { signal })
    this.requestUpdate()
    await this.updateComplete
    if (signal.aborted) return
    this.place()
    // Don't summon a phone keyboard until the search field is touched.
    const search = this.renderRoot.querySelector<HTMLElement>('search-field')
    const focus = window.matchMedia?.('(pointer: coarse)').matches ? this.panel : search
    focus?.focus({ preventScroll: true })
    if (signal.aborted) return
    watchScroll(this, this.place, signal)
    window.addEventListener('resize', this.place, { signal })
    window.visualViewport?.addEventListener('resize', this.place, { signal })
    window.visualViewport?.addEventListener('scroll', this.place, { signal })
    const size = new ResizeObserver(this.place)
    size.observe(this.panel)
    signal.addEventListener('abort', () => size.disconnect())
  }

  /** Popovers escape rack clipping. Keep this one above the song transport,
   * even when the keyboard shortens the visible part of a phone screen. */
  private readonly place = () => {
    if (!this.watching) return
    const { panel } = this
    const view = window.visualViewport
    const x = view?.offsetLeft ?? 0
    const y = view?.offsetTop ?? 0
    const width = view?.width ?? window.innerWidth
    const height = view?.height ?? window.innerHeight
    const dock = parseFloat(getComputedStyle(this).getPropertyValue('--dock-height')) || 0
    const bottom = Math.min(y + height - 8, window.innerHeight - dock - 18)
    const top = y + 8
    panel.style.width = Math.min(440, width - 16) + 'px'
    panel.style.maxHeight = Math.max(0, bottom - top) + 'px'
    const key = this.trigger.getBoundingClientRect()
    const right = x + width - panel.offsetWidth - 8
    const last = bottom - panel.offsetHeight
    let left = key.right - panel.offsetWidth
    let start = key.bottom + 6
    if (width <= 500) start = last
    else if (start > last) {
      const above = key.top - panel.offsetHeight - 6
      if (above >= top) start = above
      else if (key.right + 6 <= right) left = key.right + 6
      else if (key.left - panel.offsetWidth - 6 >= x + 8) left = key.left - panel.offsetWidth - 6
    }
    panel.style.left = Math.max(x + 8, Math.min(left, right)) + 'px'
    panel.style.top = Math.max(top, Math.min(start, last)) + 'px'
  }

  private close() {
    this.panel.hidePopover()
    this.trigger.focus({ preventScroll: true })
  }
  private filter(query: string, assigned: boolean) {
    this.query = query
    this.assigned = assigned
    this.renderRoot.querySelector('.list')!.scrollTop = 0
    this.requestUpdate()
  }

  private select(row: ModRow, source: Source) {
    this.target = row.key
    this.source = source
    this.requestUpdate()
  }
  private async disconnectRoute(row: ModRow, bit: number) {
    row.connect(bit, false)
    this.requestUpdate()
    await this.updateComplete
    const cell = this.renderRoot.querySelector<HTMLElement>('button[data-bit][tabindex="0"]')
    if (this.watching) (cell ?? this.panel).focus({ preventScroll: true })
  }

  /** One Tab stop for the whole matrix, then the signed amount editor. */
  private key(event: KeyboardEvent) {
    if (event.key === 'Escape' && this.watching) {
      event.stopPropagation()
      event.preventDefault()
      this.close()
      return
    }
    const cell = event.target
    if (
      !(cell instanceof HTMLButtonElement) ||
      !cell.dataset.bit ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey
    )
      return
    const row = cell.closest('tr')!
    const column = (cell.parentElement as HTMLTableCellElement).cellIndex
    let next: Element | null | undefined
    switch (event.key) {
      case 'ArrowUp':
        next = row.previousElementSibling?.children[column]
        break
      case 'ArrowDown':
        next = row.nextElementSibling?.children[column]
        break
      case 'ArrowLeft':
        next = row.cells[column - 1]
        break
      case 'ArrowRight':
        next = row.cells[column + 1]
        break
      case 'Home':
        next = row.cells[1]
        break
      case 'End':
        next = row.cells[sources.length]
        break
      case 'Delete':
        if (cell.hasAttribute('aria-current'))
          this.renderRoot.querySelector<HTMLButtonElement>('.remove')?.click()
        break
      default:
        return
    }
    event.preventDefault()
    next?.querySelector('button')?.focus()
  }

  private cell(row: ModRow, source: Source, current: boolean) {
    const { bit, label, color } = source
    const assigned = !!(row.mask & bit)
    const amount = assigned ? row.amount(bit) : 0
    const name = label + ' · ' + row.label
    const action = assigned ? 'Edit ' + name + ' · ' + percent(amount) : 'Connect ' + name
    return html`<td><button type="button" data-key=${row.key} data-bit=${bit} ?data-on=${assigned}
      style=${'--signal:' + color} title=${action} aria-label=${action} tabindex=${current ? 0 : -1}
      aria-current=${current && assigned ? 'true' : nothing}
      @focus=${() => this.select(row, source)}
      @click=${() => {
        this.select(row, source)
        if (!assigned) row.connect(bit, true)
      }}>${assigned ? percent(Math.round(100 * amount) / 100) : '·'}</button></td>`
  }

  // A bank of pads can have thousands of cells. Retain unchanged rows during
  // an amount drag, including their live focus and scroll positions.
  private line(row: ModRow, current: Source | undefined) {
    const { label, mask } = row
    const amounts = mask ? sources.map(s => (mask & s.bit ? row.amount(s.bit) : null)) : []
    return guard(
      [this.scene, this.device.uid, this.device.id, label, mask, current, ...amounts],
      () => html`<tr>
      <th scope="row">${label}</th>
      ${sources.map(s => this.cell(row, s, current === s))}
    </tr>`,
    )
  }

  private editor(row: ModRow | undefined, source: Source) {
    const { bit, label, color, name } = source
    if (!row || !(row.mask & bit))
      return html`<footer class="legend"><span>A–D · LFOs</span><span>EF · Envelope follower</span></footer>`
    const title = label + ' · ' + row.label
    return html`<footer style=${'--signal:' + color}>
      <strong title=${title}><b>${name}</b>${row.label}</strong>
      ${keyed(
        bit + ':' + row.key,
        html`<route-amount compact .label=${title + ' amount'} .amount=${row.amount(bit)}
          @edit-amount=${(e: CustomEvent<number>) => row.setAmount(bit, e.detail)}></route-amount>`,
      )}
      <button type="button" class="remove" aria-label=${'Remove ' + title}
        @click=${() => this.disconnectRoute(row, bit)}>Remove</button>
    </footer>`
  }

  private matrix(title: string) {
    const all = modRows(this.project, this.device)
    const words = this.query.trim().toLowerCase().split(/\s+/)
    const rows = all.filter(row => {
      if (this.assigned && !row.mask) return false
      const name = (row.label + ' ' + row.key).toLowerCase()
      return words.every(word => name.includes(word))
    })
    const active = rows.find(row => row.key === this.target)
    const current = active ?? rows[0]
    const source = active ? this.source : sources[0]!
    const empty = !all.length
      ? 'No assignable parameters'
      : this.query.trim()
        ? 'No matching parameters'
        : 'No assignments'
    return html`
      <header><b>Modulation</b><span title=${title}>${title}</span>
        <button type="button" class="close" aria-label="Close modulation" @click=${this.close}>${icon('close', 16)}</button>
      </header>
      <div class="filter">
        <search-field label="Search parameters" .value=${this.query}
          @search-change=${(e: CustomEvent<string>) => this.filter(e.detail, this.assigned)}></search-field>
        <button type="button" class="assigned" aria-pressed=${this.assigned}
          @click=${() => this.filter(this.query, !this.assigned)}>Assigned ${all.filter(row => row.mask).length}</button>
      </div>
      <div class="list" style=${'--rows:' + Math.min(10, Math.max(all.length, 2))}>
        <table aria-label=${title + ' modulation'}>
          <thead><tr><th scope="col">Parameter</th>${sources.map(
            s => html`
            <th scope="col" style=${'color:' + s.color} title=${s.label} aria-label=${s.label}>${s.name}</th>`,
          )}</tr></thead>
          <tbody>${repeat(
            rows,
            row => row.key,
            row => this.line(row, row === current ? source : undefined),
          )}</tbody>
        </table>
        ${rows.length ? nothing : html`<p role="status">${empty}</p>`}
      </div>
      ${this.editor(current, source)}`
  }

  protected override willUpdate() {
    if (this.watching && (this.scene !== this.project.scene || this.owner !== this.device.uid))
      this.panel.hidePopover()
  }
  protected override render() {
    const title = this.device.entry.title
    return html`<div @pointerdown=${keep} @click=${keep} @dblclick=${keep} @keydown=${focusedKey(this.key)}>
      <button type="button" class="trigger" aria-label=${'Modulation matrix · ' + title}
        title="Modulation matrix · LFO A–D and EF (envelope follower)"
        aria-haspopup="dialog" aria-expanded=${!!this.watching} popovertarget="panel" @click=${this.toggle}>Mod</button>
      <div id="panel" popover="auto" role="dialog" tabindex="-1" aria-label=${'Modulation · ' + title}
        @wheel=${keep} @beforetoggle=${(e: ToggleEvent) => {
          if (e.newState === 'closed') this.closed()
        }}>${this.watching ? this.matrix(title) : nothing}</div>
    </div>`
  }

  static override styles = css`
    :host { display: inline-block; flex: none; --aqua: #70f1da; }
    button {
      box-sizing: border-box; cursor: pointer; border: 1px solid #ffffff25; border-radius: 4px;
      color: #e1e9ec; background: #353d43; font: 600 12px/1.2 system-ui, sans-serif;
      padding: 4px 8px; min-height: 32px; touch-action: manipulation;
    }
    button:hover { background: #44525b; }
    button:focus-visible { outline: 2px solid #ffdc95; outline-offset: -2px; }
    .trigger { background: #18202555; min-height: 26px; padding: 2px 6px; }
    .trigger[aria-expanded=true], .assigned[aria-pressed=true] {
      background: #203f3d; color: var(--aqua); border-color: #68d0be;
    }
    #panel {
      position: fixed; inset: auto; box-sizing: border-box; margin: 0; padding: 0;
      width: min(440px, 100dvw - 16px); max-height: calc(100dvh - 16px);
      background: #22292e; border: 1px solid #53636c; box-shadow: 0 12px 34px #0009;
      border-radius: 9px; color: #e8edef; color-scheme: dark; text-align: left;
      font: 500 12px/1.3 system-ui, sans-serif; letter-spacing: normal; text-transform: none;
      --ui-muted: #b4c4cb; --ui-label: 13px; --ui-radius: 4px; --silver-ink: #eef5f7;
      overflow: auto; overscroll-behavior: contain; scrollbar-width: thin;
    }
    #panel:popover-open { display: grid; grid-template-rows: auto auto minmax(84px, 1fr) auto; }
    header, .filter, .legend { display: flex; align-items: center; gap: 8px; }
    header { padding: 5px 6px 5px 12px; font-size: 13px; }
    header span { flex: 1; color: var(--ui-muted); overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
    .close { display: grid; place-items: center; background: none; border: none; }
    .filter { padding: 0 10px 9px; }
    search-field { flex: 1; background: #182025; }
    .list {
      box-sizing: border-box; height: calc(30px + var(--rows) * var(--row, 32px)); max-height: 100%;
      overflow: auto; overscroll-behavior: contain; scrollbar-width: thin;
      border-block: 1px solid #49565e; background: #171d21; scroll-padding-top: 30px;
    }
    table { border-spacing: 0; table-layout: fixed; width: 100%; }
    thead { position: sticky; top: 0; background: #293137; z-index: 1; color: var(--ui-muted); }
    thead th { height: 28px; padding: 0; text-align: center; }
    thead th:not(:first-child) { width: 12.5%; }
    th:first-child { text-align: left; padding: 2px 4px 2px 10px; overflow-wrap: anywhere; }
    tbody th { font-weight: 500; }
    tbody tr:is(:hover,:focus-within) { background: #273035; }
    td { padding: 1px; }
    td:last-child { padding-right: 2px; }
    td button {
      width: 100%; padding: 0; border: none; min-height: 30px; background: #ffffff0a; color: #8799a1;
      font: 600 11px/1 ui-monospace, monospace;
    }
    td button:not([data-on]):hover { background: #ffffff1f; color: var(--signal); }
    td [data-on] { background: color-mix(in srgb, var(--signal) 16%, transparent); color: var(--signal); }
    td [aria-current] { background: var(--signal); color: #101719; }
    p, .legend { color: var(--ui-muted); text-align: center; }
    footer { display: grid; grid-template-columns: minmax(0,1fr) auto; align-items: center; gap: 5px 8px; padding: 9px 10px; }
    .legend { justify-content: space-between; }
    footer { min-height: 56px; }
    strong { grid-column: 1 / -1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    strong b { margin-right: 8px; color: var(--signal); }
    .remove { color: #ffbaa9; }
    @media (pointer: coarse) {
      button, td button { min-height: 42px; }
      .list { --row: 44px; }
      footer { min-height: 64px; }
      .trigger { min-width: 44px; min-height: 40px; }
    }
    @media (max-width: 390px) {
      td button { font-size: 10px; }
      thead th:not(:first-child) { width: 13%; }
      th:first-child { padding-left: 6px; }
    }
    @media (forced-colors: active) {
      td [data-on] { border: 1px solid; }
      td [aria-current], .assigned[aria-pressed=true] { outline: 2px solid Highlight; outline-offset: -3px; }
    }
  `
}

if (!customElements.get('music-mod-panel')) customElements.define('music-mod-panel', MusicModPanel)
