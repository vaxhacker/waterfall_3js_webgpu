import { eqProbe, hostEnabled } from '@waterfallsim/studio/scene/processor-routing'
import { type VintageBanks, type Boards } from '@waterfallsim/studio/scene/vintage-effects'
import { vintageInsert } from '@waterfallsim/studio/scene/vintage-kernel'
import { vintagePlan } from '@waterfallsim/studio/scene/vintage-filter'
import { sameVintage, type Vintage } from '@waterfallsim/studio/scene/vintage-design'
import { pitchShift } from '@waterfallsim/studio/scene/concert-pitch'
import { analogStage } from '@waterfallsim/studio/scene/analog'
import type { AnalogState } from '@waterfallsim/studio/scene/analog-design'
import { audioNodes } from '@waterfallsim/sdk/audio/nodes'
import { blkholeInsert } from '@waterfallsim/studio/scene/blkhole'
import { blkhole, holeFields, type HoleKey } from '@waterfallsim/studio/scene/blkhole-design'
import { afterFade, converterSeconds, delayBank, driveSeconds, eqSeconds, riptideSeconds, tapeSeconds, undertowSeconds, ventSeconds, warmSeconds } from '@waterfallsim/studio/scene/audio-timing'
import { glueInsert, type KeyReader } from '@waterfallsim/studio/scene/bus-glue'
import { masterConverter } from '@waterfallsim/studio/scene/converter'
import { converter, converterKeys, type ConverterDesign } from '@waterfallsim/studio/scene/converter-design'
import { effectOrder, hostedOrder, insertOrder, type HostedChains, type HostedInsert, type HostedProcessor, type EffectChains, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import type { AreaResponse } from '@waterfallsim/studio/scene/environmental-acoustics'
import { dubInsert, combInsert } from '@waterfallsim/studio/scene/space-insert'
import { dubDefaults, comb, spaceFields, type SpaceKey } from '@waterfallsim/studio/scene/space-design'
import { fumarole, ventFields, type VentKey } from '@waterfallsim/studio/scene/fumarole-design'
import { fumaroleInsert } from '@waterfallsim/studio/scene/fumarole'
import { audiowarmer, warmFields, type WarmKey } from '@waterfallsim/studio/scene/audiowarmer-catalog'
import { audiowarmerInsert } from '@waterfallsim/studio/scene/audiowarmer'
import { gate, gateFields, type GateKey } from '@waterfallsim/studio/scene/gate-design'
import { studioInsert } from '@waterfallsim/studio/scene/studio-insert'
import { colorInsert } from '@waterfallsim/studio/scene/color-insert'
import { isColor } from '@waterfallsim/studio/scene/color-design'
import { gateInsert } from '@waterfallsim/studio/scene/gate'
import { createEqualizer, eqPlan, outputEQDefaults, type EQSolo } from '@waterfallsim/sdk/audio/eq/bands'
import { plainScope } from '@waterfallsim/sdk/audio/eq/graph'
import { glue } from '@waterfallsim/studio/scene/glue-design'
import {
  channelIds, deviceKeys, deckFields, eqFields, glueFields, insertReverbDefaults, isReturn, reverbFields,
  type Binding, type ReverbKey, type TrackId,
} from '@waterfallsim/studio/scene/insert-design'
import { delayTimes } from '@waterfallsim/studio/scene/reverb'
import { rooms } from '@waterfallsim/studio/scene/reverb-design'
import { reverbInsert, type SpaceLibrary } from '@waterfallsim/studio/scene/reverb-insert'
import { headKeys, tape, tapeKey, type TapeDesign } from '@waterfallsim/studio/scene/tape-design'
import { tapeStage } from '@waterfallsim/studio/scene/tape-stage'

export { eqProbe } from '@waterfallsim/studio/scene/processor-routing'
export type InsertStage = 'Source' | 'Channel' | RackEffect | `host:${string}`

type Port = Binding | HoleKey | SpaceKey | VentKey | WarmKey | GateKey | 'audioLevel' | keyof TapeDesign | keyof ConverterDesign | ReverbKey |
  'audioTempo' | 'audioTapeAHeadBypass' | 'audioTapeBHeadBypass'
export type InsertFrame = Partial<Record<Port, number> & AnalogState & VintageBanks> & {
  /** The gate opens or stays shut by the first sample, whatever the block size. */
  gateFromFirstSample?: boolean
  /** Tape, SPACEDUB, UNDERTOW and Drive run their distortion at a higher internal rate.
   * High notes then fold no false tones into the audible range. */
  extraOversampling?: boolean
  /** Couple only the high-frequency difference between the wet tape channels. */
  differentialCrosstalk?: boolean
  /** Smooth both fractional sampling and the resulting steps of the wide clock. */
  bandlimitClock?: boolean
  /** Spread the early room reflections and keep very quiet sends audible. */
  denseRoomDiffusion?: boolean
  /** Stop exciting an outgoing tank early while its stored sound fades. */
  releaseTankDrive?: boolean
  /** Keep room changes in step with Music exports and bypass edits. */
  audioClockRooms?: boolean
  /** Use four samples for moving MISTBANK taps. */
  cubicRoomModulation?: boolean
  /** The other strips wait for the few frames that Tape, UNDERTOW, Drive, AUDIOWARMER,
   * RIPTIDE and FUMAR0LE take. */
  alignTapeAndUndertow?: boolean
  /** AUDIOWARMER matches its loudness within milliseconds of a sudden step in level. */
  warmthFollowsSteps?: boolean
  /** The transistor ladder of FUMAR0LE bends in every stage and sings at full Peak. */
  ladderBendsEveryStage?: boolean
  effectChains?: EffectChains
  hostedChains?: HostedChains
  avenue?: import('@waterfallsim/studio/scene/avenue').AvenueRack | null
  /** A host offering Avenue as a return effect can feed it even with the rack empty. */
  feedAvenue?: boolean
}
type FinalInsert = { readonly processing: boolean; readonly ready: Promise<void> | undefined }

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

// Playback and WAV rendering walk the same addresses at every automation
// stop. Only the projection is scratch. eqPlan consumes it synchronously
// and owns all of its results, including for another EQ on this strip.
const eqReaders = new Map<TrackId, (frame: InsertFrame) => typeof outputEQDefaults>()
function rackPlan(id: TrackId, frame: InsertFrame) {
  let read = eqReaders.get(id)
  if (!read) {
    read = reader(eqFields, outputEQDefaults, deviceKeys(id))
    eqReaders.set(id, read)
  }
  return eqPlan('audio', read(frame))
}

/** The EQ plans for a whole scene or just the strips being measured. */
export const rackEQs = (s: InsertFrame, strips: readonly TrackId[] = [...channelIds, 'Master']) => strips.flatMap(id => {
  const plans = effectOrder(s, id).includes('EQ') ? [rackPlan(id, s)] : []
  for (const entry of hostedOrder(s, id)) if (entry.equalizer) plans.push(rackPlan(id, entry.equalizer))
  return plans
})

function bindEQRanges() {
  const fields = eqFields.filter(key => key.endsWith('Range'))
  return ([...channelIds, 'Master'] as const).map(id => {
    const keys = deviceKeys(id)
    return { id, ranges: fields.map(key => ({ port: keys[key], initial: outputEQDefaults[key] })) }
  })
}
let eqRanges: ReturnType<typeof bindEQRanges> | undefined

function hasRange(frame: InsertFrame, ranges: ReturnType<typeof bindEQRanges>[number]['ranges']) {
  for (const { port, initial } of ranges) if (frame[port] ?? initial) return true
  return false
}

/** Only for readyToMove. Whole and spectral bands both need a nonzero Range.
 * Bind the addresses once, but read both lanes again on every resolved frame,
 * including edits made while a processor loads. Let eqPlan decide the rest. */
export function movingEQCandidates(s: InsertFrame) {
  eqRanges ??= bindEQRanges()
  const strips: TrackId[] = []
  for (const { id, ranges } of eqRanges) {
    if (hasRange(s, ranges)) {
      strips.push(id)
      continue
    }
    // Each additional EQ owns its settings, even without the original EQ.
    // One match is enough. rackEQs builds every plan for this strip in order.
    for (const copy of hostedOrder(s, id)) if (copy.equalizer && hasRange(copy.equalizer, ranges)) {
      strips.push(id)
      break
    }
  }
  return strips.length ? rackEQs(s, strips) : []
}

/** Loudness in half decibels, or the breathing water would send news with every picture. */
// One half-dB step multiplies amplitude by 10^(1/40). Half a step either way
// around unity spans 10^(±1/80), so .972 and 1.029 both send 1. The .001 floor is
// −60 dB.
export const stepped = (loudness: number) => 10 ** (Math.round(40 * Math.log10(Math.max(.001, loudness))) / 40)

type ColorStage = ReturnType<typeof colorInsert>

// Two rack paths can read the same delay while their inputs crossfade.
// A private send lets one path retire without disconnecting the other.
function delayRoute(stage: { unit: { input: AudioNode; close(): void } }, outlet: GainNode, target: AudioNode) {
  let routes = 0
  function attach(next: AudioNode) {
    const input = outlet.context.createGain()
    input.gain.value = routes++ ? 0 : 1
    input.connect(stage.unit.input)
    outlet.connect(next)
    return {
      input, attach,
      close() {
        input.disconnect()
        outlet.disconnect(next)
        if (!--routes) stage.unit.close()
      },
    }
  }
  return attach(target)
}

type HostedRoute = { entry: HostedInsert; unit: HostedProcessor; delay: ReturnType<typeof delayRoute> }
type ColorRoute = ColorStage & { name: RackEffect; delay?: ReturnType<typeof delayRoute> }

/** One physical route. Each correction worklet sums with its own dry wire
 * before the next device. A return tape head produces the wet signal alone.
 * Parallel injection belongs to this route, so an empty replacement can't
 * pass a second dry copy while its predecessor fades out. */
export function insertPath(
  id: TrackId, order: readonly RackEffect[], source: AudioNode, destination: AudioNode,
  readKey?: KeyReader, parallelInput?: AudioNode, library?: SpaceLibrary,
  room?: ReturnType<typeof reverbInsert>, cloud?: ReturnType<typeof blkholeInsert>, keep?: readonly ColorRoute[], layout?: Boards,
  hosted: readonly HostedInsert[] = [], retained?: readonly HostedRoute[], copy = '',
  /** Hear of an effect that has loaded or could not, which can change `seconds`. */
  retimed?: () => void,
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
  // The direct feed is independent of the fixed Echo or room. Leave it
  // outside the live graph while an empty return has no insert to feed.
  const feedDirect = direct && entry && nodes.layer([direct, entry])
  if (entry && direct) {
    connect(source, entry)
    parallelInput?.connect(direct)
  }
  // Both the wet return and its optional parallel feed go through tone.
  // Master tone lives on the deck, upstream of the split Master rack.
  const tone = copy || id === 'Master' ? undefined : analogStage(nodes, id, entry ?? source)
  let end: AudioNode = tone?.output ?? entry ?? source
  // Retain the real summing nodes, including each device's dry blend.
  const taps: Partial<Record<InsertStage, AudioNode>> = { Source: source, Channel: end }
  // A fresh delay line can take much longer to fill than a rack crossfade.
  // Leave unity wires for EQ on either side of each delay. Only the selected
  // position gets filters or readers. No live audio edges change on a move.
  const chain = insertOrder(order, hosted)
  const initialEQ = chain.indexOf('EQ')
  const series = initialEQ < 0 ? chain : chain.filter(name => name !== 'EQ')
  const positions = new Set<number>()
  if (initialEQ >= 0) positions.add(initialEQ)
  for (const [i, name] of series.entries()) {
    if (name === 'Dotted' || name === 'Trails' || name === 'Spectrum' || name === "TURBULENCE" || name === "SPACEDUB" || name === "Comb") {
      positions.add(i)
      positions.add(i + 1)
    }
  }
  const readEQ = positions.size ? reader(eqFields, outputEQDefaults, keys) : undefined
  let deferred: InsertFrame | undefined
  const slots: ReturnType<typeof createEqualizer<'audio'>>[] = []
  if (readEQ) for (const i of positions) {
    slots[i] = createEqualizer(ctx, 'audio', () => deferred && readEQ(deferred))
  }
  let eq = slots[initialEQ]
  if (eq) taps.EQ = eq.output
  let deck: ReturnType<typeof tapeStage> | undefined
  let routeTape: (() => boolean) | undefined
  let bypass: GainNode | undefined
  let compressor: ReturnType<typeof glueInsert> | undefined
  let sampler: ReturnType<typeof masterConverter> | undefined
  let hole: ReturnType<typeof blkholeInsert> | undefined
  let reverb: ReturnType<typeof reverbInsert> | undefined
  let resonator: ReturnType<typeof combInsert> | undefined
  let dub: ReturnType<typeof dubInsert> | undefined
  let vent: ReturnType<typeof fumaroleInsert> | undefined
  let warmth: ReturnType<typeof audiowarmerInsert> | undefined
  const colors: ColorRoute[] = []
  const extensions: HostedRoute[] = []
  let extra = hosted.reduce((n, effect) => n + effect.frames(ctx.sampleRate, !!ctx.audioWorklet), 0) / ctx.sampleRate
  // Make only the requested ports. A new location needs a rack crossfade,
  // while a knob move or bypass changes the existing processor in place.
  const boards: {
    name: RackEffect
    unit: ReturnType<typeof vintageInsert>
    pause: () => void
    update: (s: InsertFrame, open: boolean, loudness: number) => void
  }[] = []
  function board(name: RackEffect, from: AudioNode) {
    if (!layout?.[name]) return from
    const outlet = gain(1)
    const unit = vintageInsert(outlet)
    connect(from, unit.input)
    const enabled = hostEnabled(id, name)
    let last: Vintage | undefined
    let plan: ReturnType<typeof vintagePlan> | undefined
    let level = 0
    boards.push({
      name,
      unit,
      pause() {
        unit.silence()
        last = undefined
      },
      update(s: InsertFrame, open: boolean, loudness: number) {
        const before = unit.ready
        // A partial scene import can retain a legacy strip board. Give it
        // the same precedence as the editor so it never plays twice.
        const v = name === 'EQ+' && s.vintageEQ?.[id] ? undefined : s.vintageFX?.[id]?.[name]
        const on = v?.on && open && enabled(s)
        if (!on) {
          if (last) unit.silence()
          last = undefined
        } else if (last !== v || level !== loudness || !before || unit.unavailable) {
          // A failed load or processor error stays visible. A new scene
          // can open with exactly the same board and level. Let the
          // strip's scene latch decide when to retry, even if no one
          // has touched a knob since the failure.
          if (!plan || !sameVintage(last, v)) plan = vintagePlan(v, ctx.sampleRate)
          unit.update({ plan, loudness }, true)
          last = v
          level = loudness
          if (direct && unit.ready && before !== unit.ready) void unit.ready.then(route, () => {})
        }
      },
    })
    return outlet
  }
  function missingBoard(s: InsertFrame) {
    const fitted = s.vintageFX?.[id]
    return !!fitted && order.some((n) => fitted[n] && !boards.some((b) => b.name === n))
  }
  let door: ReturnType<typeof gateInsert> | undefined
  for (let i = 0; i <= series.length; i++) {
    const position = slots[i]
    if (position) {
      if (end !== position.input) connect(end, position.input)
      end = position === eq ? board('EQ', position.output) : position.output
      if (position === eq) taps.EQ = end
    }
    const name = series[i]
    if (!name) break
    if (typeof name !== 'string') {
      const next = slots[i + 1]?.input ?? gain(1)
      const previous = retained?.find(route => route.entry.key === name.key)
      const outlet = previous ? undefined : gain(1)
      const unit = previous?.unit ?? name.create(outlet!, readKey, library)
      const delay = previous?.delay.attach(next) ?? delayRoute({ unit }, outlet!, next)
      extensions.push({ entry: name, unit, delay })
      taps[`host:${name.key}`] = next
      connect(end, delay.input)
      end = next
      continue
    }
    if (name === 'EQ+') {
      end = board(name, end)
      taps[name] = end
      continue
    }
    // Reuse an adjacent input or the final fader for summation. The
    // standard Tape → EQ → Glue strip needs no intermediate unity gains.
    if (name === 'Peak') end = board(name, end)
    const next = layout?.[name] && name !== 'Peak'
      ? gain(1)
      : slots[i + 1]?.input ?? (name === 'Glue' && i === series.length - 1 ? output : gain(1))
    if (name === 'Tape') {
      if (aux) {
        bypass = gain(0)
        connect(end, bypass)
      }
      // Sum inside the worklet. Keep this rack's wire only for bypass,
      // after an insert's mix fade has finished. Other taps stay put.
      // A rack that already plays also keeps it while the recorder starts,
      // and gives it up in the same task that connects the recorder. A rack
      // that begins with Tape waits in silence, and a failed one stays silent.
      const dry = bypass ?? end
      let wired = true
      connect(dry, next)
      routeTape = () => {
        if (closed) return false
        const state = deck?.state
        const starting = state === 'loading' && wired && !first && !('startRendering' in ctx)
        // The wire of a return leaves through its own fade.
        const allowed = starting || (aux ? state === undefined || state === 'active' : state === undefined && !deck?.connected)
        if (allowed === wired) return starting
        if (allowed) connect(dry, next)
        else {
          dry.disconnect(next)
          if (dry === source && firstWire === next) firstWire = undefined
        }
        wired = allowed
        return starting
      }
      deck = tapeStage(end, next, aux ? id : 'Tape', id, { route: routeTape })
    } else if (name === 'BLKH0LE') {
      hole = cloud?.attach(next) ?? blkholeInsert(next, id, copy || id)
      connect(end, hole.input)
    } else if (name === 'Reverb') {
      reverb = room?.attach(next) ?? reverbInsert(next, library, id, copy || id)
      connect(end, reverb.input)
    } else if (name === 'Comb') {
      resonator = combInsert(next)
      connect(end, resonator.input)
    } else if (name === 'SPACEDUB') {
      dub = dubInsert(next)
      connect(end, dub.input)
    } else if (name === 'FUMAR0LE') {
      vent = fumaroleInsert(next)
      connect(end, vent.input)
    } else if (name === 'AUDIOWARMER') {
      warmth = audiowarmerInsert(next)
      connect(end, warmth.input)
    } else if (isColor(name) || name === 'UNDERTOW' || name === 'RIPTIDE' || name === 'MISTBANK') {
      const previous = keep?.find(stage => stage.name === name)
      if (previous?.delay) {
        const delay = previous.delay.attach(next)
        colors.push({ ...previous, delay })
        connect(end, delay.input)
      } else if (name === 'Dotted' || name === 'Trails' || name === 'Spectrum' || name === 'TURBULENCE' || name === 'MISTBANK' || name === 'ROT0R') {
        const outlet = gain(1)
        const stage = name === 'MISTBANK' ? studioInsert.MISTBANK(id, outlet) : colorInsert(name, id, outlet)
        const delay = delayRoute(stage, outlet, next)
        colors.push({ ...stage, name, delay })
        connect(end, delay.input)
      } else {
        const stage = isColor(name) ? colorInsert(name, id, next) : studioInsert[name](id, next)
        colors.push({ ...stage, name })
        connect(end, stage.unit.input)
      }
    } else if (name === 'Gate') {
      door = gateInsert(next)
      connect(end, door.input)
    } else if (name === 'Glue') compressor = glueInsert(end, next, readKey)
    else if (name === 'Converter') sampler = masterConverter(end, next)
    else if (name === 'EQ') throw new Error('EQ has no signal path')
    else {
      const missing: never = name
      throw new Error(`Unhandled rack effect ${missing}`)
    }
    end = name === 'Peak' ? next : board(name, next)
    taps[name] = end
  }
  // Even [] must line up with a neighbouring strip using lookahead.
  const alignment = !copy && !compressor && id !== 'Master' ? delayBank(end) : undefined
  if (end !== output) connect(alignment?.output ?? end, output)
  output.connect(destination)

  const needsEQ = readEQ && eqProbe(keys)
  let bypassed = false
  function moveEQ(next: readonly RackEffect[], s: InsertFrame, solo?: EQSolo) {
    if (hosted.length || boards.some(b => b.name === 'EQ') || s.vintageFX?.[id]?.EQ) return false
    if (positions.size < 2 || !readEQ || (eq && !bypassed) || (s[keys.audioEqBypass] ?? 0) < .5) return false
    const index = next.indexOf('EQ')
    if (index >= 0 && !slots[index]) return false
    const rest = index < 0 ? next : next.filter(name => name !== 'EQ')
    if (rest.length !== series.length || rest.some((name, i) => name !== series[i])) return false
    if (eq) {
      releaseTap?.(eq.output)
      eq.scope.monitor()
      delete taps.EQ
    }
    deferred = undefined
    order = next
    eq = slots[index]
    if (eq) {
      taps.EQ = eq.output
      eq.update(readEQ(s))
      eq.scope.monitor(solo)
    }
    return true
  }
  const readGlue = compressor && reader(glueFields, glue.defaults, keys)
  const readTape = deck && (aux
    ? reader(headKeys.map(name => tapeKey(id, name)), { ...tape.defaults, extraOversampling: false, differentialCrosstalk: false })
    : reader(deckFields, { ...tape.defaults, extraOversampling: false, differentialCrosstalk: false }, deviceKeys(id)))
  const readConverter = sampler && reader(converterKeys, { ...converter.defaults, bandlimitClock: false }, keys)
  const readHole = hole && reader(holeFields, blkhole.defaults, keys)
  const readComb = resonator && reader(spaceFields.Comb, { ...comb.defaults, loudness: 1 }, keys)
  const readDub = dub && reader(spaceFields.SPACEDUB, { ...dubDefaults, audioTempo: 96, loudness: 1, extraOversampling: false }, keys)
  const readVent = vent && reader(ventFields, { ...fumarole.defaults, audioTempo: 96, loudness: 1, ladderBendsEveryStage: false }, keys)
  const readWarmth = warmth && reader(warmFields, { ...audiowarmer.defaults, loudness: 1, followSteps: false }, keys)
  const readGate = door && reader(gateFields, { ...gate.defaults, loudness: 1, fromFirstSample: false }, keys)
  const readReverb = reverb && reader(reverbFields, {
    ...insertReverbDefaults, audioTempo: 96, loudness: 1,
    denseRoomDiffusion: false, releaseTankDrive: false, audioClockRooms: false, extraOversampling: false,
  }, keys)
  const allowTape = deck && hostEnabled(id, 'Tape')
  const allowGlue = compressor && hostEnabled(id, 'Glue')
  let first = true
  let parallel = false
  let last: FinalInsert | undefined
  let pendingLast: Promise<void> | undefined
  let closed = false
  let glueOn = false, tapeOn = false, reverbOn = false
  let cancelRelease: (() => void) | undefined

  function echoWarmup(s: InsertFrame) {
    const frame = readReverb?.(s)
    if (!frame || (!reverbOn && (frame.audioReverbBypass >= .5 || !frame.audioReverbMix))) return 0
    frame.audioTempo = s.audioTempo ?? 96
    const repeat = 45 / Math.max(24, frame.audioTempo)
    // A bypassed replacement starts filling only when the listener
    // brings the echo back. Cover the old line's brief retirement window.
    const bypassed = (s[keys.audioDottedBypass] ?? 0) >= .5 || s[keys.audioDottedMix] === 0
    const hold = bypassed ? Math.max(.22, repeat) : 0
    // Wait for the first outdoor reflection or the attack of a slow swell.
    const room = rooms[Math.round(frame.audioRoom)]
    const onset = room?.model === 'reverse' || room?.model === 'cloud'
      ? (room.seconds ?? 0) / 4 : (room?.taps?.[0] ?? 0) / 1000
    return hold + repeat + Math.max(...delayTimes(frame)) + frame.audioWander / 1000 + onset * frame.audioSize / 100
  }

  // Bypass ramps run in the processors themselves. A single deadline
  // releases muted worklets unless the operator brings them back.
  function releaseIdle() {
    cancelRelease = undefined
    if (!glueOn) compressor?.retire()
    if (!tapeOn) deck?.stop()
    if (!sampler?.meter) sampler?.retire()
  }

  function processing() {
    if (last?.processing || extensions.some(({ unit }) => unit.processing)) return true
    return boards.some(b => b.unit.processing) || colors.some(stage => stage.unit.processing) || sampler?.meter?.state === 'active' || !!hole?.processing || !!resonator?.processing || !!dub?.processing || !!vent?.processing || !!warmth?.processing || !!door?.processing || reverbOn || !!tone?.processing || !!eq?.processing || compressor?.state === 'active' || deck?.state === 'active'
  }
  function route() {
    if (closed) return
    // Do not introduce a dry copy as the final parallel effect bypasses.
    // Its input and wet branch both take a moment to fade out.
    reverb?.route(!parallel || processing())
    hole?.route(!parallel || processing())
    resonator?.route(!parallel || processing())
    dub?.route(!parallel || processing())
    vent?.route(!parallel || processing())
    warmth?.route(!parallel || processing())
    for (const b of boards) b.unit.route(!parallel || processing())
    for (const { unit } of colors) unit.route(!parallel || processing())
    door?.route(!parallel || processing())
    for (const { unit } of extensions) unit.route?.(!parallel || processing())
    if (direct) {
      const value = +(parallel && processing())
      // Keep the wire through the whole fade and any quick reversal.
      feedDirect?.(!!value || 'startRendering' in ctx)
      // Preserve the original short fade on a parallel Glue-only return.
      if (first || (ctx.currentTime === 0 && (tapeOn || last || extensions.length))) initialize(direct.gain, value)
      else set(direct.gain, value, 0.009)
    }
    const starting = routeTape?.()
    if (bypass) {
      const value = +(!tapeOn || (!!starting && !parallel))
      if (first || ctx.currentTime === 0) initialize(bypass.gain, value)
      else set(bypass.gain, value, 0.012)
    }
  }
  // Deduct delays already in the signal path before adding the external
  // alignment tap. Glue owns the residual delay even when bypassed.
  // Reserve the requested clock while its module loads so the warming
  // path starts with the final residual tap. Fall back if loading fails.
  const tow = colors.find(stage => stage.name === 'UNDERTOW')
  const burn = colors.find(stage => stage.name === 'Drive')
  const rip = colors.find(stage => stage.name === 'RIPTIDE')
  let clock = 0, towClock = 0, burnClock = 0, tapeClock = 0, ripClock = 0, warmClock = 0, ventClock = 0
  const filterDelay = () => (tow?.unit.unavailable ? 0 : towClock) + (burn?.unit.unavailable ? 0 : burnClock) +
    (deck?.unavailable ? 0 : tapeClock) + (rip?.unit.unavailable ? 0 : ripClock) +
    (warmth?.unavailable ? 0 : warmClock) + (vent?.unavailable ? 0 : ventClock)
  const intrinsic = () => extra + (sampler?.ready ? clock : sampler?.seconds ?? 0) + (eq?.seconds ?? 0) + filterDelay()
  const remainder = (seconds: number) => Math.max(0, seconds - intrinsic())
  let stageWait = 0
  // Without a wait from the host Glue has only its own lookahead. Aligning to 0 would drop it.
  let waits = false
  function align(wait: number, prime = false) {
    stageWait = wait
    waits = true
    wait = remainder(wait)
    alignment?.move(wait, stageWait, prime)
    compressor?.align(wait, stageWait, prime)
  }
  /** The delay of an effect is known, as its worklet has loaded or could not. One that could
   * not has no delay, so the strip waits that time by itself. */
  function retime(prime = false) {
    if (closed) return
    if (waits && id !== 'Master') align(stageWait, prime)
    if (direct || bypass) route()
    retimed?.()
  }
  /** Act once the worklet of an effect has loaded or could not. `seconds` is its delay. */
  function settle(unit: { ready: Promise<void> | undefined; unavailable: boolean }, seconds: number) {
    if (!unit.ready || !(direct || seconds)) return
    const prime = first
    void unit.ready.then(() => {
      if (closed) return
      if (seconds && unit.unavailable) retime(prime)
      else if (direct) route()
    }, () => { /* The failure remains on clockReady for the host. */ })
  }
  /** `loudness` is what the volume in front of Master does to its sound, beside a volume of 55. */
  function update(
    s: InsertFrame, wait: number | undefined, open: boolean, feed: boolean, area?: AreaResponse, loudness = 1,
    finalInsert?: FinalInsert,
  ) {
    let release = false
    parallel = feed
    last = finalInsert
    // Offline rendering can start without another frame after the worklet loads.
    if (last?.ready !== pendingLast) {
      pendingLast = last?.ready
      void pendingLast?.then(route)
    }
    for (const { unit } of extensions) {
      const before = unit.ready
      unit.update(open, s, area, loudness, wait !== undefined)
      if (direct && unit.ready && (first || before !== unit.ready)) void unit.ready.then(route, () => {})
    }
    for (const b of boards) b.update(s, open, stepped(loudness))
    if (sampler && readConverter) {
      const wasOn = !!sampler.meter
      const prime = first
      const values = readConverter(s)
      values.bandlimitClock = !!s.bandlimitClock
      if (!open) values.audioConverterBypass = 1
      clock = open && ctx.audioWorklet ? converterSeconds(s, keys, ctx.sampleRate) : 0
      sampler.update(values)
      if (wasOn && !sampler.meter) release = true
      // Reconcile a failed module with the dry fallback.
      // Offline renders may never receive another control tick.
      if (!wasOn && sampler.ready) void sampler.ready.then(() => retime(prime))
    }
    const vintageReady = tone?.ready
    tone?.update(s)
    const loaded = tone?.ready
    if (direct && loaded && loaded !== vintageReady) void loaded.then(route, () => {})
    if (eq && readEQ && needsEQ) {
      bypassed = (s[keys.audioEqBypass] ?? 0) >= .5
      // The desk already counts on the delay of a flat EQ.
      const wanted = eq.seconds || eqSeconds(s, keys, ctx.sampleRate)
      deferred = first || eq.processing || wanted || eq.observed || needsEQ(s) ? undefined : s
      if (!deferred) eq.update(readEQ(s))
    }
    towClock = open && ctx.audioWorklet && tow ? undertowSeconds(s, keys, ctx.sampleRate) : 0
    burnClock = open && ctx.audioWorklet && burn ? driveSeconds(s, keys, ctx.sampleRate) : 0
    tapeClock = open && ctx.audioWorklet && deck ? tapeSeconds(s, keys, ctx.sampleRate) : 0
    ripClock = open && ctx.audioWorklet && rip ? riptideSeconds(s, keys, ctx.sampleRate) : 0
    warmClock = open && ctx.audioWorklet && warmth ? warmSeconds(s, keys, ctx.sampleRate) : 0
    ventClock = open && ctx.audioWorklet && vent ? ventSeconds(s, keys, ctx.sampleRate) : 0
    stageWait = wait ?? 0
    waits = wait !== undefined
    if (wait !== undefined) wait = remainder(wait)
    alignment?.move(wait ?? 0, stageWait)
    if (hole && readHole) {
      const before = hole.ready
      const level = s.audioLevel ?? 55
      const frame = readHole(s)
      frame.audioHoleRoot += pitchShift
      hole.update(frame, open && level > 0)
      if (direct && !before && hole.ready) void hole.ready.then(route)
    }
    if (resonator && readComb) {
      const before = resonator.ready, frame = readComb(s)
      frame.audioCombPitch += pitchShift
      frame.loudness = stepped(loudness)
      resonator.update(frame, open)
      if (direct && !before && resonator.ready) void resonator.ready.then(route)
    }
    if (dub && readDub) {
      const before = dub.ready, frame = readDub(s)
      frame.extraOversampling = !!s.extraOversampling
      frame.loudness = stepped(loudness)
      frame.audioTempo = s.audioTempo ?? 96
      dub.update(frame, open)
      if (direct && !before && dub.ready) void dub.ready.then(route, () => {})
    }
    if (vent && readVent) {
      const before = vent.ready, frame = readVent(s)
      frame.loudness = stepped(loudness)
      frame.audioTempo = s.audioTempo ?? 96
      frame.ladderBendsEveryStage = !!s.ladderBendsEveryStage
      vent.update(frame, open)
      if (!before && vent.ready) settle(vent, ventClock)
    }
    if (warmth && readWarmth) {
      const before = warmth.ready, frame = readWarmth(s)
      frame.loudness = stepped(loudness)
      frame.followSteps = !!s.warmthFollowsSteps
      warmth.update(frame, open)
      if (!before && warmth.ready) settle(warmth, warmClock)
    }
    for (const stage of colors) {
      const before = stage.unit.ready
      const waits = stage === tow && towClock || stage === burn && burnClock || stage === rip && ripClock || 0
      stage.update(s, open, stepped(loudness))
      if (!before && stage.unit.ready) settle(stage.unit, waits)
    }
    if (door && readGate) {
      const before = door.ready, frame = readGate(s)
      frame.fromFirstSample = !!s.gateFromFirstSample
      frame.loudness = stepped(loudness)
      door.update(frame, open)
      if (direct && !before && door.ready) void door.ready.then(route)
    }
    if (reverb && readReverb) {
      const frame = readReverb(s)
      frame.denseRoomDiffusion = !!s.denseRoomDiffusion
      frame.releaseTankDrive = !!s.releaseTankDrive
      frame.audioClockRooms = !!s.audioClockRooms
      frame.extraOversampling = !!s.extraOversampling
      frame.loudness = stepped(loudness)
      frame.audioTempo = s.audioTempo ?? 96
      reverbOn = reverb.update(frame, open, area)
    }
    if (compressor && readGlue && allowGlue) {
      const on = open && allowGlue(s)
      if (on || glueOn) {
        if (!on) release = true
        const frame = readGlue(s)
        if (!open) frame.audioGlueMix = 0
        compressor.update(frame, wait, stageWait)
        if (direct && !glueOn && on) void compressor.ready?.then(route)
        glueOn = on
      } else compressor.align(wait ?? 0, stageWait)
    }
    if (deck && readTape && allowTape) {
      const wet = open && allowTape(s) ? (keys.audioTapeMix ? s[keys.audioTapeMix] ?? 100 : 100) : 0
      if (wet || tapeOn) {
        if (!wet) release = true
        const frame = readTape(s)
        frame.extraOversampling = !!s.extraOversampling
        frame.differentialCrosstalk = !!s.differentialCrosstalk
        deck.update(frame, wet)
        if (!tapeOn && wet && deck.ready && (bypass || tapeClock)) {
          const prime = first
          void deck.ready.then(() => {
            if (deck?.unavailable && tapeClock) retime(prime)
            else if (bypass) route()
          })
        }
        tapeOn = wet > 0
      }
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
  let plain: ReturnType<typeof plainScope> | undefined
  function tap(stage: InsertStage, release: (node: AudioNode) => void) {
    releaseTap = release
    return taps[stage]
  }
  function close() {
    if (closed) return
    closed = true
    plain?.close()
    if (releaseTap) for (const node of Object.values(taps)) if (node && node !== source) releaseTap(node)
    cancelRelease?.()
    if (firstWire) source.disconnect(firstWire)
    if (direct) {
      parallelInput?.disconnect(direct)
      direct.disconnect()
    }
    compressor?.close()
    sampler?.close()
    deck?.close()
    reverb?.close()
    hole?.close()
    resonator?.close()
    dub?.close()
    vent?.close()
    warmth?.close()
    for (const { unit, delay } of colors) {
      if (delay) delay.close()
      else unit.close()
    }
    for (const stage of extensions) stage.delay.close()
    for (const b of boards) b.unit.close()
    door?.close()
    alignment?.close()
    for (const slot of slots) slot?.disconnect()
    tone?.close()
    entry?.disconnect()
    output.disconnect()
  }
  return {
    hosted, extensions,
    /** Seconds that the hosted effects take. A further copy of AUDIOWARMER, RIPTIDE or
     * FUMAR0LE changes it with its bypass. Set it ahead of the `update` with that bypass. */
    get extra() { return extra },
    set extra(seconds) { extra = seconds },
    get order() { return order },
    get eq() { return eq },
    /** What goes into this rack and what comes out, for a view without an EQ. */
    get plain() {
      if (!closed) plain ??= plainScope(source, output)
      return plain
    },
    get requestedClock() { return clock + towClock + burnClock + tapeClock + ripClock + warmClock + ventClock },
    // The prior rack keeps playing while a replacement cannot start.
    // A deliberate bypass or removal can release the pending handoff.
    get blocked() {
      return !!(dub?.unavailable && dub.ready) ||
        colors.some(stage => stage.name === 'MISTBANK' && stage.unit.unavailable && stage.unit.ready)
    },
    /** The part of it that `lightSeconds` counts. */
    get lightClock() { return ripClock + warmClock + ventClock },
    get clockReady() {
      const a = sampler?.ready, b = towClock ? tow?.unit.ready : undefined
      const c = tapeClock ? deck?.ready : undefined, d = burnClock ? burn?.unit.ready : undefined
      const e = ripClock ? rip?.unit.ready : undefined, f = warmClock ? warmth?.ready : undefined
      const g = ventClock ? vent?.ready : undefined
      const phaser = dub?.ready, room = colors.find(stage => stage.name === 'MISTBANK')?.unit.ready
      // These are silent until their processor runs, so the rack before this one plays on.
      const starting = [deck?.ready, hole?.starting, eq?.starting, tone?.starting].filter(Boolean)
      for (const { unit } of boards) if (unit.starting) starting.push(unit.starting)
      if (extensions.length || phaser || room || starting.length)
        return Promise.all([a, b, c, d, e, f, g, phaser, room, ...starting, ...extensions.map(e => e.unit.ready)])
      return b || c || d || e || f || g ? Promise.all([a, b, c, d, e, f, g]) : a
    },
    get stageWait() { return stageWait },
    /** Some inserts report failure on their own stage while others notify
     * the offline render barrier. Check the former before a scene can replace
     * them. Additional copies have private paths. Inspect those recursively,
     * without building an array on every block. */
    get lost(): string | undefined {
      if (sampler?.meter?.state === 'unavailable') return 'Converter'
      if (tone?.unavailable) return 'EQ'
      if (hole?.unavailable) return 'BLKH0LE'
      if (resonator?.unavailable) return 'Comb'
      if (dub?.unavailable) return 'SPACEDUB'
      if (vent?.unavailable) return 'FUMAR0LE'
      if (warmth?.unavailable) return 'AUDIOWARMER'
      if (door?.unavailable) return 'Gate'
      for (const stage of colors) if (stage.unit.unavailable) return stage.name
      for (const stage of boards) if (stage.unit.unavailable) return stage.name
      for (const { unit } of extensions) {
        const lost = unit.lost
        if (lost) return lost
      }
      return undefined
    },
    /** The same for live playback, which goes on while a failed effect is switched off or
     * only fading out. An export hears of Tape and Glue from its render barrier. Live
     * there is none, so they are named here. */
    get missing(): string | undefined {
      if (sampler?.meter?.state === 'unavailable') return 'Converter'
      if (deck?.state === 'unavailable') return 'Tape'
      if (compressor?.state === 'unavailable') return 'Glue'
      if (tone?.lost) return 'EQ'
      if (reverb?.lost) return 'Reverb'
      if (hole?.lost) return 'BLKH0LE'
      if (resonator?.lost) return 'Comb'
      if (dub?.lost) return 'SPACEDUB'
      if (vent?.lost) return 'FUMAR0LE'
      if (warmth?.lost) return 'AUDIOWARMER'
      if (door?.lost) return 'Gate'
      for (const stage of colors) if (stage.unit.lost) return stage.name
      for (const stage of boards) if (stage.unit.lost) return stage.name
      for (const { unit } of extensions) {
        const { missing } = unit
        if (missing) return missing
      }
      return undefined
    },
    holdAlignment() {
      const previous = (compressor ?? alignment)?.previousSeconds
      if (previous !== undefined) align(previous + intrinsic(), true)
    },
    get seconds() {
      return extra + (compressor?.seconds ?? alignment?.seconds ?? 0) + (sampler?.seconds ?? 0) + (eq?.seconds ?? 0) + filterDelay()
    },
    boards, missingBoard, moveEQ, tap, update, align, close, processing, tone, echoWarmup, deck, compressor, sampler, reverb, hole, resonator, dub, vent, warmth, gate: door, colors,
    level: output.gain,
    redirect(from: AudioNode, to: AudioNode) {
      output.disconnect(from)
      output.connect(to)
    },
  }
}
