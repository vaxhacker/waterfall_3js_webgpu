import { css, html, LitElement, nothing } from 'lit'
import { presets } from '../sim/settings'
import { category, note } from '../sim/gallery'
import { emit } from './fields'
import { icon } from './icons'
import { shared } from './shared'

const groups = [...new Set(presets.map((item) => category(item.name)))]
export type Preview = (canvas: HTMLCanvasElement, index: number) => () => void

export class PresetBrowser extends LitElement {
  static override properties = { index: { type: Number }, group: { state: true }, hover: { state: true } }
  declare index: number
  declare group: string
  declare hover: number
  preview?: Preview
  private pending = 0
  private stop: (() => void) | undefined
  constructor() {
    super()
    this.hover = -1
    this.group = 'All scenes'
  }
  static override styles = [
    shared,
    css`
      :host {
        position: absolute;
        top: 54px;
        width: min(300px, 88vw);
        left: 50%;
        transform: translateX(-50%);
        z-index: 5;
      }
      section {
        padding: 8px;
      }
      select {
        padding: 9px;
        background: #061618a8;
        width: 100%;
        border-radius: 8px;
      }
      option {
        color: white;
        background: #10272b;
      }
      article {
        max-height: calc(100dvh - 177px);
        overflow: auto;
        scrollbar-width: thin;
        overscroll-behavior: contain;
      }
      h3 {
        margin: 14px 10px 6px;
        font-size: 11px;
        color: var(--aqua);
        text-transform: uppercase;
        letter-spacing: 0.14em;
      }
      button {
        display: flex;
        justify-content: space-between;
        text-align: left;
        padding: 8px 10px;
        width: 100%;
      }
      button:hover,
      button:focus-visible {
        background: #ffffff26;
      }
      small,
      p {
        font-size: 12px;
        color: #c7d6d9;
        display: block;
        margin-top: 2px;
      }
      aside {
        position: absolute;
        left: calc(100% + 10px);
        top: 0;
        width: min(342px, calc(50vw - 172px));
        padding: 8px;
        pointer-events: none;
      }
      canvas {
        width: 100%;
        aspect-ratio: 16/9;
        display: block;
        border-radius: 10px;
        background: #132224;
      }
      b,
      p {
        display: block;
        margin: 8px 6px 3px;
      }
      [hidden] {
        display: none;
      }
      @media (max-width: 855px) {
        aside {
          display: none;
        }
      }
    `,
  ]
  private end() {
    clearTimeout(this.pending)
    this.hover = -1
    this.stop?.()
    this.stop = undefined
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.end()
  }
  private cue(i: number) {
    if (this.hover === i || matchMedia('(max-width:855px)').matches) return
    this.end()
    this.pending = window.setTimeout(() => {
      this.hover = i
      const canvas = this.renderRoot.querySelector('canvas')!
      this.stop = this.preview?.(canvas, i)
    }, 160)
  }
  protected override render() {
    const scene = presets[this.hover]
    return html`<section class="glass">
        <select
          aria-label="Preset category"
          @change=${(e: Event) => {
            this.end()
            this.group = (e.target as HTMLSelectElement).value
            this.renderRoot.querySelector('article')?.scrollTo(0, 0)
          }}
        >
          ${['All scenes', ...groups].map((group) => html`<option value=${group}>${group} · ${group === 'All scenes' ? presets.length : presets.filter((p) => category(p.name) === group).length}</option>`)}
        </select>
        <article @pointerleave=${this.end}>
          ${groups
            .filter((group) => this.group === 'All scenes' || group === this.group)
            .map(
              (group) =>
                html`<h3>${group}</h3>
                  ${presets.map((item, i) =>
                    category(item.name) === group
                      ? html`<button
                          aria-pressed=${this.index === i}
                          aria-describedby=${this.hover === i ? 'watch' : nothing}
                          @pointerenter=${() => this.cue(i)}
                          @pointerleave=${this.end}
                          @focus=${() => this.cue(i)}
                          @blur=${this.end}
                          @click=${() => emit(this, 'choose', i)}
                        >
                          <span
                            >${item.name}<small
                              >${item.description}${item.options.lightning ? ' · Flashes' : ''}</small
                            ></span
                          >${this.index === i ? icon('check', 16) : nothing}
                        </button>`
                      : nothing,
                  )}`,
            )}
        </article>
      </section>
      <aside id="watch" class="glass" role="tooltip" ?hidden=${!scene}>
        <canvas width="384" height="216" aria-label="Live preset preview"></canvas>
        ${
          scene
            ? html`<b>${scene.name}</b>
                <p>${note(scene.name)}</p>`
            : nothing
        }
      </aside>`
  }
}
customElements.define('preset-browser', PresetBrowser)
