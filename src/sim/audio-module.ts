/** Add code to the audio thread. A page opened as a file, as the offline
 * edition is, has the origin "null", and Chrome refuses an audio module from a
 * blob there. The same code in a data address loads. */
async function install(ctx: BaseAudioContext, source: string) {
  if (globalThis.origin === 'null') {
    await ctx.audioWorklet.addModule(`data:text/javascript;charset=utf-8,${encodeURIComponent(source)}`)
    return
  }
  const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
  try {
    await ctx.audioWorklet.addModule(url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Scenes opened so far in each context. */
const scenes = new WeakMap<BaseAudioContext, number>()
const scene = (ctx: BaseAudioContext) => scenes.get(ctx) ?? 0

/** Call this for each new deck. What failed in an earlier scene may try again. */
export function nextScene(ctx: BaseAudioContext) {
  scenes.set(ctx, scene(ctx) + 1)
}

/** Remembers a failure for the rest of the scene. Effects are updated with
 * every frame and must not ask for their module each time. */
export function sceneFailure(ctx: BaseAudioContext) {
  let at: number | undefined
  return {
    note() { at = scene(ctx) },
    get lasts() { return at === scene(ctx) },
  }
}

type Load = (ctx: BaseAudioContext) => Promise<void>
/** The modules that each context has asked for. */
const asked = new WeakMap<BaseAudioContext, Set<Load>>()

/** Load every module into `to` that `from` has asked for. */
export async function sameModules(from: BaseAudioContext, to: BaseAudioContext) {
  // Whoever needs one that fails asks for it again, and hears of it then.
  await Promise.allSettled([...(asked.get(from) ?? [])].map(load => load(to)))
}

/** The one way to load an audio module. The result loads it once for each
 * context, and rejects where audio modules don't work. After a failure it
 * loads again in the next scene. */
export function audioModule(source: () => string) {
  // The promise belongs to one context. If two inserts ask while a load is pending
  // they get the same promise, even across a scene change. A rejection is charged
  // to the scene that sees it settle. The next scene can retry.
  const loads = new WeakMap<BaseAudioContext, { ready: Promise<void>; failed?: number }>()
  let retries = 0
  return function start(ctx: BaseAudioContext): Promise<void> {
    const modules = asked.get(ctx) ?? new Set()
    asked.set(ctx, modules.add(start))
    const last = loads.get(ctx)
    if (last && (last.failed === undefined || last.failed === scene(ctx))) return last.ready
    // A browser can answer that an address has loaded when it failed before.
    // The comment makes it a new one.
    const load: typeof last = { ready: install(ctx, last ? `${source()}\n// ${++retries}` : source()) }
    load.ready.catch(() => { load.failed = scene(ctx) })
    loads.set(ctx, load)
    return load.ready
  }
}
