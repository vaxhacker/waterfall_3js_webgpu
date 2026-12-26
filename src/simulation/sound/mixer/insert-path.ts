/**
 * The effects of one track in the order of its rack, built and wired as one route
 * through the browser's audio.
 */
import { analogStage } from '../../effects/analog'
import type { AnalogState } from '../../effects/analog-design'
import { audioNodes } from '../audio-nodes'
import { blkholeInsert } from '../../effects/blkhole/blkhole'
import { blkhole, holeFields, type HoleKey } from '../../effects/blkhole/blkhole-design'
import { afterFade, delayBank } from '../audio-timing'
import { glueInsert, type KeyReader } from '../../effects/compressors/bus-glue'
import { masterConverter } from '../../effects/converter/converter'
import { converter, converterKeys, type ConverterDesign } from '../../effects/converter/converter-design'
import type { EffectChains, RackEffect } from './effect-chains'
import type { AreaResponse } from '../rooms/environmental-acoustics'
import { bands, createEqualizer, eqKey, filterChoices, hasGain, outputEQDefaults } from '../../effects/equalizer/equalizer'
import { glue } from '../../effects/compressors/glue-design'
import {
  deviceKeys, deckFields, eqFields, glueFields, insertReverbDefaults, isReturn, reverbFields,
  type Binding, type ReverbKey, type TrackId,
} from './insert-design'
import { reverbInsert, type SpaceLibrary } from '../../effects/reverb/reverb-insert'
import { headKeys, tape, tapeKey, type TapeDesign } from '../../effects/tape/tape-design'
import { tapeStage } from '../../effects/tape/tape-stage'
import { unreachable } from '../../core/typed'

export type InsertStage = 'Source' | 'Channel' | RackEffect

type Port = Binding | HoleKey | 'audioLevel' | keyof TapeDesign | keyof ConverterDesign | ReverbKey |
  'audioTempo' | 'audioTapeAHeadBypass' | 'audioTapeBHeadBypass'
export type InsertFrame = Partial<Record<Port, number> & AnalogState> & { effectChains?: EffectChains }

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

export function eqProbe(keys: ReturnType<typeof deviceKeys>) {
  // A legacy strip can contain a flat EQ without an explicit rack entry.
  // Frequency, Q and on/off have no effect with unity gain. Probe only
  // fields that can wake a flat stereo path, even on a reused live frame.
  const shapes = bands.map(({ id }) => ({
    gain: keys[eqKey('audio', `${id}Gain`)],
    type: keys[eqKey('audio', `${id}Type`)],
  }))
  return (s: InsertFrame) => {
    if ((s[keys.audioEqBypass] ?? 0) >= 0.5 || s[keys.audioEqMix] === 0) return false
    if (s[keys.audioEqMode] || s[keys.audioEqTrim] || s[keys.audioEqLowCut] ||
        (s[keys.audioEqHighCut] ?? 20000) < 20000) return true
    for (const band of shapes) {
      const shape = filterChoices[Math.round(s[band.type] ?? 0)]
      if (!shape || s[band.gain] || !hasGain(shape[1])) return true
    }
    return false
  }
}

/** One physical route. Each correction worklet sums with its own dry wire
 * before the next device. A return tape head produces the wet signal alone.
 * Parallel injection belongs to this route, so an empty replacement can't
 * pass a second dry copy while its predecessor fades out. */
export function insertPath(
  id: TrackId, order: readonly RackEffect[], source: AudioNode, destination: AudioNode,
  readKey?: KeyReader, parallelInput?: AudioNode, library?: SpaceLibrary,
  room?: ReturnType<typeof reverbInsert>, cloud?: ReturnType<typeof blkholeInsert>,
) {
  const ctx = source.context
  const nodes = audioNodes(ctx)
  const { gain, set, initialize } = nodes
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
  // Both the wet return and its optional parallel feed go through tone.
  // Master tone lives on the deck, upstream of the split Master rack.
  const tone = id === 'Master' ? undefined : analogStage(nodes, id, entry ?? source)
  let end: AudioNode = tone?.output ?? entry ?? source
  // Retain the real summing nodes, including each device's dry blend.
  // No analyser or extra serial node is needed to build a strip.
  const taps: Partial<Record<InsertStage, AudioNode>> = { Source: source, Channel: end }
  const readEQ = order.includes('EQ') ? reader(eqFields, outputEQDefaults, keys) : undefined
  let deferred: InsertFrame | undefined
  const eq = readEQ && createEqualizer(ctx, 'audio', () => deferred && readEQ(deferred))
  let deck: ReturnType<typeof tapeStage> | undefined
  let bypass: GainNode | undefined
  let compressor: ReturnType<typeof glueInsert> | undefined
  let sampler: ReturnType<typeof masterConverter> | undefined
  let hole: ReturnType<typeof blkholeInsert> | undefined
  let reverb: ReturnType<typeof reverbInsert> | undefined
  for (const [i, name] of order.entries()) {
    if (name === 'EQ') {
      if (eq && end !== eq.input) connect(end, eq.input)
      end = eq?.output ?? end
      taps[name] = end
      continue
    }
    // Reuse an adjacent input or the final fader for summation. The
    // standard Tape → EQ → Glue strip needs no intermediate unity gains.
    const next = eq && order[i + 1] === 'EQ' ? eq.input
      : name === 'Glue' && i === order.length - 1 ? output : gain(1)
    switch (name) {
      case 'Tape':
        deck = tapeStage(end, next, aux ? id : 'Tape')
        if (aux) {
          bypass = gain(0)
          connect(end, bypass)
          bypass.connect(next)
        } else connect(end, next)
        break
      case 'Glue':
        compressor = glueInsert(end, next, readKey)
        break
      case 'Converter':
        sampler = masterConverter(end, next)
        break
      case 'Reverb':
        reverb = room?.attach(next) ?? reverbInsert(next, library)
        connect(end, reverb.input)
        break
      case 'BLKH0LE':
        hole = cloud?.attach(next) ?? blkholeInsert(next)
        connect(end, hole.input)
        break
      default:
        unreachable(name)
    }
    end = next
    taps[name] = end
  }
  // Even [] must line up with a neighbouring strip using lookahead.
  const alignment = !compressor && id !== 'Master' ? delayBank(end) : undefined
  if (end !== output) connect(alignment?.output ?? end, output)
  output.connect(destination)

  const needsEQ = eq && eqProbe(keys)
  const readGlue = compressor && reader(glueFields, glue.defaults, keys)
  const readTape = deck && (aux
    ? reader(headKeys.map(name => tapeKey(id, name)), tape.defaults)
    : reader(deckFields, tape.defaults, keys))
  const readConverter = sampler && reader(converterKeys, converter.defaults)
  const readHole = hole && reader(holeFields, blkhole.defaults, keys)
  const readReverb = reverb && reader(reverbFields, { ...insertReverbDefaults, audioTempo: 96 }, keys)
  const tapeBypass = aux ? (id === 'TapeA' ? 'audioTapeAHeadBypass' : 'audioTapeBHeadBypass') : keys.audioTapeBypass
  let first = true
  let parallel = false
  let closed = false
  let glueOn = false, tapeOn = false, reverbOn = false
  let cancelRelease: (() => void) | undefined

  // Bypass ramps run in the processors themselves. A single deadline
  // releases muted worklets unless the operator brings them back.
  function releaseIdle() {
    cancelRelease = undefined
    if (!glueOn) compressor?.retire()
    if (!tapeOn) deck?.stop()
    if (!sampler?.meter) sampler?.retire()
  }

  function processing() {
    return !!hole?.processing || reverbOn || !!tone?.processing || !!eq?.processing || compressor?.state === 'active' || deck?.state === 'active'
  }
  function route() {
    if (closed) return
    // Do not introduce a dry copy as the final parallel effect bypasses.
    // Its input and wet branch both take a moment to fade out.
    reverb?.route(!parallel || processing())
    hole?.route(!parallel || processing())
    if (direct) {
      const value = +(parallel && processing())
      // Preserve the original short fade on a parallel Glue-only return.
      if (first || (ctx.currentTime === 0 && tapeOn)) initialize(direct.gain, value)
      else set(direct.gain, value, 0.009)
    }
    if (bypass) {
      const value = +(!tapeOn || !ctx.audioWorklet || !!deck?.unavailable ||
        (!parallel && deck?.state === 'loading'))
      if (first || ctx.currentTime === 0) initialize(bypass.gain, value)
      else set(bypass.gain, value, 0.012)
    }
  }
  function align(wait: number) {
    alignment?.move(ctx.audioWorklet ? wait : 0)
    compressor?.align(wait)
  }
  function update(s: InsertFrame, wait: number | undefined, open: boolean, feed: boolean, area?: AreaResponse) {
    let release = false
    parallel = feed
    alignment?.move(ctx.audioWorklet ? wait ?? 0 : 0)
    tone?.update(s)
    if (eq && readEQ && needsEQ) {
      deferred = first || eq.processing || eq.observed || needsEQ(s) ? undefined : s
      if (!deferred) eq.update(readEQ(s))
    }
    if (hole && readHole) {
      const before = hole.ready
      // Master comes after the deck fader. Its note pads must still obey
      // low listening levels. Channel pads already pass through the fader.
      const level = s.audioLevel ?? 55
      hole.update(readHole(s), open && level > 0, id === 'Master' ? Math.min(1, level / 55) : 1)
      if (direct && !before && hole.ready) void hole.ready.then(route)
    }
    if (reverb && readReverb) {
      const frame = readReverb(s)
      frame.audioTempo = s.audioTempo ?? 96
      reverbOn = reverb.update(frame, open, area)
    }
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
      else cancelRelease = afterFade(ctx, 0.22, releaseIdle)
    }
    route()
    first = false
  }
  // A rapid reorder can retire several paths inside one meter timeout.
  // Drop those taps with this path. The source outlives its inserts.
  let releaseTap: ((node: AudioNode) => void) | undefined
  function tap(stage: InsertStage, release: (node: AudioNode) => void) {
    releaseTap = release
    return taps[stage]
  }
  function close() {
    if (closed) return
    closed = true
    if (releaseTap) for (const node of Object.values(taps)) if (node !== source) releaseTap(node)
    cancelRelease?.()
    if (firstWire) source.disconnect(firstWire)
    if (direct) parallelInput?.disconnect(direct)
    compressor?.close()
    sampler?.close()
    deck?.close()
    reverb?.close()
    hole?.close()
    alignment?.close()
    eq?.disconnect()
    tone?.close()
    entry?.disconnect()
    output.disconnect()
  }
  return {
    order, tap, update, align, close, processing, eq, deck, compressor, sampler, reverb, hole,
    level: output.gain,
  }
}
