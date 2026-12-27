import { boils } from '../sim/boil-away'
import type { CameraRig } from '../sim/camera'
import { lipRun } from '../sim/channel'
import { designerUniforms } from '../sim/designer'
import { MAX_BODIES, type Simulation } from '../sim/dynamics'
import { riverFlow, weatherFrame } from '../sim/environment'
import type { ProbeRequest } from '../sim/eyedropper'
import { floodActive, floodLevel } from '../sim/flood-memory'
import { forgeUniforms } from '../sim/forge'
import { skyService } from '../sim/foundry'
import { type GeometryScale, originalScale } from '../sim/geometry-detail'
import { hasLakeCliff } from '../sim/lake-cliff'
import { hasBuildings, landParts } from '../sim/land-parts'
import { lipBlocked } from '../sim/lip-rapids'
import { shareOf } from '../sim/liquid-mix'
import { OpticalClock } from '../sim/optics'
import { poolTide } from '../sim/orrery'
import { incomingDimensions } from '../sim/performance'
import { rockBlocked, rocksPlaced, writeRocks } from '../sim/placed-rocks'
import { pondActive } from '../sim/pond'
import { fallsLook } from '../sim/real-falls'
import { redwoodsGrow } from '../sim/redwoods'
import { reliefMask } from '../sim/reliefs'
import { canStrikeRock, noStrikes, strikesRock } from '../sim/rock-contact'
import { RockImpact } from '../sim/rock-impact'
import { seatKey, seatRocks } from '../sim/rock-seat'
import { slideShape, slides } from '../sim/rock-slide'
import { sceneFrame } from '../sim/scene-frame'
import { draftFrame, type Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import { boiling, filmCoefficients, flash, vents } from '../sim/thermal'
import { waterSamples } from '../sim/underwater'
import { stainActive } from '../sim/water-stain'
import { stormSky } from '../sim/weather-input'
import { patternSide } from '../sim/wet-patterns'
import { localSheet, primaryOnly, sheetGrid, traceCurtain } from '../sim/whitewater'
import { coverageForEdit, coverageUniforms, type Reveal } from '../sim/zone-effects'
import type { GradePreview } from '../sim/zones'
import { bambooRun, softBamboo } from './bamboo'
import { drawBankVertices, drawGaps } from './bank-draw'
import { BankLightmap } from './bank-lightmap'
import { BankView, bankFill } from './bank-visibility'
import { bareBranches } from './branch-draw'
import { landscapes } from './cache'
import { Caustics, sunlightSide } from './caustics'
import type { TreeMonitor } from './christmas/monitor'
import { firPasses } from './christmas/passes'
import { ColorScope } from './color-scope'
import { CoverageMaps, ordinary, type Variant } from './coverage'
import type { DeerMonitor } from './deer-monitor'
import { DyeAtlas } from './dye-atlas'
import { prepareFalls } from './falls-draw'
import { bedKey, Field, fieldKey, plainKey, poolPlace } from './field'
import { frameTile, uploadCameras } from './frame/cameras'
import { writeLandscape, writeSky, writeWeather } from './frame/environment'
import { frameRoom } from './frame/globals'
import { writeLayers } from './frame/layers'
import { SceneLighting } from './frame/lighting'
import { writeMaterials } from './frame/materials'
import { waterTiming } from './frame/timing'
import { writeLens, writeTransport, writeView } from './frame/view'
import { writeBanks, writeFalls, writeWater } from './frame/water'
import { writeWorld } from './frame/world'
import { FrameWriter } from './frame/writer'
import { prepareHeat } from './heat-draw'
import { FireMap, lavaBurning } from './lava-fire'
import { LightGrid, WaterHistory } from './light-grid'
import { LipStones } from './lip-rapids'
import { LocalReflection } from './local-reflection'
import { Looks, type ShowLook } from './looks'
import { streamedMaps } from './materials'
import { MistVolume, mistActive } from './mist'
import { coatPlants, MossCoat, strandsGrow } from './moss-coat'
import type { MossFrame, MossMonitor } from './moss-monitor'
import { openingDetails, openingSheet, photographic, plainOpening } from './opening'
import { encodeOverlays } from './overlay-draw'
import type { PalmMonitor } from './palm-monitor'
import { prepareParticles } from './particle-draw'
import { pipelinePlan, type Rock, type ScenePipelines, startPlan } from './pipelines'
import { PixelProbe } from './pixel-probe'
import { PlacedStones, placeRocks } from './placed-rocks'
import { emptyPond, PondLayout } from './pond'
import { encodePool, encodeReflectedAir } from './pool-draw'
import type { PoolMonitor } from './pool-monitor'
import { poolViewCode } from './pool-view'
import type { PoppyMonitor } from './poppy-monitor'
import { PostProcessing, postPlan } from './post-processing'
import type { LandscapeData } from './preparation'
import { birdPlumage, mushroomProp, seaProp, sporeProp } from './props'
import { rainOnWater } from './rain-contacts'
import type { DisplayPass } from './reconstruction'
import type { RedwoodMonitor } from './redwood-monitor'
import { RedwoodAir } from './redwoods/air'
import { RedwoodGrove } from './redwoods/grove'
import { wooded } from './redwoods/sites'
import { curtainProbeSize, reflectionPlan } from './reflection-plan'
import { gridFormat, RenderAssets } from './render-assets'
import { gridSizes, type QualityLevel, qualityLevel } from './render-quality'
import { RenderTargets, shadowMap, shadowSide, solidDepth } from './render-targets'
import { allocateTogether, ResourceGroup } from './resources'
import { RockSlide } from './rock-slide'
import { RockSpray } from './rock-spray'
import { linearProjection } from './scan-visibility'
import {
  type BindingContext,
  bindGroup,
  bindingsFor,
  type CameraBuffers,
  type SceneBindings,
  type SharedResources,
  textureViews,
} from './scene-bindings'
import { coverageShape, type HintOptions, landPasses, warmScene } from './scene-hints'
import { SceneObjects } from './scene-objects'
import { prepareScenery } from './scenery-draw'
import { ShadowPass } from './shadows'
import type { ShroomMonitor } from './shroom-monitor'
import type { SkyMonitor } from './sky-monitor'
import { drawSolids, packBodies } from './solid-instances'
import { WaveGrid } from './solver'
import { encodeSky, GalaxyArrival } from './static-sky'
import { SpherePass } from './suspended'
import type { TankMonitor } from './tank-monitor'
import { TerrainBuffers } from './terrain-buffers'
import { RenderTimer } from './timer'
import { treeRootProp } from './tree-root-draw'
import { FLOAT } from './vertex-layouts'
import { WaterLook } from './water-look'
import { WetFilm } from './wet-patterns'
import type { WindowFrame } from './window-stage'

// The mirror must be ready before the camera samples it.
const mirrorAndCamera = [1, 0] as const
const cameraOnly = [0] as const

const noSphereCasts = new Float32Array(20)

/** Whether this scene needs the volume at all, for mist from the landing or for falls that boil. */
const airborne = (s: Settings) => mistActive(s) || boils(s)
const sameHeights = (a: Terrain, b: Terrain) => a.heights.every((height, i) => height === b.heights[i])

export class Renderer {
  private destroyed = false
  rayLevel = 2
  rayScale = 1
  focusRays = false
  get lightTimes() {
    return this.timer?.passes
  }

  private readonly p: ScenePipelines
  private readonly lighting = new SceneLighting()
  private readonly frameData = new Float32Array(frameRoom)
  private readonly frameWriter = new FrameWriter(this.frameData)
  private readonly impact = new RockImpact()
  private rockSpray?: RockSpray
  /** Whether the falls of the last frame met rock. */
  private striking = false
  private slide?: RockSlide
  private slideKey: string | undefined
  private fireMap?: FireMap
  private readonly objects: SceneObjects
  get poppies() {
    return this.objects.poppies
  }

  get grove() {
    return this.objects.grove
  }

  get deer() {
    return this.objects.deer
  }

  get christmas() {
    return this.objects.christmas
  }

  private pond?: PondLayout
  private readonly view = textureViews()
  private lightGrid?: LightGrid
  private waterHistory?: WaterHistory
  private readonly unusedHistory: GPUBuffer
  private readonly bindingContext: BindingContext
  private bindings?: SceneBindings
  private dyeAtlas?: DyeAtlas
  private coverage?: CoverageMaps
  private readonly field: Field
  private readonly terrainBuffers: TerrainBuffers
  private get stone() {
    return this.terrainBuffers.stone
  }

  private area: string
  private bareArea: string
  private bedArea: string
  private readonly bodyData = new Float32Array(MAX_BODIES * 12)
  private readonly bodies: GPUBuffer
  private shadow: GPUTexture
  private readonly shadows: ShadowPass
  private readonly noise: GPUTexture
  private readonly uniforms: CameraBuffers
  /** What water, objects and the camera meet: the land and any placed rock. */
  terrain: Terrain
  land: Terrain
  ground: Terrain
  private rockKey: string | undefined
  private stones: PlacedStones | undefined
  private cinematicStones = false
  private lipStones?: LipStones
  private readonly bed: GPUBuffer
  private readonly bankLight = new BankLightmap()
  private floor?: GPUBuffer
  private readonly shared: SharedResources
  private architecture: LandscapeData['architecture']
  private readonly banks: [BankView, BankView, ...BankView[]] = [new BankView(false), new BankView(true)]
  /** What a window needs to look at this frame from another place. */
  private latest: Omit<WindowFrame, 'globals'> | undefined
  get sheetSize() {
    return this.latest?.mesh
  }

  private counts: [solid: number, withoutHemp: number, all: number]
  private hemp: LandscapeData['hemp']
  private bamboo: ReturnType<typeof bambooRun>
  private readonly optics = new OpticalClock()
  private readonly post: PostProcessing
  get history() {
    return this.post.history
  }

  private caustics?: Caustics
  get sunMap() {
    return this.caustics?.map
  }

  private readonly targets = new RenderTargets()
  private get images() {
    return this.targets.current
  }

  private get quality() {
    return this.targets.quality
  }

  get width() {
    return this.images?.color.width ?? 0
  }

  get height() {
    return this.images?.color.height ?? 0
  }

  private grid?: WaveGrid
  private patterns?: WetFilm
  private darkroom?: { grid: WaveGrid; clock: OpticalClock }
  private spheres: SpherePass | undefined
  private curtainProbe: LocalReflection | undefined
  private photoMirror: { batch: symbol; target: GPUTexture; time: number } | undefined
  private reset = false
  private previewVertices?: Float32Array
  private flooded = false
  /** The parts of the shaders that the mesh in `stone` is drawn with. Set only
   * together with that mesh, so that no other passes can draw it. */
  private own: ReturnType<typeof landParts>
  private readonly waterLook = new WaterLook()
  private readonly looks: Looks

  // Queue shared shader work while the worker builds the opening scene.
  // No geometry or textures are held if loading is cancelled.
  static async prepare(device: GPUDevice, format: GPUTextureFormat, serial = false, settings?: Settings) {
    const pipelines = await pipelinePlan(
      device,
      format,
      plainOpening(settings),
      openingSheet(settings),
    ).prepare(serial)
    return (maps: GPUTexture, settings: Settings) =>
      new Renderer(device, format, maps, settings, new RenderAssets(device, pipelines))
  }

  // With memory to spare, build the scene and compile the effects only it uses
  // while the shared passes compile. The first frame then has nothing to wait for.
  static overlap(
    device: GPUDevice,
    format: GPUTextureFormat,
    plan?: ReturnType<typeof startPlan>,
    initial?: Settings,
  ) {
    const { library, shared } = plan ?? startPlan(device, format, undefined, plainOpening(initial))
    return async (maps: GPUTexture, settings: Settings) => {
      const renderer = new Renderer(device, format, maps, settings, new RenderAssets(device, library))
      try {
        // Zone masks are variants of the finished passes.
        if (coverageUniforms(settings)[0]) await shared
        if (typeof device.createRenderPipelineAsync === 'function') renderer.warm(settings, false)
        else {
          const sheet = openingSheet(settings)
          if (sheet !== null) library.falls('Curtain', 'clear', sheet)
        }
        await shared
        await library.settled()
        return renderer
      } catch (error) {
        renderer.destroy()
        throw error
      }
    }
  }

  static begin(device: GPUDevice, format: GPUTextureFormat, initial?: Settings) {
    const pipelines = pipelinePlan(device, format, plainOpening(initial), openingSheet(initial)).now()
    return (maps: GPUTexture, settings: Settings) =>
      new Renderer(device, format, maps, settings, new RenderAssets(device, pipelines))
  }

  constructor(
    readonly device: GPUDevice,
    format: GPUTextureFormat,
    private readonly maps: GPUTexture,
    settings: Settings,
    private readonly assets = new RenderAssets(device, pipelinePlan(device, format).now()),
    private readonly miniature = false,
    staged = false,
    prepared?: LandscapeData,
  ) {
    const pending = new ResourceGroup()
    assets.retain()
    try {
      settings = sceneFrame(settings)
      this.p = assets.pipelines
      this.looks = new Looks(assets.looks)
      this.objects = new SceneObjects(device, assets, miniature, this.looks)

      this.field = pending.add(new Field(device, assets.scans))
      this.area = fieldKey(settings)
      this.own = landParts(settings)
      this.bareArea = settings.foliage
        ? fieldKey(Object.assign(draftFrame(settings), { foliage: false }))
        : this.area
      this.bedArea = bedKey(settings)
      this.plainArea = plainKey(settings)
      this.pool = poolPlace(settings)
      const { vertices, solidCount, withoutHemp, hemp, terrain, field, architecture } =
        prepared ?? landscapes.read(settings, this.miniature)
      if (this.miniature && !prepared) this.previewVertices = new Float32Array(vertices.buffer)
      this.architecture = architecture
      this.counts = [solidCount, withoutHemp, vertices.length / 8]
      this.hemp = hemp
      this.bamboo = bambooRun(vertices)
      this.land = this.ground = this.terrain = wooded(terrain)
      this.field.update(settings, this.terrain, field)
      this.objects.resetLand(settings, this.terrain)
      this.terrainBuffers = pending.add(new TerrainBuffers(device, assets, vertices, staged))
      this.unusedHistory = pending.add(
        device.createBuffer({ label: 'Disabled reflection history', size: 8, usage: GPUBufferUsage.STORAGE }),
      )
      this.bed = pending.add(
        this.assets.upload(this.terrain.heights, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST),
      )
      this.bodies = pending.add(
        device.createBuffer({
          label: 'Moving bodies',
          size: this.bodyData.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        }),
      )
      this.shadow = pending.add(shadowMap(device, shadowSide(settings, miniature)))
      this.noise = assets.noise
      const linear = device.createSampler({
        magFilter: 'linear',
        minFilter: 'linear',
        mipmapFilter: 'linear',
        addressModeU: 'repeat',
        addressModeV: 'repeat',
      })
      const compare = device.createSampler({
        compare: 'less-equal',
        magFilter: 'linear',
        minFilter: 'linear',
        mipmapFilter: 'linear',
      })
      const cameraBuffer = (label: string) =>
        pending.add(
          device.createBuffer({
            label,
            size: this.frameData.byteLength,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
          }),
        )
      this.uniforms = [cameraBuffer('Scene camera'), cameraBuffer('Reflection camera')]
      this.shared = [
        this.noise.createView(),
        linear,
        this.view(this.shadow),
        compare,
        { buffer: this.bodies },
      ]
      this.bindingContext = {
        device,
        p: this.p,
        uniforms: this.uniforms,
        shared: this.shared,
        bed: this.bed,
        unusedHistory: this.unusedHistory,
        fallbackCube: assets.fallbackCube,
        fallbackDepth: assets.fallbackDepth,
        view: this.view,
      }
      this.shadows = new ShadowPass(assets, this.bindingContext)
      this.post = new PostProcessing(this.bindingContext)
    } catch (error) {
      pending.destroy()
      assets.release()
      throw error
    }
  }

  preview(format: GPUTextureFormat, s: Settings, prepared?: LandscapeData) {
    return new Renderer(this.device, format, this.maps, s, this.assets, true, false, prepared)
  }

  partner(s: Settings, staged = false, prepared?: LandscapeData) {
    return new Renderer(this.device, FLOAT, this.maps, s, this.assets, this.miniature, staged, prepared)
  }

  // Both sides of a blend share one choice.
  set finishTrees(finish: boolean) {
    this.assets.finishTrees = finish
  }

  set geometryScale(scale: GeometryScale) {
    const previous = this.assets.geometryScale
    if ((!scale.projected && previous.projected) || (!scale.cinematic && previous.cinematic)) {
      this.assets.scans.releaseFine()
    }
    this.assets.geometryScale = scale
  }

  set halfReflections(half: boolean) {
    this.assets.halfReflections = half
  }

  matches(s: Settings) {
    return (s.foliage ? this.area : this.bareArea) === fieldKey(s)
  }

  private plainArea: string
  /** Where the waves are, see poolPlace. */
  private pool: string
  /** Go on with the land that stands, while a worker builds the one that differs in its loose stones alone. */
  keepsLand = false
  /** Whether a slide can rise or go on the land that stands, or a mud flat run
   * dry there. Only a few loose stones move, but the lake cliff is cut for a slide. */
  carries(s: Settings) {
    return !hasLakeCliff(s) && this.plainArea === plainKey(s)
  }

  /** With `blends`, another scene plays on meanwhile. These are the pictures of a
   * blend between the two. The compilations then begin one after another. */
  prefetch(s: Settings, compile: boolean | 'cut' = true, blends?: readonly Settings[]) {
    streamedMaps(this.maps)?.request(s)
    if (!compile) return
    return this.p.gather(() => {
      // A cut resets Looks before its first frame. It never interpolates from
      // the outgoing sheet or needs a clean copy of a stained waterfall.
      if (compile === 'cut') return this.hint(s, { target: 'cut' })
      this.compileScene(s)
      if (!blends) return
      for (const one of blends) this.compileScene(one, true)
      // These scenes have stones or drops by themselves, soon after they come.
      if (s.autoSkip) this.warmSplash(s)
      else if (boiling(s).heat) this.warmSplash(s, ['glass'])
      else if (s.checkerBall) this.warmSplash(s, ['bodies'])
    }, !!blends)
  }

  /** What a splash is drawn with. It can come in any scene, whenever someone touches the pool. */
  private warmSplash(
    s: Settings,
    parts: readonly ('bodies' | 'crown' | 'glass')[] = ['bodies', 'crown', 'glass'],
  ) {
    const [zones, masked] = coverageUniforms(s)
    for (const key of parts) this.p.warm(key, zones ? !!masked : undefined)
  }

  /** Effects compile beside the pictures, for this scene or another. */
  get compilingAny() {
    return this.p.compiling
  }

  /** Compile what a scene draws in the background. Requests no materials. A morph
   * only passes through it, so it needs no more than the settings ask for. */
  compileScene(s: Settings, passing = false, paced = false) {
    return this.p.gather(() => this.hint(s, passing ? { morph: true, target: 'staged' } : {}), paced)
  }

  /** Compile one effect that a scene lacks, while another plays. Gives nothing
   * once the scene has them all. */
  compileAhead(s: Settings) {
    return this.p.lookAhead(() => {
      this.hint(s)
      this.warmSplash(s)
    })
  }

  // Compile the active geometry's optional attachments without requesting
  // assets, allocating maps, changing settings or waiting for the GPU.
  prepareWaterReveal(s: Settings) {
    if (!coverageUniforms(s)[0]) this.hint(s, { edit: 'zones' })
  }

  /** Compile the wet rock before flooding is switched on. */
  prepareFlood(s: Settings) {
    return this.warmFlood(s, coverageShape(s))
  }

  private warmFlood(s: Settings, shaped?: boolean) {
    return this.p.warmFlood(this.hasArchitecture, !!this.stones?.any, slides(s), landParts(s), shaped)
  }

  /** Compile what only this land is drawn with, before anything shows it. Gives
   * nothing once it is there, and for land that has no shaders of its own. */
  prepareLand(s: Settings) {
    s = sceneFrame(s)
    const jobs = [this.prepareStone(s), this.prepareLanding(s)].filter(job => job !== undefined)
    return jobs.length ? Promise.all(jobs) : undefined
  }

  /** Whether water lands on rock shows only once the land is there. */
  private prepareLanding(s: Settings) {
    if (!this.device.createRenderPipelineAsync || this.rockIn(s, true) !== 'struck') return
    const sends = coverageUniforms(s),
      look = photographic(s) ? fallsLook(s) : 'plain'
    return this.p.land(
      `struck ${look} ${photographic(s) && mistActive(s)} ${stainActive(s)} ${sends[0] && sends[1]}`,
      () => this.hint(s, this.matches(s) ? {} : { target: 'cut' }),
    )
  }

  private prepareStone(s: Settings) {
    const shaped = coverageShape(s)
    const passes = landPasses(this.p, s, shaped)
    // A phone would first finish the effects of every scene passed by, and nothing waits for those.
    const buildings = hasBuildings(s) && !this.p.oneByOne ? this.buildingPasses(s, shaped) : []
    if (!(passes.length || buildings.length) || !this.device.createRenderPipelineAsync) return undefined
    return this.p.land(`${passes.join()} ${buildings.join()} ${shaped}`, () => {
      for (const pass of passes) this.p.warmLand(...pass, shaped)
      for (const pass of buildings) this.p.warm(pass, shaped)
    })
  }

  /** Compile the stone of buildings before the first one stands. */
  prepareBuildings(s: Settings) {
    const shaped = coverageShape(s)
    for (const pass of this.buildingPasses(s, shaped)) this.p.warm(pass, shaped)
  }

  /** What is missing to draw a building. Wet stone can take a moment longer, and until then it is dry. */
  private buildingPasses(s: Settings, shaped?: boolean) {
    return (['built', ...(floodActive(s) ? (['floodBuilt'] as const) : [])] as const).filter(pass =>
      this.p.missing(pass, shaped),
    )
  }

  // Start required passes together. A live look can keep the old one
  // on screen, so its caller can spread the requests over several frames.
  private compile(s: Settings, shaped?: boolean, ready = this.p.ready) {
    return ready(() => {
      this.hint(s)
      // A mask on screen or a mix can ask for more than the settings do.
      if (shaped !== undefined) this.hint(s, { edit: shaped ? 'mask' : 'zones' })
    })
  }

  private get hasArchitecture() {
    return this.architecture.start < this.architecture.end
  }

  /** Compile lava's fire before its slider first moves. */
  prepareFire(s: Settings) {
    return this.p.warmFire(coverageShape(s))
  }

  prepareZones(s: Settings, key: string) {
    // Water key uses the same three fractional water channels as A/B.
    // Start compiling those optional targets before the first patch change.
    if (key === 'rackWire') {
      this.p.warm('rack')
      this.p.warm('rescan')
      this.p.warm('extended')
      this.p.warm('display')
      return this.prepareWaterReveal(s)
    }
    const layout = coverageForEdit(s, key)
    if (layout) this.hint(s, { edit: layout })
  }

  /** Compile what a first placed rock needs while Boulder is open, so adding
   * it does not hold up a frame. What is there already costs nothing. */
  prepareRocks(s: Settings) {
    if (rockBlocked(s)) return
    const rocks = s.rocks || writeRocks([{ shape: 'Round', material: 'Slate', turn: 0 }])
    // Live settings read through a prototype, which a spread would lose.
    this.hint(Object.assign(Object.create(s) as Settings, { rocks, rockSpray: s.rockSpray || 1 }))
  }

  /** Compile the falls that Stacks' button brings, while its window is open. */
  prepareSurges(s: Settings, patch: Partial<Settings>) {
    this.hint(Object.assign(Object.create(s) as Settings, patch))
  }

  get uploading() {
    return this.terrainBuffers.uploading
  }

  stageUpload(frames = 1) {
    this.terrainBuffers.stage(frames)
  }

  /** Phones edit in place. A desktop can prepare an edit beside the visible land. */
  bring(s: Settings) {
    return landscapes.compact || this.matches(s) || this.terrainBuffers.bring(s, fieldKey(s))
  }

  /** The Christmas trees of a scene that waits for its turn grow a little in each frame. */
  growAhead(s: Settings) {
    this.objects.growAhead(s, this.ground, this.area)
  }

  // Snapshot only what compilation needs from this view. A hint must never allocate
  // a mesh or change the wave grid of the renderer that is still on screen.
  private hint(settings: Settings, options: HintOptions = {}) {
    const s = sceneFrame(settings)
    const falling = s.flow > 0 || s.worksEnabled || s.freeze > 0 || s.riverEnabled
    warmScene(
      s,
      {
        device: this.device,
        pipelines: this.p,
        props: this.assets.props,
        looks: this.looks,
        miniature: this.miniature,
        hasArchitecture: this.hasArchitecture,
        sheet: this.waterLook.sheet,
        falling,
        rock: this.rockIn(s, falling),
      },
      options,
    )
  }

  /** What stands in the way of a scene's falls. Land that is still being built tells later. */
  private rockIn(s: Settings, falling: boolean): Rock {
    if (!canStrikeRock(s)) return 'clear'
    if (s.rockSpray > 0 && rocksPlaced(s)) return 'parted'
    const here = this.matches(s),
      terrain = here ? this.terrain : landscapes.terrain(s)
    const strikes = terrain ? (here && this.striking) || strikesRock(s, terrain) : s.rockSpray > 0
    return falling && strikes ? 'struck' : 'clear'
  }

  warm(s: Settings, morph: boolean) {
    this.hint(s, { morph, target: 'staged' })
    this.waves(qualityLevel[s.quality])
  }

  compositeTarget(w: number, h: number, budget: number, exact = false) {
    const [width, height] = exact ? ([w, h] as const) : incomingDimensions(w, h, budget)
    return this.device.createTexture({
      size: [width, height],
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
  }

  /** What the falls touch: a hard floor, the rock they run down, or rock in their way. */
  private get contact() {
    if (this.floor) return this.floor
    if (this.slideKey && this.slide) return this.slide.table
    return this.rockSpray?.buffer ?? this.bed
  }

  clear() {
    this.reset = true
    this.objects.restartIce()
    this.post.clear()
    this.looks.open()
  }

  private timer?: RenderTimer
  gpuSample: ((ms: number) => void) | undefined
  gradePreview: GradePreview | undefined
  private colorScope?: ColorScope
  private sampledGrade: number | undefined
  private readonly galaxyArrival = new GalaxyArrival()
  private readonly capturedSky = { revision: 0, azimuth: 0, elevation: 0, rotation: 0, heading: 0 }
  paintSky(screen: SkyMonitor, camera: CameraRig, force = false) {
    if (!this.images || this.bindings?.rt !== this.images || !this.capturedSky.revision) return
    const world = camera.camera.matrixWorld.elements
    this.capturedSky.heading = Math.round((Math.atan2(-world[8], world[10]) * 180) / Math.PI)
    screen.paint(this.device, this.images.radiance, this.capturedSky, force)
  }

  /** The frame that was just submitted, for a window with a camera of its own. */
  private get windowFrame(): WindowFrame | undefined {
    const { latest } = this
    return latest && this.images && this.bindings?.rt === this.images
      ? { ...latest, globals: this.frameData }
      : undefined
  }

  /** A few palms of their own, for a window. */
  paintPalms(screen: PalmMonitor, force: boolean) {
    const { windowFrame: frame, p } = this
    if (!frame) return
    screen.deferred = !this.looks.shows('palm window', true, '', false, () =>
      p.ready(() => {
        p.warm('grove')
        p.warm('groveShadow')
      }),
    )
    if (!screen.deferred)
      screen.paint(
        this.device,
        {
          ...frame,
          layout: p.poppyFrame,
          pipeline: p.grove,
          shadowPipeline: p.groveShadow,
          bindSun: camera =>
            bindGroup(this.device, p.sunFrame, [{ buffer: camera }, this.shared[0], this.shared[1]]),
        },
        force,
      )
  }

  /** A stone of its own with the moss and lichen of the scene, for a window. */
  paintMoss(screen: MossMonitor, force: boolean) {
    const { windowFrame: frame, p } = this
    if (!frame) return
    const { s } = frame,
      coat = this.windowCoat(s)
    const stone = this.looks.shows('stone window', true, '', false, () =>
      p.ready(() => p.warm('placedStone')),
    )
    // Never the stone without what grows on it. The last picture stays until then.
    screen.deferred = !stone || (coatPlants(s).length > 0 && !coat?.scene.complete(s))
    if (!screen.deferred)
      screen.paint(this.device, { ...frame, stone: p.placedStone, bank: this.assets.bankPass(), coat }, force)
  }

  /** What a window needs to grow moss and lichen on a stone of its own. Every
   * pass gets ready as the window opens, so that no kind has to wait for it. */
  private windowCoat(s: Settings): MossFrame['coat'] {
    const { device, p, shared } = this
    const scene = this.objects.moss
    if (
      !this.looks.shows('moss window', true, '', false, () =>
        p.ready(() => {
          p.warmMossWork(true)
          for (const pass of ['mossScan', 'lichenScan', 'mossStrands'] as const) p.warm(pass)
        }),
      ) ||
      !scene
    )
      return
    const strands = strandsGrow(s)
    return {
      scene,
      make: () => new MossCoat(device, p.mossFrame, scene.quality, scene),
      stand: (cmd, coat, camera, stones) => {
        if (strands)
          coat.stand(
            cmd,
            p.strandSteps(),
            p.strandFrame,
            'window',
            () => stones.supports,
            [camera],
            shared[0],
            shared[1],
            this.contact,
          )
        else coat.fell()
      },
      draw: (pass, coat, stones) => {
        pass.setBindGroup(1, coat.groups[0]!)
        for (const plant of coat.plants) stones.draw(pass, p.coat(plant, 'Scan'))
        coat.drawStrands(pass, () => p.mossStrands, 0)
      },
    }
  }

  /** The deer once more, for a window. */
  paintDeer(screen: DeerMonitor, force: boolean) {
    const { windowFrame: frame, p } = this
    if (!frame) return
    screen.deferred = !this.looks.shows('deer window', true, '', false, () =>
      p.ready(() => {
        for (const key of ['deer', 'deerHead', 'deerHair'] as const) p.warm(key)
      }),
    )
    // The skins are built while the passes compile.
    if (screen.deferred) screen.prepare(this.device, p.deerFrame)
    else
      screen.paint(
        this.device,
        { ...frame, layout: p.deerFrame, pipes: { body: p.deer, head: p.deerHead, hair: p.deerHair } },
        force,
      )
  }

  /** One Christmas tree of its own, for a window. */
  paintTree(screen: TreeMonitor, force: boolean) {
    const { windowFrame: frame, p } = this
    if (!frame) return
    const whole = this.looks.shows('christmas window', true, '', false, () =>
      p.ready(() => p.warmXmas(false, undefined, true)),
    )
    // The bare tree stands as soon as it can be drawn, and what hangs on it follows piece by piece.
    screen.deferred = !whole && !firPasses.every(p.xmasIfReady)
    if (!screen.deferred)
      screen.paint(
        this.device,
        { ...frame, layout: p.xmasFrame, pipeline: whole ? p.xmas : p.xmasIfReady },
        force,
      )
    // A paused scene has to come back for the rest.
    if (!whole) screen.deferred = true
  }

  /** The poppies once more, for a window. */
  paintPoppies(screen: PoppyMonitor, force: boolean) {
    const { windowFrame: frame, p } = this
    if (!frame) return
    screen.deferred = !this.looks.shows('poppy window', true, '', false, () =>
      p.ready(() => p.warm('poppies')),
    )
    if (screen.deferred) return
    screen.paint(this.device, { ...frame, layout: p.poppyFrame, pipeline: p.poppies }, force)
  }

  /** A few mushrooms of their own, for a window. */
  paintShrooms(screen: ShroomMonitor, force: boolean) {
    const { windowFrame: frame, p } = this
    if (!frame) return
    screen.deferred = !this.looks.shows('mushroom window', true, '', false, () =>
      p.ready(() => {
        p.warmProp(mushroomProp)
        p.warmProp(sporeProp)
      }),
    )
    if (!screen.deferred)
      screen.paint(this.device, { ...frame, caps: p.prop(mushroomProp), spores: p.prop(sporeProp) }, force)
  }

  /** The animals of the pool in a tank of their own, for a window. */
  paintTank(screen: TankMonitor, force: boolean) {
    const { windowFrame: frame, p } = this
    if (!frame) return
    screen.deferred = !this.looks.shows('tank window', true, '', false, () =>
      p.ready(() => p.warmProp(seaProp)),
    )
    if (!screen.deferred) screen.paint(this.device, { ...frame, animals: p.prop(seaProp) }, force)
  }

  /** The frame in which a window drew a redwood last. */
  private redwoodShown: Renderer['latest']
  /** An example redwood for a window, in the same way. It has bark of its own kind, planted or not. */
  paintRedwood(screen: RedwoodMonitor, force: boolean) {
    const { windowFrame: frame, p, device } = this
    if (!frame) return
    const { s } = frame,
      sequoia = s.redwoodKind === 'Giant sequoia',
      fine = this.quality > 0
    const { redwoods } = this.objects
    const planting = redwoodsGrow(s) && (!redwoods || redwoods.sequoia !== sequoia || redwoods.growing)
    screen.planting(planting)
    screen.deferred = !this.looks.shows(sequoia ? 'sequoia window' : 'redwood window', true, '', false, () =>
      p.warmRedwoods(sequoia, false, undefined, true),
    )
    if (screen.deferred) return
    // The bark of the other kind gets ready behind the first picture, or choosing it would show the old tree for seconds.
    if (screen.drawn && !planting && !p.oneByOne)
      this.looks.shows(sequoia ? 'redwood window' : 'sequoia window', true, '', false, () =>
        p.warmRedwoods(!sequoia, false, undefined, true),
      )
    // The foot and the whole tree take turns, so that no frame has to grow both.
    screen.deferred = !force && this.redwoodShown === this.latest
    if (screen.deferred) return
    if (
      screen.paint(
        device,
        {
          ...frame,
          sequoia,
          fine,
          pipeline: p.redwood,
          clear: () => new RedwoodGrove(device, p.redwoodLayouts, fine, sequoia),
        },
        force,
      )
    )
      this.redwoodShown = this.latest
  }

  /** A look of the scene or of a window is being compiled. */
  get compiling() {
    return this.looks.busy
  }

  /** Show the hourglass while the scene builds. Compiling a spare
   * species for a window in the background need not change the pointer. */
  get building() {
    return this.objects.growing || this.looks.building
  }

  get growing() {
    return this.building || this.looks.busy
  }

  /** The uniforms and wave grid still hold the frame that was just drawn. */
  paintPool(screen: PoolMonitor, force = false) {
    if (this.grid && this.capturedSky.revision)
      screen.paint(
        this.device,
        { frame: this.uniforms[0], water: this.grid.current, code: poolViewCode },
        force,
      )
  }

  get beamClock(): Readonly<Pick<OpticalClock, 'ballastTurns' | 'restartTurns'>> {
    return this.optics
  }

  get sailTurns() {
    return this.optics.sailTurns
  }

  /** How far the light of toxic waste is in its pulse, from 0 to 1. */
  get wasteTurn() {
    return this.optics.effluent.turn
  }

  get inkTurns() {
    return this.optics.inkTurns
  }

  readColorScope(picture = false) {
    if (!this.images || this.bindings?.rt !== this.images || this.sampledGrade === undefined) return
    this.colorScope ??= new ColorScope(this.device)
    return this.colorScope.read(this.images.color, this.sampledGrade, picture)
  }

  private mist: MistVolume | undefined
  private probe?: PixelProbe
  inspect(point: ProbeRequest, output: GPUTexture, camera: CameraRig, s: Settings, sim: Simulation) {
    if (!this.images || this.bindings?.rt !== this.images || !this.grid || this.probe?.busy) return
    this.probe ??= new PixelProbe(this.device)
    return this.probe.read(
      point,
      output,
      this.images.depth,
      this.images.color,
      this.grid,
      camera,
      s,
      sim,
      this.masks,
      this.slideKey ? this.slide : undefined,
    )
  }

  destroy() {
    // The last scene using the shared meshes owns their release. A second
    // close of a preview must not consume another scene's reference.
    if (this.destroyed) return
    this.destroyed = true
    this.latest = undefined
    delete this.bindings
    this.coverage?.destroy()
    this.dyeAtlas?.destroy()
    this.timer?.dispose()
    this.probe?.destroy()
    this.colorScope?.destroy()
    this.spheres?.destroy()
    this.curtainProbe?.destroy()
    this.post.destroy()
    this.bankLight.destroy()
    this.floor?.destroy()
    this.rockSpray?.destroy()
    this.slide?.destroy()
    this.fireMap?.destroy()
    this.mist?.destroy()
    this.releaseWaterLight()
    this.unusedHistory.destroy()
    this.objects.destroy()
    this.shadows.releaseFixed()
    this.assets.release()
    this.field.destroy()
    this.stones?.destroy()
    this.lipStones?.destroy()
    this.grid?.destroy()
    this.patterns?.destroy()
    this.releaseExposure()
    this.terrainBuffers.destroy()
    for (const item of [this.bodies, this.bed, this.shadow, ...this.uniforms]) item.destroy()
    this.targets.release()
  }

  private get masks() {
    return this.coverage?.textures
  }

  private prepareCoverage(width: number, height: number, enabled: boolean, masked: boolean) {
    const previous = this.coverage
    if (previous && (!enabled || previous.width !== width || previous.height !== height)) {
      previous.destroy()
      delete this.coverage
    }
    if (!enabled) return
    this.coverage ??= new CoverageMaps(this.device, width, height, masked)
    return this.coverage.select(masked)
  }

  private prepareSunlight(s: Settings, resolution: number) {
    const sunSide = shadowSide(s, this.miniature)
    if (this.shadow.width !== sunSide) {
      const replacement = allocateTogether(group => {
        const texture = group.add(shadowMap(this.device, sunSide))
        return { texture, view: this.view(texture) }
      })
      this.shadows.invalidate()
      this.shadow.destroy()
      this.shadow = replacement.texture
      this.shared[2] = replacement.view // global binding 3
      delete this.bindings
    }
    if (this.caustics && (!s.rayFocus || this.caustics.n !== resolution)) {
      this.caustics.destroy()
      delete this.caustics
    }
    if (s.rayFocus) this.caustics ??= new Caustics(this.bindingContext, resolution)
  }

  private prepareWaterLight(survey: number, temporal: boolean, width: number, height: number) {
    if (survey !== (this.lightGrid?.side ?? 0)) {
      this.lightGrid?.destroy()
      delete this.lightGrid
      if (survey) this.lightGrid = new LightGrid(this.device, survey)
    }
    if (!temporal || this.waterHistory?.width !== width || this.waterHistory.height !== height) {
      this.waterHistory?.buffer.destroy()
      delete this.waterHistory
      if (temporal) this.waterHistory = new WaterHistory(this.device, width, height)
    }
  }

  private releaseWaterLight() {
    this.caustics?.destroy()
    delete this.caustics
    this.lightGrid?.destroy()
    delete this.lightGrid
    this.waterHistory?.buffer.destroy()
    delete this.waterHistory
  }

  releaseTargets() {
    this.releaseWaterLight()
    this.post.releaseTargets()
    this.shadows.releaseFixed()
    this.dyeAtlas?.destroy()
    delete this.dyeAtlas
    this.coverage?.destroy()
    delete this.coverage
    this.releaseExposure()
    this.photoMirror = undefined
    this.targets.release()
    delete this.bindings
  }

  /** The picture that a strobe holds and the copies of a feedback go on through
   * a blend, whichever of its two worlds draws them. */
  takeVideoEffects(previous: Renderer) {
    this.post.takeEffects(previous.post)
  }

  takeTargets(previous: Renderer) {
    if (!this.targets.take(previous.targets)) return
    delete previous.bindings
    delete this.bindings
  }

  private releaseExposure() {
    this.darkroom?.grid.destroy()
    delete this.darkroom
  }

  private waves(q: QualityLevel) {
    const n = gridSizes[q].wave
    if (this.grid?.n === n) return this.grid
    // A moving exposure copies the live grid. It cannot rewind from a
    // different resolution, even if the output texture is still the same size.
    this.releaseExposure()
    this.grid?.destroy()
    delete this.grid
    this.assets.grid(n)
    this.grid = new WaveGrid(this.device, n, this.bed)
    return this.grid
  }

  private preparePatterns(s: Settings, sim: Simulation, side: number, opening: boolean) {
    // Keep a modulated field across brief zero crossings, but release
    // both surfaces on a plain bypass, a scene reset or a detail change.
    const bypass = !s.patternMix && (!s.routes.patternMix || opening)
    if (this.patterns && (bypass || this.patterns.side !== side)) {
      this.patterns.destroy()
      delete this.patterns
      sim.patterns.reset()
    }
    if (!s.patternMix) {
      this.patterns?.silence(sim)
      return
    }
    this.patterns ??= new WetFilm(this.device, side)
    return this.patterns
  }

  private updateDye(
    cmd: GPUCommandEncoder,
    s: Settings,
    sim: Simulation,
    quality: QualityLevel,
    photo: boolean,
  ) {
    if (!photo && s.dyeEnabled && s.dyeLead)
      sim.dye.prime(s, sim.time, sim.terrain, false, sim.transit.coilLead(s))
    // A dry manual dropper needs no map. Retain it between automatic
    // pulses to avoid allocation churn. A blank paper or mask can stand alone.
    const pigment =
      s.dyeEnabled &&
      s.riverEnabled &&
      (s.dyeMask ||
        s.dyePaper ||
        (s.dyeOpacity && (sim.dye.rows.length || (this.dyeAtlas && s.dyeFeed === 'Pulse' && s.dyeDose))))
    const dyeSize = !pigment ? 0 : this.miniature ? 192 : photo ? 1536 : gridSizes[quality].dye
    if (this.dyeAtlas && this.dyeAtlas.size !== dyeSize) {
      this.dyeAtlas.destroy()
      delete this.dyeAtlas
    }
    if (dyeSize) {
      this.dyeAtlas ??= new DyeAtlas(this.device, dyeSize)
      this.dyeAtlas.update(cmd, sim.dye, s)
      this.dyeAtlas.roll(cmd, sim.dye, s, sim.transit, sim.time)
    }
  }

  // Blend the soft edges of the bamboo over what is already in the picture.
  private drawBamboo(pass: GPURenderPassEncoder, variant: Variant) {
    const [first, count] = this.bamboo
    // From the start of the grove each culm face starts on a six-vertex boundary.
    pass.setVertexBuffer(0, this.stone, 32 * first, 32 * count)
    pass.setBindGroup(1, this.assets.bankPass())
    for (const edges of [this.p.bambooRim, this.p.bambooWisp]) {
      pass.setPipeline(variant(edges))
      pass.draw(count)
    }
  }

  // Keep the vertex pipeline, depth test and primitive order identical
  // for both draws. The first fills depth for solids only. The second
  // replaces every provisional pixel using the normal less-equal test.
  private drawBanks(
    pass: GPURenderPassEncoder,
    limit: number,
    density: number,
    depthOnly: boolean,
    variant: Variant = ordinary,
    hidden?: readonly number[],
  ) {
    const { start, end } = this.architecture
    pass.setPipeline(variant(this.p.bank(this.flooded ? 'floodRocks' : 'rocks', this.own)))
    pass.setBindGroup(1, this.assets.bankPass(depthOnly))
    const first = drawGaps(pass, hidden)
    if (start === end) drawBankVertices(pass, this.hemp, limit, density, first)
    else {
      if (first < start) pass.draw(start - first, 1, first)
      if (limit > end) drawBankVertices(pass, this.hemp, limit, density, end)
      pass.setPipeline(variant(this.flooded ? this.p.floodBuilt : this.p.built))
      pass.draw(end - start, 1, start)
    }
  }

  // Picking, automatic throws and acoustic reflections all need the same
  // height field before the first physics step of a new scene.
  // An edit changes the land of the scene on screen, so whatever still
  // compiles goes on waiting. Any other new land opens another scene.
  syncTerrain(s: Settings, sim: Simulation, prepared?: LandscapeData, edited = false) {
    s = sceneFrame(s)
    const area = fieldKey(s)
    this.terrainBuffers.retireIdle()
    if (
      area !== (s.foliage ? this.area : this.bareArea) &&
      (prepared || !(this.keepsLand && this.carries(s)))
    ) {
      const brought = prepared ? undefined : this.terrainBuffers.ready(area)
      const { vertices, solidCount, withoutHemp, hemp, terrain, field, architecture } =
        prepared ?? brought?.land ?? landscapes.read(s, this.miniature, this.previewVertices)
      this.terrainBuffers.replace(vertices, brought)
      if (this.miniature && !prepared) this.previewVertices = new Float32Array(vertices.buffer)
      // A planted mesh already contains the bare prefix. Going the other
      // way can require more vertices, but the water and collision bed stay.
      const bareArea = s.foliage ? fieldKey(Object.assign(draftFrame(s), { foliage: false })) : area
      const bedArea = bedKey(s),
        changedBed = bedArea !== this.bedArea
      const sameScene = this.plainArea === plainKey(s)
      const pool = poolPlace(s),
        stood = this.land
      this.area = area
      this.own = landParts(s)
      this.bareArea = bareArea
      this.plainArea = plainKey(s)
      this.bedArea = bedArea
      this.architecture = architecture
      this.counts = [solidCount, withoutHemp, vertices.length / 8]
      this.hemp = hemp
      this.bamboo = bambooRun(vertices)
      this.land = this.ground = this.terrain = wooded(terrain)
      // The falls let go of the slide's table, see contact.
      if (this.slideKey) delete this.bindings
      this.rockKey = this.slideKey = undefined
      this.field.update(s, this.terrain, field)
      this.objects.resetLand(s, this.terrain)
      this.shadows.invalidate()
      if (changedBed) {
        this.device.queue.writeBuffer(this.bed, 0, this.terrain.heights)
        // A slide that comes or goes is no other scene. The pool keeps its
        // waves, and the frame goes on without what still compiles.
        if (!edited && !sameScene) this.clear()
        // So it does over any other edited ground, as when a flood rises. A pool
        // elsewhere starts still. So does a paused one with other ground in it,
        // since its shore moves only with the waves.
        else if (!sameScene && (pool !== this.pool || (sim.paused && !sameHeights(stood, terrain))))
          this.reset = true
      }
      this.pool = pool
    }
    this.raiseSlide(s)
    this.placeRocks(s)
    sim.terrain = this.terrain
  }

  private prepareGround(s: Settings, sim: Simulation) {
    const { device } = this
    this.syncTerrain(s, sim, undefined, true)
    if (s.bankLightmap && s.ambient && this.bankLight.update(device, this.terrain)) delete this.bindings
    // Upload one shared contact field before drawing the opaque floor,
    // film, spray and objects. A paused edit has no integration step.
    const floor = sim.syncFloor(s)
    if (floor) {
      if (!this.floor) {
        this.floor = device.createBuffer({
          label: 'Floor elevation, water depth and momentum',
          size: floor.cells.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        })
        delete this.bindings
      }
      device.queue.writeBuffer(this.floor, 0, floor.displayField())
    } else if (this.floor) {
      this.floor.destroy()
      delete this.floor
      delete this.bindings
    }
    this.stageUpload()
    return floor
  }

  // The rock the falls run down. Its water waits for the frame, see render.
  private raiseSlide(s: Settings) {
    const key = slideShape(s)
    const before = this.slideKey ?? ''
    if (key === before) return
    if (key) {
      const placed = RockSlide.place(this.device, this.slide, s, this.land, this.bed)
      this.slide = placed.slide
      this.ground = placed.ground
    } else {
      this.device.queue.writeBuffer(this.bed, 0, this.land.heights)
      this.ground = this.land
    }
    this.terrain = this.ground
    if (Boolean(key) !== Boolean(before)) delete this.bindings
    this.slideKey = key
    // Palms that its rock covers step aside, and come back when it goes.
    this.objects.resetPalms()
    this.rockKey = undefined
    this.shadows.invalidate()
  }

  // A few milliseconds for each move, once a frame. The banks, their plants
  // and the waves already in the pool stay as they are.
  private placeRocks(s: Settings) {
    const poses = seatRocks(s),
      key = seatKey(poses)
    if (key === this.rockKey) return
    if (!key && !this.stones?.any) {
      this.rockKey = key
      return
    }
    const placed = key ? placeRocks(poses, this.ground) : undefined
    const terrain = placed?.terrain ?? this.ground
    const stones = this.stones ?? new PlacedStones(this.device)
    let wroteBed = false
    try {
      this.device.queue.writeBuffer(this.bed, 0, terrain.heights)
      wroteBed = true
      stones.place(placed?.shapes ?? [], placed?.instances ?? new Float32Array())
    } catch (error) {
      if (!this.stones) stones.destroy()
      // The old instance list is still visible. Restore its collision bed.
      if (wroteBed) this.device.queue.writeBuffer(this.bed, 0, this.terrain.heights)
      throw error
    }
    this.stones = stones
    this.terrain = terrain
    this.rockKey = key
    this.shadows.invalidate()
  }

  render(
    output: GPUTexture,
    camera: CameraRig,
    sim: Simulation,
    s: Settings,
    steps: number,
    mix?: { image: GPUTexture; progress: number; shape: import('../sim/slides').TransitionShape },
    displayFormat = output.format,
    effect?: import('../sim/slides').SlideFrame,
    display?: DisplayPass,
    layer?: { source: true; width: number; height: number } | (Reveal & { source: false; image: GPUTexture }),
  ) {
    s = sceneFrame(weatherFrame(s, sim.time, sim.airMotion))
    if (s.worksEnabled) s = sim.waterFrame(s)
    const world = layer?.source === false ? layer.image : undefined
    const q = qualityLevel[s.quality]
    const { device, p } = this
    const w = layer?.source ? layer.width : output.width,
      h = layer?.source ? layer.height : output.height
    const floor = this.prepareGround(s, sim)
    const film = camera.film
    const { rays, reflect, compactReflection, formsOnly, survey } = reflectionPlan(s, {
      width: w,
      height: h,
      quality: q,
      miniature: this.miniature,
      film,
      rayLevel: this.rayLevel,
    })
    const post = postPlan(s, film, this.gradePreview, layer?.source)
    const { filmWet, halation, inspecting, maskPreview, scatter } = post
    camera.inspectingMask = maskPreview
    // A print can use denser geometry but must keep the live wave buffers.
    const live = film && this.grid ? this.grid : this.waves(q)
    const rt = this.targets.prepare(device, {
      width: w,
      height: h,
      quality: q,
      reflect,
      photo: !!film,
      halfReflections: this.assets.halfReflections,
      rayScale: s.trace && !film ? this.rayScale : 1,
      scatter,
    })
    const sends = coverageUniforms(s, post.source || maskPreview)
    const shaped = sends[0] ? !!sends[1] : undefined
    const wait = !!film || this.assets.finishTrees
    const shows: ShowLook = (look, on, kind = '', compile = () => this.compile(s, shaped, p.readyForEdit)) =>
      this.looks.shows(look, on, `${kind} ${shaped}`, wait, compile)
    const run = slides(s)
    this.flooded = shows(
      'wet rock',
      floodActive(s),
      `${this.hasArchitecture} ${!!this.stones?.any} ${run} ${this.own}`,
      () => this.warmFlood(s, shaped),
    )
    const scanned = this.flooded ? p.floodScanned : p.scanned
    const showLip = s.lipRocks && !lipBlocked(s)
    if (showLip) this.lipStones ??= new LipStones(device)
    const lipStones = showLip ? this.lipStones : undefined
    lipStones?.update(s)
    // The raised short run is the bed for Lip Designer's rocks. Without
    // those rocks it protrudes above the original cliff and casts a band.
    const shortRun = lipStones?.any ? lipRun(s) : 0
    const stone = () => (this.flooded ? p.floodPlacedStone : p.placedStone)
    const slide = shows(
      'rock slide',
      !!this.slideKey,
      `${this.flooded} ${this.own} ${stainActive(s)} ${photographic(s) && mistActive(s)} ${coatPlants(s)}`,
    )
      ? this.slide
      : undefined
    // Its rock keeps the pass of a flood until the dry one is there.
    const dry = shows('dry slide', !slide || !this.flooded, `${this.own}`)
    slide?.update(riverFlow(s), sim.time)
    const drawSlide = (pass: GPURenderPassEncoder, variant: Variant) => {
      if (!slide) return
      pass.setBindGroup(1, this.assets.bankPass())
      slide.drawStone(pass, variant(p.bank(dry ? 'slideStone' : 'floodSlideStone', this.own)))
    }
    // Reuse the existing fractional spray and sheet attachments. No
    // duplicate material pass, and no extra targets for ordinary morphs.
    const wetReveal = !!mix?.shape.waterReveal && Math.abs(mix.progress) > 0 && Math.abs(mix.progress) < 1
    const coverage = sends[0] || wetReveal || (post.analog && Math.round(s.rackWire) === 6)
    const masks = this.prepareCoverage(w, h, !!coverage, !!sends[1])
    const motion = film?.offset.motion
    if (motion && !this.darkroom) {
      this.darkroom = { grid: new WaveGrid(this.device, live.n, this.bed), clock: this.optics.fork() }
    }
    const darkroom = motion ? this.darkroom : undefined
    const grid = darkroom?.grid ?? live
    const { packetReady, returnReady, resetExposure } = this.post.prepare(s, post, w, h, sim.time)
    this.prepareSunlight(s, grid.n)
    const cmd = device.createCommandEncoder()
    if (darkroom && motion?.first) {
      darkroom.clock = this.optics.fork()
      if (this.reset) {
        grid.clear(cmd)
        darkroom.clock.reset()
      } else grid.rewind(cmd, live)
    }
    const clock = darkroom?.clock ?? this.optics
    if (this.reset && !motion) clock.reset()
    // Include the time since the last step, or slow motion would stand still
    // between steps. A pause keeps it. A photo has to use the same time: both
    // share the clock of the sails, inks and tubes, and going back resets it.
    const dt = sim.remainder
    camera.pictureTime = sim.time + dt
    const optics = clock.tick(camera.pictureTime, s)
    if (resetExposure) optics[5] = 0
    if (!q) optics[3] = 0
    optics[18] = sunlightSide(grid.n)
    optics[19] = +(s.shutter > 0 && !inspecting)
    const opening = this.reset
    if (this.reset && !motion) {
      grid.clear(cmd)
      this.reset = false
    }
    const timing = waterTiming(s, sim, camera, clock, dt)
    const { discharge, transit, metal } = timing
    this.impact.update(s, this.terrain, sim.transit, transit[0])
    const flowing = sim.transit.flowing(s, discharge) || this.impact.active,
      falls = flowing || s.freeze > 0 || s.riverEnabled
    if (!this.rockSpray && canStrikeRock(s) && (this.terrain.face || this.terrain.rocks)) {
      this.rockSpray = new RockSpray(device)
      delete this.bindings
    }
    // Boulders follow the pool. A scene without them keeps its contact.
    const level = this.stones?.any ? poolTide(s, camera.pictureTime) + floodLevel(s, camera.pictureTime) : 0
    const hits = !!this.rockSpray?.update(s, this.terrain, sim.transit, level)
    this.striking = hits
    const strikes = hits && this.rockSpray ? this.rockSpray.strikes : noStrikes
    const { rock, look, stain, boil, glints, inked, photoreal, steam } = this.waterLook.select(s, p, shows, {
      hits,
      placed: !!this.stones?.any,
      slide: run,
      falls,
      shaped,
    })
    const parted = rock === 'parted'
    const left = boil ? sim.transit.boiledUniforms(s, discharge, transit) : undefined
    grid.advance(cmd, sim, s, steps, this.impact.land, strikes, metal)
    // All photo rays, including long exposures and Ultra overrides, read
    // the same live pigment. The shutter only animates the waterline.
    if (!film) {
      const patterns = this.preparePatterns(s, sim, patternSide(q, this.miniature), opening)
      patterns?.advance(cmd, grid, s, sim, steps, opening)
    }
    this.updateDye(cmd, s, sim, q, !!film)
    const lightning = flash(s, sim.time),
      heat = boiling(s)
    const capillarity = filmCoefficients(s)
    if (heat.frequency)
      vents(sim.ventData, s, sim.time, this.terrain, 0, undefined, sim.boils.apart(s, sim.time).vents)
    const geometry = this.miniature ? originalScale : this.assets.geometryScale
    const cinema = geometry.cinematic
    const stream = streamedMaps(this.maps)
    const surface = cinema && s.rockScan > 0 ? stream?.surfaceView : undefined
    stream?.request(s)
    const atlas = stream?.view ?? this.view(this.maps)
    const galaxy = stream?.galaxyView ?? this.view(this.noise)
    const fallback = stream
      ? this.galaxyArrival.fallback(
          s.backdrop,
          !!stream.galaxyView,
          !sim.paused && !film && !this.miniature,
          performance.now(),
        )
      : 0
    const fans = s.foliage && s.hemp > 0 && s.hempForm !== 'Classic fans' ? stream?.hempView : undefined
    const mineral = stream?.mineralView(s.bed)
    this.assets.bindBanks(
      stream?.reliefView ?? atlas,
      surface ?? this.view(this.noise),
      stream?.hempView,
      mineral ?? atlas,
    )
    // Invalidate paused reflection probes when the stone maps arrive.
    // Keep this extra bit out of the 24-bit floating-point atlas uniform.
    const probeMaps = mineral ? (stream?.mask ?? 0) | (1 << 24) : stream?.mask
    const reliefLayers = reliefMask(s) & (stream?.reliefReady ?? 0)
    const airy = s.freeze < 100 && (flowing || sim.transit.lingering)
    // The fog of falls that boil goes with any liquid and look. Its passes come with theirs.
    const fog = steam && airy
    const plume = mistActive(s) && !this.miniature && photoreal && shareOf(s, 'Water') > 0 && airy
    const misty =
      fog ||
      shows('mist', plume, `${rock} ${run}`, () =>
        p.ready(() => {
          // The settings alone do not say whether the falls strike any rock.
          p.warmMist(rock, false, shaped)
          void this.compile(s, shaped)
        }),
      )
    if (misty) this.mist ??= new MistVolume(device)
    else if (this.mist && !airborne(s)) {
      this.mist.destroy()
      this.mist = undefined
    }
    const bindings = bindingsFor(
      this.bindingContext,
      {
        rt,
        atlas,
        galaxy,
        dye: this.dyeAtlas?.view ?? galaxy,
        destination: mix?.image ?? rt.glow,
        world,
        patterns: this.patterns?.view,
        masks,
        history: this.history,
        spray: this.mist?.sunlight,
        shadow: this.shadow,
        bankLight: this.bankLight.texture ?? this.noise,
        contact: this.contact,
        sunMap: this.sunMap,
      },
      this.bindings,
    )
    this.bindings = bindings
    const {
      globals,
      bindView,
      bindShaded,
      poolFrame,
      probeInputs,
      water: waterGroup,
    } = bindings.forGrid(grid.current)
    const { orbit, moonBounce, moonGain, moonBeam, azimuth, altitude, light, sun, sunScreen } =
      this.lighting.update(s, camera, camera.pictureTime)
    const tile = frameTile(w, h, film)
    const { fullHeight, stride } = tile
    const meshSize = sheetGrid(s, this.miniature, cinema?.denseWater)
    const standardSheet = cinema?.denseWater ? sheetGrid(s, this.miniature) : meshSize
    const mirrorGrid = Math.min(standardSheet, this.miniature ? 32 : gridSizes[q].mirror)
    const subdivisions = [meshSize, Math.ceil(mirrorGrid * 0.52)] as const
    const birdLevel = birdPlumage(s, this.miniature, !!film)
    const {
      treeRoots,
      palms,
      trees,
      iceCone,
      iceFront,
      poppies,
      grove,
      coated,
      strands,
      waits,
      deer,
      redwoods,
      shaded,
      christmas,
    } = this.objects.update(cmd, {
      s,
      sim,
      quality: q,
      opening,
      wait,
      shows,
      shaped,
      sun,
      pictureTime: camera.pictureTime,
      weightTime: timing.layers.weight[1],
      land: this.land,
      ground: this.ground,
      terrain: this.terrain,
      area: this.area,
    })
    const plainPalms = grove && 'palms'
    const { moss } = this.objects
    if (!geometry.projected || (!cinema && this.cinematicStones)) this.stones?.releaseFine()
    this.cinematicStones = !!cinema
    const grain = this.miniature ? 0 : q + 1
    const shape = designerUniforms(s)
    const single = primaryOnly(s, shape)
    const leafEdges = shows(
      'leaf edges',
      !this.miniature && q > 0 && s.foliage && s.foliageFilter > 0 && photoreal,
    )
    const bambooEdges = shows('bamboo edges', !this.miniature && !!this.bamboo[1] && softBamboo(s))

    // Reflections are a secondary screen texture. Re-rasterizing it at
    // different subpixel phases repeats the pass grid inside highlights.
    // Freeze it at the unshifted lens, separately for each side of a mix.
    const batch = stride > 1 ? film?.offset.batch : undefined
    const previous = this.photoMirror
    const mirrorPass =
      reflect &&
      !(batch && previous?.batch === batch && previous.target === rt.mirror && previous.time === sim.time)
    const checker = sim.syncChecker(s)
    const cityService = skyService(s, sim.time)
    const forgeData = forgeUniforms(s, sim.forge, sim.time)
    const impactAge = forgeData[2] ?? 10
    if (s.orbCount >= 0.5) this.spheres ??= new SpherePass(device, p.sphereInputs, this.assets.fallbackCube)
    else if (this.spheres) {
      this.spheres.destroy()
      this.spheres = undefined
    }
    const spheres = this.spheres
    const diveSamples = waterSamples(this.focusRays && !film, this.rayScale, this.rayLevel)
    const temporal = rays >= 2 && !this.miniature && !film && !sim.paused && mirrorPass && !formsOnly
    this.prepareWaterLight(survey, temporal, w, h)
    const probeBatch = film?.plan.pathTracing ? film.offset.batch : batch
    const sphereCasts =
      spheres?.prepare(
        s,
        sim.time,
        this.miniature,
        this.view(rt.opaque),
        sim.spheres.responses,
        sim.riverTravel,
        sim.spheres.dripPhase,
        sim.bodies,
        dt,
        probeMaps,
        probeBatch,
      ) ?? noSphereCasts
    const mirrorSheet = localSheet(s, this.miniature, flowing)
    // The liquid forms already have a filtered, depth-aware view of the
    // surroundings. Reuse it instead of rendering a second cube every frame.
    const probeSide = (mirrorSheet || survey) && !spheres?.capture ? curtainProbeSize(survey, !!film, q) : 0
    this.curtainProbe = LocalReflection.resize(device, this.curtainProbe, probeSide)
    const local =
      spheres?.capture ??
      this.curtainProbe?.prepare(s, sim.riverTravel, sim.time, probeMaps ?? 0, probeBatch, true)
    const origin = mirrorSheet || survey ? local?.position : undefined
    const cube = local && origin ? local.view : this.assets.fallbackCube
    const traced = rays > 0 && traceCurtain(s, this.miniature)
    if (traced) rt.solid ??= solidDepth(device, w, h)
    const solid = traced ? rt.solid : undefined
    const curtain = bindings.curtainFor(cube, solid)
    let habitat = emptyPond
    if (pondActive(s)) {
      this.pond ??= new PondLayout()
      habitat = this.pond.uniforms(s, this.terrain, camera.pictureTime)
      if (iceCone) habitat = iceCone.thin(habitat)
    }
    const { branches, vines } = this.objects.updateBranches(s, sim, this.terrain, shows)
    const travel = sim.airMotion.uniforms(s, sim.time, sim.quench.burn, sim.hearth.heat)
    const weatherLight = stormSky(s, sim.time, travel, dt)
    const [cover, shade] = weatherLight
    const daylight = (orbit?.sunlight ?? s.sunlight) * (1 - shade)
    const columns = sun.y > 0 ? s.sunColumns * 0.01 * daylight * (1 - cover) ** 2 : 0
    const reflectedColumns = columns > 0 && mirrorPass && !formsOnly
    {
      const frame = this.frameWriter
      const scene = { s, sim, inked, camera, clock, orbit, dt, timing }
      frame.begin()
      writeView(frame, scene, tile, {
        light,
        sun,
        sunScreen,
        redwoods: !!redwoods,
        photoreal,
        cover,
        gridSize: grid.n,
        meshSize,
        rays,
        quality: q,
        filmWet,
        daylight,
      })
      writeWeather(frame, scene, { displayFormat, boil, floor })
      writeSky(frame, scene, {
        lightning,
        filmWet,
        halation,
        mixProgress: mix?.progress ?? 0,
        heat,
        capillarity,
      })
      writeLandscape(frame, scene, {
        shortRun,
        birdLevel,
        redwoods: !!redwoods,
        moonBounce,
        moonBeam,
        palms,
        trees,
      })
      writeMaterials(frame, scene, {
        mask: stream?.mask ?? 0xffffff,
        mix: mix?.shape,
        effect,
        fallback,
        shape,
        optics,
        fans: !!fans,
        carried: left?.transit ?? transit,
      })
      writeWorld(frame, scene, {
        coated,
        cover: moss?.cover,
        shoots: branches?.frame ?? bareBranches,
        forgeData,
        terrain: this.terrain,
        miniature: this.miniature,
        rays,
        checker,
        travel,
        cityService,
      })
      writeLayers(frame, scene, {
        sphereCasts,
        patternSide: this.patterns?.side ?? 0,
        inspecting,
        reveal: layer?.source === false ? layer : undefined,
        sends,
        hasDye: !!this.dyeAtlas,
        impact: this.impact,
      })
      writeWater(frame, scene, {
        runoff: left?.runoff ?? sim.transit.runoff,
        strikes,
        origin,
        mirrorSheet,
        habitat,
      })
      writeLens(frame, scene, tile, {
        reliefLayers,
        moonGain,
        stride,
        bambooEdges,
        leafEdges,
        batch,
        formsOnly,
        compactReflection,
      })
      writeFalls(frame, scene, { plume: misty && plume, look, deer })
      writeBanks(frame, scene, {
        weatherLight,
        redwoods: !!redwoods,
        lamps: christmas?.lamps(s),
        land: this.land,
        spacing: this.terrain.spacing,
        geometry,
        surfaceMean: surface && stream ? stream.surfaceMean : 0,
        boil,
        lipStones,
        diffusivity: capillarity.diffusivity,
      })
      // Auto and fixed High can share a full-size mirror but take different
      // samples at the edges. A fixed capture needs a fresh first frame.
      const focused = this.focusRays && !film && !!rays
      const priorReflection = this.waterHistory?.advance(
        cmd,
        camera.vp,
        camera.pictureTime,
        `${this.area} ${s.basin} ${q} ${rays} ${this.rayScale} ${focused} ${rt.mirror.width} ${rt.mirror.height} ` +
          `${s.sky} ${s.look} ${s.liquid} ${s.shadows} ${s.sunColumns} ${this.stones?.revision} ${slide?.revision}`,
        opening,
      )
      writeTransport(frame, scene, {
        previous: priorReflection,
        survey,
        litMist: !!(misty && rays >= 2 && s.shadows),
        fog,
        focused,
        rayScale: this.rayScale,
        surface: !!surface,
        columns,
        mirrorHeight: rt.mirror.height,
        light: photoreal && s.model === 'Physical' ? (cinema?.light ?? 0) : 0,
        packetReady,
        returnReady,
        diveSamples,
      })
      uploadCameras(
        device.queue,
        this.uniforms,
        frame,
        mirrorPass
          ? {
              mesh: subdivisions[1],
              reference: batch ? film?.reference : undefined,
              leafEdges,
            }
          : undefined,
      )
    }
    const objectDetail = this.miniature ? 0 : q
    const debrisDetail = this.focusRays && !film ? Math.min(this.rayLevel, objectDetail) : objectDetail
    const instances = packBodies(
      this.bodyData,
      sim.bodies,
      s,
      dt,
      !!checker,
      spheres?.flying ?? 0,
      objectDetail,
      debrisDetail,
    )
    const { solidCount, bodyCount, burningDrums } = instances
    if (bodyCount) device.queue.writeBuffer(this.bodies, 0, this.bodyData, 0, bodyCount * 12)
    const count = this.counts[s.foliage ? (s.hemp > 0 ? 2 : 1) : 0]
    const density = Math.fround(s.hemp / 100)
    const { attachments } = bindings
    const keepMirrorDepth = rays >= 2 || misty || redwoods || reflectedColumns
    const mirrorDepth = keepMirrorDepth ? attachments.mirrorDepth : attachments.transientDepth
    const visibleScenery = { grove, poppies, vines, deer, redwoods, christmas }
    const scenery = prepareScenery(p, visibleScenery, {
      s,
      eye: camera.camera.position,
      quality: q,
      grain,
      miniature: this.miniature,
      wait,
    })
    if (bindings.scan) {
      this.shadows.encode(cmd, this.shadow, bindings.scan, {
        s,
        time: sim.time,
        advancing: !film && !sim.paused && steps > 0,
        miniature: this.miniature,
        wait,
        azimuth,
        altitude,
        light,
        grain,
        shaded,
        stone: this.stone,
        architecture: this.architecture,
        hemp: this.hemp,
        count,
        density,
        field: this.field,
        stones: this.stones,
        slide,
        lipStones,
        detailed: stream?.detailed,
        displacement: cinema?.displacement,
        reliefLayers,
        cityService,
        shortRun,
        discharge,
        shape,
        single,
        fans,
        branches: !!branches,
        treeRoots,
        iceCone,
        ...visibleScenery,
      })
    }
    const details = p.plain ? openingDetails(s) : undefined
    const base = p.forView(details)
    const primary = masks ? p.forView(details, masks.matte ? p.shaped : p.masked) : base
    const crown =
      s.crown > 0 && sim.rings.some((v, j) => j % 4 === 3 && v > 0 && sim.time - sim.rings[j - 1]! < 1)
    const sampleTime = layer?.source || film ? undefined : this.gpuSample
    let timer: RenderTimer | undefined
    if (sampleTime && device.features.has('timestamp-query') && !this.timer?.busy) {
      this.timer ??= new RenderTimer(device)
      timer = this.timer
      timer.begin()
    }
    // A frozen Photo moves only the projection. The sun footprints
    // use world coordinates. Sky capture uses directions at one pose.
    // A new batch, shutter motion, wave step or streamed layer starts over.
    const frozen = !motion && !steps ? film?.offset.batch : undefined
    const previousLight = bindings.frozen
    const mask = stream?.mask ?? 0xffffff
    const sameLight =
      !!frozen &&
      !opening &&
      previousLight?.batch === frozen &&
      previousLight.time === sim.time &&
      previousLight.waves === grid.current &&
      previousLight.mask === mask
    const captureSky =
      !sameLight &&
      encodeSky(cmd, bindings.sky, this.capturedSky, {
        s,
        time: sim.time,
        height: fullHeight,
        mask,
        flash: lightning.power,
        fallback,
        azimuth,
        altitude,
        p,
        variant: base,
        timer,
      })
    const burning = shows('lava fire', lavaBurning(s), '', () => p.warmFire(shaped))
    const combustion = prepareHeat(p, {
      s,
      sim,
      quality: q,
      flowing,
      slide: !!slide,
      impactAge,
      burning,
      burningDrums,
      solidCount,
    })
    const { hearth, race, tap, flames, drawHeat } = combustion
    const rocks = parted ? (this.stones?.any ?? 0) : 0
    const fallsDraw = prepareFalls(this.assets, { s, slide, rock, rocks, look, stain, boil, glints, single })
    this.latest = film || layer?.source ? undefined : { s, time: sim.time, mesh: meshSize, bind: bindShaded }
    const mirrorScans = !q && !film && !this.miniature ? 'reflection' : 'all'
    // Publish the sunlight volume before any of the three camera passes.
    const mist = misty && this.mist ? { volume: this.mist, plan: p.mist(rock, fog), fog } : undefined
    if (mist) {
      mist.volume.encode(
        cmd,
        mist.plan,
        {
          uniforms: this.uniforms,
          shared: this.shared,
          floor: this.contact,
        },
        q,
        mirrorPass && !formsOnly,
        timer?.pass('Mist', !captureSky),
      )
    }
    const particles = prepareParticles(this.assets, {
      s,
      sim,
      quality: q,
      flowing,
      slide: !!slide,
      rock,
      rocks,
      immersion: camera.dive.immersion,
      diveSamples,
      depth: this.view(rt.depth),
      mist,
    })
    const roots = treeRoots?.mesh
    const lightGeometry = `${this.area} ${s.basin} ${treeRoots?.revision} ${this.stones?.revision} ${slide?.revision} ${this.uploading}`
    const supports = () => [
      ...(this.stones?.supports ?? []),
      ...this.field.supports,
      ...(slide ? [slide.support] : []),
      ...(roots
        ? [
            {
              vertices: roots.vertices,
              indices: { buffer: roots.indices, format: 'uint32' as const },
              triangles: roots.count / 3,
              rooted: true,
            },
          ]
        : []),
      { vertices: this.stone, triangles: this.counts[0] / 3, beside: !!slide },
    ]
    this.lightGrid?.build(cmd, lightGeometry, s.basin, supports)
    const stands = strands && coated.length > 0 && !this.uploading
    if (moss && stands) {
      moss.stand(
        cmd,
        p.strandSteps(),
        p.strandFrame,
        lightGeometry,
        supports,
        this.uniforms.slice(0, mirrorPass && !formsOnly ? 2 : 1),
        this.shared[0],
        this.shared[1],
        this.contact,
      )
    } else if (!waits) moss?.fell()
    // Use the actual wave resolution for every draw, including tiled photos
    // where the denser curtain can have a different index format.
    const indices = this.assets.grid(grid.n)
    const drawGrid = (pass: GPURenderPassEncoder) => {
      pass.setIndexBuffer(indices, gridFormat(grid.n))
      pass.drawIndexed(grid.n * grid.n * 6)
    }
    const drawFloor = (pass: GPURenderPassEncoder, variant: Variant) => {
      pass.setPipeline(variant(p.bank('floor', this.own)))
      pass.setBindGroup(1, this.assets.bankPass())
      drawGrid(pass)
    }

    // Render the off-camera environment from the liquid group itself.
    // Keep the reflective forms out of their own probe.
    if (!local) {
      this.field.releaseLocal()
      if (this.banks.length > 2) this.banks.length = 2
    } else {
      const m = subdivisions[1]
      redwoods?.surround()
      local.capture(
        cmd,
        bindView,
        this.frameData,
        m,
        (pass, vp, face) => {
          pass.setVertexBuffer(0, this.stone)
          // Leave the two camera caches intact while the probe rotates.
          const slot = 2 + face
          this.banks[slot] ??= new BankView(true)
          const hidden = this.banks[slot].project(this.architecture.bounds, s, vp)
          this.drawBanks(pass, count, density, false, base, hidden)
          const scanPass = base(scanned)
          this.field.draw(pass, scanPass, s.foliage, this.field.project(s, vp, true, face), mirrorScans)
          lipStones?.draw(pass, scanPass)
          if (this.stones?.any) this.stones.draw(pass, stone())
          drawSlide(pass, ordinary)
          treeRoots?.draw(pass, () => p.prop(treeRootProp))
          iceCone?.draw(
            pass,
            () => p.icicles,
            () => p.iceGround,
            () => p.iceShell,
          )
          iceFront?.drawSolid(
            pass,
            () => p.frontIce,
            () => p.frontBerg,
            () => p.frontSea,
          )
          scenery.probe(pass)
          pass.setPipeline(base(p.sky))
          pass.setBindGroup(1, bindings.sky.panorama)
          pass.draw(3)
          this.assets.props.draw(pass, s, birdLevel, true, ordinary, sim, plainPalms)
          // The pool and sphere probes include the falls. Bind the fallback
          // cube while drawing the curtain so the pass cannot sample itself.
          if ((spheres?.capture || survey) && falls) fallsDraw.probe(pass, base, m, bindings.curtain)
          if (solidCount) {
            pass.setPipeline(p.bodies)
            drawSolids(pass, instances)
          }
          if (floor) drawFloor(pass, ordinary)
          pass.setPipeline(p.probePool)
          pass.setBindGroup(1, probeInputs)
          drawGrid(pass)
        },
        mirrorScans === 'reflection',
      )
    }
    let seenLeaves: ReturnType<Field['project']>
    const foggy = photoreal && s.redwoodFog > 0
    if (redwoods && foggy) redwoods.air ??= new RedwoodAir(device, p.redwoodAir, redwoods.far)
    else if (redwoods && !s.routes.redwoodFog) redwoods.clearFog()
    const forest = foggy ? redwoods?.air : undefined
    forest?.encode(
      cmd,
      { uniforms: this.uniforms, shared: this.shared },
      this.miniature ? 0 : q,
      mirrorPass && !formsOnly,
    )
    // A cached sky can leave the mist compute pass first in the timing window.
    const startOnView = !captureSky && !mist
    const air = { mist, forest }
    for (const i of mirrorPass ? mirrorAndCamera : cameraOnly) {
      const variant = i ? base : primary
      let pass = cmd.beginRenderPass({
        ...(i
          ? timer?.pass('Reflection', startOnView)
          : timer && startOnView && !mirrorPass
            ? timer.start()
            : {}),
        colorAttachments: i ? (formsOnly ? attachments.forms : attachments.mirror) : attachments.camera,
        depthStencilAttachment: i ? mirrorDepth : attachments.depth,
      })
      pass.setBindGroup(0, globals[i])
      if (i && formsOnly) {
        if (!spheres) throw new Error('Compact reflections require the sphere pass')
        spheres.draw(pass, p, ordinary)
        pass.end()
        continue
      }
      pass.setVertexBuffer(0, this.stone)
      const vp = i && batch && film ? film.reference.vp : camera.vp
      // The bed and ridge go down before the foreground. Prime their
      // occluders first, within the geometry budget (reviews/LOW-GPU.md).
      // The reflection does the same, by its own size.
      const bank = this.banks[i]
      const pixels = i ? rt.mirror.width * rt.mirror.height : w * h
      const fill = this.miniature ? 'skip' : bankFill(q, pixels, this.counts[0], camera.camera.fov)
      const hidden = bank.project(this.architecture.bounds, s, vp, fill === 'foreground')
      if (fill !== 'skip') this.drawBanks(pass, this.counts[0], density, true, variant, bank.depthGaps)
      this.drawBanks(pass, count, density, false, variant, hidden)
      if (floor && !i) drawFloor(pass, variant)
      const perMeter =
        (i ? rt.mirror.height : fullHeight) / (2 * Math.tan((camera.camera.fov * Math.PI) / 360))
      const detailScale = i ? 0 : geometry.projected
      const finePixels = linearProjection(s) ? perMeter * detailScale : 0
      const close = this.stones?.close(camera.camera.position, finePixels, cinema?.rocks)
      const projected = this.field.project(
        s,
        vp,
        !!i,
        undefined,
        finePixels,
        cinema?.vegetation,
        cinema?.rocks,
      )
      const scanPass = variant(scanned)
      this.field.draw(pass, scanPass, s.foliage, projected, i ? mirrorScans : 'all')
      lipStones?.draw(pass, scanPass)
      if (this.stones?.any) {
        this.stones.draw(pass, variant(stone()), close)
        if (parted) this.stones.draw(pass, variant(p.rockWater), close)
      }
      drawSlide(pass, variant)
      treeRoots?.draw(pass, () => variant(p.prop(treeRootProp)))
      iceCone?.draw(
        pass,
        () => variant(p.icicles),
        () => variant(p.iceGround),
        () => variant(p.iceShell),
      )
      const plantPixels = perMeter * (detailScale || 1) * (i ? 1 : 1 + 0.5 * (cinema?.vegetation ?? 0))
      const view = i ? 'mirror' : 'camera'
      scenery.draw(pass, variant, view, vp, perMeter, plantPixels)
      iceFront?.drawSolid(
        pass,
        () => variant(p.frontIce),
        () => variant(p.frontBerg),
        i ? undefined : () => variant(p.frontSea),
      )
      // Opaque depth rejects hidden sky fragments before atmospheric shading.
      // Transparent props still need the sky in their background.
      pass.setPipeline(variant(p.sky))
      pass.setBindGroup(1, bindings.sky.panorama)
      pass.draw(3)
      iceFront?.drawWater(
        pass,
        () => variant(p.frontFall),
        () => variant(p.frontMist),
      )
      christmas?.draw(pass, view, key => variant(p.xmas(key)), true)
      // Soft edges of moss blend over the stone and the sky behind it.
      if (moss) {
        pass.setBindGroup(1, moss.groups[i]!)
        for (const plant of moss.plants) {
          pass.setVertexBuffer(0, this.stone)
          pass.setPipeline(variant(p.coat(plant, slide ? 'Beside' : 'Bank')))
          const first = drawGaps(pass, hidden)
          // Moss has a second layer that lines the gaps between its raised faces.
          // The mirror is too soft to show them.
          const layers = plant === 'moss' && !i ? 2 : 1
          if (first < this.counts[0]) pass.draw(this.counts[0] - first, layers, first)
          const scan = variant(p.coat(plant, 'Scan'))
          this.field.draw(pass, scan, false, projected, i ? mirrorScans : 'all')
          this.stones?.draw(pass, scan, close)
          treeRoots?.draw(pass, () => variant(p.coat(plant, 'Root')))
          slide?.drawStone(pass, variant(p.coat(plant, 'Slide')), layers)
        }
        if (stands) moss.drawStrands(pass, () => variant(p.mossStrands), i)
      }
      this.assets.props.draw(
        pass,
        s,
        birdLevel,
        !!i,
        variant,
        sim,
        plainPalms,
        finePixels
          ? { roots: this.objects.rooted, eye: camera.camera.position, pixels: finePixels }
          : undefined,
      )
      if (s.shardCount > 0) {
        pass.setPipeline(variant(p.shards))
        pass.draw(72, Math.round(s.shardCount))
      }
      if (tap || race) {
        pass.setPipeline(variant(p.forgePour))
        pass.draw(6 * 16 * 36, Number(tap) + Number(race), 0, tap ? 0 : 1)
      }
      if (s.outfallCount > 0) {
        pass.setPipeline(variant(p.outfalls))
        pass.draw(12 * 24 * 6, Math.round(s.outfallCount))
      }
      if (falls) {
        const m = subdivisions[i]
        if (!i && solid) {
          // The final target is free until we shade the pool. Reuse it as
          // the image behind the sheet. No extra full-resolution allocation.
          pass.end()
          cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
          cmd.copyTextureToTexture({ texture: rt.depth }, { texture: solid }, [w, h])
          pass = cmd.beginRenderPass({
            label: 'Refracting waterfall',
            colorAttachments: attachments.resumeCamera,
            depthStencilAttachment: attachments.loadDepth,
          })
          pass.setBindGroup(0, globals[0])
        }
        fallsDraw.draw(pass, variant, m, i ? bindings.curtain : curtain)
        if (i) particles.drawSpray(pass, variant, true)
      }
      // Composite fractional coverage over the actual cascade and sky.
      // The opaque leaf interiors already own their depth and probe IDs.
      if (!i && leafEdges) {
        this.field.draw(pass, variant(p.leafEdges), true, projected, 'leaves')
        seenLeaves = projected
      }
      if (s.shardCount > 0 && s.shardGlow > 0) {
        pass.setPipeline(variant(p.shardGlow))
        pass.draw(6, Math.round(s.shardCount))
      }
      if (lightning.power > 0.001 && s.boltType !== 'Sheet') {
        pass.setPipeline(variant(p.bolt))
        pass.draw(192 * 6, s.branches * 3 + 1)
      }
      if (hearth) {
        pass.setPipeline(variant(p.logs))
        if (s.fire) pass.draw(16 * 12, 7, 0, 1)
        if (sim.hearth.state !== 'Ready') pass.draw(16 * 12, 1)
      }
      if (solidCount) {
        pass.setPipeline(variant(p.bodies))
        drawSolids(pass, instances)
      }
      if (i && spheres) spheres.draw(pass, p, ordinary)
      if (i && flames) drawHeat(pass, ordinary)
      if (i) particles.drawMotes(pass, variant, true)
      if (s.barrelCount > 0) {
        pass.setPipeline(variant(p.barrels))
        pass.draw(6, Math.round(s.barrelCount))
      }
      if (crown) {
        pass.setPipeline(variant(p.crown))
        pass.draw(96 * 6, 8)
      }
      pass.end()
      if (i) encodeReflectedAir(cmd, { p, bindings, frame: globals[1], air }, reflectedColumns)
    }
    cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
    if (!sameLight) {
      this.caustics?.encode(cmd, {
        waves: grid.current,
        contact: this.contact,
        scene: globals[0],
        indices,
        disperse: !!optics[3],
        timer,
      })
      bindings.frozen = frozen ? { batch: frozen, time: sim.time, waves: grid.current, mask } : undefined
    }
    encodePool(cmd, {
      p,
      bindings,
      frame: globals[0],
      air,
      primary,
      poolFrame,
      lake: this.own.includes('lake'),
      stain,
      water: waterGroup(cube, this.lightGrid?.cells, this.waterHistory?.buffer),
      drawGrid,
      redwoods,
      timer,
      slide: slide?.levels.clear && (flowing || s.freeze > 0) ? slide : undefined,
      edges:
        leafEdges || bambooEdges
          ? pass => {
              if (leafEdges) this.field.draw(pass, primary(p.poolLeaves), true, seenLeaves, 'leaves')
              if (bambooEdges) this.drawBamboo(pass, primary)
            }
          : undefined,
    })
    // At full quality, the rear interface also sees the pool. The
    // cheaper path samples the opaque world with the waterfall intact.
    if (spheres && q && !this.miniature) {
      cmd.copyTextureToTexture({ texture: rt.color }, { texture: rt.opaque }, [w, h])
    }
    if (burning) this.fireMap ??= new FireMap(device, p)
    const contacts = !this.miniature && rainOnWater(s) ? grid.rain.prepare(device, camera.pictureTime) : 0
    encodeOverlays(cmd, {
      s,
      quality: q,
      assets: this.assets,
      bindings,
      frame: globals[0],
      primary,
      spheres,
      fire: burning ? this.fireMap : undefined,
      strands: flowing && !slide,
      combustion,
      particles,
      rain: grid.rain,
      contacts,
      vents: !!heat.heat,
      drops: bodyCount - solidCount,
      solidCount,
    })
    this.post.encode(cmd, output, s, {
      plan: post,
      sim,
      bindings,
      sends,
      columns,
      moonBeam,
      packetReady,
      returnReady,
      display,
      timer,
    })
    device.queue.submit([cmd.finish()])
    this.patterns?.submitted()
    this.sampledGrade = post.recording ? s.neutralCut : undefined
    this.colorScope?.invalidate()
    if (!batch || !reflect) this.photoMirror = undefined
    else if (mirrorPass) this.photoMirror = { batch, target: rt.mirror, time: sim.time }
    if (timer && sampleTime) void timer.measure(sampleTime)
    if (post.source) return rt.color
  }
}
