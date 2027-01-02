import { wf33Kernel, wf33Rows, wf33Shape } from '@waterfallsim/studio/scene/wf33-kernel'
import { wf33Blend, wf33Way } from '@waterfallsim/studio/scene/wf33-path'
import { tableNames, wf33Table } from '@waterfallsim/studio/scene/wf33-tables'
import type { EditRequest } from '@waterfallmusic/sdk/edit-renderer'

const rate = 48000
const block = 32
const rows = wf33Rows()
const tables = tableNames.map(wf33Table)

/** Wf33Receiver's static, dry pass. A worker has no Web Audio nodes or
 * AudioBuffers. Use the same kernel and block boundaries on planar PCM. */
self.onmessage = ({ data }: MessageEvent<EditRequest>) => {
  const { id, length, frame, level, tempo, part } = data
  const { expression, notes } = part
  const left = new Float32Array(length)
  const right = new Float32Array(length)
  const synth = wf33Kernel(rate, wf33Shape, rows, frame, tables, wf33Way, wf33Blend)
  const ears = [new Float32Array(block), new Float32Array(block)] as const
  const sixteenth = 15 / tempo
  const gain = expression / 127
  synth.time(0, 1 / (16 * frame.bars * sixteenth))
  notes.sort((a, b) => a.start - b.start)
  let next = 0
  for (let i = 0; i < length; i += block) {
    while (next < notes.length && Math.round((notes[next]!.start * rate) / block) * block <= i) {
      const hit = notes[next++]!
      synth.notes([[hit.note - 69, hit.velocity / 127, hit.duration / sixteenth]], sixteenth)
    }
    synth.process(...ears)
    for (let k = 0; k < block; k++) {
      const j = i + k
      const fade = Math.min(1, (length - 1 - j) / 480)
      left[j] = ears[0][k]! * level * gain * fade
      right[j] = ears[1][k]! * level * gain * fade
    }
  }
  self.postMessage({ id, left, right }, { transfer: [left.buffer, right.buffer] })
}
