import { html, LitElement } from 'lit'
import { foundation } from './foundation'
import { emit } from './events'
import tbar from './styles/bash-tbar.css'
import lever from './styles/switcher-lever.css'

/** The host decides whether travel previews a cue or moves the program fader. */
class SwitcherLever extends LitElement {
  static override styles = [...foundation, tbar, lever]
  static override properties = { position: { type: Number }, hint: {} }
  declare position: number
  declare hint: string

  private key(e: KeyboardEvent) {
    const step = e.shiftKey ? .1 : .01
    const by = { ArrowUp: step, ArrowRight: step, ArrowLeft: -step, ArrowDown: -step }[e.key]
    if (by === undefined && e.key !== 'Home' && e.key !== 'End') return
    e.preventDefault()
    e.stopPropagation()
    const next = by === undefined ? (e.key === 'End' ? 1 : 0) : this.position + by
    emit(this, 'bar-seek', Math.min(1, Math.max(0, next)))
  }
  protected override render() {
    const p = this.position
    return html`<b data-near=${p >= .5}>B</b>
      <div class="travel" style=${`--mix:${p}`}>
        <div class="sleeve" aria-hidden="true"></div>
        <div class="lever" aria-hidden="true"></div>
        <input type="range" min="0" max="1" step=".01" .value=${String(p)} aria-label="T-bar" aria-orientation="vertical"
          aria-valuetext=${`${Math.round(p * 100)}% B`} data-tip=${this.hint} aria-description=${this.hint}
          @keydown=${this.key}
          @input=${(e: Event) => emit(this, 'bar-slide', (e.target as HTMLInputElement).valueAsNumber)}/>
      </div>
      <b data-near=${p < .5}>A</b>`
  }
}
customElements.define('switcher-lever', SwitcherLever)
