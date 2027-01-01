import { openingGraphics, prioritizeOpening, softwareAdapter, startOpening } from '@waterfallsim/studio/graphics/first-device'
import { loadingChoice } from '@waterfallsim/studio/scene/loading-policy'

startOpening()

// Keep the ordinary module scripts and retry path in control of startup.
// The opening borrows the device. Only shader submission gets a short head start.
async function showOpening() {
  const data = document.currentScript?.dataset
  const graphics = openingGraphics()
  if (
    !graphics || !data?.ravine ||
    !/^\?lite=(1|ultra)$/.test(location.search) || location.hash ||
    loadingChoice() !== 'Auto' || typeof DecompressionStream === 'undefined'
  ) return
  // A retry or restored scene need not be the default waterfall. The editor
  // consumes these records, so only check for their presence here.
  try {
    if (['cascade:retry', 'cascade:resume', 'waterfallsim.recovery'].some(key => sessionStorage.getItem(key) !== null)) return
  } catch {
    // Storage is optional.
  }
  const cover = document.querySelector<HTMLElement>('launch-status')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  if (!cover || cover.hidden || cover.matches('[failure],[live],[revealing],[retargeted]') || motion.matches) return

  const release = prioritizeOpening()
  const controller = new AbortController()
  const { signal } = controller
  const canvas = document.createElement('canvas')
  canvas.id = 'opening-player'
  canvas.setAttribute('aria-hidden', 'true')
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:-2;pointer-events:none'
  canvas.hidden = true
  const observer = new MutationObserver(() => {
    if (!cover.isConnected || cover.hidden || cover.matches('[failure],[live],[retargeted]') ||
        (cover.hasAttribute('revealing') && canvas.hidden)) stop()
  })
  function stop() {
    release()
    observer.disconnect()
    controller.abort()
    canvas.remove()
  }
  observer.observe(cover, { attributes: true, attributeFilter: ['hidden', 'failure', 'live', 'revealing', 'retargeted'] })
  if (cover.parentNode) observer.observe(cover.parentNode, { childList: true })
  window.addEventListener('pagehide', stop, { signal })
  window.addEventListener('hashchange', stop, { signal })
  motion.addEventListener('change', stop, { signal })
  try {
    const module = import('@waterfallsim/studio/graphics/opening-player')
    const landscape = fetch(data.ravine, { signal, priority: 'high' }).then(response => {
      if (!response.ok || !response.body) throw Error('Opening landscape unavailable.')
      return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
    })
    const ready = Promise.all([module, graphics]).then(async ([renderer, { device, adapter }]) => {
      signal.throwIfAborted()
      if (softwareAdapter(adapter)) throw Error('Software adapter')
      await renderer.compileOpening(device)
      return { renderer, device }
    })
    const [{ renderer, device }, bytes] = await Promise.all([ready, landscape])
    if (signal.aborted || !cover.isConnected) return stop()
    void device.lost.then(stop)
    cover.append(canvas)
    await renderer.openingPlayer(canvas, device, bytes, signal, release, stop)
  } catch {
    // A late or missing optional asset leaves the original poster in place.
    stop()
  }
}

void showOpening().catch(() => {})
