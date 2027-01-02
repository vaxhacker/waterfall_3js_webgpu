import { RenderQueue } from '@waterfallsim/studio/scene/render-priority'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'

// Use two scene-sized RGB masks. The seventh category is whatever remains
// after source-over blending. The alphas carry fragment coverage only and
// never have to share the ID/foam channel in the radiance attachment.
const format: GPUTextureFormat = 'rgba8unorm'
export interface CoverageTextures {
  readonly dry: GPUTexture
  readonly wet: GPUTexture
  readonly matte: GPUTexture | undefined
}

/** Keep the two zone textures across mask edits. Both scene passes and
 * relief cache their bindings by the identity of the texture set. */
export class CoverageMaps {
  private current: CoverageTextures

  constructor(
    private readonly device: GPUDevice,
    readonly width: number,
    readonly height: number,
    masked = false,
  ) {
    this.current = allocateTogether(group => ({
      dry: group.add(this.texture('Sky, stone, vegetation')),
      wet: group.add(this.texture('Pool, falls, spray')),
      matte: masked ? group.add(this.makeMatte()) : undefined,
    }))
  }

  private texture(label: string, target: GPUTextureFormat = format) {
    return this.device.createTexture({
      label,
      format: target,
      size: [this.width, this.height],
      usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_SRC,
    })
  }

  private makeMatte() {
    return this.texture('Height, moisture and motion', 'r8unorm')
  }

  get textures() {
    return this.current
  }

  select(masked: boolean) {
    const { dry, wet, matte } = this.current
    if (masked !== !!matte) {
      this.current = { dry, wet, matte: masked ? this.makeMatte() : undefined }
      matte?.destroy()
    }
    return this.current
  }

  destroy() {
    this.current.dry.destroy()
    this.current.wet.destroy()
    this.current.matte?.destroy()
  }
}

// Firefox can resume a GPU fence before it paints. Two slow shader jobs
// can then block the same frame. Let one frame through, with a deadline
// for a suspended canvas or a tab that stops receiving animation frames.
function paintAfterStall(elapsed: number) {
  if (globalThis.document?.visibilityState !== 'visible' || typeof requestAnimationFrame !== 'function')
    return
  return new Promise<void>(resolve => {
    const finish = () => {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', finish)
      resolve()
    }
    // After a multi-second compile Firefox can take more than 64 ms to
    // resume frame callbacks. Give that first paint time to reach the screen.
    const timer = setTimeout(finish, elapsed >= 1000 ? 240 : 64)
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(finish)
    })
    document.addEventListener('visibilitychange', finish)
  })
}

export type Variant = (pipeline: GPURenderPipeline) => GPURenderPipeline
export const ordinary: Variant = pipeline => pipeline

/** A fast path can bind just location zero. Cache the optional variant
 * per pipeline, including asynchronously prepared prop and lens materials.
 * Both variants reuse the same shader modules, layouts and depth tests. */
export class CoveragePipelines {
  private readonly descriptors = new WeakMap<GPURenderPipeline, GPURenderPipelineDescriptor>()
  private readonly variants = new WeakMap<GPURenderPipeline, GPURenderPipeline>()
  private readonly mattes = new WeakMap<GPURenderPipeline, GPURenderPipeline>()
  private readonly pending = [
    new WeakMap<GPURenderPipeline, Promise<void>>(),
    new WeakMap<GPURenderPipeline, Promise<void>>(),
  ]
  private readonly queued = new Set<Promise<unknown>>()
  private needed: Set<Promise<unknown>> | undefined
  private turn: Promise<unknown> | undefined
  // Set only while looking ahead: how many more effects may start.
  private spare: number | undefined
  private readonly begun = new Set<string>()
  /** Effects that did not compile when they were last tried. */
  readonly broken = new Set<string>()
  /** Set while hints are given: the effects they are for. */
  named: Set<string> | undefined
  private readonly starts: RenderQueue
  constructor(
    private readonly device: GPUDevice,
    firefox = false,
  ) {
    this.starts = new RenderQueue(
      () => device.queue.onSubmittedWorkDone(),
      firefox ? paintAfterStall : undefined,
    )
  }
  /** From here on, compile one pipeline after another, for a phone's memory. */
  takeTurns() {
    this.turn ??= Promise.resolve()
  }
  get oneByOne() {
    return !!this.turn
  }
  /** Start at once, or on a phone when the compilation before has finished. */
  inTurn<T>(start: () => Promise<T>) {
    if (!this.turn) return start()
    const job = this.turn.then(start)
    this.turn = job.catch(() => {})
    return job
  }
  compile(d: GPURenderPipelineDescriptor) {
    const job = this.inTurn(() => this.device.createRenderPipelineAsync(d))
    this.queue(job)
    return job
  }
  queue(job: Promise<unknown>) {
    const done = job.catch(() => {}).finally(() => this.queued.delete(done))
    this.queued.add(done)
    this.needed?.add(done)
  }
  /** Begin many compilations, each when the browser has read the shader of the one before. It reads
   * them on the thread that also shows the frames, so all at once would hold up the picture.
   * A start that finds its pipeline there gives nothing, and nothing waits for it. */
  spread(starts: readonly (() => Promise<unknown> | undefined)[]) {
    let at = 0
    const next = () => {
      let job: Promise<unknown> | undefined
      while (!job && at < starts.length) job = starts[at++]!()
      return job
    }
    const first = next()
    if (!first) return Promise.resolve()
    const job = (async () => {
      const begun: Promise<unknown>[] = []
      for (let one: Promise<unknown> | undefined = first; one; one = next()) {
        begun.push(one)
        await this.device.queue.onSubmittedWorkDone()
      }
      await Promise.allSettled(begun)
    })()
    this.queue(job)
    return job
  }
  private pacing = false
  private cutting = false
  /** Pace guesses and blends. A manual selection can claim a queued material
   * without waiting for unrelated work or duplicating a driver request. */
  paced<T>(start: () => Promise<T>, key = '') {
    return this.pacing ? this.starts.enqueue(key, start) : start()
  }
  promote(key: string) {
    if (this.cutting && !this.pacing && !this.ahead) this.starts.promote(key)
  }
  /** Give the hints of one scene. Resolves when all it needs has compiled,
   * including what another scene's hints began, with `true` if one failed. A
   * pipeline that failed is built when it is drawn. Phones compile one at a
   * time and would first finish every scene passed by, so nothing waits for them. */
  gather(hints: () => void, mode: boolean | 'cut' = false) {
    if (this.turn) return void hints()
    const outer = this.needed,
      before = this.pacing,
      cutting = this.cutting,
      others = this.named
    const needed = new Set<Promise<unknown>>(),
      named = new Set<string>()
    this.needed = needed
    this.named = named
    // The incoming stage can repeat a warm hint outside a paced gather.
    // Only an explicit cut can take work out of the paced queue.
    this.pacing ||= mode === true
    this.cutting ||= mode === 'cut'
    try {
      hints()
    } finally {
      this.needed = outer
      this.named = others
      this.pacing = before
      this.cutting = cutting
    }
    if (outer) for (const job of needed) outer.add(job)
    if (others) for (const key of named) others.add(key)
    return needed.size
      ? Promise.allSettled(needed).then(() => [...named].some(key => this.broken.has(key)))
      : undefined
  }
  /** Give the hints of a look that a live scene waits for, and wait for just
   * those. What is being prepared for another scene has no part in it. */
  async ready(hints: () => void, paced = false) {
    const jobs = this.gather(hints, paced)
    await (this.turn ? this.settled() : jobs)
  }
  /** Start one effect of a scene that nobody has asked for yet. Resolves when
   * it has compiled. Gives nothing once the scene has all it needs. One that
   * failed is not tried again, and phones do not look ahead. */
  lookAhead(hints: () => void) {
    if (this.turn) return
    this.spare = 1
    try {
      return this.gather(hints)
    } finally {
      this.spare = undefined
    }
  }
  /** Something compiles beside the pictures. */
  get busy() {
    return this.queued.size > 0
  }
  /** Whether hints are for a scene that nobody has asked for yet. */
  get ahead() {
    return this.spare !== undefined
  }
  /** Start a missing effect. Looking ahead starts each only once, and one at a time. */
  begin<T>(key: string, start: () => Promise<T> | undefined) {
    if (this.spare !== undefined && (!this.spare || this.begun.has(key))) return
    const job = start()
    if (job && this.spare) {
      this.begun.add(key)
      this.spare--
    }
    return job
  }
  /** A scene that waits for its effects waits for this one too. */
  need(job: Promise<unknown>) {
    this.needed?.add(job)
  }
  /** Wait for every hint, and for those queued meanwhile. A pipeline that
   * failed is built when it is drawn. */
  async settled() {
    while (this.queued.size) await Promise.all(this.queued)
  }
  remember(p: GPURenderPipeline, d: GPURenderPipelineDescriptor) {
    this.descriptors.set(p, d)
    return p
  }
  create(d: GPURenderPipelineDescriptor) {
    return this.remember(this.device.createRenderPipeline(d), d)
  }
  readonly masked: Variant = original => this.target(original, false)
  readonly shaped: Variant = original => this.target(original, true)
  warm(original: GPURenderPipeline, shaped: boolean) {
    const cache = shaped ? this.mattes : this.variants
    const pending = this.pending[+shaped]!
    // Few scenes use zones, so looking ahead leaves their masks alone.
    if (cache.has(original) || this.spare !== undefined) return
    let job = pending.get(original)
    if (!job) {
      job = this.paced(() => this.compile(this.descriptor(original, shaped))).then(
        pipeline => {
          pending.delete(original)
          if (!cache.has(original)) cache.set(original, pipeline)
        },
        () => {
          pending.delete(original)
        },
      )
      pending.set(original, job)
    }
    this.needed?.add(job)
    return job
  }
  has(original: GPURenderPipeline, shaped: boolean) {
    return (shaped ? this.mattes : this.variants).has(original)
  }
  private target(original: GPURenderPipeline, shaped: boolean) {
    const cache = shaped ? this.mattes : this.variants
    const known = cache.get(original)
    if (known) return known
    const p = this.device.createRenderPipeline(this.descriptor(original, shaped))
    cache.set(original, p)
    return p
  }
  private descriptor(original: GPURenderPipeline, shaped: boolean): GPURenderPipelineDescriptor {
    const d = this.descriptors.get(original)
    const fragment = d?.fragment
    if (!d || !fragment) throw new Error('Missing coverage pipeline')
    const [base] = fragment.targets
    if (!base) throw new Error('Missing radiance attachment')
    // Light-only effects don't hide the surface below. Material IDs in
    // opaque outputs are not alpha, so opaque draws always replace both maps.
    const mask: GPUColorTargetState =
      base.blend?.color.dstFactor === 'one'
        ? { format, writeMask: 0 }
        : base.blend
          ? { format, blend: { color: base.blend.color, alpha: { srcFactor: 'one', dstFactor: 'zero' } } }
          : { format }
    const targets: GPUColorTargetState[] = [base, mask, mask]
    if (shaped) targets.push({ ...mask, format: 'r8unorm' })
    return {
      ...d,
      label: `${d.label} · zones${shaped ? ' and mask' : ''}`,
      fragment: { ...fragment, targets },
    }
  }
}
