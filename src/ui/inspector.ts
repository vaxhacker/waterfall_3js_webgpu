import { materialSends } from './zone-sends'
import { WindowMotion } from './window-motion'
import './control-path'
import './lens-controls'
import './pressure'
import './liquid-mixer'
import './scene-recipe'
import './parameter-bank'
import './wet-patterns'
import './branch-score'
import { withLiquid } from '../sim/settings'
import { beamRecipes, lensRecipes } from '../sim/illumination'
import { whirlRecipes } from '../sim/whirlpool'
import { terraceBank } from './terraces'
import { planetariumBank } from './planetarium'
import { foundryBank } from './foundry'
import { effluentBank } from './effluent'
import { machineBank } from './machines'
import { solarBank } from './suns'
import { printBank } from './printmaking'
import { maskBank } from './mask'
import { drawingBank } from './drawing'
import { neonBank } from './neon'
import { syrupBank } from './syrup'
import { pineBank } from './evergreen'
import { airBank } from './airjet'
import { orbitBank } from './orbits'
import { checkerControls } from './checker'
import { millBank } from './industrial'
import { webBank } from './vr-world'
import { growthBank } from './growth'
import { pondControls } from './pond'
import { sphereBank } from './suspended'
import { bowReading, lightBank, mercuryBank } from './water-light'
import { stabilityBank } from './stability'
import { nappeBank } from './nappe'
import { sprayBank } from './whitewater'
import { veilBank } from './veil'
import { stationBank } from './station'
import { waterfrontBank } from './waterfront'
import { framingKeys } from '../sim/framing'
import inspectorStyles from './styles/inspector.css'
import { steamKeys } from '../sim/steam'
import './motes'
import './fire'
import { skyTerminalBank } from './night'
import './preset-picker'
import { oilRecipes } from '../sim/oil'
import './splash'
import './color'
import './optics'
import './texture'
import './designer'
import './pour'
import './river'
import './dye'
import './skipping'
import './sidechain'
import { fluorescentBank, lampBanks } from './lighting'
import './light-placement'
import './lfo'
import { html, nothing, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import type { Settings } from '../sim/settings'
import { findsAudioInput, searchSettings, settingLabel } from './catalog'
import { inspectorGroup, inspectorPath } from './paths'
import { revealSetting } from './reveal'
import { PinController } from './pins'
import { sectionHint } from './parameter-help'
import { emit, SettingsPanel, type Field } from './fields'
import { icon } from './icons'
import { action } from './shared'

const tabs = ['Quick', 'Fluid', 'World', 'Motion', 'LFO', 'Sound', 'Render'] as const
const tabHelp = {
  Quick: 'Edit this scene’s non-default settings and mapped controls in one list.',
  Fluid: 'Shape the falls, adjust the current and ripples, or trace the flow with dye. Set up pouring and skipping stones here.',
  World: 'Set the landscape, sky, weather, plants, animals and lights. Find Wet patterns and branching vines here.',
  Motion: 'Choose a camera path and animate the wind, leaves and waves.',
  LFO: 'Use a low-frequency oscillator to move a slider in a repeating pattern. Connect it with the wave button.',
  Sound: 'Use audio or water to move sliders. Open Mixer to hear and adjust the instruments, EQ and reverb.',
  Render: 'Adjust materials, the lens, quality and window styling. Find film and video processing in Apps.',
}
const oilBase = { liquid: 'Oil' } as const
const pageSize = 20
export class FlowInspector extends SettingsPanel {
  static override properties = {
    time: { type: Number },
    paused: { type: Boolean },
    base: { attribute: false },
    scene: {},
    query: { state: true },
    limit: { state: true },
    favorites: { state: true },
    tab: { state: true },
    expanded: { state: true },
    folded: {type:Boolean,reflect:true},
  }
  declare time: number
  declare paused: boolean
  declare base?: Settings
  declare scene?: string
  declare query: string
  declare favorites: boolean
  declare limit: number
  declare pins: Field[]
  declare tab: (typeof tabs)[number]
  declare folded:boolean
  declare expanded: string
  private results: Field[] = []
  private scrollTopAtHide = 0

  rememberScroll() {
    this.scrollTopAtHide = this.renderRoot.querySelector('article')?.scrollTop ?? 0
  }
  override connectedCallback() {
    super.connectedCallback()
    if (!this.scrollTopAtHide) return
    void this.updateComplete.then(() => {
      if (!this.isConnected) return
      this.renderRoot.querySelector('article')?.scrollTo(0, this.scrollTopAtHide)
      this.scrollTopAtHide = 0
    })
  }

  constructor() {
    super()
    this.tab = 'Quick'
    new PinController(this)
    this.query = ''
    this.favorites = false
    this.limit = pageSize
    this.expanded = ''
  }
  static override styles = [...super.styles, WindowMotion.styles, inspectorStyles]
  readonly motion = new WindowMotion(this)
  private search(text = '') {
    this.query = text
    this.limit = pageSize
    const results = this.renderRoot.querySelector('article')
    results?.scrollTo(0, 0)
    // In a short landscape window the whole panel scrolls. Make room for
    // the first result without moving the search box out of view.
    const panel = results?.parentElement
    if (panel && panel.scrollHeight > panel.clientHeight) {
      if (!text) panel.scrollTop = 0
      else void this.updateComplete.then(() => {
        if (this.query) panel.scrollTop = panel.querySelector('header')?.offsetHeight ?? 0
      })
    }
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('base') ?? (this.base ? undefined : changed.get('settings'))
    const scene = this.base ?? this.settings
    // The floating rack can rename a slider while this panel is searching.
    if (this.query && (changed.has('query') || changed.has('scene') ||
      (previous && (previous.macroMap !== scene.macroMap || !scene.macroMap.length))))
      this.results = searchSettings(this.query, scene)
  }
  private clearSearch() {
    this.search()
    this.renderRoot.querySelector('input')?.focus()
  }
  async openSection(event: CustomEvent<Field>) {
    const field = event.detail
    const path = inspectorPath(field, this.settings.riverLinked)
    const group = inspectorGroup(path)
    const tab = group?.tab ?? tabs.find(name => name === path)
    this.folded = this.favorites = false
    if (tab) {
      this.search()
      this.tab = tab
      this.expanded = group?.group ?? ''
      await this.updateComplete
      if (await revealSetting(this, field)) return
    }
    // A conditional group can omit a slider in the current material.
    // Search exposes that control without enabling any scene effects.
    this.search(settingLabel(field))
    await this.updateComplete
    if (!await revealSetting(this, field)) this.renderRoot.querySelector('input')?.focus()
  }
  private audioInput() {
    return html`<button
      class="replay"
      aria-description="Use sound or water to move sliders. Choose a tab, microphone, audio file, mix or water source."
      @click=${() => emit(this, 'open-input', null)}
    >Open audio input &amp; sidechain</button>`
  }
  private renderResults() {
    const searching = !!this.query.trim()
    const fields = searching ? this.results : this.pins
    const count = fields.length
    const visible = searching ? fields.slice(0, this.limit) : fields
    const input = searching && findsAudioInput(this.query)
    return html`${input ? this.audioInput() : nothing}
      <small role="status">
        ${
          searching
            ? count
              ? count + (count === 1 ? ' setting' : ' settings')
              : input
                ? 'Choose a source in Input.'
                : 'No settings found. Try “flow” or “light”.'
            : count
              ? 'Favorites'
              : 'Pin a setting in any tab to keep it here.'
        }
      </small>
      ${repeat(
        visible,
        (key) => key,
        (key) => html`<control-path .field=${key} .path=${inspectorPath(key, this.settings.riverLinked)}
          @open-section=${this.openSection}>${this.control(key)}</control-path>`,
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
        data-group=${label}
        aria-description=${sectionHint(label, 'group') ?? nothing}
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
  private orreryLink() {
    return html`<button class="replay" @click=${()=>emit(this,'open-instrument','orrery')}
      aria-description="Open the orbital clock, sky compass and eclipse controls without changing this scene.">Open Orrery ↗</button>
      ${this.settings.orreryEnabled ? html`<small>Orrery sets positions, phases and sizes. Switch it off to use the manual values below.</small>` : ''}`
  }
  private renderTab() {
    if (this.query.trim() || this.favorites) return this.renderResults()
    if (this.tab === 'Quick')
      return html`<scene-recipe .scene=${this.scene} .settings=${this.base ?? this.settings} .pins=${this.pins}></scene-recipe>`
    if (this.tab === 'Sound')
      return html`
        <strong>Use sound or scene activity to move controls</strong>
        ${this.audioInput()}
        <small>Choose a file, microphone, tab, Mix or Water. Test it silently and assign targets.</small>
        <button class="replay" aria-description="Open generated audio channels, effects and playback settings." @click=${() => emit(this, 'open-mixer', null)}>Open Mixer ↗</button>
        <small>Generate and balance the sounds you hear.</small>
      `
    if (this.tab === 'LFO')
      return html`<lfo-rack .settings=${this.settings} .pins=${this.pins} .time=${this.time}></lfo-rack>`
    if (this.tab === 'Motion')
      return html` ${this.control('path')}
        ${this.sliders('timeScale', 'intro', 'settle', 'breath', 'breathPeriod')}
        <button class="replay" @click=${() => emit(this, 'replay', null)}>Replay entrance</button>
        ${this.group('Starting view', () => html`<small>Set a view distance above zero to frame the opening shot.</small>${this.sliders(...framingKeys)}`)}
        ${this.group('Camera travel', () => html`
          ${this.sliders('drift', 'panArc', 'tiltArc', 'rollArc', 'push', 'crane', 'smoothing', 'zoomRise', 'bankGuard', 'bankSpace', 'bankLookahead', 'roll')}
          ${this.control('bars')}${this.control('inverted')}
          <small>Fly with WASD and Q / E. Shift boosts speed. R resets the camera.</small>
        `)}
        ${this.group('Wind & fog machines', () => html`<parameter-bank .bank=${airBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Heat shimmer', () => this.sliders('shimmerAir', 'shimmerRate', 'shimmerSize', 'shimmerLine'))}
        ${this.group('Wind & gusts', () => this.sliders('wind', 'sway', 'breeze', 'bearing', 'gust', 'gustPeriod', 'windScale', 'flutter'))}
        ${this.group('Plant movement', () => this.sliders('hempFlex', 'grassFlex', 'fernFlex'))}
        ${this.group('Leaf shower', () => this.sliders('leafFall', 'leafSize', 'leafSpeed', 'leafLift', 'leafCurl', 'twirl', 'swirl', 'leafSpread', 'leafDepth', 'leafClusters', 'leafGold', 'autumn'))}
        ${this.group('Water & mist', () => this.sliders('eddies', 'mistDrift'))}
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
        ${this.group('Liquid mixer', () => html`<liquid-mixer .settings=${this.settings} .pins=${this.pins}></liquid-mixer>`)}
        ${this.group('Waterfall designer', () => html`<waterfall-designer .settings=${this.settings} .pins=${this.pins}></waterfall-designer>`)}
        ${this.group('Whirlpool', () => html`<preset-picker .recipes=${whirlRecipes} .settings=${this.settings} subject="whirlpool"></preset-picker>${this.sliders('whirlSpeed', 'whirlRadius', 'whirlX', 'whirlZ', 'whirlDraw', 'whirlDepth', 'whirlFoam', 'whirlArms')}`)}
        ${this.group('Upstream river', () => html`<river-controls .settings=${this.settings} .pins=${this.pins}></river-controls>`)}
        ${this.group('Dye & flow prints', () => html`<dye-controls .settings=${this.settings} .pins=${this.pins}></dye-controls>`)}
        ${this.group('Pour nozzle', () => html`<pour-controls inline .settings=${this.settings} .pins=${this.pins}></pour-controls>`)}
        ${this.group('Splash patterns', () => html`<splash-controls inline .settings=${this.settings} .pins=${this.pins}></splash-controls>`)}
        ${this.group('Rock skipping', () => html`<skip-controls inline .settings=${this.settings} .pins=${this.pins}></skip-controls>`)}
        ${this.group(
          'Ripples',
          () => html`
            <small>Use Splash or Skip to see the rings spread across the pool.</small>
            ${this.sliders('ripple', 'rippleSize', 'rippleRate', 'rippleDecay', 'rippleBands', 'rippleSharp', 'rippleDrift', 'rippleSkew', 'rippleEcho', 'rippleTwist', 'rippleFoam', 'rippleGlint','rippleScatter')}
          `,
        )}
        ${this.sliders('fluidity', 'viscosity', 'tension', 'vibrance')}
        ${this.group('Boiling & mud', () => html`<small>Heat above the boiling point to activate vents. Ice suppresses boiling.</small><button class="replay" @click=${() => this.tune({ temperature: this.settings.boilingPoint + 15, freeze: 0 })}>Bring to boil</button>${this.sliders('temperature', 'boilingPoint', 'ventCount', 'ventSpread', 'ventZ', 'bubble', 'boilRate', 'boilKick', 'vapor', 'clay', 'mineral')}`)}
        ${this.group('Hydrodynamics', () => this.sliders('turbulence', 'plunge', 'chop', 'gravity', 'damping'))}
        ${this.group('Effluent', () => html`<parameter-bank .bank=${effluentBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Sand grains', () => html`${this.settings.liquid !== 'Sand' ? html`<button class="replay" @click=${() => this.tune(withLiquid('Sand'))}>Switch to sand</button>` : ''}${this.sliders('sandGrain', 'sandWet', 'sandGlint', 'sandRidges', 'sandRelease')}`)}
        ${this.group('Honey, maple & molasses', () => html`<parameter-bank .bank=${syrupBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Suspended spheres', () => html`<parameter-bank .bank=${sphereBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Mercury', () => html`<parameter-bank .bank=${mercuryBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Oil & glue', () => html`<small>Choose a finish to switch to oil. Stretch narrows both oil and glue as they fall.</small><preset-picker .recipes=${oilRecipes} .base=${oilBase} .settings=${this.settings} subject="liquid and oil finish"></preset-picker>${this.sliders('filmNm', 'oilShine', 'slickScale', 'slickRate', 'slickCurl', 'slickBreak', 'slickEdge', 'slickBands', 'slickRough', 'slickMirror', 'necking', 'resinBubbles')}`)}
        ${this.group('Pool & shoreline', () => html`
          ${this.control('hardFloor')}
          ${this.settings.hardFloor ? html`
            <small>Pour onto the floor or run the falls. At 0% the drains close and water collects. Switching to the pool clears the puddles.</small>
            ${this.sliders('floorDrain', 'floorRelief')}
          ` : this.slider('depth')}
          ${this.sliders('basin', 'opening', 'bankStart', 'swell', 'current', 'glass', 'clearWater', 'caustics', 'shoreFoam', 'normal', 'reflection')}
        `)}
        ${this.group(
          'Lip & envelope',
          () =>
            html`${this.sliders('lip', 'reach', 'breakup', 'pulse', 'attack', 'hold', 'decay')}
              <small
                >Raise envelope depth for a stronger pulse. At 100% the cascade cycles from zero to full
                flow.</small
              >`,
        )}
        ${this.group('Pressure & flight', () => html`<flight-pressure .settings=${this.settings} .pins=${this.pins}></flight-pressure>`)}
        ${this.group('Falling water', () => html`<parameter-bank .bank=${nappeBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Water light & rainbows', () => html`
          <parameter-bank .bank=${lightBank} .settings=${this.settings} .pins=${this.pins}>
            <small slot="bow-angle">${bowReading(this.settings)}</small>
          </parameter-bank>
        `)}
        ${this.group('Whitewater', () => html`<parameter-bank .bank=${sprayBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Spray & droplets', () => html`
          ${this.sliders('splashSize', 'crown', 'foam', 'spray', 'discharge')}
          <button class="replay" @click=${() => emit(this, 'open-instrument', 'droplets')}
            title="Edit size distribution, shape and motion in a separate window">Open Droplets ↗</button>`)}
        ${this.group('Stones & balls', () => html`${this.control('ball')}${this.sliders('radius', 'dropHeight', 'bounce', 'force', 'spin', 'wake', 'skipMist', 'buoyancy')}`)}
        ${this.group('Advanced physics', () => this.sliders('travel', 'waveK', 'phase', 'harmonic', 'ior', 'density', 'absorption'))}
      `
    if (this.tab === 'World')
      return html`
        ${this.control('region')} ${this.control('backdrop')}
        ${this.group('Moonfall', () => html`<parameter-bank .bank=${veilBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Digital sky', () => html`<parameter-bank .bank=${skyTerminalBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Checkerball & floor', () => html`<parameter-bank .bank=${checkerControls(this.settings)} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Particles & fog', () => html`<mote-controls .settings=${this.settings} .pins=${this.pins}></mote-controls>`)}
        ${this.group('Stars & eclipses', () => this.sliders('galaxyGain', 'galaxyTilt', 'nebula', 'eclipse', 'stars'))}
        ${this.group('Sundogs & halos', () => html`
          <small>Face a low sun. Add another in Multiple suns for a second pair. At 22°, sundogs fade when the sun climbs above 60°.</small>
          ${this.sliders('sundogs', 'halo', 'haloRadius', 'haloWidth', 'dispersion', 'parhelion', 'pillar', 'outerArc')}
        `)}
        ${this.group('Distant terrain', () => html`${this.control('horizonStyle')}${this.sliders('horizonHeight', 'horizonDepth', 'horizonDistance', 'horizonRoughness', 'horizonTurn')}`)}
        ${this.group('Horizon', () => this.sliders('skyYaw', 'skyRise', 'skyPower', 'skyDrift', 'skyContrast', 'skySaturation', 'skyBlur'))}
        ${this.control('bed')}${this.control('space')}
        ${!['Gorge', 'Orbit'].includes(this.settings.space) ? this.sliders('warp') : ''}
        ${this.sliders('gravity', 'wind')}
        ${this.group('Industrial surfaces', () => html`<parameter-bank .bank=${millBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Landmarks', () => this.sliders('monumentHeight', 'monumentSpacing', 'tiers', 'courseHeight', 'ruinWear', 'monumentGold', 'caveHeight'))}
        ${this.group('Cloud Terraces', () => html`<parameter-bank .bank=${terraceBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Planetarium', () => html`${this.settings.orreryEnabled ? this.orreryLink() : ''}<parameter-bank .bank=${planetariumBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Neon Runoff', () => html`<parameter-bank .bank=${foundryBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Machine garden', () => html`<parameter-bank .bank=${machineBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Spillway mask', () => html`<parameter-bank .bank=${maskBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('VRML worlds', () => html`<parameter-bank .bank=${webBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Waterfront', () => html`<parameter-bank .bank=${waterfrontBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Wet patterns', () => html`<wet-pattern-controls .base=${this.base ?? this.settings}
          .settings=${this.settings} .pins=${this.pins}></wet-pattern-controls>`)}
        ${this.group('Growth & vines', () => html`
          <parameter-bank .bank=${growthBank} .settings=${this.settings} .pins=${this.pins}>
            <branch-score slot="branch-score" .settings=${this.base ?? this.settings}></branch-score>
          </parameter-bank>`)}
        ${this.group('Power station', () => html`<parameter-bank .bank=${stationBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Rock formations', () => this.sliders('terrainSeed', 'rockHeight', 'rockWidth', 'rockTilt', 'strata', 'efflorescence', 'crystalScale', 'mineralHeight', 'mineralGlint'))}
        ${this.group('Evergreen trees', () => html`<parameter-bank .bank=${pineBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Palm trees', () => this.sliders('palms', 'palmHeight', 'palmLean', 'palmGirth', 'palmTaper', 'palmCurve', 'palmBark', 'palmFronds', 'palmReach', 'palmWidth', 'palmDroop', 'palmSplits', 'palmRibs', 'palmSway', 'palmTempo', 'palmTint', 'palmDry', 'palmLight', 'palmTwist'))}
        ${this.group(
          'Mushrooms',
          () => html`
            ${this.control('mushroom')}
            ${this.sliders('fungi', 'fungusSize', 'capWidth', 'stemHeight', 'gillCount', 'capFleck', 'capWave', 'capGlow', 'alienHue', 'bioGlow', 'spores', 'tendrils')}
          `,
        )}
        ${this.group('Pond life', () => html`<parameter-bank .bank=${pondControls(this.settings)} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group(
          'Sea life',
          () => html`
            <small>Raise the water clarity for a better view below the surface.</small>
            ${this.sliders('fish', 'rays', 'jellies', 'swimSpeed', 'animalSize', 'schoolSpread', 'swimDepth', 'schoolZ', 'seaHue', 'seaGlow', 'finBeat', 'shoalTurn', 'clearWater')}
          `,
        )}
        ${this.group('Altar & bats', () => html`${this.control('altar')}${this.sliders('sigil', 'bats', 'batSize', 'batSpeed')}`)}
        ${this.group('Macaw flock', () => html`${this.control('birdDetail')}${this.sliders('birds', 'macawSize', 'spacing', 'flockWidth', 'altitude', 'flight', 'wingbeat', 'plumage', 'birdGlow')}`)}
        ${this.group('Planets & moons', () => html`${this.orreryLink()}${this.settings.orreryEnabled ? '' : html`<small>Set an angular radius above zero to show each body.</small>`}${this.control('planetType')}${this.sliders('planet', 'longitude', 'latitude', 'rotation', 'earthLongitude', 'earthTilt', 'earthClouds', 'planetPhase', 'rings', 'ringTilt', 'orbitSpeed')}${this.control('moonType')}${this.sliders('moon', 'moonX', 'moonY', 'moonPhase', 'moonSpeed', 'craters', 'haze')}`)}
        ${this.group('Lightning', () => html`<small>Includes bright flashes. Set intensity to zero to disable.</small>${this.control('boltType')}${this.sliders('lightning', 'boltRate', 'flashDuration', 'branches', 'chainLinks', 'boltWidth', 'boltReach', 'boltX', 'boltSpread', 'boltColor', 'sheetGlow')}`)}
        ${this.group('Weather & storms', () => html`${this.control('weather')}${this.sliders('rain', 'slant', 'fallSpeed', 'flakes', 'fluff', 'mist', 'wetness')}`)}
        ${this.group('Ice waterfall', () => this.sliders('freeze', 'airTemp', 'iceHours', 'iceGrowth', 'icicles', 'iceRidge', 'iceVeins', 'iceDrip', 'iceGrain', 'iceFissure', 'iceScatter', 'iceGlaze', 'frost', 'translucency'))}
        ${this.group('Steam & cooling', () => html`${this.sliders('steam', ...steamKeys)}`)}
        ${this.group('Campfire & steam', () => html`<fire-controls .settings=${this.settings} .pins=${this.pins}></fire-controls>`)}
        ${this.group('Vegetation & hemp', () => html`
          ${this.control('foliage')}${this.control('plantLayout')}
          ${this.sliders('plantVariation', 'rootShade', 'shrubs', 'grass', 'foreground', 'hemp')}
          ${this.control('hempForm')}
          <small>${!this.settings.foliage
            ? 'Turn on bank vegetation to see hemp.'
            : this.settings.hemp === 0
              ? 'Raise Hemp density to see plants on the banks.'
              : 'Appearance changes only hemp on the banks. Height and spread scale the selected shape.'}</small>
          ${this.sliders('hempHeight', 'hempLeaf')}
          ${this.settings.hempForm === 'Classic fans'
            ? html`<small>Choose a detailed appearance for the five controls below.</small>`
            : nothing}
          ${this.sliders('hempWidth', 'hempFlower', 'hempResin', 'hempFiber', 'hempTint')}
        `)}
        ${this.group('Light in mist', () => html`<preset-picker .recipes=${beamRecipes} .settings=${this.settings} subject="lamp mist"></preset-picker>${this.sliders('lampMist', 'lampReach', 'lampScatter', 'lampTexture', 'lampFlare')}`)}
        ${lampBanks.map((bank) => this.group(bank.title, () => html`
          <light-placement .lamp=${bank.id} .settings=${this.settings}></light-placement>
          <parameter-bank .bank=${bank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>
        `))}
        ${this.group('Fluorescent circuits', () => html`
          <parameter-bank .bank=${fluorescentBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>
        `)}
        ${this.group('Stone and shadows', () => this.sliders('relief', 'microDetail', 'penumbra'))}
        ${this.group('Multiple suns', () => html`<parameter-bank .bank=${solarBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
        ${this.group('Celestial light', () => html`${this.settings.orreryEnabled ? this.orreryLink() : ''}${this.sliders('moonLight', 'planetLight', 'starlight', 'ambient', 'shadowFloor', 'sunRadius', 'sunHalo')}`)}
        ${this.group('Sky & sunlight', () => html`${this.orreryLink()}${this.control('sky')}${this.sliders('sun', 'elevation', 'sunlight')}`)}
      `
    return html`
      ${this.control('look')} ${this.settings.look === 'Voxel' ? this.sliders('blockSize') : ''}
      ${['Medieval', 'Comic ink', 'N64', 'Pulse', 'Guild classic'].includes(this.settings.look) ? html`<texture-studio .settings=${this.settings} .pins=${this.pins}></texture-studio>` : ''}
      ${this.group('Monochrome & ink', () => html`<parameter-bank .bank=${printBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
      ${this.group('Animation, oils & VRML', () => html`<parameter-bank .bank=${drawingBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
      ${this.group('Neon contours', () => html`<parameter-bank .bank=${neonBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
      ${this.group('Light & time', () => html`<optical-controls .settings=${this.settings} .pins=${this.pins}></optical-controls>`)}
      ${this.group('Material finish', () => this.sliders('surfaceHue', 'surfaceColor', 'surfaceContrast', 'surfaceFinish', 'textureScale', 'relief', 'microDetail'))}
      ${this.settings.look === 'PlayStation' ? html`<small>Low-resolution textures, 15-bit color and snapped geometry.</small>${this.sliders('rasterLines', 'vertexSnap', 'dither')}` : ''}
      ${this.settings.look === 'Elden Ring' ? html`<small>Tarnished stone, amber foliage and low-lying mist.</small>${this.sliders('gilding', 'veil')}` : ''}
      ${this.group('Demoscene', () => html`${this.control('demo')}${this.settings.demo !== 'Off' ? html`${this.slider('demoMix')}${materialSends('demoMix', this)}${this.settings.demoMix ? this.sliders('demoRate', 'demoScale', 'demoFolds') : nothing}` : nothing}`)}
      ${this.group(
        'Lens flare',
        () => html`
          <preset-picker
            .recipes=${lensRecipes}
            .settings=${this.settings}
            subject="lens flare"
          ></preset-picker>
          <small>Frame the sun or a lamp in the shot. Rocks and branches can hide the source.</small>
          ${this.sliders('flare', 'lampFlare', 'sun', 'elevation', 'flareSpread', 'flareSize', 'flareCount', 'flareFringe', 'flareStreak', 'flareWidth', 'flareLength', 'flareSpikes', 'flareAngle', 'flareVeil', 'flareRing', 'flareCoating', 'flareHue', 'flareIris', 'blades')}
        `,
      )}
      ${this.group('Translucency & glow', () => this.sliders('leafTransmission', 'leafScatter', 'sprayLight', 'sprayThickness', 'waterfallFoam', 'bloomScatter', 'biolumeFalloff'))}
      ${this.group('Lens & bokeh', () => html`<lens-controls .settings=${this.settings} .pins=${this.pins}></lens-controls>`)}
      ${this.group(
        'Interface glass',
        () => html`
          ${this.control('theme')}${this.control('lettering')}
          ${this.sliders('glassOpacity', 'glassBlur', 'glassTint', 'accentHue', 'glassSaturation', 'glassShine', 'glassBorder', 'roundness')}
          <settings-details heading="Classic desktop effects">
            <small>Choose a desktop theme above. The window era sets the title bars and controls.</small>
            ${this.sliders('desktopRelief', 'desktopStripe', 'desktopOpen', 'desktopShade')}
          </settings-details>
          <strong>Tooltips</strong>
          ${this.sliders('tipDelay', 'tipOpacity', 'tipSize', 'tipWidth')}
        `,
      )}
      ${this.control('hdr')}${this.settings.hdr ? this.sliders('highlights') : ''} ${this.control('size')}
      ${['8K', '16K'].includes(this.settings.size) ? html`<small>Large render targets use significant GPU memory. The device limit applies.</small>` : ''}
      ${this.control('quality')}
      ${this.group('Julia set', () => html`<parameter-bank .bank=${orbitBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
      ${this.group('Fractal detail', () => this.sliders('detailGain', 'detailScale', 'detailDrift', 'detailLayers'))}
      ${this.group('Motion detail', () => html`<parameter-bank .bank=${stabilityBank} .settings=${this.settings} .pins=${this.pins}></parameter-bank>`)}
      ${this.group('Light & texture', () => html`${this.slider('bloom')}${materialSends('bloom',this)}${this.sliders('shafts', 'textureScale')}`)}
      ${this.control('model')} ${this.control('trace')}${this.control('aa')}
      ${this.control('ao')}${this.control('shadows')}
    `
  }
  protected override render() {
    return html`<section class="glass">
      <header @dblclick=${this.motion.toggle}>
        <h2>${this.motion.handle('Simulation', html`<slot name="heading">Simulation</slot>`)}</h2>
        ${this.motion.foldControl('Simulation')}
        <span class="muted">${action('close', 'Close Simulation', () => emit(this, 'minimize', null), 18)}</span>
      </header>
      <div class="tools">
        <div class="search">
          ${icon('search', 15)}
          <input
            type="search"
            aria-label="Search settings"
            placeholder="Search settings"
            aria-description="Search by name, section or option across Simulation, Color, Macros, Mixer and Input. Follow a path marked ↗ to jump there. Escape clears search."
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
                if (tab === this.tab && !this.favorites && !this.query) return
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
