import { audioModule } from '@waterfallsim/sdk/audio/module'
import { jogKernel, type JogMove, type TapePosition } from '@waterfallsim/studio/scene/jog-kernel'

declare const sampleRate: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void

function register(make: typeof jogKernel, name: string) {
  class Reel extends AudioWorkletProcessor {
    private readonly tape = make(sampleRate)
    private closed = false
    private report = 0
    private watching = false
    constructor() {
      super()
      this.port.onmessage = ({ data }: MessageEvent<JogMove | 'close' | 'watch' | 'hide'>) => {
        if (data === 'close') this.closed = true
        else if (data === 'watch' || data === 'hide') {
          this.watching = data === 'watch'
          this.report = 0
        } else {
          this.tape.command(data)
          if (data.type === 'scene') {
            this.report = 0
            this.port.postMessage('scene')
          }
        }
      }
    }
    process(inputs: Float32Array[][], outputs: Float32Array[][]) {
      if (this.closed) return false
      const l = outputs[0]?.[0], r = outputs[0]?.[1]
      if (!l || !r) return true
      this.tape.process(inputs[0]?.[0], inputs[0]?.[1], l, r)
      if (!this.watching) return true
      this.report -= l.length
      if (this.report <= 0) {
        this.port.postMessage(this.tape.position())
        this.report = sampleRate / 30
      }
      return true
    }
  }
  registerProcessor(name, Reel)
}

const name = 'waterfall-speaker-jog'
const install = audioModule(() => `(${register.toString()})(${jogKernel.toString()}, '${name}')`)

/** Only the physical destination moves. Recorders, meters, stream and
 * sidechains stay wired to their original, forward-running outputs. */
export class SpeakerJog {
  private node?: AudioWorkletNode
  private closed = false
  private running = false
  private level = 0
  private latest: TapePosition | undefined
  private waitingForScene = false
  private resets = 0
  // Neither wheel needs to stay open to keep the speaker badge accurate.
  get secondsBehind() { return this.latest?.behind ?? 0 }
  get delayed() { return this.secondsBehind >= .05 }
  private readonly listeners = new Set<(position: TapePosition) => void>()
  state: 'loading' | 'ready' | 'unavailable' = 'loading'
  constructor(private readonly source: GainNode) {
    const ctx = source.context
    if (!ctx.audioWorklet || 'startRendering' in ctx) {
      this.state = 'unavailable'
      return
    }
    void install(ctx).then(() => {
      if (this.closed || ctx.state === 'closed') return
      const node = new AudioWorkletNode(ctx, name, {
        channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2],
      })
      source.connect(node)
      this.node = node
      node.port.onmessage = ({ data }: MessageEvent<TapePosition | 'scene'>) => {
        // The two wheels can still have position messages in flight when
        // Next is pressed twice. Ignore them until the latest reset lands.
        if (data === 'scene') this.resets--
        else if (!this.resets) this.report(data)
      }
      node.onprocessorerror = () => this.fail()
      this.move({ type: 'level', value: this.level })
      if (this.running && !this.waitingForScene) this.move({ type: 'start' })
      if (this.listeners.size) node.port.postMessage('watch')
      node.connect(ctx.destination)
      source.disconnect(ctx.destination)
      this.state = 'ready'
    }).catch(() => this.fail())
  }
  private fail() {
    if (!this.closed) {
      this.source.connect(this.source.context.destination)
      this.close()
    }
    this.state = 'unavailable'
    this.report({ available: 0, behind: 0, speed: 1 })
  }
  move(action: JogMove) {
    if (action.type === 'scene') {
      this.waitingForScene = true
      if (this.node) this.resets++
      this.node?.port.postMessage(action)
      this.report({ available: 0, behind: 0, speed: 1 })
      return
    }
    if (action.type === 'live' || action.type === 'sleep') {
      this.latest = undefined
    }
    this.node?.port.postMessage(action)
  }
  /** The incoming deck is now the only scene reaching the speakers. */
  recordScene() {
    if (!this.waitingForScene) return
    this.waitingForScene = false
    if (this.running) this.move({ type: 'start' })
  }
  private report(position: TapePosition) {
    this.latest = this.running && !this.closed ? position : undefined
    for (const listener of this.listeners) listener(position)
  }
  /** SCRUBZ and the speaker popover share one read head. Each view releases
   * only its own subscription. No clock messages are needed without a view. */
  watch(listener: (position: TapePosition) => void) {
    if (!this.listeners.size) this.node?.port.postMessage('watch')
    this.listeners.add(listener)
    // A second window can open between worklet reports. Its first paint
    // must show the same counter as the wheel that was just moved.
    if (this.latest) listener(this.latest)
    return () => {
      if (this.listeners.delete(listener) && !this.listeners.size) this.node?.port.postMessage('hide')
    }
  }
  listen(level: number, running: boolean) {
    if (level !== this.level) {
      this.level = level
      this.move({ type: 'level', value: level })
    }
    if (running === this.running) return
    this.running = running
    if (!running || !this.waitingForScene) this.move({ type: running ? 'start' : 'sleep' })
  }
  close() {
    this.closed = true
    this.latest = undefined
    const node = this.node
    if (!node) return
    node.onprocessorerror = null
    node.port.postMessage('close')
    node.port.close()
    node.disconnect()
    this.source.disconnect(node)
    delete this.node
  }
}
