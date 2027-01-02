import type { LandPart } from '@waterfallsim/studio/scene/land-parts'
import type { FallsLook } from '@waterfallsim/studio/scene/real-falls'
import { orderedPasses, SurfaceRefinement } from '@waterfallsim/studio/scene/render-priority'
import { firPasses, xmasPasses } from '@waterfallsim/studio/graphics/christmas/passes'
import { CoveragePipelines, ordinary, type Variant } from '@waterfallsim/studio/graphics/coverage'
import type { CoatPlant, CoatSupport } from '@waterfallsim/studio/graphics/moss-coat'
import { warmMossTiles } from '@waterfallsim/studio/graphics/moss-tiles'
import { takeQuickPack } from '@waterfallsim/studio/graphics/first-device'
import { exposePipelines, pipelineCache } from '@waterfallsim/studio/graphics/pipeline-cache'
import type { SceneProp } from '@waterfallsim/studio/graphics/props'
import { redwoodPasses } from '@waterfallsim/studio/graphics/redwoods/passes'
import {
  type BankPass,
  type FallsLayer,
  type FirstPass,
  fallsPass,
  firstParts,
  firstPasses,
  type LandPass,
  landForms,
  type OpeningDetails,
  quickPasses,
  type StainedPass,
  scenePasses,
} from '@waterfallsim/studio/graphics/scene-passes'
import type { Rock } from '@waterfallsim/studio/graphics/shader-library'

export {
  type BankPass,
  fallsPass,
  type LandPass,
  type OpeningDetails,
} from '@waterfallsim/studio/graphics/scene-passes'
export type { Rock } from '@waterfallsim/studio/graphics/shader-library'

type Effect =
  | 'shadow'
  | 'scanShadow'
  | ReturnType<typeof fallsPass>
  | 'leafEdges'
  | 'poolLeaves'
  | 'leafWeather'
  | 'rayLight'
  | 'highlights'
  | 'horizontalGlow'
/** The sun reaches every scene. The rest belongs to the scene of a plain visit. */
export const commonEffects: readonly Effect[] = ['shadow', 'scanShadow']
export const openingEffects: readonly Effect[] = [
  'realCurtain',
  'realGlisten',
  ...commonEffects,
  'leafWeather',
  'leafEdges',
  'poolLeaves',
  'rayLight',
  'highlights',
  'horizontalGlow',
]

/** Submit the shared passes and whatever the opening scene is known to add. */
export function startPlan(
  device: GPUDevice,
  format: GPUTextureFormat,
  effects = commonEffects,
  plain = effects === openingEffects,
  sheet: FallsLook | null = null,
  quick = false,
) {
  const plan = pipelinePlan(device, format, plain, null, quick)
  // A late start knows the actual sheet. Use the hint cache so overlapping
  // scene preparation joins that same job even while it is still running.
  const hints: typeof effects = sheet === null ? effects : [fallsPass('Curtain', 'clear', sheet), ...effects]
  const shared = plan.prepare(false, hints)
  // Device loss can retire this plan while the terrain still loads. A
  // renderer that takes it will receive the original error when it awaits it.
  void shared.catch(() => {})
  return { library: plan.library, shared }
}

const detailOrder = orderedPasses(firstPasses)

// At zero strength the photographic sheet draws ordinary glass. Rock contact
// and dye are uniform switches, so both depth states can stay resident.
const contactSheets = {
  curtain: 'struckRealCurtain',
  glisten: 'struckRealGlisten',
  struckCurtain: 'struckRealCurtain',
  struckGlisten: 'struckRealGlisten',
  realCurtain: 'struckRealCurtain',
  realGlisten: 'struckRealGlisten',
} as const

function hasDetail(key: string, needs?: OpeningDetails): key is FirstPass {
  return !!needs && Object.hasOwn(firstParts, key) && !!needs[key as FirstPass]
}

export type ScenePipelines = ReturnType<typeof pipelinePlan>['library']

export function pipelinePlan(
  device: GPUDevice,
  format: GPUTextureFormat,
  plain = false,
  initialLook: FallsLook | null = '',
  quick = false,
) {
  function contactSheet(pass: string, dye = false) {
    if (!plain || !Object.hasOwn(contactSheets, pass)) return
    // Quick replaces only the dry, free photographic sheet. Dye restores
    // full detail, which the contact shader already has in both layers.
    if (quick && !dye && (pass === 'realCurtain' || pass === 'realGlisten')) return
    return contactSheets[pass as keyof typeof contactSheets]
  }
  const sharedSheet = <K extends keyof typeof effects>(pass: K) => contactSheet(pass) ?? pass
  const firstCurtain =
    initialLook === null ? undefined : sharedSheet(fallsPass('Curtain', 'clear', initialLook))
  const specs = scenePasses(device, format, plain, quick)
  const {
    core,
    named,
    effects,
    detailed,
    rainSky,
    landSpec,
    stainedSpec,
    boilingSpec,
    propDescriptor,
    drawing,
    rayGridSpec,
    mist,
    boilingMist,
    strandSteps,
    redwood,
    redwoodSun,
    redwoodAir,
    redwoodBark,
    xmas,
    xmasSun,
  } = specs
  const firefox = /Firefox\//.test(globalThis.navigator?.userAgent)
  const variants = new CoveragePipelines(device, firefox)
  const opening = new WeakMap<GPURenderPipeline, FirstPass>()
  function track(key: string, pipeline: GPURenderPipeline) {
    if (plain && Object.hasOwn(firstParts, key)) opening.set(pipeline, key as FirstPass)
    return pipeline
  }
  const cache = pipelineCache(variants, track)
  const { optional, warm } = cache

  const propKey = (item: SceneProp) => 'prop:' + item.module + ':' + item.vertex + ':' + item.fragment
  let rayGrid: GPUComputePipeline | undefined
  let preparingRays: Promise<void> | undefined
  const effect = (key: keyof typeof effects) => optional(key, effects[key])
  const redwoodShadows = () => [
    () => warm('redwoodFar', effects.redwoodFar),
    ...[...redwoodPasses].flatMap(([key, { sun }]) =>
      sun ? [() => warm(`redwood sun ${key}`, redwoodSun(key))] : [],
    ),
  ]
  const stained = (pass: StainedPass) => optional(`stained ${pass}`, stainedSpec(pass))
  const boilingKey = (part: FallsLayer, rock: Rock, look: FallsLook, stain: boolean) =>
    `boiling ${stain ? 'stained ' : ''}${fallsPass(part, rock, look)}`
  const lands = new Map<string, Promise<void> | undefined>()
  let refinement: SurfaceRefinement | undefined
  const refined = new Map<FirstPass, GPURenderPipeline>()
  // A hint and the eventual draw must choose the same descriptor and key.
  const detail = (pass: FirstPass, needs: OpeningDetails): Parameters<typeof optional> => {
    const mode = needs[pass] === 'dye' ? 'dye' : 'complete'
    const contact = mode === 'dye' && contactSheet(pass, true)
    if (contact) return [contact, effects[contact]]
    return [`${mode} ${pass}`, detailed(pass, mode)]
  }
  const library = {
    ...specs.layouts.groups,
    format,
    plain,
    quick: plain && quick,
    refineFrame(at: number, eligible: boolean) {
      refinement?.frame(at, eligible && !variants.busy, index => {
        const pass = quickPasses[index]!
        const key = 'refined ' + pass
        return warm(key, detailed(pass, 'refined'))?.then(() => {
          const pipeline = cache.get(key)
          if (pipeline) refined.set(pass, pipeline)
          return !!pipeline
        })
      })
    },
    warmDetails(needs: OpeningDetails, shaped?: boolean) {
      if (needs.rain) {
        warm('rain sky', rainSky('sky'), shaped)
        warm('rain captureSky', rainSky('captureSky'))
      }
      for (const key of detailOrder)
        if (needs[key]) warm(...detail(key, needs), key === 'captureSky' ? undefined : shaped)
    },
    /** Resolve the material before choosing the matching mask attachments.
     * A second renderer or a reflection may use a different scene this frame. */
    forView(needs: OpeningDetails | undefined, target: Variant = ordinary): Variant {
      // A refined pass becomes visible only after asynchronous installation.
      // Coverage attachments keep their already-prepared variants.
      const useRefined = target === ordinary && refined.size > 0
      if (!needs || (!useRefined && !needs.rain && !firstPasses.some(key => needs[key]))) return target
      return pipeline => {
        const key = opening.get(pipeline)
        if (key && needs[key]) return target(optional(...detail(key, needs)))
        if (needs.rain && (key === 'sky' || key === 'captureSky'))
          return target(optional(`rain ${key}`, rainSky(key)))
        if (key && useRefined) return refined.get(key) ?? pipeline
        return target(pipeline)
      }
    },
    masked: variants.masked,
    shaped: variants.shaped,
    warmCoverage: (pipeline: GPURenderPipeline, shaped: boolean) => variants.warm(pipeline, shaped),
    warm(key: keyof typeof effects, shaped?: boolean) {
      if (plain && !quick && key === 'struckSpray') {
        if (shaped !== undefined && built.spray) return variants.warm(built.spray, shaped)
        return
      }
      const sheet = sharedSheet(key)
      return warm(sheet, effects[sheet], shaped)
    },
    settled: () => variants.settled(),
    gather: (hints: () => void, mode?: boolean | 'cut') => variants.gather(hints, mode),
    get compiling() {
      return variants.busy
    },
    lookAhead: (hints: () => void) => variants.lookAhead(hints),
    /** A grove of redwoods compiles dozens of passes, so looking ahead leaves it alone. */
    get lookingAhead() {
      return variants.ahead
    },
    /** A phone compiles one after another, and nothing ahead. */
    get oneByOne() {
      return variants.oneByOne
    },
    ready: (hints: () => void) => variants.ready(hints),
    // A slider can switch on the sheet, pool and lighting together. Leave
    // windows with their own batching and start required terrain passes now.
    readyForEdit: (hints: () => void) => variants.ready(hints, true),
    /** Compile passes that keep their own pipelines. */
    warmOwn(key: string, start: (inTurn: typeof variants.inTurn) => Promise<unknown> | undefined) {
      const job = variants.begin(key, () => start(step => variants.paced(() => variants.inTurn(step))))
      if (job) variants.need(job)
    },
    warmProp: (item: SceneProp, shaped?: boolean) => warm(propKey(item), () => propDescriptor(item), shaped),
    prop: (item: SceneProp) => optional(propKey(item), () => propDescriptor(item)),
    get rayGrid() {
      rayGrid ??= device.createComputePipeline(rayGridSpec)
      return rayGrid
    },
    warmRayGrid() {
      if (rayGrid || !device.createComputePipelineAsync) return
      preparingRays ??= variants.begin('rayGrid', () =>
        variants
          .inTurn(() => device.createComputePipelineAsync(rayGridSpec))
          .then(
            pipeline => {
              rayGrid ??= pipeline
            },
            () => {
              preparingRays = undefined
            },
          ),
      )
      if (preparingRays) variants.queue(preparingRays)
    },
    strandSteps,
    /** What moss draws and computes before its first frame, and before it stands up. */
    warmMossWork(stands: boolean) {
      this.warmOwn('moss tiles', inTurn => warmMossTiles(device, inTurn))
      if (stands) this.warmOwn('moss strand steps', inTurn => strandSteps().warm(inTurn))
    },
    /** One plant over one kind of support. */
    coat: (plant: CoatPlant, support: CoatSupport) => effect(`${plant}${support}`),
    xmas: (key: string) => optional(`christmas ${key}`, xmas(key)),
    xmasSun: (key: string) => optional(`christmas sun ${key}`, xmasSun(key)),
    /** The same, or nothing while it is still compiling. */
    xmasIfReady: (key: string) => cache.get(`christmas ${key}`),
    /** Every pass of a Christmas tree. A window shows the bare tree first, so nothing else compiles beside it. */
    warmXmas(shadows: boolean, shaped?: boolean, bareFirst = false) {
      const start = (key: string) => () => warm(`christmas ${key}`, xmas(key), shaped)
      const starts = [...xmasPasses].flatMap(([key, { sun }]) => [
        start(key),
        ...(shadows && sun ? [() => warm(`christmas sun ${key}`, xmasSun(key))] : []),
      ])
      // Looking ahead starts one pass at a time by itself.
      if (variants.ahead) {
        for (const begin of starts) begin()
        return
      }
      // All at once would hold up the picture, and one by one takes longer than three together.
      const inThrees = (all: typeof starts) =>
        variants.spread(
          Array.from({ length: Math.ceil(all.length / 3) }, (_, i) => all.slice(3 * i, 3 * i + 3)).map(
            three => () => {
              const jobs = three.flatMap(begin => begin() ?? [])
              return jobs.length ? Promise.allSettled(jobs) : undefined
            },
          ),
        )
      if (bareFirst) variants.queue(inThrees(firPasses.map(start)).then(() => inThrees(starts)))
      else void inThrees(starts)
    },
    /** What a grove needs to bind its trees. */
    get redwoodLayouts() {
      return { ...specs.layouts.redwoods, bake: redwoodBark() }
    },
    get redwoodAir() {
      return redwoodAir()
    },
    get redwoodAirLayer() {
      return effect('redwoodAir')
    },
    redwood: (key: string) => optional(`redwood ${key}`, redwood(key)),
    redwoodSun: (key: string) => optional(`redwood sun ${key}`, redwoodSun(key)),
    /** Everything the first frame with redwoods will ask for, or a window that shows one alone. */
    warmRedwoods(sequoia: boolean, shadows: boolean, shaped?: boolean, alone = false) {
      const inTurn = <T>(start: () => Promise<T>) => variants.inTurn(start)
      const starts: (() => Promise<unknown> | undefined)[] = redwoodBark()(sequoia).warm(inTurn)
      if (shadows) starts.push(...redwoodShadows())
      for (const [key, { only }] of redwoodPasses) {
        if (only === (alone ? 'scene' : 'window')) continue
        starts.push(() => warm(`redwood ${key}`, redwood(key), shaped))
      }
      if (!alone)
        starts.push(...redwoodAir().warm(inTurn), () => warm('redwoodAir', effects.redwoodAir, shaped))
      return variants.spread(starts)
    },
    /** The same for their shadows alone. */
    warmRedwoodShadows: () => variants.spread(redwoodShadows()),
    /** Every pass that draws wet rock, compiled without holding up a frame. */
    async warmFlood(
      built: boolean,
      stones: boolean,
      slide: boolean,
      own: readonly LandPart[],
      shaped?: boolean,
    ) {
      if (!device.createRenderPipelineAsync) return
      await variants.ready(() => {
        const banks = ['floodRocks', ...(slide ? (['floodSlideStone'] as const) : [])] as const
        if (own.length) for (const pass of banks) library.warmLand(pass, own, shaped)
        for (const key of [
          ...(own.length ? [] : banks),
          'floodScanned',
          ...(built ? (['floodBuilt'] as const) : []),
          ...(stones ? (['floodPlacedStone'] as const) : []),
        ] as const)
          warm(key, effects[key], shaped)
      })
    },
    /** Every pass of burning lava, in the same way. */
    async warmFire(shaped?: boolean) {
      if (!device.createRenderPipelineAsync) return
      await variants.ready(() => {
        for (const key of ['lavaMap', 'lavaBoxes'] as const) warm(key, effects[key])
        for (const key of ['lavaFlame', 'lavaBlaze', 'lavaStrands'] as const) warm(key, effects[key], shaped)
      })
    },
    warmDrawing: (target: GPUTextureFormat) => warm('art:' + target, () => drawing(target)),
    drawingOutput: (target: GPUTextureFormat) => optional('art:' + target, () => drawing(target)),
    /** The stone of the banks, with the parts that this land needs. */
    bank(pass: BankPass, own: readonly LandPart[]) {
      if (own.length) return optional([...own, pass].join(' '), landSpec(pass, own))
      return pass === 'rocks' ? built.rocks : effect(pass)
    },
    /** The pool, or the lake below a cliff. */
    poolWater(lake: boolean, stain: boolean) {
      if (lake)
        return optional(
          `lake ${stain ? 'stained pool' : 'pool'}`,
          landSpec(stain ? 'stained pool' : 'pool', ['lake']),
        )
      return stain ? stained('pool') : built.pool
    },
    warmLand(pass: LandPass, own: readonly LandPart[], shaped?: boolean) {
      if (own.length || (pass !== 'rocks' && pass !== 'pool'))
        warm([...own, pass].join(' '), landSpec(pass, own), shaped)
      else if (shaped !== undefined) variants.warm(built[pass], shaped)
    },
    /** A land with parts was drawn with its own form of this pass, and the plain one is missing. */
    displaced(pass: LandPass, shaped?: boolean) {
      const plain = pass === 'rocks' || pass === 'pool' ? built[pass] : cache.get(pass)
      return landForms.some(own => {
        const form = cache.get([...own, pass].join(' '))
        return (
          !!form &&
          (!plain || (shaped !== undefined && variants.has(form, shaped) && !variants.has(plain, shaped)))
        )
      })
    },
    missing(pass: 'built' | 'floodBuilt', shaped?: boolean) {
      const known = cache.get(pass)
      return !known || (shaped !== undefined && !variants.has(known, shaped))
    },
    /** Compile what a land is drawn with that others are not, and give nothing
     * once it is there. What failed is built when it is drawn. */
    land(key: string, hints: () => void) {
      if (!lands.has(key))
        lands.set(
          key,
          // The terrain worker can reveal several rock contact shaders at
          // once. Keep those in Firefox's paced queue alongside the blend.
          variants.ready(hints, firefox).then(() => {
            lands.set(key, undefined)
          }),
        )
      return lands.get(key)
    },
    slideSheet(stain: boolean) {
      return stain ? stained('slideSheet') : effect('slideSheet')
    },
    /** The same water once more, where the pool has covered it. */
    slideOver(stain: boolean) {
      return stain ? stained('slideOver') : effect('slideOver')
    },
    /** A detailed sheet replaces the ordinary one. Going through effect()
     * would synchronously build an unused pipeline before selecting it. */
    warmSheet(pass: ReturnType<typeof fallsPass>, shaped?: boolean, needs?: OpeningDetails) {
      if (hasDetail(pass, needs)) return
      const sheet = sharedSheet(pass)
      warm(sheet, effects[sheet], shaped)
    },
    falls(
      part: FallsLayer,
      rock: Rock,
      look: FallsLook,
      stain = false,
      boil = false,
      needs?: OpeningDetails,
    ) {
      if (boil) return optional(boilingKey(part, rock, look, stain), boilingSpec(part, rock, look, stain))
      const pass = fallsPass(part, rock, look)
      if (stain) return stained(pass)
      if (needs && hasDetail(pass, needs)) return optional(...detail(pass, needs))
      return effect(needs ? sharedSheet(pass) : pass)
    },
    /** Whether the strands in front of these falls can be drawn without compiling anything. */
    hasGlisten(
      rock: Rock,
      look: FallsLook,
      stain: boolean,
      boil: boolean,
      shaped?: boolean,
      needs?: OpeningDetails,
    ) {
      const pass = fallsPass('Glisten', rock, look)
      const sheet =
        needs && hasDetail(pass, needs) ? detail(pass, needs)[0] : needs ? sharedSheet(pass) : pass
      const known = boil
        ? cache.get(boilingKey('Glisten', rock, look, stain))
        : stain
          ? cache.get(`stained ${pass}`)
          : cache.get(sheet)
      return !!known && (shaped === undefined || variants.has(known, shaped))
    },
    /** Stained falls in each of these looks or on the rock of a slide, and the pool below them. */
    warmStained(
      looks: Iterable<FallsLook>,
      rock: Rock,
      glisten: boolean,
      slide: boolean,
      lake: boolean,
      shaped?: boolean,
    ) {
      const passes = new Set<StainedPass>(slide ? ['slideSheet', 'slideOver'] : [])
      passes.add('pool')
      for (const look of looks)
        for (const kind of ['clear', rock] as const) {
          passes.add(fallsPass('Curtain', kind, look))
          if (glisten) passes.add(fallsPass('Glisten', kind, look))
        }
      for (const pass of orderedPasses([...passes])) {
        if (pass === 'pool' && lake) library.warmLand('stained pool', ['lake'], shaped)
        else warm(`stained ${pass}`, stainedSpec(pass), shaped)
      }
    },
    /** Falls that boil, in each of these looks. */
    warmBoiling(looks: Iterable<FallsLook>, rock: Rock, glisten: boolean, stain: boolean, shaped?: boolean) {
      for (const look of looks)
        for (const part of glisten ? (['Curtain', 'Glisten'] as const) : (['Curtain'] as const))
          for (const kind of new Set<Rock>(['clear', rock]))
            warm(boilingKey(part, kind, look, stain), boilingSpec(part, kind, look, stain), shaped)
    },
    mist: (rock: Rock, boil = false) => (boil ? boilingMist() : mist(rock)),
    /** Everything the first frame with mist will ask for. */
    warmMist(rock: Rock, boil: boolean, shaped?: boolean) {
      const job = variants.begin(boil ? 'mist:boiling' : 'mist:' + rock, () =>
        library.mist(rock, boil).warm(start => variants.paced(() => variants.inTurn(start))),
      )
      if (job) variants.queue(job)
      const layer = boil ? 'boilLayer' : 'mistLayer'
      warm(layer, effects[layer], shaped)
      const spray = rock === 'clear' ? 'mistSpray' : (`${rock}MistSpray` as const)
      warm(spray, effects[spray], shaped)
    },
    mistLayer: (boil: boolean) => effect(boil ? 'boilLayer' : 'mistLayer'),
    /** Spray, with the mist that hangs in front of it if there is any. */
    drops(rock: Rock, veiled: boolean) {
      if (plain && !quick && rock === 'struck' && !veiled) return built.spray
      if (rock === 'clear') return veiled ? effect('mistSpray') : built.spray
      return effect(veiled ? `${rock}MistSpray` : `${rock}Spray`)
    },
  }
  const exposed = exposePipelines(library, named, optional)
  type Pass = keyof typeof core
  const passes = Object.keys(core) as Pass[]
  // Assign into the library to preserve its optional effect getters.
  const built = {} as Record<Pass, GPURenderPipeline>
  return {
    /** Effects can be queued here at once. The shared passes are missing until
     * now() or prepare() has finished. */
    library: exposed as typeof exposed & typeof built,
    now() {
      for (const pass of passes) built[pass] = track(pass, variants.create(core[pass]))
      if (firstCurtain) effect(firstCurtain)
      return Object.assign(exposed, built)
    },
    /** Ask for the sheet and pool before scenery. Optional hints stay
     * outside the shared readiness promise. */
    async prepare(serial = false, hints: readonly Effect[] = []) {
      if (!device.createRenderPipelineAsync) return this.now()
      const packed = plain && quick && !serial ? takeQuickPack(device) : undefined
      const compile = async (spec: GPURenderPipelineDescriptor, pass?: Pass) => {
        try {
          const job = pass ? packed?.get(pass) : undefined
          const pipeline = await (job && job.shader === spec.vertex.module
            ? job.pipeline
            : device.createRenderPipelineAsync(spec))
          return variants.remember(pipeline, spec)
        } catch (error) {
          // A rejected mobile shader can lose the device. Repeating it
          // synchronously reports only the later invalid pipeline instead.
          if (serial && error instanceof Error && 'reason' in error && error.reason === 'validation')
            throw Error(`WebGPU could not compile ${spec.label}. ${error.message}`)
          return variants.create(spec)
        }
      }
      const starts = new Map<string, () => Promise<void> | void>()
      for (const pass of passes)
        starts.set(pass, async () => {
          built[pass] = track(pass, await compile(core[pass], pass))
        })
      if (firstCurtain)
        starts.set(firstCurtain, async () => {
          cache.install(firstCurtain, await compile(effects[firstCurtain]()))
        })
      if (serial) variants.takeTurns()
      else {
        for (const hint of hints) {
          const key = sharedSheet(hint)
          if (starts.has(key)) continue
          starts.set(key, () => {
            warm(key, effects[key])
          })
        }
      }
      const started = quick ? performance.now() : 0
      // Firefox can hold terrain messages and texture callbacks behind the
      // entire native compilation queue. Let each required pass complete
      // before feeding it more work. Optional hints still run independently.
      const pace = plain && !quick && firefox
      const shared: Promise<void>[] = []
      for (const key of orderedPasses([...starts.keys()])) {
        const job = starts.get(key)!()
        if (serial || (pace && job)) await job
        else if (job) shared.push(job)
      }
      // A fast cache hit alone says nothing about an uncached upgrade. Ask
      // whether queue completions can get past the outstanding compiles.
      let fence = Infinity
      if (plain && quick && !serial) {
        void device.queue.onSubmittedWorkDone().then(
          () => {
            fence = performance.now()
          },
          () => {},
        )
      }
      await Promise.all(shared)
      if (fence - started < 100 && performance.now() - fence >= 65)
        refinement = new SurfaceRefinement(quickPasses.length)
      return Object.assign(exposed, built)
    },
  }
}
