import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { icon } from '@waterfallsim/studio/ui/icons'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import type { StudioState, Tool } from '@calastudio/sdk/state'
import {
  inks,
  palettes,
  opening,
  sameColors,
  settings,
  type Design,
  type Ink,
} from '@calastudio/sdk/document'
import { installPainter } from '@calastudio/sdk/painter'
import { installSheet } from '@calastudio/sdk/sheet'
import { installCurrent } from '@calastudio/sdk/overlay'
import { ParameterControl } from '@calastudio/sdk/controls'
import { bench, proof } from '@calastudio/sdk/bench'
import { wall } from '@calastudio/sdk/wall'
import { folio } from '@calastudio/sdk/folio'
import { trace, portName, lights, bendLabel } from '@calastudio/sdk/flow'
import { CourtyardPainter } from '@calastudio/sdk/room'
import styles from './tools.css'

type ToolLabel = Readonly<Pick<DesktopApp, 'title' | 'width' | 'icon'>>
const label = (title: string, icon: DesktopApp['icon'], width: number): ToolLabel =>
  Object.freeze({ title, icon, width })

export const labels: Readonly<Record<Tool, ToolLabel>> = Object.freeze({
  bench: label('Tile Bench', 'gallery', 356),
  wall: label('Wall', 'layers', 654),
  pump: label('Pump', 'meter', 580),
  glazes: label('Glazes', 'droplet', 366),
  painter: label('Painter', 'probe', 382),
  light: label('Light', 'scene', 472),
  folio: label('Folio', 'folder', 432),
})

export class CalaTool extends LitElement {
  static override properties = { state: { attribute: false }, kind: {} }
  static override styles = [...foundation, styles]
  declare state: StudioState
  declare kind: Tool
  private unfollow: (() => void) | undefined
  private readonly speed = new ParameterControl()
  private readonly glow = new ParameterControl()
  private readonly joint = new ParameterControl()
  private readonly shade = new ParameterControl()
  private preview: CourtyardPainter | undefined
  private last: Design | undefined
  private watch() {
    this.unfollow?.()
    if (this.state) this.unfollow = this.state.subscribe(() => this.requestUpdate())
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch()
    window.addEventListener('blur', this.cancel)
    document.addEventListener('visibilitychange', this.visibility)
  }
  override disconnectedCallback() {
    this.unfollow?.()
    this.unfollow = undefined
    this.speed.disconnect()
    this.glow.disconnect()
    this.joint.disconnect()
    this.shade.disconnect()
    this.preview?.clear()
    this.last = undefined
    window.removeEventListener('blur', this.cancel)
    document.removeEventListener('visibilitychange', this.visibility)
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues) {
    if (changes.has('state')) this.watch()
    if (changes.has('kind')) this.last = undefined
  }
  protected override updated() {
    const preview = this.renderRoot.querySelector<HTMLCanvasElement>('.light-preview')
    if (!preview || this.last === this.state.design) return
    this.last = this.state.design
    this.preview ??= new CourtyardPainter()
    this.preview.draw(preview, this.last)
  }
  private visibility = () => {
    if (document.hidden) this.cancel()
  }
  private cancel = () => {
    this.speed.cancel()
    this.glow.cancel()
    this.joint.cancel()
    this.shade.cancel()
  }
  private pump() {
    const state = this.state,
      d = state.design,
      book = state.workshop
    const route = trace(d.turns, d.inlet)
    const paused = state.clock.time.paused
    return html`<div class="pump-face">
      <div class="pump-preview">${proof(state)}</div>
      <div class="glass-meter">
        <span class="meter-label"><i ?data-on=${!paused && d.glow > 0}></i>
          ${!d.glow ? 'Dry' : paused ? 'Paused' : 'Flow'} · ${bendLabel(route)}</span>
        <b>${portName(d.inlet)} <span>→</span> ${portName(route.outlet)}</b>
        <div class="ticks" aria-hidden="true">
          ${Array.from({ length: 24 }, (_, i) => html`<i ?data-lit=${i < d.speed && !paused && d.glow > 0}></i>`)}
        </div>
      </div>
      <button class="transport" title=${paused ? 'Start the stream' : 'Freeze the stream'} @click=${() => state.pause(!paused)}>
        ${icon(paused ? 'play' : 'pause', 20)}<span>${paused ? 'Play' : 'Pause'}</span>
      </button>
      ${this.speed.render(book, 'speed')}
      ${this.glow.render(book, 'glow')}
    </div>`
  }
  private light() {
    const state = this.state,
      d = state.design
    return html`<div class="pad light-face">
      <canvas width="816" height="510" class="light-preview" role="img" aria-label=${`Courtyard at ${d.light}`}></canvas>
      <div class="skies">
        ${lights.map(
          (
            light,
            i,
          ) => html`<button aria-pressed=${light === d.light} @click=${() => state.workshop.patch({ light })}>
          <span class="sky sky-${i}" aria-hidden="true"><i></i></span>
          ${light}
        </button>`,
        )}
      </div>
      <div class="lineup">
        ${this.shade.render(state.workshop, 'shade', false)}
        <button class="reset" aria-label="Reset shade" title="Reset shade" @click=${() => state.workshop.patch({ shade: settings.defaults.shade })}>${icon('reset', 16)}</button>
      </div>
      <p>Light changes the courtyard and its postcards. Your glaze colors stay the same on flat prints.</p>
    </div>`
  }
  private glaze(ink: Ink) {
    const state = this.state,
      book = state.workshop
    const value = state.design.colors[ink]
    return html`<label class="ink">
      <input type="color" aria-label=${ink} .value=${value.toLowerCase()}
        @input=${(e: InputEvent) => state.color(ink, (e.target as HTMLInputElement).value, `ink${ink}`)}
        @blur=${() => book.commit()} @change=${() => book.commit()}>
      ${ink}<code>${value}</code>
    </label>`
  }
  private glazes() {
    const state = this.state,
      d = state.design
    return html`<div class="glaze-face pad">
      <div class="recipe">
        <div class="sample"><cala-sheet .design=${d} shape="repeat"></cala-sheet></div>
        <div><span class="section">${d.motif}</span><p>${d.motif === 'Plain' ? 'Mark colors appear as you paint.' : 'A color change applies to all 96 tiles.'}</p>
          <button class="quiet" @click=${() => state.workshop.patch({ colors: opening.colors })}>${icon('reset', 15)} Reset colors</button>
        </div>
      </div>
      <div class="pigments">${inks.map(ink => this.glaze(ink))}</div>
      <div class="lineup">
        ${this.joint.render(state.workshop, 'grout', false)}
        <button class="reset" aria-label="Reset grout" title="Reset grout" @click=${() => state.workshop.patch({ grout: settings.defaults.grout })}>${icon('reset', 16)}</button>
      </div>
      <span class="section">Palettes</span>
      <div class="palettes">
        ${palettes.map(
          ({ name, colors }) => html`<button aria-pressed=${sameColors(colors, d.colors)}
          @click=${() => state.workshop.patch({ colors })}>
          <span class="ribbon">${inks.slice(0, 4).map(ink => html`<i style=${`background:${colors[ink]}`}></i>`)}</span>
          <span>${name} ${sameColors(colors, d.colors) ? icon('check', 14) : nothing}</span>
        </button>`,
        )}
      </div>
    </div>`
  }

  protected override render() {
    if (!this.state) return nothing
    const focus = (key: string) => (n: number) =>
      this.renderRoot.querySelector<HTMLElement>(`[data-${key}="${n}"]`)?.focus()
    switch (this.kind) {
      case 'bench':
        return bench(this.state, focus('n'))
      case 'wall':
        return wall(this.state, focus('port'))
      case 'folio':
        return folio(this.state, name =>
          this.renderRoot.querySelector<HTMLInputElement>(`[data-open="${name}"]`)?.click(),
        )
      case 'painter':
        return html`<cala-painter .state=${this.state}></cala-painter>`
      case 'pump':
        return this.pump()
      case 'light':
        return this.light()
      case 'glazes':
        return this.glazes()
      default:
        return nothing
    }
  }
}

export function installTools() {
  installSheet()
  installPainter()
  installCurrent()
  if (!customElements.get('cala-tool')) customElements.define('cala-tool', CalaTool)
}

export function studioTool(kind: Tool, state: StudioState): DesktopApp {
  installTools()
  return {
    id: `cala-${kind}`,
    ...labels[kind],
    view: () => html`<cala-tool .state=${state} kind=${kind}></cala-tool>`,
    closed: () => {
      if (!state.workshop.previewing) state.workshop.commit()
      state.inspect()
    },
  }
}
export function studioTools(state: StudioState): DesktopApp[] {
  return (Object.keys(labels) as Tool[]).map(kind => studioTool(kind, state))
}
