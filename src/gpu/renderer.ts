import { sceneFrame } from '../sim/scene-frame'
import { originalScale, type GeometryScale } from '../sim/geometry-detail'
import { linearProjection } from './scan-visibility'
import { slabUniforms } from '../sim/monolith'
import { rackActive, bashActive, riftActive } from '../sim/video-rack'
import { VideoMemory, videoUniforms, scanSegments } from './video-memory'
import { altarUniforms } from '../sim/altar'
import { displayActive } from '../sim/philter'
import { emptyCube, LocalReflection } from './local-reflection'
import { SpherePass } from './suspended'
import { macroAmount } from '../sim/close-focus'
import { activeFilter, activeProfile, glassUniforms, lensExposure } from '../sim/lens'
import { palmRoots } from './palm-sites'
import { automaticRoots, mushroomLine, placePatches } from './planting'
import { incomingDimensions } from '../sim/performance'
import { transitionUniforms } from '../sim/transition'
import type { DisplayPass } from './reconstruction'
import { Relief } from './relief'
import { VideoEffects } from './video-effects'
import { videoEffectsActive } from '../sim/video-effects'
import { underwaterUniforms, waterSamples } from '../sim/underwater'
import { RenderTimer } from './timer'
import { orreryAt, orreryUniforms, poolTide } from '../sim/orrery'
import { GalaxyArrival, staticSkyKey } from './static-sky'
import type { SkyMonitor } from './sky-monitor'
import type { PoolMonitor } from './pool-monitor'
import { poolViewCode } from './pool-view'
import type { PalmMonitor } from './palm-monitor'
import type { MossFrame, MossMonitor } from './moss-monitor'
import type { DeerMonitor } from './deer-monitor'
import type { PoppyMonitor } from './poppy-monitor'
import type { ShroomMonitor } from './shroom-monitor'
import type { TankMonitor } from './tank-monitor'
import type { RedwoodMonitor } from './redwood-monitor'
import type { WindowFrame } from './window-stage'
import { nightUniforms } from '../sim/night-effects'
import { saverUniforms } from '../sim/saver'
import { moteUniforms, moteBatches } from '../sim/motes'
import { oilUniforms } from '../sim/oil'
import { skyUniforms } from '../sim/sky'
import { lifeUniforms } from '../sim/life'
import { LightGrid, WaterHistory } from './light-grid'
import { shroomUniforms } from '../sim/shroom-traits'
import { pondActive } from '../sim/pond'
import { emptyPond, PondLayout } from './pond'
import { poolStage, rippleUniforms } from '../sim/ripples'
import { capillaryUniforms } from '../sim/tension'
import { drawSolids, packBodies } from './solid-instances'
import { CoverageMaps, ordinary, type Variant } from './coverage'
import { coverageForEdit, coverageUniforms, revealUniforms, type Reveal } from '../sim/zone-effects'
import { inkUniforms } from '../sim/paint-cycle'
import { printUniforms } from '../sim/print-curve'
import { gradeUniforms, type GradePreview } from '../sim/zones'
import { colorUniforms } from '../sim/color'
import { filmGrain, OpticalClock } from '../sim/optics'
import { ColorScope } from './color-scope'
import { PixelProbe } from './pixel-probe'
import type { ProbeRequest } from '../sim/eyedropper'
import { textureUniforms } from '../sim/textures'
import { designerUniforms, dividerUniforms } from '../sim/designer'
import { reliefMask } from '../sim/reliefs'
import { streamedMaps } from './materials'
import { precipitationCount, stormSky, surfaceWater } from '../sim/weather-input'
import { rainOnWater } from './rain-contacts'
import {
  riverVelocity,
  riverSurface,
  riverFlow,
  focalLength,
  focusDistance,
  weatherFrame,
} from '../sim/environment'
import { fixtureData, galleryData } from '../sim/ballast'
import { orbitalIrradiance } from '../sim/lighting'
import {
  fallsPass,
  pipelinePlan,
  poolFrameBinding,
  startPlan,
  type LandPass,
  type OpeningDetails,
  type Rock,
} from './pipelines'
import { DEPTH, FLOAT, frameRoom } from './vertex-layouts'
import { mushroomProp, PropPass, sceneProps, seaProp, type SceneProp, sporeProp } from './props'
import { bankFill, BankView, fixedBanks } from './bank-visibility'
import { bambooRun } from './bamboo'
import { bedKey, Field, fieldKey, plainKey, poolPlace, uploadScans } from './field'
import { boiling, filmCoefficients, vents, flash } from '../sim/thermal'
import {
  demos,
  plumageLevels,
  horizons,
  planetTypes,
  boltTypes,
  stocks,
  distortions,
  filters,
} from '../sim/settings'
import { Matrix4, OrthographicCamera, Vector3, WebGPUCoordinateSystem } from 'three'
import type { CameraRig } from '../sim/camera'
import { fallTime, MAX_BODIES, type Simulation } from '../sim/dynamics'
import { PIT } from '../sim/hearth'
import {
  textureIds,
  regions,
  authoredSettings,
  draftFrame,
  weatherTypes,
  beds,
  detail,
  liquids,
  models,
  skies,
  spaces,
  type Settings,
  defaults,
} from '../sim/settings'
import { landscapes } from './cache'
import { hempUniforms } from './hemp'
import type { LandscapeData } from './preparation'
import { hasBuildings, landParts } from '../sim/land-parts'
import { BankLightmap } from './bank-lightmap'
import type { Terrain } from '../sim/terrain'
import { RockImpact } from '../sim/rock-impact'
import { rockBlocked, rocksPlaced, writeRocks } from '../sim/placed-rocks'
import { seatKey, seatRocks } from '../sim/rock-seat'
import { PlacedStones, placeRocks } from './placed-rocks'
import { RockSlide } from './rock-slide'
import { slideDrops, slides, slideShape } from '../sim/rock-slide'
import { slideBlow } from '../sim/slide-flow'
import { noStrikes } from '../sim/rock-contact'
import { Looks, type Look } from './looks'
import { hasLakeCliff, lakeCliffUniforms } from '../sim/lake-cliff'
import { FireMap, lavaBurning, lavaFireDraws, lavaFireUniforms, nearFire } from './lava-fire'
import { canStrikeRock, strikesRock } from '../sim/rock-contact'
import { RockSpray } from './rock-spray'
import { TreeRootDraw, treeRootProp } from './tree-root-draw'
import { hasTreeRoots } from '../sim/tree-roots'
import { IceConeDraw } from './ice-cone'
import { hasIceCone } from '../sim/ice-cone'
import { frontPasses, IceFrontDraw } from './ice-front'
import { hasIceFront } from '../sim/ice-front'
import { redwoodsGrow } from '../sim/redwoods'
import { PoppyBed } from './poppy-bed'
import { palmGrove, palmsMove } from '../sim/palms'
import { PalmGrove } from './palm-grove'
import { MossCoat, coatPlants, coatSupports, strandsGrow } from './moss-coat'
import { DeerHerd } from './deer-herd'
import { deerLimit } from '../sim/placed-deer'
import { canopyDusk, canopyRays, canopyUniforms, RedwoodAir } from './redwoods/air'
import { patience, RedwoodGrove } from './redwoods/grove'
import { wooded } from './redwoods/sites'
import { ChristmasTrees } from './christmas/trees'
import { towerLight } from './lighthouse'
import type { TreeMonitor } from './christmas/monitor'
import { firPasses } from './christmas/passes'
import { WaveGrid } from './solver'
import { DyeAtlas, dyeUniforms, warmDye } from './dye-atlas'
import { neonUniforms } from '../sim/neon'
import { bareBranches, BranchDraw } from './branch-draw'
import { whirlUniforms } from '../sim/whirlpool'
import { hasMixture, mixtureUniforms, shareOf } from '../sim/liquid-mix'
import { phaseUniforms } from './liquid-phases'
import { sandUniforms } from '../sim/sand'
import { metalPace, metalUniforms } from '../sim/calm-metal'
import { inBlocks } from '../sim/long-clock'
import { noBoil, pulsePlaces } from '../sim/cascade'
import { boils, lapShare } from '../sim/boil-away'
import { streaksKept } from '../sim/calm-streaks'
import {
  landingShape,
  localSheet,
  sheetGrid,
  sheetUniforms,
  traceCurtain,
  sprayUniforms,
  primaryOnly,
} from '../sim/whitewater'
import { veilUniforms } from '../sim/veil'
import { foundryUniforms, skyService } from '../sim/foundry'
import { effluentUniforms } from '../sim/effluent'
import { liminalUniforms } from '../sim/liminal'
import { resortUniforms } from '../sim/resort'
import { backwater } from '../sim/headworks'
import { floodActive, floodLevel, shoreBand } from '../sim/flood-memory'
import { palaceUniforms } from '../sim/palace'
import { machinePresent, machinesUniforms } from '../sim/machines'
import { sunsUniforms } from '../sim/suns'
import { drawingLooks } from '../sim/drawing'
import { printmakingUniforms } from '../sim/printmaking'
import { maskUniforms } from '../sim/mask'
import { fangUniforms } from './mask-bones'
import { drawingUniforms } from '../sim/drawing'
import { syrupUniforms, syrupShare } from '../sim/syrup'
import { evergreenUniforms } from '../sim/evergreen'
import { airjetUniforms } from '../sim/airjet'
import { orbitUniforms } from '../sim/orbits'
import { checkerUniforms } from '../sim/checker'
import { industrialUniforms } from '../sim/industrial'
import { webWorldUniforms } from '../sim/vr-world'
import { idleUniforms } from '../sim/idle'
import { waterLightUniforms } from '../sim/water-light'
import { liquidTint, stainActive, stainUniforms } from '../sim/water-stain'
import { lipDraft, lipRun } from '../sim/channel'
import { lipBlocked } from '../sim/lip-rapids'
import { LipStones, noLipStones } from './lip-rapids'
import { flightUniforms, sheetWind } from '../sim/decompression'
import { jetReach, nappeUniforms } from '../sim/nappe'
import { fallsLook, type FallsLook, realFallsUniforms } from '../sim/real-falls'
import { plainSurges } from '../sim/surge-kinds'
import { MistVolume, mistActive } from './mist'
import { planetariumUniforms } from '../sim/planetarium'
import { patternSide, patternUniforms } from '../sim/wet-patterns'
import { WetFilm, warmPatterns } from './wet-patterns'
import { growthUniforms } from '../sim/growth'
import { hasBranches } from '../sim/branches'
import { hasVines } from './creepers'
import { lichenGrows, mossGrows } from '../sim/moss'
import { automated, coatReturns } from '../sim/moss-growth'
import { sceneryUniforms } from '../sim/scenery'
import { shapeUniforms } from '../sim/drop-profile'
import { fireUniforms } from '../sim/fire'
import { stationUniforms } from '../sim/station'
import { forgeUniforms } from '../sim/forge'
import { waterfrontUniforms } from '../sim/waterfront'
import { illuminationUniforms, lunarGain } from '../sim/illumination'
import { moonlightUniforms } from '../sim/moonlight'

// A grid has (n + 1)^2 vertices. The 256-cell wave grid already
// exceeds 16 bits even though the regular 152-cell Ultra sheet fits.
function gridFormat(n: number): GPUIndexFormat {
  return n < 256 ? 'uint16' : 'uint32'
}
function gridIndices(n: number) {
  const Indices = gridFormat(n) === 'uint16' ? Uint16Array : Uint32Array
  const values = new Indices(n * n * 6)
  let offset = 0
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i
      values[offset++] = k
      values[offset++] = k + 1
      values[offset++] = k + n + 1
      values[offset++] = k + 1
      values[offset++] = k + n + 2
      values[offset++] = k + n + 1
    }
  return values
}
function randomTexture(device: GPUDevice) {
  const noise = device.createTexture({
    size: [512, 512],
    format: 'rgba8unorm',
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
  })
  device.queue.writeTexture({ texture: noise }, filmGrain(), { bytesPerRow: 2048 }, [512, 512])
  return noise
}
function makePipelines(device: GPUDevice, format: GPUTextureFormat) {
  return pipelinePlan(device, format).now()
}

/** Only the first visit to the plain URL predicts the scene. Recheck the
 * actual settings for every view, including a preview, automation or a cut.
 * Any other material uses the same full program as a direct link. */
function openingDetails(s: Settings): OpeningDetails {
  const captureSky =
    s.orreryEnabled ||
    !!(
      s.planet ||
      s.moon ||
      s.lunarRadius ||
      s.veilDensity ||
      s.cityTowers ||
      s.cityWorks ||
      s.citySigns ||
      s.cityClouds
    )
  const sky = captureSky || hasLakeCliff(s)
  // The bank shader also handles the console texture filter. Keep all
  // the lighting of the sun, the sky, lamps, lightning and fires live.
  const lighting =
    s.look === 'N64' ||
    s.space !== 'Gorge' ||
    s.pattern !== 'None' ||
    !!(
      s.shardCount ||
      s.lunarRadius ||
      s.sunBPower ||
      s.sunCPower ||
      s.hallBays ||
      s.cityWorks ||
      s.citySluice ||
      s.citySigns ||
      s.outfallCount ||
      s.barrelCount ||
      s.oreForge
    ) ||
    machinePresent(s)
  const water = lighting || s.liquid !== 'Water' || hasMixture(s) || s.dyeEnabled
  const pool = water || s.diveEnabled || s.freeze > 0 || pondActive(s)
  const spray = water || !photographic(s) || s.diveEnabled || s.jetSpray > 0 || s.maskScale > 0
  return {
    sky,
    captureSky,
    rocks: lighting,
    scanned: lighting,
    pool,
    curtain: water,
    glisten: water,
    realCurtain: water,
    realGlisten: water,
    spray,
  }
}

// A cached app can reach Lab before the eager pipeline module. Use the
// same programs in either order so a reload hits the driver's cache.
function plainOpening(settings?: Settings) {
  return !!settings && !Object.values(openingDetails(settings)).some(Boolean)
}

function sheetLook(s: Settings): FallsLook {
  return photographic(s) ? fallsLook(s) : ''
}

// The empty look is glassy water. Stained or boiling falls have their
// own programs and keep them while a clean replacement compiles.
function openingSheet(s?: Settings) {
  if (!s) return ''
  return stainActive(s) || boils(s) ? null : sheetLook(s)
}

function photographic(s: Settings) {
  return s.look === 'Photorealistic' || s.look === 'Ultra photorealistic'
}

/** The stone is drawn, and searched for places where moss hangs. */
const stoneUsage = () => GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST | GPUBufferUsage.STORAGE

// Game looks keep hard pixels. The two workstation looks draw the edges of every triangle instead.
const hardEdged: ReadonlySet<Settings['look']> = new Set([
  'PlayStation',
  'N64',
  'Voxel',
  'Guild classic',
  'SGI VRML',
  '80s CGI',
])
function softBamboo(s: Settings) {
  return s.foliage && s.foliageFilter > 0 && !hardEdged.has(s.look)
}

const noSphereCasts = new Float32Array(20)
const noTreeLamps: readonly number[] = Array<number>(56).fill(0)

/** Whether this scene needs the volume at all, for mist from the landing or for falls that boil. */
const airborne = (s: Settings) => mistActive(s) || boils(s)
const plantShadowRate = (s: Settings, miniature: boolean) => (miniature ? 2 : s.quality === 'Low' ? 8 : 20)

function shadowFrame(s: Settings, time: number, miniature: boolean) {
  if (s.space !== 'Gorge' || s.pattern !== 'None') return time
  const plants = (s.foliage || s.poppies) && (s.sway || (s.fanPower && s.fanPulse && s.fanHz))
  const moving = palmsMove(s) || s.skiff || (s.tideWheel && s.tideDrive)
  if (!plants && !moving && !(s.poppies && s.poppyNod) && !s.deer) return 0
  return Math.floor(time * plantShadowRate(s, miniature))
}

// Binding 3 always requires a depth view. Disabled shadows never sample it.
// Low budgets a ninth as many texels for both the live map and its cached bed.
function shadowSide(s: Pick<Settings, 'shadows' | 'quality'>, miniature: boolean) {
  if (!s.shadows) return 1
  if (miniature) return 768
  return s.quality === 'Low' ? 1024 : 3072
}

function shadowMap(device: GPUDevice, side: number) {
  return device.createTexture({
    label: 'Sun shadow depth',
    size: [side, side],
    format: DEPTH,
    usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
  })
}

function reflections(device: GPUDevice, width: number, height: number) {
  const make = (label: string, format: GPUTextureFormat) =>
    device.createTexture({
      label,
      format,
      size: [width, height],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
  return { mirror: make('Reflection', FLOAT), mirrorZ: make('Reflection depth', DEPTH) }
}

/** The depth of the solid scene alone, for falls that test their skins against it. */
const solidDepth = (device: GPUDevice, width: number, height: number) =>
  device.createTexture({
    label: 'Depth behind the falls',
    format: DEPTH,
    size: [width, height],
    usage: GPUTextureUsage.COPY_DST | GPUTextureUsage.TEXTURE_BINDING,
  })

type Targets = ReturnType<typeof targets> & { solid?: GPUTexture; horizontalGlow?: GPUTexture }
function targets(device: GPUDevice, w: number, h: number, quality: number, mw: number, mh: number) {
  function make(label: string, format: GPUTextureFormat, divisor = 1, extra = 0) {
    return device.createTexture({
      label,
      format,
      size: [Math.ceil(w / divisor), Math.ceil(h / divisor)],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | extra,
    })
  }
  const mapWidth = w < 400 ? 128 : [256, 512, 1024][quality]!
  return {
    radiance: device.createTexture({
      label: 'Sky radiance and reflection roughness',
      size: [mapWidth, mapWidth / 2],
      mipLevelCount: 6,
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    }),
    opaque: make('Bed', FLOAT, 1, GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST),
    depth: make('Depth', DEPTH, 1, GPUTextureUsage.COPY_SRC),
    color: make('Pool', FLOAT, 1, GPUTextureUsage.COPY_DST | GPUTextureUsage.COPY_SRC),
    ...reflections(device, mw, mh),
    glow: make('Bloom', FLOAT, 4),
  }
}
const sameHeights = (a: Terrain, b: Terrain) => a.heights.every((height, i) => height === b.heights[i])

// Read-only GPU data follows the device across the primary view, previews and
// incoming scenes. Releasing the outgoing renderer must leave its partner intact.
class RenderAssets {
  private users = 0
  private readonly grids = new Map<number, GPUBuffer>()
  readonly scans: ReturnType<typeof uploadScans>
  readonly noise: GPUTexture
  readonly sprite: GPUBuffer
  readonly props: PropPass
  private readonly bankFlags: GPUBuffer[]
  readonly bankPasses: GPUBindGroup[] = []
  private geologyMap?: GPUTextureView
  private bankMaps?: GPUTextureView
  private fanMaps?: GPUTextureView
  private mineralMaps?: GPUTextureView
  private readonly blackCube: GPUTexture
  readonly fallbackCube: GPUTextureView
  private readonly noDepth: GPUTexture
  /** One texel: the shader takes it for no picture of the solid scene. */
  readonly fallbackDepth: GPUTextureView
  /** What Looks has compiled on this device. */
  readonly looks = new Set<string>()
  geometryScale = originalScale
  halfReflections = false
  /** A saved picture waits for trees that are still growing, and for looks that are being compiled. */
  finishTrees = false
  constructor(
    private readonly device: GPUDevice,
    readonly pipelines: ReturnType<typeof makePipelines>,
  ) {
    this.bankFlags = [0, 1].map(v => this.upload(new Uint32Array([v]), GPUBufferUsage.UNIFORM))
    this.blackCube = emptyCube(device)
    this.fallbackCube = this.blackCube.createView({ dimension: 'cube' })
    this.noDepth = solidDepth(device, 1, 1)
    this.fallbackDepth = this.noDepth.createView()
    this.scans = uploadScans(device)
    this.noise = randomTexture(device)
    // corner() repeats two corners. Preserve both triangles and their
    // winding while sharing the expensive spray trajectory at each corner.
    this.sprite = this.upload(new Uint16Array([0, 1, 2, 0, 2, 5]), GPUBufferUsage.INDEX)
    this.props = new PropPass(this.pipelines.prop, data =>
      this.upload(data, data instanceof Uint32Array ? GPUBufferUsage.INDEX : GPUBufferUsage.VERTEX),
    )
  }
  bindBanks(maps: GPUTextureView, surface: GPUTextureView, fans = maps, minerals = maps) {
    if (
      this.bankMaps === maps &&
      this.fanMaps === fans &&
      this.geologyMap === surface &&
      this.mineralMaps === minerals
    )
      return
    this.geologyMap = surface
    this.mineralMaps = minerals
    this.fanMaps = fans
    this.bankMaps = maps
    for (const [i, buffer] of this.bankFlags.entries())
      this.bankPasses[i] = this.device.createBindGroup({
        layout: this.pipelines.bankPhase,
        entries: [
          { binding: 0, resource: { buffer } },
          { binding: 13, resource: surface },
          { binding: 14, resource: maps },
          { binding: 15, resource: fans },
          { binding: 16, resource: minerals },
        ],
      })
  }
  upload(data: Float32Array | Uint16Array | Uint32Array, usage: GPUBufferUsageFlags) {
    const buf = this.device.createBuffer({ size: data.byteLength, usage, mappedAtCreation: true })
    new Uint8Array(buf.getMappedRange()).set(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
    buf.unmap()
    return buf
  }
  grid(n: number) {
    let grid = this.grids.get(n)
    if (!grid) {
      grid = this.upload(gridIndices(n), GPUBufferUsage.INDEX)
      this.grids.set(n, grid)
    }
    return grid
  }
  // At most one stationary depth image across the main stage, a
  // transition partner, live tiles and stills sharing these assets.
  private stoneDepth?: GPUTexture
  reserveDepth(side: number) {
    if (this.stoneDepth) return
    this.stoneDepth = this.device.createTexture({
      label: 'Fixed stone depth',
      size: [side, side],
      format: DEPTH,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
    })
    return this.stoneDepth
  }
  releaseDepth() {
    this.stoneDepth?.destroy()
    delete this.stoneDepth
  }
  retain() {
    this.users++
  }
  release() {
    if (--this.users) return
    for (const flag of this.bankFlags) flag.destroy()
    this.props.destroy()
    this.scans.vertices.destroy()
    this.scans.indices.destroy()
    this.scans.releaseFine()
    this.scans.releaseReflection()
    this.noise.destroy()
    this.sprite.destroy()
    this.blackCube.destroy()
    this.noDepth.destroy()
    for (const grid of this.grids.values()) grid.destroy()
  }
}

const noLegs = new Float32Array(4 * deerLimit)
const waters = {
  '': 'plain falls',
  Real: 'real falls',
  Surge: 'surging falls',
  Kinds: 'kinds of surges',
} as const satisfies Record<FallsLook, Look>
/** Writes numbers and lists of numbers one after the other, and gives the part
 * that they fill. Spreading some 4,000 numbers into one list instead leaves
 * 200 kB of garbage in every frame. A list is read only after all of them were
 * made, so none may change one before it. */
function pack(to: Float32Array, parts: readonly (number | ArrayLike<number>)[]) {
  let at = 0
  for (const part of parts) {
    if (typeof part === 'object') {
      to.set(part, at)
      at += part.length
    } else to[at++] = part
  }
  return to.subarray(0, at)
}

export class Renderer {
  rayLevel = 2
  rayScale = 1
  focusRays = false
  get lightTimes() {
    return this.timer?.passes
  }
  private readonly p: ReturnType<typeof makePipelines>
  private readonly lamp = new OrthographicCamera(-15, 15, 15, -15, 0.1, 90)
  private readonly light = new Matrix4()
  private readonly sun = new Vector3()
  private readonly sunScreen = new Vector3()
  private readonly frameData = new Float32Array(frameRoom)
  private readonly impact = new RockImpact()
  private rockSpray?: RockSpray
  /** Whether the falls of the last frame met rock. */
  private striking = false
  private slide?: RockSlide
  private slideKey: string | undefined
  private fireMap?: FireMap
  /** The depth behind drifting air. The mirror still draws its own, and gets an empty one. */
  private readonly air = new WeakMap<GPUTextureView, GPUBindGroup>()
  private noAir?: GPUTexture
  private treeRoots?: TreeRootDraw
  private iceCone?: IceConeDraw
  private iceFront?: IceFrontDraw
  /** The poppies on the banks, while a scene grows any. */
  poppies?: PoppyBed
  grove?: PalmGrove
  private moss?: MossCoat
  /** The deer, while a scene has any. */
  deer?: DeerHerd
  private redwoods?: RedwoodGrove
  /** The Christmas trees, while a scene has any. */
  christmas?: ChristmasTrees
  private branches?: BranchDraw
  private pond?: PondLayout
  private readonly views = new WeakMap<GPUTexture, GPUTextureView>()
  private lightGrid?: LightGrid
  private waterHistory?: WaterHistory
  private readonly unusedHistory: GPUBuffer
  private bindings?: ReturnType<Renderer['makeBindings']>
  private dyeAtlas?: DyeAtlas
  private masks?: CoverageMaps
  private readonly field: Field
  /** Where trees and mushrooms are rooted, and from the first palm on the same with palms clear of buildings. */
  private readonly rooted = new Float32Array(32 * 4)
  private roots = this.rooted
  private patchLayout: string | undefined
  private readonly automatic = new Float32Array(128)
  private fungusLine: number
  private stone: GPUBuffer
  private uploadQueue?: { vertices: Float32Array; cursor: number } | undefined
  private area: string
  private bareArea: string
  private bedArea: string
  private readonly bodyData = new Float32Array(MAX_BODIES * 12)
  private readonly bodies: GPUBuffer
  private shadow: GPUTexture
  private readonly noise: GPUTexture
  private readonly uniforms: GPUBuffer[]
  /** What water, objects and the camera meet: the land and any placed rock. */
  terrain: Terrain
  land: Terrain
  ground: Terrain
  private rockKey: string | undefined
  private stones: PlacedStones | undefined
  private cinematicStones = false
  private lipStones?: LipStones
  private bed: GPUBuffer
  private readonly bankLight = new BankLightmap()
  private floor?: GPUBuffer
  private readonly shared: GPUBindingResource[]
  private sunGroup?: GPUBindGroup
  private fanSun?: GPUBindGroup
  private treeSun?: GPUBindGroup
  private plainSun?: GPUBindGroup
  private architecture: LandscapeData['architecture']
  private readonly banks = [new BankView(false), new BankView(true)]
  /** What a window needs to look at this frame from another place. */
  private latest: Omit<WindowFrame, 'globals'> | undefined
  get sheetSize() {
    return this.latest?.mesh
  }
  private counts: number[]
  private hemp: LandscapeData['hemp']
  private bamboo: ReturnType<typeof bambooRun>
  private readonly optics = new OpticalClock()
  private readonly packets = new VideoMemory()
  private readonly returnLoop = new VideoMemory()
  private history: GPUTexture | undefined
  private historyProfile = 'Original'
  private historyPolarization = 0
  private sunMap: GPUTexture | undefined
  private rayField: GPUBuffer | undefined
  private images?: Targets
  private indices?: GPUBuffer
  private grid?: WaveGrid
  private patterns?: WetFilm
  private darkroom?: { grid: WaveGrid; clock: OpticalClock }
  private spheres: SpherePass | undefined
  private curtainProbe: LocalReflection | undefined
  private photoMirror: { batch: symbol; target: GPUTexture; time: number } | undefined
  private shadowKey = ''
  private stoneLight = ''
  private shadowTime = -Infinity
  private shadowWind = 0
  private shadowDrift = 0
  private fixedShadow?: { texture: GPUTexture; spans: number[] }
  private reset = false
  private previewVertices?: Float32Array
  private quality = -1
  private width = 0
  private height = 0
  private flooded = false
  /** The parts of the shaders that the mesh in `stone` is drawn with. Set only
   * together with that mesh, so that no other passes can draw it. */
  private own: ReturnType<typeof landParts>
  /** The sheet of water that the last frame drew. */
  private sheet: FallsLook = ''
  private stain = false
  private boil = false
  private readonly looks: Looks
  private relief?: Relief
  private videoEffects: VideoEffects | undefined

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
    private readonly assets = new RenderAssets(device, makePipelines(device, format)),
    private readonly miniature = false,
    staged = false,
    prepared?: LandscapeData,
  ) {
    settings = sceneFrame(settings)
    assets.retain()
    this.p = assets.pipelines
    this.looks = new Looks(assets.looks)
    this.lamp.coordinateSystem = WebGPUCoordinateSystem
    this.lamp.updateProjectionMatrix()

    this.field = new Field(device, assets.scans)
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
    this.fungusLine = automaticRoots(settings, this.terrain, this.automatic)
    this.rooted.set(this.automatic)
    if (staged) {
      this.stone = device.createBuffer({
        size: vertices.byteLength,
        usage: stoneUsage(),
      })
      this.uploadQueue = { vertices, cursor: 0 }
    } else this.stone = this.assets.upload(vertices, stoneUsage())
    this.unusedHistory = device.createBuffer({ size: 8, usage: GPUBufferUsage.STORAGE })
    this.bed = this.assets.upload(this.terrain.heights, GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST)
    this.bodies = device.createBuffer({
      size: this.bodyData.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
    })
    this.shadow = shadowMap(device, shadowSide(settings, miniature))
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
    this.uniforms = [0, 1].map(() =>
      device.createBuffer({
        size: this.frameData.byteLength,
        usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      }),
    )
    this.shared = [this.noise.createView(), linear, this.view(this.shadow), compare, { buffer: this.bodies }]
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
      if (compile === 'cut') return this.hint(s, false, 'cut')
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
    return this.p.gather(() => this.hint(s, passing, passing ? 'staged' : undefined), paced)
  }
  /** Compile one effect that a scene lacks, while another plays. Gives nothing
   * once the scene has them all. */
  compileAhead(s: Settings) {
    return this.p.lookAhead(() => {
      this.hint(s, false)
      this.warmSplash(s)
    })
  }
  // Compile the active geometry's optional attachments without requesting
  // assets, allocating maps, changing settings or waiting for the GPU.
  prepareWaterReveal(s: Settings) {
    if (!coverageUniforms(s)[0]) this.hint(s, false, undefined, 'zones')
  }
  /** Compile the wet rock before flooding is switched on. */
  prepareFlood(s: Settings) {
    const sends = coverageUniforms(s)
    return this.warmFlood(s, sends[0] ? !!sends[1] : undefined)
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
      () => this.hint(s, false, this.matches(s) ? undefined : 'cut'),
    )
  }
  private prepareStone(s: Settings) {
    const sends = coverageUniforms(s),
      shaped = sends[0] ? !!sends[1] : undefined,
      passes = this.landPasses(s, shaped)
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
    const sends = coverageUniforms(s),
      shaped = sends[0] ? !!sends[1] : undefined
    for (const pass of this.buildingPasses(s, shaped)) this.p.warm(pass, shaped)
  }
  /** What is missing to draw a building. Wet stone can take a moment longer, and until then it is dry. */
  private buildingPasses(s: Settings, shaped?: boolean) {
    return (['built', ...(floodActive(s) ? (['floodBuilt'] as const) : [])] as const).filter(pass =>
      this.p.missing(pass, shaped),
    )
  }
  private landPasses(s: Settings, shaped?: boolean) {
    const own = landParts(s),
      flooded = floodActive(s),
      passes: [LandPass, typeof own][] = [['rocks', own]]
    // The water knows no objects.
    passes.push([stainActive(s) ? 'stained pool' : 'pool', own.filter(part => part === 'lake')])
    if (flooded) passes.push(['floodRocks', own])
    if (s.hardFloor) passes.push(['floor', own])
    if (slides(s))
      for (const pass of ['slideStone', ...(flooded ? (['floodSlideStone'] as const) : [])] as const)
        passes.push([pass, own])
    // Plain land waits only for what a land with parts had in its place.
    return passes.filter(([pass, parts]) => parts.length || this.p.displaced(pass, shaped))
  }
  // Everything these settings draw, compiled beside the scene.
  private compile(s: Settings, shaped?: boolean) {
    return this.p.ready(() => {
      this.hint(s, false)
      // A mask on screen or a mix can ask for more than the settings do.
      if (shaped !== undefined) this.hint(s, false, undefined, shaped ? 'mask' : 'zones')
    })
  }
  private get hasArchitecture() {
    return this.architecture.start < this.architecture.end
  }
  /** Compile lava's fire before its slider first moves. */
  prepareFire(s: Settings) {
    const sends = coverageUniforms(s)
    return this.p.warmFire(sends[0] ? !!sends[1] : undefined)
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
    if (layout) this.hint(s, false, undefined, layout)
  }
  /** Compile what a first placed rock needs while Boulder is open, so adding
   * it does not hold up a frame. What is there already costs nothing. */
  prepareRocks(s: Settings) {
    if (rockBlocked(s)) return
    const rocks = s.rocks || writeRocks([{ shape: 'Round', material: 'Slate', turn: 0 }])
    // Live settings read through a prototype, which a spread would lose.
    this.hint(Object.assign(Object.create(s) as Settings, { rocks, rockSpray: s.rockSpray || 1 }), false)
  }
  /** Compile the falls that Stacks' button brings, while its window is open. */
  prepareSurges(s: Settings, patch: Partial<Settings>) {
    this.hint(Object.assign(Object.create(s) as Settings, patch), false)
  }
  get uploading() {
    return !!this.uploadQueue
  }
  // Spread a large vertex upload across the hold. A manual advance can still
  // flush the remaining bytes before drawing any triangles from this buffer.
  stageUpload(frames = 1) {
    const queued = this.uploadQueue
    if (!queued) return
    const { vertices, cursor } = queued
    const left = vertices.length - cursor
    const count = Math.min(left, Math.max(256 * 1024, Math.ceil(left / frames)))
    this.device.queue.writeBuffer(this.stone, cursor * 4, vertices, cursor, count)
    queued.cursor += count
    if (count === left) this.uploadQueue = undefined
  }
  /** An edited land on its way to the graphics card, beside the one on screen. */
  private coming: { area: string; land: LandscapeData; stone: GPUBuffer; cursor: number } | undefined
  /** Room for the next edited land, and how often nobody has asked for one since. */
  private spare: GPUBuffer | undefined
  private still = 0
  /** Send the next piece of a land that the worker has built. The one on screen
   * stays until syncTerrain asks for this one. Whether it can be drawn. */
  bring(s: Settings) {
    // A phone has no room for two.
    if (landscapes.compact || this.matches(s)) return true
    const area = fieldKey(s)
    this.still = 0
    if (this.coming?.area !== area) {
      this.dropComing()
      const land = landscapes.read(s),
        size = land.vertices.byteLength
      const fits = !!this.spare && size <= this.spare.size && this.spare.size <= 2 * size
      if (!fits) this.spare?.destroy()
      this.coming = {
        area,
        land,
        stone: fits ? this.spare! : this.device.createBuffer({ size, usage: stoneUsage() }),
        cursor: 0,
      }
      this.spare = undefined
    }
    const {
      land: { vertices },
      stone,
      cursor,
    } = this.coming
    if (cursor === vertices.length) return true
    const count = Math.min(vertices.length - cursor, Math.max(1024 * 1024, Math.ceil(vertices.length / 4)))
    this.device.queue.writeBuffer(stone, cursor * 4, vertices, cursor, count)
    this.coming.cursor += count
    return false
  }
  private dropComing() {
    if (!this.coming) return
    this.spare?.destroy()
    this.spare = this.coming.stone
    this.coming = undefined
  }
  /** The Christmas trees of a scene that waits for its turn grow a little in each frame. */
  growAhead(s: Settings) {
    if (!s.xmasTrees) return
    this.christmas ??= new ChristmasTrees(this.device, this.p.xmasFrame)
    this.christmas.ahead(s, this.ground, this.area)
  }
  private birdLevel(s: Settings, photo = false) {
    // Each silhouette on Low still has the articulated Hi-fi beak and flight
    // feathers. Keep the selected plumage for stills and the other two tiers.
    const compact = this.miniature || (!photo && s.quality === 'Low')
    return Math.min(compact ? 1 : 2, plumageLevels.indexOf(s.birdDetail))
  }
  // Start compiling while geometry is prepared. Keep mesh allocation
  // and grid changes confined to the actual incoming renderer.
  private hint(s: Settings, morph: boolean, target?: 'staged' | 'cut', edit?: 'zones' | 'mask') {
    s = sceneFrame(s)
    const { p } = this
    const sends = edit ? undefined : coverageUniforms(s)
    const shaped = edit ? edit === 'mask' : sends?.[0] ? !!sends[1] : undefined
    const prepare = (item: SceneProp) => p.warmProp(item, shaped)
    if (target === 'staged') this.assets.props.warm(s, this.birdLevel(s), prepare)
    else for (const prop of sceneProps) if (prop.instances(s) > 0) prepare(prop)
    if (hasTreeRoots(s)) prepare(treeRootProp)
    const falling = s.flow > 0 || s.worksEnabled || s.freeze > 0 || s.riverEnabled
    const look = sheetLook(s)
    // A send or mask edit keeps the current sheet and any incoming one.
    // Warming a plain fallback too would start a second, unused compilation.
    const looks = new Set<FallsLook>([look])
    if (!target && !edit) looks.add('')
    if (!target) looks.add(this.sheet)
    const own = landParts(s),
      lake = own.includes('lake'),
      plain = !own.length
    for (const pass of this.landPasses(s, shaped)) p.warmLand(...pass, shaped)
    if (shaped !== undefined) {
      for (const pipeline of [...(plain ? [p.rocks] : []), ...(lake ? [] : [p.pool]), p.scanned, p.sky])
        p.warmCoverage(pipeline, shaped)
      if (s.freeze < 100 && (s.spray || (s.maskScale && s.maskDrips))) p.warmCoverage(p.spray, shaped)
    }
    // During a manual cut the new bank may still be in the worker.
    const built = target === 'staged' ? this.hasArchitecture : hasBuildings(s)
    const flooded = floodActive(s)
    if (flooded) {
      if (plain) p.warm('floodRocks', shaped)
      p.warm('floodScanned', shaped)
    }
    if (built) p.warm(flooded ? 'floodBuilt' : 'built', shaped)
    if (s.hardFloor && plain) p.warm('floor', shaped)
    if (!edit && s.shadows) {
      p.warm('shadow')
      p.warm('scanShadow')
      if (s.foliage && s.hemp > 0 && s.hempForm !== 'Classic fans') p.warm('hempShadow')
      if (hasTreeRoots(s)) p.warm('treeShadow')
      if (s.poppies > 0) p.warm('poppyShadow')
      if (palmGrove(s)) p.warm('groveShadow')
      if (s.foliage && (hasBranches(s) || hasVines(s))) p.warm('vineShadow')
      if (s.deer) for (const key of ['deerShadow', 'deerHeadShadow'] as const) p.warm(key)
    }
    if (s.poppies > 0) p.warm('poppies', shaped)
    if (palmGrove(s)) p.warm('grove', shaped)
    if (s.foliage && (hasBranches(s) || hasVines(s)))
      for (const key of ['vines', 'vineLee'] as const) p.warm(key, shaped)
    if (mossGrows(s) || lichenGrows(s)) {
      p.warmMossWork(strandsGrow(s))
      if (strandsGrow(s)) p.warm('mossStrands', shaped)
      for (const plant of coatPlants(s))
        for (const support of coatSupports(s)) p.warm(`${plant}${support}`, shaped)
    }
    if (s.deer)
      for (const key of ['deer', 'deerHead', 'deerHair', 'deerFur', 'deerGround'] as const)
        p.warm(key, shaped)
    if (redwoodsGrow(s) && !p.lookingAhead) {
      const giant = s.redwoodKind === 'Giant sequoia',
        shadows = !edit && s.shadows,
        done = p.warmRedwoods(giant, shadows, shaped)
      this.looks.prepare(giant ? 'sequoias' : 'redwoods', ` ${shaped}`, done)
      if (shadows) this.looks.prepare('redwood shadows', ` ${shaped}`, done)
    }
    if (s.xmasTrees) p.warmXmas(!edit && s.shadows, shaped)
    if (s.orbCount >= 0.5) for (const key of ['sphere', 'drips'] as const) p.warm(key, shaped)
    if ((!this.miniature && s.orbCount >= 0.5 && s.orbLocal > 0) || localSheet(s, this.miniature, falling)) {
      p.warm('probePool')
      p.warmOwn('reflection', inTurn => LocalReflection.warm(this.device, inTurn))
    }
    if (!edit && (s.contactShade || s.localContrast || (s.bloomReach && s.bloom)))
      p.warmOwn('relief', inTurn => Relief.warm(this.device, inTurn))
    if (s.dyeEnabled && s.riverEnabled) p.warmOwn('dye', inTurn => warmDye(this.device, inTurn))
    if (s.freeze > 0) p.warm('ice', shaped)
    if (hasIceCone(s)) {
      for (const key of ['icicles', 'iceGround', 'iceShell'] as const) p.warm(key, shaped)
      if (!edit && s.shadows)
        for (const key of ['icicleShadow', 'iceGroundShadow', 'iceShellShadow'] as const) p.warm(key)
    }
    if (hasIceFront(s)) for (const key of frontPasses) p.warm(key, shaped)
    if (s.barrelCount > 0) p.warm('barrels', shaped)
    if (s.outfallCount > 0) p.warm('outfalls', shaped)
    if (s.shardCount > 0) {
      p.warm('shards', shaped)
      if (s.shardGlow > 0) p.warm('shardGlow', shaped)
    }
    if (s.oreForge) {
      p.warm('forgePour', shaped)
      p.warm('forgeSparks', shaped)
    }
    if (s.fire) {
      p.warm('logs', shaped)
      p.warm('flame', shaped)
      p.warm('plume', shaped)
    }
    if (boiling(s).heat) {
      p.warm('bubble', shaped)
      p.warm('vapor', shaped)
    }
    if (lavaBurning(s)) void p.warmFire(shaped)
    if (moteBatches(s).length) p.warm('motes', shaped)
    if (s.lightning && s.boltType !== 'Sheet') p.warm('bolt', shaped)
    if ((s.weather !== 'Clear' && s.rain) || (s.foliage && s.leafFall)) p.warm('weather', shaped)
    if (!this.miniature && rainOnWater(s)) p.warm('rainContacts', shaped)
    if (rocksPlaced(s)) p.warm(flooded ? 'floodPlacedStone' : 'placedStone', shaped)
    if (slides(s)) {
      // Like the falls and their spray, these are there before a dial leaves 0.
      if (plain)
        for (const key of ['slideStone', ...(flooded ? (['floodSlideStone'] as const) : [])] as const)
          p.warm(key, shaped)
      for (const key of ['slideSheet', 'slideOver', 'slideSpray'] as const) p.warm(key, shaped)
      if (photographic(s) && mistActive(s) && !this.miniature) p.warm('mistSlideSpray', shaped)
    }
    // Placed rocks are drawn with their water even before any comes down.
    const rock = this.rockIn(s, falling)
    const misty = falling && photographic(s) && mistActive(s) && !this.miniature && shareOf(s, 'Water') > 0
    const stain = stainActive(s)
    // The sheet of the falls is there before Flow leaves 0.
    if (stain) p.warmStained(looks, rock, photographic(s), slides(s), lake, shaped)
    const boil = boils(s)
    if (boil) p.warmBoiling(looks, rock, photographic(s) && shareOf(s, 'Water') > 0, stain, shaped)
    // A scene that opens with a stain or with boiling falls has no use for the passes without.
    const sheets = target && (stain || boil) ? new Set<FallsLook>() : looks
    const glisten = falling && photographic(s) && shareOf(s, 'Water') > 0
    if (p.plain) {
      // A stained surface or a different bank already has its own full
      // program. Warm only the opening passes this scene can still draw.
      const details = openingDetails(s)
      details.rocks &&= plain
      details.pool &&= !lake && !(target && stain)
      details.curtain &&= sheets.has('')
      details.glisten &&= sheets.has('') && glisten
      details.realCurtain &&= sheets.has('Real')
      details.realGlisten &&= sheets.has('Real') && glisten
      p.warmDetails(details, shaped)
    }
    for (const sheet of sheets) p.warm(fallsPass('Curtain', 'clear', sheet), shaped)
    if (rock !== 'clear') {
      for (const sheet of sheets) p.warm(fallsPass('Curtain', rock, sheet), shaped)
      if (rock === 'parted') {
        p.warm('rockWater', shaped)
        p.warm('rockSheet', shaped)
        p.warm('rockSplash', shaped)
        if (misty) p.warm('mistRockSplash', shaped)
      }
      p.warm(`${rock}Spray`, shaped)
    }
    if (photographic(s)) {
      if (glisten)
        for (const sheet of sheets) {
          p.warm(fallsPass('Glisten', 'clear', sheet), shaped)
          if (rock !== 'clear') p.warm(fallsPass('Glisten', rock, sheet), shaped)
        }
      if (misty) p.warmMist(rock, false, shaped)
      if (!this.miniature && s.quality !== 'Low' && s.foliage && s.foliageFilter > 0)
        for (const edges of ['leafEdges', 'poolLeaves'] as const) p.warm(edges, shaped)
    }
    if (boil) p.warmMist(rock, true, shaped)
    if (!this.miniature && s.region === 'Bamboo grove' && softBamboo(s))
      for (const edges of ['bambooRim', 'bambooWisp'] as const) p.warm(edges, shaped)
    if (s.sunColumns) {
      p.warm('reflectedColumns')
      p.warm('addColumns')
    }
    if (edit) return
    if (s.rayFocus) {
      p.warmRayGrid()
      p.warm('rayLight')
    }
    if (s.bloom || (s.halation && !s.filmBypass && s.filmWet)) {
      p.warm('highlights')
      p.warm('horizontalGlow')
    }
    if (s.shutter) p.warm('shutter')
    if (s.patternMix) p.warmOwn('wet patterns', inTurn => warmPatterns(this.device, inTurn))
    const filtered = displayActive(s) || rackActive(s) || bashActive(s),
      passedOn = morph || videoEffectsActive(s)
    if (bashActive(s)) p.warm('dataBus')
    if (rackActive(s)) p.warm('rack')
    if (riftActive(s)) p.warm('rescan')
    if (filtered) p.warm(passedOn ? 'displayHDR' : 'display')
    if (drawingLooks.some(mode => mode === s.look)) p.warmDrawing(passedOn || filtered ? FLOAT : p.format)
    else if (passedOn || filtered) p.warm('extended')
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
    this.hint(s, morph, 'staged')
    this.waves(detail.indexOf(s.quality))
  }
  compositeTarget(w: number, h: number, budget: number, exact = false) {
    const [width, height] = exact ? ([w, h] as const) : incomingDimensions(w, h, budget)
    return this.device.createTexture({
      size: [width, height],
      format: FLOAT,
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
    })
  }
  private group(layout: GPUBindGroupLayout, resources: GPUBindingResource[]) {
    return this.device.createBindGroup({
      layout,
      entries: resources.map((resource, binding) => ({ resource, binding })),
    })
  }
  private view(texture: GPUTexture) {
    let view = this.views.get(texture)
    if (!view) {
      view = texture.createView()
      this.views.set(texture, view)
    }
    return view
  }
  // Resizing replaces the targets, streaming swaps the atlas view, and a
  // transition changes the destination. Within each set, waves ping-pong
  // between two buffers while all other resources keep their identities.
  private makeBindings(
    rt: Targets,
    atlas: GPUTextureView,
    destination: GPUTexture,
    galaxy: GPUTextureView,
    world?: GPUTexture,
  ) {
    const { p } = this
    const opaque = this.view(rt.opaque),
      depth = this.view(rt.depth)
    const color = this.view(rt.color),
      glow = this.view(rt.glow),
      incoming = this.view(destination)
    const history = this.history,
      sunMap = this.sunMap
    const trails = history ? this.view(history) : glow
    const patterns = this.patterns
    const masks = this.masks
    const dry = masks ? this.view(masks.dry) : galaxy
    const wet = masks ? this.view(masks.wet) : galaxy
    const matte = masks?.matte ? this.view(masks.matte) : galaxy
    const dye = this.dyeAtlas?.view ?? galaxy
    // A reflection toggle, mask or transition can rebind the scene
    // without changing the source views or the six sky attachments.
    const reuseSky: boolean =
      this.bindings?.rt.radiance === rt.radiance &&
      this.bindings.atlas === atlas &&
      this.bindings.galaxy === galaxy
    const levels: GPUTextureView[] = reuseSky
      ? this.bindings!.levels
      : Array.from({ length: rt.radiance.mipLevelCount }, (_, baseMipLevel) =>
          rt.radiance.createView({ baseMipLevel, mipLevelCount: 1 }),
        )
    const camera = [
      { binding: 0, resource: { buffer: this.uniforms[0]! } },
      { binding: 1, resource: this.shared[0]! },
      { binding: 2, resource: this.shared[1]! },
    ]
    const postView = (index: number) =>
      this.device.createBindGroup({
        layout: p.postFrame,
        entries: [
          { binding: 0, resource: { buffer: this.uniforms[index]! } },
          ...camera.slice(1),
          { binding: 3, resource: this.shared[2]! },
          { binding: 4, resource: this.shared[3]! },
          { binding: 9, resource: this.view(rt.radiance) },
          { binding: 10, resource: world ? this.view(world) : galaxy },
        ],
      })
    const skyKey: string = reuseSky ? this.bindings!.skyKey : ''
    const panorama: GPUBindGroup = reuseSky
      ? this.bindings!.panorama
      : this.device.createBindGroup({
          layout: p.panorama,
          entries: [{ binding: 8, resource: galaxy }],
        })
    const skyInputs: GPUBindGroup[] = reuseSky
      ? this.bindings!.skyInputs
      : levels.map((_, i) =>
          this.device.createBindGroup({
            layout: p.skyFrame,
            entries: [
              ...camera,
              { binding: 7, resource: atlas },
              // Never sample the attachment. Capture binds a spare 2D
              // view, subsequent levels use only mip i-1.
              { binding: 9, resource: levels[i - 1] ?? galaxy },
            ],
          }),
        )
    const waves = new Map<
      GPUBuffer,
      {
        globals: GPUBindGroup[]
        bindView: (uniform: GPUBuffer) => GPUBindGroup
        bindShaded: WindowFrame['bind']
        water: (cube: GPUTextureView) => GPUBindGroup
        poolFrame: GPUBindGroup
        probeInputs: GPUBindGroup
        rayInput: GPUBindGroup | undefined
      }
    >()
    return {
      rt,
      levels,
      skyKey,
      skyInputs,
      panorama,
      spray: this.mist?.sunlight,
      frozen: undefined as { batch: symbol; time: number; waves: GPUBuffer; mask: number } | undefined,
      // Neither pass needs the wave buffer. Reuse even when it flips.
      post: postView(0),
      mirrorPost: postView(1),
      columnDepth: this.group(p.poolCover, [opaque, this.view(rt.mirrorZ)]),
      columnLayer: this.group(p.poolCover, [glow, this.view(rt.mirrorZ)]),
      atlas,
      galaxy,
      destination,
      world,
      patterns,
      dye,
      masks,
      history,
      sunMap,
      rayView: sunMap
        ? this.device.createBindGroup({
            layout: p.rayGrid.getBindGroupLayout(0),
            entries: [...camera, { binding: 13, resource: { buffer: this.contact } }],
          })
        : undefined,
      rays: sunMap
        ? this.device.createBindGroup({
            layout: p.rays,
            entries: [
              { binding: 0, resource: { buffer: this.rayField! } },
              { binding: 5, resource: { buffer: this.bed } },
            ],
          })
        : undefined,
      shutter: history
        ? this.group(p.finish, [color, depth, glow, trails, glow, dry, wet, matte])
        : undefined,
      scan:
        this.shadow.width > 1
          ? this.device.createBindGroup({
              layout: p.scanShadow.getBindGroupLayout(0),
              entries: [
                { binding: 0, resource: { buffer: this.uniforms[0]! } },
                { binding: 2, resource: this.shared[1]! },
                { binding: 7, resource: atlas },
              ],
            })
          : undefined,
      lens: this.group(p.lens, [opaque]),
      poolCover: this.group(p.poolCover, [opaque, depth]),
      // A camera rendering the reflection must never read the target it fills.
      curtain: this.group(p.curtainInputs, [color, this.assets.fallbackCube, this.assets.fallbackDepth]),
      reflections: new WeakMap<GPUTextureView, GPUBindGroup>(),
      traced: new WeakMap<GPUTextureView, GPUBindGroup>(),
      horizontalGlow: this.group(p.lens, [glow]),
      verticalGlow: this.group(p.poolCover, [
        rt.horizontalGlow ? this.view(rt.horizontalGlow) : color,
        depth,
      ]),
      bright: this.device.createBindGroup({
        layout: p.bright,
        entries: [
          { binding: 0, resource: color },
          { binding: 5, resource: dry },
          { binding: 6, resource: wet },
          { binding: 7, resource: matte },
        ],
      }),
      processor: (fromColor: boolean, memory?: GPUTexture) =>
        this.group(p.finish, [
          fromColor ? color : opaque,
          depth,
          glow,
          incoming,
          memory ? this.view(memory) : glow,
          dry,
          wet,
          matte,
        ]),
      finish: this.group(p.finish, [color, depth, glow, incoming, trails, dry, wet, matte]),
      display: this.group(p.finish, [opaque, depth, glow, incoming, trails, dry, wet, matte]),
      forGrid: (buffer: GPUBuffer) => {
        let groups = waves.get(buffer)
        if (!groups) {
          const resources = (uniform: GPUBuffer, shade?: GPUTextureView): GPUBindingResource[] => [
            { buffer: uniform },
            ...this.shared.map((own, i) => (i === 2 ? (shade ?? own) : own)),
            { buffer },
            atlas,
            galaxy,
            this.view(rt.radiance),
            world ? this.view(world) : galaxy,
            patterns?.view ?? galaxy,
            dye,
            { buffer: this.contact },
            this.view(this.bankLight.texture ?? this.noise),
            { buffer: this.mist?.sunlight ?? this.bed },
          ]
          const bindShaded = (uniform: GPUBuffer, shade?: GPUTextureView) =>
            this.device.createBindGroup({
              layout: p.globals,
              entries: resources(uniform, shade)
                .map((resource, binding) => ({ resource, binding }))
                .filter(({ binding }) => binding !== 8),
            })
          // Callers map lists of cameras with this one, so it takes nothing but the camera.
          const bindView = (uniform: GPUBuffer) => bindShaded(uniform)
          let pool:
            | { cube: GPUTextureView; grid: GPUBuffer; memory: GPUBuffer; group: GPUBindGroup }
            | undefined
          groups = {
            bindView,
            bindShaded,
            globals: this.uniforms.map(bindView),
            poolFrame: this.device.createBindGroup({
              layout: p.poolFrame,
              entries: resources(this.uniforms[0]!)
                .map((resource, binding) => ({ binding, resource }))
                .filter(poolFrameBinding),
            }),
            probeInputs: this.device.createBindGroup({
              layout: p.probeInputs,
              entries: [
                { binding: 0, resource: { buffer } },
                { binding: 2, resource: depth },
                { binding: 5, resource: { buffer: this.bed } },
              ],
            }),
            water: cube => {
              const grid = this.lightGrid?.cells ?? this.bed
              const memory = this.waterHistory?.buffer ?? this.unusedHistory
              if (pool?.cube === cube && pool.grid === grid && pool.memory === memory) return pool.group
              const group = this.group(p.water, [
                { buffer },
                opaque,
                depth,
                this.view(rt.mirror),
                sunMap ? this.view(sunMap) : glow,
                { buffer: this.bed },
                this.view(rt.mirrorZ),
                { buffer: grid },
                { buffer: memory },
                cube,
              ])
              pool = { cube, grid, memory, group }
              return group
            },
            rayInput: sunMap
              ? this.device.createBindGroup({
                  layout: p.rayGrid.getBindGroupLayout(1),
                  entries: [
                    { binding: 0, resource: { buffer } },
                    { binding: 10, resource: { buffer: this.rayField! } },
                  ],
                })
              : undefined,
          }
          waves.set(buffer, groups)
        }
        return groups
      },
    }
  }
  /** What the falls touch: a hard floor, the rock they run down, or rock in their way. */
  private get contact() {
    return this.floor ?? (this.slideKey ? this.slide!.table : (this.rockSpray?.buffer ?? this.bed))
  }
  private releaseFixedShadow() {
    if (this.fixedShadow) this.assets.releaseDepth()
    delete this.fixedShadow
    this.stoneLight = ''
  }
  clear() {
    this.reset = true
    this.iceCone?.restart()
    this.videoEffects?.forget()
    this.returnLoop.destroy()
    this.packets.destroy()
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
  /** What the sun sees plants and deer with. */
  private get plantSun() {
    this.plainSun ??= this.group(this.p.sunFrame, [
      { buffer: this.uniforms[0]! },
      this.shared[0]!,
      this.shared[1]!,
    ])
    return this.plainSun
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
          bindSun: camera => this.group(p.sunFrame, [{ buffer: camera }, this.shared[0]!, this.shared[1]!]),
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
      screen.paint(
        this.device,
        { ...frame, stone: p.placedStone, bank: this.assets.bankPasses[0]!, coat },
        force,
      )
  }
  /** What a window needs to grow moss and lichen on a stone of its own. Every
   * pass gets ready as the window opens, so that no kind has to wait for it. */
  private windowCoat(s: Settings): MossFrame['coat'] {
    const { device, p, moss: scene, shared } = this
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
            shared[0]!,
            shared[1]!,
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
    const planting =
      redwoodsGrow(s) && (!this.redwoods || this.redwoods.sequoia !== sequoia || this.redwoods.growing)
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
    return !!this.looks.pending
  }
  /** Show the hourglass while the scene builds. Compiling a spare
   * species for a window in the background need not change the pointer. */
  get building() {
    return !!(
      this.treeRoots?.growing ||
      this.moss?.growing ||
      this.deer?.building ||
      this.redwoods?.growing ||
      (this.christmas?.any && this.christmas.growing) ||
      this.looks.building
    )
  }
  get growing() {
    return this.building || !!this.looks.pending
  }
  /** The uniforms and wave grid still hold the frame that was just drawn. */
  paintPool(screen: PoolMonitor, force = false) {
    if (this.grid && this.capturedSky.revision)
      screen.paint(
        this.device,
        { frame: this.uniforms[0]!, water: this.grid.current, code: poolViewCode },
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
    this.masks?.destroy()
    this.dyeAtlas?.destroy()
    this.timer?.dispose()
    this.probe?.destroy()
    this.colorScope?.destroy()
    this.spheres?.destroy()
    this.curtainProbe?.destroy()
    this.packets.destroy()
    this.returnLoop.destroy()
    this.history?.destroy()
    this.bankLight.destroy()
    this.floor?.destroy()
    this.rockSpray?.destroy()
    this.slide?.destroy()
    this.fireMap?.destroy()
    this.noAir?.destroy()
    this.mist?.destroy()
    this.releaseWaterLight()
    this.unusedHistory.destroy()
    this.treeRoots?.destroy()
    this.iceCone?.destroy()
    this.iceFront?.destroy()
    this.poppies?.destroy()
    this.branches?.destroy()
    this.grove?.destroy()
    this.moss?.destroy()
    this.deer?.destroy()
    this.redwoods?.destroy()
    this.christmas?.destroy()
    this.sunMap?.destroy()
    this.rayField?.destroy()
    this.releaseFixedShadow()
    this.assets.release()
    this.field.destroy()
    this.stones?.destroy()
    this.lipStones?.destroy()
    this.grid?.destroy()
    this.patterns?.destroy()
    this.relief?.destroy()
    this.videoEffects?.destroy()
    this.darkroom?.grid.destroy()
    delete this.darkroom
    this.dropComing()
    this.spare?.destroy()
    for (const item of [
      this.stone,
      this.bodies,
      this.bed,
      this.shadow,

      ...this.uniforms,
      ...Object.values(this.images ?? {}),
    ])
      item.destroy()
  }
  private releaseWaterLight() {
    this.lightGrid?.destroy()
    delete this.lightGrid
    this.waterHistory?.buffer.destroy()
    delete this.waterHistory
  }
  releaseTargets() {
    this.releaseWaterLight()
    this.returnLoop.destroy()
    this.packets.destroy()
    this.relief?.release()
    this.videoEffects?.rest()
    this.releaseFixedShadow()
    this.dyeAtlas?.destroy()
    delete this.dyeAtlas
    this.masks?.destroy()
    delete this.masks
    this.darkroom?.grid.destroy()
    delete this.darkroom
    this.photoMirror = undefined
    for (const texture of Object.values(this.images ?? {})) texture.destroy()
    delete this.images
    delete this.bindings
    this.width = this.height = 0
  }
  // The retiring partner drew at display size. Reuse those transient
  // attachments for the first full frame. History, waves and shadows stay
  // with their own scene. setup still checks size and quality on every draw.
  /** The picture that a strobe holds and the copies of a feedback go on through
   * a blend, whichever of its two worlds draws them. */
  takeVideoEffects(previous: Renderer) {
    if (this.videoEffects?.busy || !previous.videoEffects?.busy) return
    ;[this.videoEffects, previous.videoEffects] = [previous.videoEffects, this.videoEffects]
    this.videoEffects.resume()
  }
  takeTargets(previous: Renderer) {
    if (!previous.images || previous.width * previous.height <= this.width * this.height) return
    for (const texture of Object.values(this.images ?? {})) texture.destroy()
    this.images = previous.images
    delete previous.images
    delete previous.bindings
    this.width = previous.width
    this.height = previous.height
    this.quality = previous.quality
  }
  private waves(q: number) {
    const n = [128, 256, 512][q]!
    if (n !== this.grid?.n) {
      this.grid?.destroy()
      this.grid = new WaveGrid(this.device, n, this.bed)
      this.indices = this.assets.grid(n)
    }
  }
  private setup(w: number, h: number, q: number, reflect: boolean, photo: boolean, rayScale: number) {
    // A print can use denser geometry but must keep the exact live wave buffers.
    if (!photo || !this.grid) this.waves(q)
    // Ultra reflects at full size. The viewer can choose half, except in a photo.
    const full = q === 2 && (photo || !this.assets.halfReflections)
    const div = Math.max(q === 0 ? 3 : full ? 1 : 2, Math.max(w, h) / 3840)
    const mw = reflect ? Math.ceil((w * rayScale) / div) : 1
    const mh = reflect ? Math.ceil((h * rayScale) / div) : 1
    if (!this.images || w !== this.width || h !== this.height || q !== this.quality) {
      for (const tex of Object.values(this.images ?? {})) tex.destroy()
      this.images = targets(this.device, w, h, q, mw, mh)
      this.width = w
      this.height = h
      this.quality = q
    } else if (this.images.mirror.width !== mw || this.images.mirror.height !== mh) {
      // An inactive mirror still needs a binding. A black texel also
      // prevents residual highlights from a previous world or setting.
      this.images.mirror.destroy()
      this.images.mirrorZ.destroy()
      this.images = { ...this.images, ...reflections(this.device, mw, mh) }
    }
  }

  // displace() collapses each hidden fan to one point. Skip only
  // those whole runs. Keep firstVertex and wire coordinates intact for
  // visible plants, trailing vines and the separately shaded buildings.
  private bankVertices(pass: GPURenderPassEncoder, limit: number, density: number, start = 0) {
    if (density < 1) {
      for (const fan of this.hemp) {
        if (fan.first >= limit) break
        if (fan.threshold < density) continue
        if (fan.first > start) pass.draw(fan.first - start, 1, start)
        start = fan.end
      }
    }
    if (start < limit) pass.draw(limit - start, 1, start)
  }
  // Blend the soft edges of the bamboo over what is already in the picture.
  private drawBamboo(pass: GPURenderPassEncoder, variant: Variant) {
    const [first, count] = this.bamboo
    // From the start of the grove each culm face starts on a six-vertex boundary.
    pass.setVertexBuffer(0, this.stone, 32 * first, 32 * count)
    pass.setBindGroup(1, this.assets.bankPasses[0]!)
    for (const edges of [this.p.bambooRim, this.p.bambooWisp]) {
      pass.setPipeline(variant(edges))
      pass.draw(count)
    }
  }
  private drawGaps(pass: GPURenderPassEncoder, hidden?: readonly number[]) {
    let first = 0
    if (hidden) {
      for (let i = 0; i < hidden.length; i += 2) {
        const stop = hidden[i]!
        if (first < stop) pass.draw(stop - first, 1, first)
        first = hidden[i + 1]!
      }
    }
    return first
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
    pass.setBindGroup(1, this.assets.bankPasses[+depthOnly]!)
    const first = this.drawGaps(pass, hidden)
    if (start === end) this.bankVertices(pass, limit, density, first)
    else {
      if (first < start) pass.draw(start - first, 1, first)
      if (limit > end) this.bankVertices(pass, limit, density, end)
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
    // Nobody has edited the ground for about a second.
    if ((this.coming || this.spare) && ++this.still > 120) {
      this.dropComing()
      this.spare?.destroy()
      this.spare = undefined
    }
    if (
      area !== (s.foliage ? this.area : this.bareArea) &&
      (prepared || !(this.keepsLand && this.carries(s)))
    ) {
      this.uploadQueue = undefined
      const { coming } = this
      const brought =
        !prepared && coming?.area === area && coming.cursor === coming.land.vertices.length
          ? coming
          : undefined
      const { vertices, solidCount, withoutHemp, hemp, terrain, field, architecture } =
        prepared ?? brought?.land ?? landscapes.read(s, this.miniature, this.previewVertices)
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
      this.fungusLine = automaticRoots(s, this.terrain, this.automatic)
      this.rooted.set(this.automatic)
      this.patchLayout = undefined
      this.roots = this.rooted
      // Queue writes follow previously submitted draws. Old tail vertices
      // are never addressed, and a much smaller scene releases excess space.
      if (brought) {
        this.coming = undefined
        this.spare = this.stone
        this.stone = brought.stone
      } else if (vertices.byteLength <= this.stone.size && this.stone.size <= 2 * vertices.byteLength) {
        this.device.queue.writeBuffer(this.stone, 0, vertices)
      } else {
        this.stone.destroy()
        this.stone = this.assets.upload(vertices, stoneUsage())
      }
      this.shadowKey = ''
      this.releaseFixedShadow()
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

  // The rock the falls run down. Its water waits for the frame, see render.
  private raiseSlide(s: Settings) {
    const key = slideShape(s),
      before = this.slideKey ?? ''
    if (key === before) return
    this.slideKey = key
    if (!key !== !before) delete this.bindings
    if (key) {
      if (this.slide) this.slide.shape(s)
      else this.slide = new RockSlide(this.device, s)
    }
    this.ground = this.terrain = key ? this.slide!.ground(this.land) : this.land
    // Palms that its rock covers step aside, and come back when it goes.
    this.roots = this.rooted
    this.rockKey = undefined
    this.device.queue.writeBuffer(this.bed, 0, this.terrain.heights)
    this.shadowKey = ''
    this.releaseFixedShadow()
  }

  // A few milliseconds for each move, once a frame. The banks, their plants
  // and the waves already in the pool stay as they are.
  private placeRocks(s: Settings) {
    const poses = seatRocks(s),
      key = seatKey(poses)
    if (key === this.rockKey) return
    this.rockKey = key
    if (!key && !this.stones?.any) return
    const placed = key ? placeRocks(poses, this.ground) : undefined
    this.terrain = placed?.terrain ?? this.ground
    if (placed) this.stones ??= new PlacedStones(this.device)
    this.stones?.place(placed?.shapes ?? [], placed?.instances ?? new Float32Array())
    this.device.queue.writeBuffer(this.bed, 0, this.terrain.heights)
    this.shadowKey = ''
    this.releaseFixedShadow()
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
    const q = detail.indexOf(s.quality)
    const { device, p } = this
    const w = layer?.source ? layer.width : output.width,
      h = layer?.source ? layer.height : output.height
    this.syncTerrain(s, sim, undefined, true)
    if (s.bankLightmap && s.ambient && this.bankLight.update(device, this.terrain)) delete this.bindings
    // Upload one shared contact field before drawing the opaque floor,
    // film, spray and objects. A paused edit has no integration step.
    const floor = sim.syncFloor(s)
    if (!!floor !== !!this.floor) {
      delete this.bindings
      if (floor)
        this.floor = device.createBuffer({
          label: 'Floor elevation, water depth and momentum',
          size: floor.cells.byteLength,
          usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST,
        })
      else {
        this.floor?.destroy()
        delete this.floor
      }
    }
    if (floor) device.queue.writeBuffer(this.floor!, 0, floor.displayField())
    this.stageUpload()
    const film = camera.film
    // The photograph has a separate, frozen sampling sequence. The two
    // live cameras share the device preference, never a history buffer.
    const rays = film?.plan.pathTracing ? 4 + (film.offset.pathSample ?? 0) : s.trace ? this.rayLevel : 0
    // Bypass the emulsion at constant camera gain. Independent bloom,
    // light shafts and lamp mist may still need the same highlight pass.
    // Fold the dry signal into the film coefficients, keeping the legacy
    // contrast pivot at .44 and unity wet settings bit-identical. This is
    // affine in stock colour, so it needs no second camera or render pass.
    const filmWet = s.filmBypass ? 0 : s.filmWet / 100
    const printContrast = filmWet === 1 ? s.contrast : 1 + (s.contrast - 1) * filmWet
    const stockAmount = filmWet === 1 ? s.filmMix : (s.filmMix * s.contrast * filmWet) / printContrast
    const halation = s.halation * filmWet
    const inspecting = film ? undefined : this.gradePreview
    camera.inspectingMask = !!inspecting && inspecting.kind !== 'original'
    // Magma, mud and blood retain an intrinsic reflection in poolFS.
    const needsReflection =
      shareOf(s, 'Blood') > 0 ||
      (s.model === 'Physical' && (s.reflection > 0 || shareOf(s, 'Magma') > 0 || shareOf(s, 'Mud') > 0))
    // On a small Low view, tracing against the depth already on screen
    // saves a second landscape pass. Keep the reflected camera where
    // off-screen content dominates or the water plane is deformed.
    const compactReflection =
      needsReflection &&
      q === 0 &&
      Math.max(w, h) <= 960 &&
      !film &&
      !rays &&
      !boils(s) &&
      s.space === 'Gorge' &&
      s.model === 'Physical' &&
      !shareOf(s, 'Liquid metal')
    // The screen depth contains the background but not the suspended forms
    // drawn later. Render just their undersides into the small mirror.
    const formsOnly = compactReflection && !this.miniature && s.orbCount >= 0.5
    const reflect = needsReflection && (!compactReflection || formsOnly)
    this.setup(w, h, q, reflect, !!film, s.trace && !film ? this.rayScale : 1)
    const sends = coverageUniforms(s, layer?.source || (!!inspecting && inspecting.kind !== 'original'))
    const shaped = sends[0] ? !!sends[1] : undefined
    const wait = !!film || this.assets.finishTrees
    const shows = (look: Look, on: boolean, kind = '', compile = () => this.compile(s, shaped)) =>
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
      pass.setBindGroup(1, this.assets.bankPasses[0]!)
      slide.drawStone(pass, variant(p.bank(dry ? 'slideStone' : 'floodSlideStone', this.own)))
    }
    // Reuse the existing fractional spray and sheet attachments. No
    // duplicate material pass, and no extra targets for ordinary morphs.
    const wetReveal = !!mix?.shape.waterReveal && Math.abs(mix.progress) > 0 && Math.abs(mix.progress) < 1
    const digital = bashActive(s),
      analog = rackActive(s)
    const coverage = sends[0] || wetReveal || (analog && Math.round(s.rackWire) === 6)
    if (
      this.masks &&
      (!coverage || this.masks.width !== w || this.masks.height !== h || !!this.masks.matte !== !!sends[1])
    ) {
      this.masks.destroy()
      delete this.masks
    }
    if (coverage) this.masks ??= new CoverageMaps(device, w, h, !!sends[1])
    const masks = this.masks
    const maskPreview = inspecting && inspecting.kind !== 'original'
    const scatter = !maskPreview && (s.bloom || halation)
    if (scatter && !this.images!.horizontalGlow) {
      const { width, height } = this.images!.glow
      const horizontalGlow = device.createTexture({
        label: 'Horizontal bloom',
        format: FLOAT,
        size: [width, height],
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
      this.images = { ...this.images!, horizontalGlow }
    }
    const rt = this.images!
    const motion = film?.offset.motion
    const live = this.grid!
    if (motion && !this.darkroom) {
      this.darkroom = { grid: new WaveGrid(this.device, live.n, this.bed), clock: this.optics.fork() }
    }
    const darkroom = motion ? this.darkroom : undefined
    const grid = darkroom?.grid ?? live
    if (!film && this.history && (!s.shutter || this.history.width !== w || this.history.height !== h)) {
      this.history.destroy()
      this.history = undefined
    }
    if (!film && !layer?.source && s.shutter && !this.history) {
      this.history = device.createTexture({
        label: 'Exposure history',
        size: [w, h],
        format: FLOAT,
        usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
      })
    }
    const recording = !film && !inspecting && !layer?.source
    const packetReady =
      recording && this.packets.prepare(device, w, h, sim.time, digital && !!(s.bashHold || s.bashMosh))
    const returnReady =
      recording &&
      this.returnLoop.prepare(
        device,
        w,
        h,
        sim.time,
        analog && !s.rackLoopOff && !!s.rackReturn,
        s.rackFreeze,
      )
    const sunSide = shadowSide(s, this.miniature)
    if (this.shadow.width !== sunSide) {
      this.releaseFixedShadow()
      this.shadow.destroy()
      this.shadow = shadowMap(device, sunSide)
      this.shared[2] = this.view(this.shadow) // global binding 3
      this.shadowKey = ''
      delete this.bindings
    }
    const side = grid.n * 2
    if (this.sunMap && (!s.rayFocus || this.sunMap.width !== side)) {
      this.sunMap.destroy()
      this.sunMap = undefined
      this.rayField?.destroy()
      this.rayField = undefined
    }
    if (s.rayFocus && !this.sunMap) {
      this.rayField = device.createBuffer({
        label: 'Refracting surface',
        size: (grid.n + 1) ** 2 * 16,
        usage: GPUBufferUsage.STORAGE,
      })
      this.sunMap = device.createTexture({
        label: 'Refracted sunlight',
        size: [side, side],
        format: FLOAT,
        usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
      })
    }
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
    const exposureStep = dt
    camera.pictureTime = sim.time + exposureStep
    const optics = clock.tick(camera.pictureTime, s)
    if (!film && !inspecting && s.shutter && !layer?.source) {
      // The shutter retains unwarped scene light. A change of objective
      // or pool polarization invalidates it, a color or grad plate does not.
      const profile = activeProfile(s)
      const polarization = activeFilter(s) === 'Circular polarizer' ? s.filterStrength : 0
      if (profile !== this.historyProfile || polarization !== this.historyPolarization) optics[5] = 0
      this.historyProfile = profile
      this.historyPolarization = polarization
    }
    if (!q) optics[3] = 0
    optics[18] = side
    optics[19] = +(s.shutter > 0 && !inspecting)
    const opening = this.reset
    if (this.reset && !motion) {
      grid.clear(cmd)
      this.reset = false
    }
    const discharge = riverFlow(s)
    const transit = sim.transit.uniforms(s, sim.time, discharge, fallTime(s), exposureStep)
    const fallPace = sim.transit.paceUniforms(s, sim.time, fallTime(s), exposureStep)
    const metal = clock.trailMetal(transit[1]!, fallPace[0]!, film ? undefined : metalPace(camera.camera, s))
    const { shifts, places, pool, weight, submerged } = clock.followLayers(
      s,
      photographic(s),
      {
        flights: transit[1]!,
        seconds: fallPace[0]! - metal.late,
        beads: transit[1]! - metal.behind,
        splash: fallPace[1]!,
        lip: transit[0]!,
        scene: camera.pictureTime,
      },
      sim.transit.coilLead(s),
    )
    this.impact.update(s, this.terrain, sim.transit, transit[0]!)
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
    const strikes = hits ? this.rockSpray!.strikes : noStrikes
    const photoreal = photographic(s),
      wanted = sheetLook(s),
      wantsStain = stainActive(s)
    // Rock breaks the sheet in use too, while the one it goes to is compiled.
    const onPlaced = hits && !!this.stones?.any && s.rockSpray > 0,
      sheets = `${this.sheet} ${wanted} ${photoreal && mistActive(s)} ${wantsStain}`
    const struck = shows('struck rock', hits && !onPlaced, sheets),
      parted = shows('placed rock', onPlaced, sheets)
    const rock = parted ? 'parted' : struck ? 'struck' : 'clear'
    // A sheet at 0 looks like the plainer ones, so the last one stays while another is compiled.
    if (shows(waters[wanted], true, `${rock} ${wantsStain}`)) this.sheet = wanted
    const look = this.sheet
    for (const other of ['', 'Real', 'Surge', 'Kinds'] as const)
      if (other !== look) shows(waters[other], false)
    // Both kinds of water look alike with the stain at 0, so the last one stays here too.
    if (shows(wantsStain ? 'stained water' : 'clean water', true, `${rock} ${wanted} ${run}`))
      this.stain = wantsStain
    const stain = this.stain
    shows(stain ? 'clean water' : 'stained water', false)
    // And so do falls that boil with nothing boiling yet.
    const wantsBoil = boils(s)
    if (shows(wantsBoil ? 'boiling falls' : 'whole falls', true, `${rock} ${wanted} ${wantsStain}`))
      this.boil = wantsBoil
    const boil = this.boil
    shows(boil ? 'whole falls' : 'boiling falls', false)
    // Dry falls and other liquids do without the thin skins that glisten in front of water.
    // These wait only for a pass that is missing, not when water merely comes back.
    const skins = falls && photoreal && shareOf(s, 'Water') > 0
    const glints =
      shows('glints', skins, `${rock} ${look} ${stain} ${boil}`) ||
      (skins && p.hasGlisten(rock, look, stain, boil, shaped))
    const left = boil ? sim.transit.boiledUniforms(s, discharge, transit) : undefined
    // Until the stained passes are ready, nothing else may show the color either.
    const inked = stain || !wantsStain ? s : Object.assign(draftFrame(s), { stainTannin: 0, stainSilt: 0 })
    grid.advance(cmd, sim, s, steps, this.impact.land, strikes, metal)
    // All photo rays, including long exposures and Ultra overrides, read
    // the same live pigment. The shutter only animates the waterline.
    if (!film) {
      const side = patternSide(q, this.miniature)
      // Keep a modulated field across brief zero crossings, but release
      // both surfaces on a plain bypass, a scene reset or a detail change.
      const bypass = !s.patternMix && (!s.routes.patternMix || opening)
      if (this.patterns && (bypass || this.patterns.side !== side)) {
        this.patterns.destroy()
        delete this.patterns
        sim.patterns.reset()
      }
      if (s.patternMix) {
        this.patterns ??= new WetFilm(device, side)
        this.patterns.advance(cmd, grid, s, sim, steps, opening)
      } else this.patterns?.silence(sim)
    }
    if (!film && s.dyeEnabled && s.dyeLead)
      sim.dye.prime(s, sim.time, sim.terrain, false, sim.transit.coilLead(s))
    // A dry manual dropper needs no map. Retain it between automatic
    // pulses to avoid allocation churn. A blank paper or mask can stand alone.
    const pigment =
      s.dyeEnabled &&
      s.riverEnabled &&
      (s.dyeMask ||
        s.dyePaper ||
        (s.dyeOpacity && (sim.dye.rows.length || (this.dyeAtlas && s.dyeFeed === 'Pulse' && s.dyeDose))))
    const dyeSize = !pigment ? 0 : this.miniature ? 192 : film ? 1536 : [384, 768, 1024][q]!
    if (this.dyeAtlas && this.dyeAtlas.size !== dyeSize) {
      this.dyeAtlas.destroy()
      delete this.dyeAtlas
    }
    if (dyeSize) {
      this.dyeAtlas ??= new DyeAtlas(device, dyeSize)
      this.dyeAtlas.update(cmd, sim.dye, s)
      this.dyeAtlas.roll(cmd, sim.dye, s, sim.transit, sim.time)
    }
    const rad = Math.PI / 180,
      lightning = flash(s, sim.time),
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
    const fog = boil && wantsBoil && airy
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
    const destination = mix?.image ?? rt.glow
    if (
      this.bindings?.rt !== rt ||
      this.bindings.spray !== this.mist?.sunlight ||
      this.bindings.atlas !== atlas ||
      this.bindings.galaxy !== galaxy ||
      this.bindings.dye !== (this.dyeAtlas?.view ?? galaxy) ||
      this.bindings.destination !== destination ||
      this.bindings.world !== world ||
      this.bindings.masks !== masks ||
      this.bindings.patterns !== this.patterns ||
      this.bindings.history !== this.history ||
      this.bindings.sunMap !== this.sunMap
    )
      this.bindings = this.makeBindings(rt, atlas, destination, galaxy, world)
    const bindings = this.bindings
    const {
      globals,
      bindView,
      bindShaded,
      poolFrame,
      probeInputs,
      water: waterGroup,
      rayInput,
    } = bindings.forGrid(grid.current)
    const { sun, lamp, light, sunScreen } = this
    const orbit = s.orreryEnabled ? orreryAt(s, sim.time + exposureStep) : undefined
    // The flood controls change without rebuilding the banks. Leave the trees in place.
    if (
      (s.fungi || s.tendrils || s.spores) &&
      (this.fungusLine !== mushroomLine(s) || this.patchLayout !== s.mushroomPatches)
    ) {
      if (this.fungusLine !== mushroomLine(s))
        this.fungusLine = automaticRoots(s, this.land, this.automatic, true)
      this.rooted.set(this.automatic.subarray(64), 64)
      placePatches(s, this.land, this.rooted)
      this.patchLayout = s.mushroomPatches
    }
    const palms = 4 * Math.min(16, Math.floor(s.palms))
    if (palms && this.roots === this.rooted)
      this.roots = palmRoots(s, this.ground.bare ? this.ground : this.terrain, this.rooted)
    const moonBounce =
      orbit?.moon.bounce ?? orbitalIrradiance(s.moon, s.moonPhase, s.moonLight, s.worldSunHeight)
    const moonGain = lunarGain(s, moonBounce, orbit?.moon.altitude ?? s.moonY, orbit?.moon.phase)
    const moonBeam = s.moonShafts * 0.01 * moonGain
    const azimuth = orbit?.star.azimuth ?? s.sun,
      altitude = orbit?.star.altitude ?? s.elevation
    if (orbit) sun.set(...orbit.star.axis)
    else sun.setFromSphericalCoords(1, ((90 - altitude) * Math.PI) / 180, ((180 - azimuth) * Math.PI) / 180)
    lamp.position.copy(sun).multiplyScalar(46)
    lamp.lookAt(0, 0, 0)
    lamp.updateMatrixWorld()
    light.multiplyMatrices(lamp.projectionMatrix, lamp.matrixWorldInverse)
    sunScreen.copy(sun).multiplyScalar(100).add(camera.camera.position).applyMatrix4(camera.vp)
    const { width: fullWidth, height: fullHeight, stride } = film?.plan ?? { width: w, height: h, stride: 1 }
    const scaleX = fullWidth / (w * stride),
      scaleY = fullHeight / (h * stride)
    const dx = -(film?.offset.x ?? 0) / (w * stride),
      dy = -(film?.offset.y ?? 0) / (h * stride)
    const meshSize = sheetGrid(s, this.miniature, cinema?.denseWater)
    const standardSheet = cinema?.denseWater ? sheetGrid(s, this.miniature) : meshSize
    const mirrorGrid = Math.min(standardSheet, this.miniature ? 32 : [44, 88, 152][q]!)
    const subdivisions = [meshSize, Math.ceil(mirrorGrid * 0.52)]
    const birdLevel = this.birdLevel(s, !!film)
    if (hasTreeRoots(s))
      this.treeRoots ??= new TreeRootDraw(data =>
        this.assets.upload(
          data,
          GPUBufferUsage.STORAGE |
            (data instanceof Uint32Array ? GPUBufferUsage.INDEX : GPUBufferUsage.VERTEX),
        ),
      )
    // They stay where they grow when someone places rocks, but stand on the rock of a slide.
    this.treeRoots?.update(
      s,
      this.ground,
      this.area,
      this.roots,
      q && !this.miniature ? 1 : 0,
      !!film || this.assets.finishTrees,
    )
    const treeRoots = this.treeRoots?.active ? this.treeRoots : undefined
    if (hasIceCone(s)) this.iceCone ??= new IceConeDraw(device, p.poppyFrame)
    this.iceCone?.update(
      s,
      this.terrain,
      poolTide(s, camera.pictureTime) + floodLevel(s, camera.pictureTime),
      this.miniature ? 0 : q,
      weight[1]!,
    )
    const iceCone = shows('ice column', !!this.iceCone?.active, `${s.shadows}`) ? this.iceCone : undefined
    if (hasIceFront(s)) this.iceFront ??= new IceFrontDraw(device, p.poppyFrame)
    this.iceFront?.update(s, [sun.x, sun.y, sun.z], camera.pictureTime, this.miniature ? 0 : q)
    const iceFront = shows('ice front', !!this.iceFront?.active) ? this.iceFront : undefined
    // Automation can cross zero often, so a mapped bed waits for its return.
    if (s.poppies > 0) this.poppies ??= new PoppyBed(device, p.poppyFrame)
    else if (this.poppies && !automated(s, 'poppies')) {
      this.poppies.destroy()
      delete this.poppies
    }
    // Rocks someone places leave the poppies where they grow.
    this.poppies?.plant(s, this.land, this.area)
    const poppies = shows('poppies', !!this.poppies?.stems.length, `${s.shadows}`) ? this.poppies : undefined
    // The plain palms stay up until the passes of the grove are compiled.
    const newPalms = shows('palms', palmGrove(s), `${s.shadows}`)
    if (newPalms) this.grove ??= new PalmGrove(device, p.poppyFrame)
    else if (this.grove && !palmGrove(s) && !automated(s, 'palms')) {
      this.grove.destroy()
      delete this.grove
    }
    if (newPalms) this.grove?.plant(s, this.ground, this.area, this.roots)
    const grove = newPalms ? this.grove : undefined
    const plainPalms = grove && 'palms'
    // Each plant has passes of its own, so each waits for them alone.
    const coats = coatPlants(s)
    const plants = (['lichen', 'moss'] as const).filter(plant =>
      shows(plant, coats.includes(plant), `${coatSupports(s)}`),
    )
    const strands = shows('moss strands', strandsGrow(s)),
      waits = coatReturns(s)
    const another = !!this.moss && this.moss.quality !== q
    if (another || (!plants.length && !waits)) {
      this.moss?.destroy()
      delete this.moss
    }
    if (plants.length) this.moss ??= new MossCoat(device, p.mossFrame, q)
    this.moss?.update(
      cmd,
      s,
      sim.mossGrowth.cover(s, sim.time),
      plants,
      another || opening || !!film || this.assets.finishTrees,
    )
    const coated = this.moss?.plants ?? []
    if (s.deer) this.deer ??= new DeerHerd(device, p.deerFrame)
    else if (this.deer) {
      this.deer.destroy()
      delete this.deer
    }
    this.deer?.gather(s, this.ground, this.area, wait)
    const deer = shows('deer', !!this.deer?.any, `${s.shadows}`) ? this.deer : undefined
    deer?.move(s, sim.time)
    // Another kind has other bark and leaves. The trees that stand stay until those can be drawn.
    const grown = redwoodsGrow(s),
      giant = s.redwoodKind === 'Giant sequoia',
      fineBark = q > 0 && !this.miniature
    // Keep the grove and its shadows on one compilation queue. A click on
    // Grow redwoods needn't wait for unrelated effects of the scene.
    const trees = () => {
      const done = p.warmRedwoods(giant, s.shadows, shaped)
      if (s.shadows) this.looks.prepare('redwood shadows', ` ${shaped}`, done)
      return done
    }
    const coast = shows('redwoods', grown && !giant, '', trees),
      sierra = shows('sequoias', grown && giant, '', trees)
    const wooded = coast || sierra || (grown && !!this.redwoods)
    const sequoia = sierra || (!coast && !!this.redwoods?.sequoia)
    const stood = !!this.redwoods
    if (this.redwoods && (this.redwoods.fine !== fineBark || this.redwoods.sequoia !== sequoia || !grown)) {
      this.redwoods.destroy()
      delete this.redwoods
    }
    const haste =
      film || this.assets.finishTrees
        ? patience.picture
        : opening || (stood && !this.redwoods)
          ? patience.opening
          : patience.running
    if (wooded) this.redwoods ??= new RedwoodGrove(device, p.redwoodLayouts, fineBark, sequoia)
    const redwoods =
      wooded && this.redwoods?.plant(s, this.land, this.area, haste) ? this.redwoods : undefined
    // Where shadows are turned on later, the trees stay as they are until theirs can be drawn.
    const shaded = shows('redwood shadows', wooded && s.shadows, '', () => p.warmRedwoodShadows())
    if (!geometry.projected || (!cinema && this.cinematicStones)) this.stones?.releaseFine()
    this.cinematicStones = !!cinema
    const grain = this.miniature ? 0 : q + 1
    if (s.xmasTrees) this.christmas ??= new ChristmasTrees(device, p.xmasFrame)
    else if (this.christmas) {
      this.christmas.destroy()
      delete this.christmas
    }
    this.christmas?.plant(s, this.ground, this.area)
    const christmas = shows('christmas trees', !!this.christmas?.any, `${s.shadows}`)
      ? this.christmas
      : undefined
    christmas?.update(s, sim.time, wait || opening)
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
    let uniformLength = 0
    let photoOffset = 0,
      mistOffset = 0,
      canopyOffset = 0
    const survey = rays >= 3 && !this.miniature ? (rays >= 4 ? 192 : 128) : 0
    const diveSamples = waterSamples(this.focusRays && !film, this.rayScale, this.rayLevel)
    if (survey !== (this.lightGrid?.side ?? 0)) {
      this.lightGrid?.destroy()
      delete this.lightGrid
      if (survey) this.lightGrid = new LightGrid(device, survey)
    }
    const temporal = rays >= 2 && !this.miniature && !film && !sim.paused && mirrorPass && !formsOnly
    if (!temporal || this.waterHistory?.width !== w || this.waterHistory.height !== h) {
      this.waterHistory?.buffer.destroy()
      delete this.waterHistory
      if (temporal) this.waterHistory = new WaterHistory(device, w, h)
    }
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
    const probeSide =
      (mirrorSheet || survey) && !spheres?.capture ? (survey ? (film ? 256 : 128) : q === 2 ? 128 : 64) : 0
    if (probeSide !== (this.curtainProbe?.side ?? 0)) {
      this.curtainProbe?.destroy()
      this.curtainProbe = probeSide ? new LocalReflection(device, probeSide) : undefined
    }
    const local =
      spheres?.capture ??
      this.curtainProbe?.prepare(s, sim.riverTravel, sim.time, probeMaps ?? 0, probeBatch, true)
    const origin = mirrorSheet || survey ? local?.position : undefined
    const cube = local && origin ? local.view : this.assets.fallbackCube
    const traced = rays > 0 && traceCurtain(s, this.miniature)
    if (traced) rt.solid ??= solidDepth(device, w, h)
    const solid = traced ? rt.solid : undefined
    const kept = solid ? bindings.traced : bindings.reflections
    let curtain = kept.get(cube)
    if (!curtain) {
      const behind = solid ? this.view(solid) : this.assets.fallbackDepth
      curtain = this.group(p.curtainInputs, [this.view(rt.color), cube, behind])
      kept.set(cube, curtain)
    }
    let habitat = emptyPond
    if (pondActive(s)) {
      this.pond ??= new PondLayout()
      habitat = this.pond.uniforms(s, this.terrain, sim.time + exposureStep)
      if (iceCone) habitat = iceCone.thin(habitat)
    }
    const planted = !!(s.foliage && this.terrain.vines)
    if (planted) this.branches ??= new BranchDraw(device, p.poppyFrame, this.miniature)
    else if (this.branches && !this.terrain.vines) {
      this.branches.destroy()
      delete this.branches
    }
    const branches = planted ? this.branches : undefined
    branches?.update(s, sim, plantShadowRate(s, this.miniature))
    const vines = shows('vines', planted, `${s.shadows}`) ? branches : undefined
    const travel = sim.airMotion.uniforms(s, sim.time, sim.quench.burn, sim.hearth.heat)
    const weatherLight = stormSky(s, sim.time, travel, exposureStep)
    const [cover, shade] = weatherLight
    const daylight = (orbit?.sunlight ?? s.sunlight) * (1 - shade)
    const columns = sun.y > 0 ? s.sunColumns * 0.01 * daylight * (1 - cover) ** 2 : 0
    const reflectedColumns = columns > 0 && mirrorPass && !formsOnly
    {
      const values = pack(this.frameData, [
        camera.vp.elements,
        camera.inverse.elements,
        light.elements,
        camera.camera.position.toArray(),
        sim.time + exposureStep,
        sun.toArray(),
        lensExposure(s),
        discharge,
        Math.log10(1 + s.viscosity),
        s.tension,
        s.ior,
        s.ripple / 100,
        s.travel,
        s.normal / 100,
        s.reflection / 100,
        liquidTint(inked, s.liquid),
        s.absorption,
        beds.indexOf(s.bed),
        skies.indexOf(s.sky),
        spaces.indexOf(s.space),
        Object.keys(liquids).indexOf(s.liquid),
        s.vibrance / 100,
        s.bloom / 100,
        // The shaft pass sees only geometry depth. Cloudy sky above an
        // opening in the trees no longer counts as an unobstructed sun.
        (s.shafts / 100) * (redwoods ? canopyRays(s, photoreal) : 1) * (1 - cover) ** 2,
        s.mist / 100,
        s.gravity,
        s.wind,
        fallTime(s),
        s.warp,
        grid.n,
        meshSize,
        0,
        +s.shadows,
        s.wetness / 100,
        s.foam / 100,
        s.spray / 100,
        rays,
        +s.aa,
        +s.ao,
        models.indexOf(s.model),
        q,
        fullWidth,
        fullHeight,
        sunScreen.z > 1 ? 9 : (sunScreen.x * 0.5 + 0.5 - dx) / scaleX,
        (0.5 - sunScreen.y * 0.5 - dy) / scaleY,
        textureIds.indexOf(s.look),
        (s.grain / 100) * filmWet,
        s.textureScale,
        regions.indexOf(s.region),
        s.fluidity,
        s.lip,
        jetReach(s, discharge),
        s.breakup,
        s.attack,
        s.hold,
        s.decay,
        s.pulse / 100,
        s.beads,
        s.stretch,
        s.variance / 100,
        daylight,
        s.freeze / 100,
        s.icicles,
        s.frost / 100,
        s.translucency / 100,
        weatherTypes.indexOf(s.weather),
        s.rain / 100,
        s.slant,
        s.fallSpeed,
        s.flakes,
        s.fluff / 100,
        surfaceWater(s, sim.airMotion.moisture),
        s.leafFall / 100,
        s.shrubs / 100,
        s.grass / 100,
        s.hemp / 100,
        s.sway,
        s.hempHeight,
        s.hempLeaf,
        s.autumn / 100,
        +s.foliage,
        s.waveK,
        s.phase,
        s.harmonic,
        s.chaos,
        s.fire ? sim.quench.burn * s.firePower : 0,
        s.flame,
        s.warmth,
        s.flicker / 100,
        s.embers / 100,
        s.smoke / 100,
        s.steam / 100,
        s.fire ? sim.quench.burn : 0,
        sim.hearth.tip.x + dt * sim.hearth.velocity.x,
        sim.hearth.tip.y + dt * sim.hearth.velocity.y,
        sim.hearth.tip.z + dt * sim.hearth.velocity.z,
        sim.hearth.heat,
        sim.hearth.steamAt.toArray(),
        sim.hearth.steam,
        focusDistance(s, sim.time, s.followFocus ? camera.targetDistance : undefined),
        s.aperture / 100,
        +s.bars,
        +s.inverted,
        PIT.toArray(),
        +(s.fire || sim.hearth.state !== 'Ready'),
        +(sim.hearth.state === 'Floating'),
        s.roll,
        +(displayFormat === FLOAT),
        s.highlights,
        s.breeze,
        (s.bearing * Math.PI) / 180,
        s.gust,
        s.gustPeriod,
        s.flutter,
        s.windScale,
        s.fernFlex,
        s.grassFlex,
        s.hempFlex,
        s.leafSpeed,
        s.twirl,
        s.swirl,
        s.pi / Math.PI,
        s.folds,
        s.rate,
        s.amplitude,
        distortions.indexOf(s.pattern),
        s.frequency,
        s.mistDrift,
        s.eddies,
        s.philterBypass ? 0 : filters.indexOf(s.filter),
        s.filterMix,
        s.pixel,
        s.bokeh,
        s.basin,
        (s.basin - 24) / 2,
        s.depth,
        s.foreground,
        s.shoreFoam * (boil ? lapShare(s, discharge, riverVelocity(s)) : 1),
        floor?.clarity(s.clearWater, s.diveSediment) ?? s.clearWater,
        s.swell,
        s.glass,
        s.current,
        s.caustics,
        s.magmaHeat,
        s.crust,
        camera.target.toArray(),
        s.sugar,
        s.birds,
        s.flight,
        s.altitude,
        s.wingbeat,
        s.spacing,
        s.flockWidth,
        s.macawSize,
        s.plumage,
        s.birdGlow,
        s.wake,
        s.crown,
        s.skipMist,
        s.detailGain,
        s.detailScale,
        s.detailDrift,
        s.detailLayers,
        sim.rings,
        (orbit?.planet.radius ?? s.planet) * rad,
        (orbit?.planet.azimuth ?? s.longitude + sim.time * s.orbitSpeed) * rad,
        (orbit?.planet.altitude ?? s.latitude) * rad,
        planetTypes.indexOf(s.planetType),
        (orbit?.moon.radius ?? s.moon) * rad,
        (orbit?.moon.azimuth ?? s.moonX + sim.time * s.moonSpeed) * rad,
        (orbit?.moon.altitude ?? s.moonY) * rad,
        planetTypes.indexOf(s.moonType),
        s.rotation * rad * sim.time,
        s.rings,
        s.ringTilt * rad,
        s.planetPhase * rad,
        s.moonPhase * rad,
        s.stars,
        s.craters,
        s.mineral,
        s.clay,
        s.vapor,
        s.ventCount,
        s.haze,
        boltTypes.indexOf(s.boltType),
        s.branches,
        s.boltWidth,
        s.boltReach,
        lightning.x,
        s.chainLinks,
        s.boltColor,
        lightning.id,
        lightning.power,
        lightning.age,
        s.flashDuration,
        s.sheetGlow,
        filmWet ? stocks.indexOf(s.stock) : 0,
        s.iso,
        s.grainSize,
        s.grainColor,
        s.filmRate,
        printContrast,
        halation,
        stockAmount,
        s.bashBypass ? 0 : s.glitch,
        s.tear,
        s.split,
        s.blockLoss,
        s.scramble,
        s.glitchSeed,
        s.dither,
        mix?.progress ?? 0,
        s.rasterLines,
        s.vertexSnap,
        s.gilding,
        s.veil,
        s.leafSize,
        s.leafCurl,
        s.leafSpread,
        s.leafGold,
        s.leafDepth,
        s.leafLift,
        s.leafClusters,
        0,
        heat.heat,
        heat.rise,
        capillarity.cohesion,
        capillarity.diffusivity,
        sim.ventData,
        s.palms,
        s.palmHeight,
        s.palmLean,
        s.strata,
        s.fungi,
        s.fungusSize,
        s.alienHue * rad,
        s.bioGlow,
        s.riverWidth,
        s.riverDepth,
        riverVelocity(s),
        s.meander,
        s.riverEnabled ? s.riverLength : -shortRun,
        s.rapids,
        lipDraft(s),
        backwater(s),
        s.demoBypass ? 0 : demos.indexOf(s.demo),
        s.demoMix,
        s.demoRate,
        s.demoScale,
        s.demoFolds,
        s.earthClouds,
        s.earthLongitude * rad,
        s.earthTilt * rad,
        s.fStop,
        s.blades,
        s.irisAngle * rad,
        birdLevel,
        s.roundIris,
        s.stretchLens,
        s.tiltFocus,
        focalLength(s),
        s.iceRidge,
        s.iceVeins,
        s.iceDrip,
        s.sensor,
        s.flameRadius,
        s.flameSpeed,
        s.fireCurl,
        s.fireDensity,
        s.sparkSpeed,
        s.sparkDrag,
        s.smokeLift,
        s.coalGlow,
        horizons.indexOf(s.backdrop),
        rad * (s.skyYaw + s.skyDrift * sim.time),
        s.skyRise,
        s.skyPower,
        s.turbulence,
        s.plunge * slideBlow(s),
        s.chop,
        s.foamLife,
        s.filmNm,
        s.oilShine,
        s.necking,
        s.resinBubbles,
        s.dropMin * 0.001,
        s.dropMax * 0.001,
        s.dropBias,
        s.windows,
        s.ink,
        s.hatching,
        s.inkLevels,
        s.blockSize,
        s.ambient * (redwoods ? canopyDusk(s) : 1),
        s.shadowFloor,
        orbit ? (orbit.star.radius * rad) / 0.015 : s.sunRadius,
        s.starlight * s.stars,
        moonBounce,
        orbit?.planet.bounce ?? orbitalIrradiance(s.planet, s.planetPhase, s.planetLight, s.worldSunHeight),
        moonBeam,
        s.sunRelief / 100,
        fixtureData(s, clock, camera.reducedMotion),
        s.batSpeed,
        s.batSize,
        s.sigil,
        +s.altar,
        riverSurface(s),
        sim.riverTravel + dt * riverVelocity(s),
        // Pines take the places after the last palm.
        this.roots.subarray(0, palms),
        this.rooted.subarray(palms),
        stream?.mask ?? 0xffffff,
        (mix?.shape.feather ?? 0) / 100,
        (mix?.shape.warp ?? 0) / 100,
        (mix?.shape.swirl ?? 0) / 100,
        s.relief,
        s.microDetail,
        s.penumbra,
        0,
        s.courseHeight,
        s.ruinWear,
        s.monumentGold,
        s.terracePaint,
        s.skyContrast,
        s.skySaturation,
        s.skyBlur,
        fallback,
        s.juliaBypass ? 0 : s.julia,
        s.juliaX,
        s.juliaY,
        s.juliaZoom,
        s.skipGlow,
        s.skipHue / 360,
        s.skipCycle,
        s.skipBands,
        s.riverGrade,
        s.riverRiffles,
        s.riverShear,
        s.riverSilt,
        s.palmGirth,
        s.palmTaper,
        s.palmCurve,
        s.palmBark,
        s.palmFronds,
        s.palmReach,
        s.palmWidth,
        s.palmDroop,
        s.palmSplits,
        s.palmRibs,
        s.palmSway,
        s.palmTempo,
        s.palmTint * rad,
        s.palmDry,
        s.palmLight,
        s.palmTwist * rad,
        effect?.mode === 'Bitshift'
          ? 1
          : effect?.mode === 'Ring mod'
            ? 2
            : effect?.mode === 'Cut'
              ? 3
              : effect?.mode === 'Fade'
                ? 4
                : 0,
        effect?.visibility ?? 1,
        effect?.progress ?? (mix?.shape.prism ?? 0) / 100,
        effect?.mode === 'Fade'
          ? effect.shape.fadeBlur * (1 - effect.visibility)
          : (mix?.shape.edgeLight ?? 0) / 100,
        shape,
        textureUniforms(s),
        optics,
        colorUniforms(s),
        lifeUniforms(s),
        rippleUniforms(s),
        sim.quench.uniforms(s),
        skyUniforms(s),
        oilUniforms(s),
        moteUniforms(s, sim),
        saverUniforms(s),
        nightUniforms(s),
        s.iceGrain,
        s.iceFissure,
        s.iceScatter,
        s.iceGlaze,
        transitionUniforms(mix?.shape ?? effect?.shape, effect?.mode),
        sceneryUniforms(s, !!fans),
        sim.riverWakes.data,
        whirlUniforms(s),
        sandUniforms(s),
        mixtureUniforms(inked),
        inBlocks(transit[0]!)[0],
        inBlocks(transit[1]!)[0],
        (left?.transit ?? transit).slice(2),
        sprayUniforms(s, shape),
        veilUniforms(s, orbit),
        growthUniforms(
          s,
          sim.time,
          { moss: coated.includes('moss'), lichen: coated.includes('lichen') },
          this.moss?.cover,
        ),
        branches?.frame ?? bareBranches,
        illuminationUniforms(s),
        fireUniforms(s),
        waterfrontUniforms(s),
        forgeData,
        stationUniforms(s, sim.roofAge + exposureStep, sim.roofShift),
        foundryUniforms(s, sim.drumFires.heat),
        sim.drumFires.uniforms(),
        effluentUniforms(clock.effluent.tick(camera.pictureTime, s)),
        liminalUniforms(s),
        galleryData(s, clock, camera.reducedMotion),
        machinesUniforms(s),
        sunsUniforms(s, orbit),
        printmakingUniforms(s),
        maskUniforms(s),
        fangUniforms(s, this.terrain),
        drawingUniforms(s),
        syrupUniforms(s),
        sheetUniforms(
          s,
          this.miniature || !rays,
          clock.keepStreaks(streaksKept(camera.camera, s), sim.paused),
        ),
        evergreenUniforms(s),
        airjetUniforms(s, sim.time),
        orbitUniforms(s),
        checkerUniforms(s, checker, dt, checker ? sim.poolLevel(s, checker.p.x, checker.p.z) : 0),
        industrialUniforms(s),
        webWorldUniforms(s, clock.sailTurns),
        travel,
        idleUniforms(s),
        planetariumUniforms(s),
        nappeUniforms(s),
        cityService,
        waterLightUniforms(s, orbit?.star),
        metalUniforms(transit[1]!, fallPace[0]!, metal),
        inBlocks(camera.pictureTime),
        shifts,
        places,
        pool,
        sim.swell.turns(s, camera.pictureTime),
        sim.motes.uniforms(s, camera.pictureTime),
        Object.values(sim.paces.apart(s, camera.pictureTime)),
        pulsePlaces(s, transit[0]!),
        macroAmount(s),
        s.macroStack / 2000,
        s.macroVignette,
        0,
        sphereCasts,
        s.syrupBubble * 0.001,
        s.syrupScatter,
        s.syrupPearls,
        s.syrupLens,
        patternUniforms(s, this.patterns?.side ?? 0),
        gradeUniforms(s, inspecting),
        printUniforms(s, inspecting || s.gradeBypass ? 0 : s.gradeMix / 100),
        inkUniforms(s, clock.inkTurns),
        revealUniforms(s, layer?.source === false ? layer : undefined),
        sends,
        dyeUniforms(s, sim.dye, !!this.dyeAtlas),
        dividerUniforms(s),
        this.impact.land,
        this.impact.trace,
        left?.runoff ?? sim.transit.runoff,
        strikes,
        hempUniforms(s),
        shapeUniforms(s),
        orreryUniforms(s, orbit),
        origin?.x ?? 0,
        origin?.y ?? 0,
        origin?.z ?? 0,
        mirrorSheet && origin ? s.sheetLocal : 0,
        s.sheetBlur,
        s.sheetRipple,
        s.sheetHaze,
        s.sheetLuster,
        s.sheetBeam,
        s.beamFog,
        s.beamFocus,
        s.beamRibs,
        neonUniforms(s),
        s.bashHeight,
        s.bashWidth,
        Math.round(s.bashBits),
        Math.round(s.bashFlip * 255),
        s.bashJitter,
        s.bashTrail,
        0,
        0,
        flightUniforms(s, fallTime(s)),
        s.shimmerAir / 1080,
        s.shimmerRate,
        s.shimmerSize,
        s.shimmerLine,
        habitat,
        palaceUniforms(s),
        resortUniforms(s),
        floodLevel(s, sim.time + exposureStep),
        s.floodStain / 100,
        s.floodMoss / 100,
        +floodActive(s),
        shoreBand(authoredSettings(s)),
        s.floodLife / 100,
        0,
        sim.floodMemory.bands,
        +(s.diveEnabled && camera.dive.active),
        camera.dive.surface,
        camera.dive.depth,
        camera.dive.immersion,
        camera.dive.wet,
        camera.dive.age,
        s.diveBubbles * 0.01,
        s.diveDry,
        s.laminar / 100,
        s.laminarReach / 100,
        s.laminarRipple / 100,
        s.jetSpray / 100,
        s.sputter / 100,
        s.sputterHz,
        s.sputterDuty / 100,
        s.sputterDrift / 100,
        Math.sqrt(s.jetRelease / 100),
        s.jetSpeed,
        (s.jetAim * Math.PI) / 180,
        (s.jetLift * Math.PI) / 180,
        Math.cos((s.jetCone * Math.PI) / 180),
        s.jetAspect / 100,
        (s.jetRim / 100) ** 2,
        0,
        s.relicBlue,
        s.relicAmber,
        s.relicPatina / 100,
        s.relicGilding / 100,
        s.museumRelief / 100,
        s.museumPatina / 100,
        s.museumRake / 100,
        reliefLayers,
        slabUniforms(s, clock.slabTurns),
        altarUniforms(s),
        glassUniforms(s, camera.camera, camera.inspectingMask),
        s.magmaFront / 100,
        s.magmaFracture / 100,
        2 ** ((50 - s.magmaPlate) / 32),
        s.magmaPulse / 100,
        lavaFireUniforms(s),
        moonlightUniforms(s, moonGain),
        scaleX,
        scaleY,
        dx,
        dy,
        1 / stride,
        film?.plan.samples ?? 1,
        // 1 scanned leaves, -1 bamboo, 2 both.
        bambooEdges ? (leafEdges ? 2 : -1) : +leafEdges,
        batch ? 1 : formsOnly ? -2 : compactReflection ? -1 : 0,
        s.sprayFilter,
        s.foliageFilter,
        s.glintFilter,
        s.contactFilter,
      ])
      const u = this.frameData
      // Mirror cameras replace photoUV and sampling. Keep that offset
      // independent of any fields appended after the stability vector.
      photoOffset = values.length - 12
      const phases = phaseUniforms(inked)
      const real = realFallsUniforms(s)
      // Shed mist and rising plume, the third and fourth of these. Counted from
      // the front, because more numbers are appended behind them.
      mistOffset = values.length + phases.length + 2
      // Without the new mist the earlier banks keep their full strength.
      if (misty && plume) real.splice(6, 2, ...sim.transit.mistUniforms(s))
      else real.fill(0, 2, 4)
      const [own, splash, ...pace] = fallPace
      const clocks = [transit[0]!, transit[1]!, own!, splash!].map(inBlocks)
      real.splice(8, 0, clocks[2]![0], clocks[3]![0], ...pace, ...clocks.map(([, blocks]) => blocks))
      real.push(
        ...sim.surges.uniforms(look === 'Surge' ? plainSurges(s) : s, transit[1]!, transit[0]!),
        ...(deer?.legsInWater(poolStage(s, sim.time + exposureStep)) ?? noLegs),
        ...lakeCliffUniforms(s),
        ...stainUniforms(inked),
      )
      real.push(...weatherLight)
      canopyOffset = values.length + phases.length + real.length
      const texel = this.terrain.spacing / s.basin
      real.push(
        ...(redwoods ? canopyUniforms(s) : [0, 0, 0, 0]),
        ...towerLight(s, christmas?.lamps(s) ?? noTreeLamps, this.land),
        s.ambient ? s.bankLightmap / 100 : 0,
        this.terrain.spacing,
        0.5 * texel,
        3 * texel,
        geometry.projected,
        geometry.micro,
        cinema?.displacement ?? 0,
        surface ? stream!.surfaceMean : 0,
        ...weight,
        ...(boil ? sim.transit.boilUniforms(s, discharge) : noBoil),
        lipStones?.any ? s.lipRocks / 100 : 0,
        lipStones?.any ?? 0,
        lipStones ? (s.riverEnabled ? riverVelocity(s) : s.fallDirection) : 0,
        s.lipFoam / 100,
        ...(lipStones?.footprints ?? noLipStones),
        ...capillaryUniforms(s, sim.rings, sim.time + exposureStep, capillarity.diffusivity),
        ...shroomUniforms(s),
      )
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
      real.push(
        ...(priorReflection ?? [...camera.vp.elements, 0, 1]),
        survey,
        film?.plan.bounces ?? 1,
        +(misty && rays >= 2 && s.shadows),
        +!fog,
        +focused,
        this.rayScale,
        surface ? s.rockScan / 100 : 0,
        columns,
        rt.mirror.height,
        photoreal && s.model === 'Physical' ? (cinema?.light ?? 0) : 0,
      )
      real.push(...videoUniforms(s, packetReady, returnReady, sim, camera.pictureTime))
      real.push(...underwaterUniforms(s, diveSamples), ...submerged)
      uniformLength = values.length + phases.length + real.length
      u.set(phases, values.length)
      u.set(real, values.length + phases.length)
      device.queue.writeBuffer(this.uniforms[0]!, 0, u, 0, uniformLength)
      if (mirrorPass) {
        // writeBuffer snapshots its input before we prepare the second camera.
        if (batch && film) {
          u.set(film.reference.vp.elements, 0)
          u.set(film.reference.inverse.elements, 16)
          // This reference view has one sample per texel and no film shift.
          u.set([1, 1, 0, 0, 1, 1, +leafEdges, 0], photoOffset)
        }
        const detailOffset = 3 * 16 + 8 * 4
        u[detailOffset + 1] = subdivisions[1]!
        u[detailOffset + 2] = 1
        device.queue.writeBuffer(this.uniforms[1]!, 0, u, 0, uniformLength)
      }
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
    const count = this.counts[s.foliage ? (s.hemp > 0 ? 2 : 1) : 0]!
    const density = Math.fround(s.hemp / 100)
    const z = (image: GPUTexture): GPURenderPassDepthStencilAttachment => ({
      view: this.view(image),
      depthClearValue: 1,
      depthLoadOp: 'clear',
      depthStoreOp:
        image === rt.mirrorZ && rays < 2 && !misty && !redwoods && !reflectedColumns ? 'discard' : 'store',
    })
    // Use actual wind for the scene. A slow wind route can follow the plant
    // shadow clock while the change since the last depth pass is small.
    // Compare against that pass so tiny changes cannot accumulate unchecked.
    const plantWind = s.foliage || poppies ? s.wind : 0
    const drift = s.foliage ? sheetWind(s) : 0
    const windChanged = plantWind !== this.shadowWind || drift !== this.shadowDrift
    const gentleGust =
      windChanged &&
      s.foliage &&
      s.sway &&
      s.routes.wind &&
      !this.miniature &&
      !film &&
      !sim.paused &&
      steps > 0 &&
      sim.time > this.shadowTime &&
      Math.abs(plantWind - this.shadowWind) < 0.025 &&
      Math.abs(drift - this.shadowDrift) < 0.025
    const shadowKey =
      s.shadows &&
      [
        stream?.detailed,
        cinema?.displacement,
        !!fans,
        reliefLayers,
        s.cityBasin ? cityService.join() : '',
        s.foliageFilter,
        s.plantVariation,
        s.fanPower
          ? [
              s.fanPower,
              s.fanX,
              s.fanY,
              s.fanZ,
              s.fanYaw,
              s.fanTilt,
              s.fanLength,
              s.fanRadius,
              s.fanSpread,
              s.fanPulse,
              s.fanHz,
            ].join()
          : '',
        s.plantAge,
        s.growSeconds,
        s.growStart,
        s.growFront,
        s.growWave,
        s.growCycle,
        s.growSeconds ? Math.floor(sim.time * 20) : 0,
        s.vineDensity,
        s.vineDrop,
        s.vineWall,
        s.vineRock,
        s.vineReach,
        s.vineSize,
        s.vineWind,
        s.vineFruit,
        vines?.revision,
        treeRoots?.revision,
        poppies?.revision,
        s.palmShade > 0 ? grove?.revision : undefined,
        iceCone?.revision,
        deer?.revision,
        redwoods && [redwoods.revision, s.redwoodFlare, s.redwoodBark, shaded].join(),
        christmas?.revision,
        slide?.revision,
        branches && s.gravity,
        s.ruinWear,
        s.riverGrade,
        s.riverRiffles,
        lipStones?.revision,
        s.riverEnabled,
        s.riverLength,
        s.riverWidth,
        s.riverDepth,
        s.riverEnabled ? lipDraft(s) : 0,
        s.meander,
        s.lip,
        // Cracks in the rim for the side streams, see rimStone in channel.wgsl.
        shortRun &&
          [
            Math.min(25, Math.round(s.sideJets * 100)),
            Math.round(s.fallGather),
            Math.round(s.freeze),
            Math.min(10, Math.round(discharge * 100)),
          ].join(),
        s.waterfallShape,
        s.fallStrength,
        single,
        azimuth,
        altitude,
        s.space,
        s.foliage,
        s.warp,
        s.tideWheel ? s.tideDrive : 0,
        shadowFrame(s, sim.time, this.miniature),
        s.shrubs,
        s.grass,
        s.hemp,
        s.hempHeight,
        s.hempLeaf,
        s.hempForm,
        s.hempWidth,
        s.hempFlower,
        s.pattern,
        s.foreground,
        s.breeze,
        s.bearing,
        // Plants shrink away from falling water, as clearOfFalls in scene.wgsl.
        s.foliage ? [discharge, s.freeze, s.sideJets > 0.05, ...landingShape(s, shape)].join() : '',
        s.sway,
        s.gust,
        s.gustPeriod,
        s.flutter,
        s.windScale,
        s.grassFlex,
        s.hempFlex,
        s.fernFlex,
        s.pi,
        s.amplitude,
        s.rate,
        s.frequency,
        s.folds,
      ].join('/')
    // Low also benefits from the fixed bed during moving plant shadows.
    // Its shared copy is a 1024² depth image and only exists once the
    // same light has survived two animated shadow refreshes.
    const fixedLight =
      shadowKey &&
      !this.miniature &&
      s.space === 'Gorge' &&
      s.pattern === 'None' &&
      s.foliage &&
      s.sway &&
      this.architecture.start >= 400000
        ? azimuth + '/' + altitude + '/' + (cinema?.displacement ?? 0)
        : ''
    if (this.stoneLight !== fixedLight) this.releaseFixedShadow()
    if (shadowKey && (this.shadowKey !== shadowKey || (windChanged && !gentleGust))) {
      this.field.shadows(s)
      this.sunGroup ??= this.group(p.shadow.getBindGroupLayout(0), [{ buffer: this.uniforms[0]! }])
      const sunGroup = this.sunGroup
      const beginDepth = (image: GPUTexture, depthLoadOp: GPULoadOp) => {
        const pass = cmd.beginRenderPass({
          colorAttachments: [],
          depthStencilAttachment: { ...z(image), depthLoadOp },
        })
        pass.setPipeline(p.shadow)
        pass.setBindGroup(0, sunGroup)
        pass.setVertexBuffer(0, this.stone)
        return pass
      }
      // Wait for a second animated refresh with the same light. Camera
      // motion cannot change the depth of fixed stone in light space.
      if (fixedLight && this.stoneLight === fixedLight && sim.time > this.shadowTime && !this.fixedShadow) {
        const texture = this.assets.reserveDepth(this.shadow.width)
        if (texture) {
          const spans = fixedBanks(this.architecture.bounds)
          const pass = beginDepth(texture, 'clear')
          for (let i = 0; i < spans.length; i += 2) pass.draw(spans[i + 1]! - spans[i]!, 1, spans[i]!)
          pass.setBindGroup(0, bindings.scan!)
          this.field.draw(pass, p.scanShadow, false)
          this.stones?.draw(pass, p.scanShadow)
          pass.end()
          this.fixedShadow = { texture, spans }
        }
      }
      this.stoneLight = fixedLight
      this.shadowTime = sim.time
      const fixed = this.fixedShadow
      if (fixed)
        cmd.copyTextureToTexture({ texture: fixed.texture }, { texture: this.shadow }, [
          this.shadow.width,
          this.shadow.height,
        ])
      const pass = beginDepth(this.shadow, fixed ? 'load' : 'clear')
      if (slide) {
        slide.drawStone(pass, p.shadow)
        pass.setVertexBuffer(0, this.stone)
      }
      let start = this.drawGaps(pass, fixed?.spans)
      // Keep all the rocks on the depth-only pipeline. Switch only at the
      // first fan. Any vines or shoots after the fans remain opaque.
      const firstFan = this.hemp[0]?.first
      if (fans && firstFan !== undefined && firstFan < count) {
        if (start < firstFan) pass.draw(firstFan - start, 1, start)
        start = firstFan
        this.fanSun ??= device.createBindGroup({
          layout: p.hempShadow.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: this.uniforms[0]! } },
            { binding: 2, resource: this.shared[1]! },
            { binding: 7, resource: fans },
          ],
        })
        pass.setPipeline(p.hempShadow)
        pass.setBindGroup(0, this.fanSun)
      }
      this.bankVertices(pass, count, density, start)
      if (treeRoots) {
        this.treeSun ??= this.group(p.treeShadow.getBindGroupLayout(0), [{ buffer: this.uniforms[0]! }])
        pass.setBindGroup(0, this.treeSun)
        treeRoots.draw(pass, () => p.treeShadow)
      }
      if (poppies) {
        pass.setPipeline(p.poppyShadow)
        pass.setBindGroup(0, this.plantSun)
        poppies.draw(pass, 'all', false, 1)
      }
      if (grove && s.palmShade > 0) {
        pass.setPipeline(p.groveShadow)
        pass.setBindGroup(0, this.plantSun)
        grove.draw(pass, 'all')
      }
      if (vines) {
        pass.setPipeline(p.vineShadow)
        pass.setBindGroup(0, this.plantSun)
        vines.draw(pass, 'all')
      }
      if (iceCone) {
        pass.setBindGroup(0, this.plantSun)
        iceCone.draw(
          pass,
          () => p.icicleShadow,
          () => p.iceGroundShadow,
          () => p.iceShellShadow,
        )
      }
      if (deer) {
        pass.setBindGroup(0, this.plantSun)
        deer.draw(pass, { body: p.deerShadow, head: p.deerHeadShadow }, wait, () => 2)
      }
      if (redwoods && shaded) {
        pass.setBindGroup(0, this.plantSun)
        redwoods.shine(light, grain)
        redwoods.draw(pass, 'sun', (key, { sun }) => (sun ? p.redwoodSun(key) : undefined))
      }
      if (christmas) {
        pass.setBindGroup(0, this.plantSun)
        christmas.all('sun', this.miniature ? 0 : q + 1)
        christmas.draw(pass, 'sun', (key, { sun }) => (sun ? p.xmasSun(key) : undefined))
      }
      pass.setBindGroup(0, bindings.scan!)
      this.field.draw(pass, p.scanShadow, s.foliage, undefined, fixed ? 'leaves' : 'all')
      if (!fixed) this.stones?.draw(pass, p.scanShadow)
      lipStones?.draw(pass, p.scanShadow)
      pass.end()
      this.shadowKey = shadowKey
      this.shadowWind = plantWind
      this.shadowDrift = drift
    }
    if (redwoods && s.shadows) redwoods.castFar(cmd, this.plantSun, shaded ? p.redwoodFar : undefined)
    const color = (image: GPUTexture, loadOp: GPULoadOp = 'clear'): GPURenderPassColorAttachment => ({
      view: this.view(image),
      loadOp,
      storeOp: 'store',
      clearValue: [0, 0, 0, 1],
    })
    const sceneColors = (target: GPUTexture, load: GPULoadOp = 'load') => {
      const colors = [color(target, load)]
      if (masks) {
        colors.push(color(masks.dry, load), color(masks.wet, load))
        if (masks.matte) colors.push(color(masks.matte, load))
      }
      return colors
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
    const skyKey = fallback ? '' : staticSkyKey(s, fullHeight, mask, lightning.power)
    const captureSky = !sameLight && (!skyKey || skyKey !== bindings.skyKey)
    if (captureSky) {
      for (const [level, view] of bindings.levels.entries()) {
        const pass = cmd.beginRenderPass({
          label: level ? 'Filter sky' : 'Capture sky',
          ...(timer && level === 0 ? timer.start() : {}),
          colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
        })
        pass.setBindGroup(0, bindings.skyInputs[level]!)
        pass.setBindGroup(1, bindings.panorama)
        pass.setPipeline(level === 0 ? base(p.captureSky) : p.filterSky)
        pass.draw(3)
        pass.end()
      }
      bindings.skyKey = skyKey
      this.capturedSky.revision++
      this.capturedSky.azimuth = azimuth
      this.capturedSky.elevation = altitude
      this.capturedSky.rotation = s.skyYaw + s.skyDrift * sim.time
    }
    const clouds = moteBatches(s, sim)
    const drips =
      flowing &&
      s.freeze < 100 &&
      s.maskScale > 0 &&
      s.maskDrips > 0 &&
      Math.round(s.maskFangs) > 0 &&
      s.wetness > 0 &&
      shareOf(s, 'Water') > 0
    const sprayCount = s.freeze < 100 && s.spray > 0 && flowing && !slide ? [2600, 8500, 24000][q]! : 0
    const jets = flowing && s.freeze < 100 ? Math.round(([720, 2450, 7200][q]! * s.jetSpray) / 100) : 0
    const air =
      s.diveEnabled && camera.dive.immersion > 0 && s.freeze < 100 && !s.hardFloor
        ? Math.round(
            (q === 0 ? 1600 : q === 1 ? 4200 : 7500) *
              s.diveBubbles *
              0.01 *
              shareOf(s, 'Water') *
              (diveSamples / 10),
          )
        : 0
    const slideSpray = slide && flowing ? slideDrops(s, q) : 0
    const airBehind = (mirror: boolean) => {
      if (mirror)
        this.noAir ??= device.createTexture({
          size: [1, 1],
          format: DEPTH,
          usage: GPUTextureUsage.TEXTURE_BINDING,
        })
      const depth = this.view(mirror ? this.noAir! : rt.depth)
      let group = this.air.get(depth)
      if (!group) {
        group = device.createBindGroup({ layout: p.airDepth, entries: [{ binding: 2, resource: depth }] })
        this.air.set(depth, group)
      }
      return group
    }
    const drawMotes = (pass: GPURenderPassEncoder, variant: Variant, mirror: boolean) => {
      pass.setPipeline(variant(p.motes))
      pass.setBindGroup(1, airBehind(mirror))
      for (const { count, first } of clouds) pass.draw(6, count, 0, first)
    }
    const drawSpray = (pass: GPURenderPassEncoder, variant: Variant, mirror: boolean) => {
      const veiled = !!mistPlan && !mirror
      if (parted && sprayCount) {
        if (veiled) this.mist!.veil(pass, mistPlan, this.view(rt.depth))
        pass.setPipeline(variant(veiled ? p.mistRockSplash : p.rockSplash))
        const rocks = this.stones!.any
        // Several small bursts need fewer drops each than one big one.
        pass.draw(6, rocks * Math.round(([600, 3600, 8400][q]! * (mirror ? 0.4 : 1)) / (0.6 + 0.4 * rocks)))
      }
      if (slideSpray) {
        if (veiled) this.mist!.veil(pass, mistPlan, this.view(rt.depth))
        pass.setPipeline(variant(veiled ? p.mistSlideSpray : p.slideSpray))
        pass.draw(6, Math.round(slideSpray * (mirror ? 0.4 : 1)))
      }
      if (!sprayCount && !drips && !jets && (mirror || !air)) return
      if (veiled) this.mist!.veil(pass, mistPlan, this.view(rt.depth))
      else pass.setBindGroup(1, airBehind(mirror))
      pass.setPipeline(variant(p.drops(rock, veiled)))
      pass.setIndexBuffer(this.assets.sprite, 'uint16')
      // sprayVS reserves separate instance ranges for spray, bubbles
      // and four pairs of drops. Keep both views on the same IDs.
      if (sprayCount) pass.drawIndexed(6, mirror ? Math.floor(0.4 * sprayCount) : sprayCount)
      if (!mirror && sprayCount && s.bubbleRadius > 0) pass.drawIndexed(6, sprayCount, 0, 0, 32768)
      // World-space bubbles use the same depth-tested transparent pass.
      if (!mirror && air) pass.drawIndexed(6, air, 0, 0, 131072)
      if (drips) pass.drawIndexed(6, 8, 0, 0, 65536)
      if (jets) {
        pass.drawIndexed(6, mirror ? Math.ceil(0.4 * jets) : jets, 0, 0, 65544)
        if (!mirror && s.bubbleRadius > 0) pass.drawIndexed(6, jets, 0, 0, 98312)
      }
    }
    const hearth = s.fire || sim.hearth.state !== 'Ready'
    const race = s.oreForge > 0 && s.tideWheel > 0 && s.forgeRace > 0 && s.freeze < 100
    const tap = s.oreForge > 0 && s.forgeHeat > 0 && s.forgeTap > 0
    const burning = shows('lava fire', lavaBurning(s), '', () => p.warmFire(shaped))
    const flames =
      burning || s.oreForge > 0 || hearth || (burningDrums && s.barrelFlame > 0) || sim.drumFires.steaming
    // Only the opaque logs belong in depth before refraction. Rendering
    // translucent fire against the banks before the pool lets a patch of
    // distant water replace it wherever a gap opens between the logs.
    const drawHeat = (pass: GPURenderPassEncoder, variant: Variant) => {
      if (s.oreForge) {
        pass.setPipeline(variant(p.forgeSparks))
        if (s.forgeHeat > 0) {
          if (s.tideWheel && s.forgeSparks && impactAge < 1) pass.draw(6, Math.ceil(3.6 * s.forgeSparks))
          if (s.forgeBlast) pass.draw(6, Math.ceil(124 * s.forgeBlast), 0, 512)
          if (tap) pass.draw(6, Math.ceil(71 * s.forgeTap), 0, 1536)
        }
        if (race) pass.draw(6, Math.ceil(248 * s.forgeRace), 0, 1024)
      }
      if (hearth) {
        if ((s.fire && sim.quench.burn > 0) || sim.hearth.heat > 0.04) {
          pass.setPipeline(variant(p.flame))
          if (s.fire && sim.quench.burn > 0) pass.draw(6, 1)
          if (sim.hearth.heat > 0.04) pass.draw(6, 1, 0, 1)
        }
        pass.setPipeline(variant(p.plume))
        pass.draw(6, 384)
      }
      if (burningDrums && s.barrelFlame > 0) {
        pass.setPipeline(variant(p.litDrums))
        pass.draw(6, solidCount)
      }
      if (burning) {
        pass.setPipeline(variant(p.lavaFlame))
        for (const [count, first] of lavaFireDraws(s, flowing, q, !!slide)) pass.draw(6, count, 0, first)
      }
      if (sim.drumFires.steaming) {
        pass.setPipeline(variant(p.plume))
        pass.draw(6, 8 * 32, 0, 384)
      }
    }
    const drawFalls = (pass: GPURenderPassEncoder, variant: Variant, m: number, behind: GPUBindGroup) => {
      if (slide) return slide.drawWater(pass, variant(p.slideSheet(stain)))
      pass.setPipeline(variant(p.falls('Curtain', rock, look, stain, boil)))
      pass.setBindGroup(1, behind)
      pass.setIndexBuffer(this.assets.grid(m), gridFormat(m))
      // Write the river and the main jets to the depth buffer once.
      // Fine translucent strands test this surface, but must never
      // carve dark vertical slits through the foam or hide mist.
      const countPerLayer = single ? 1 : 5
      const layered = shareOf(s, 'Water') > 0 && photographic(s)
      // Reuse the central ribbon of the second layer for the back of
      // the water volume. Draw it with depth writes so either bank can
      // see a continuous silhouette without another draw or grid.
      const closed = layered && s.jetBulk > 0
      // The shader clips the two foam skins of pure metal and syrup.
      // Do not submit their indices, especially on macro-size meshes.
      const layers = syrupShare(s) >= 1 || shareOf(s, 'Liquid metal') >= 1 ? 1 : 3
      const opaque = layered ? countPerLayer + Number(closed) : countPerLayer * layers
      pass.drawIndexed(m * m * 6, opaque)
      if (layered && glints) {
        pass.setPipeline(variant(p.falls('Glisten', rock, look, stain, boil)))
        pass.drawIndexed(m * m * 6, countPerLayer * 3 - opaque, 0, 0, opaque)
      }
      if (parted) {
        pass.setPipeline(variant(p.rockSheet))
        pass.draw(15 * 10 * 6, this.stones!.any)
      }
      if (s.freeze > 0) {
        pass.setPipeline(variant(p.ice))
        pass.draw(12 * 18 * 6, single ? 108 : 184)
      }
    }
    this.latest =
      film || layer?.source
        ? undefined
        : {
            s,
            time: sim.time,
            photo: photoOffset,
            mist: mistOffset,
            canopy: canopyOffset,
            mesh: meshSize,
            bind: bindShaded,
          }
    const mirrorScans = !q && !film && !this.miniature ? 'reflection' : 'all'
    // Publish the sunlight volume before any of the three camera passes.
    const mistPlan = misty ? p.mist(rock, fog) : undefined
    if (mistPlan) {
      this.mist!.encode(
        cmd,
        mistPlan,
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
    const roots = treeRoots?.mesh
    const lightGeometry = `${this.area} ${s.basin} ${treeRoots?.revision} ${this.stones?.revision} ${slide?.revision} ${!!this.uploadQueue}`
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
      { vertices: this.stone, triangles: this.counts[0]! / 3, beside: !!slide },
    ]
    this.lightGrid?.build(cmd, lightGeometry, s.basin, supports)
    const stands = strands && coated.length > 0 && !this.uploadQueue
    if (this.moss && stands) {
      this.moss.stand(
        cmd,
        p.strandSteps(),
        p.strandFrame,
        lightGeometry,
        supports,
        this.uniforms.slice(0, mirrorPass && !formsOnly ? 2 : 1),
        this.shared[0]!,
        this.shared[1]!,
        this.contact,
      )
    } else if (!waits) this.moss?.fell()
    // Render the off-camera environment from the liquid group itself.
    // Keep the reflective forms out of their own probe.
    if (!local) {
      this.field.releaseLocal()
      if (this.banks.length > 2) this.banks.length = 2
    } else {
      const m = subdivisions[1]!
      redwoods?.surround()
      local.capture(
        cmd,
        bindView,
        this.frameData,
        uniformLength,
        photoOffset,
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
          if (poppies) {
            pass.setPipeline(p.poppies)
            poppies.draw(pass, 'all', false, 0)
          }
          if (grove) {
            pass.setPipeline(p.grove)
            grove.draw(pass, 'all')
          }
          if (vines) {
            pass.setPipeline(p.vines)
            vines.draw(pass, 'all')
          }
          if (deer) {
            deer.draw(pass, { body: p.deer, head: p.deerHead }, wait, () => 3)
          }
          redwoods?.draw(pass, 'around', key => p.redwood(key))
          christmas?.all('around', 0)
          christmas?.draw(pass, 'around', key => p.xmas(key))
          pass.setPipeline(base(p.sky))
          pass.setBindGroup(1, bindings.panorama)
          pass.draw(3)
          this.assets.props.draw(pass, s, birdLevel, true, ordinary, sim, plainPalms)
          // The pool and sphere probes include the falls. Bind the fallback
          // cube while drawing the curtain so the pass cannot sample itself.
          if ((spheres?.capture || survey) && falls && slide) slide.drawWater(pass, p.slideSheet(stain))
          else if ((spheres?.capture || survey) && falls) {
            pass.setPipeline(base(p.falls('Curtain', rock, look, stain, boil)))
            pass.setBindGroup(1, bindings.curtain)
            pass.setIndexBuffer(this.assets.grid(m), gridFormat(m))
            pass.drawIndexed(m * m * 6, single ? 1 : 5)
            if (s.freeze > 0) {
              pass.setPipeline(p.ice)
              pass.draw(12 * 18 * 6, single ? 108 : 184)
            }
          }
          if (solidCount) {
            pass.setPipeline(p.bodies)
            drawSolids(pass, instances)
          }
          if (floor) {
            pass.setPipeline(p.bank('floor', this.own))
            pass.setBindGroup(1, this.assets.bankPasses[0]!)
            pass.setIndexBuffer(this.indices!, gridFormat(grid.n))
            pass.drawIndexed(grid.n * grid.n * 6)
          }
          pass.setPipeline(p.probePool)
          pass.setBindGroup(1, probeInputs)
          pass.setIndexBuffer(this.indices!, gridFormat(grid.n))
          pass.drawIndexed(grid.n * grid.n * 6)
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
    const startOnView = !captureSky && !mistPlan
    for (let i = mirrorPass ? 1 : 0; i >= 0; i--) {
      const variant = i ? base : primary
      let pass = cmd.beginRenderPass({
        ...(i
          ? timer?.pass('Reflection', startOnView)
          : timer && startOnView && !mirrorPass
            ? timer.start()
            : {}),
        colorAttachments: i
          ? [formsOnly ? { ...color(rt.mirror), clearValue: [0, 0, 0, 0] } : color(rt.mirror)]
          : sceneColors(rt.opaque, 'clear'),
        depthStencilAttachment: z(i ? rt.mirrorZ : rt.depth),
      })
      pass.setBindGroup(0, globals[i]!)
      if (i && formsOnly) {
        spheres!.draw(pass, p, ordinary)
        pass.end()
        continue
      }
      pass.setVertexBuffer(0, this.stone)
      const vp = i && batch && film ? film.reference.vp : camera.vp
      // The bed and ridge go down before the foreground. Prime their
      // occluders first, within the geometry budget (reviews/LOW-GPU.md).
      // The reflection does the same, by its own size.
      const bank = this.banks[i]!
      const pixels = i ? rt.mirror.width * rt.mirror.height : w * h
      const fill = this.miniature ? 'skip' : bankFill(q, pixels, this.counts[0]!, camera.camera.fov)
      const hidden = bank.project(this.architecture.bounds, s, vp, fill === 'foreground')
      if (fill !== 'skip') this.drawBanks(pass, this.counts[0]!, density, true, variant, bank.depthGaps)
      this.drawBanks(pass, count, density, false, variant, hidden)
      if (floor && !i) {
        pass.setPipeline(variant(p.bank('floor', this.own)))
        pass.setBindGroup(1, this.assets.bankPasses[0]!)
        pass.setIndexBuffer(this.indices!, gridFormat(grid.n))
        pass.drawIndexed(grid.n * grid.n * 6)
      }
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
      if (grove) {
        grove.aim(
          i ? 'mirror' : 'camera',
          s,
          vp,
          camera.camera.position,
          plantPixels * [0.6, 1, 1.3][q]!,
          this.miniature || !q ? 0 : i ? 1 : 2,
        )
        pass.setPipeline(variant(p.grove))
        grove.draw(pass, i ? 'mirror' : 'camera')
      }
      if (poppies) {
        const finest = this.miniature ? 1 : i ? q : q ? 3 : 2
        poppies.aim(
          i ? 'mirror' : 'camera',
          s,
          vp,
          camera.camera.position,
          plantPixels * [0.6, 1, 1.4][q]!,
          finest,
        )
        pass.setPipeline(variant(p.poppies))
        poppies.draw(pass, i ? 'mirror' : 'camera', s.poppyDew > 0)
      }
      if (vines) {
        const view = i ? 'mirror' : 'camera'
        vines.aim(
          view,
          s,
          vp,
          camera.camera.position,
          perMeter * [0.6, 1, 1.4][q]!,
          this.miniature || !q || i ? 2 : 3,
        )
        if (!i) {
          pass.setPipeline(variant(p.vineLee))
          vines.shade(pass, view)
        }
        pass.setPipeline(variant(p.vines))
        vines.draw(pass, view)
      }
      if (deer) {
        const eye = camera.camera.position,
          coarsest = this.miniature || !q ? 1 : 0
        // The height of the animal in pixels chooses its skin.
        deer.draw(
          pass,
          {
            body: variant(p.deer),
            head: variant(p.deerHead),
            hair: variant(p.deerHair),
            ...(i ? {} : { fur: variant(p.deerFur) }),
            ground: variant(p.deerGround),
          },
          wait,
          ({ x, y, z, size }) => {
            const tall = (size * perMeter) / Math.max(0.3, Math.hypot(x - eye.x, y + 0.7 - eye.y, z - eye.z))
            return Math.max(coarsest, i, tall > 850 ? 0 : tall > 280 ? 1 : tall > 90 ? 2 : 3)
          },
        )
      }
      if (redwoods) {
        redwoods.aim(
          i ? 'mirror' : 'camera',
          s,
          vp,
          camera.camera.position,
          plantPixels,
          i ? Math.min(1, grain) : grain,
        )
        redwoods.draw(pass, i ? 'mirror' : 'camera', key => variant(p.redwood(key)))
      }
      const trimmed = i ? 'mirror' : 'camera'
      christmas?.aim(
        trimmed,
        s,
        vp,
        camera.camera.position,
        plantPixels * [0.6, 1, 1.3][q]!,
        this.miniature ? 0 : q + 1,
      )
      christmas?.draw(pass, trimmed, key => variant(p.xmas(key)))
      iceFront?.drawSolid(
        pass,
        () => variant(p.frontIce),
        () => variant(p.frontBerg),
        i ? undefined : () => variant(p.frontSea),
      )
      // Opaque depth rejects hidden sky fragments before atmospheric shading.
      // Transparent props still need the sky in their background.
      pass.setPipeline(variant(p.sky))
      pass.setBindGroup(1, bindings.panorama)
      pass.draw(3)
      iceFront?.drawWater(
        pass,
        () => variant(p.frontFall),
        () => variant(p.frontMist),
      )
      christmas?.draw(pass, trimmed, key => variant(p.xmas(key)), true)
      // Soft edges of moss blend over the stone and the sky behind it.
      if (this.moss) {
        pass.setBindGroup(1, this.moss.groups[i]!)
        for (const plant of this.moss.plants) {
          pass.setVertexBuffer(0, this.stone)
          pass.setPipeline(variant(p.coat(plant, slide ? 'Beside' : 'Bank')))
          const first = this.drawGaps(pass, hidden)
          // Moss has a second layer that lines the gaps between its raised faces.
          // The mirror is too soft to show them.
          const layers = plant === 'moss' && !i ? 2 : 1
          if (first < this.counts[0]!) pass.draw(this.counts[0]! - first, layers, first)
          const scan = variant(p.coat(plant, 'Scan'))
          this.field.draw(pass, scan, false, projected, i ? mirrorScans : 'all')
          this.stones?.draw(pass, scan, close)
          treeRoots?.draw(pass, () => variant(p.coat(plant, 'Root')))
          slide?.drawStone(pass, variant(p.coat(plant, 'Slide')), layers)
        }
        if (stands) this.moss.drawStrands(pass, () => variant(p.mossStrands), i)
      }
      this.assets.props.draw(
        pass,
        s,
        birdLevel,
        !!i,
        variant,
        sim,
        plainPalms,
        finePixels ? { roots: this.rooted, eye: camera.camera.position, pixels: finePixels } : undefined,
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
        const m = subdivisions[i]!
        if (!i && solid) {
          // The final target is free until we shade the pool. Reuse it as
          // the image behind the sheet. No extra full-resolution allocation.
          pass.end()
          cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
          cmd.copyTextureToTexture({ texture: rt.depth }, { texture: solid }, [w, h])
          pass = cmd.beginRenderPass({
            label: 'Refracting waterfall',
            colorAttachments: sceneColors(rt.opaque),
            depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
          })
          pass.setBindGroup(0, globals[0]!)
        }
        drawFalls(pass, variant, m, i ? bindings.curtain : curtain)
        if (i) drawSpray(pass, variant, true)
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
      if (i && clouds.length) drawMotes(pass, variant, true)
      if (s.barrelCount > 0) {
        pass.setPipeline(variant(p.barrels))
        pass.draw(6, Math.round(s.barrelCount))
      }
      if (crown) {
        pass.setPipeline(variant(p.crown))
        pass.draw(96 * 6, 8)
      }
      pass.end()
      if (i && reflectedColumns) {
        // Borrow Bloom before the camera needs it. The pool then distorts
        // and weights this light exactly once, along with the reflected bank.
        const layer = cmd.beginRenderPass({ label: 'Reflected shafts', colorAttachments: [color(rt.glow)] })
        layer.setPipeline(p.reflectedColumns)
        layer.setBindGroup(0, bindings.mirrorPost)
        layer.setBindGroup(1, bindings.columnDepth)
        layer.draw(3)
        layer.end()
        const composite = cmd.beginRenderPass({
          label: 'Shafts behind mist',
          colorAttachments: [color(rt.mirror, 'load')],
        })
        composite.setPipeline(p.addColumns)
        composite.setBindGroup(0, bindings.mirrorPost)
        composite.setBindGroup(1, bindings.columnLayer)
        composite.draw(3)
        composite.end()
      }
      if (i && mistPlan) {
        const layer = cmd.beginRenderPass({
          label: 'Mist reflection',
          colorAttachments: [color(rt.mirror, 'load')],
        })
        layer.setBindGroup(0, globals[1]!)
        this.mist!.draw(layer, mistPlan, p.mistLayer(fog), this.view(rt.mirrorZ), 1)
        layer.end()
      }
      if (i && forest) {
        const layer = cmd.beginRenderPass({
          label: 'Forest fog reflection',
          colorAttachments: [color(rt.mirror, 'load')],
        })
        layer.setBindGroup(0, globals[1]!)
        forest.draw(layer, p.redwoodAirLayer, this.view(rt.mirrorZ), 1)
        layer.end()
      }
    }
    cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
    if (this.sunMap && rayInput && !sameLight) {
      const prepare = cmd.beginComputePass({ label: 'Refracting surface', ...timer?.pass('Wave normals') })
      prepare.setPipeline(p.rayGrid)
      prepare.setBindGroup(0, bindings.rayView!)
      prepare.setBindGroup(1, rayInput)
      prepare.dispatchWorkgroups(Math.ceil((grid.n + 1) ** 2 / 64))
      prepare.end()
      const beam = cmd.beginRenderPass({
        label: 'Sun ray footprints',
        ...timer?.pass('Caustics'),
        colorAttachments: [color(this.sunMap)],
      })
      beam.setPipeline(p.rayLight)
      beam.setBindGroup(0, globals[0]!)
      beam.setBindGroup(1, bindings.rays!)
      beam.setIndexBuffer(this.indices!, gridFormat(grid.n))
      beam.drawIndexed(grid.n * grid.n * 6, optics[3] ? 3 : 1)
      beam.end()
    }
    if (!sameLight)
      bindings.frozen = frozen ? { batch: frozen, time: sim.time, waves: grid.current, mask } : undefined
    let water = cmd.beginRenderPass({ colorAttachments: sceneColors(rt.color), ...timer?.pass('Pool') })
    water.setPipeline(primary(p.poolWater(this.own.includes('lake'), stain)))
    water.setBindGroup(0, poolFrame)
    water.setBindGroup(1, waterGroup(cube))
    water.setIndexBuffer(this.indices!, gridFormat(grid.n))
    water.drawIndexed(grid.n * grid.n * 6)
    if (slide?.levels.clear && (flowing || s.freeze > 0)) {
      water.end()
      cmd.copyTextureToTexture({ texture: rt.color }, { texture: rt.opaque }, [w, h])
      const over = cmd.beginRenderPass({
        label: 'Water in front of the pool',
        colorAttachments: sceneColors(rt.color),
        depthStencilAttachment: { view: this.view(rt.depth), depthReadOnly: true },
      })
      over.setBindGroup(0, globals[0]!)
      over.setBindGroup(1, bindings.poolCover)
      slide.drawWater(over, primary(p.slideOver(stain)))
      over.end()
      water = cmd.beginRenderPass({ colorAttachments: sceneColors(rt.color) })
    }
    // Mist lies over the pool and reads the depth of everything behind it.
    const layMist = (pass: GPURenderPassEncoder) => {
      if (mistPlan) this.mist!.draw(pass, mistPlan, primary(p.mistLayer(fog)), this.view(rt.depth))
      forest?.draw(pass, primary(p.redwoodAirLayer), this.view(rt.depth))
    }
    const edges = leafEdges || bambooEdges
    if (!edges && (mistPlan || forest)) {
      water.setBindGroup(0, globals[0]!)
      layMist(water)
    }
    water.end()
    if (edges) {
      const pass = cmd.beginRenderPass({
        colorAttachments: sceneColors(rt.color),
        depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
      })
      pass.setBindGroup(0, globals[0]!)
      if (leafEdges) this.field.draw(pass, primary(p.poolLeaves), true, seenLeaves, 'leaves')
      if (bambooEdges) this.drawBamboo(pass, primary)
      pass.end()
      // Mist can hang in front of the leaves, so it goes over their edges too.
      if (mistPlan || forest) {
        const mist = cmd.beginRenderPass({ colorAttachments: sceneColors(rt.color) })
        mist.setBindGroup(0, globals[0]!)
        layMist(mist)
        mist.end()
      }
    }
    // Fog goes by the depth behind a pixel, so the soft edges of the redwoods' leaves come after it.
    if (redwoods?.blends) {
      const pass = cmd.beginRenderPass({
        label: 'Redwood edges',
        colorAttachments: sceneColors(rt.color),
        depthStencilAttachment: { ...z(rt.depth), depthLoadOp: 'load' },
      })
      pass.setBindGroup(0, globals[0]!)
      redwoods.blend(pass, key => primary(p.redwood(key)), forest?.haze)
      pass.end()
    }
    // At full quality, the rear interface also sees the pool. The
    // cheaper path samples the opaque world with the waterfall intact.
    if (spheres && q && !this.miniature) {
      cmd.copyTextureToTexture({ texture: rt.color }, { texture: rt.opaque }, [w, h])
    }
    if (burning) {
      this.fireMap ??= new FireMap(device, p)
      this.fireMap.draw(cmd, globals[0]!)
    }
    // All overlays share color and depth. Preserve draw order without
    // storing and reloading both attachments between effects.
    const drops = bodyCount - solidCount
    const leaves = s.foliage && s.leafFall > 0
    const rain = precipitationCount(s)
    const contacts = !this.miniature && rainOnWater(s) ? grid.rain.prepare(device, camera.pictureTime) : 0
    if (
      spheres ||
      flames ||
      heat.heat ||
      drops ||
      leaves ||
      rain ||
      contacts ||
      sprayCount ||
      slideSpray ||
      drips ||
      jets ||
      air ||
      clouds.length
    ) {
      const overlay = (depth: GPURenderPassDepthStencilAttachment) => {
        const pass = cmd.beginRenderPass({
          colorAttachments: sceneColors(rt.color),
          depthStencilAttachment: depth,
        })
        pass.setBindGroup(0, globals[0]!)
        return pass
      }
      const over = { ...z(rt.depth), depthLoadOp: 'load' } as const
      // Drifting air reads the depth that it is tested against.
      const still = { view: this.view(rt.depth), depthReadOnly: true } as const
      let pass = overlay(spheres || flames ? over : still)
      if (spheres) spheres.draw(pass, p, primary)
      if (flames) drawHeat(pass, primary)
      if (burning && this.fireMap) {
        // Fire near the camera stops at solid things, so it reads the depth
        // that it is tested against.
        pass.end()
        pass = overlay(still)
        if (flowing && !slide) {
          pass.setPipeline(primary(p.lavaStrands))
          pass.draw(nearFire.strandVertices, nearFire.streams * nearFire.layers)
        }
        pass.setPipeline(primary(p.lavaBlaze))
        pass.setBindGroup(1, this.fireMap.inputs(still.view))
        pass.draw(nearFire.boxVertices, nearFire.boxes)
      } else if (spheres || flames) {
        pass.end()
        pass = overlay(still)
      }
      // Composite airborne particles over the pool. In the refraction
      // source their transparent pixels were overwritten at the waterline.
      if (contacts) {
        pass.setPipeline(primary(p.rainContacts))
        grid.rain.draw(pass, contacts, q > 0)
      }
      drawSpray(pass, primary, false)
      if (clouds.length) drawMotes(pass, primary, false)
      if (heat.heat || drops) {
        pass.end()
        pass = overlay(over)
      }
      if (heat.heat) {
        pass.setPipeline(primary(p.bubble))
        pass.draw(q === 0 ? 12 * 6 * 6 : 24 * 10 * 6, s.ventCount)
        pass.setPipeline(primary(p.vapor))
        pass.draw(6, s.ventCount * 10)
      }
      if (drops) {
        pass.setPipeline(primary(p.glass))
        pass.setBindGroup(1, bindings.lens)
        pass.draw(6, drops, 0, solidCount)
      }
      if (leaves || rain) {
        pass.setPipeline(primary(p.weather))
        if (leaves) pass.draw(6, 860)
        if (rain) {
          pass.setIndexBuffer(this.assets.sprite, 'uint16')
          pass.drawIndexed(6, rain, 0, 0, 860)
        }
      }
      pass.end()
    }
    // Glass has finished reading the opaque target. Shade and glow go on
    // before a second scene is handed over, so a transition shows them too.
    const relief = {
      contact: s.contactShade / 100,
      local: (s.localContrast / 100) * filmWet,
      reach: (s.bloomReach / 100) * (s.bloom / defaults.bloom),
    }
    if (!maskPreview && (relief.contact || relief.local || relief.reach)) {
      this.relief ??= new Relief(device, this.uniforms[0]!)
      // The first eight levels belong to Bloom, and so does the first bit.
      const zones = masks && sends[0]! & 1 ? { maps: masks, levels: sends.slice(4, 12) } : undefined
      this.relief.draw(cmd, rt.color, rt.depth, rt.opaque, relief, zones)
      cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: rt.color }, [w, h])
    } else this.relief?.rest()
    // Refraction samples the second world's linear radiance directly.
    // Avoid a spare full-size texture, second shutter and double tonemapping.
    if (layer?.source) {
      device.queue.submit([cmd.finish()])
      this.patterns?.submitted()
      this.sampledGrade = undefined
      this.colorScope?.invalidate()
      if (!batch || !reflect) this.photoMirror = undefined
      else if (mirrorPass) this.photoMirror = { batch, target: rt.mirror, time: sim.time }
      return rt.color
    }
    // Reuse the opaque target as the graded input to the optional pixel
    // format pass, even at 16K.
    const filtered = !maskPreview && (displayActive(s) || digital || analog)
    const postPass = (
      target: GPUTexture,
      pipeline: GPURenderPipeline,
      inputs: GPUBindGroup,
      vertices = 3,
      instances = 1,
    ) => {
      const pass = cmd.beginRenderPass({
        ...(timer && !display && target === output ? timer.end() : {}),
        colorAttachments: [color(target)],
      })
      pass.setPipeline(pipeline)
      pass.setBindGroup(0, bindings.post)
      pass.setBindGroup(1, inputs)
      pass.draw(vertices, instances)
      pass.end()
    }
    if (!film && !inspecting && this.history && bindings.shutter) {
      postPass(rt.opaque, p.shutter, bindings.shutter)
      cmd.copyTextureToTexture({ texture: rt.opaque }, { texture: this.history }, [w, h])
    }
    if (!maskPreview && (s.bloom || s.shafts || columns || moonBeam || halation || s.lampMist)) {
      if (scatter) {
        postPass(rt.glow, p.highlights, bindings.bright)
        postPass(rt.horizontalGlow!, p.horizontalGlow, bindings.horizontalGlow)
      }
      // Finish the vertical blur before adding shafts and haze.
      postPass(rt.glow, p.bloom, bindings.verticalGlow)
    }
    // The mixer's effects come last, over a finished picture of their own.
    const effects =
      !maskPreview && videoEffectsActive(s) ? (this.videoEffects ?? new VideoEffects(device)) : undefined
    if (effects) this.videoEffects = effects
    else this.videoEffects?.rest()
    const finished = effects?.input(output) ?? output
    const target = filtered ? rt.opaque : finished
    const finalPass = drawingLooks.some(mode => mode === s.look)
      ? p.drawingOutput(target.format)
      : target.format === FLOAT
        ? p.extended
        : p.output
    postPass(target, finalPass, bindings.finish)
    if (filtered) {
      // The scene and bed targets are free after grading. Alternate them so
      // that non-temporal programmes never allocate another full-size image.
      if (digital) {
        postPass(
          rt.color,
          p.dataBus,
          packetReady ? bindings.processor(false, this.packets.texture) : bindings.display,
        )
        if (recording) this.packets.capture(cmd, rt.color, sim.time)
      }
      if (analog) {
        const out = digital ? rt.opaque : rt.color
        const source = digital ? bindings.finish : bindings.display
        postPass(out, p.rack, returnReady ? bindings.processor(digital, this.returnLoop.texture) : source)
        if (recording) this.returnLoop.capture(cmd, out, sim.time)
      }
      let fromColor = digital !== analog
      if (riftActive(s)) {
        postPass(
          fromColor ? rt.opaque : rt.color,
          p.rescan,
          fromColor ? bindings.finish : bindings.display,
          2 * (scanSegments + 1),
          Math.round(s.rackLines),
        )
        fromColor = !fromColor
      }
      postPass(
        finished,
        finished.format === FLOAT ? p.displayHDR : p.display,
        fromColor ? bindings.finish : bindings.display,
      )
    }
    effects?.draw(cmd, output, s, film ? undefined : sim.signalTime, sim.paused, {
      film,
      ends: timer && !display ? timer.end() : {},
    })
    display?.encode(cmd, timer)
    timer?.encode(cmd)
    device.queue.submit([cmd.finish()])
    this.patterns?.submitted()
    this.sampledGrade = film || inspecting ? undefined : s.neutralCut
    this.colorScope?.invalidate()
    if (!batch || !reflect) this.photoMirror = undefined
    else if (mirrorPass) this.photoMirror = { batch, target: rt.mirror, time: sim.time }
    if (timer && sampleTime) void timer.measure(sampleTime)
  }
}
