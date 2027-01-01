// One barrier per offline graph. A new activation and the path it replaces
// can both owe reports, even when they belong to the same effect slot.
type Render = {
  pending: Map<() => void, string>
  failure?: string
  sink?: GainNode
  wake: Set<() => void>
}
const renders = new WeakMap<BaseAudioContext, Render>()
function renderFor(ctx: BaseAudioContext): Render {
  let render = renders.get(ctx)
  if (!render) {
    render = { pending: new Map(), wake: new Set() }
    renders.set(ctx, render)
  }
  return render
}

export function renderEnd(ctx: BaseAudioContext): number {
  return 'startRendering' in ctx ? (ctx as OfflineAudioContext).length ?? 0 : 0
}

/** Loads and constructors can fail before there is even a port to listen to. */
export function failRender(ctx: BaseAudioContext, device: string, reason?: string): void {
  if (!('startRendering' in ctx)) return
  const render = renderFor(ctx)
  render.failure ??= reason ?? `${device} stopped during export`
  for (const done of render.wake) done()
}

export function checkAudioRender(ctx: BaseAudioContext): void {
  const failure = renders.get(ctx)?.failure
  if (failure) throw Error(failure)
}

/** Own one worklet port until its last ordered message. A retired node can
 * still invalidate this render, but can no longer update the replacement's
 * meter or disconnect its audio. The live path closes immediately. */
export function listenWorklet<T extends object>(
  ctx: BaseAudioContext, node: AudioWorkletNode, device: string, show: (data: T) => void, fail: () => void,
): () => void {
  const render = renderEnd(ctx) ? renderFor(ctx) : undefined
  let retired = false, open = true
  function release() {
    if (!open) return
    open = false
    node.onprocessorerror = null
    node.port.onmessage = null
    if (retired) node.port.close()
    render?.pending.delete(release)
    if (render && !render.pending.size) {
      render.sink?.disconnect()
      delete render.sink
      for (const done of render.wake) done()
    }
  }
  function error() {
    if (!open) return
    failRender(ctx, device)
    release()
    if (!retired) fail()
  }
  if (render) {
    // A stem export can leave Master outside the audible graph. Browsers
    // need not process disconnected paths, so pull them through silence.
    if (!render.sink) {
      render.sink = ctx.createGain()
      render.sink.gain.value = 0
      render.sink.connect(ctx.destination)
    }
    node.connect(render.sink)
    render.pending.set(release, device)
  }
  node.onprocessorerror = error
  node.port.onmessage = ({ data }: MessageEvent<T | 'failed' | 'finished'>) => {
    if (!open) return
    if (data === 'failed') error()
    else if (data === 'finished') {
      if (render) release()
    } else if (!retired) show(data)
  }
  return () => {
    if (retired) return
    retired = true
    const alreadyReported = !open
    try {
      node.port.postMessage('close')
    } catch {
      // A lost port cannot confirm a retired processor's last block.
      error()
    }
    if (alreadyReported) node.port.close()
    else if (!render) release()
  }
}

/** Call after the graph has stopped changing and before handing off PCM.
 * startRendering() can resolve before the page handles the final worklet
 * messages. No clock, promise or periodic report is needed for playback. */
export async function finishAudioRender(ctx: BaseAudioContext, signal?: AbortSignal): Promise<void> {
  const render = renders.get(ctx)
  if (render?.pending.size && !render.failure && !signal?.aborted) {
    await new Promise<void>(resolve => {
      const done = () => {
        clearTimeout(timer)
        signal?.removeEventListener('abort', done)
        render.wake.delete(done)
        resolve()
      }
      const timer = setTimeout(done, 2000)
      signal?.addEventListener('abort', done)
      render.wake.add(done)
    })
  }
  if (render) for (const [release, device] of render.pending) {
    render.failure ??= `${device} stopped during export (missing final report)`
    release()
  }
  signal?.throwIfAborted()
  checkAudioRender(ctx)
}
