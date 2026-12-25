import type { audioNodes } from '../../sound/audio-nodes'
import { afterFade } from '../../sound/audio-timing'
import { busGain } from '../../sound/mixer/mixer'
import type { AreaResponse } from '../../sound/rooms/environmental-acoustics'
import { returnStage, type ReturnFrame, type SpaceLibrary } from '../echo/return-stage'
import { auxKey, type TapeDesign, type TapeId, type TapeReturn } from './tape-design'
import { tapeStage } from './tape-stage'
import { effectOrder, type EffectChains } from '../../sound/mixer/effect-chains'
import { createInsert } from '../../sound/mixer/insert'
import type { KeyReader } from '../compressors/bus-glue'
export { tapeStage, type TapeReading } from './tape-stage'

type RackFrame = ReturnFrame & { effectChains?: EffectChains }

export function tapeRack(
  nodes: ReturnType<typeof audioNodes>,
  sum: AudioNode,
  eq?: AudioNode,
  readKey?: KeyReader,
  library?: SpaceLibrary,
) {
  const { gain, pan, set } = nodes
  // Standalone consoles can still supply an existing straight-through EQ
  // wire. A studio owns its full, movable Master rack separately.
  const master = eq && tapeStage(sum, eq, 'Tape')
  let first = true

  function adjust(param: AudioParam, value: number) {
    if (first) nodes.initialize(param, value)
    else set(param, value, 0.009)
  }

  function createReturn(id: TapeReturn) {
    const input = gain(1)
    const balance = pan(0)
    const output = gain(0)
    balance.connect(output).connect(sum)
    const head = gain(1)
    const effect = returnStage(id, input, head, library)
    const insert = createInsert(id, head, balance, readKey, input, library)
    const level = auxKey(id, 'Level'),
      mute = auxKey(id, 'Mute'),
      solo = auxKey(id, 'Solo')
    const position = auxKey(id, 'Pan')
    function update(s: RackFrame, routed: boolean, exclusive: boolean, wait: number, area?: AreaResponse) {
      const open = routed && s[mute] < 0.5 && (!exclusive || s[solo] >= 0.5) && s[level] > -60
      const wet = effect.update(s, open, area)
      insert.update(s, wait, open, open && !wet, area)
      adjust(output.gain, open ? busGain(s[level]) : 0)
      adjust(balance.pan, s[position] / 100)
    }
    return { input, output, get stage() { return insert.tapeStage }, update, insert, effect }
  }

  const a = createReturn('TapeA'),
    b = createReturn('TapeB')
  let idle: (() => void) | undefined
  return {
    library,
    a,
    b,
    solo: (s: TapeDesign) => s.audioTapeASolo >= 0.5 || s.audioTapeBSolo >= 0.5,
    update(s: RackFrame, sentA: boolean, sentB: boolean, exclusive: boolean, wait = 0, area?: AreaResponse) {
      if (idle !== undefined) {
        idle()
        idle = undefined
      }
      master?.update(s, s.audioTapeBypass < 0.5 && effectOrder(s, 'Master').includes('Tape') ? s.audioTapeMix : 0)
      a.update(s, sentA, exclusive, wait, area)
      b.update(s, sentB, exclusive, wait, area)
      first = false
    },
    read: (id: TapeId) => id === 'Tape' ? master?.meter : (id === 'TapeA' ? a : b).insert.tape,
    get ready() {
      return Promise.all([master?.ready, a.insert.ready, b.insert.ready, a.effect.ready, b.effect.ready])
    },
    silence(onIdle?: () => void) {
      if ('startRendering' in nodes.ctx || idle !== undefined) return
      // Let the studio's output ramp finish before releasing busy worklets.
      idle = afterFade(nodes.ctx, 0.18, () => {
        master?.stop()
        a.insert.silence()
        b.insert.silence()
        onIdle?.()
        a.effect.close()
        b.effect.close()
        idle = undefined
      })
    },
    close() {
      idle?.()
      master?.close()
      for (const auxiliary of [a, b]) {
        auxiliary.effect.close()
        auxiliary.insert.close()
        auxiliary.output.disconnect()
      }
    },
  }
}
