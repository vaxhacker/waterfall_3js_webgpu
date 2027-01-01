import { focusedKey } from '@waterfallsim/sdk/input/focus'

// Only the focused canvas takes keys. Share the dispatcher's event guard
// without starting document shortcuts or controller polling on this page.
export function playerControls(
  canvas: HTMLCanvasElement,
  pause: HTMLButtonElement,
  reset: HTMLButtonElement,
) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const state = { paused: reduced.matches, yaw: 0, pitch: 0, zoom: 1 }
  const playback = (paused: boolean) => {
    state.paused = paused
    pause.textContent = paused ? 'Play' : 'Pause'
  }
  playback(state.paused)
  pause.addEventListener('click', () => playback(!state.paused))
  reduced.addEventListener('change', event => {
    if (event.matches) playback(true)
  })

  function orbit(yaw: number, pitch: number) {
    state.yaw = Math.max(-0.5, Math.min(0.5, yaw))
    state.pitch = Math.max(-0.25, Math.min(0.25, pitch))
  }
  function zoom(factor: number) {
    state.zoom = Math.max(0.75, Math.min(1.35, state.zoom * factor))
  }
  function home() {
    orbit(0, 0)
    state.zoom = 1
  }
  reset.addEventListener('click', home)
  canvas.tabIndex = 0
  canvas.setAttribute('aria-label', 'Waterfall view')
  canvas.setAttribute(
    'aria-description',
    'Arrow keys rotate, plus and minus zoom, Home resets the view, Space plays or pauses.',
  )
  function navigate(event: KeyboardEvent) {
    if (event.ctrlKey || event.metaKey || event.altKey) return
    const { yaw, pitch } = state
    switch (event.key) {
      case 'ArrowLeft':
        orbit(yaw - 0.05, pitch)
        break
      case 'ArrowRight':
        orbit(yaw + 0.05, pitch)
        break
      case 'ArrowUp':
        orbit(yaw, pitch + 0.025)
        break
      case 'ArrowDown':
        orbit(yaw, pitch - 0.025)
        break
      case '+':
      case '=':
        zoom(1.05)
        break
      case '-':
        zoom(1 / 1.05)
        break
      case 'Home':
        home()
        break
      case ' ':
        if (!event.repeat) playback(!state.paused)
        break
      default:
        return
    }
    event.preventDefault()
  }
  canvas.addEventListener('keydown', focusedKey(navigate))

  canvas.addEventListener(
    'wheel',
    event => {
      if (event.ctrlKey || event.metaKey || !event.deltaY) return
      event.preventDefault()
      const unit = event.deltaMode === 0 ? 1 : event.deltaMode === 1 ? 16 : canvas.clientHeight
      zoom(Math.exp(-event.deltaY * unit * 0.001))
    },
    { passive: false },
  )

  canvas.style.touchAction = 'pinch-zoom'
  let drag: { id: number; x: number; y: number } | undefined
  canvas.addEventListener('pointerdown', event => {
    if (drag || !event.isPrimary || event.button !== 0) return
    canvas.setPointerCapture(event.pointerId)
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
  })
  canvas.addEventListener('pointermove', event => {
    if (drag?.id !== event.pointerId) return
    const scale = 1 / Math.max(1, Math.min(canvas.clientWidth, canvas.clientHeight))
    orbit(state.yaw + (event.clientX - drag.x) * scale, state.pitch + (drag.y - event.clientY) * scale)
    drag.x = event.clientX
    drag.y = event.clientY
  })
  function end(event: PointerEvent) {
    if (drag?.id === event.pointerId) drag = undefined
  }
  canvas.addEventListener('pointerup', end)
  canvas.addEventListener('pointercancel', end)
  canvas.addEventListener('lostpointercapture', end)
  return state
}
