import { eventLevel } from '../analytics/protocol.mjs'

export function analyticsScript(token, endpoint) {
  return `(${installAnalytics})(${JSON.stringify(token)}, ${JSON.stringify(endpoint)}, ${eventLevel})`
}

// Serialized into the official Pages HTML. No dependency on the simulator bundle.
function installAnalytics(token, endpoint, level) {
  const key = 'waterfallsim.analytics'
  function read() {
    try {
      const saved = localStorage.getItem(key)
      if (saved === 'extended' && endpoint) return 'extended'
      return saved === null || saved === 'on' || saved === 'standard' || saved === 'extended' ? 'standard' : 'off'
    } catch { return 'off' }
  }
  const initial = read()
  const sent = new Set()
  const pending = new Map()
  let remaining = 120
  const version = document.querySelector('meta[name="app-version"]')?.content
  const device = matchMedia('(pointer: coarse)').matches ? 'handheld' : 'desktop'
  const state = {
    mode: initial,
    enabledAtLoad: initial !== 'off',
    available: !!endpoint,
    saved: true,
    revision: 0,
    set(mode) {
      if (!['off', 'standard', 'extended'].includes(mode) || (mode === 'extended' && !endpoint)) return
      try {
        localStorage.setItem(key, mode)
        state.saved = true
        update(mode)
      } catch {
        state.saved = false
        update('off')
      }
    },
    report(event, ms = 0, fps = 0, index = -1, detail = '', value = 0) {
      if (!endpoint || state.mode === 'off') return
      ms = Math.min(600000, Math.round(ms))
      const mode = level(event, ms, fps, index, detail, value)
      if (!mode || (mode === 'extended' && state.mode !== 'extended')) return
      const once = index === -1
      if (once && sent.has(event)) return
      if (mode === 'extended' && remaining <= 0) return
      const row = [event, version, device, ms, fps, index]
      if (mode === 'extended') row.push(detail, value)
      if (event === 'scene_rating' || event === 'app_rating') {
        // Rapid corrections of the same rating count as one submission.
        const id = [event, index, detail].join('/')
        clearTimeout(pending.get(id)?.timer)
        if (pending.size >= remaining && !pending.has(id)) return
        pending.set(id, { row, timer: setTimeout(() => flush(id), 900) })
      } else {
        if (once) sent.add(event)
        send(row)
      }
    },
  }
  function send(row) {
    const extended = row.length === 8
    const stored = read()
    if (stored === 'off' || state.mode === 'off') return
    if (extended) {
      if (stored !== 'extended' || state.mode !== 'extended' || remaining <= 0) return
      remaining--
    }
    try {
      void fetch(endpoint, {
        method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error',
        body: JSON.stringify(row),
      }).catch(() => {})
    } catch { /* Analytics can never block play. */ }
  }
  function flush(id) {
    const item = pending.get(id)
    if (!item) return
    pending.delete(id)
    clearTimeout(item.timer)
    send(item.row)
  }
  function update(mode) {
    if (state.mode !== mode) {
      state.revision++
      for (const item of pending.values()) clearTimeout(item.timer)
      pending.clear()
    }
    state.mode = mode
    window.dispatchEvent(new Event('analytics-change'))
  }
  window.waterfallAnalytics = state
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) update(read())
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) for (const id of pending.keys()) flush(id)
  })
  if (!state.enabledAtLoad) return
  if (token) {
    const beacon = document.createElement('script')
    beacon.type = 'module'
    beacon.src = 'https://static.cloudflareinsights.com/beacon.min.js'
    beacon.setAttribute('data-cf-beacon', JSON.stringify({ token }))
    document.head.append(beacon)
  }
  if (!endpoint) return
  state.report('launch')
  document.addEventListener('DOMContentLoaded', () => {
    if (!customElements.get('cascade-lab')) state.report('bundle_failed', performance.now())
  }, { once: true })
}
