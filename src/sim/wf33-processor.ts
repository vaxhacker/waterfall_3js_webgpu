/** The WF-33 in the audio thread: messages from the page, and the time of each note. */
import { wf33Kernel, wf33Rows, wf33Shape, type Wf33Frame } from '@waterfallsim/studio/scene/wf33-kernel'
import { wf33Blend, wf33Way } from '@waterfallsim/studio/scene/wf33-path'
import type { Wf33Note } from '@waterfallsim/studio/scene/wf33-score'

declare const sampleRate: number
declare const currentTime: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, processor: new () => AudioWorkletProcessor): void

export interface Wf33Beat {
  when: number
  phase: number
  /** Rounds of the path in a second. */
  pace: number
  /** Length of a sixteenth in seconds. */
  sixteenth: number
  notes: readonly Wf33Note[]
  /** Longest attack in seconds, for a chord that enters in its middle. */
  entry?: number
}
export type Wf33Message =
  | 'close'
  | 'rest'
  | { table: number; copies: readonly Float32Array[] }
  /** With `beats` the music starts anew: what sounds or waits makes room for them. */
  | { frame: Wf33Frame; beats?: readonly Wf33Beat[] }
  | Wf33Beat

// A frame alone leaves the queue in place. An explicit empty beats array clears
// it. Beats are consumed from the front, so a future beat would hold up an earlier
// one queued behind it.
// The clock is checked once per render block. In a 128-frame block a beat due on
// frame 1 (counting from zero) starts alongside one due on frame 128, a wait of
// 127 / 48000 ≈ 2.65 ms at 48 kHz.
function register(
  name: string, make: typeof wf33Kernel, way: typeof wf33Way, blend: typeof wf33Blend,
  shape: typeof wf33Shape, rows: readonly number[],
) {
  class Module extends AudioWorkletProcessor {
    private readonly tables: (readonly Float32Array[] | undefined)[] = []
    private readonly score: Wf33Beat[] = []
    private kernel: ReturnType<typeof wf33Kernel> | undefined
    private open = true
    constructor(options?: { processorOptions?: { opening: Wf33Message[] } }) {
      super()
      const receive = (data: Wf33Message) => {
        if (data === 'close') this.open = false
        else if (data === 'rest') {
          this.score.length = 0
          this.kernel?.rest(0.1)
        } else if ('copies' in data) this.tables[data.table] = data.copies
        else if ('frame' in data) {
          const { frame, beats } = data
          this.kernel ??= make(sampleRate, shape, rows, frame, this.tables, way, blend)
          this.kernel.update(frame, !!beats)
          if (!beats) return
          this.score.length = 0
          this.score.push(...beats)
        } else this.score.push(data)
      }
      for (const message of options?.processorOptions?.opening ?? []) receive(message)
      this.port.onmessage = ({ data }: MessageEvent<Wf33Message>) => receive(data)
    }
    process(_: Float32Array[][], [[left, right]]: [[Float32Array, Float32Array]]) {
      const { kernel, score } = this
      if (!this.open) return false
      if (!kernel) return true
      while (score[0] && score[0].when <= currentTime) {
        const beat = score.shift()!
        kernel.time(beat.phase, beat.pace)
        kernel.notes(beat.notes, beat.sixteenth, beat.entry)
      }
      kernel.process(left, right)
      return true
    }
  }
  registerProcessor(name, Module)
}
export const wf33Processor = 'cascade-wf33'
export const wf33Source = () =>
  `(${register.toString()})('${wf33Processor}', ${wf33Kernel.toString()}, ${wf33Way.toString()}, ${wf33Blend.toString()}, ` +
  `${JSON.stringify(wf33Shape)}, ${JSON.stringify(wf33Rows())})`
