// Safari has no idle callback. A short timer leaves room for a frame.
export const idle = (work: (left: () => number) => void) =>
  'requestIdleCallback' in window
    ? requestIdleCallback((deadline) => work(() => deadline.timeRemaining()), { timeout: 2000 })
    : setTimeout(() => {
        const end = performance.now() + 5
        work(() => end - performance.now())
      }, 50)

/** Take small steps between frames, for as long as a step says there are more. */
export function inSpareMoments(step: () => boolean) {
  idle((left) => {
    let more = true
    do more = step()
    while (more && left() > 2)
    if (more) inSpareMoments(step)
  })
}
