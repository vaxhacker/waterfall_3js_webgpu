import { FramePacer } from '../../simulation/performance/frame-pacing'

// A closed card may still have work on the device. Keep one live draw on
// software and wake only the latest selection from its completion. Hardware
// can batch notifications, so it retains the normal adaptive queue.
export class PreviewPacer extends FramePacer {
  private latest: { signal: AbortSignal; start: () => void } | undefined

  override get limit() {
    return this.software ? 1 : super.limit
  }

  private cancel = () => {
    this.latest?.signal.removeEventListener('abort', this.cancel)
    this.latest = undefined
  }

  open(signal: AbortSignal, start: () => void) {
    if (signal.aborted) return
    this.cancel()
    if (!this.software || !this.pending) {
      start()
      return
    }
    this.latest = { signal, start }
    signal.addEventListener('abort', this.cancel, { once: true })
  }

  override complete(id: number, now: number) {
    super.complete(id, now)
    if (this.pending || !this.latest) return
    const { signal, start } = this.latest
    this.cancel()
    if (!signal.aborted) start()
  }
}
