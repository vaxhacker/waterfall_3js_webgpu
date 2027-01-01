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

type Pending<Input, Output> = {
  id: number
  input: Input
  timer: number
  finish: (result?: Output) => void
  cancelled: (() => void) | undefined
}

/** Each embedded renderer owns one worker and at most one in-flight job.
 * The transport coalesces edits. A dropped job never restarts a stopped song.
 * A fault requests a local render and disables just this worker for the desk. */
export abstract class RenderWorker<Input extends object, Reply, Output> {
  private worker: Worker | undefined
  private serial = 0
  private disabled = false
  private pending: Pending<Input, Output> | undefined

  protected constructor(
    private readonly script: string,
    private readonly name: string,
    private readonly timeout: number,
    private readonly initialize?: (worker: Worker) => void,
  ) {}

  protected abstract accept(input: Input, reply: Reply): Output

  get busy() {
    return !!this.pending
  }
  get available() {
    return (
      !this.disabled &&
      typeof Worker !== 'undefined' &&
      typeof document !== 'undefined' &&
      !!document.getElementById?.(this.script)
    )
  }
  private open() {
    const source = document.getElementById(this.script)?.textContent
    if (!source) throw Error('Missing ' + this.script)
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    try {
      const worker = new Worker(url, { name: this.name })
      this.worker = worker
      worker.onerror = worker.onmessageerror = (event: Event) => {
        event?.preventDefault?.()
        if (this.worker === worker) this.fail()
      }
      worker.onmessage = ({ data }: MessageEvent<Reply & { id: number }>) => {
        const request = this.pending
        if (this.worker !== worker || !request) return
        if (!Number.isSafeInteger(data?.id)) return this.fail()
        if (data.id !== request.id) return
        let result: Output
        try {
          result = this.accept(request.input, data)
        } catch {
          return this.fail()
        }
        clearTimeout(request.timer)
        this.pending = undefined
        request.finish(result)
      }
      this.initialize?.(worker)
      return worker
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  protected send(input: Input, finish: (result?: Output) => void, cancelled?: () => void) {
    if (this.pending || !this.available) return false
    const id = ++this.serial
    try {
      const worker = this.worker ?? this.open()
      const timer = window.setTimeout(() => {
        if (this.pending?.id === id) this.fail()
      }, this.timeout)
      this.pending = { id, input, timer, finish, cancelled }
      worker.postMessage({ ...input, id })
      return true
    } catch {
      // Creation, CSP and cloning failures use the local path immediately.
      this.disabled = true
      this.dispose()
      return false
    }
  }
  private dispose() {
    if (this.pending) clearTimeout(this.pending.timer)
    this.pending = undefined
    this.worker?.terminate()
    this.worker = undefined
  }
  private fail() {
    const finish = this.pending?.finish
    this.disabled = true
    this.dispose()
    finish?.()
  }
  close() {
    const cancelled = this.pending?.cancelled
    this.dispose()
    cancelled?.()
  }
}

type DryVoice = Omit<EditRequest, 'id'>

export class EditRenderer extends RenderWorker<DryVoice, EditedSound, EditedSound> {
  constructor() {
    super('wf33-edit-worker', 'WaterfallMusic WF-33', 10000)
  }
  protected override accept({ length }: DryVoice, sound: EditedSound) {
    const valid = (side: Float32Array) => side instanceof Float32Array && side.length === length
    if (!valid(sound.left) || !valid(sound.right)) throw RangeError('Invalid WF-33 render')
    return sound
  }
  render(song: MusicProject, input: ReceiverInput, finish: Finish) {
    const { notes: part, seconds, tempo } = input
    // Bound the transfer to about 24 MiB, including the live release.
    // The receiver handles silence, timed expression and chased notes locally.
    if (
      !this.available ||
      this.busy ||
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
    return this.send({ length, frame, level, tempo, part }, finish)
  }
}
