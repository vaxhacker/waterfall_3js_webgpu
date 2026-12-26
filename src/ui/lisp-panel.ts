import { LitElement, html, nothing, svg } from 'lit'
import type { Value } from '../sim/lisp'
import { controls } from '../sim/settings'
import { emit } from './events'
import type { AnswerFeed } from './lisp-answer'
import { reading, isNumber } from './lisp-names'
import type { Shown } from './lisp-shown'
import type { Panel } from './lisp-studio'
import styles from './styles/lisp-panel.css'

export type View = Extract<Shown, { kind: 'panel' }>
export interface Action { code: string; state: Map<string, Value> }
let serial = 0
const ids = new WeakMap<View, number>()
export class LispPanel extends LitElement {
  static override styles = styles
  static override properties = { view: { attribute: false }, feed: { attribute: false } }
  declare view: View
  declare feed: AnswerFeed
  private readonly tabs = new WeakMap<Panel, number>()
  private readonly samples = new WeakMap<Panel, number[]>()
  private unsubscribe?: () => void
  get number() {
    if (!ids.has(this.view)) ids.set(this.view, ++serial)
    return ids.get(this.view)!
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.subscribe()
  }
  override disconnectedCallback() {
    this.unsubscribe?.()
    if (this.view) this.feed.panels.delete(this.number)
    super.disconnectedCallback()
  }
  private subscribe() {
    this.unsubscribe = this.feed.read(() => this.requestUpdate())
    this.feed.panels.set(this.number, this)
  }
  protected override firstUpdated() {
    this.subscribe()
    if (this.view.floating) this.float(true)
  }
  float(open: boolean) {
    const frame = this.renderRoot.querySelector('section')
    if (!frame || !this.isConnected) return
    this.view.floating = open
    frame.togglePopover(open)
    this.requestUpdate()
    if (open) frame.focus({ preventScroll: true })
  }
  private draw(panel: Panel): unknown {
    const { feed, view } = this, { title } = panel
    switch (panel.kind) {
      case 'native': return html`<div class="native">
        <button @click=${() => emit(this, 'open-app', panel.id)}>Open ${title} ↗</button>
        <div class="editor">${feed.hostApp?.render(panel.id) ?? 'This view needs the simulator.'}</div>
      </div>`
      case 'control': return html`<lisp-answer .feed=${feed} .lines=${[{ text: title, shown: panel.shown }]} fresh></lisp-answer>`
      case 'button': return html`<button class="action" @click=${() => emit<Action>(this, 'lisp-action', { code: panel.action, state: view.state })}>${title}</button>`
      case 'label': return html`<strong>${title}</strong>`
      case 'plot': case 'meter': {
        const { field } = panel
        if (!feed.settings || !isNumber(field)) return nothing
        const value = feed.settings[field]
        const [, min, max] = controls[field]
        const points = this.samples.get(panel) ?? []
        points.push(30 - 30 * (value - min) / (max - min || 1))
        if (points.length > 100) points.shift()
        this.samples.set(panel, points)
        return html`<output>${reading(field, value)}${panel.kind === 'plot'
          ? svg`<svg viewBox="0 0 100 30" preserveAspectRatio="none"><polyline vector-effect="non-scaling-stroke" fill="none" stroke="currentColor" points=${points.map((y, i) => i + ',' + y).join(' ')} /></svg>`
          : html`<meter min=${min} max=${max} value=${value}></meter>`}</output>`
      }
      case 'layout': {
        const { children, layout } = panel
        if (layout === 'tabs') {
          const selected = this.tabs.get(panel) ?? 0
          return html`<nav>${children.map((child, index) => html`<button aria-pressed=${selected === index}
            @click=${() => { this.tabs.set(panel, index); this.requestUpdate() }}>${child.title}</button>`)}</nav>
            ${this.draw(children[selected]!)}`
        }
        return html`<div class=${layout}>${children.map(child => html`<div>${this.draw(child)}</div>`)}</div>`
      }
    }
  }
  protected override render() {
    const { panel, floating } = this.view
    return html`<section popover="manual" tabindex="-1" aria-label=${panel.title}
        @dismiss=${(e: Event) => { e.stopPropagation(); this.float(false) }}
        @keydown=${(e: KeyboardEvent) => { if (floating && e.key === 'Escape') { e.stopPropagation(); this.float(false) } }}>
      <header><b>${this.number} · ${panel.title}</b>
        <button @click=${() => this.float(!floating)}>${floating ? 'Return inline' : 'Detach'}</button></header>
      ${this.draw(panel)}
    </section>`
  }
}
customElements.define('lisp-panel', LispPanel)
