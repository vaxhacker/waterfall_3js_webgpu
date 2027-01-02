import assert from 'node:assert/strict'

// Optional instrumentation for a real browser. Do not charge style reads or
// frame sampling to the ordinary startup benchmark.
export function observeReveal(mode) {
  if (window !== window.top) return
  const state = { mode, samples: 0, intermediate: 0, duration: 0 }
  window.boot.handoff = state
  if (mode === 'light' || mode === 'full')
    localStorage.setItem('cascade.loading.v1', mode === 'light' ? 'Light' : 'Full only')
  if (mode === 'missing') {
    const fetch = window.fetch
    window.fetch = function (url, ...rest) {
      if (/ravine-.*\.bin/.test(String(url))) {
        state.blocked = true
        return Promise.resolve(new Response(null, { status: 404 }))
      }
      return fetch.call(this, url, ...rest)
    }
  }
  if (mode === 'reduced') {
    const match = window.matchMedia.bind(window)
    window.matchMedia = query => query.includes('prefers-reduced-motion')
      ? match(query.includes('no-preference') ? 'not all' : 'all')
      : match(query)
  }
  state.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const animate = Element.prototype.animate
  Element.prototype.animate = function (frames, options) {
    const animation = animate.call(this, frames, options)
    if (this.localName === 'launch-status') {
      state.duration = animation.effect.getTiming().duration
      state.started = Math.round(performance.now())
      state.completed = !!window.boot.frames[0]?.done
    }
    return animation
  }
  // A terrain reply can sit behind native compilation even when the worker
  // finished long ago. Track the page's ability to paint during that wait.
  let previous
  const sample = () => {
    const now = performance.now()
    if (previous !== undefined && !document.hidden)
      state.longestGap = Math.max(state.longestGap ?? 0, Math.round(now - previous))
    previous = document.hidden ? undefined : now
    const cover = document.querySelector('launch-status')
    if (cover?.hidden || window.boot.error || performance.now() > 120000) return
    requestAnimationFrame(sample)
    if (!cover) return
    state.samples++
    if (cover.hasAttribute('retargeted')) state.retargeted = true
    const opacity = Number(getComputedStyle(cover).opacity)
    if (opacity > 0 && opacity < 1) state.intermediate++
    const canvas = cover.querySelector('#opening-player:not([hidden])')
    if (canvas) state.admitted ??= Number(canvas.dataset.frame)
    if (cover.hasAttribute('live')) state.live ??= window.boot.previews.filter(f => f.done).length
    if (!canvas && !cover.hasAttribute('live')) return
    const video = cover.shadowRoot?.querySelector('waterfall-spinner')
    if (video && Number(getComputedStyle(video).opacity) > .05 &&
        (canvas ? Number(getComputedStyle(canvas).opacity) > .5 : Number(getComputedStyle(cover, '::before').opacity) < .5))
      state.overlap = true
  }
  requestAnimationFrame(sample)
}

export function checkReveal(report, plain) {
  const { handoff: h, progressive, previews } = report
  assert.ok(h.samples, 'No launch samples')
  assert.ok(!progressive.present, 'Opening remained after handoff')
  assert.ok(!h.overlap, 'Intro video over live water')
  if (h.admitted != null) assert.ok(h.admitted >= 2, 'Single-frame opening')
  if (h.live != null && !h.reduced) assert.ok(h.live >= 2, 'Single-frame terrain preview')
  if (h.mode === 'missing') assert.ok(h.blocked, 'Expected a baked landscape request')
  if (!['auto', 'switch'].includes(h.mode) || h.reduced) assert.equal(h.admitted, undefined)
  if (h.mode === 'full' || (plain && h.mode === 'auto' && !h.retargeted)) assert.equal(previews.length, 0)
  if (h.reduced || report.adapter.software || report.adapter.isFallbackAdapter) {
    assert.equal(h.duration, 0)
  } else {
    assert.ok(h.completed, 'Cover left before a completed editor frame')
    assert.ok(h.duration > 0 && h.duration <= 450, 'Missing or slow handoff')
    assert.ok(h.started <= report.reveal)
  }
}

// Hold just the readiness signal for a resident bank. Exercise the actual
// preview pipeline, queue fences and compositor without a cache-speed race.
export async function checkSwitch() {
  const lab = document.querySelector('cascade-lab').lab
  const surface = () => lab.canvas.parentNode.querySelector('[data-loading-view="switch"]')
  const frame = () => new Promise(requestAnimationFrame)
  const until = async (ready, message) => {
    const limit = performance.now() + 12000
    while (!ready()) {
      if (window.boot.error || performance.now() > limit) throw Error(window.boot.error || message)
      await frame()
    }
  }
  const original = lab.sceneWait
  let waiting = true
  lab.sceneWait = () => () => waiting
  try {
    const cut = () => lab.prepareSwitch(lab.settings, true)
    cut()
    if (surface()) throw Error('A short wait flashed a preview')
    await until(surface, 'Missing switch preview')
    const first = surface()
    await until(() => Number(getComputedStyle(first).opacity) > .5, 'Preview stayed transparent')
    cut()
    if (first.isConnected) throw Error('Superseded preview survived another cut')
    await until(surface, 'Missing replacement preview')
    const second = surface()
    const entry = second.getAnimations()[0]
    waiting = false
    await until(() => !second.isConnected, 'Finished preview failed to retire')
    if (surface() || lab.loadingView) throw Error('Preview leaked')
    if (!entry && !lab.camera.reducedMotion) throw Error('Missing switch fade')
    return { entry: entry?.effect.getTiming().duration, removed: true }
  } finally {
    waiting = false
    lab.sceneWait = original
  }
}
