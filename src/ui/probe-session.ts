import type { Reading } from '@waterfallsim/studio/graphics/probe'
import type { ProbeRequest } from '@waterfallsim/studio/scene/eyedropper'

interface ProbeHost {
  readonly index: number
  probe: ProbeRequest | undefined
  invalidate(): void
}

/** One reader at a time. Lab rejects stale GPU results before calling accept.
 * The shell owns focus, pointer coordinates and what to do with a sample. */
export class ProbeSession {
  private answer: ((reading?: Reading) => void) | undefined
  private scene: number | undefined
  pinning = false
  reading: Reading | undefined
  lastMark: Reading['world']

  constructor(private readonly host: ProbeHost, private readonly update: () => void) {}

  get pinned() { return this.scene !== undefined }
  get pinnedHere() { return this.scene === this.host.index }

  look(x: number, y: number, open: boolean, signal?: AbortSignal): Promise<Reading | undefined> {
    if (signal?.aborted) return Promise.resolve(undefined)
    if (open) return Promise.reject(Error('The person is using Probe. Try again when it is closed.'))
    this.answer?.()
    return new Promise((resolve) => {
      const cancel = () => finish()
      const late = setTimeout(cancel, 8000)
      const finish = (reading?: Reading) => {
        if (this.answer !== finish) return
        clearTimeout(late)
        signal?.removeEventListener('abort', cancel)
        this.answer = undefined
        this.host.probe = undefined
        resolve(reading)
      }
      this.answer = finish
      signal?.addEventListener('abort', cancel, { once: true })
      this.host.probe = { x, y, commit: true }
      this.host.invalidate()
    })
  }

  clear() {
    this.answer?.()
    this.scene = undefined
    this.pinning = false
    this.reading = undefined
    // Keep the last world position for tools that use it after Probe closes.
  }

  reset(reason: 'scene' | 'unavailable', open: boolean, resetPointer: () => ProbeRequest | undefined) {
    if (!open) return this.clear()
    const point = resetPointer()
    if (reason === 'scene' && this.pinned) this.host.probe = point
    this.clear()
    this.update()
  }

  inspect(point?: ProbeRequest) {
    if (this.pinned) {
      this.scene = undefined
      this.update()
    }
    this.host.probe = point
    this.pinning = !!point?.commit
  }

  accept(r: Reading, sampling: boolean): 'ignore' | 'sample' | 'display' {
    if (this.answer) {
      this.answer(r)
      return 'ignore'
    }
    if (this.pinned) return 'ignore'
    if (this.pinning) {
      if (!r.commit) return 'ignore'
      if (sampling) return 'sample'
      this.lastMark = r.world
      this.scene = this.host.index
      this.pinning = false
      this.host.probe = undefined
      this.update()
    }
    this.reading = r
    return 'display'
  }
}
