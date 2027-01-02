// Serialized into Firefox BiDi and Playwright. Use the player's completed
// GPU frame counters, never the browser's animation callbacks, as evidence.
export async function playerMetrics() {
  const now = () => Math.round(performance.now())
  const water = document.querySelector('#water')
  const controls = document.querySelector('#controls')
  const pause = document.querySelector('#pause')
  const reset = document.querySelector('#reset')
  const status = document.querySelector('#status')
  const result = {
    ready: false,
    error: null,
    frames: [],
    width: innerWidth,
    height: innerHeight,
  }

  // Observe changes instead of polling. Even the pause acknowledgement can
  // arrive without another animation callback on an idle or throttled tab.
  function until(label, check, timeout = 4000) {
    return new Promise((resolve, reject) => {
      const observer = new MutationObserver(sample)
      const timer = setTimeout(() => finish('Timed out waiting for ' + label), timeout)
      function finish(error) {
        clearTimeout(timer)
        observer.disconnect()
        if (error) reject(new Error(error))
        else resolve()
      }
      function sample() {
        if (status.hasAttribute('data-error'))
          return finish(status.textContent.trim() || status.dataset.error || 'Player failed')
        if (check()) finish()
      }
      for (const node of [controls, water, status]) observer.observe(node, { attributes: true })
      sample()
    })
  }

  try {
    if (!water || !controls || !pause || !reset || !status) throw new Error('Missing player elements')
    const state = water.dataset
    const frames = result.frames
    await until(
      'four moving frames',
      () => {
        if (
          controls.hidden ||
          document.hidden ||
          !controls.getClientRects().length ||
          !water.getClientRects().length
        )
          return false
        const frame = Number(state.frame),
          time = Number(state.time)
        const last = frames.at(-1)
        if (!(frame > 0) || !Number.isFinite(time) || state.paused !== 'false') return false
        if (last && (frame <= last.frame || time <= last.time)) return false
        frames.push({ frame, time, done: now() })
        return frames.length >= 4
      },
      20000,
    )
    result.motionMs = frames.at(-1).done
    result.canvasWidth = water.width
    result.canvasHeight = water.height

    pause.click()
    await until('pause', () => state.paused === 'true')
    result.pauseMs = now() - result.motionMs
    const pausedFrame = Number(state.frame),
      pausedTime = Number(state.time)
    const resume = now()
    pause.click()
    await until(
      'resumed water',
      () => state.paused === 'false' && Number(state.frame) > pausedFrame && Number(state.time) > pausedTime,
    )
    result.interactiveMs = now()
    result.resumeMs = result.interactiveMs - resume

    const yaw = Number(state.yaw),
      zoom = Number(state.zoom)
    if (!Number.isFinite(yaw) || !Number.isFinite(zoom)) throw new Error('Missing camera state')
    water.focus()
    function key(key, code) {
      for (const type of ['keydown', 'keyup'])
        water.dispatchEvent(
          new KeyboardEvent(type, {
            key,
            code,
            bubbles: true,
            cancelable: true,
          }),
        )
    }
    key('ArrowRight', 'ArrowRight')
    await until('camera turn', () => Math.abs(Number(state.yaw) - yaw) > 0)
    result.turnMs = now()
    key('+', 'Equal')
    await until('zoom', () => Math.abs(Number(state.zoom) - zoom) > 0)
    result.zoomMs = now()
    reset.click()
    await until('camera reset', () => Number(state.yaw) === yaw && Number(state.zoom) === zoom)
    result.resetMs = now()
    result.ready = true
  } catch (error) {
    result.error = String(error?.message || error)
  }

  const assets = [...performance.getEntriesByType('navigation'), ...performance.getEntriesByType('resource')]
  result.requests = assets.length
  result.transferBytes = assets.reduce((sum, a) => sum + a.transferSize, 0)
  result.encodedBytes = assets.reduce((sum, a) => sum + a.encodedBodySize, 0)
  result.marks = performance.getEntriesByType('mark').map(({ name, startTime }) => ({ name, startTime }))
  return result
}
