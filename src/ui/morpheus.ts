import { html, LitElement, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { SlideOptions } from '@waterfallsim/studio/scene/slides'
import { emit } from '@waterfallsim/studio/ui/events'
import { morphTraces } from '@waterfallsim/studio/ui/morph-traces'
import styles from './styles/morpheus.css'

/** The editor owns the cue. Scrubbing only moves its playhead. */
class MorpheusDevice extends LitElement {
  static override properties = {
    options: { attribute: false },
    elapsed: { attribute: false },
    off: { type: Boolean },
  }
  static override styles = styles
  declare options: SlideOptions
  /** Where the playhead stands. Without one there is nothing to scrub. */
  declare elapsed: number | undefined
  /** The last scene leads nowhere. */
  declare off: boolean

  private scope() {
    const { streams, curves, light, spread } = morphTraces(this.options)
    const field = streams.join('')
    const offset = 3.8 * spread
    return svg`<svg viewBox="0 0 300 64" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="beam">
          <stop stop-color="#21e8f4"/><stop offset=".47" stop-color="#81ffdb"/>
          <stop offset=".68" stop-color="#ffa6dd"/><stop offset="1" stop-color="#ffba5a"/>
        </linearGradient>
        <pattern id="tick" width="15" height="16" patternUnits="userSpaceOnUse">
          <path d="M0 16V0H15" stroke="#254557" fill="none"/>
        </pattern>
      </defs>
      <rect width="300" height="64" fill="url(#tick)"/>
      <g fill="none" stroke-linejoin="round">
        ${
          spread
            ? svg`<g opacity=${spread * 0.63}>
          <path d=${field} stroke="#ff48a2" transform=${'translate(0 ' + offset + ')'}/>
          <path d=${field} stroke="#4edaff" transform=${'translate(0 ' + -offset + ')'}/>
        </g>`
            : nothing
        }
        ${light ? svg`<path d=${field} stroke="#cefbff" stroke-width=${1 + light * 5} opacity=${light * 0.19}/>` : nothing}
        <path d=${field} stroke="url(#beam)" stroke-width=".9" opacity=${0.53 + light * 0.42}/>
        ${curves.map((d, i) => svg`<path class=${'lane lane' + i} d=${d}/>`)}
      </g>
    </svg>`
  }

  protected override render() {
    const { options, elapsed } = this
    const seconds = options.out + options.in
    const position = Math.max(0, Math.min(elapsed ?? 0, seconds))
    const seek = elapsed !== undefined && seconds > 0
    const cascade = options.mode === 'Cascade morph'
    const help =
      'Scrub this transition on the timeline. The fine lines show the blend on a reference waterfall.'
    return html`<article aria-label="Morpheus">
      <header>
        <h3><svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true">
          <path d="M1 15L6 3H9L12 10L17 3H20L17 15" fill="none" stroke="#67eedf" stroke-width="2.8"/>
          <path d="M6 15L9 9L12 15L15 10" fill="none" stroke="#ff957e" stroke-width="1.6"/>
        </svg>Morpheus</h3>
        <slot name="preset"></slot><slot name="reset"></slot>
      </header>
      <div class="scope">
        ${guard([options], () => this.scope())}
        <div class="scale" aria-hidden="true"></div>
        ${
          seek
            ? html`
          ${options.out && options.in ? html`<span class="split" style=${'left:' + ((100 * options.out) / seconds) + '%'}></span>` : nothing}
          <input type="range" aria-label="Scrub morph" aria-description=${help} data-tip=${help}
            min="0" step="any" max=${seconds} .value=${String(position)}
            aria-valuetext=${position.toFixed(2) + ' of ' + seconds.toFixed(2) + ' seconds'}
            @input=${(e: Event) => emit(this, 'scrub-morph', (e.currentTarget as HTMLInputElement).valueAsNumber)}/>
        `
            : nothing
        }
      </div>
      <div class="legend">
        ${
          cascade
            ? html`<span class="lane0">Water</span><span class="lane1">Light</span><span class="lane2">Lens</span>`
            : html`<span class="lane0">Soft morph</span>`
        }
        <time>${
          seek
            ? position.toFixed(2) + ' / ' + seconds.toFixed(2) + ' s'
            : this.off
              ? 'Exit off'
              : seconds.toFixed(2) + ' s'
        }</time>
      </div>
      <div class="matrix"><slot></slot></div>
    </article>`
  }
}
customElements.define('morpheus-device', MorpheusDevice)
