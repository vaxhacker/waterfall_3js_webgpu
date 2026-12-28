import { html, LitElement, nothing } from 'lit'
import styles from './styles/mapping-menu.css'

export type RouteChoice = {
  label: string
  group?: string
  path?: string
  value?: string
  blocked?: string | undefined
  connected?: boolean
  folder?: () => RouteChoice[]
  choose?: () => void
}

type Picker = {
  title: string
  prompt: string
  choices: (query: string, all: boolean) => RouteChoice[]
  filter?: boolean
  drill?: () => void
  disconnect?: (() => void) | undefined
  total?: (all: boolean) => number
}

const batch = 50

/** Transient, native light-dismiss popover. Keep it inside the opener's
 * shadow tree so even a nested socket keeps its window and bank. */
export class RoutePicker extends LitElement {
  static override styles = styles
  private anchor!: HTMLElement
  private model!: Picker
  private stack: RouteChoice[] = []
  private query = ''
  private all = false
  private rows: RouteChoice[] = []
  private active = -1
  private limit = batch
  private get input() { return this.renderRoot.querySelector('input')! }
  private get list() { return this.renderRoot.querySelector<HTMLElement>('[role=listbox]')! }

  static show(anchor: HTMLElement, model: Picker) {
    const picker = new RoutePicker()
    picker.anchor = anchor
    picker.model = model
    picker.popover = 'auto'
    picker.refresh()
    anchor.after(picker)
    anchor.setAttribute('aria-expanded','true')
    picker.addEventListener('toggle', () => {
      if (!picker.matches(':popover-open')) picker.remove()
    })
    picker.showPopover()
    picker.place()
    window.addEventListener('resize',picker.place)
    visualViewport?.addEventListener('resize',picker.place)
    visualViewport?.addEventListener('scroll',picker.place)
    void picker.updateComplete.then(() => {
      if (!picker.isConnected) return
      if (matchMedia('(pointer: coarse)').matches) picker.list.focus({preventScroll:true})
      else picker.input.focus({preventScroll:true})
    })
  }
  override disconnectedCallback() {
    window.removeEventListener('resize',this.place)
    visualViewport?.removeEventListener('resize',this.place)
    visualViewport?.removeEventListener('scroll',this.place)
    this.anchor.setAttribute('aria-expanded','false')
    super.disconnectedCallback()
  }
  private place = () => {
    const { width, height, offsetTop, offsetLeft } = visualViewport ??
      { width:innerWidth, height:innerHeight, offsetTop:0, offsetLeft:0 }
    const button = this.anchor.getBoundingClientRect()
    const w = Math.min(388,width-12)
    const above = button.top-offsetTop-12, below = height+offsetTop-button.bottom-12
    const sheet = width < 550 || Math.max(above,below) < 280
    const h = Math.min(470,sheet ? height-12 : Math.max(above,below))
    const top = sheet ? offsetTop+height-h-6 : below >= h ? button.bottom+6 : button.top-h-6
    const left = sheet ? offsetLeft+(width-w)/2 : Math.max(offsetLeft+6,Math.min(button.right-w,offsetLeft+width-w-6))
    Object.assign(this.style,{top:top+'px',left:left+'px',width:w+'px',height:h+'px'})
  }
  private close() {
    this.hidePopover()
    this.remove()
    this.anchor.focus({preventScroll:true})
  }
  private refresh() {
    this.rows = this.stack.at(-1)?.folder?.() ?? this.model.choices(this.query.trim(),this.all)
    this.limit = batch
    this.active = this.rows.findIndex(row => !row.blocked)
    this.requestUpdate()
    void this.updateComplete.then(() => { this.list.scrollTop = 0 })
  }
  private pick(row?: RouteChoice) {
    if (!row || row.blocked) return
    if (row.folder) {
      this.stack.push(row)
      this.refresh()
      return
    }
    this.close()
    row.choose?.()
  }
  private key(event: KeyboardEvent) {
    event.stopPropagation()
    if (event.isComposing) return
    const {key} = event
    if (key === 'Escape') {
      event.preventDefault()
      this.close()
      return
    }
    if (event.target !== this.input && event.target !== this.list) return
    if (key === 'Enter') {
      event.preventDefault()
      this.pick(this.rows[this.active])
    } else if (key === 'ArrowDown' || key === 'ArrowUp') {
      event.preventDefault()
      const step = key === 'ArrowDown' ? 1 : -1
      let i = this.active + step
      while (this.rows[i]?.blocked) i += step
      if (!this.rows[i]) return
      this.active = i
      this.limit = Math.max(this.limit,i+1)
      this.requestUpdate()
      void this.updateComplete.then(() => this.renderRoot.querySelector('#item'+i)?.scrollIntoView({block:'nearest'}))
    }
  }
  private more() {
    const { scrollTop, scrollHeight, clientHeight } = this.list
    if (this.limit < this.rows.length && scrollHeight-scrollTop-clientHeight < 140) {
      this.limit += batch
      this.requestUpdate()
    }
  }
  protected override render() {
    const { title, prompt, filter, total, drill, disconnect } = this.model
    const current = this.active < 0 ? '' : 'item'+this.active
    const folder = this.stack.at(-1)
    const count = !folder && !this.query.trim() && total ? total(this.all) : this.rows.length
    return html`<section @keydown=${this.key}>
      <header><strong>${title}</strong><button aria-label="Close" @click=${this.close}>×</button></header>
      <label><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="m13 13 5 5"/></svg>
        <input type="search" role="combobox" placeholder=${prompt} aria-label=${prompt} aria-expanded="true"
          aria-controls="choices" aria-activedescendant=${current} autocomplete="off" spellcheck="false"
          @input=${(e:Event) => {
            e.stopPropagation()
            this.stack = []
            this.query = this.input.value
            this.refresh()
          }}>
        <small aria-live="polite">${count.toLocaleString()}</small>
      </label>
      ${folder ? html`<nav><button @click=${() => { this.stack.pop(); this.refresh() }}>‹ ${folder.label}</button></nav>`
        : filter ? html`<nav>${[false,true].map(all => html`<button aria-pressed=${this.all === all}
          @click=${() => { this.all = all; this.refresh() }}>${all ? 'All settings' : 'Available'}</button>`)}</nav>` : nothing}
      <div id="choices" tabindex="-1" role="listbox" aria-label=${title} aria-activedescendant=${current} @scroll=${this.more}>
        ${this.rows.length ? this.rows.slice(0,this.limit).map((row,i) => html`
          ${row.group && row.group !== this.rows[i-1]?.group ? html`<h4>${row.group}</h4>` : nothing}
          <div id=${'item'+i} role="option" aria-disabled=${!!row.blocked} aria-selected=${i === this.active}
            ?data-connected=${row.connected} @click=${() => this.pick(row)}>
            <span>${row.label}${row.path ? html`<small>${row.path}</small>` : nothing}</span>
            <b>${row.blocked ?? row.value}${row.folder ? '  ›' : ''}</b>
          </div>`) : html`<p>No matches</p>`}
      </div>
      ${drill ? html`<footer>
        ${disconnect ? html`<button @click=${() => { this.close(); disconnect() }}>Disconnect</button>` : nothing}
        <button @click=${() => { this.close(); drill() }}>Sens0R Matrix ↗</button>
      </footer>` : nothing}
    </section>`
  }
}
customElements.define('route-picker',RoutePicker)
