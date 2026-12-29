import type { CoveragePipelines } from '@waterfallsim/studio/graphics/coverage'

type Factory = () => GPURenderPipelineDescriptor

/**
 * Install a getter for each named pass. Descriptors remain lazy even when
 * callers enumerate the library, and a warm-up and a draw share one cache.
 */
export function exposePipelines<T extends object, K extends string>(
  library: T,
  recipes: Record<K, Factory>,
  resolve: (key: string, make: Factory) => GPURenderPipeline,
) {
  for (const key of Object.keys(recipes) as K[]) {
    if (Object.hasOwn(library, key)) throw Error(`Duplicate pipeline name ${key}`)
    Object.defineProperty(library, key, {
      enumerable: true,
      configurable: true,
      get: () => resolve(key, recipes[key]),
    })
  }
  return library as T & Readonly<Record<K, GPURenderPipeline>>
}

/**
 * Preview, incoming and live views share one cache per pipeline plan.
 * A draw is synchronous. A hint can finish on either side of that draw,
 * so a late completion must preserve the pipeline the draw already used.
 */
export function pipelineCache(
  variants: CoveragePipelines,
  track: (key: string, pipeline: GPURenderPipeline) => GPURenderPipeline,
) {
  const available = new Map<string, GPURenderPipeline>()
  const compiling = new Map<string, Promise<GPURenderPipeline | undefined>>()

  function install(key: string, pipeline: GPURenderPipeline) {
    const known = available.get(key)
    if (known) return known
    available.set(key, track(key, pipeline))
    variants.broken.delete(key)
    return pipeline
  }

  function optional(key: string, make: Factory) {
    return available.get(key) ?? install(key, variants.create(make()))
  }

  async function prepare(key: string, make: Factory) {
    try {
      return await variants.paced(async () => {
        const known = available.get(key)
        if (known) return known
        const spec = make()
        const pipeline = await variants.compile(spec)
        return install(key, variants.remember(pipeline, spec))
      }, key)
    } catch {
      // A cut may have succeeded while the driver was considering the hint.
      const known = available.get(key)
      if (!known) variants.broken.add(key)
      return known
    } finally {
      // A descriptor factory can throw even before compilation returns a promise.
      compiling.delete(key)
    }
  }

  function warm(key: string, make: Factory, shaped?: boolean): Promise<unknown> | undefined {
    const known = available.get(key)
    if (known) return shaped === undefined ? undefined : variants.warm(known, shaped)
    variants.named?.add(key)
    let pending = compiling.get(key)
    if (pending) variants.promote(key)
    else {
      pending = variants.begin(key, () => prepare(key, make))
      if (!pending) return
      compiling.set(key, pending)
    }
    // Each scene waits for its own coverage requirements, even if another
    // scene started compiling the base pipeline.
    const job = shaped === undefined ? pending : pending.then(p => p && variants.warm(p, shaped))
    variants.queue(job)
    return job
  }

  return { optional, warm, install, get: (key: string) => available.get(key) }
}
