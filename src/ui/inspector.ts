import inspectorStyles from './styles/inspector.css'
import { steamKeys } from '../sim/steam'
import './motes'
import { saverRecipes } from '../sim/saver'
import './recipes'
import { oilRecipes } from '../sim/oil'
import './splash'
import './color'
import './optics'
import './texture'
import './designer'
import './pour'
import './river'
import './skipping'
import './audio'
import './sidechain'
import { fixtures, lampParts } from '../sim/lighting'
import './lfo'
import { html, nothing } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Settings } from '../sim/settings'
import {
  choices,
  isChoice,
  isSwitch,
  readPins,
  searchSettings,
  sliderLabel,
  switches,
  writePins,
} from './catalog'
import { emit, SettingsPanel, type Field } from './fields'
import { icon } from './icons'
import { action } from './shared'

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
const tabs = ['Quick', 'Fluid', 'World', 'Motion', 'LFO', 'Sound', 'Render'] as const
const tabHelp = {
  Quick: 'Change the liquid, flow, spray, lighting, mist and playback speed.',
  Fluid: 'Shape the falls, tune the current and ripples, or choose how to pour and skip stones.',
  World: 'Set the landscape, sky, weather, plants, animals and lights.',
  Motion: 'Choose a camera path and animate the wind, leaves and waves.',
  LFO: 'Design four repeating signals. Use the wave button beside a slider to connect one.',
  Sound: 'Mix the waterfall, music and room reflections, or set up an audio sidechain.',
  Render: 'Adjust materials, color, lens, film effects, quality and the interface theme.',
}
const pageSize = 20
export class FlowInspector extends SettingsPanel {
  static override properties = {
    time: { type: Number },
    audioEnabled: { type: Boolean },
    query: { state: true },
    limit: { state: true },
    favorites: { state: true },
    tab: { state: true },
    expanded: { state: true },
  }
  declare time: number
  declare audioEnabled: boolean
  declare query: string
  declare favorites: boolean
  declare limit: number
  declare pins: Field[]
  declare tab: (typeof tabs)[number]
  declare expanded: string
  private results: Field[] = []
  constructor() {
    super()
    this.tab = 'Quick'
    this.pins = readPins()
    this.query = ''
    this.favorites = false
    this.limit = pageSize
    this.expanded = ''
  }
  static override styles = [...super.styles, inspectorStyles]
  private control(key: Field) {
    if (isChoice(key)) return this.select(choices[key][0], key, choices[key][1])
    if (isSwitch(key)) return this.toggle(switches[key], key)
    return this.slider(key, sliderLabel(key))
  }
  private pinSetting({ detail: key }: CustomEvent<Field>) {
    this.pins = this.pins.includes(key) ? this.pins.filter((item) => item !== key) : [...this.pins, key]
    writePins(this.pins)
  }
  private search(text = '') {
    this.query = text
    this.results = searchSettings(text)
    this.limit = pageSize
    this.renderRoot.querySelector('article')?.scrollTo(0, 0)
  }
  private clearSearch() {
    this.search()
    this.renderRoot.querySelector('input')?.focus()
  }
  private renderResults() {
    const searching = !!this.query.trim()
    const fields = searching ? this.results : this.pins
    const count = fields.length
    const visible = searching ? fields.slice(0, this.limit) : fields
    return html`<small role="status">
        ${
          searching
            ? count
              ? count + (count === 1 ? ' setting' : ' settings')
              : 'No settings found. Try “flow” or “light”.'
            : count
              ? 'Favorites'
              : 'Pin a setting in any tab to keep it here.'
        }
      </small>
      ${repeat(
        visible,
        (key) => key,
        (key) => this.control(key),
      )}
      ${
        visible.length < count
          ? html`<button class="replay" @click=${() => (this.limit += pageSize)}>Show more settings</button>`
          : nothing
      }`
  }
  get showsLfo() {
    return this.tab === 'LFO' && !this.favorites && !this.query.trim()
  }
  protected override shouldUpdate(changes: Map<PropertyKey, unknown>) {
    return changes.size !== 1 || !changes.has('time') || this.showsLfo
  }
  // Avoid creating every collapsed slider and pin on each live settings update.
  private group(label: string, fields: () => unknown) {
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
      >${open ? fields() : ''}`
  }
  private renderTab() {
    if (this.query.trim() || this.favorites) return this.renderResults()
    if (this.tab === 'Quick')
      return html`
        ${this.control('liquid')} ${this.sliders('flow', 'spray')} ${this.control('sky')}
        ${this.sliders('mist', 'timeScale')}
      `
    if (this.tab === 'Sound')
      return html`
        ${this.group('Sidechain', () => html`<side-chain .settings=${this.settings} .pins=${this.pins}></side-chain>`)}
        <sound-studio
          .settings=${this.settings}
          .pins=${this.pins}
          .enabled=${this.audioEnabled}
        ></sound-studio>
      `
    if (this.tab === 'LFO')
      return html`<lfo-rack .settings=${this.settings} .pins=${this.pins} .time=${this.time}></lfo-rack>`
    if (this.tab === 'Motion')
      return html` ${this.control('path')}
        ${this.sliders('timeScale', 'intro', 'settle', 'breath', 'breathPeriod')}
        <button class="replay" @click=${() => emit(this, 'replay', null)}>Replay entrance</button>
        ${this.group('Camera travel', () => this.sliders('drift', 'panArc', 'tiltArc', 'rollArc', 'push', 'crane', 'smoothing', 'zoomRise'))}
        ${this.group('Wind & gusts', () => this.sliders('wind', 'sway', 'breeze', 'bearing', 'gust', 'gustPeriod', 'windScale', 'flutter'))}
        ${this.group('Plants & falling leaves', () => this.sliders('hempFlex', 'grassFlex', 'fernFlex', 'leafFall', 'leafSpeed', 'swirl', 'twirl'))}
        ${this.group('Leaf shower', () => this.sliders('leafFall', 'leafSize', 'leafSpeed', 'leafLift', 'leafCurl', 'twirl', 'swirl', 'leafSpread', 'leafDepth', 'leafClusters', 'leafGold', 'autumn'))}
        ${this.group('Water & mist', () => this.sliders('eddies', 'mistDrift', 'swell', 'current', 'travel', 'ripple'))}
        ${this.group('Experimental math', () => html`${this.control('pattern')}${this.sliders('pi', 'folds', 'rate', 'frequency', 'amplitude', 'chaos')}<button class="replay" @click=${() => this.tune({ pi: Math.PI })}>Restore π</button>`)}
        <small
          >Reduced motion on your device disables automatic sway. Drift arc and pitch affect the Drift
          path.</small
        >`
    if (this.tab === 'Fluid')
      return html`
        ${this.control('liquid')}
        ${this.settings.liquid === 'Magma' ? this.sliders('magmaHeat', 'crust') : this.settings.liquid === 'Kool-Aid' ? this.sliders('sugar') : ''}
        ${this.sliders('flow')}
        ${this.group('Waterfall designer', () => html`<waterfall-designer .settings=${this.settings} .pins=${this.pins}></waterfall-designer>`)}
        ${this.group('Upstream river', () => html`<river-controls .settings=${this.settings} .pins=${this.pins}></river-controls>`)}
        ${this.group('Pour nozzle', () => html`<pour-controls inline .settings=${this.settings} .pins=${this.pins}></pour-controls>`)}
        ${this.group('Splash patterns', () => html`<splash-controls inline .settings=${this.settings} .pins=${this.pins}></splash-controls>`)}
        ${this.group('Rock skipping', () => html`<skip-controls .settings=${this.settings} .pins=${this.pins}></skip-controls>`)}
        ${this.group(
          'Ripples',
          () => html`
            <small>Use Splash or Skip to see the rings spread across the pool.</small>
            ${this.sliders('ripple', 'rippleSize', 'rippleRate', 'rippleDecay', 'rippleBands', 'rippleSharp', 'rippleDrift', 'rippleSkew', 'rippleEcho', 'rippleTwist', 'rippleFoam', 'rippleGlint')}
          `,
        )}
        ${this.sliders('fluidity', 'viscosity', 'tension', 'vibrance')}
        ${this.group('Boiling & mud', () => html`<small>Heat above the boiling point to activate vents. Ice suppresses boiling.</small><button class="replay" @click=${() => this.tune({ temperature: this.settings.boilingPoint + 15, freeze: 0 })}>Bring to boil</button>${this.sliders('temperature', 'boilingPoint', 'ventCount', 'ventSpread', 'ventZ', 'bubble', 'boilRate', 'boilKick', 'vapor', 'clay', 'mineral')}`)}
        ${this.group('Hydrodynamics', () => this.sliders('turbulence', 'plunge', 'chop', 'foamLife', 'fluidity', 'viscosity', 'tension', 'gravity', 'damping', 'current'))}
        ${this.group('Oil & glue', () => html`<small>Choose a finish to switch to oil. Stretch narrows both oil and glue as they fall.</small><recipe-buttons .recipes=${oilRecipes} .base=${{ liquid: 'Oil' }} subject="liquid and oil finish"></recipe-buttons>${this.sliders('filmNm', 'oilShine', 'slickScale', 'slickRate', 'slickCurl', 'slickBreak', 'slickEdge', 'slickBands', 'slickRough', 'slickMirror', 'necking', 'resinBubbles')}`)}
        ${this.group('Pool & shoreline', () => this.sliders('basin', 'opening', 'bankStart', 'depth', 'swell', 'current', 'glass', 'clearWater', 'caustics', 'shoreFoam', 'normal', 'reflection'))}
        ${this.group(
          'Lip & envelope',
          () =>
            html`${this.sliders('lip', 'reach', 'breakup', 'pulse', 'attack', 'hold', 'decay')}
              <small
                >Raise envelope depth for a stronger pulse. At 100% the cascade cycles from zero to full
                flow.</small
              >`,
        )}
        ${this.group('Spray & droplets', () => this.sliders('dropMin', 'dropMax', 'dropBias', 'splashSize', 'crown', 'foam', 'spray', 'beads', 'stretch', 'variance', 'discharge'))}
        ${this.group('Stones & balls', () => html`${this.control('ball')}${this.sliders('radius', 'dropHeight', 'bounce', 'force', 'spin', 'wake', 'skipMist', 'buoyancy', 'gravity')}`)}
        ${this.group('Advanced physics', () => this.sliders('travel', 'waveK', 'phase', 'harmonic', 'chaos', 'damping', 'ior', 'density', 'absorption'))}
      `
    if (this.tab === 'World')
      return html`
        ${this.control('region')} ${this.control('backdrop')}
        ${this.group(
          'Screensavers',
          () =>
            html`<recipe-buttons .recipes=${saverRecipes} subject="desktop effects"></recipe-buttons>
              <strong>Flying toasters</strong
              >${this.sliders('toasters', 'toastSlices', 'toastScale', 'toastSpeed', 'toastFlap', 'toastSpan', 'toastGlide', 'toastSpread', 'toastPop', 'toastHeat', 'toastHue', 'toastChrome', 'toastSeed')}
              <strong>Desktop layers</strong
              >${this.sliders('saverDim', 'saverStars', 'saverCity', 'saverRose', 'saverPetals', 'saverSpot', 'saverRate')}`,
        )}
        ${this.group('Particles & fog', () => html`<mote-controls .settings=${this.settings} .pins=${this.pins}></mote-controls>`)}
        ${this.group('Stars & eclipses', () => this.sliders('galaxyGain', 'galaxyTilt', 'nebula', 'eclipse', 'skyYaw', 'skyRise', 'skyPower', 'stars'))}
        ${this.group('Sundogs & halos', () => this.sliders('sun', 'elevation', 'sundogs', 'halo', 'haloRadius', 'haloWidth', 'dispersion', 'parhelion', 'pillar', 'outerArc'))}
        ${this.group('Horizon', () => this.sliders('skyYaw', 'skyRise', 'skyPower', 'skyDrift', 'skyContrast', 'skySaturation', 'skyBlur'))}
        ${this.control('bed')}${this.control('space')}
        ${!['Gorge', 'Orbit'].includes(this.settings.space) ? this.sliders('warp') : ''}
        ${this.sliders('gravity', 'wind')}
        ${this.group('Landmarks', () => this.sliders('stackHeight', 'windows', 'monumentHeight', 'monumentSpacing', 'tiers', 'courseHeight', 'ruinWear', 'monumentGold', 'caveHeight'))}
        ${this.group('Rock formations', () => this.sliders('rockHeight', 'rockWidth', 'rockTilt', 'strata'))}
        ${this.group('Palm trees', () => this.sliders('palms', 'palmHeight', 'palmLean', 'palmGirth', 'palmTaper', 'palmCurve', 'palmBark', 'palmFronds', 'palmReach', 'palmWidth', 'palmDroop', 'palmSplits', 'palmRibs', 'palmSway', 'palmTempo', 'palmTint', 'palmDry', 'palmLight', 'palmTwist'))}
        ${this.group(
          'Mushrooms',
          () => html`
            ${this.control('mushroom')}
            ${this.sliders('fungi', 'fungusSize', 'capWidth', 'stemHeight', 'gillCount', 'capFleck', 'capWave', 'capGlow', 'alienHue', 'bioGlow', 'spores', 'tendrils')}
          `,
        )}
        ${this.group(
          'Sea life',
          () => html`
            <small>Raise the water clarity for a better view below the surface.</small>
            ${this.sliders('fish', 'rays', 'jellies', 'swimSpeed', 'animalSize', 'schoolSpread', 'swimDepth', 'schoolZ', 'seaHue', 'seaGlow', 'finBeat', 'shoalTurn', 'clearWater')}
          `,
        )}
        ${this.group('Altar & bats', () => html`${this.control('altar')}${this.sliders('sigil', 'bats', 'batSize', 'batSpeed')}`)}
        ${this.group('Macaw flock', () => html`${this.control('birdDetail')}${this.sliders('birds', 'macawSize', 'spacing', 'flockWidth', 'altitude', 'flight', 'wingbeat', 'plumage', 'birdGlow')}`)}
        ${this.group('Planets & moons', () => html`<small>Set an angular radius above zero to show each body.</small>${this.control('planetType')}${this.sliders('planet', 'longitude', 'latitude', 'rotation', 'earthLongitude', 'earthTilt', 'earthClouds', 'planetPhase', 'rings', 'ringTilt', 'orbitSpeed')}${this.control('moonType')}${this.sliders('moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed', 'stars', 'craters', 'haze')}`)}
        ${this.group('Lightning', () => html`<small>Includes bright flashes. Set intensity to zero to disable.</small>${this.control('boltType')}${this.sliders('lightning', 'boltRate', 'flashDuration', 'branches', 'chainLinks', 'boltWidth', 'boltReach', 'boltX', 'boltSpread', 'boltColor', 'sheetGlow')}`)}
        ${this.group('Weather & storms', () => html`${this.control('weather')}${this.sliders('rain', 'slant', 'fallSpeed', 'flakes', 'fluff', 'lightning', 'mist', 'wetness')}`)}
        ${this.group('Ice waterfall', () => this.sliders('freeze', 'airTemp', 'iceHours', 'iceGrowth', 'icicles', 'iceRidge', 'iceVeins', 'iceDrip', 'iceGrain', 'iceFissure', 'iceScatter', 'iceGlaze', 'frost', 'translucency'))}
        ${this.group('Steam & cooling', () => html`${this.sliders('steam', ...steamKeys)}`)}
        ${this.group('Campfire & steam', () => html`${this.control('fire')}${this.settings.fire ? html`<div class="actions"><button class="replay" @click=${() => emit(this, 'hearth-action', 'douse')}>Douse fire</button><button class="replay" @click=${() => emit(this, 'hearth-action', 'relight')}>Relight</button></div>` : nothing}${this.control('shelter')}${this.sliders('flameRadius', 'flameSpeed', 'fireCurl', 'fireDensity', 'sparkSpeed', 'sparkDrag', 'smokeLift', 'coalGlow')}${this.sliders('flame', 'warmth', 'firePower', 'flicker', 'embers', 'smoke', 'steam')}<small>Use Stick to heat the wood, pull it out and quench it in the pool.</small>`)}
        ${this.group('Vegetation & hemp', () => html`${this.control('foliage')}${this.sliders('shrubs', 'grass', 'hemp', 'hempHeight', 'hempLeaf', 'hempFlex', 'foreground', 'sway', 'autumn', 'leafFall')}`)}
        ${fixtures.map((id) => this.group(`${id[0]!.toUpperCase() + id.slice(1)} light`, () => html`<small>Raise power to turn on this source. A 180° cone lights all directions.</small>${this.sliders(...lampParts.map((part) => `${id}${part}` as const))}`))}
        ${this.group('Stone and shadows', () => this.sliders('relief', 'microDetail', 'penumbra'))}
        ${this.group('Celestial light', () => this.sliders('moonLight', 'planetLight', 'starlight', 'ambient', 'shadowFloor', 'sunRadius'))}
        ${this.group('Sky & sunlight', () => html`${this.control('sky')}${this.sliders('sun', 'elevation', 'sunlight', 'mist', 'wetness')}`)}
      `
    return html`
      ${this.control('look')} ${this.settings.look === 'Voxel' ? this.sliders('blockSize') : ''}
      ${['Medieval', 'Comic ink', 'N64', 'Pulse', 'Guild classic'].includes(this.settings.look) ? html`<texture-studio .settings=${this.settings} .pins=${this.pins}></texture-studio>` : ''}
      ${this.group('Color studio', () => html`<color-studio .settings=${this.settings} .pins=${this.pins}></color-studio>`)}
      ${this.group('Light & time', () => html`<optical-controls .settings=${this.settings} .pins=${this.pins}></optical-controls>`)}
      ${this.group('Material finish', () => this.sliders('surfaceHue', 'surfaceColor', 'surfaceContrast', 'surfaceFinish', 'textureScale', 'relief', 'microDetail'))}
      ${this.settings.look === 'PlayStation' ? html`<small>Low-resolution textures, 15-bit color and snapped geometry.</small>${this.sliders('rasterLines', 'vertexSnap', 'dither')}` : ''}
      ${this.settings.look === 'Elden Ring' ? html`<small>Tarnished stone, amber foliage and low-lying mist.</small>${this.sliders('gilding', 'veil')}` : ''}
      ${this.control('filter')}
      ${this.settings.filter !== 'None' ? html`<small>${formatAdvice[this.settings.filter]} PNG capture keeps the look.</small>${this.sliders('filterMix', 'pixel')}${this.settings.filter === 'CRT' && this.settings.look !== 'PlayStation' ? this.sliders('rasterLines') : ''}` : ''}
      ${this.group('Demoscene', () => html`${this.control('demo')}${this.sliders('demoMix', 'demoRate', 'demoScale', 'demoFolds')}`)}
      ${this.group('Lens flare', () => this.sliders('flare', 'flareSpread', 'flareSize', 'flareCount', 'flareFringe', 'flareStreak', 'flareSpikes', 'flareAngle', 'sun', 'elevation'))}
      ${this.group('Lens & bokeh', () => html`<small>Lower f-numbers widen the aperture. Sweep moves the focal plane around the focus distance.</small>${this.sliders('fov', 'sensor', 'focus', 'fStop', 'aperture', 'bokeh', 'blades', 'roundIris', 'irisAngle', 'stretchLens', 'tiltFocus', 'focusPull', 'pullRate')}`)}
      ${this.group(
        'Interface glass',
        () => html`
          ${this.control('theme')}${this.control('lettering')}
          ${this.sliders('glassOpacity', 'glassBlur', 'glassTint', 'accentHue', 'glassSaturation', 'glassShine', 'glassBorder', 'roundness')}
          <strong>Tooltips</strong>
          ${this.sliders('tipDelay', 'tipOpacity', 'tipSize', 'tipWidth')}
        `,
      )}
      ${this.group('Film stock & grain', () => html`${this.control('stock')}${this.sliders('filmMix', 'iso', 'exposure', 'contrast', 'halation', 'grain', 'grainSize', 'grainColor', 'filmRate')}<small>ISO changes gain and noise. Stock names describe creative approximations. Film runs before format effects.</small>`)}
      ${this.group('Glitch & bash', () => html`<button class="replay" @click=${() => this.tune({ glitch: Math.max(0.7, this.settings.glitch), glitchSeed: Math.floor(Math.random() * 1000) })}>Bash image</button>${this.sliders('glitch', 'tear', 'split', 'blockLoss', 'scramble', 'glitchSeed')}<small>Only changes displayed pixels. Set corruption to zero for a clean signal.</small>`)}
      ${this.control('hdr')}${this.settings.hdr ? this.sliders('highlights') : ''} ${this.control('size')}
      ${['8K', '16K'].includes(this.settings.size) ? html`<small>Large render targets use significant GPU memory. The device limit applies.</small>` : ''}
      ${this.control('quality')}
      ${this.group('Camera & motion', () => html`${this.control('path')}${this.sliders('drift', 'smoothing', 'fov', 'roll', 'focus', 'aperture', 'bokeh', 'foreground')}${this.control('bars')}${this.control('inverted')}<small>Fly with WASD and Q / E. Shift boosts speed. R resets the camera.</small>`)}
      ${this.group('Julia set', () => this.sliders('julia', 'juliaX', 'juliaY', 'juliaZoom'))}
      ${this.group('Fractal detail', () => this.sliders('detailGain', 'detailScale', 'detailDrift', 'detailLayers'))}
      ${this.group('Light & texture', () => this.sliders('exposure', 'reflection', 'normal', 'bloom', 'shafts', 'textureScale', 'grain'))}
      ${this.control('model')} ${this.control('trace')}${this.control('aa')}
      ${this.control('ao')}${this.control('shadows')}
    `
  }
  protected override render() {
    return html`<section class="glass" @pin-setting=${this.pinSetting}>
      <header>
        <h2>${icon('sliders', 19)} Simulation</h2>
        <span class="muted"
          >${action('reset', 'Reset preset', () => emit(this, 'reset-all', null), 17)}
          ${action('minus', 'Minimize controls', () => emit(this, 'minimize', null), 18)}</span
        >
      </header>
      <div class="tools">
        <div class="search">
          ${icon('search', 15)}
          <input
            type="search"
            aria-label="Search settings"
            placeholder="Search settings"
            aria-description="Find controls across all tabs by name or option. Press Escape to clear."
            .value=${this.query}
            @input=${(e: Event) => this.search((e.target as HTMLInputElement).value)}
            @keydown=${(e: KeyboardEvent) => {
              if (e.key === 'Escape' && this.query) {
                e.preventDefault()
                this.clearSearch()
              }
            }}
          />
          ${this.query ? action('close', 'Clear search', () => this.clearSearch(), 15) : nothing}
        </div>
        <button
          class="favorites"
          aria-label="Favorites"
          aria-pressed=${this.favorites && !this.query.trim()}
          aria-description="Open your pinned controls. Use the pin beside any setting to add it here."
          @click=${() => {
            this.favorites = !!this.query.trim() || !this.favorites
            this.search()
          }}
        >
          ${icon('pin', 15)} Favorites ${this.pins.length ? html`<span>${this.pins.length}</span>` : nothing}
        </button>
      </div>
      <nav aria-label="Simulation settings">
        ${tabs.map(
          (tab) =>
            html`<button
              aria-description=${tabHelp[tab]}
              aria-pressed=${tab === this.tab && !this.query.trim() && !this.favorites}
              @click=${() => {
                this.tab = tab
                this.favorites = false
                this.search()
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
