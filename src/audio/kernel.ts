// Share immutable code per realm. Instances and their mutable histories belong to the
// processor. A failed request stays failed until an explicit reset or page reload.
// A slow compiler must never silently change which engine the next note will use.
type Prepared = Promise<WebAssembly.Module>
type Program = {
  ready: Prepared
  module?: WebAssembly.Module
  failure?: Error
  settle?: (module?: WebAssembly.Module, reason?: string, cause?: unknown) => void
}
const programs = new Map<string, Program>()
const capacity = 16
const listeners = new Set<(error: Error) => void>()

/** Milliseconds that an effect may take for one step of its start: to compile, to load
 * its code, or to answer from the audio thread. Each takes some ms, but its answer waits
 * for the page. That can be busy for eight seconds while WaterfallSim starts, and longer
 * under a heavy song. The workers have the same limit. */
export const audioStartLimit = 30_000

/** Observe failures even when a host swallows the original setup exception. */
export function onAudioKernelFailure(listener: (error: Error) => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function audioKernelFailure(label: string, stage: string, cause?: unknown) {
  return audioProcessorFailure(label, 'WebAssembly ' + stage, cause)
}

export function audioProcessorFailure(label: string, stage: string, cause?: unknown) {
  return report(new Error(label + ' · ' + stage, { cause }))
}

function report(error: Error) {
  for (const listener of listeners) {
    // A host diagnostic must never prevent rejection of a waiting operation.
    try { listener(error) } catch (fault) { console.error('Audio error display failed', fault) }
  }
  return error
}

function decode(encoded: string) {
  if (typeof WebAssembly === 'undefined') throw new Error('WebAssembly unavailable')
  return Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
}

function remember(key: string, program: Program) {
  if (programs.size >= capacity) {
    // A pending compile owns its deadline. Never evict it while clients are waiting.
    for (const [id, entry] of programs) if (entry.module) {
      programs.delete(id)
      break
    }
    if (programs.size >= capacity) throw audioKernelFailure('Audio', 'program limit reached')
  }
  programs.set(key, program)
}

export function compiledAudioKernel(inlineBase64: string) {
  return programs.get(inlineBase64)?.module
}

/** Only a new user request may clear a failed compile. Outstanding requests stay put. */
export function resetFailedAudioKernels(only?: string) {
  for (const [key, entry] of programs)
    if (entry.failure && (only === undefined || only === key)) programs.delete(key)
}

/** Small embedded kernels used by synchronous host operations. Never call this in
 * process(). A pending asynchronous warmup must not select a different algorithm. */
export function requiredAudioKernel(key: string, label = 'Audio') {
  const cached = programs.get(key)
  if (cached?.module) return cached.module
  if (cached?.failure) throw cached.failure
  let module: WebAssembly.Module
  try {
    module = new WebAssembly.Module(decode(key))
  } catch (cause) {
    if (cached?.settle) {
      cached.settle(undefined, 'compilation failed', cause)
      throw cached.failure
    }
    const failure = new Error(label + ' · WebAssembly compilation failed', { cause })
    // The synchronous caller receives the exception directly. Keep the same
    // rejection for a later async client without emitting an unhandled promise.
    const ready = Promise.reject<never>(failure)
    void ready.catch(() => {})
    remember(key, { ready, failure })
    // A diagnostic observer may request the same program synchronously.
    throw report(failure)
  }
  // If the first synchronous caller overtakes a warmup, settle every waiter
  // with this same module. The old async result can no longer replace it.
  if (cached) cached.settle?.(module)
  else remember(key, { module, ready: Promise.resolve(module) })
  return module
}

/** Prepare before activation. Rejection, timeout and a failed transfer are terminal
 * for this request. In particular, a late compile cannot populate a retried entry. */
export function prepareAudioKernel(key: string, deadlineMs = audioStartLimit, label = 'Audio'): Prepared {
  const existing = programs.get(key)
  if (existing) return existing.ready
  let resolve!: (module: WebAssembly.Module) => void
  let reject!: (error: Error) => void
  const ready = new Promise<WebAssembly.Module>((yes, no) => { resolve = yes; reject = no })
  const entry: Program = { ready }
  try {
    remember(key, entry)
  } catch (error) {
    return Promise.reject(error)
  }
  let timer: ReturnType<typeof setTimeout> | undefined
  function settle(module?: WebAssembly.Module, reason?: string, cause?: unknown) {
    if (!entry.settle) return
    delete entry.settle
    if (timer !== undefined && typeof clearTimeout === 'function') clearTimeout(timer)
    if (module) {
      entry.module = module
      resolve(module)
    } else {
      entry.failure = new Error(label + ' · WebAssembly ' + (reason ?? 'compilation failed'), { cause })
      reject(entry.failure)
      report(entry.failure)
    }
  }
  entry.settle = settle
  try {
    const bytes = decode(key)
    if (typeof setTimeout === 'function')
      timer = setTimeout(() => settle(undefined, 'compilation timed out'), deadlineMs)
    WebAssembly.compile(bytes).then(
      module => settle(module),
      error => settle(undefined, 'compilation failed', error),
    )
  } catch (error) {
    settle(undefined, typeof WebAssembly === 'undefined' ? 'unavailable' : 'compilation failed', error)
  }
  return ready
}

/** Clone the exact selected modules once. A refused clone must fail before any
 * signal is connected. Retrying without processorOptions changes the sound. */
export function kernelNode(ctx: BaseAudioContext, name: string, options: AudioWorkletNodeOptions,
  modules?: Record<string, WebAssembly.Module>): AudioWorkletNode {
  if (!modules || !Object.keys(modules).length || Object.values(modules).some(value => !value))
    throw audioKernelFailure(name, 'module missing')
  try {
    const node = new AudioWorkletNode(ctx, name, {
      ...options, processorOptions: { ...options.processorOptions, ...modules },
    })
    node.addEventListener?.('processorerror', event => {
      audioKernelFailure(name, 'processor stopped', event)
    }, { once: true })
    return node
  } catch (cause) {
    throw audioKernelFailure(name, 'worklet setup failed', cause)
  }
}

/** Hosted pages share one persistent, dismissible status. Embedders may instead
 * subscribe with onAudioKernelFailure. Never infer a policy from CompileError
 * alone. A report-only policy is not a block, and a worker has its own realm. */
export function showAudioKernelFailures(page: Document) {
  let notice: HTMLElement | undefined
  function show(message: string) {
    if (!notice) {
      notice = page.createElement('aside')
      notice.setAttribute('role', 'alert')
      Object.assign(notice.style, {
        position: 'fixed', inset: '12px 12px auto auto', zIndex: '2147483647', maxWidth: 'min(34em, 86vw)',
        padding: '12px', background: '#1b222b', color: '#fff', border: '1px solid #ffa562',
        borderRadius: '6px', font: '14px/1.4 system-ui',
      })
      const text = page.createElement('span')
      const button = page.createElement('button')
      button.type = 'button'
      button.textContent = 'Dismiss'
      button.style.marginInlineStart = '1em'
      button.onclick = () => { notice?.remove(); notice = undefined }
      notice.append(text, button)
      page.body.append(notice)
    }
    notice.firstElementChild!.textContent = message
  }
  function policy(event: SecurityPolicyViolationEvent) {
    if (event.disposition !== 'enforce' || event.blockedURI !== 'wasm-eval') return
    // Policy events are asynchronous and cannot identify a specific program.
    // Keep this diagnosis separate from subsequent device errors.
    show('Site policy blocked WebAssembly. Save your work before reloading.')
  }
  page.addEventListener?.('securitypolicyviolation', policy)
  const remove = onAudioKernelFailure(error => show(error.message +
    ' · Check browser support and site permissions. Save your work before reloading.'))
  return () => {
    remove()
    page.removeEventListener?.('securitypolicyviolation', policy)
    notice?.remove()
  }
}
