import assert from 'node:assert/strict'

// Playwright treats HTTP errors as completed requests. Listen for both kinds
// of failure without routing requests, which would disable the browser cache.
export function startupRequests(page, url) {
  let current = new WeakSet()
  const failures = new Set()
  page.on('request', request => {
    if (request.url().startsWith(url)) current.add(request)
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
    },
    check(visit, error) {
      if (error) assert.fail([`${visit} startup failed — ${error}`, ...failures].join('\n'))
    },
  }
}
