import { audioNodes } from './audio-nodes'
import { atAudioTime, delayBank } from './audio-timing'
import { glueInsert, type KeyReader } from './bus-glue'
import { masterConverter } from './converter'
import { converter, converterKeys, type ConverterDesign } from './converter-design'
import type { EffectChains, RackEffect } from './effect-chains'
import { createEqualizer, outputEQDefaults } from './equalizer'
import { glue } from './glue-design'
import {
  deviceKeys, deckFields, eqFields, glueFields, isReturn, type Binding, type TrackId,
} from './insert-design'
import { headKeys, tape, tapeKey, type TapeDesign } from './tape-design'
import { tapeStage } from './tape-stage'

type Port = Binding | keyof TapeDesign | keyof ConverterDesign | 'audioTapeAHeadBypass' | 'audioTapeBHeadBypass'
export type InsertFrame = Partial<Record<Port, number>> & { effectChains?: EffectChains }

// Bind parameter addresses once. Project into a small reusable object, never
// copy the simulation frame. Old strips can supply just their original dials.
function reader<K extends Port, T extends Record<K, number>>(
  keys: readonly K[], defaults: T, ports?: Readonly<Record<NoInfer<K>, Port>>,
) {
  const values = { ...defaults }
  const bindings = keys.map(key => ({ key, port: ports?.[key] ?? key }))
  return (s: InsertFrame) => {
    for (const { key, port } of bindings) values[key] = (s[port] ?? defaults[key]) as T[K]
    return values
  }
}

/** One physical route. Each correction worklet sums with its own dry wire
 * before the next device. A return tape head produces the wet signal alone.
 * Parallel injection belongs to this route, so an empty replacement can't
 * pass a second dry copy while its predecessor fades out. */
export function insertPath(
  id: TrackId, order: readonly RackEffect[], source: AudioNode, destination: AudioNode,
  readKey?: KeyReader, parallelInput?: AudioNode,
) {
  const ctx = source.context
  const { gain, set } = audioNodes(ctx)
  const keys = deviceKeys(id)
  const aux = isReturn(id)
  const output = gain(0)
  // Only a parallel return needs a private summing point at its entrance.
  // Keep track of our own first wire so closing a path leaves other cues
  // and a warming replacement attached to the same source.
  let firstWire: AudioNode | undefined
  function connect(input: AudioNode, target: AudioNode) {
    if (input === source) firstWire = target
    input.connect(target)
  }
  const entry = parallelInput && gain(1)
  const direct = parallelInput && gain(0)
  if (entry && direct) {
    connect(source, entry)
    parallelInput?.connect(direct).connect(entry)
  }
  let end: AudioNode = entry ?? source
  const eq = order.includes('EQ') ? createEqualizer(ctx, 'audio') : undefined
  let deck: ReturnType<typeof tapeStage> | undefined
  let bypass: GainNode | undefined
  let compressor: ReturnType<typeof glueInsert> | undefined
  let sampler: ReturnType<typeof masterConverter> | undefined
  for (let i = 0; i < order.length; i++) {
    const name = order[i]
    if (name === 'EQ' && eq) {
      if (end !== eq.input) connect(end, eq.input)
      end = eq.output
      continue
    }
    // Reuse an adjacent input or the final fader for summation. The
    // standard Tape → EQ → Glue strip needs no intermediate unity gains.
    const next = eq && order[i + 1] === 'EQ' ? eq.input
      : name === 'Glue' && i === order.length - 1 ? output : gain(1)
    if (name === 'Tape') {
      deck = tapeStage(end, next, aux ? id : 'Tape')
      if (aux) {
        bypass = gain(0)
        connect(end, bypass)
        bypass.connect(next)
      } else connect(end, next)
    } else if (name === 'Glue') compressor = glueInsert(end, next, readKey)
    else sampler = masterConverter(end, next)
    end = next
  }
  // Even [] must line up with a neighbouring strip using lookahead.
  const alignment = !compressor && id !== 'Master' ? delayBank(end) : undefined
  if (end !== output) connect(alignment?.output ?? end, output)
  output.connect(destination)

  const readEQ = eq && reader(eqFields, outputEQDefaults, keys)
  const readGlue = compressor && reader(glueFields, glue.defaults, keys)
  const readTape = deck && (aux
    ? reader(headKeys.map(name => tapeKey(id, name)), tape.defaults)
    : reader(deckFields, tape.defaults, keys))
  const readConverter = sampler && reader(converterKeys, converter.defaults)
  const tapeBypass = aux ? (id === 'TapeA' ? 'audioTapeAHeadBypass' : 'audioTapeBHeadBypass') : keys.audioTapeBypass
  let first = true
  let parallel = false
  let closed = false
  let glueOn = false, tapeOn = false
  let cancelRelease: (() => void) | undefined

  // Bypass ramps run in the processors themselves. A single deadline
  // releases the muted worklets unless the operator brings them back.
  function releaseIdle() {
    cancelRelease = undefined
    if (!glueOn) compressor?.retire()
    if (!tapeOn) deck?.stop()
    if (!sampler?.meter) sampler?.retire()
  }

  function processing() {
    return !!eq?.processing || compressor?.state === 'active' || deck?.state === 'active'
  }
  function route() {
    if (closed) return
    if (direct) {
      const value = +(parallel && processing())
      // Preserve the original short fade on a parallel Glue-only return.
      if (first || (ctx.currentTime === 0 && tapeOn)) direct.gain.value = value
      else set(direct.gain, value, 0.009)
    }
    if (bypass) {
      const value = +(!tapeOn || !ctx.audioWorklet || !!deck?.unavailable ||
        (!parallel && deck?.state === 'loading'))
      if (first || ctx.currentTime === 0) bypass.gain.value = value
      else set(bypass.gain, value, 0.012)
    }
  }
  function align(wait: number) {
    alignment?.move(ctx.audioWorklet ? wait : 0)
    compressor?.align(wait)
  }
  function update(s: InsertFrame, wait: number | undefined, open: boolean, feed: boolean) {
    let release = false
    parallel = feed
    alignment?.move(ctx.audioWorklet ? wait ?? 0 : 0)
    if (eq && readEQ) eq.update(readEQ(s))
    if (compressor && readGlue) {
      const on = open && (s[keys.audioGlueMix] ?? 0) > 0 && (s[keys.audioGlueBypass] ?? 0) < 0.5
      if (on || glueOn) {
        if (!on) release = true
        const frame = readGlue(s)
        if (!open) frame.audioGlueMix = 0
        compressor.update(frame, wait)
        if (direct && !glueOn && on) void compressor.ready?.then(route)
        glueOn = on
      } else compressor.align(wait ?? 0)
    }
    if (deck && readTape) {
      const enabled = open && (s[tapeBypass] ?? (aux ? 0 : 1)) < 0.5
      const wet = enabled ? (aux ? 100 : s[keys.audioTapeMix] ?? 100) : 0
      if (wet || tapeOn) {
        if (!wet) release = true
        deck.update(readTape(s), wet)
        if (bypass && !tapeOn && wet) void deck.ready?.then(route)
        tapeOn = wet > 0
      }
    }
    if (sampler && readConverter) {
      const wasOn = !!sampler.meter
      sampler.update(readConverter(s))
      if (wasOn && !sampler.meter) release = true
    }
    if (release) {
      cancelRelease?.()
      if (ctx.currentTime === 0) releaseIdle()
      else cancelRelease = atAudioTime(ctx, ctx.currentTime + 0.22, releaseIdle)
    }
    route()
    first = false
  }
  function close() {
    if (closed) return
    closed = true
    cancelRelease?.()
    if (firstWire) source.disconnect(firstWire)
    if (direct) parallelInput?.disconnect(direct)
    compressor?.close()
    sampler?.close()
    deck?.close()
    alignment?.close()
    eq?.disconnect()
    entry?.disconnect()
    output.disconnect()
  }
  return {
    order, update, align, close, processing, eq, deck, compressor, sampler,
    level: output.gain,
  }
}
