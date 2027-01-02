import { audioNodes, noiseBuffer } from '@waterfallsim/sdk/audio/nodes'
import { afterFade } from '@waterfallsim/studio/scene/audio-timing'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import type { insertReverbDefaults } from '@waterfallsim/studio/scene/insert-design'
import { createReverb } from '@waterfallsim/studio/scene/reverb'

export interface SpaceLibrary {
  gorge: AudioBuffer
  read: (file: string) => Promise<AudioBuffer>
  rooms: Map<number, Promise<AudioBuffer>>
  /** Playback uses a substitute impulse when a room processor fails. Measurements must know. */
  onProcessorFailure?: () => void
}

// Standalone mixers without an asset loader share a synthesized fallback.
// The studio passes its real library, including the measured responses.
const fallback = new WeakMap<BaseAudioContext, SpaceLibrary>()
export function roomProcessor(
  nodes: ReturnType<typeof audioNodes>, gate: GainNode, wet: GainNode, signal: AbortSignal,
  library?: SpaceLibrary, strip?: string, name = strip,
) {
  const ctx = nodes.ctx
  let spaces = library ?? fallback.get(ctx)
  if (!spaces) {
    const gorge = noiseBuffer(ctx, true)
    spaces = { gorge, rooms: new Map(), read: async () => gorge }
    fallback.set(ctx, spaces)
  }
  gate.channelCount = 2
  gate.channelCountMode = 'explicit'
  return createReverb(nodes, gate, wet, spaces.gorge, spaces.read, signal, spaces.rooms, spaces.onProcessorFailure, strip, name)
}

type Frame = typeof insertReverbDefaults & { audioTempo: number; loudness?: number; audioClockRooms?: boolean }

// Preserve one room per insert across rack edits. Its wet history can be
// seconds long. Only the dry route and the feed into the room need to move.
// With a strip, Hold capture and Spectral freeze are kept in the song that plays.
export function reverbInsert(destination: AudioNode, library?: SpaceLibrary, strip?: string, name = strip) {
  const ctx = destination.context
  const nodes = audioNodes(ctx)
  const inlet = nodes.gain(1)
  const outlet = nodes.gain(1)
  let routes = 0
  let cancelIdle: (() => void) | undefined
  function open() {
    if (first) nodes.begin()
    const pending = new AbortController()
    const gate = nodes.gain(0)
    const wet = nodes.gain(0)
    const play = roomProcessor(nodes, gate, wet, pending.signal, library, strip, name)
    inlet.connect(gate)
    wet.connect(outlet)
    return {
      gate, wet, play,
      close() {
        pending.abort()
        nodes.stop()
        inlet.disconnect(gate)
        gate.disconnect()
        wet.disconnect()
      },
    }
  }
  let room: ReturnType<typeof open> | undefined
  let ready: Promise<void> | undefined
  let first = true
  let mix = 0
  function adjust(param: AudioParam, value: number) {
    if (first || ctx.currentTime === 0) nodes.initialize(param, value)
    else nodes.set(param, value, 0.009)
  }
  function update(s: Frame, enabled: boolean, area?: AreaResponse) {
    mix = enabled && s.audioReverbBypass < 0.5 ? s.audioReverbMix / 100 : 0
    if (mix) {
      cancelIdle?.()
      cancelIdle = undefined
      room ??= open()
      ready = room.play(s, s.audioArea ? area?.forReverb(s) : undefined)
    } else if (room && !cancelIdle) {
      if (s.audioClockRooms) room.play.pause()
      // A bypass can outlive the path which first scheduled retirement.
      if (ctx.currentTime === 0) retire()
      else cancelIdle = afterFade(ctx, 0.22, retire)
    }
    if (room) {
      // At a steady 25% mix the room sees the full input and returns a quarter of
      // its response. Multiplying both gains by 0.25 would give only 1/16 for new
      // sound, while a tail already in the room would still come back at 1/4.
      adjust(room.gate.gain, +(mix > 0))
      adjust(room.wet.gain, mix)
    }
    first = false
    return mix > 0
  }
  function silence() {
    if (!room) return
    adjust(room.gate.gain, 0)
    adjust(room.wet.gain, 0)
  }
  function retire() {
    cancelIdle?.()
    cancelIdle = undefined
    room?.close()
    room = undefined
    ready = undefined
  }
  function attach(target: AudioNode) {
    // Feed only once, even while both routes run. The rack fades these
    // sends together with the corresponding outputs, including on reversal.
    const input = nodes.gain(1)
    const send = nodes.gain(routes ? 0 : 1)
    const dry = nodes.gain(1)
    input.connect(dry).connect(target)
    input.connect(send).connect(inlet)
    outlet.connect(target)
    routes++
    let initial = true
    return {
      input, feed: send.gain, attach, update, silence,
      route(audible: boolean) {
        // Each path owns its own dry copy. At 25% mix the selected one supplies
        // 3/4 of the original alongside the shared room output.
        const value = audible ? 1 - mix : 0
        if (initial || ctx.currentTime === 0) nodes.initialize(dry.gain, value)
        else nodes.set(dry.gain, value, 0.009)
        initial = false
      },
      get ready() { return ready },
      get valves() { return mix ? room?.play.readValves() : undefined },
      get lost() { return mix > 0 && !!room?.play.lost() },
      close() {
        input.disconnect()
        dry.disconnect()
        send.disconnect()
        outlet.disconnect(target)
        routes--
        if (!routes) retire()
      },
    }
  }
  return attach(destination)
}
