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

/** The one way to load an audio module. The result loads it once for each
 * context, and rejects where audio modules don't work. */
export function audioModule(source: () => string) {
  const loaded = new WeakMap<BaseAudioContext, Promise<void>>()
  return (ctx: BaseAudioContext) => {
    const ready = loaded.get(ctx) ?? install(ctx, source())
    loaded.set(ctx, ready)
    return ready
  }
}
