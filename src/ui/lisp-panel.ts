import { inputDispatcher } from '../controls/input-dispatcher'
import { LitElement, html, nothing, svg } from 'lit'
import type { ScriptFunction } from '../sim/waterfall-script'
import { controls } from '../sim/settings'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { appGlyph } from './app-directory'
import { emit } from './events'
import type { AnswerFeed } from './lisp-answer'
import { reading, isNumber } from './lisp-names'
import type { Shown } from './lisp-shown'
import type { Panel } from './lisp-studio'
import styles from './styles/lisp-panel.css'

export type View = Extract<Shown, { kind: 'panel' }>
export interface Action { code: string; label?: string; callback?: ScriptFunction }
let serial = 0
const ids = new WeakMap<View, number>()
const tabs = new WeakMap<Panel, number>()
function followsScene(panel: Panel): boolean {
  return panel.kind === 'native' || panel.kind === 'plot' || panel.kind === 'meter'
    || (panel.kind === 'layout' && panel.children.some(followsScene))
}

export class LispPanel extends LitElement {
  static override styles = styles
  static override properties = { view: { attribute: false }, feed: { attribute: false } }
  declare view: View
  declare feed: AnswerFeed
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
    if (followsScene(this.view.panel)) this.unsubscribe = this.feed.read(() => this.requestUpdate())
    this.feed.panels.set(this.number, this)
  }
  protected override firstUpdated() {
    this.subscribe()
  }
  private navigate(event: KeyboardEvent, panel: Panel, index: number, count: number) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? count - 1 :
      event.key === 'ArrowLeft' ? (index + count - 1) % count : event.key === 'ArrowRight' ? (index + 1) % count : undefined
    if (next === undefined) return
    event.preventDefault()
    event.stopPropagation()
    tabs.set(panel, next)
    this.requestUpdate()
    const bar = (event.currentTarget as HTMLElement).parentElement!
    bar.querySelectorAll('button')[next]?.focus()
  }
  private draw(panel: Panel, path = 'root'): unknown {
    const { feed } = this, { title } = panel
    switch (panel.kind) {
      case 'native': return html`<div class="editor">${feed.hostApp?.render(panel.id) ?? 'This view needs the simulator.'}</div>`
      case 'control': return guard([panel, feed], () => html`<lisp-answer .feed=${feed} .lines=${[{ text: title, shown: panel.shown }]} fresh></lisp-answer>`)
      case 'launch': return html`<button class="action" @click=${() => this.isConnected && emit<Action>(this, 'lisp-action', { code: 'open(' + JSON.stringify(panel.id) + ')' })}>${title}</button>`
      case 'button': return html`<button class="action" @click=${() => this.isConnected && emit<Action>(this, 'lisp-action', { code: panel.action.source, label: title, callback: panel.action })}>${title}</button>`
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
          const selected = tabs.get(panel) ?? 0
          const child = children[selected]!
          return html`<div role="tablist" aria-label=${title}>
            ${children.map((item, index) => html`<button role="tab" id=${path + '-' + index}
              aria-selected=${selected === index} tabindex=${selected === index ? 0 : -1}
              aria-controls=${path}
              @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.navigate(e, panel, index, children.length))}
              @click=${() => { tabs.set(panel, index); this.requestUpdate() }}>${item.title}</button>`)}
          </div>
          <div role="tabpanel" id=${path} aria-labelledby=${path + '-' + selected}>
            ${keyed(child, this.draw(child, path + '-' + selected + '-body'))}
          </div>`
        }
        return html`<div class=${layout}>${children.map((child, i) => html`<div>${this.draw(child, path + '-' + i)}</div>`)}</div>`
      }
    }
  }
  protected override render() {
    const { panel } = this.view
    return html`<section aria-label=${panel.title} @dismiss=${(e: Event) => e.stopPropagation()}>
      <header>
        ${panel.kind === 'native' ? svg`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${appGlyph(panel.id)} /></svg>` : nothing}
        <b>${panel.title}</b><span>#${this.number}</span>
      </header>
      ${this.draw(panel)}
    </section>`
  }
}
customElements.define('lisp-panel', LispPanel)
