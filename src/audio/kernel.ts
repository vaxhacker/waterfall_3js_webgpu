// One entry per embedded program per host realm. Only the compiled code can
// cross contexts. Each processor constructs and owns its mutable instance.
type Prepared = Promise<WebAssembly.Module | undefined>
type Program = { ready: Prepared; module?: WebAssembly.Module }
const programs = new Map<string, Program>()
const capacity = 16

/** A synchronous caller can pick up an already compiled program without
 * queuing another callback on its current block. */
export function compiledAudioKernel(inlineBase64: string) {
  return programs.get(inlineBase64)?.module
}

/** Start alongside worklet installation. After the deadline, pending and subsequent
 * nodes can start with JavaScript. A late success benefits only future nodes. */
export function prepareAudioKernel(inlineBase64: string, deadlineMs = 250): Prepared {
  const existing = programs.get(inlineBase64)
  if (existing) return existing.ready
  const pending = new Promise<WebAssembly.Module | undefined>(resolve => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const done = (module?: WebAssembly.Module) => {
      if (timer !== undefined && typeof clearTimeout === 'function') clearTimeout(timer)
      resolve(module)
    }
    try {
      const bytes = Uint8Array.from(atob(inlineBase64), c => c.charCodeAt(0))
      if (typeof setTimeout === 'function')
        timer = setTimeout(() => resolve(undefined), deadlineMs)
      WebAssembly.compile(bytes).then(module => {
        // Never repopulate an evicted entry or supersede a newer request.
        const entry = programs.get(inlineBase64)
        if (entry?.ready === pending) {
          entry.module = module
          entry.ready = Promise.resolve(module)
        }
        done(module)
      }, () => done())
    } catch {
      done()
    }
  })
  if (programs.size >= capacity) programs.delete(programs.keys().next().value!)
  programs.set(inlineBase64, { ready: pending })
  return pending
}

/** Pass optional modules as processorOptions. Retry the unmodified request
 * once on a clone refusal. A broken worklet must still fail visibly. */
export function kernelNode(ctx: BaseAudioContext, name: string, options: AudioWorkletNodeOptions,
  modules?: Record<string, WebAssembly.Module>): AudioWorkletNode {
  if (modules) {
    try {
      return new AudioWorkletNode(ctx, name, {
        ...options, processorOptions: { ...options.processorOptions, ...modules },
      })
    } catch {
      // Some hosts support compilation but refuse modules in processorOptions.
    }
  }
  return new AudioWorkletNode(ctx, name, options)
}
