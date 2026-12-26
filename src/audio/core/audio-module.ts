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

// Count rejected installs once per actual attempt. Reusing a rejected promise
// every frame must not inflate this context's history.
const failures = new WeakMap<BaseAudioContext, number>()
export const failedInstalls = (ctx: BaseAudioContext) => failures.get(ctx) ?? 0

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

/** The one way to load an audio module. The result loads it once for each
 * context, and rejects where audio modules don't work. After a failure it
 * loads again in the next scene. */
export function audioModule(source: () => string) {
  const loads = new WeakMap<BaseAudioContext, { ready: Promise<void>; failed?: number }>()
  let retries = 0
  return (ctx: BaseAudioContext) => {
    const last = loads.get(ctx)
    if (last && (last.failed === undefined || last.failed === scene(ctx))) return last.ready
    // A browser can answer that an address has loaded when it failed before.
    // The comment makes it a new one.
    const load: typeof last = { ready: install(ctx, last ? `${source()}\n// ${++retries}` : source()) }
    load.ready.catch(() => {
      load.failed = scene(ctx)
      failures.set(ctx, failedInstalls(ctx) + 1)
    })
    loads.set(ctx, load)
    return load.ready
  }
}
