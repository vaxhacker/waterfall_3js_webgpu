// Serialized into the official Pages HTML. No dependency on the simulator bundle.
export function installAnalytics(token, endpoint) {
  const key = 'waterfallsim.analytics'
  const read = () => {
    try { return localStorage.getItem(key) !== 'off' } catch { return false }
  }
  const enabledAtLoad = read()
  const sent = new Set()
  const version = document.querySelector('meta[name="app-version"]')?.content
  const device = matchMedia('(pointer: coarse)').matches ? 'handheld' : 'desktop'
  const state = {
    enabled: enabledAtLoad,
    enabledAtLoad,
    saved: true,
    set(value) {
      try {
        localStorage.setItem(key, value ? 'on' : 'off')
        state.saved = true
        state.enabled = value
      } catch {
        state.saved = false
        state.enabled = false
      }
      update()
    },
    report(event, ms = 0, fps = 0, scene = -1) {
      if (!active || !state.enabled || sent.has(event) || !read()) return
      sent.add(event)
      try {
        void fetch(endpoint, {
          method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
          body: JSON.stringify([event, version, device, Math.min(600000, Math.round(ms)), fps, scene]),
        }).catch(() => {})
      } catch { /* Analytics can never block play. */ }
    },
  }
  window.waterfallAnalytics = state
  const active = enabledAtLoad && !!endpoint
  function update() {
    window.dispatchEvent(new Event('analytics-change'))
  }
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) {
      state.enabled = read()
      update()
    }
  })
  if (!enabledAtLoad) return
  if (token) {
    const beacon = document.createElement('script')
    beacon.type = 'module'
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js'
    beacon.setAttribute('data-cf-beacon', JSON.stringify({ token }))
    document.head.append(beacon)
  }
  if (!active) return
  state.report('launch')
  document.addEventListener('DOMContentLoaded', () => {
    if (!customElements.get('cascade-lab')) state.report('bundle_failed', performance.now())
  }, { once: true })
}
