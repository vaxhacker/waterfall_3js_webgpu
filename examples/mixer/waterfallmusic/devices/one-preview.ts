import {
  buildTable,
  type ReaderMessage,
  settingsFor,
  type WaveSettings,
} from '@waterfallmusic/sdk/devices/one-engine'
import type { WaveAudio } from '@waterfallmusic/sdk/devices/one-model'
import type { Patch } from '@waterfallmusic/sdk/devices/types'

type Source = { audio: WaveAudio; s: WaveSettings; concertA: number }
type Expression = Extract<ReaderMessage, { type: 'expression' }>
type Strike = Extract<ReaderMessage, { type: 'down' }>
export type PreviewMessage =
  | Exclude<ReaderMessage, { type: 'load' }>
  | {
      type: 'load'
      audio: WaveAudio | undefined
      s: WaveSettings
      concertA: number
      bank: ReturnType<typeof buildTable>
      revision: number
      expression: Expression
    }

const structural = [
  'mode',
  'snap',
  'start',
  'end',
  'root',
  'tune',
  'reverse',
  'loopStart',
  'loopEnd',
  'seam',
] as const

/** One audition output per panel. The first key gesture unlocks audio. */
export class WavePreview {
  private source: Source | undefined
  private context: AudioContext | undefined
  private node: AudioWorkletNode | undefined
  private controls: Expression = { type: 'expression', bend: 0, wheel: 0 }
  private output: { pan: StereoPannerNode; level: GainNode } | undefined
  private needsTable = false
  private opening = false
  private pending = new Map<string, Strike>()
  private revision = 0
  private count = 0

  constructor(private readonly onPosition?: (position: number) => void) {}

  get active(): number {
    return this.count
  }

  load(patch: Patch, audio: WaveAudio, concertA: number, tempo = 120) {
    if (this.source?.audio === audio && this.source.concertA === concertA) {
      this.update(patch, tempo)
      return
    }
    const replaceAudio = audio !== this.source?.audio
    this.source = { audio, s: settingsFor(patch, tempo), concertA }
    this.pending.clear()
    this.install(replaceAudio)
  }

  /** Performance controls follow the player's hands, never the saved patch. */
  expression(bend: number, wheel: number, pressure = 0) {
    bend = Number.isFinite(bend) ? Math.max(-100, Math.min(100, bend)) : 0
    wheel = Number.isFinite(wheel) ? Math.max(0, Math.min(100, wheel)) : 0
    if (
      this.controls.bend === bend &&
      this.controls.wheel === wheel &&
      (this.controls.pressure ?? 0) === pressure
    )
      return
    this.controls = { type: 'expression', bend, wheel, pressure }
    this.send(this.controls)
  }

  update(patch: Patch, tempo = this.source?.s.tempo) {
    const source = this.source
    if (!source) return
    const previous = source.s
    const s = settingsFor(patch, tempo)
    if (previous.tempo === s.tempo && Object.keys(s.patch).every(k => previous.patch[k] === s.patch[k]))
      return
    source.s = s
    if (structural.some(k => previous[k] !== s[k])) {
      this.pending.clear()
      // A trim drag can change dozens of times between notes. Fade once and
      // calculate only the final table when the next strike actually needs it.
      if (s.mode === 'wave' && this.node) {
        if (!this.needsTable) this.send({ type: 'stop' })
        this.needsTable = true
      } else this.install(false)
    } else if (!this.needsTable) {
      if (s.pan !== previous.pan || s.level !== previous.level) this.mix(s, false)
      this.send({ type: 'set', s })
    }
  }

  private mix(s: WaveSettings, reset: boolean) {
    if (!this.output || !this.context) return
    const { pan, level } = this.output
    const { currentTime } = this.context
    const set = (param: AudioParam, value: number) => {
      if (reset) {
        param.cancelScheduledValues(currentTime)
        param.setValueAtTime(value, currentTime)
      } else param.setTargetAtTime(value, currentTime, 0.01)
    }
    set(pan.pan, s.pan / 100)
    set(level.gain, s.level / 100)
  }

  private send(message: PreviewMessage) {
    this.node?.port.postMessage(message)
  }

  private install(replaceAudio: boolean) {
    if (!this.node || !this.source) return
    this.needsTable = false
    this.count = 0
    this.onPosition?.(-1)
    const { audio, s, concertA } = this.source
    this.mix(s, true)
    // Compute on the main thread. Trim edits reuse the processor's copy of
    // the recording and never transfer ownership of the shared PCM buffers.
    this.send({
      type: 'load',
      revision: ++this.revision,
      expression: this.controls,
      s,
      concertA,
      audio: replaceAudio ? audio : undefined,
      bank:
        s.mode === 'wave'
          ? buildTable(audio, 48000, s, concertA)
          : { table: new Float32Array(0), usable: false },
    })
  }

  down(key: string, note: number, velocity: number) {
    if (!this.source) return
    if (this.needsTable) this.install(false)
    const strike: Strike = { type: 'down', key, midi: note, velocity }
    if (!this.opening && this.node && this.context?.state === 'running') {
      this.send(strike)
      return
    }
    this.pending.set(key, strike)
    if (!this.opening) void this.open()
  }

  up(key: string) {
    const s = this.source?.s
    // A short ungated tap still plays once if the module is loading.
    if (s?.mode !== 'sample' || s.gate) this.pending.delete(key)
    this.send({ type: 'up', key })
  }

  stop() {
    this.pending.clear()
    this.send({ type: 'stop' })
  }

  private async open() {
    this.opening = true
    let context = this.context
    try {
      context ??= new AudioContext({ latencyHint: 'interactive' })
      this.context = context
      // Call resume before yielding the initiating user activation.
      await Promise.all([
        context.resume(),
        this.node ? undefined : context.audioWorklet.addModule('one-worklet.js'),
      ])
      if (context !== this.context) return
      if (!this.node) {
        const node = new AudioWorkletNode(context, 'one-wave', { numberOfInputs: 0, outputChannelCount: [2] })
        this.node = node
        node.port.onmessage = ({
          data,
        }: MessageEvent<{ revision: number; count: number; position: number }>) => {
          if (node !== this.node || data.revision !== this.revision) return
          this.count = data.count
          this.onPosition?.(data.position)
        }
        node.onprocessorerror = () => {
          if (node === this.node) this.fail(new Error('One Wave processor stopped.'))
        }
        const pan = context.createStereoPanner()
        const level = context.createGain()
        this.output = { pan, level }
        const guard = new AudioWorkletNode(context, 'one-wave-output', {
          channelCount: 2,
          outputChannelCount: [2],
        })
        node.connect(pan).connect(level).connect(guard).connect(context.destination)
        this.install(true)
      }
      // Only play notes still requested for the current source.
      for (const strike of this.pending.values()) this.send(strike)
      this.pending.clear()
      this.opening = false
    } catch (error) {
      if (context === this.context) this.fail(error)
    }
  }

  private fail(error: unknown) {
    this.disconnect()
    console.error('One Wave audition unavailable', error)
  }

  private disconnect() {
    this.pending.clear()
    this.needsTable = false
    this.count = 0
    this.onPosition?.(-1)
    this.opening = false
    this.node?.port.close()
    this.node?.disconnect()
    this.node = undefined
    this.output = undefined
    const context = this.context
    this.context = undefined
    if (context && context.state !== 'closed') void context.close().catch(() => {})
  }

  close() {
    this.source = undefined
    this.disconnect()
  }
}
