import assert from 'node:assert/strict'

// Playwright treats HTTP errors as completed requests. Listen for both kinds
// of failure without routing requests, which would disable the browser cache.
export function startupRequests(page, url) {
  let current = new WeakSet()
  const failures = new Set()
  let waitingForPage = false
  page.on('request', request => {
    if (!request.url().startsWith(url)) return
    // The old page can request its icon between the click and the reload.
    if (waitingForPage && request.resourceType() !== 'document') return
    waitingForPage = false
    current.add(request)
  })
  const record = (request, reason) => {
    // A failed HTTP response can also emit ERR_ABORTED. Keep its status.
    if (current.delete(request)) failures.add(new URL(request.url()).pathname + ' ' + reason)
  }
  page.on('requestfailed', request => record(request, request.failure()?.errorText ?? 'failed'))
  page.on('response', response => {
    if (response.status() >= 400) record(response.request(), 'HTTP ' + response.status())
  })
  return {
    reset() {
      current = new WeakSet()
      failures.clear()
      waitingForPage = true
    },
    check(visit, error) {
      if (error) assert.fail([`${visit} startup failed — ${error}`, ...failures].join('\n'))
    },
  }
}

// Playwright serializes this function into the page. If the main module or a
// static import never loads, the inline retry notice is the only error source.
export function startupOutcome({ document, boot } = window) {
  const error = document.querySelector('cascade-lab')?.error
  if (error) return { error: String(error) }
  const cover = document.querySelector('launch-status[failure]')
  if (cover) {
    const notice = cover.querySelector('[role="alert"]')?.firstChild?.textContent?.trim()
    return { error: cover.failure || notice || 'Application failed to load' }
  }
  return boot?.frames?.[3]?.done && boot.reveal ? { error: null } : false
}

// Playwright installs this before navigation. The loading canvas has its
// own animation clock. Only the main canvas presents the simulation time.
export function observeStartupFrames({ scope = window, limit = 4, onMain } = {}) {
  const pending = new WeakMap()
  const clock = () => Math.round(scope.performance.now())
  const contexts = scope.GPUCanvasContext.prototype
  const acquire = contexts.getCurrentTexture
  contexts.getCurrentTexture = function () {
    const texture = acquire.call(this)
    const lab = scope.document.querySelector('cascade-lab')?.lab
    const queue = lab?.device?.queue
    const preview = this.canvas?.dataset?.loadingView
    if (queue && (this.canvas === lab.canvas || preview)) {
      const flags = pending.get(queue) ?? {}
      if (this.canvas === lab.canvas) flags.main = lab
      else flags.preview = preview
      pending.set(queue, flags)
    }
    return texture
  }
  const queues = scope.GPUQueue.prototype
  const submit = queues.submit
  queues.submit = function (...args) {
    const batch = pending.get(this)
    pending.delete(this)
    const at = batch ? clock() : 0
    submit.apply(this, args)
    if (!batch) return
    const record = (frames, frame) => {
      if (frames.length >= limit) return
      frames.push(frame)
      this.onSubmittedWorkDone().then(() => { frame.done = clock() })
    }
    if (batch.preview) {
      scope.boot.previews ??= []
      record(scope.boot.previews, { submit: at, view: batch.preview })
    }
    if (batch.main) {
      onMain?.(at)
      const { canvas, sim } = batch.main
      record(scope.boot.frames, { submit: at, clock: sim.time, width: canvas.width, height: canvas.height })
    }
  }
}
