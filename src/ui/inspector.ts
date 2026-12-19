import { advice } from './advice'
import { fixtures, lampParts } from '../sim/lighting'
import { frequency, oscillator, type Channel } from '../sim/modulation'
import { controls, shapes, themes } from '../sim/settings'
import { LitElement, css, html, svg } from 'lit'
import {
  planetTypes,
  moonTypes,
  boltTypes,
  stocks,
  beds,
  filters,
  distortions,
  balls,
  shelters,
  horizons,
  looks,
  demos,
  plumageLevels,
  lettering,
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

const formatAdvice: Record<Settings['filter'], string> = {
  None: '',
  JPEG: 'Quantized brightness, shared block color and edge ringing.',
  GIF: 'Eight red and green levels, four blue levels and ordered dithering.',
  Interlaced: 'Alternate rows shift between clear and softened fields.',
  'BBS ANSI':
    'Seven bitmap glyphs selected by brightness with a 16-color terminal palette. Try a block size near 10 px.',
  CRT: 'Simulated phosphor stripes and scanlines. Pixel block sets stripe width.',
  'Game Boy': 'Four shades of green sampled on a square grid.',
  VHS: 'Scanline noise and channel bleed.',
  DOS: 'Sixteen EGA colors with a black, cyan and magenta shadow ramp.',
  VGA: 'A 320 by 200 style raster with a 216-color cube and a gray ramp.',
  Halftone: 'An ink dot in each cell grows as the image darkens.',
}
const tabs = ['Fluid', 'World', 'Motion', 'LFO', 'Render'] as const
export class FlowInspector extends LitElement {
  static override properties = {
    settings: { attribute: false },
    time: { type: Number },
    tab: { state: true },
    expanded: { state: true },
  }
  declare settings: Settings
  declare time: number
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
      .scope {
        background: #010a10a6;
        display: block;
        width: 100%;
        border-radius: 7px;
        color: var(--aqua);
      }
      .scope.b {
        color: #ffb471;
      }
      .maplist {
        display: flex;
        gap: 4px;
        flex-wrap: wrap;
      }
      .maplist button {
        padding: 4px 7px;
        background: #ffffff15;
        font-size: 12px;
      }
      nav {
        padding: 0 9px;
        border-bottom: 1px solid #ffffff1c;
        gap: 6px;
      }
      nav button {
        border-radius: 0;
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
        background: transparent;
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
      .replay {
        padding: 9px;
        color: var(--aqua);
        border: 1px solid #ffffff29;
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
          border-radius: 0;
          height: 38px;
        }
      }
    `,
  ]
  private sliders(...keys: Parameter[]) {
    return keys.map(
      (key) =>
        html`<flow-slider
          .param=${key}
          .mask=${this.settings.routes[key] ?? 0}
          .value=${this.settings[key]}
        ></flow-slider>`,
    )
  }
  private select(label: string, field: Exclude<keyof Settings, 'routes'>, options: readonly string[]) {
    return html`<flow-select
      .label=${label}
      .field=${field}
      .options=${options}
      .value=${this.settings[field]}
    ></flow-select>`
  }
  private toggle(label: string, field: Exclude<keyof Settings, 'routes'>) {
    return html`<button
      class="toggle"
      data-tip=${advice[field]}
      aria-description=${advice[field]}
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
  private oscillator(id: Channel) {
    const s = this.settings
    const hz = frequency(s, id)
    const points = Array.from(
      { length: 129 },
      (_, i) => `${i * 2},${34 - oscillator(s, id, this.time + (i - 64) / 64 / hz) * 28}`,
    ).join(' ')
    const bit = id === 'A' ? 1 : 2
    return html`<strong>LFO ${id} · ${hz.toFixed(2)} Hz</strong>
      ${svg`<svg class="scope ${id === 'B' ? 'b' : ''}" viewBox="0 0 256 68"><path d="M0 34H256 M128 0V68" stroke="#ffffff47"/><polyline stroke="currentColor" fill="none" stroke-width="1.6" points=${points}/><circle cx="128" cy=${34 - 28 * oscillator(s, id, this.time)} r="3" fill="currentColor"/></svg>`}
      ${this.select('Waveform', `shape${id}`, shapes)} ${this.toggle('Sync to tempo', `sync${id}`)}
      ${this.sliders(s[`sync${id}`] ? `division${id}` : `rate${id}`, `depth${id}`, `phase${id}`)}
      <div class="maplist">
        ${(Object.keys(s.routes) as Parameter[]).filter((k) => s.routes[k]! & bit).map((key) => html`<button @click=${() => emit(this, 'map-lfo', { key, bit })}>${controls[key][0]} ×</button>`)}
      </div>`
  }
  private renderTab() {
    if (this.tab === 'LFO')
      return html`<small
          >Tap A or B next to a slider to animate it. Depth sets the fraction of its range. Pause freezes
          both signals.</small
        >${this.sliders('tempo')}${this.oscillator('A')}${this.oscillator('B')}<button
          class="replay"
          @click=${() => emit(this, 'tune', { routes: {} })}
        >
          Clear all mappings
        </button>`
    if (this.tab === 'Motion')
      return html` ${this.select('Camera path', 'path', paths)}
        ${this.sliders('timeScale', 'intro', 'settle', 'breath', 'breathPeriod')}
        <button class="replay" @click=${() => emit(this, 'replay', null)}>Replay entrance</button>
        ${this.group('Camera travel', this.sliders('drift', 'panArc', 'tiltArc', 'rollArc', 'push', 'crane', 'smoothing', 'zoomRise'))}
        ${this.group('Wind & gusts', this.sliders('wind', 'sway', 'breeze', 'bearing', 'gust', 'gustPeriod', 'windScale', 'flutter'))}
        ${this.group('Plants & falling leaves', this.sliders('hempFlex', 'grassFlex', 'fernFlex', 'leafFall', 'leafSpeed', 'swirl', 'twirl'))}
        ${this.group('Leaf shower', this.sliders('leafFall', 'leafSize', 'leafSpeed', 'leafLift', 'leafCurl', 'twirl', 'swirl', 'leafSpread', 'leafDepth', 'leafClusters', 'leafGold', 'autumn'))}
        ${this.group('Water & mist', this.sliders('eddies', 'mistDrift', 'swell', 'current', 'travel', 'ripple'))}
        ${this.group('Experimental math', html`${this.select('Distortion', 'pattern', distortions)}${this.sliders('pi', 'folds', 'rate', 'frequency', 'amplitude', 'chaos')}<button class="replay" @click=${() => emit(this, 'tune', { pi: Math.PI })}>Restore π</button>`)}
        <small
          >Reduced motion on your device disables automatic sway. Drift arc and pitch affect the Drift
          path.</small
        >`
    if (this.tab === 'Fluid')
      return html`
        ${this.select('Liquid', 'liquid', Object.keys(liquids))}
        ${this.settings.liquid === 'Magma' ? this.sliders('magmaHeat', 'crust') : this.settings.liquid === 'Kool-Aid' ? this.sliders('sugar') : ''}
        ${this.sliders('flow', 'fluidity', 'viscosity', 'tension', 'ripple', 'vibrance')}
        ${this.group('Upstream river', html`${this.toggle('Upstream river', 'riverEnabled')}<button class="replay" ?disabled=${!this.settings.riverEnabled} @click=${() => emit(this, 'upstream', null)}>River view</button><small>Enable the river for an overhead view. Width, depth and feed velocity control the discharge over the lip.</small>${this.sliders('riverWidth', 'riverDepth', 'riverSpeed', 'riverLength', 'meander', 'rapids')}`)}
        ${this.group('Boiling & mud', html`<small>Heat above the boiling point to activate vents. Ice suppresses boiling.</small><button class="replay" @click=${() => emit(this, 'tune', { temperature: this.settings.boilingPoint + 15, freeze: 0 })}>Bring to boil</button>${this.sliders('temperature', 'boilingPoint', 'ventCount', 'ventSpread', 'ventZ', 'bubble', 'boilRate', 'boilKick', 'vapor', 'clay', 'mineral')}`)}
        ${this.group('Hydrodynamics', this.sliders('turbulence', 'plunge', 'chop', 'foamLife', 'fluidity', 'viscosity', 'tension', 'gravity', 'damping', 'current'))}
        ${this.group('Oil & glue', html`<small>Oil has a thin reflective skin. Stretch narrows both liquids as they fall.</small>${this.sliders('filmNm', 'oilShine', 'necking', 'resinBubbles')}`)}
        ${this.group('Pool & shoreline', this.sliders('basin', 'opening', 'bankStart', 'depth', 'swell', 'current', 'glass', 'clearWater', 'caustics', 'shoreFoam', 'normal', 'reflection'))}
        ${this.group(
          'Lip & envelope',
          html`${this.sliders('lip', 'reach', 'breakup', 'pulse', 'attack', 'hold', 'decay')}
            <small
              >Raise envelope depth for a stronger pulse. At 100% the cascade cycles from zero to full
              flow.</small
            >`,
        )}
        ${this.group('Spray & droplets', this.sliders('dropMin', 'dropMax', 'dropBias', 'splashSize', 'crown', 'foam', 'spray', 'beads', 'stretch', 'variance', 'discharge'))}
        ${this.group('Stones & balls', html`${this.select('Float tool · material', 'ball', balls)}${this.sliders('radius', 'dropHeight', 'bounce', 'force', 'spin', 'wake', 'skipMist', 'buoyancy', 'gravity')}`)}
        ${this.group('Advanced physics', this.sliders('travel', 'waveK', 'phase', 'harmonic', 'chaos', 'damping', 'ior', 'density', 'absorption'))}
      `
    if (this.tab === 'World')
      return html`
        ${this.select('Landscape', 'region', regions)} ${this.select('Skybox', 'backdrop', horizons)}
        ${this.group('Horizon', this.sliders('skyYaw', 'skyRise', 'skyPower', 'skyDrift'))}
        ${this.select('Surface', 'bed', beds)}${this.select('Space', 'space', spaces)}
        ${!['Gorge', 'Orbit'].includes(this.settings.space) ? this.sliders('warp') : ''}
        ${this.sliders('gravity', 'wind')}
        ${this.group('Landmarks', this.sliders('stackHeight', 'windows', 'monumentHeight', 'monumentSpacing', 'tiers', 'caveHeight'))}
        ${this.group('Rock formations', this.sliders('rockHeight', 'rockWidth', 'rockTilt', 'strata'))}
        ${this.group('Palm trees', this.sliders('palms', 'palmHeight', 'palmLean'))}
        ${this.group('Alien flora', this.sliders('fungi', 'tendrils', 'fungusSize', 'alienHue', 'bioGlow', 'spores'))}
        ${this.group('Altar & bats', html`${this.toggle('Stone altar', 'altar')}${this.sliders('sigil', 'bats', 'batSize', 'batSpeed')}`)}
        ${this.group('Macaw flock', html`${this.select('Macaw detail', 'birdDetail', plumageLevels)}${this.sliders('birds', 'macawSize', 'spacing', 'flockWidth', 'altitude', 'flight', 'wingbeat', 'plumage', 'birdGlow')}`)}
        ${this.group('Planets & moons', html`<small>Set an angular radius above zero to show each body.</small>${this.select('Planet style', 'planetType', planetTypes)}${this.sliders('planet', 'longitude', 'latitude', 'rotation', 'earthLongitude', 'earthTilt', 'earthClouds', 'planetPhase', 'rings', 'ringTilt', 'orbitSpeed')}${this.select('Moon style', 'moonType', moonTypes)}${this.sliders('moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed', 'stars', 'craters', 'haze')}`)}
        ${this.group('Lightning', html`<small>Includes bright flashes. Set intensity to zero to disable.</small>${this.select('Lightning style', 'boltType', boltTypes)}${this.sliders('lightning', 'boltRate', 'flashDuration', 'branches', 'chainLinks', 'boltWidth', 'boltReach', 'boltX', 'boltSpread', 'boltColor', 'sheetGlow')}`)}
        ${this.group('Weather & storms', html`${this.select('Weather', 'weather', weatherTypes)}${this.sliders('rain', 'slant', 'fallSpeed', 'flakes', 'fluff', 'lightning', 'mist', 'wetness')}`)}
        ${this.group('Ice waterfall', this.sliders('freeze', 'airTemp', 'iceHours', 'iceGrowth', 'icicles', 'iceRidge', 'iceVeins', 'iceDrip', 'frost', 'translucency'))}
        ${this.group('Campfire & steam', html`${this.toggle('Campfire', 'fire')}${this.select('Fire setting', 'shelter', shelters)}${this.sliders('flameRadius', 'flameSpeed', 'fireCurl', 'fireDensity', 'sparkSpeed', 'sparkDrag', 'smokeLift', 'coalGlow')}${this.sliders('flame', 'warmth', 'firePower', 'flicker', 'embers', 'smoke', 'steam')}<small>Use Stick to heat the wood, pull it out and quench it in the pool.</small>`)}
        ${this.group('Vegetation & hemp', html`${this.toggle('Vegetation', 'foliage')}${this.sliders('shrubs', 'grass', 'hemp', 'hempHeight', 'hempLeaf', 'hempFlex', 'foreground', 'sway', 'autumn', 'leafFall')}`)}
        ${fixtures.map((id) => this.group(`${id[0]!.toUpperCase() + id.slice(1)} light`, html`<small>Raise power to turn on this source. A 180° cone lights all directions.</small>${this.sliders(...lampParts.map((part) => `${id}${part}` as const))}`))}
        ${this.group('Celestial light', this.sliders('moonLight', 'planetLight', 'starlight', 'ambient', 'shadowFloor', 'sunRadius'))}
        ${this.group('Sky & sunlight', html`${this.select('Lighting', 'sky', skies)}${this.sliders('sun', 'elevation', 'sunlight', 'mist', 'wetness')}`)}
      `
    return html`
      ${this.select('Texture mode', 'look', looks)}
      ${this.settings.look === 'Voxel' ? this.sliders('blockSize') : ''}
      ${this.settings.look === 'Comic ink' ? this.sliders('ink', 'hatching', 'inkLevels') : ''}
      ${this.settings.look === 'PlayStation' ? html`<small>Low-resolution textures, 15-bit color and snapped geometry.</small>${this.sliders('rasterLines', 'vertexSnap', 'dither')}` : ''}
      ${this.settings.look === 'Elden Ring' ? html`<small>Tarnished stone, amber foliage and low-lying mist.</small>${this.sliders('gilding', 'veil')}` : ''}
      ${this.select('Filter', 'filter', filters)}
      ${this.settings.filter !== 'None' ? html`<small>${formatAdvice[this.settings.filter]} PNG capture keeps the look.</small>${this.sliders('filterMix', 'pixel')}` : ''}
      ${this.group('Demoscene', html`${this.select('Demoscene effect', 'demo', demos)}${this.sliders('demoMix', 'demoRate', 'demoScale', 'demoFolds')}`)}
      ${this.group('Lens & bokeh', html`<small>Lower f-numbers widen the aperture. Sweep moves the focal plane around the focus distance.</small>${this.sliders('fov', 'sensor', 'focus', 'fStop', 'aperture', 'bokeh', 'blades', 'roundIris', 'irisAngle', 'stretchLens', 'tiltFocus', 'focusPull', 'pullRate')}`)}
      ${this.group('Interface glass', html`${this.select('Window theme', 'theme', themes)}${this.select('Text mode', 'lettering', lettering)}${this.sliders('glassOpacity', 'glassBlur', 'glassTint', 'accentHue', 'glassSaturation', 'glassShine', 'glassBorder', 'roundness')}`)}
      ${this.group('Film stock & grain', html`${this.select('Stock emulation', 'stock', stocks)}${this.sliders('filmMix', 'iso', 'exposure', 'contrast', 'halation', 'grain', 'grainSize', 'grainColor', 'filmRate')}<small>ISO changes gain and noise. Stock names describe creative approximations. Film runs before format effects.</small>`)}
      ${this.group('Glitch & bash', html`<button class="replay" @click=${() => emit(this, 'tune', { glitch: Math.max(0.7, this.settings.glitch), glitchSeed: Math.floor(Math.random() * 1000) })}>Bash image</button>${this.sliders('glitch', 'tear', 'split', 'blockLoss', 'scramble', 'glitchSeed')}<small>Only changes displayed pixels. Set corruption to zero for a clean signal.</small>`)}
      ${this.toggle('HDR output', 'hdr')}${this.settings.hdr ? this.sliders('highlights') : ''}
      ${this.select('Resolution · longest edge', 'size', sizes)}
      ${['8K', '16K'].includes(this.settings.size) ? html`<small>Large render targets use significant GPU memory. The device limit applies.</small>` : ''}
      ${this.select('Wave mesh & particles', 'quality', detail)}
      ${this.group('Camera & motion', html`${this.select('Camera path', 'path', paths)}${this.sliders('drift', 'smoothing', 'fov', 'roll', 'focus', 'aperture', 'bokeh', 'foreground')}${this.toggle('Cinema bars', 'bars')}${this.toggle('Upside down', 'inverted')}<small>Fly with WASD and Q / E. Shift boosts speed. R resets the camera.</small>`)}
      ${this.group('Fractal detail', this.sliders('detailGain', 'detailScale', 'detailDrift', 'detailLayers'))}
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
