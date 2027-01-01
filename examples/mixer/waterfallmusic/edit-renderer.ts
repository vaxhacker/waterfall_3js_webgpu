import { wf33Frame } from '@waterfallsim/studio/scene/wf33-kernel'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { decodePart } from '@waterfallmusic/sdk/receiver'

const rate = 48000
const block = 32
const release = 1.5

export type ReceiverInput = {
  patch: string
  tempo: number
  seconds: number
  loop: boolean
  notes: ReturnType<typeof decodePart>
}

/** A single static WF-33 part. No project, recordings, routing or clock crosses the boundary. */
export interface EditRequest {
  id: number
  length: number
  frame: ReturnType<typeof wf33Frame>
  level: number
  tempo: number
  part: ReceiverInput['notes']
}
export type EditedSound = { left: Float32Array; right: Float32Array }
type Finish = (sound?: EditedSound) => void

/** Copy only after the transport has checked that the edit is still current. */
export function editBuffer({ left, right }: EditedSound) {
  const buffer = new AudioBuffer({ length: left.length, numberOfChannels: 2, sampleRate: rate })
  buffer.getChannelData(0).set(left)
  buffer.getChannelData(1).set(right)
  return buffer
}

/** The transport owns coalescing. At most one request, one timeout and
 * one stereo pair are in transit, even throughout a long dial movement. */
export class EditRenderer {
  private worker: Worker | undefined
  private serial = 0
  private disabled = false
  private pending: { id: number; length: number; timer: number; finish: Finish } | undefined

  get busy() {
    return !!this.pending
  }
  get available() {
    return (
      !this.disabled &&
      typeof Worker !== 'undefined' &&
      typeof document !== 'undefined' &&
      !!document.getElementById?.('wf33-edit-worker')
    )
  }
  private open() {
    const source = document.getElementById('wf33-edit-worker')?.textContent
    if (!source) throw Error('Missing WF-33 edit worker')
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    try {
      const worker = new Worker(url, { name: 'WaterfallMusic WF-33' })
      this.worker = worker
      worker.onerror = worker.onmessageerror = (event: Event) => {
        event.preventDefault()
        if (this.worker === worker) this.fail()
      }
      worker.onmessage = ({ data }: MessageEvent<EditedSound & { id: number }>) => {
        const request = this.pending
        if (this.worker !== worker || !request) return
        if (!Number.isSafeInteger(data?.id)) return this.fail()
        if (data.id !== request.id) return
        const valid = (side: Float32Array) => side instanceof Float32Array && side.length === request.length
        if (!valid(data.left) || !valid(data.right)) return this.fail()
        clearTimeout(request.timer)
        this.pending = undefined
        request.finish(data)
      }
      return worker
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  render(song: MusicProject, input: ReceiverInput, finish: Finish) {
    const { notes: part, seconds, tempo } = input
    // Bound the transfer to about 24 MiB, including the live release.
    // The receiver handles silence, timed expression and chased notes locally.
    if (
      !this.available ||
      this.pending ||
      seconds > 64 ||
      !part.volume ||
      !part.expression ||
      part.expressionChanges ||
      !part.notes.length ||
      part.notes.length > 8192 ||
      part.notes.some(note => note.age)
    )
      return false
    const scene = song.performance
    const frame = { ...wf33Frame(scene), root: (song.receiver.tuning * scene.audioRoot) / 110 }
    const level = scene.audioWf33 / 100
    const length = Math.ceil(((seconds + release) * rate) / block) * block
    const id = ++this.serial
    try {
      const worker = this.worker ?? this.open()
      const timer = window.setTimeout(() => {
        if (this.pending?.id === id) this.fail()
      }, 10000)
      this.pending = { id, length, timer, finish }
      worker.postMessage({ id, length, frame, level, tempo, part } satisfies EditRequest)
      return true
    } catch {
      // Creation, CSP and cloning failures use the original synchronous path.
      this.disabled = true
      this.close()
      return false
    }
  }
  private fail() {
    const finish = this.pending?.finish
    this.disabled = true
    this.close()
    finish?.()
  }
  close() {
    if (this.pending) clearTimeout(this.pending.timer)
    this.pending = undefined
    this.worker?.terminate()
    this.worker = undefined
  }
}
