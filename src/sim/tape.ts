import type { audioNodes } from './audio-nodes'
import { busGain } from './mixer'
import type { AreaResponse } from './environmental-acoustics'
import { returnStage, type ReturnFrame, type SpaceLibrary } from './return-stage'
import { auxKey, type TapeDesign, type TapeId, type TapeReturn } from './tape-design'
import { tapeStage } from './tape-stage'
import { createInsert } from './insert'
import type { KeyReader } from './bus-glue'
export { tapeStage, type TapeReading } from './tape-stage'

export function tapeRack(
  nodes: ReturnType<typeof audioNodes>,
  sum: AudioNode,
  eq: AudioNode,
  room: AudioNode,
  readKey?: KeyReader,
  library?: SpaceLibrary,
) {
  const { gain, pan, set } = nodes
  const master = tapeStage(sum, eq, 'Tape')
  let first = true

  function adjust(param: AudioParam, value: number) {
    if (first) param.value = value
    else set(param, value, 0.009)
  }

  function createReturn(id: TapeReturn) {
    const input = gain(1)
    const balance = pan(0)
    const output = gain(0)
    const send = gain(0)
    balance.connect(output).connect(sum)
    output.connect(send).connect(room)
    const head = gain(1)
    const direct = gain(0)
    const effect = returnStage(id, input, head, library)
    input.connect(direct).connect(head)
    const playback = gain(1)
    const bypass = gain(0)
    head.connect(bypass).connect(playback)
    const stage = tapeStage(head, playback, id)
    const insert = createInsert(id, playback, balance, readKey)
    const level = auxKey(id, 'Level'),
      mute = auxKey(id, 'Mute'),
      solo = auxKey(id, 'Solo')
    const reverb = auxKey(id, 'Room'),
      position = auxKey(id, 'Pan')
    let loading: Promise<unknown> | undefined
    let parallel = false
    function update(s: ReturnFrame, routed: boolean, exclusive: boolean, wait: number, area?: AreaResponse) {
      const open = routed && s[mute] < 0.5 && (!exclusive || s[solo] >= 0.5) && s[level] > -60
      const wet = effect.update(s, open, area)
      const active = open && (!('audioTapeAHeadBypass' in s) ||
        (id === 'TapeA' ? s.audioTapeAHeadBypass : s.audioTapeBHeadBypass) < 0.5)
      stage.update(s, active ? 100 : 0)
      insert.update(s, wait)
      // A bypassed spatial effect can still feed tape, parallel EQ or
      // compression. With nothing processing, never add a second dry copy.
      const deck = active && !!nodes.ctx.audioWorklet && !stage.unavailable
      parallel = open && !wet && !deck
      adjust(direct.gain, open && !wet && (deck || insert.processing) ? 1 : 0)
      if (first) bypass.gain.value = deck ? 0 : 1
      else set(bypass.gain, deck ? 0 : 1, 0.012)
      // A single offline update may run before the Glue worklet loads.
      // Open its parallel path only after a connected detector is ready.
      const ready = insert.pendingGlue
      if (parallel && ready && ready !== loading) {
        loading = ready
        void ready.then(() => {
          if (parallel && insert.processing) set(direct.gain, 1, 0.009)
          loading = undefined
        })
      }
      adjust(output.gain, open ? busGain(s[level]) : 0)
      adjust(send.gain, busGain(s[reverb]))
      adjust(balance.pan, s[position] / 100)
    }
    return { input, output, stage, update, insert, effect }
  }

  const a = createReturn('TapeA'),
    b = createReturn('TapeB')
  const stages = { Tape: master, TapeA: a.stage, TapeB: b.stage }
  let idle: number | undefined
  return {
    a,
    b,
    solo: (s: TapeDesign) => s.audioTapeASolo >= 0.5 || s.audioTapeBSolo >= 0.5,
    update(s: ReturnFrame, sentA: boolean, sentB: boolean, exclusive: boolean, wait = 0, area?: AreaResponse) {
      if (idle !== undefined) {
        clearTimeout(idle)
        idle = undefined
      }
      master.update(s, s.audioTapeBypass >= 0.5 ? 0 : s.audioTapeMix)
      a.update(s, sentA, exclusive, wait, area)
      b.update(s, sentB, exclusive, wait, area)
      first = false
    },
    read: (id: TapeId) => stages[id].meter,
    get ready() {
      return Promise.all([master.ready, a.stage.ready, b.stage.ready, a.insert.ready, b.insert.ready, a.effect.ready])
    },
    silence() {
      if ('startRendering' in nodes.ctx || idle !== undefined) return
      // Let the studio's output ramp finish before releasing busy worklets.
      idle = window.setTimeout(() => {
        for (const stage of Object.values(stages)) stage.stop()
        a.effect.close()
        b.effect.close()
        idle = undefined
      }, 180)
    },
    close() {
      clearTimeout(idle)
      master.close()
      for (const auxiliary of [a, b]) {
        auxiliary.effect.close()
        auxiliary.insert.close()
        auxiliary.stage.close()
        auxiliary.output.disconnect()
      }
    },
  }
}
