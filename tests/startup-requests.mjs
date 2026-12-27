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
