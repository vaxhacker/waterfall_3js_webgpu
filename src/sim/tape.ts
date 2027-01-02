import type { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import { busGain } from '@waterfallsim/studio/scene/mixer'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { returnStage, type ReturnFrame, type SpaceLibrary } from '@waterfallsim/studio/scene/return-stage'
import { auxKey, type TapeDesign, type TapeId, type TapeReturn } from '@waterfallsim/studio/scene/tape-design'
import { tapeStage } from '@waterfallsim/studio/scene/tape-stage'
import { effectOrder, type EffectChains, type HostedChains } from '@waterfallsim/studio/scene/effect-chains'
import { createInsert } from '@waterfallsim/studio/scene/insert'
import type { KeyReader } from '@waterfallsim/studio/scene/bus-glue'
export { tapeStage, type TapeReading } from '@waterfallsim/studio/scene/tape-stage'

type RackFrame = ReturnFrame & { effectChains?: EffectChains; hostedChains?: HostedChains }

export function tapeRack(
  nodes: ReturnType<typeof audioNodes>,
  sum: AudioNode,
  eq?: AudioNode,
  readKey?: KeyReader,
  library?: SpaceLibrary,
  /** Give each return a point before its pan where its own sends can start. */
  outlets = false,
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
    const post = outlets ? gain(1) : undefined
    post?.connect(balance)
    const insert = createInsert(id, head, post ?? balance, readKey, input, library)
    const level = auxKey(id, 'Level'),
      mute = auxKey(id, 'Mute'),
      solo = auxKey(id, 'Solo')
    const position = auxKey(id, 'Pan')
    /** `feeding` keeps the effects running for this return's own sends while its output is closed. */
    function update(s: RackFrame, routed: boolean, exclusive: boolean, wait: number | undefined, area?: AreaResponse, feeding = false) {
      // −60 dB would still pass 10^(−60/20) = 0.001 of the signal. Here the bottom
      // stop closes the return altogether, even when soloed.
      const open = routed && s[mute] < 0.5 && (!exclusive || s[solo] >= 0.5) && s[level] > -60
      const running = open || (routed && feeding)
      const wet = effect.update(s, running, area)
      // The direct send and the effect share an input. Only bypass needs the
      // direct send. A silent wet pattern still owns this route. Opening both
      // would add an extra copy of the source to the mix.
      insert.update(s, wait, running, running && !wet, area)
      adjust(output.gain, open ? busGain(s[level]) : 0)
      adjust(balance.pan, s[position] / 100)
    }
    return { input, post, balance, output, get stage() { return insert.tapeStage }, update, insert, effect }
  }

  const a = createReturn('TapeA'),
    b = createReturn('TapeB')
  let idle: (() => void) | undefined
  return {
    library,
    a,
    b,
    solo: (s: TapeDesign) => s.audioTapeASolo >= 0.5 || s.audioTapeBSolo >= 0.5,
    update(s: RackFrame, sentA: boolean, sentB: boolean, exclusive: boolean, wait: number | readonly [number | undefined, number | undefined] = 0, area?: AreaResponse,
      feedingA = false, feedingB = false) {
      if (idle !== undefined) {
        idle()
        idle = undefined
      }
      master?.update(s, s.audioTapeBypass < 0.5 && effectOrder(s, 'Master').includes('Tape') ? s.audioTapeMix : 0)
      a.update(s, sentA, exclusive, typeof wait === 'number' ? wait : wait[0], area, feedingA)
      b.update(s, sentB, exclusive, typeof wait === 'number' ? wait : wait[1], area, feedingB)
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
