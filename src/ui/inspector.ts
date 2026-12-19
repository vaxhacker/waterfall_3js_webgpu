import { LitElement, css, html } from 'lit'
import {
  beds,
  balls,
  looks,
  paths,
  regions,
  weatherTypes,
  detail,
  liquids,
  models,
  sizes,
  skies,
  spaces,
  type Parameter,
  type Settings,
} from '../sim/settings'
import { emit } from './fields'
import { icon } from './icons'
import { action, shared } from './shared'

const tabs = ['Fluid', 'World', 'Render'] as const
export class FlowInspector extends LitElement {
  static override properties = {
    settings: { attribute: false },
    tab: { state: true },
    expanded: { state: true },
  }
  declare settings: Settings
  declare tab: (typeof tabs)[number]
  declare expanded: string
  constructor() {
    super()
    this.tab = 'Fluid'
    this.expanded = ''
  }
  static override styles = [
    shared,
    css`
      :host {
        display: block;
        min-height: 0;
      }
      section {
        display: flex;
        flex-direction: column;
        max-height: inherit;
        overflow: hidden;
      }
      header,
      nav {
        display: flex;
        align-items: center;
        flex: none;
      }
      header {
        padding: 13px 11px 5px 20px;
      }
      nav {
        padding: 0 14px;
        border-bottom: 1px solid #ffffff1c;
        gap: 6px;
      }
      nav button {
        position: relative;
        color: #afbdc0;
        font-size: 13px;
        font-weight: 550;
        background: none;
        border-radius: 0;
        flex: 1;
        height: 42px;
      }
      nav button[aria-pressed='true'] {
        color: var(--aqua);
      }
      nav button[aria-pressed='true']:after {
        content: '';
        height: 2px;
        position: absolute;
        bottom: -1px;
        left: 5px;
        right: 5px;
        border-radius: 3px;
        background: var(--aqua);
        box-shadow: 0 0 12px #53edd354;
      }
      article {
        overscroll-behavior: contain;
        overflow: auto;
        scrollbar-width: thin;
        scrollbar-color: #efffff38 transparent;
        padding: 17px 20px 20px;
        display: flex;
        flex-direction: column;
        gap: 15px;
        color: #dce6e8;
      }
      article > * {
        flex: none;
      }
      flow-select + flow-slider {
        margin-top: 4px;
      }
      .advanced {
        margin: 0 -20px -15px;
        padding: 0 20px;
        justify-content: space-between;
        border-top: 1px solid #ffffff1a;
        min-height: 46px;
        border-radius: 0;
        font-size: 13px;
        font-weight: 500;
      }
      .advanced:last-child {
        margin-bottom: -10px;
      }
      .advanced.open {
        margin-bottom: 0;
        border-bottom: 1px solid #ffffff1a;
      }
      .toggle {
        justify-content: space-between;
        font-size: 13px;
        background: none;
        color: inherit;
      }
      .switch {
        display: flex;
        width: 30px;
        border-radius: 12px;
        background: #ffffff31;
        padding: 3px;
      }
      .switch:before {
        content: '';
        width: 12px;
        height: 12px;
        background: #e8eeee;
        border-radius: 50%;
      }
      [aria-pressed='true'] .switch {
        justify-content: end;
        background: var(--aqua);
      }
      [aria-pressed='true'] .switch:before {
        background: #142020;
      }
      small {
        font-size: 12px;
        line-height: 1.55;
        color: #b2caca;
      }
      @media (max-height: 780px) {
        article {
          gap: 11px;
          padding-top: 14px;
        }
        header {
          padding-top: 8px;
          padding-bottom: 0;
        }
        nav button {
          height: 38px;
        }
      }
    `,
  ]
  private sliders(...keys: Parameter[]) {
    return keys.map((key) => html`<flow-slider .param=${key} .value=${this.settings[key]}></flow-slider>`)
  }
  private select(label: string, field: keyof Settings, options: readonly string[]) {
    return html`<flow-select
      .label=${label}
      .field=${field}
      .options=${options}
      .value=${this.settings[field]}
    ></flow-select>`
  }
  private toggle(label: string, field: keyof Settings) {
    return html`<button
      class="toggle"
      aria-pressed=${this.settings[field]}
      @click=${() => emit(this, 'tune', { [field]: !this.settings[field] })}
    >
      ${label}<span class="switch"></span>
    </button>`
  }
  private group(label: string, fields: unknown) {
    const open = this.expanded === label
    return html`<button
        class="advanced ${open ? 'open' : ''}"
        aria-expanded=${open}
        @click=${(e: Event) => {
          const button = e.currentTarget as HTMLElement
          this.expanded = open ? '' : label
          if (!open) void this.updateComplete.then(() => button.scrollIntoView({ block: 'start' }))
        }}
      >
        ${label} ${icon(open ? 'up' : 'down', 16)}</button
      >${open ? fields : ''}`
  }
  private renderTab() {
    if (this.tab === 'Fluid')
      return html`
        ${this.select('Liquid', 'liquid', Object.keys(liquids))}
        ${this.sliders('flow', 'fluidity', 'viscosity', 'tension', 'ripple', 'vibrance')}
        ${this.group(
          'Lip & envelope',
          html`${this.sliders('lip', 'reach', 'breakup', 'pulse', 'attack', 'hold', 'decay')}
            <small
              >Raise envelope depth for a stronger pulse. At 100% the cascade cycles from zero to full
              flow.</small
            >`,
        )}
        ${this.group('Spray & droplets', this.sliders('foam', 'spray', 'beads', 'stretch', 'variance', 'discharge'))}
        ${this.group('Stones & balls', html`${this.select('Float tool · material', 'ball', balls)}${this.sliders('radius', 'dropHeight', 'bounce', 'force', 'spin', 'buoyancy', 'gravity')}`)}
        ${this.group('Advanced physics', this.sliders('travel', 'waveK', 'phase', 'harmonic', 'chaos', 'damping', 'ior', 'density', 'absorption'))}
      `
    if (this.tab === 'World')
      return html`
        ${this.select('Landscape', 'region', regions)}
        ${this.select('Surface', 'bed', beds)}${this.select('Space', 'space', spaces)}
        ${!['Gorge', 'Orbit'].includes(this.settings.space) ? this.sliders('warp') : ''}
        ${this.sliders('gravity', 'wind')}
        ${this.group('Weather & storms', html`${this.select('Weather', 'weather', weatherTypes)}${this.sliders('rain', 'slant', 'fallSpeed', 'flakes', 'fluff', 'lightning', 'mist', 'wetness')}`)}
        ${this.group('Ice waterfall', this.sliders('freeze', 'icicles', 'frost', 'translucency'))}
        ${this.group('Campfire & steam', html`${this.toggle('Campfire', 'fire')}${this.sliders('flame', 'warmth', 'firePower', 'flicker', 'embers', 'smoke', 'steam')}<small>Use Stick to heat the wood, pull it out and quench it in the pool.</small>`)}
        ${this.group('Vegetation & hemp', html`${this.toggle('Vegetation', 'foliage')}${this.sliders('shrubs', 'grass', 'hemp', 'hempHeight', 'hempLeaf', 'sway', 'autumn', 'leafFall')}`)}
        ${this.group('Sky & sunlight', html`${this.select('Lighting', 'sky', skies)}${this.sliders('sun', 'elevation', 'sunlight', 'mist', 'wetness')}`)}
      `
    return html`
      ${this.select('Texture mode', 'look', looks)}
      ${this.select('Resolution · longest edge', 'size', sizes)}
      ${['8K', '16K'].includes(this.settings.size) ? html`<small>Large render targets use significant GPU memory. The device limit applies.</small>` : ''}
      ${this.select('Wave mesh & particles', 'quality', detail)}
      ${this.group('Camera & motion', html`${this.select('Camera path', 'path', paths)}${this.sliders('drift', 'smoothing', 'fov', 'roll', 'focus', 'aperture')}${this.toggle('Cinema bars', 'bars')}${this.toggle('Upside down', 'inverted')}<small>Fly with WASD and Q / E. Shift boosts speed. R resets the camera.</small>`)}
      ${this.group('Light & texture', this.sliders('exposure', 'reflection', 'normal', 'bloom', 'shafts', 'textureScale', 'grain'))}
      ${this.select('Shading view', 'model', models)}
      ${this.toggle('Ray-traced refraction', 'trace')}${this.toggle('Anti-aliasing · FXAA', 'aa')}
      ${this.toggle('Ambient occlusion', 'ao')}${this.toggle('Sun shadows', 'shadows')}
    `
  }
  protected override render() {
    return html`<section class="glass">
      <header>
        <h2>${icon('sliders', 19)} Simulation</h2>
        <span class="muted"
          >${action('reset', 'Reset preset', () => emit(this, 'reset-all', null), 17)}
          ${action('minus', 'Minimize controls', () => emit(this, 'minimize', null), 18)}</span
        >
      </header>
      <nav>
        ${tabs.map(
          (tab) =>
            html`<button
              aria-pressed=${tab === this.tab}
              @click=${() => {
                this.tab = tab
                this.renderRoot.querySelector('article')?.scrollTo(0, 0)
              }}
            >
              ${tab}
            </button>`,
        )}
      </nav>
      <article>${this.renderTab()}</article>
    </section>`
  }
}
customElements.define('flow-inspector', FlowInspector)
