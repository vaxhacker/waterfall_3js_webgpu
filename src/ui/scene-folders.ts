import { html, nothing, type PropertyDeclarations } from 'lit'
import { iceBlocked } from '@waterfallsim/studio/scene/ice-cone'
import { lensRecipes } from '@waterfallsim/studio/scene/illumination'
import { reliefCredit } from '@waterfallsim/studio/scene/reliefs'
import { withLiquid, type Settings } from '@waterfallsim/studio/scene/settings'
import { shroomTraits } from '@waterfallsim/studio/scene/shroom-traits'
import { steamKeys } from '@waterfallsim/studio/scene/steam'
import { whirlRecipes } from '@waterfallsim/studio/scene/whirlpool'
import { worksRunning } from '@waterfallsim/studio/scene/headworks-design'
import { airBank } from '@waterfallsim/studio/ui/airjet'
import { checkerControls } from '@waterfallsim/studio/ui/checker'
import { effluentBank } from '@waterfallsim/studio/ui/effluent'
import { pineBank } from '@waterfallsim/studio/ui/evergreen'
import { emit, SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { floodBank, type FloodMonitor } from '@waterfallsim/studio/ui/flood'
import { foundryBank } from '@waterfallsim/studio/ui/foundry'
import { growthBank } from '@waterfallsim/studio/ui/growth'
import { millBank } from '@waterfallsim/studio/ui/industrial'
import { machineBank } from '@waterfallsim/studio/ui/machines'
import { maskBank } from '@waterfallsim/studio/ui/mask'
import { nappeBank } from '@waterfallsim/studio/ui/nappe'
import { realFallsBank } from '@waterfallsim/studio/ui/real-falls'
import { neonBank } from '@waterfallsim/studio/ui/neon'
import { palaceBank } from '@waterfallsim/studio/ui/palace'
import type { Crossfader } from '@waterfallsim/studio/scene/crossfader'
import type { ParameterBankSpec } from '@waterfallsim/studio/ui/parameter-bank'
import { pondControls } from '@waterfallsim/studio/ui/pond'
import { poppyBank } from '@waterfallsim/studio/ui/poppies'
import { palmBank } from '@waterfallsim/studio/ui/palms'
import { christmasBank } from '@waterfallsim/studio/ui/christmas'
import { deerBank } from '@waterfallsim/studio/ui/deer'
import { redwoodBank } from '@waterfallsim/studio/ui/redwoods'
import { printBank } from '@waterfallsim/studio/ui/printmaking'
import { relicBank } from '@waterfallsim/studio/ui/relics'
import { stabilityBank } from '@waterfallsim/studio/ui/stability'
import { stationControlsFor } from '@waterfallsim/studio/ui/station'
import { terraceBank } from '@waterfallsim/studio/ui/terraces'
import { veilBank } from '@waterfallsim/studio/ui/veil'
import { webBank } from '@waterfallsim/studio/ui/vr-world'
import { bowReading, lightBank } from '@waterfallsim/studio/ui/water-light'
import { waterfrontBank } from '@waterfallsim/studio/ui/waterfront'
import { sprayBank } from '@waterfallsim/studio/ui/whitewater'
import { materialSends } from '@waterfallsim/studio/ui/zone-sends'
import '@waterfallsim/studio/ui/branch-score'
import '@waterfallsim/studio/ui/fire'
import '@waterfallsim/studio/ui/mix-controls'
import '@waterfallsim/studio/ui/optics'
import '@waterfallsim/studio/ui/parameter-bank'
import '@waterfallsim/studio/ui/pour'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/rock-formation-controls'
import { iceFrontBank } from '@waterfallsim/studio/ui/ice-front'
import { gorgeBank } from '@waterfallsim/studio/ui/basalt-gorge'
import { lakeCliffBank } from '@waterfallsim/studio/ui/lake-cliff'
import '@waterfallsim/studio/ui/pressure'
import '@waterfallsim/studio/ui/river'
import '@waterfallsim/studio/ui/landscape-controls'
import '@waterfallsim/studio/ui/skipping'
import '@waterfallsim/studio/ui/splash'
import '@waterfallsim/studio/ui/wet-patterns'
import controlStack from './styles/control-stack.css'

export type ScenePlace = 'Fluid' | 'World' | 'Motion' | 'Sound' | 'Render' | 'Mix'

/** One titled folder, or controls that sit between the folders of a place.
 * A name tells untitled pieces apart when only one of them is wanted. */
export interface FolderPiece {
  readonly title?: string
  readonly name?: string
  readonly body: (view: SceneFolder) => unknown
}

/** The contents of one folder of the scene, for a view that opens folders its
 * own way. Leave `folder` empty for the controls between a place's folders. */
export class SceneFolder extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    place: {},
    folder: {},
    base: { attribute: false },
    floodMonitor: { attribute: false },
    mix: { attribute: false },
    paused: { type: Boolean },
    ready: { type: Boolean },
  }
  static override styles = [...super.styles, controlStack]
  declare place: ScenePlace
  declare folder: string
  /** Authored values, for editors that must not follow automation. */
  declare base?: Settings
  declare floodMonitor?: FloodMonitor
  /** The open A/B mix. */
  declare mix?: Crossfader | undefined
  /** The scene is on screen, so a mix can start. */
  declare ready?: boolean
  declare paused: boolean

  constructor() {
    super()
    this.folder = ''
  }

  private bank(spec: ParameterBankSpec, content: unknown = nothing) {
    return html`<parameter-bank .bank=${spec} .settings=${this.settings} .pins=${this.pins}>${content}</parameter-bank>`
  }
  private audioInput() {
    return html`<button
      class="replay"
      aria-description="Use sound or water to move sliders. Choose a tab, microphone, audio file, mix or water source."
      @click=${() => emit(this, 'open-input', null)}
    >Open audio input &amp; sidechain</button>`
  }

  static readonly folders: Readonly<Record<ScenePlace, readonly FolderPiece[]>> = {
    Fluid: [
      { body: (p) => p.control('liquid') },
      { body: (p) => p.settings.liquid === 'Kool-Aid' ? p.sliders('sugar') : nothing },
      { title: 'Whirlpool', body: (p) => html`<preset-picker .recipes=${whirlRecipes} .settings=${p.settings} subject="whirlpool"></preset-picker>${p.sliders('whirlSpeed', 'whirlRadius', 'whirlX', 'whirlZ', 'whirlDraw', 'whirlDepth', 'whirlFoam', 'whirlArms')}` },
      { title: 'Upstream river', body: (p) => html`<river-controls .settings=${p.settings} .pins=${p.pins}></river-controls>` },
      { title: 'Pour nozzle', body: (p) => html`<pour-controls inline .settings=${p.settings} .pins=${p.pins}></pour-controls>` },
      { title: 'Splash patterns', body: (p) => html`<splash-controls inline .settings=${p.settings} .pins=${p.pins}></splash-controls>` },
      { title: 'Rock skipping', body: (p) => html`<skip-controls inline .settings=${p.settings} .pins=${p.pins}></skip-controls>` },
      { title: 'Ripples', body: (p) => html`
        <small>Use Splash or Skip to see the rings spread across the pool.</small>
        ${p.sliders('ripple', 'rippleSize', 'rippleRate', 'rippleDecay', 'rippleBands', 'rippleSharp', 'rippleDrift', 'rippleSkew', 'rippleEcho', 'rippleTwist', 'rippleFoam', 'rippleGlint', 'rippleScatter')}` },
      { body: (p) => p.sliders('fluidity', 'vibrance') },
      { title: 'Boiling & mud', body: (p) => html`<small>Heat above the boiling point to activate vents. Ice suppresses boiling.</small><button class="replay" @click=${() => p.tune({ temperature: p.settings.boilingPoint + 15, freeze: 0 })}>Bring to boil</button>${p.sliders('temperature', 'boilingPoint', 'ventCount', 'ventSpread', 'ventZ', 'bubble', 'boilRate', 'boilKick', 'vapor', 'clay', 'mineral')}` },
      { title: 'Hydrodynamics', body: (p) => p.sliders('turbulence', 'plunge', 'chop', 'eddies', 'gravity', 'damping') },
      { title: 'Effluent', body: (p) => p.bank(effluentBank) },
      { title: 'Sand grains', body: (p) => html`${p.settings.liquid !== 'Sand' ? html`<button class="replay" @click=${() => p.tune(withLiquid('Sand'))}>Switch to sand</button>` : nothing}${p.sliders('sandGrain', 'sandWet', 'sandGlint', 'sandRidges', 'sandRelease')}` },
      { title: 'Suspended spheres', body: (p) => html`
        <button class="replay" @click=${() => emit(p, 'open-instrument', 'spheres')}
          aria-description="Choose a place for the group, set it in motion and adjust the drops.">Open Spheres ↗</button>` },
      { title: 'Oil & glue', body: (p) => p.sliders('necking', 'resinBubbles') },
      { title: 'Pool & shoreline', body: (p) => html`
        ${p.sliders('seasonStrength', 'seasonLength', 'debrisRate')}
        ${p.control('hardFloor')}
        ${p.settings.hardFloor ? html`
          <small>Pour onto the floor or run the falls. At 0% the drains close and water collects. Switching to the pool clears the puddles.</small>
          ${p.sliders('floorDrain', 'floorRelief', 'floorErosion')}
        ` : p.slider('depth')}
        ${p.sliders('basin', 'opening', 'bankStart', 'swell', 'current', 'glass', 'clearWater', 'caustics', 'shoreFoam', 'normal', 'reflection')}` },
      { title: 'Flood memory', body: (p) => p.settings.hardFloor
        ? html`<small>Hard floor uses its own water volume. Pool &amp; shoreline controls the floor.</small>`
        : worksRunning(p.settings) ? html`
          <small>HEADWORKS sets the waterline</small>
          ${p.sliders('floodSoak', 'floodDry', 'floodPocket', 'floodStain', 'floodMoss', 'floodLife')}
        ` : p.bank(floodBank, p.settings.floodEnabled ? html`
          <flood-gauge .settings=${p.settings} .monitor=${p.floodMonitor} .paused=${p.paused}></flood-gauge>
          ${p.sliders('floodBase', 'floodPulse', 'floodPeriod', 'floodHold', 'floodSoak', 'floodDry', 'floodPocket', 'floodStain', 'floodMoss', 'floodLife')}
        ` : nothing) },
      { title: 'Pressure & flight', body: (p) => html`<flight-pressure .settings=${p.settings} .pins=${p.pins}></flight-pressure>` },
      { title: 'Falling water', body: (p) => p.bank(nappeBank) },
      { title: 'Real falls', body: (p) => p.bank(realFallsBank) },
      { title: 'Water light & rainbows', body: (p) => p.bank(lightBank, html`<small slot="bow-angle">${bowReading(p.settings)}</small><control-path slot="bow-angle" field="bowMoon" link></control-path>`) },
      { title: 'Whitewater', body: (p) => p.bank(sprayBank) },
      { title: 'Spray & droplets', body: (p) => html`
        ${p.sliders('splashSize', 'crown', 'foam', 'spray', 'discharge')}
        <button class="replay" @click=${() => emit(p, 'open-instrument', 'droplets')}
          title="Edit size distribution, shape and motion in a separate window">Open Droplets ↗</button>` },
      { title: 'Stones & balls', body: (p) => html`${p.control('ball')}${p.sliders('radius', 'dropHeight', 'bounce', 'force', 'spin', 'wake', 'skipMist', 'buoyancy')}` },
      { title: 'Advanced physics', body: (p) => p.sliders('travel', 'waveK', 'phase', 'harmonic') },
    ],
    World: [
      { body: (p) => html`${p.control('region')}
        <landscape-controls .settings=${p.base ?? p.settings} .live=${p.settings}></landscape-controls>` },
      { title: 'Moonfall', body: (p) => p.bank(veilBank) },
      { title: 'Checkerball & floor', body: (p) => p.bank(checkerControls(p.settings)) },
      { title: 'Particles & fog', body: (p) => html`
        <button class="replay" @click=${() => emit(p, 'open-instrument', 'dryft')}
          aria-description="Place fog and mist and mix ash, embers, pollen, fireflies and glitter.">Open DRYFT ↗</button>` },
      { title: 'Distant terrain', body: (p) => html`${p.control('horizonStyle')}${p.sliders('horizonHeight', 'horizonDepth', 'horizonDistance', 'horizonRoughness', 'horizonTurn')}` },
      { title: 'Ice front', body: (p) => p.bank(iceFrontBank) },
      { body: (p) => html`${p.control('bed')}${p.control('space')}` },
      { body: (p) => ['Gorge', 'Orbit'].includes(p.settings.space) ? nothing : p.sliders('warp') },
      { body: (p) => p.slider('gravity') },
      { title: 'Industrial surfaces', body: (p) => p.bank(millBank) },
      { title: 'Landmarks', body: (p) => html`
        ${p.sliders('monumentHeight', 'monumentSpacing', 'tiers', 'courseHeight', 'ruinWear', 'monumentGold', 'caveHeight')}
        ${p.sliders('museumRelief', 'museumPatina', 'museumRake')}
        <small>${reliefCredit(p.settings) || 'Museum reliefs fit the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins and Pyramids.'}</small>` },
      { title: 'Cloud Terraces', body: (p) => p.bank(terraceBank) },
      { title: 'Flooded city', body: (p) => p.bank(relicBank) },
      { title: 'Neon Runoff', body: (p) => p.bank(foundryBank) },
      { title: 'Machine garden', body: (p) => p.bank(machineBank) },
      { title: 'Observatory', body: (p) => p.bank(palaceBank) },
      { title: 'Spillway mask', body: (p) => p.bank(maskBank) },
      { title: 'VRML worlds', body: (p) => p.bank(webBank) },
      { title: 'Waterfront', body: (p) => p.bank(waterfrontBank) },
      { title: 'Wet patterns', body: (p) => html`<wet-pattern-controls .base=${p.base ?? p.settings}
        .settings=${p.settings} .pins=${p.pins}></wet-pattern-controls>` },
      { title: 'Growth & vines', body: (p) => p.bank(growthBank, html`<branch-score slot="branch-score" .settings=${p.base ?? p.settings}></branch-score>`) },
      { title: 'Power station', body: (p) => p.bank(stationControlsFor(p.settings)) },
      { title: 'Rock formations', body: (p) => html`<rock-formation-controls .settings=${p.settings} .pins=${p.pins}></rock-formation-controls>` },
      { title: 'Basalt gorge', body: (p) => p.bank(gorgeBank) },
      { title: 'Lake cliff', body: (p) => p.bank(lakeCliffBank) },
      { title: 'Evergreen trees', body: (p) => p.bank(pineBank) },
      { title: 'Palm trees', body: (p) => p.bank(palmBank) },
      { title: 'Christmas trees', body: (p) => p.bank(christmasBank) },
      { title: 'Mangroves & roots', body: (p) => p.sliders('mangroves', 'rootHeight', 'rootSpread', 'rootDensity', 'rootReach') },
      { title: 'Poppies', body: (p) => p.bank(poppyBank) },
      { title: 'Redwoods', body: (p) => p.bank(redwoodBank) },
      { title: 'Mushrooms', body: (p) => html`
        ${p.control('mushroom')}${p.control('mushroomPatches')}
        ${p.sliders('fungi', 'fungusSize', 'capWidth', 'stemHeight', 'gillCount', 'capFleck', 'capWave', 'capGlow', 'alienHue', 'bioGlow', 'spores', 'tendrils', ...shroomTraits)}` },
      { title: 'Pond life', body: (p) => p.bank(pondControls(p.settings)) },
      { title: 'Sea life', body: (p) => html`
        <small>Raise the water clarity for a better view below the surface.</small>
        ${p.sliders('fish', 'rays', 'jellies', 'swimSpeed', 'animalSize', 'schoolSpread', 'swimDepth', 'schoolZ', 'seaHue', 'seaGlow', 'finBeat', 'shoalTurn', 'clearWater')}` },
      { title: 'Deer', body: (p) => p.bank(deerBank) },
      { title: 'Bats', body: (p) => p.sliders('bats', 'batSize', 'batSpeed') },
      { title: 'Macaw flock', body: (p) => html`${p.control('birdDetail')}${p.sliders('birds', 'macawSize', 'spacing', 'flockWidth', 'altitude', 'flight', 'wingbeat', 'plumage', 'birdGlow')}` },
      { title: 'Lightning', body: (p) => html`<small>Bright flashes. Local Forecast sets the intensity.</small>${p.control('boltType')}${p.sliders('boltRate', 'flashDuration', 'branches', 'chainLinks', 'boltWidth', 'boltReach', 'boltX', 'boltSpread', 'boltColor', 'sheetGlow')}` },
      { title: 'Ice waterfall', body: (p) => p.sliders('freeze', 'airTemp', 'iceHours', 'iceGrowth', 'icicles', 'iceRidge', 'iceVeins', 'iceDrip', 'iceGrain', 'iceFissure', 'iceScatter', 'iceGlaze', 'frost', 'translucency')
        .concat((['iceColumn', 'iceCone', 'iceConeWidth', 'iceSeeps'] as const).map((key) => p.slider(key, undefined, undefined, false, iceBlocked(p.settings)))) },
      { title: 'Steam & cooling', body: (p) => p.sliders('steam', ...steamKeys) },
      { title: 'Campfire & steam', body: (p) => html`<fire-controls .settings=${p.settings} .pins=${p.pins}></fire-controls>` },
    ],
    Motion: [
      { body: (p) => p.slider('timeScale') },
      { title: 'Wind & fog machines', body: (p) => p.bank(airBank) },
      { title: 'Heat shimmer', body: (p) => p.sliders('shimmerAir', 'shimmerRate', 'shimmerSize', 'shimmerLine') },
      { title: 'Plant movement', body: (p) => p.sliders('sway', 'bearing', 'windScale', 'flutter', 'hempFlex', 'grassFlex', 'fernFlex') },
      { title: 'Leaf shower', body: (p) => p.sliders('leafFall', 'leafSize', 'leafSpeed', 'leafLift', 'leafCurl', 'twirl', 'swirl', 'leafSpread', 'leafDepth', 'leafClusters', 'leafGold', 'autumn') },
      { title: 'Experimental math', body: (p) => html`${p.control('pattern')}${p.sliders('pi', 'folds', 'rate', 'frequency', 'amplitude', 'chaos')}<button class="replay" @click=${() => p.tune({ pi: Math.PI })}>Restore π</button>` },
    ],
    // Sound has no folders. Its two halves lead to Input and to Mixer.
    Sound: [
      { name: 'input', body: (p) => html`
        <strong>Use sound or scene activity to move controls</strong>
        ${p.audioInput()}
        <small>Choose a file, microphone, tab, Mix or Water. Test it silently and assign targets.</small>` },
      { name: 'mixer', body: (p) => html`
        <button class="replay" aria-description="Open generated audio channels, effects and playback settings." @click=${() => emit(p, 'open-mixer', null)}>Open Mixer ↗</button>
        <small>Generate and balance the sounds you hear.</small>` },
    ],
    Render: [
      { title: 'Monochrome & ink', body: (p) => p.bank(printBank) },
      { title: 'Neon contours', body: (p) => p.bank(neonBank) },
      { title: 'Light & time', body: (p) => html`<optical-controls .settings=${p.settings} .pins=${p.pins}></optical-controls>` },
      { body: (p) => html`<button class="replay" @click=${() => emit(p, 'open-instrument', 'demo')}
        aria-description="Choose and shape a demoscene screen effect.">Open SCENE.EXE ↗</button>` },
      { title: 'Lens flare', body: (p) => html`
        <preset-picker .recipes=${lensRecipes} .settings=${p.settings} subject="lens flare"></preset-picker>
        <small>Frame the sun or a lamp in the shot. Rocks and branches can hide the source.</small>
        ${p.sliders('flare', 'flareSpread', 'flareSize', 'flareCount', 'flareFringe', 'flareStreak', 'flareWidth', 'flareLength', 'flareSpikes', 'flareAngle', 'flareVeil', 'flareRing', 'flareCoating', 'flareHue', 'flareIris')}` },
      { title: 'Translucency & glow', body: (p) => p.sliders('leafTransmission', 'leafScatter', 'sprayLight', 'sprayThickness', 'waterfallFoam', 'bloomScatter', 'bloomReach', 'biolumeFalloff') },
      { body: (p) => html`${p.control('hdr')}${p.settings.hdr ? p.sliders('highlights') : nothing}${p.control('size')}
        ${['8K', '16K'].includes(p.settings.size) ? html`<small>Large render targets use significant GPU memory. The device limit applies.</small>` : nothing}
        ${p.control('quality')}` },
      { body: (p) => html`<button class="replay" @click=${() => emit(p, 'open-instrument', 'julia')}
        aria-description="Explore Julia and Mandelbrot orbits or adjust fractal surface detail.">Open JUL1A FRACTER ↗</button>` },
      { title: 'Motion detail', body: (p) => p.bank(stabilityBank) },
      { title: 'Light & texture', body: (p) => html`${p.slider('bloom')}${materialSends('bloom', p)}` },
      { body: (p) => html`${p.control('model')}${p.control('trace')}${p.control('aa')}${p.control('ao')}` },
    ],
    // The controls of an A/B mix are not scene settings.
    Mix: [{ body: (p) => html`<mix-controls .mix=${p.mix} .ready=${p.ready}></mix-controls>` }],
  }

  protected override render() {
    return SceneFolder.folders[this.place]
      .filter((piece) => (piece.title ?? piece.name ?? '') === this.folder)
      .map((piece) => piece.body(this))
  }
}
customElements.define('scene-folder', SceneFolder)

export type PlacedPiece = Readonly<{ place: ScenePlace; folder: string }>
/** What there is to open, by place and in the order they show. Untitled pieces
 * of a place share one empty folder name. Sound lends its two halves to the
 * windows they lead to, and A/B has the controls of the open mix. */
export const folderPieces: ReadonlyMap<string, readonly PlacedPiece[]> = new Map<string, readonly PlacedPiece[]>([
  ...(['Fluid', 'World', 'Motion', 'Render'] as const).map((place): [string, PlacedPiece[]] =>
    [place, [...new Set(SceneFolder.folders[place].map(({ title }) => title ?? ''))].map((folder) => ({ place, folder }))]),
  ['Input', [{ place: 'Sound', folder: 'input' }]],
  ['Mixer', [{ place: 'Sound', folder: 'mixer' }]],
  ['A/B', [{ place: 'Mix', folder: '' }]],
])
