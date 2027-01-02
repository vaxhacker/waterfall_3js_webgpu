import { wf33Frame } from '@waterfallsim/studio/scene/wf33-kernel'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { decodePart } from '@waterfallmusic/sdk/receiver'

const rate = 48000
const block = 32
const release = 1.5

export type ReceiverInput = {
  patch: string
  voice?: NonNullable<MusicProject['receiverVoice']>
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
type Finish = (sound: EditedSound) => void

/** Copy only after the transport has checked that the edit is still current. */
export function editBuffer({ left, right }: EditedSound) {
  const buffer = new AudioBuffer({ length: left.length, numberOfChannels: 2, sampleRate: rate })
  buffer.getChannelData(0).set(left)
  buffer.getChannelData(1).set(right)
  return buffer
}

type WorkerReply = { id: number; error?: boolean; input?: boolean; reason?: string; checkpoint?: number }
type Pending<Input, Output> = {
  id: number
  input: Input
  timer: number
  checkpoint: number
  checkpoints: number
  finish: (result: Output) => void
  cancelled: (() => void) | undefined
}

// Inflate asynchronously before constructing the worker. Its source is a
// single local script, even under a policy that disallows nested Blob imports.
async function unpackProgram(source: string) {
  if (typeof DecompressionStream === 'undefined') throw Error('gzip decompression is unavailable')
  const text = atob(source)
  const bytes = new Uint8Array(text.length)
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i)
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream, { headers: { 'Content-Type': 'text/javascript' } }).blob()
}

// Several lanes can open the same embedded script in one turn. Share
// only the immutable program, never the worker, URL, or its sample banks.
const programs = new WeakMap<HTMLElement, { source: string; blob: Promise<Blob>; readers: number }>()
function loadProgram(element: HTMLElement, source: string) {
  let program = programs.get(element)
  if (!program || program.source !== source) {
    const blob = unpackProgram(source)
    program = { source, blob, readers: 0 }
    programs.set(element, program)
    void blob.catch(() => {
      if (programs.get(element) === program) programs.delete(element)
    })
  }
  const shared = program
  shared.readers++
  return {
    blob: shared.blob,
    release(cancelled: boolean) {
      // Never make a new Play wait on a stalled inflation after Stop.
      if (!--shared.readers && cancelled && programs.get(element) === shared) programs.delete(element)
    },
  }
}

/** Each embedded renderer owns one worker and at most one in-flight job.
 * The transport coalesces edits. A dropped job never restarts a stopped song.
 * A handled failure consumes the job just like success. Returning false would
 * ask the transport to synthesize it again on the display thread. */
export abstract class RenderWorker<Input extends object, Reply, Output> {
  private worker: Worker | undefined
  private serial = 0
  private loading: ReturnType<typeof loadProgram> | undefined
  onFailure?: (error: Error) => void
  private pending: Pending<Input, Output> | undefined

  protected constructor(
    private readonly script: string,
    private readonly name: string,
    private readonly timeout: number,
    private readonly initialize?: (worker: Worker, element: HTMLElement, recordings?: string) => void,
  ) {}

  protected abstract accept(input: Input, reply: Reply): Output

  protected get started() {
    return !!this.worker
  }
  get busy() {
    return !!this.pending
  }
  get available() {
    // Headless and custom SDK hosts can omit a renderer. The packaged Music
    // desktop always includes both, so a missing program there is a fault.
    if (typeof document === 'undefined') return false
    return !!document.getElementById?.(this.script) || !!document.getElementById?.('waterfallmusic')
  }
  /** Attach private resources only when the target worker is ready.
   * A cancelled load must never mark an asset as sent to its replacement. */
  protected prepare?(input: Input): Input
  private open(script: Blob, element: HTMLElement, recordings?: string) {
    const url = URL.createObjectURL(script)
    try {
      const worker = new Worker(url, { name: this.name })
      this.worker = worker
      worker.onerror = worker.onmessageerror = (event: Event) => {
        event?.preventDefault?.()
        if (this.worker !== worker) return
        if (event?.type === 'messageerror') this.fail('could not decode a reply', event)
        else this.fail('stopped unexpectedly', event)
      }
      worker.onmessage = ({ data }: MessageEvent<Reply & WorkerReply>) => {
        const request = this.pending
        if (this.worker !== worker || !request) return
        if (data?.error && data.id === undefined)
          return this.fail(data.input ? 'could not decode a request' : 'could not load its program')
        if (!Number.isSafeInteger(data?.id)) return this.fail('sent an invalid request number')
        if (data.id !== request.id) return
        if (data.error) return this.fail(data.reason || 'could not render the part')
        if (data.checkpoint !== undefined) {
          if (data.checkpoint !== request.checkpoint + 1 || data.checkpoint > request.checkpoints)
            return this.fail('sent invalid progress')
          clearTimeout(request.timer)
          request.checkpoint = data.checkpoint
          request.timer = this.watch(request.id, request.checkpoint)
          return
        }
        let result: Output
        try {
          result = this.accept(request.input, data)
        } catch (cause) {
          return this.fail('sent invalid audio', cause)
        }
        clearTimeout(request.timer)
        this.pending = undefined
        request.finish(result)
      }
      this.initialize?.(worker, element, recordings)
      return worker
    } finally {
      URL.revokeObjectURL(url)
    }
  }
  private watch(id: number, checkpoint: number) {
    return window.setTimeout(() => {
      if (this.pending?.id === id && this.pending.checkpoint === checkpoint) this.fail('timed out')
    }, this.timeout)
  }
  protected send(input: Input, finish: (result: Output) => void, cancelled?: () => void, checkpoints = 0) {
    if (this.pending || !this.available) return false
    const id = ++this.serial
    const timer = this.watch(id, 0)
    this.pending = { id, input, timer, finish, cancelled, checkpoint: 0, checkpoints }
    void this.post(id, input, checkpoints)
    return true
  }
  private async post(id: number, input: Input, checkpoints: number) {
    let stage = 'send the request'
    try {
      let worker = this.worker
      if (!worker) {
        stage = 'load the program'
        const element = document.getElementById(this.script)
        const source = element?.textContent
        if (!element || !source) throw Error('Missing ' + this.script)
        if (typeof Worker === 'undefined') throw Error('Web Workers are unavailable')
        const recordings = element.dataset?.recordings
        let script: Blob
        if (element.dataset?.compression === 'gzip') {
          const load = loadProgram(element, source)
          this.loading = load
          script = await load.blob
          // Stop and timeout have already released their reader.
          if (this.pending?.id !== id) return
          load.release(false)
          this.loading = undefined
        } else script = new Blob([source], { type: 'text/javascript' })
        stage = 'start the worker'
        worker = this.open(script, element, recordings)
      }
      stage = 'send the request'
      if (this.prepare) input = this.prepare(input)
      worker.postMessage(checkpoints ? { ...input, id, checkpoints } : { ...input, id })
    } catch (cause) {
      if (this.pending?.id !== id) return
      const detail = cause instanceof Error ? ': ' + cause.message : ''
      this.fail('could not ' + stage + detail, cause)
    }
  }
  private dispose() {
    this.loading?.release(true)
    this.loading = undefined
    if (this.pending) clearTimeout(this.pending.timer)
    this.pending = undefined
    this.worker?.terminate()
    this.worker = undefined
  }
  private fail(reason: string, cause?: unknown) {
    const request = this.pending
    this.dispose()
    if (!request) return
    // Pause first. This invalidates the transport ticket before releasing
    // an initial Play that is waiting for a reply. Never invoke finish here.
    try {
      const error = Error(this.name + ' worker failed (' + reason + ').', { cause })
      if (!this.onFailure) throw error
      this.onFailure(error)
    } finally {
      request.cancelled?.()
    }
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
  render(song: MusicProject, input: ReceiverInput, finish: Finish, cancelled?: () => void) {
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
    const voice = input.voice ?? song.receiverVoice
    if (!voice) return false
    const { frame, level } = voice
    const length = Math.ceil(((seconds + release) * rate) / block) * block
    return this.send({ length, frame, level, tempo, part }, finish, cancelled)
  }
}
