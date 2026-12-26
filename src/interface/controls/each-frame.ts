/** A schedule for VisibleMeter that follows the screen, for things that move
 * under the hand. A window that is mostly covered keeps its slower timer. */
export function eachFrame(tick: () => void, delay: number) {
  if (delay > 40) {
    const timer = window.setInterval(tick, delay)
    return () => window.clearInterval(timer)
  }
  let frame = 0
  const next = () => {
    frame = requestAnimationFrame(next)
    tick()
  }
  frame = requestAnimationFrame(next)
  return () => cancelAnimationFrame(frame)
}
