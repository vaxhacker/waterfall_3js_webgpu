import { routedPicture } from '@waterfallsim/studio/scene/video-router'
import { LightWriter } from '@waterfallsim/studio/graphics/light-writer'
import { railVertices } from '@waterfallsim/studio/graphics/benson-bridge'
import { gorgeLand, hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { boils } from '@waterfallsim/studio/scene/boil-away'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { lipRun } from '@waterfallsim/studio/scene/channel'
import { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { MAX_BODIES, type Simulation } from '@waterfallsim/studio/scene/dynamics'
import { riverFlow, weatherFrame } from '@waterfallsim/studio/scene/environment'
import type { ProbeRequest } from '@waterfallsim/studio/scene/eyedropper'
import { floodActive, floodLevel } from '@waterfallsim/studio/scene/flood-memory'
import { forgeUniforms } from '@waterfallsim/studio/scene/forge'
import { skyService } from '@waterfallsim/studio/scene/foundry'
import { type GeometryScale, originalScale } from '@waterfallsim/studio/scene/geometry-detail'
import { hasLakeCliff } from '@waterfallsim/studio/scene/lake-cliff'
import { hasBuildings, landParts } from '@waterfallsim/studio/scene/land-parts'
import { lipBlocked } from '@waterfallsim/studio/scene/lip-rapids'
import { shareOf } from '@waterfallsim/studio/scene/liquid-mix'
import { OpticalClock } from '@waterfallsim/studio/scene/optics'
import { poolTide } from '@waterfallsim/studio/scene/orrery'
import { incomingDimensions } from '@waterfallsim/studio/scene/performance'
import { rockBlocked, rocksPlaced, writeRocks } from '@waterfallsim/studio/scene/placed-rocks'
import { pondActive } from '@waterfallsim/studio/scene/pond'
import { fallsLook } from '@waterfallsim/studio/scene/real-falls'
import { canStrikeRock, noStrikes, strikesRock } from '@waterfallsim/studio/scene/rock-contact'
import { RockImpact } from '@waterfallsim/studio/scene/rock-impact'
import { seatKey, seatRocks } from '@waterfallsim/studio/scene/rock-seat'
import { slideShape, slides } from '@waterfallsim/studio/scene/rock-slide'
import { sceneFrame } from '@waterfallsim/studio/scene/scene-frame'
import { draftFrame, type Settings } from '@waterfallsim/studio/scene/settings'
import type { SlideFrame, TransitionShape } from '@waterfallsim/studio/scene/slides'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { boiling, filmCoefficients, flash, vents } from '@waterfallsim/studio/scene/thermal'
import { waterSamples } from '@waterfallsim/studio/scene/underwater'
import { stainActive } from '@waterfallsim/studio/scene/water-stain'
import { stormSky } from '@waterfallsim/studio/scene/weather-input'
import { patternSide } from '@waterfallsim/studio/scene/wet-patterns'
import { localSheet, primaryOnly, sheetGrid, traceCurtain } from '@waterfallsim/studio/scene/whitewater'
import { coverageForEdit, coverageUniforms, type Reveal } from '@waterfallsim/studio/scene/zone-effects'
import type { GradePreview } from '@waterfallsim/studio/scene/zones'
import { bambooRun, softBamboo } from '@waterfallsim/studio/graphics/bamboo'
import { drawBankVertices, drawBankRanges } from '@waterfallsim/studio/graphics/bank-draw'
import { BankLightmap } from '@waterfallsim/studio/graphics/bank-lightmap'
import { BankView } from '@waterfallsim/studio/graphics/bank-visibility'
import { bareBranches } from '@waterfallsim/studio/graphics/branch-draw'
import { landscapes } from '@waterfallsim/studio/graphics/cache'
import { Caustics, sunlightSide } from '@waterfallsim/studio/graphics/caustics'
import type { TreeMonitor } from '@waterfallsim/studio/graphics/christmas/monitor'
import { ColorScope } from '@waterfallsim/studio/graphics/color-scope'
import { CoverageMaps, ordinary, type Variant } from '@waterfallsim/studio/graphics/coverage'
import type { DeerMonitor } from '@waterfallsim/studio/graphics/deer-monitor'
import { DyeAtlas } from '@waterfallsim/studio/graphics/dye-atlas'
import { prepareFalls } from '@waterfallsim/studio/graphics/falls-draw'
import { bedKey, Field, fieldKey, plainKey, poolPlace } from '@waterfallsim/studio/graphics/field'
import { frameTile, uploadCameras } from '@waterfallsim/studio/graphics/frame/cameras'
import { writeLandscape, writeSky, writeWeather } from '@waterfallsim/studio/graphics/frame/environment'
import { frameRoom } from '@waterfallsim/studio/graphics/frame/globals'
import { writeLayers } from '@waterfallsim/studio/graphics/frame/layers'
import { SceneLighting } from '@waterfallsim/studio/graphics/frame/lighting'
import { writeMaterials } from '@waterfallsim/studio/graphics/frame/materials'
import { waterTiming } from '@waterfallsim/studio/graphics/frame/timing'
import { writeLens, writeTransport, writeView } from '@waterfallsim/studio/graphics/frame/view'
import {
  writeBanks,
  writeCliffSurface,
  writeFalls,
  writeMistfall,
  writeSips,
  writeWater,
} from '@waterfallsim/studio/graphics/frame/water'
import { writeWorld } from '@waterfallsim/studio/graphics/frame/world'
import { FrameWriter } from '@waterfallsim/studio/graphics/frame/writer'
import { prepareHeat } from '@waterfallsim/studio/graphics/heat-draw'
import { FireMap, lavaBurning } from '@waterfallsim/studio/graphics/lava-fire'
import { LightGrid, WaterHistory } from '@waterfallsim/studio/graphics/light-grid'
import { LipStones } from '@waterfallsim/studio/graphics/lip-rapids'
import { LocalReflection } from '@waterfallsim/studio/graphics/local-reflection'
import { Looks, type ShowLook } from '@waterfallsim/studio/graphics/looks'
import { farbankActive, MistVolume, mistActive, plumeActive } from '@waterfallsim/studio/graphics/mist'
import { coatPlants } from '@waterfallsim/studio/graphics/moss-coat'
import type { MossMonitor } from '@waterfallsim/studio/graphics/moss-monitor'
import {
  openingDetails,
  sharedGradeNeeded,
  openingSheet,
  photographic,
  plainOpening,
  sheetLook,
} from '@waterfallsim/studio/graphics/opening'
import { encodeOverlays } from '@waterfallsim/studio/graphics/overlay-draw'
import type { PineMonitor } from '@waterfallsim/studio/graphics/pine-monitor'
import type { PalmMonitor } from '@waterfallsim/studio/graphics/palm-monitor'
import { prepareParticles } from '@waterfallsim/studio/graphics/particle-draw'
import {
  fallsPass,
  pipelinePlan,
  type Rock,
  type ScenePipelines,
  startPlan,
} from '@waterfallsim/studio/graphics/pipelines'
import { PixelProbe } from '@waterfallsim/studio/graphics/pixel-probe'
import { PlacedStones, placeRocks } from '@waterfallsim/studio/graphics/placed-rocks'
import { emptyPond, PondLayout } from '@waterfallsim/studio/graphics/pond'
import { encodePool, encodeReflectedAir } from '@waterfallsim/studio/graphics/pool-draw'
import type { PoolMonitor } from '@waterfallsim/studio/graphics/pool-monitor'
import { poolViewCode } from '@waterfallsim/studio/graphics/pool-view'
import type { PoppyMonitor } from '@waterfallsim/studio/graphics/poppy-monitor'
import { PostProcessing, postPlan } from '@waterfallsim/studio/graphics/post-processing'
import type { LandscapeData } from '@waterfallsim/studio/graphics/preparation'
import { birdPlumage } from '@waterfallsim/studio/graphics/props'
import { rainOnWater } from '@waterfallsim/studio/graphics/rain-contacts'
import type { DisplayPass } from '@waterfallsim/studio/graphics/reconstruction'
import type { RedwoodMonitor } from '@waterfallsim/studio/graphics/redwood-monitor'
import { RedwoodAir } from '@waterfallsim/studio/graphics/redwoods/air'
import { wooded } from '@waterfallsim/studio/graphics/redwoods/sites'
import { curtainProbeSize, reflectionPlan } from '@waterfallsim/studio/graphics/reflection-plan'
import { gridFormat, RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import { gridSizes, type QualityLevel, qualityLevel } from '@waterfallsim/studio/graphics/render-quality'
import {
  RenderTargets,
  shadowMap,
  shadowSide,
  solidDepth,
  type Targets,
} from '@waterfallsim/studio/graphics/render-targets'
import { allocateTogether, ResourceGroup } from '@waterfallsim/studio/graphics/resources'
import { RockSlide } from '@waterfallsim/studio/graphics/rock-slide'
import { RockSpray } from '@waterfallsim/studio/graphics/rock-spray'
import { viewPasses } from '@waterfallsim/studio/graphics/scene-attachments'
import {
  type BindingContext,
  bindingsFor,
  type CameraBuffers,
  type SceneBindings,
  type SharedResources,
  textureViews,
} from '@waterfallsim/studio/graphics/scene-bindings'
import {
  coverageShape,
  type HintOptions,
  landPasses,
  warmScene,
} from '@waterfallsim/studio/graphics/scene-hints'
import { SceneMaps } from '@waterfallsim/studio/graphics/scene-maps'
import { SceneObjects } from '@waterfallsim/studio/graphics/scene-objects'
import { SceneWindows, type SubmittedFrame } from '@waterfallsim/studio/graphics/scene-windows'
import { prepareScenery } from '@waterfallsim/studio/graphics/scenery-draw'
import { ShadowPass } from '@waterfallsim/studio/graphics/shadows'
import type { ShroomMonitor } from '@waterfallsim/studio/graphics/shroom-monitor'
import type { SkyMonitor } from '@waterfallsim/studio/graphics/sky-monitor'
import { drawSolids, packBodies } from '@waterfallsim/studio/graphics/solid-instances'
import { WaveGrid } from '@waterfallsim/studio/graphics/solver'
import { encodeSky } from '@waterfallsim/studio/graphics/static-sky'
import { SpherePass } from '@waterfallsim/studio/graphics/suspended'
import type { TankMonitor } from '@waterfallsim/studio/graphics/tank-monitor'
import { TerrainBuffers } from '@waterfallsim/studio/graphics/terrain-buffers'
import { prepareTerrain } from '@waterfallsim/studio/graphics/terrain-draw'
import { RenderTimer } from '@waterfallsim/studio/graphics/timer'
import { FLOAT } from '@waterfallsim/studio/graphics/vertex-layouts'
import { WaterLook } from '@waterfallsim/studio/graphics/water-look'
import { WetFilm } from '@waterfallsim/studio/graphics/wet-patterns'

const noSphereCasts = new Float32Array(20)

/** Keep the volume while a fog bank, landing plume or boiling fall can use it. */
const airborne = (s: Settings) => mistActive(s) || boils(s)
const sameHeights = (a: Terrain, b: Terrain) => a.heights.every((height, i) => height === b.heights[i])

interface Mix {
  image: GPUTexture
  progress: number
  shape: TransitionShape
}

type Layer = { source: true; width: number; height: number } | (Reveal & { source: false; image: GPUTexture })

interface SubmittedView {
  readonly images: Targets
  readonly grade: number | undefined
  readonly window: SubmittedFrame | undefined
}

// These records live for one submission. A preview, a frozen photo and
// its partner can each have a different set of active passes.
interface Frame {
  readonly view: ReturnType<Renderer['prepareView']>
  readonly water: ReturnType<Renderer['advanceWater']>
  readonly world: ReturnType<Renderer['prepareWorld']>
  readonly reflections: ReturnType<Renderer['prepareReflections']>
  readonly environment: ReturnType<Renderer['prepareEnvironment']>
}

type Lighting = ReturnType<Renderer['encodeLighting']>
type Draws = ReturnType<Renderer['prepareDraws']>
type Visibility = ReturnType<Renderer['drawViews']>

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
  private readonly materials: SceneMaps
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
  private readonly windows: SceneWindows
  private latest: SubmittedView | undefined
  get sheetSize() {
    return this.windowFrame?.mesh
  }

  private counts: [solid: number, withoutHemp: number, all: number]
  private hemp: LandscapeData['hemp']
  private bamboo: ReturnType<typeof bambooRun>
  private readonly optics = new OpticalClock()
  private readonly post: PostProcessing
  private lightWriter?: LightWriter
  previewMonitor = false
  recordingMonitor = false
  get previewTexture() {
    return this.post.previewTexture
  }
  get recordingTexture() {
    return this.post.recordingTexture
  }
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
    quick = false,
  ) {
    const { library, shared } =
      plan ??
      startPlan(
        device,
        format,
        undefined,
        quick || plainOpening(initial),
        initial && openingSheet(initial),
        quick,
      )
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

  static begin(device: GPUDevice, format: GPUTextureFormat, initial?: Settings, quick = false) {
    const pipelines = pipelinePlan(
      device,
      format,
      quick || plainOpening(initial),
      openingSheet(initial),
      quick,
    ).now()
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
      this.materials = new SceneMaps(maps, assets, this.view)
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
        this.view(assets.noise),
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
      this.windows = new SceneWindows(this.bindingContext, assets, this.objects, this.looks)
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
    this.materials.prefetch(s)
    if (!compile) return
    const required = this.p.gather(
      () => {
        if (compile !== 'cut' && !blends) {
          this.compileScene(s)
          return
        }
        // The destination draws its own sheet. A blend lists each passing
        // look separately, so it needs no generic fallback or outgoing sheet.
        this.hint(s, { target: 'cut' })
        if (compile !== 'cut' && blends) for (const one of blends) this.compileScene(one, true)
        // An automatic throw can start on the first tick after an empty opening.
        // Prepare its landing with the scene so neither draw has to compile a pass.
        if (s.autoSkip) this.warmSplash(s)
        else {
          if (boiling(s).heat) this.warmSplash(s, ['glass'])
          if (s.checkerBall) this.warmSplash(s, ['bodies'])
        }
      },
      compile === 'cut' ? 'cut' : !!blends,
    )
    // The worker may find a ledge only after the other shaders have finished.
    // Start those alternatives now, outside the wait for a clear waterfall.
    if (compile === 'cut' && !this.miniature && !this.p.oneByOne) this.anticipateContact(s)
    return required
  }
  private anticipateContact(s: Settings) {
    s = sceneFrame(s)
    if (
      hasGorge(s) ||
      !canStrikeRock(s) ||
      s.rockSpray ||
      stainActive(s) ||
      boils(s) ||
      !(s.flow > 0 || s.worksEnabled || s.freeze > 0 || s.riverEnabled) ||
      this.matches(s) ||
      landscapes.terrain(s)
    )
      return
    const [zones, masked] = coverageUniforms(s),
      shaped = zones ? !!masked : undefined
    const sheet = sheetLook(s)
    this.p.warm(fallsPass('Curtain', 'struck', sheet), shaped)
    if (photographic(s) && shareOf(s, 'Water') > 0) this.p.warm(fallsPass('Glisten', 'struck', sheet), shaped)
    this.p.warm('struckSpray', shaped)
  }

  /** What a splash is drawn with. It can come in any scene, whenever someone touches the pool. */
  private warmSplash(
    s: Settings,
    parts: readonly ('bodies' | 'crown' | 'glass')[] = ['bodies', 'crown', 'glass'],
  ) {
    const [zones, masked] = coverageUniforms(s)
    for (const key of parts) this.p.warm(key, zones ? !!masked : undefined)
  }

  get quick() {
    return this.p.quick
  }

  refineFrame(at: number, eligible: boolean) {
    this.p.refineFrame(at, eligible)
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
  compileAhead(s: Settings, includeContact = false) {
    return this.p.lookAhead(() => {
      this.hint(s)
      if (includeContact) this.anticipateContact(s)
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
    return this.p.land(`struck ${look} ${mistActive(s)} ${stainActive(s)} ${sends[0] && sends[1]}`, () =>
      this.hint(s, this.matches(s) ? {} : { target: 'cut' }),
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
    const s = routedPicture(sceneFrame(settings))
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
    if (hasGorge(s)) return 'courses'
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

  private get submitted() {
    const view = this.latest
    return view && view.images === this.images && view.images === this.bindings?.rt ? view : undefined
  }

  private readonly capturedSky = { revision: 0, azimuth: 0, elevation: 0, rotation: 0, heading: 0 }
  paintSky(screen: SkyMonitor, camera: CameraRig, force = false) {
    const images = this.submitted?.images
    if (!images || !this.capturedSky.revision) return
    const world = camera.camera.matrixWorld.elements
    this.capturedSky.heading = Math.round((Math.atan2(-world[8], world[10]) * 180) / Math.PI)
    screen.paint(this.device, images.radiance, this.capturedSky, force)
  }

  /** The frame that was just submitted, for a window with a camera of its own. */
  private get windowFrame() {
    return this.submitted?.window
  }

  paintPines(screen: PineMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.pines(frame, screen, force)
  }

  paintPalms(screen: PalmMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.palms(frame, screen, force)
  }

  paintMoss(screen: MossMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.moss(frame, screen, force, this.contact)
  }

  paintDeer(screen: DeerMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.deer(frame, screen, force)
  }

  paintTree(screen: TreeMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.tree(frame, screen, force)
  }

  paintPoppies(screen: PoppyMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.poppies(frame, screen, force)
  }

  paintShrooms(screen: ShroomMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.shrooms(frame, screen, force)
  }

  paintTank(screen: TankMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.tank(frame, screen, force)
  }

  paintRedwood(screen: RedwoodMonitor, force: boolean) {
    const frame = this.windowFrame
    if (frame) this.windows.redwood(frame, screen, force, this.quality > 0)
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
    if (this.submitted && this.grid && this.capturedSky.revision)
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
    const view = this.submitted
    if (view?.grade === undefined) return
    this.colorScope ??= new ColorScope(this.device)
    return this.colorScope.read(view.images.color, view.grade, picture)
  }

  private mist: MistVolume | undefined
  private probe?: PixelProbe
  inspect(point: ProbeRequest, output: GPUTexture, camera: CameraRig, s: Settings, sim: Simulation) {
    const images = this.submitted?.images
    if (!images || !this.grid || this.probe?.busy) return
    this.probe ??= new PixelProbe(this.device)
    return this.probe.read(
      point,
      output,
      images.depth,
      images.color,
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
    this.lightWriter?.destroy()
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
    this.latest = undefined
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
    previous.latest = undefined
    this.latest = undefined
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
    const first = drawBankRanges(pass, hidden, 'gaps')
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
    mix?: Mix,
    displayFormat = output.format,
    effect?: SlideFrame,
    display?: DisplayPass,
    layer?: Layer,
  ) {
    // Staging reuses the live camera's storage. A window must never read
    // a partly written frame if encoding or submission fails.
    this.latest = undefined
    const view = this.prepareView(output, camera, sim, s, steps, mix, layer)
    const water = this.advanceWater(view)
    const world = this.prepareWorld(view, water)
    const reflections = this.prepareReflections(view, water, world)
    const environment = this.prepareEnvironment(view, water, world)
    const frame = { view, water, world, reflections, environment }

    this.writeCameras(frame, displayFormat, effect)
    const light = this.encodeLighting(frame)
    const draws = this.prepareDraws(frame, light)
    this.captureProbe(frame, light, draws)
    const visible = this.drawViews(frame, light, draws)
    return this.finishFrame(frame, light, draws, visible, display)
  }

  private prepareView(
    output: GPUTexture,
    camera: CameraRig,
    sim: Simulation,
    s: Settings,
    steps: number,
    mix?: Mix,
    layer?: Layer,
  ) {
    s = routedPicture(sceneFrame(weatherFrame(s, sim.time, sim.airMotion)))
    if (s.worksEnabled) s = sim.waterFrame(s)
    const q = qualityLevel[s.quality]
    const { device, p } = this
    const w = layer?.source ? layer.width : output.width
    const h = layer?.source ? layer.height : output.height
    const floor = this.prepareGround(s, sim)
    const film = camera.film
    const reflection = reflectionPlan(s, {
      width: w,
      height: h,
      quality: q,
      miniature: this.miniature,
      film,
      rayLevel: this.rayLevel,
    })
    const post = postPlan(
      s,
      film,
      this.gradePreview,
      layer?.source,
      this.previewMonitor,
      this.recordingMonitor,
    )
    const { maskPreview, scatter } = post
    camera.inspectingMask = maskPreview
    // A print can use denser geometry but must keep the live wave buffers.
    const live = film && this.grid ? this.grid : this.waves(q)
    const rt = this.targets.prepare(device, {
      width: w,
      height: h,
      quality: q,
      reflect: reflection.reflect,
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
    const slide = shows(
      'rock slide',
      !!this.slideKey,
      `${this.flooded} ${this.own} ${stainActive(s)} ${mistActive(s)} ${coatPlants(s)}`,
    )
      ? this.slide
      : undefined
    // Its rock keeps the pass of a flood until the dry one is there.
    const dry = shows('dry slide', !slide || !this.flooded, `${this.own}`)
    slide?.update(riverFlow(s), sim.time)
    // Reuse the existing fractional spray and sheet attachments. No
    // duplicate material pass, and no extra targets for ordinary morphs.
    const wetReveal = !!mix?.shape.waterReveal && Math.abs(mix.progress) > 0 && Math.abs(mix.progress) < 1
    const coverage = sends[0] || wetReveal || (post.analog && Math.round(s.rackWire) === 6)
    const masks = this.prepareCoverage(w, h, !!coverage, !!sends[1])

    return {
      output,
      camera,
      sim,
      s,
      steps,
      mix,
      layer,
      w,
      h,
      q,
      film,
      live,
      floor,
      reflection,
      post,
      rt,
      sends,
      masks,
      shaped,
      wait,
      shows,
      run,
      scanned,
      lipStones,
      shortRun,
      slide,
      dry,
    }
  }

  private advanceWater(view: Frame['view']) {
    const { device, p } = this
    const { sim, camera, s, film, live, steps, post, w, h, q, shows } = view
    const motion = film?.offset.motion
    if (motion && !this.darkroom) {
      this.darkroom = { grid: new WaveGrid(this.device, live.n, this.bed), clock: this.optics.fork() }
    }
    const darkroom = motion ? this.darkroom : undefined
    const grid = darkroom?.grid ?? live
    const { packetReady, returnReady, resetExposure } = this.post.prepare(
      s,
      post,
      w,
      h,
      sim.time,
      sim.signalTime,
    )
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
    optics[19] = +(s.shutter > 0 && !post.inspecting)
    const opening = this.reset
    if (this.reset && !motion) {
      grid.clear(cmd)
      this.reset = false
    }
    const timing = waterTiming(s, sim, camera, clock, dt)
    const { discharge, transit } = timing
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
    const details = p.plain
      ? openingDetails(
          s,
          camera.dive.active,
          p.quick && (!!view.post.inspecting || sharedGradeNeeded(s)),
          p.quick,
        )
      : undefined
    const style = this.waterLook.select(s, p, shows, {
      details,
      hits,
      placed: !!this.stones?.any,
      slide: view.run,
      falls,
      shaped: view.shaped,
    })
    const left = style.boil ? sim.transit.boiledUniforms(s, discharge, transit) : undefined
    grid.advance(cmd, sim, s, steps, this.impact.land, strikes, timing.metal)
    // All photo rays, including long exposures and Ultra overrides, read
    // the same live pigment. The shutter only animates the waterline.
    if (!film) {
      const patterns = this.preparePatterns(s, sim, patternSide(q, this.miniature), opening)
      patterns?.advance(cmd, grid, s, sim, steps, opening)
    }
    this.updateDye(cmd, s, sim, q, !!film)

    return {
      cmd,
      grid,
      opening,
      clock,
      dt,
      timing,
      optics,
      packetReady,
      returnReady,
      details,
      style,
      strikes,
      flowing,
      falls,
      left,
    }
  }

  private prepareWorld(view: Frame['view'], water: Frame['water']) {
    const { device, p } = this
    const { s, sim, camera, w, h, q, film, shaped, shows, rt, mix, layer } = view
    const { cmd, grid } = water
    const { steam, photoreal, rock } = water.style
    const lightning = flash(s, sim.time),
      heat = boiling(s)
    const capillarity = filmCoefficients(s)
    if (heat.frequency)
      vents(sim.ventData, s, sim.time, this.terrain, 0, undefined, sim.boils.apart(s, sim.time).vents)
    const geometry = this.miniature ? originalScale : this.assets.geometryScale
    const cinema = geometry.cinematic
    const maps = this.materials.sample(s, {
      cinematic: !!cinema,
      live: !sim.paused && !film && !this.miniature,
    })
    const { galaxy } = maps
    const airy = s.freeze < 100 && (water.flowing || sim.transit.lingering)
    // The fog of falls that boil goes with any liquid and look. Its passes come with theirs.
    const fog = steam && airy
    const spill = farbankActive(s) && !this.miniature
    const plume = plumeActive(s) && !this.miniature && photoreal && shareOf(s, 'Water') > 0 && airy
    const misty =
      fog ||
      shows('mist', plume || spill, `${rock} ${view.run}`, () =>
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
        atlas: maps.atlas,
        galaxy,
        dye: this.dyeAtlas?.view ?? galaxy,
        destination: mix?.image ?? rt.glow,
        world: layer?.source === false ? layer.image : undefined,
        patterns: this.patterns?.view,
        masks: view.masks,
        history: this.history,
        spray: this.mist?.sunlight,
        shadow: this.shadow,
        bankLight: this.bankLight.texture ?? this.assets.noise,
        contact: this.contact,
        sunMap: this.sunMap,
      },
      this.bindings,
    )
    this.bindings = bindings
    const groups = bindings.forGrid(grid.current)
    const sky = this.lighting.update(s, camera, camera.pictureTime)
    const tile = frameTile(w, h, film)
    const meshSize = sheetGrid(s, this.miniature, cinema?.denseWater)
    const standardSheet = cinema?.denseWater ? sheetGrid(s, this.miniature) : meshSize
    const mirrorGrid = Math.min(standardSheet, this.miniature ? 32 : gridSizes[q].mirror)
    const subdivisions = [meshSize, Math.ceil(mirrorGrid * 0.52)] as const
    const birdLevel = birdPlumage(s, this.miniature, !!film)
    const objects = this.objects.update(cmd, {
      s,
      sim,
      quality: q,
      opening: water.opening,
      wait: view.wait,
      shows,
      shaped,
      sun: sky.sun,
      pictureTime: camera.pictureTime,
      weightTime: water.timing.layers.weight[1],
      land: this.land,
      ground: this.ground,
      terrain: this.terrain,
      area: this.area,
    })

    if (!geometry.projected || (!cinema && this.cinematicStones)) this.stones?.releaseFine()
    this.cinematicStones = !!cinema
    const grain = this.miniature ? 0 : q + 1
    const shape = designerUniforms(s)
    const single = rock === 'courses' || primaryOnly(s, shape)
    const leafEdges = shows(
      'leaf edges',
      !this.miniature && q > 0 && s.foliage && s.foliageFilter > 0 && photoreal,
    )
    const bambooEdges = shows('bamboo edges', !this.miniature && !!this.bamboo[1] && softBamboo(s))

    const checker = sim.syncChecker(s)
    const cityService = skyService(s, sim.time)
    const forgeData = forgeUniforms(s, sim.forge, sim.time)
    return {
      lightning,
      heat,
      capillarity,
      geometry,
      maps,
      plume,
      spill,
      fog,
      misty,
      bindings,
      groups,
      sky,
      tile,
      meshSize,
      subdivisions,
      birdLevel,
      objects,
      moss: this.objects.moss,
      grain,
      shape,
      single,
      leafEdges,
      bambooEdges,
      checker,
      cityService,
      forgeData,
    }
  }

  private prepareReflections(view: Frame['view'], water: Frame['water'], world: Frame['world']) {
    const { device, p } = this
    const { film, rt, sim, s, w, h, q } = view
    const { rays, reflect, survey } = view.reflection
    const { bindings, maps } = world
    // Reflections are a secondary screen texture. Re-rasterizing it at
    // different subpixel phases repeats the pass grid inside highlights.
    // Freeze it at the unshifted lens, separately for each side of a mix.
    const batch = world.tile.stride > 1 ? film?.offset.batch : undefined
    const previous = this.photoMirror
    const mirrorPass =
      reflect &&
      !(batch && previous?.batch === batch && previous.target === rt.mirror && previous.time === sim.time)
    if (s.orbCount >= 0.5) this.spheres ??= new SpherePass(device, p.sphereInputs, this.assets.fallbackCube)
    else if (this.spheres) {
      this.spheres.destroy()
      this.spheres = undefined
    }
    const spheres = this.spheres
    const diveSamples = waterSamples(this.focusRays && !film, this.rayScale, this.rayLevel)
    const temporal =
      rays >= 2 && !this.miniature && !film && !sim.paused && mirrorPass && !view.reflection.formsOnly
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
        water.dt,
        maps.probeMask,
        probeBatch,
      ) ?? noSphereCasts
    const mirrorSheet = localSheet(s, this.miniature, water.flowing)
    // The liquid forms already have a filtered, depth-aware view of the
    // surroundings. Reuse it instead of rendering a second cube every frame.
    const probeSide = (mirrorSheet || survey) && !spheres?.capture ? curtainProbeSize(survey, !!film, q) : 0
    this.curtainProbe = LocalReflection.resize(device, this.curtainProbe, probeSide)
    const local =
      spheres?.capture ??
      this.curtainProbe?.prepare(s, sim.riverTravel, sim.time, maps.probeMask ?? 0, probeBatch, true)
    const origin = mirrorSheet || survey ? local?.position : undefined
    const cube = local && origin ? local.view : this.assets.fallbackCube
    const traced = rays > 0 && traceCurtain(s, this.miniature)
    if (traced) rt.solid ??= solidDepth(device, w, h)
    const solid = traced ? rt.solid : undefined
    const curtain = bindings.curtainFor(cube, solid)

    return {
      batch,
      mirrorPass,
      spheres,
      diveSamples,
      sphereCasts,
      mirrorSheet,
      local,
      origin,
      cube,
      solid,
      curtain,
    }
  }

  private prepareEnvironment(view: Frame['view'], water: Frame['water'], world: Frame['world']) {
    const { s, sim, camera, shows } = view
    const { iceCone } = world.objects
    let habitat = emptyPond
    if (pondActive(s)) {
      this.pond ??= new PondLayout()
      habitat = this.pond.uniforms(s, this.terrain, camera.pictureTime)
      if (iceCone) habitat = iceCone.thin(habitat)
    }
    const { branches, vines } = this.objects.updateBranches(s, sim, this.terrain, shows)
    const travel = sim.airMotion.uniforms(s, sim.time, sim.quench.burn, sim.hearth.heat)
    const weatherLight = stormSky(s, sim.time, travel, water.dt)
    const [cover, shade] = weatherLight
    const daylight = (world.sky.orbit?.sunlight ?? s.sunlight) * (1 - shade)
    const columns = world.sky.sun.y > 0 ? s.sunColumns * 0.01 * daylight * (1 - cover) ** 2 : 0
    return { habitat, branches, vines, travel, weatherLight, cover, daylight, columns }
  }

  private writeCameras(
    { view, water, world, reflections, environment }: Frame,
    displayFormat: GPUTextureFormat,
    effect?: SlideFrame,
  ) {
    const { device } = this
    const { s, sim, camera, q, film, rt, mix, layer, slide } = view
    const { filmWet } = view.post
    const { rays } = view.reflection
    const { cmd, grid, timing, optics, left } = water
    const { photoreal, boil } = water.style
    const { tile, capillarity, leafEdges, misty, fog, geometry, maps } = world
    const { mask } = maps
    const { light } = world.sky
    const { redwoods } = world.objects
    const { batch } = reflections

    const frame = this.frameWriter
    const scene = {
      s,
      sim,
      inked: water.style.inked,
      camera,
      clock: water.clock,
      orbit: world.sky.orbit,
      dt: water.dt,
      timing,
    }
    frame.begin()
    writeView(frame, scene, tile, {
      light,
      sun: world.sky.sun,
      sunScreen: world.sky.sunScreen,
      redwoods: !!redwoods,
      photoreal,
      cover: environment.cover,
      gridSize: grid.n,
      meshSize: world.meshSize,
      rays,
      quality: q,
      filmWet,
      daylight: environment.daylight,
    })
    writeWeather(frame, scene, { displayFormat, boil, floor: view.floor })
    writeSky(frame, scene, {
      lightning: world.lightning,
      filmWet,
      halation: view.post.halation,
      mixProgress: mix?.progress ?? 0,
      heat: world.heat,
      capillarity,
    })
    writeLandscape(frame, scene, {
      shortRun: view.shortRun,
      birdLevel: world.birdLevel,
      redwoods: !!redwoods,
      moonBounce: world.sky.moonBounce,
      moonBeam: world.sky.moonBeam,
      palms: world.objects.palms,
      trees: world.objects.trees,
    })
    writeMaterials(frame, scene, {
      mask,
      mix: mix?.shape,
      effect,
      fallback: maps.fallback,
      shape: world.shape,
      optics,
      fans: !!maps.fans,
      carried: left?.transit ?? timing.transit,
    })
    writeWorld(frame, scene, {
      coated: world.objects.coated,
      cover: world.moss?.cover,
      shoots: environment.branches?.frame ?? bareBranches,
      forgeData: world.forgeData,
      terrain: this.terrain,
      miniature: this.miniature,
      rays,
      checker: world.checker,
      travel: environment.travel,
      cityService: world.cityService,
    })
    writeLayers(frame, scene, {
      sphereCasts: reflections.sphereCasts,
      patternSide: this.patterns?.side ?? 0,
      inspecting: view.post.inspecting,
      reveal: layer?.source === false ? layer : undefined,
      sends: view.sends,
      hasDye: !!this.dyeAtlas,
      impact: this.impact,
    })
    writeWater(frame, scene, {
      runoff: left?.runoff ?? sim.transit.runoff,
      strikes: water.strikes,
      origin: reflections.origin,
      mirrorSheet: reflections.mirrorSheet,
      habitat: environment.habitat,
    })
    writeLens(frame, scene, tile, {
      reliefLayers: maps.reliefLayers,
      moonGain: world.sky.moonGain,
      stride: tile.stride,
      bambooEdges: world.bambooEdges,
      leafEdges,
      batch,
      formsOnly: view.reflection.formsOnly,
      compactReflection: view.reflection.compactReflection,
    })
    writeFalls(frame, scene, {
      plume: misty && world.plume,
      look: water.style.look,
      deer: world.objects.deer,
    })
    writeBanks(frame, scene, {
      weatherLight: environment.weatherLight,
      redwoods: !!redwoods,
      lamps: world.objects.christmas?.lamps(s),
      land: this.land,
      spacing: this.terrain.spacing,
      geometry,
      surfaceMean: maps.surfaceMean,
      boil,
      lipStones: view.lipStones,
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
      water.opening,
    )
    writeTransport(frame, scene, {
      previous: priorReflection,
      survey: view.reflection.survey,
      litMist: !!(misty && rays >= 2 && s.shadows),
      fog,
      focused,
      rayScale: this.rayScale,
      surface: maps.surface,
      columns: environment.columns,
      mirrorHeight: rt.mirror.height,
      light: photoreal && s.model === 'Physical' ? (geometry.cinematic?.light ?? 0) : 0,
      packetReady: water.packetReady,
      returnReady: water.returnReady,
      delayed: view.post.echo || view.post.switching,
      diveSamples: reflections.diveSamples,
    })
    writeSips(frame, world.objects.deer)
    writeMistfall(frame, scene, misty && world.spill)
    // Use the sheet this view actually draws, including while a new look is pending.
    writeCliffSurface(frame, scene, this.p.plain && !this.p.quick && water.style.rock === 'clear')
    uploadCameras(
      device.queue,
      this.uniforms,
      frame,
      reflections.mirrorPass
        ? {
            mesh: world.subdivisions[1],
            reference: batch ? film?.reference : undefined,
            leafEdges,
          }
        : undefined,
    )
  }

  private encodeLighting({ view, water, world, reflections, environment }: Frame) {
    const { device, p } = this
    const { s, sim, camera, film, q, slide, steps, wait, masks, layer } = view
    const { cmd, grid } = water
    const { maps, bindings, grain } = world
    const { spheres } = reflections
    const { azimuth, altitude, light } = world.sky
    const { mask } = maps

    const objectDetail = this.miniature ? 0 : q
    const debrisDetail = this.focusRays && !film ? Math.min(this.rayLevel, objectDetail) : objectDetail
    const instances = packBodies(
      this.bodyData,
      sim.bodies,
      s,
      water.dt,
      !!world.checker,
      spheres?.flying ?? 0,
      objectDetail,
      debrisDetail,
    )
    const { bodyCount } = instances
    if (bodyCount) device.queue.writeBuffer(this.bodies, 0, this.bodyData, 0, bodyCount * 12)
    const count = this.counts[s.foliage ? (s.hemp > 0 ? 2 : 1) : 0]
    const density = Math.fround(s.hemp / 100)
    const visibleScenery = {
      horses: world.objects.horses,
      grove: world.objects.grove,
      poppies: world.objects.poppies,
      vines: environment.vines,
      deer: world.objects.deer,
      redwoods: world.objects.redwoods,
      christmas: world.objects.christmas,
    }
    const scenery = prepareScenery(p, visibleScenery, {
      s,
      iceFront: world.objects.iceFront,
      panorama: bindings.sky.panorama,
      eye: camera.camera.position,
      quality: q,
      grain,
      miniature: this.miniature,
      wait,
    })
    const ground = {
      stone: this.stone,
      architecture: this.architecture,
      hemp: this.hemp,
      count,
      density,
      field: this.field,
      stones: this.stones,
      slide,
      lipStones: view.lipStones,
      treeRoots: world.objects.treeRoots,
      iceCone: world.objects.iceCone,
    }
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
        shaded: world.objects.shaded,
        ...ground,
        detailed: maps.detailed,
        displacement: world.geometry.cinematic?.displacement,
        reliefLayers: maps.reliefLayers,
        cityService: world.cityService,
        shortRun: view.shortRun,
        discharge: water.timing.discharge,
        shape: world.shape,
        single: world.single,
        fans: maps.fans,
        branches: !!environment.branches,
        ...visibleScenery,
      })
    }
    const { details } = water
    const base = p.forView(details)
    const primary = masks ? p.forView(details, masks.matte ? p.shaped : p.masked) : base
    // Keep the pass alive for the same gravity-scaled lifetime as crownVS.
    const crown =
      s.crown > 0 &&
      sim.rings.some(
        (size, j, rings) =>
          j % 4 === 3 &&
          size > 0 &&
          (sim.time - (rings[j - 1] ?? 0)) * Math.sqrt(s.gravity / 9.81) <
            Math.max(0.05, 0.46 * Math.sqrt(size * s.crown)),
      )
    // A submerged eye sees the rim through the refracting pool. Above
    // water the opaque metal surface would paint over it in that pass.
    const overPool = crown && !(camera.dive.active && camera.dive.immersion > 0)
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
    const frozen = !film?.offset.motion && !steps ? film?.offset.batch : undefined
    const previousLight = bindings.frozen
    const sameLight =
      !!frozen &&
      !water.opening &&
      previousLight?.batch === frozen &&
      previousLight.time === sim.time &&
      previousLight.waves === grid.current &&
      previousLight.mask === mask
    const captureSky =
      !sameLight &&
      encodeSky(cmd, bindings.sky, this.capturedSky, {
        s,
        time: sim.time,
        height: world.tile.fullHeight,
        mask,
        flash: world.lightning.power,
        fallback: maps.fallback,
        azimuth,
        altitude,
        p,
        variant: base,
        timer,
      })

    return {
      ground,
      instances,
      scenery,
      base,
      primary,
      crown,
      overPool,
      sampleTime,
      timer,
      frozen,
      sameLight,
      captureSky,
    }
  }

  private prepareDraws({ view, water, world, reflections }: Frame, light: Lighting) {
    const { p } = this
    const { s, sim, camera, q, shows, slide, film, rt } = view
    const { formsOnly } = view.reflection
    const { cmd, grid, flowing } = water
    const { rock } = water.style
    const { fog, moss } = world
    const { treeRoots } = world.objects
    const { mirrorPass } = reflections
    const { timer } = light

    const impactAge = world.forgeData[2] ?? 10
    const parted = rock === 'parted'
    const burning = shows('lava fire', lavaBurning(s), '', () => p.warmFire(view.shaped))
    const combustion = prepareHeat(p, {
      s,
      sim,
      quality: q,
      flowing,
      slide: !!slide,
      impactAge,
      burning,
      burningDrums: light.instances.burningDrums,
      solidCount: light.instances.solidCount,
    })
    const rocks = parted ? (this.stones?.any ?? 0) : 0
    const fallsDraw = prepareFalls(this.assets, {
      s,
      details: water.details,
      slide,
      rock,
      rocks,
      look: water.style.look,
      stain: water.style.stain,
      boil: water.style.boil,
      glints: water.style.glints,
      single: world.single,
    })
    const mirrorScans = !q && !film && !this.miniature ? 'reflection' : 'all'
    // Publish the sunlight volume before any of the three camera passes.
    const mist = world.misty && this.mist ? { volume: this.mist, plan: p.mist(rock, fog), fog } : undefined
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
        timer?.pass('Mist', !light.captureSky),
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
      immersion: camera.dive.active ? camera.dive.immersion : 0,
      diveSamples: reflections.diveSamples,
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
    const stands = world.objects.strands && world.objects.coated.length > 0 && !this.uploading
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
    } else if (!world.objects.waits) moss?.fell()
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

    const terrain = prepareTerrain(this.assets, light.ground, {
      s,
      camera,
      quality: q,
      miniature: this.miniature,
      geometry: world.geometry,
      solidCount: this.counts[0],
      banks: this.banks,
      parts: this.own,
      scanned: view.scanned,
      flooded: this.flooded,
      drySlide: view.dry,
      parted,
      mirrorScans,
      drawBanks: this.drawBanks.bind(this),
      floor: view.floor ? drawFloor : undefined,
    })

    return {
      burning,
      combustion,
      fallsDraw,
      mirrorScans,
      mist,
      particles,
      stands,
      indices,
      drawGrid,
      drawFloor,
      terrain,
    }
  }

  private captureProbe({ view, water, world, reflections }: Frame, light: Lighting, draws: Draws) {
    const { p } = this
    const { s, sim } = view
    const { cmd, falls } = water
    const { bindings } = world
    const { spheres, local } = reflections
    const { base, instances } = light

    // Render the off-camera environment from the liquid group itself.
    // Keep the reflective forms out of their own probe.
    if (!local) {
      this.field.releaseLocal()
      if (this.banks.length > 2) this.banks.length = 2
    } else {
      const m = world.subdivisions[1]
      world.objects.redwoods?.surround()
      local.capture(
        cmd,
        world.groups.bindView,
        this.frameData,
        m,
        (pass, vp, face) => {
          draws.terrain.probe(pass, base, vp, face)
          light.scenery.probe(pass, base)
          this.assets.props.draw(
            pass,
            s,
            world.birdLevel,
            true,
            ordinary,
            sim,
            world.objects.grove && 'palms',
          )
          // The pool and sphere probes include the falls. Bind the fallback
          // cube while drawing the curtain so the pass cannot sample itself.
          if (spheres?.capture || view.reflection.survey) {
            if (falls) draws.fallsDraw.probe(pass, base, m, bindings.curtain)
            else if (gorgeLand(s)) draws.fallsDraw.basin(pass, base, bindings.curtain)
          }
          if (instances.solidCount) {
            pass.setPipeline(p.bodies)
            drawSolids(pass, instances)
          }
          if (view.floor) draws.drawFloor(pass, ordinary)
          pass.setPipeline(p.probePool)
          pass.setBindGroup(1, world.groups.probeInputs)
          draws.drawGrid(pass)
        },
        draws.mirrorScans === 'reflection',
        world.maps.bankSurface,
      )
    }
  }

  private drawViews({ view, water, world, reflections, environment }: Frame, light: Lighting, draws: Draws) {
    const { device, p } = this
    const { s, sim, camera, w, h, q, rt, film } = view
    const { formsOnly } = view.reflection
    const { cmd, falls } = water
    const { bindings, leafEdges, moss } = world
    const { redwoods } = world.objects
    const { globals } = world.groups
    const { mirrorPass, spheres, solid } = reflections
    const { base, primary, timer, instances } = light
    const { terrain, combustion, mist, particles } = draws
    const reflectedColumns = environment.columns > 0 && mirrorPass && !formsOnly
    let seenLeaves: ReturnType<Field['project']>
    const foggy = water.style.photoreal && s.redwoodFog > 0
    if (redwoods && foggy) redwoods.air ??= new RedwoodAir(device, p.redwoodAir, redwoods.far)
    else if (redwoods && !s.routes.redwoodFog) redwoods.clearFog()
    const forest = foggy ? redwoods?.air : undefined
    forest?.encode(
      cmd,
      { uniforms: this.uniforms, shared: this.shared },
      this.miniature ? 0 : q,
      mirrorPass && !formsOnly,
    )
    const views = viewPasses(cmd, bindings, {
      globals,
      mirror: mirrorPass,
      formsOnly,
      keepMirrorDepth: view.reflection.rays >= 2 || world.misty || !!redwoods || reflectedColumns,
      timer,
      // A cached sky can leave the mist compute pass first in the timing window.
      startOnView: !light.captureSky && !mist,
    })
    const air = { mist, forest }
    for (const i of views.order) {
      const variant = i ? base : primary
      let pass = views.begin(i)
      if (i && formsOnly) {
        if (!spheres) throw new Error('Compact reflections require the sphere pass')
        spheres.draw(pass, p, ordinary)
        pass.end()
        continue
      }
      const vp = i && reflections.batch && film ? film.reference.vp : camera.vp
      const pixels = i ? rt.mirror.width * rt.mirror.height : w * h
      const terrainView = terrain.draw(
        pass,
        variant,
        i,
        vp,
        pixels,
        i ? rt.mirror.height : world.tile.fullHeight,
      )
      const { projected, finePixels, perMeter, plantPixels } = terrainView
      const side = i ? 'mirror' : 'camera'
      light.scenery.draw(pass, variant, side, vp, perMeter, plantPixels)
      if (moss) terrain.coat(pass, terrainView, moss, draws.stands)
      this.assets.props.draw(
        pass,
        s,
        world.birdLevel,
        !!i,
        variant,
        sim,
        world.objects.grove && 'palms',
        finePixels
          ? { roots: this.objects.rooted, eye: camera.camera.position, pixels: finePixels }
          : undefined,
      )
      if (s.shardCount > 0) {
        pass.setPipeline(variant(p.shards))
        pass.draw(72, Math.round(s.shardCount))
      }
      combustion.drawPour(pass, variant)
      if (s.outfallCount > 0) {
        pass.setPipeline(variant(p.outfalls))
        pass.draw(12 * 24 * 6, Math.round(s.outfallCount))
      }
      if (falls || gorgeLand(s)) {
        if (!i && solid) pass = views.refract(pass, solid)
        const behind = i ? bindings.curtain : reflections.curtain
        if (falls) {
          draws.fallsDraw.draw(pass, variant, world.subdivisions[i], behind)
          if (i) particles.drawSpray(pass, variant, true)
        } else draws.fallsDraw.basin(pass, variant, behind)
      }
      const rail = railVertices(s)
      if (rail) {
        pass.setPipeline(variant(p.bridgeRail))
        pass.setBindGroup(1, this.assets.bankPass())
        pass.draw(rail)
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
      if (world.lightning.power > 0.001 && s.boltType !== 'Sheet') {
        pass.setPipeline(variant(p.bolt))
        pass.draw(192 * 6, s.branches * 3 + 1)
      }
      combustion.drawLogs(pass, variant)
      if (instances.solidCount) {
        pass.setPipeline(variant(p.bodies))
        drawSolids(pass, instances)
      }
      if (i && spheres) spheres.draw(pass, p, ordinary)
      if (i && combustion.flames) combustion.drawHeat(pass, ordinary)
      if (i) particles.drawMotes(pass, variant, true)
      combustion.drawBarrels(pass, variant)
      if (light.crown && (i || !light.overPool)) {
        pass.setPipeline(variant(p.crown))
        pass.draw(96 * 6, 8)
      }
      pass.end()
      if (i) encodeReflectedAir(cmd, { p, bindings, frame: globals[1], air }, reflectedColumns)
    }

    return { air, seenLeaves }
  }

  private finishFrame(
    { view, water, world, reflections, environment }: Frame,
    light: Lighting,
    draws: Draws,
    { air, seenLeaves }: Visibility,
    display?: DisplayPass,
  ) {
    const { device, p } = this
    const { s, sim, camera, q, w, h, rt, slide, post } = view
    const { reflect } = view.reflection
    const { cmd, grid, optics, flowing } = water
    const { bindings, leafEdges, bambooEdges } = world
    const { mask } = world.maps
    const { globals } = world.groups
    const { batch, spheres } = reflections
    const { timer, primary, frozen, instances, sampleTime } = light
    const { solidCount } = instances
    const { burning } = draws
    cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
    if (!light.sameLight) {
      this.caustics?.encode(cmd, {
        waves: grid.current,
        contact: this.contact,
        scene: globals[0],
        indices: draws.indices,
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
      poolFrame: world.groups.poolFrame,
      lake: this.own.includes('lake'),
      stain: water.style.stain,
      water: world.groups.water(reflections.cube, this.lightGrid?.cells, this.waterHistory?.buffer),
      drawGrid: draws.drawGrid,
      redwoods: world.objects.redwoods,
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
      combustion: draws.combustion,
      particles: draws.particles,
      rain: grid.rain,
      contacts,
      overPool: light.overPool,
      vents: !!world.heat.heat,
      drops: instances.bodyCount - solidCount,
      solidCount,
    })
    if (!post.maskPreview && (s.penLight || s.emitCount)) {
      this.lightWriter ??= new LightWriter(device)
      this.lightWriter.draw(cmd, rt.color, rt.depth, camera, s, sim.time)
    }
    this.post.encode(cmd, view.output, s, {
      diving: camera.dive.active,
      plan: post,
      sim,
      bindings,
      sends: view.sends,
      columns: environment.columns,
      moonBeam: world.sky.moonBeam,
      packetReady: water.packetReady,
      returnReady: water.returnReady,
      display,
      timer,
    })
    device.queue.submit([cmd.finish()])
    this.latest = {
      images: rt,
      grade: post.recording ? s.neutralCut : undefined,
      window:
        view.film || post.source
          ? undefined
          : {
              s,
              time: sim.time,
              mesh: world.meshSize,
              bind: world.groups.bindShaded,
              globals: this.frameData,
            },
    }
    this.patterns?.submitted()
    this.colorScope?.invalidate()
    if (!batch || !reflect) this.photoMirror = undefined
    else if (reflections.mirrorPass) this.photoMirror = { batch, target: rt.mirror, time: sim.time }
    if (timer && sampleTime) void timer.measure(sampleTime)
    if (post.source) return rt.color
  }
}
