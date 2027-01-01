import { readCopies, type Copies } from '@waterfallmusic/sdk/effect-copies'
import {
  heldSounds,
  restoreHeldSounds,
  type HeldSound,
  type HeldSounds,
} from '@waterfallsim/studio/scene/held-sound'
import { rememberGrab, restoreGrab } from '@waterfallmusic/sdk/constellation/glaciermill'
import { rememberReels, restoreReels, type Shelf } from '@waterfallmusic/sdk/constellation/threeweirs'
import {
  mixerBuses,
  checkedReturns,
  checkedStripFeeds,
  type StripFeeds,
  checkedSubmix,
  mixKey,
  type Submix,
} from '@waterfallsim/studio/scene/mixer'
import { avenueMods } from '@waterfallsim/studio/scene/avenue'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { unlinkStrip } from '@waterfallsim/studio/scene/strip-reset'
import { rackKey, readDevices, type DeviceList } from '@waterfallmusic/sdk/owners'
import { studioModulators, type StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import { devices, inputChannel, readRack, type Rack } from '@waterfallmusic/sdk/constellation/bank'
import { chainModel } from '@waterfallmusic/sdk/devices/bank'
import { generatorPreview, type GeneratorState } from '@waterfallmusic/sdk/generators/bank'
import {
  checkDestination,
  holds,
  instrumentChannels,
  MusicProject,
  Px24XXL,
  type Arrivals,
  type AudioDestination,
  type MusicTracks,
  readTrackLayout,
  withoutStudioReturn,
} from '@waterfallmusic/sdk/project'
import { patchKeys, sameFields as same, savedPatch, withoutEffects } from '@waterfallmusic/sdk/receiver'
import type { MidiChain, MidiEffects } from '@waterfallmusic/sdk/midi-effects'
import { css, html, LitElement, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { keyButton } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/key'
import { download } from '@waterfallmusic/sdk/wave'
import {
  channelName,
  channelNumbers,
  type MidiChannel,
  type MidiTrack,
  type PatternBank,
  type Step,
  type TrackRouting,
} from '@waterfallmusic/sdk/sequence'
import { MusicTransport } from '@waterfallmusic/sdk/transport'
import {
  canReach,
  openReturns,
  readReturns,
  readStudioModes,
  returnChannelOf,
  returnGraph,
  returnIds,
  studioReturns,
  type ReturnLanes,
  type StudioModes,
} from '@waterfallmusic/sdk/returns'
import { checkedRange, type StepRange } from '@waterfallmusic/sdk/loop-clock'
import { impliedSignature, type BeatUnit } from '@waterfallmusic/sdk/time-signature'
import type { SongKey } from '@waterfallmusic/sdk/scales'
import { highestA, lowestA } from '@waterfallsim/studio/scene/concert-pitch'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { musicInputs, type InputId } from '@waterfallmusic/sdk/gates'
import { readPattern, steps, type Pattern } from '@waterfallsim/studio/scene/px24'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'

/** Arrays start at track/channel 1. Keep all 24 cells, including rests and
 * steps outside the current loop. Inputs are bus IDs, never port IDs. */
export interface MusicSong {
  format: 'WaterfallMusic'
  version: typeof songVersion
  tempo: number
  length: number
  /** Omitted for a naturally repeating score and the default meter. */
  bars?: number
  beatUnit?: BeatUnit
  loop: boolean
  pingPong?: true
  concertA: number
  channels: MidiChannel[]
  chains: MidiChain[]
  audioTo: AudioDestination[]
  /** The MIDI tracks that stay without an output although nothing plays on them.
   * Any other empty one gets it with its first instrument. */
  noOutput?: readonly number[]
  trackLayout: MusicTracks
  /** The names somebody gave to audio and MIDI tracks. */
  mixer?: { names: readonly string[]; midiNames: string[] }
  tracks: (MidiTrack & {
    steps: Step[]
    bank?: PatternBank
    pattern: Pattern
    effects: MidiEffects
    generator?: GeneratorState
    layers?: number[]
  })[]
  inputs: Record<InputId, number>
  settings: Partial<Settings>
  /** What Default gives each Studio sound that was added, also after it has gone. */
  arrivals?: Arrivals
  routing: TrackRouting[]
  submix?: Submix
  sendModes: StudioModes
  stripFeeds?: StripFeeds
  constellation?: Rack
  copies?: Copies
  /** Devices that have a track of their own. */
  devices?: DeviceList
  /** The song-wide modulation apps that are switched off. */
  bypassedApps: readonly StudioModulator[]
  /** What returns A to D hold beyond the settings. A song with plain A and B has no such field. */
  returns?: ReturnLanes
  /** The key of the piano roll. Absent when it is off. */
  key?: SongKey
  /** The part of the song that repeats, in sixteenths. Without it all of it. */
  loopRange?: StepRange
}

/** The one song format that this desk writes and reads. */
const songVersion = 4
/** The largest song file, in bytes, which is 33.5 MB. A desk filled to the last note fits.
 * The longest way to write a number takes 25 characters, its minus sign among them.
 * - A note takes 299 at most, with all its fields. `mostNotes` on 16 tracks are 19.6 MB.
 * - A point takes 26 at most, with its comma. 16,384 on each of 16 tracks are 6.8 MB.
 * - The other 7.1 MB are for the rest. Two of every device on all 16 tracks and every
 *   step of every pattern take 3.9 MB, and all settings of the studio 0.9 MB. */
export const songByteLimit = 32 * 1024 * 1024
const buses = musicInputs.map(strip => strip.id)
/** The fields of a song. An optional one is only there when it holds something. */
const needed = [
  'format',
  'version',
  'tempo',
  'length',
  'loop',
  'concertA',
  'channels',
  'chains',
  'tracks',
  'trackLayout',
  'routing',
  'inputs',
  'audioTo',
  'sendModes',
  'bypassedApps',
  'settings',
] as const satisfies readonly (keyof MusicSong)[]
const optional = [
  'noOutput',
  'arrivals',
  'mixer',
  'submix',
  'stripFeeds',
  'constellation',
  'copies',
  'devices',
  'returns',
  'key',
  'loopRange',
  'bars',
  'beatUnit',
  'pingPong',
] as const satisfies readonly (keyof MusicSong)[]

// The sequencer owns both clocks, including the tempos outside Studio's dial range.
const allowed = new Set<string>(patchKeys)

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}

function fields(value: unknown, keys: readonly string[]) {
  return (
    object(value) &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key))
  )
}

function savedGenerator(generator: GeneratorState) {
  const { stages, active, px, layer, patches } = generator
  return stages || active || px || layer || Object.keys(patches).length ? { generator } : {}
}

/** The apps of a list, each once and in the order in which a song keeps them. */
const known = (apps: readonly unknown[]) => studioModulators.filter(id => apps.includes(id))
const routes = (sequence: Px24XXL) => channelNumbers.map(n => sequence.routing(n))

function savedBank(sequence: Px24XXL, track: number) {
  const bank = sequence.patternBank(track)
  return bank ? { bank } : {}
}

function scoreRow(sequence: Px24XXL, n: number) {
  const layers = sequence.layerChannels(n)
  return {
    channel: sequence.channel(n, false),
    chain: sequence.chain(n),
    routing: sequence.routing(n),
    track: {
      ...sequence.track(n),
      ...(layers.length ? { layers } : {}),
      steps: sequence.steps(n),
      ...savedBank(sequence, n),
      effects: sequence.effects(n),
      ...savedGenerator(sequence.generator(n)),
      // Canonical property order for fresh and reloaded patterns.
      pattern: readPattern(sequence.pattern(n))!,
    },
  }
}
type ScoreRow = ReturnType<typeof scoreRow>

function score(sequence: Px24XXL, cache?: WeakMap<object, ScoreRow>) {
  const rows = channelNumbers.map(n => {
    if (!cache) return scoreRow(sequence, n)
    const key = sequence.rowKey(n)
    const row = cache.get(key) ?? scoreRow(sequence, n)
    cache.set(key, row)
    return row
  })
  return {
    tempo: sequence.tempo,
    length: sequence.length,
    ...(sequence.chosenBars !== undefined ? { bars: sequence.chosenBars } : {}),
    ...(sequence.signature.unit !== impliedSignature(sequence.length).unit
      ? { beatUnit: sequence.signature.unit }
      : {}),
    channels: rows.map(row => row.channel),
    chains: rows.map(row => row.chain),
    tracks: rows.map(row => row.track),
    routing: rows.map(row => row.routing),
  }
}

/** For files that come in or go out. A song of this desk returns whatever its size. */
function checkSize(text: string) {
  if (typeof text !== 'string' || text.length > songByteLimit || new Blob([text]).size > songByteLimit)
    throw RangeError('Choose a WaterfallMusic file up to 32 MB.')
}

function checkedPatch(patch: Partial<Settings>) {
  if (!object(patch) || Array.isArray(patch)) throw TypeError('Invalid Studio settings.')
  if (!Object.keys(patch).length) return {}
  const clean = readAppPatch(patch, allowed)
  // The reader supplies neutral mods for old desks. Compare against a
  // migrated copy so we neither mutate a song nor forgive unknown fields.
  if (patch.avenue) {
    const avenue = { ...patch.avenue }
    for (const id of Object.keys(avenue) as TrackId[]) {
      const unit = avenue[id]!
      avenue[id] = { ...unit, patch: { ...avenueMods, ...unit.patch } }
    }
    patch = { ...patch, avenue }
  }
  // The mixer of WaterfallSim has a place for EQ+ in front of the chain. A song keeps it in the chain.
  if (!same(clean, patch) || clean.vintageEQ) throw TypeError('Unexpected fields in Studio settings.')
  return clean
}

/** Each Studio sound in it has all of its levels, and no other dial. */
function checkArrivals(arrivals: Arrivals) {
  const rows = Object.entries(arrivals)
  if (Array.isArray(arrivals) || !rows.length) throw TypeError('Expected starting levels.')
  for (const [id, levels] of rows) {
    const strip = musicInputs.find(strip => strip.id === id)
    if (!strip || !fields(levels, strip.sources)) throw TypeError('Unexpected starting levels.')
    checkedPatch(levels)
  }
}

/** A lent strip takes sends only, so nothing else in the song may use it. */
function checkedSongReturns(song: MusicSong) {
  const returns = readReturns(song.returns)
  const { audio } = song.trackLayout
  if (!Object.keys(returns).length || !same(returns, song.returns))
    throw TypeError('Expected edited returns.')
  const lanes = Object.values(returns).filter(lane => lane !== null)
  const strips = new Set<string>(lanes.flatMap(lane => ('strip' in lane ? [lane.strip] : [])))
  const { submix = {}, stripFeeds = {} } = song
  const used = [
    ...audio,
    ...song.audioTo,
    ...Object.entries(submix).flat(),
    ...Object.entries(stripFeeds).flatMap(([to, feed]) => [to, feed.bus]),
  ]
  if (used.some(id => strips.has(id))) throw TypeError('A return shares its strip with a track.')
  // A return may also send to a return, by its letter.
  const known = new Set<string>([...audio, ...returnIds, 'sends'])
  if (lanes.some(({ to = 'sends', sends = {} }) => [to, ...Object.keys(sends)].some(id => !known.has(id))))
    throw TypeError('A return has a link to a missing track.')
  checkedReturns(returnGraph(returns), submix, stripFeeds)
  return returns
}

/** What a song holds for a MIDI channel that is no track. */
const blankRows = channelNumbers.map(n => scoreRow(new Px24XXL(), n))

/** Tracks can only play to and listen to each other, and a channel without a track holds nothing. */
function checkTracks(song: MusicSong) {
  const { midi, audio } = song.trackLayout
  const known = (channels: readonly (number | undefined)[]) =>
    channels.every(n => n === undefined || midi.includes(n))
  for (const n of channelNumbers) {
    const i = n - 1
    const track = song.tracks[i]!
    const routing = song.routing[i]!
    const to = song.audioTo[i]!
    if (midi.includes(n)) {
      if (!known([track.channel, ...(track.layers ?? []), routing.to, routing.feed?.source]))
        throw TypeError('A track plays to or listens to a missing track.')
      if (to !== 'off' && !audio.includes(to)) throw TypeError('A track plays into a missing strip.')
      continue
    }
    const row = { channel: song.channels[i], chain: song.chains[i], routing, track }
    if (song.mixer?.midiNames[i] || !same(row, blankRows[i])) throw TypeError('Missing MIDI track ' + n)
  }
  const { audioTo, noOutput } = song
  if (noOutput === undefined) return
  const silent = Array.isArray(noOutput)
    ? midi.filter(n => audioTo[n - 1] === 'off' && noOutput.includes(n))
    : []
  if (!silent.length || !same(noOutput, silent)) throw TypeError('Invalid list of tracks without an output.')
}

/** Each link in the mixer needs both of its ends. A solo without a strip would
 * silence the song with nothing to show why. */
function checkMixer(song: MusicSong, strips: ReadonlySet<string>, settings: Settings) {
  const { submix = {}, stripFeeds = {}, returns = {}, mixer, sendModes, tracks } = song
  const { audio } = song.trackLayout
  const linked = [
    ...Object.entries(submix).flat(),
    ...Object.entries(stripFeeds).flatMap(([to, feed]) => [to, feed.bus]),
  ]
  if (linked.some(id => id !== 'sends' && !audio.some(bus => bus === id)))
    throw TypeError('A strip has a link to a missing strip.')
  const absent = mixerBuses.filter(({ id }) => !strips.has(id))
  if (absent.some(({ id }) => mixer?.names[mixerBuses.findIndex(bus => bus.id === id)]))
    throw TypeError('A missing strip has a name.')
  /** Are these dials at rest, with nothing that moves them? */
  const resting = (blank: Partial<Settings>) =>
    holds(settings, { ...blank, ...unlinkStrip(settings, blank) }) &&
    !tracks.some(({ pattern }) => pattern.lanes.some(({ muted, key }) => !muted && Object.hasOwn(blank, key)))
  if (!resting(Object.fromEntries(absent.map(({ id }) => [mixKey(id, 'Solo'), 0]))))
    throw TypeError('A missing strip has a solo.')
  for (const id of ['A', 'B'] as const)
    if (
      returns[id] === null &&
      (sendModes[studioReturns[id]] !== 'post' || !resting(withoutStudioReturn(settings, id)))
    )
      throw TypeError('Return ' + id + ' is gone but still in use.')
  // What a strip sends to A and B is among the settings, where the shared mixer does not look for loops.
  const graph = { lanes: returns, paths: submix, feeds: stripFeeds, settings }
  for (const id of openReturns(returns)) {
    const to = returns[id]?.to
    if (to && to !== 'sends' && canReach(to, returnChannelOf(returns, id)!, graph))
      throw RangeError('Audio routing cycle')
  }
}

/** Every part of a song belongs to a track, a strip or a return that the song
 * has. The desk leaves nothing else behind, so any other file is damaged.
 * Removed devices can keep their silent patches. */
function checkOwners(song: MusicSong) {
  const { midi } = song.trackLayout
  const rack = song.constellation ?? {}
  const lanes = song.returns ?? {}
  const strips = new Set<string>([
    'Master',
    ...song.trackLayout.audio,
    ...openReturns(lanes).map(id => returnChannelOf(lanes, id)!),
  ])
  checkTracks(song)
  const settings = { ...defaults, ...song.settings }
  checkMixer(song, strips, settings)
  for (const strip of Object.keys(settings.avenue ?? {}))
    if (!strips.has(strip)) throw TypeError('Avenue belongs to a missing strip.')
  const positions = new Map<TrackId, Set<number>>()
  const channels = instrumentChannels(
    buses.map(id => song.inputs[id]),
    song.chains,
    rack,
  )
  for (const channel of channels) if (!midi.includes(channel)) throw TypeError('Missing instrument track.')
  for (const [id, slot] of Object.entries(rack)) {
    const spec = devices[id]!
    if (slot?.strip) {
      const { strip, index } = slot
      const used = positions.get(strip) ?? new Set<number>()
      if (!strips.has(strip) || index === undefined || used.has(index))
        throw TypeError('Invalid position for ' + spec.title)
      used.add(index)
      positions.set(strip, used)
      continue
    }
    if (!slot) continue
    // A resting device stays on its track too.
    const channel = inputChannel(id, slot)
    const assigned = spec.midi ? channel : song.devices?.placed.some(row => row.key === rackKey(id))
    if ((channel && !midi.includes(channel)) || (slot.on && !assigned))
      throw TypeError('Missing track for ' + spec.title)
  }
  for (const { strip, index } of Object.values(song.copies ?? {})) {
    const used = positions.get(strip) ?? new Set<number>()
    if (!strips.has(strip) || used.has(index)) throw TypeError('Invalid effect copy position.')
    used.add(index)
    positions.set(strip, used)
  }
  for (const [strip, used] of positions)
    if (Math.max(...used) >= rackOrder(settings, strip).length + used.size)
      throw TypeError('Invalid effect position.')
}

// Earlier version 4 files saved the pad routing but never the recordings.
// Consume those fields only at the file boundary. Live chains use their built-in sounds.
function retirePadRouting(song: MusicSong & { samplerChannel?: number }) {
  if (!Object.hasOwn(song, 'samplerChannel')) return
  const channel = song.samplerChannel
  if (channel !== 0 && (typeof channel !== 'number' || !song.trackLayout.midi.includes(channel)))
    throw TypeError('Invalid legacy instrument track.')
  delete song.samplerChannel
  for (const chain of song.chains) {
    if (!object(chain) || !('samplerPads' in chain)) continue
    const ids = chain.samplerPads
    if (
      !Array.isArray(ids) ||
      !ids.length ||
      new Set(ids).size !== ids.length ||
      !Array.isArray(chain.order) ||
      ids.some(id => typeof id !== 'string' || !chain.order.includes(id))
    )
      throw TypeError('Invalid legacy pad routing.')
    delete chain.samplerPads
  }
}

// These MIDI receivers never stored the notes themselves. Leave the notes and
// the full generators in place, and disconnect only sockets that led to a retired instrument.
function retireInstruments(song: MusicSong) {
  const tracks = new Set<number>()
  const rack = song.constellation
  if (!object(rack) || Array.isArray(rack)) return []
  const retired = ['rainradarbox', 'junglegymbox', 'darwin', 'eightings', 'foldwater']
  for (const id of retired) {
    if (!Object.hasOwn(rack, id)) continue
    const slot = rack[id]
    if (
      !slot ||
      typeof slot.on !== 'boolean' ||
      !object(slot.patch) ||
      Array.isArray(slot.patch) ||
      (slot.on && !slot.channel) ||
      (slot.channel !== undefined && slot.channel !== 0 && !song.trackLayout.midi.includes(slot.channel))
    )
      throw TypeError('Invalid legacy instrument.')
    if (slot.channel) tracks.add(slot.channel)
    delete rack[id]
    if (!Object.keys(rack).length) delete song.constellation
  }
  // A saved destination may outlive its receiver.
  for (const slot of Object.values(rack)) {
    if (!Array.isArray(slot?.destinations)) continue
    slot.destinations = slot.destinations.map(name =>
      typeof name === 'string' && retired.some(id => name.startsWith(id + '/')) ? '' : name,
    )
  }
  return [...tracks].sort((a, b) => a - b)
}

function readSong(text: string) {
  const song: MusicSong = JSON.parse(text, (key, value: unknown) => {
    if (
      key === '__proto__' ||
      key === 'constructor' ||
      key === 'prototype' ||
      (typeof value === 'number' && !Number.isFinite(value))
    )
      throw TypeError('Invalid song data.')
    return value
  })
  if (!object(song) || song.format !== 'WaterfallMusic' || song.version !== songVersion)
    throw TypeError('Choose a WaterfallMusic song.')
  if (
    typeof song.loop !== 'boolean' ||
    (song.pingPong !== undefined && song.pingPong !== true) ||
    !Number.isFinite(song.concertA) ||
    song.concertA < lowestA ||
    song.concertA > highestA
  )
    throw RangeError('Invalid loop or tuning.')
  if (!fields(song.inputs, buses)) throw TypeError('Expected one input per mixer strip.')
  if (
    !Array.isArray(song.chains) ||
    song.chains.length !== channelNumbers.length ||
    !Array.isArray(song.audioTo) ||
    song.audioTo.length !== channelNumbers.length ||
    !Array.isArray(song.channels) ||
    song.channels.length !== channelNumbers.length ||
    !Array.isArray(song.tracks) ||
    song.tracks.length !== channelNumbers.length
  )
    throw TypeError(`Expected ${channelNumbers.length} tracks and MIDI channels.`)

  // Only a detached sequencer sees individual edits. The live score publishes
  // once, after every cell, automation lane, bus and Studio setting has passed.
  const sequence = new Px24XXL()
  song.trackLayout = readTrackLayout(song.trackLayout)
  retirePadRouting(song)
  const retiredTracks = retireInstruments(song)
  if (!fields(song, [...needed, ...optional.filter(key => Object.hasOwn(song, key))]))
    throw TypeError('Unexpected or missing song fields.')
  const layout = song.mixer
  if (layout !== undefined) {
    if (
      !fields(layout, ['names', 'midiNames']) ||
      !Array.isArray(layout.midiNames) ||
      layout.midiNames.length !== channelNumbers.length ||
      !Array.isArray(layout.names) ||
      layout.names.length !== mixerBuses.length ||
      (!layout.names.some(Boolean) && !layout.midiNames.some(Boolean)) ||
      [...layout.names, ...layout.midiNames].some(name => channelName(name) !== name)
    )
      throw TypeError('Invalid mixer layout.')
    for (const [i, name] of layout.midiNames.entries()) sequence.renameChannel(i + 1, name)
  }
  if (song.copies !== undefined) {
    song.copies = readCopies(song.copies)
    if (!Object.keys(song.copies).length) throw TypeError('Empty effect copies.')
  }
  if (song.constellation !== undefined) {
    const rack = readRack(song.constellation)
    if (!rack) throw TypeError('Invalid Constellation rack.')
    if (!Object.keys(rack).length) throw TypeError('Expected a nonempty Constellation rack.')
    song.constellation = rack
  }
  if (song.devices !== undefined)
    song.devices = readDevices(song.devices, song.trackLayout.midi, song.constellation ?? {})
  if (!Array.isArray(song.bypassedApps) || !same(known(song.bypassedApps), song.bypassedApps))
    throw TypeError('Invalid list of switched-off apps.')
  sequence.clock(song.tempo, song.length, song.beatUnit)
  if (song.beatUnit === impliedSignature(song.length).unit) throw RangeError('Unexpected default beat unit.')
  sequence.setBars(song.bars)
  if (song.key !== undefined) {
    sequence.setKey(song.key)
    if (!same(sequence.key, song.key)) throw TypeError('Unexpected fields in the key.')
  }
  if (song.loopRange !== undefined && !same(checkedRange(song.loopRange), song.loopRange))
    throw TypeError('Unexpected fields in the loop range.')
  // Zero means no channel. Any other value has to name one.
  for (const channel of buses.map(id => song.inputs[id])) if (channel !== 0) sequence.channel(channel)
  for (const n of channelNumbers) {
    sequence.setChannel(n, song.channels[n - 1]!)
    const chain = song.chains[n - 1]!
    // Earlier Cabinet patches predate the Studio switch. Keep the exact
    // chain comparison below strict for every other field.
    // Each additional instance has a song-local suffix, e.g. cabinet~2.
    for (const [id, patch] of Object.entries(chain?.patches ?? {})) {
      if (chainModel(id) === 'cabinet' && object(patch) && !Object.hasOwn(patch, 'audioCabResponse'))
        patch.audioCabResponse = 0
    }
    sequence.setChain(n, chain)
    checkDestination(song.audioTo[n - 1]!)
    const { steps: cells, bank, pattern, effects, generator, layers, ...track } = song.tracks[n - 1]!
    if (generator) sequence.setGenerator(n, generator)
    if (!effects) throw TypeError('Invalid MIDI effects.')
    sequence.setEffects(n, effects)
    if (!Array.isArray(cells) || cells.length !== steps) throw TypeError('Expected 24 steps per track.')
    sequence.setTrack(n, track)
    if (layers !== undefined) sequence.setLayers(n, layers)
  }
  // A channel tap depends on every track's final output assignment. Validate
  // the full graph here, before stopping playback or updating swap history.
  // Load routes before steps. Only legacy replacement takes hide a pattern's bars.
  sequence.replaceRouting(song.routing)
  if (!same(routes(sequence), song.routing)) throw TypeError('Expected nonempty MIDI routing or notes.')
  for (const n of channelNumbers) {
    const { steps: cells, bank, pattern } = song.tracks[n - 1]!
    sequence.setPattern(n, pattern)
    // The running pattern shares the original steps field. Validate the active
    // slot and all other slots on the detached score before touching playback.
    if (bank !== undefined) {
      if (!bank || !Array.isArray(bank.other) || bank.other.length > 16)
        throw RangeError('Invalid pattern bank.')
      sequence.launch(n, bank.playing)
      sequence.setTrackDelay(n, bank.delayMs)
      sequence.setNotePattern(n, bank.playing, {
        baseNote: bank.baseNote,
        durationMs: bank.durationMs,
        steps: cells,
      })
      const occupied = new Set([bank.playing])
      for (const { slot, ...data } of bank.other) {
        if (occupied.has(slot)) throw TypeError('Duplicate pattern slot.')
        occupied.add(slot)
        sequence.setNotePattern(n, slot, data)
      }
    } else sequence.setNotePattern(n, 1, { steps: cells })
  }
  const checked = score(sequence)
  if (
    !same(checked.chains, song.chains) ||
    !same(checked.channels, song.channels) ||
    !same(checked.tracks, song.tracks)
  )
    throw TypeError('Incomplete or unexpected MIDI or PX-24XXL fields.')
  if (song.submix !== undefined) {
    song.submix = checkedSubmix(song.submix)
    if (!Object.keys(song.submix).length) throw TypeError('Expected nonempty audio routes.')
  }
  if (song.stripFeeds !== undefined) {
    song.stripFeeds = checkedStripFeeds(song.stripFeeds, song.submix ?? {})
    if (!Object.keys(song.stripFeeds).length) throw TypeError('Expected nonempty strip inputs.')
  }
  song.sendModes = readStudioModes(song.sendModes)
  if (song.returns !== undefined) song.returns = checkedSongReturns(song)
  // A setting may be there with its default. Links to an effect that this desk
  // does not have may not, as they would be lost without a word.
  const patch = savedPatch(checkedPatch(song.settings))
  if (!same(patch, savedPatch(withoutEffects({ ...defaults, ...patch }))))
    throw TypeError('Unexpected Studio settings or routes.')
  song.settings = patch
  if (song.arrivals !== undefined) checkArrivals(song.arrivals)
  checkOwners(song)
  return { song, sequence, retiredTracks }
}

function summary(
  sequence: Px24XXL,
  loop: boolean,
  concertA: number,
  receiver: number,
  sends: StudioModes,
  submix: Submix = {},
  feeds: StripFeeds = {},
) {
  const paths = Object.keys(submix).length + Object.keys(feeds).length
  const routing = routes(sequence)
  // Count each authored source once under its assigned channel. Sending it
  // to a second instrument or monitoring it must not multiply its note count.
  const hits = channelNumbers.map(() => 0)
  const bars = sequence.bars
  let rolls = 0
  // A conditional step first sounds on its shift within the period. A fixed
  // playback length can end before then without erasing the step.
  const cells = (n: number) =>
    sequence
      .steps(n)
      .slice(0, sequence.length)
      .filter(({ velocity, shift = 0, bar = 1 }) => velocity > 0 && shift % bar < bars).length
  for (const n of channelNumbers) {
    const index = sequence.primary(n) - 1
    let count = hits[index] ?? 0
    const { take, feed } = routing[n - 1] ?? {}
    const source = sequence.generator(n)
    if (take || feed || source.stages) {
      // A tap would include the notes this track listens to and all repeats of
      // its own pattern. Count each written step, roll note and phrase once.
      if (take && sequence.routeSummary(n).pianoRoll) {
        rolls++
        count += take.notes.filter(note => note.velocity > 0 && note.at < sequence.length * bars).length
      }
      if (
        !feed &&
        (!take || sequence.overlays(n)) &&
        sequence.sourceStages(n, source).some(s => s.id === 'px' && !s.bypass)
      )
        count += cells(n)
      const printed = sequence.printedSources(n)
      for (const id of sequence.phraseSources(n))
        if (!printed.includes(id))
          count += generatorPreview(sequence, n, { active: id, patches: source.patches }).notes.length
    } else {
      if (source.active) count += generatorPreview(sequence, n, source).notes.length
      if (!source.active || source.layer) count += cells(n)
    }
    hits[index] = count
  }
  const routed = routing.some(route => route.feed || route.take || route.to) && {
    feeds: routing.filter(route => route.feed).length,
    rolls,
  }
  return {
    tempo: sequence.tempo,
    length: sequence.length,
    loop,
    concertA,
    receiver,
    hits,
    ...(routed ? { routes: routed } : {}),
    audio: { paths, ...sends },
  }
}

// The browser stores stereo takes beside the other held sounds. Expose
// their samples as parts so the emergency copy counts and encodes them too.
type LocalTake = HeldSound &
  (
    | { kind: 'grab'; take: number; seconds: number; seamless: boolean }
    | { kind: 'reel'; address: string; index: number; slot: number; record: number }
  )
const snapshots = new WeakMap<object, HeldSounds>()

function recordings(scene: object) {
  const held = heldSounds(scene)
  const grab = rememberGrab(scene)
  const tapes = rememberReels(scene)
  if (!grab?.ice && !tapes) {
    snapshots.delete(scene)
    return held
  }
  const before = snapshots.get(scene)
  const sounds = new Map(held)
  // Preserve snapshot identity for unchanged takes. A score-only draft can
  // then use the recordings of the last committed database transaction.
  function add(key: string, sound: LocalTake) {
    const last = before?.get(key) as LocalTake | undefined
    if (
      last &&
      last.rate === sound.rate &&
      last.parts[0] === sound.parts[0] &&
      last.parts[1] === sound.parts[1] &&
      (last.kind === 'grab' && sound.kind === 'grab'
        ? last.take === sound.take && last.seconds === sound.seconds && last.seamless === sound.seamless
        : last.kind === 'reel' &&
          sound.kind === 'reel' &&
          last.slot === sound.slot &&
          last.record === sound.record)
    ) {
      sounds.set(key, last)
    } else sounds.set(key, sound)
  }
  if (grab?.ice) {
    const { left, right, rate, seamless } = grab.ice
    add('Glacier Mill', {
      kind: 'grab',
      take: grab.take,
      seconds: grab.seconds,
      seamless: !!seamless,
      rate,
      parts: [left, right],
    })
  }
  function reels(address: string, shelf: Shelf) {
    shelf.reels.forEach((reel, index) => {
      if (!reel?.take.left.length) return
      const { left, right, rate } = reel.take
      add('Three Weirs ' + address + '/' + index, {
        kind: 'reel',
        address,
        index,
        slot: shelf.slot,
        record: reel.record,
        rate,
        parts: [left, right],
      })
    })
  }
  if (tapes) reels('threeweirs', tapes)
  for (const [address, shelf] of tapes?.copies ?? []) reels(address, shelf)
  if (!sounds.size) {
    snapshots.delete(scene)
    return
  }
  if (before?.size === sounds.size && [...sounds].every(([key, sound]) => sound === before.get(key)))
    return before
  snapshots.set(scene, sounds)
  return sounds
}

function recoverRecordings(scene: object, sounds?: HeldSounds) {
  if (!sounds) return
  const held = new Map(sounds)
  const tapes = new Map<string, Shelf>()
  for (const [key, sound] of sounds) {
    const local = sound as LocalTake
    if (
      !(key === 'Glacier Mill' && local.kind === 'grab') &&
      !(key.startsWith('Three Weirs ') && local.kind === 'reel')
    )
      continue
    held.delete(key)
    const { rate, parts } = local
    const [left, right] = parts
    if (!left?.length || !right || left.length !== right.length) continue
    if (local.kind === 'grab') {
      const { take, seconds, seamless } = local
      restoreGrab(scene, { take, seconds, ice: { left, right, rate, seamless } })
    } else {
      const { address, index, slot, record } = local
      const shelf: Shelf = tapes.get(address) ?? { slot, reels: [] }
      shelf.reels[index] = { take: { left, right, rate }, record }
      tapes.set(address, shelf)
    }
  }
  if (tapes.size) {
    const first = tapes.get('threeweirs') ?? { slot: 0, reels: [] }
    tapes.delete('threeweirs')
    restoreReels(scene, { ...first, copies: tapes })
  }
  restoreHeldSounds(scene, held.size === sounds.size ? sounds : held)
  snapshots.set(scene, sounds)
}

/** Explicit, local song exchange. A swap keeps just one prior song in memory.
 * Neither a script calling save() nor an inspector needs any file permission. */
export class MusicDocuments extends EventTarget {
  /** Browser recovery is separate from the portable song and its edit history. */
  private recovery: '' | 'This tab only' | 'Score only' | 'Unsaved' = ''
  get saveState() {
    return this.recovery
  }
  set saveState(value: MusicDocuments['recovery']) {
    if (this.recovery === value) return
    this.recovery = value
    this.dispatchEvent(new Event('save-state'))
  }
  /** The other song of Swap back, and the object that its recordings are kept under. */
  private previous: { text: string; scene: object } | undefined

  constructor(
    readonly project: MusicProject,
    readonly transport: MusicTransport,
  ) {
    super()
    if (transport.project !== project) throw TypeError('The transport must belong to this project.')
  }

  describe() {
    const { sequence, receiver } = this.project
    return summary(
      sequence,
      this.transport.loop,
      receiver.tuning,
      receiver.channel,
      this.project.sendModes,
      this.project.submix,
      this.project.stripFeeds,
    )
  }

  inspect(json: string) {
    checkSize(json)
    const { song, sequence } = readSong(json)
    return summary(
      sequence,
      song.loop,
      song.concertA,
      song.inputs.Wf33,
      song.sendModes,
      song.submix,
      song.stripFeeds,
    )
  }

  // A fader move can share the entire score. The document revision counts
  // inactive patterns and generator edits too, but never controller holds.
  private readonly rows = new WeakMap<object, ScoreRow>()
  private written: { version: number; score: ReturnType<typeof score> } | undefined
  private snapshot(history = false): MusicSong {
    const { sequence, receiver, constellation, copies, placements, bypassedApps, submix, stripFeeds } =
      this.project
    const devices = placements.saved
    const midiNames = channelNumbers.map(n => sequence.channelName(n))
    const names = this.project.audioNames
    const mixer = midiNames.some(Boolean) || names.some(Boolean) ? { midiNames, names } : undefined
    if (this.written?.version !== sequence.version) {
      this.written = {
        version: sequence.version,
        score: score(sequence, this.rows),
      }
    }
    const settings = receiver.songPatch()
    if (history) delete settings.audioLevel
    const returns = this.project.returnLanes
    // History keeps these two with the rest of the desk, in editState().
    const noOutput = history ? [] : this.project.noOutput
    const arrivals = history ? {} : this.project.arrivals
    return {
      format: 'WaterfallMusic',
      version: songVersion,
      trackLayout: this.project.tracks,
      ...(mixer ? { mixer } : {}),
      sendModes: this.project.sendModes,
      ...(Object.keys(submix).length ? { submix } : {}),
      ...(devices ? { devices } : {}),
      bypassedApps,
      ...(Object.keys(copies).length ? { copies } : {}),
      ...(Object.keys(constellation).length ? { constellation } : {}),
      ...(Object.keys(stripFeeds).length ? { stripFeeds } : {}),
      ...(Object.keys(returns).length ? { returns } : {}),
      ...(sequence.key ? { key: sequence.key } : {}),
      ...(this.transport.chosenRange ? { loopRange: this.transport.chosenRange } : {}),
      ...(this.transport.pingPong ? { pingPong: true as const } : {}),
      ...this.written.score,
      audioTo: channelNumbers.map(n => this.project.audioTo(n)),
      ...(noOutput.length ? { noOutput } : {}),
      loop: this.transport.loop,
      concertA: receiver.tuning,
      inputs: Object.fromEntries(buses.map(id => [id, this.project.channel(id)])) as MusicSong['inputs'],
      settings: history ? settings : checkedPatch(settings),
      ...(Object.keys(arrivals).length ? { arrivals } : {}),
    }
  }

  /** Same projection as Save, without encoding or revalidating live edits.
   * The main level belongs to the listener, including on a different branch. */
  historySong() {
    return this.snapshot(true)
  }

  /** Validate the complete destination off the desk. Only a fully prepared
   * step can touch the playing project. Keep the window visit alive. */
  prepareRevision(
    target: MusicSong,
    state: ReturnType<MusicProject['editState']>,
    crossedOpen: boolean,
    local: () => void,
  ) {
    const { song, sequence } = readSong(JSON.stringify(target))
    if (!same(song, target)) throw TypeError('Invalid song revision')
    const { project, transport } = this
    const { receiver } = project
    const tracks = song.trackLayout
    const current = this.historySong()
    // A jump past Open and Swap back can end on the same song.
    // Replace the other song only when the recording owner changes.
    const swap =
      crossedOpen && state.scene !== project.scene
        ? { text: JSON.stringify(this.snapshot()), scene: project.scene }
        : undefined
    const scoreChanged =
      !same(current.tracks, song.tracks) ||
      !same(current.channels, song.channels) ||
      !same(current.chains, song.chains) ||
      !same(current.routing, song.routing) ||
      current.tempo !== song.tempo ||
      current.length !== song.length ||
      current.beatUnit !== song.beatUnit ||
      current.bars !== song.bars ||
      !same(current.mixer?.midiNames, song.mixer?.midiNames)
    const settings = !same(current.settings, song.settings)
    const swing = current.settings.audioSwing !== song.settings.audioSwing
    return () =>
      transport.revise(
        song.loop,
        song.loopRange,
        crossedOpen,
        () =>
          project.revisit(
            tracks,
            song.mixer?.names,
            song.audioTo,
            song.submix ?? {},
            song.sendModes,
            song.stripFeeds ?? {},
            song.returns ?? {},
            state,
            () => {
              if (!same(current.copies, song.copies)) project.revisitCopies(song.copies ?? {})
              if (!same(current.constellation, song.constellation) || !same(current.devices, song.devices)) {
                project.placements.restore(undefined, true)
                project.setConstellation(song.constellation ?? {})
                project.placements.restore(song.devices, true)
              }
              if (!same(current.bypassedApps, song.bypassedApps)) project.bypassedApps = song.bypassedApps
              if (settings) receiver.restorePatch(current.settings, song.settings, song.tempo)
              if (song.concertA !== receiver.tuning) receiver.tuneA(song.concertA)
              for (const bus of buses) {
                const channel = song.inputs[bus]
                if (project.channel(bus) !== channel) project.receive(bus, channel)
              }
              if (scoreChanged) project.restoreScore(sequence)
              else project.sequence.releaseHolds()
              // Swing is a setting of the studio, but it moves every note.
              if (swing && !scoreChanged) project.sequence.timingChanged()
              // The key only helps to draw, so it alone never plans the notes again.
              if (!same(project.sequence.key, song.key)) project.sequence.setKey(song.key)
              local()
              if (swap !== undefined) this.previous = swap
            },
          ),
        song.pingPong,
      )
  }

  save(): string {
    const song = this.snapshot()
    checkOwners(song)
    const text = JSON.stringify(song)
    checkSize(text)
    return text
  }

  /** MIDI tracks whose instrument was retired. The original notes are still editable. */
  load(json: string): readonly number[] {
    checkSize(json)
    return this.open(json)
  }
  private open(json: string, scene?: object) {
    const { song, sequence, retiredTracks } = readSong(json)
    const { project, transport } = this
    const current = this.snapshot()
    // Opening the same file leaves Swap back alone. Two songs can have
    // identical files and still have different recordings on this desk.
    if ((!scene || scene === project.scene) && same(current, song)) return retiredTracks
    const previous = { text: JSON.stringify(current), scene: project.scene }
    this.dispatchEvent(new Event('before-open'))
    transport.stop()
    project.batch(() => {
      // The checked song decides its own tracks. Its parts can go in while every address is open.
      project.prepareTracks()
      project.hold({})
      // The next song may use the strips that C and D borrow now.
      project.restoreReturns()
      for (const i of project.audioNames.keys()) project.renameAudio(i + 1, song.mixer?.names[i] ?? '')
      project.restoreCopies(song.copies ?? {})
      project.setConstellation(song.constellation ?? {})
      project.placements.restore(song.devices)
      project.bypassedApps = song.bypassedApps
      project.receiver.setScene({ ...defaults, ...song.settings, tempo: song.tempo, audioTempo: song.tempo })
      project.receiver.tuneA(song.concertA)
      for (const bus of buses) {
        const channel = song.inputs[bus]
        if (project.channel(bus) !== channel) project.receive(bus, channel)
      }
      for (const n of channelNumbers) project.routeAudio(n, song.audioTo[n - 1]!, false)
      project.replaceSubmix(song.submix ?? {}, song.sendModes, song.stripFeeds ?? {})
      transport.loop = song.loop
      project.restoreScore(sequence)
      project.restoreReturns(song.returns)
      project.restoreTracks(song.trackLayout, scene, song)
    })
    // The transport has heard of the new bars by now, so they do not stretch it.
    transport.restorePosition(song.loopRange, song.pingPong)
    this.previous = previous
    this.dispatchEvent(new Event('change'))
    return retiredTracks
  }

  get canRevert() {
    return this.previous !== undefined
  }

  /** Swap again to recover edits made after loading. */
  revert(): void {
    if (this.previous) this.open(this.previous.text, this.previous.scene)
  }
  /** The song file that Swap back opens. */
  get other() {
    return this.previous?.text
  }

  /** Local audio of the current song, for browser recovery only. */
  get sounds() {
    return recordings(this.project.scene)
  }
  /** Local recordings of the other song. Never part of its portable file. */
  get otherSounds() {
    return this.previous && recordings(this.previous.scene)
  }

  /** Start over. Swap back returns to the song that was here. */
  clear(): void {
    this.open(emptySong())
  }
  /** Open the song of an earlier visit, along with the one that it could swap back to. */
  recover(json: string, other?: string, held?: HeldSounds, otherHeld?: HeldSounds): void {
    const scene = {}
    recoverRecordings(scene, held)
    this.open(json, scene)
    this.previous = other === undefined ? undefined : { text: other, scene: {} }
    if (this.previous) recoverRecordings(this.previous.scene, otherHeld)
  }
}

/** The file of a desk that nobody has touched. */
export function emptySong() {
  const project = new MusicProject(),
    transport = new MusicTransport(project)
  try {
    return new MusicDocuments(project, transport).save()
  } finally {
    transport.close()
    project.close()
  }
}

/** Four keys: start a song, save it, open another one, and swap back to the one before. */
export class SongFiles extends LitElement {
  static override properties = { documents: { attribute: false } }
  static override styles = [
    ...foundation,
    css`
      :host { display:grid; gap:10px; padding:10px; color:#21242a; background:#d6d7db;
        font:13px/1.4 Arial,sans-serif }
      .actions { display:grid; grid-template-columns:1fr 1fr; gap:6px 10px }
      :is(button, music-key) { display:inline-flex; align-items:center; justify-content:center; min-height:34px; padding:4px 10px; gap:6px; border-radius:4px; color:#1c2229;
        background:linear-gradient(#fff,#bcbfc7); box-shadow:inset 0 1px white,0 1px 1px #2224;
        border:1px solid #656872; font-weight:bold }
      :is(button, music-key):not([disabled]):hover { background:white; color:#12171d }
      :is(button, music-key):not([disabled]):is(:active, [data-down]) { box-shadow:inset 0 2px 4px #0004 }
      :is(button, music-key)[disabled] { opacity:.55 }
      :is(button:focus-visible, music-key[data-ring]) { text-decoration:underline; text-underline-offset:3px }
      p { margin:0; font-weight:bold; overflow-wrap:anywhere }
      @media (pointer:coarse) { :is(button, music-key) { min-height:44px } }
    `,
  ]
  declare documents: MusicDocuments
  private readonly picker = createRef<HTMLInputElement>()
  private scope?: AbortController
  /** What went wrong with the last key, if anything did. */
  private problem = ''

  // A file that is still being read must not open once the window has gone.
  private listen() {
    this.scope?.abort()
    this.scope = new AbortController()
    for (const event of ['change', 'save-state'])
      this.documents.addEventListener(event, () => this.requestUpdate(), { signal: this.scope.signal })
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.documents) this.listen()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('documents') && this.isConnected) this.listen()
  }
  override disconnectedCallback() {
    this.scope?.abort()
    super.disconnectedCallback()
  }

  private attempt(action: () => void, problem: string) {
    this.problem = ''
    try {
      action()
    } catch {
      this.problem = problem
    }
    this.requestUpdate()
  }
  private readonly save = () =>
    this.attempt(() => {
      const text = this.documents.save()
      download(new Blob([text], { type: 'application/json' }), 'WaterfallMusic.song.json')
    }, 'Could not save this song.')
  private readonly open = async (event: Event) => {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    // The same file can be chosen again.
    input.value = ''
    if (!file) return
    // The file chosen last wins, however long the one before takes.
    this.listen()
    const { signal } = this.scope!
    // Open, Swap back and History can replace a song outside this window.
    // Even a second swap back to the original song supersedes this read.
    const { documents } = this
    const { project } = documents
    const { scene } = project
    let replaced = false
    const watch = () => {
      if (project.scene !== scene) replaced = true
    }
    project.addEventListener('change', watch, { signal })
    // The scene picker stops at 8 MB. A song with a full desk can be larger.
    const text = file.size <= songByteLimit ? await file.text().catch(() => undefined) : undefined
    project.removeEventListener('change', watch)
    if (signal.aborted || replaced || documents !== this.documents || project.scene !== scene) return
    this.attempt(() => {
      if (text === undefined) throw TypeError('Not a song')
      const tracks = this.documents.load(text)
      if (tracks.length)
        this.problem =
          'Some instruments are no longer available. Assign instruments to play the saved notes on MIDI ' +
          tracks.join(', ') +
          '.'
    }, 'Could not open this song.')
  }
  private readonly clear = () => {
    // The same goes for a slower file here.
    this.listen()
    this.attempt(() => this.documents.clear(), 'Could not start a song.')
  }
  private readonly swap = () => {
    // A slower file picked before this swap must not replace either song.
    this.listen()
    this.attempt(() => this.documents.revert(), 'Could not open the song before.')
  }

  protected override render() {
    return html`
      <input type="file" hidden accept=".json,application/json" ${ref(this.picker)} @change=${this.open}>
      <div class="actions">
        ${keyButton(html, { label: 'New' }, html`${icon('plus', 16)}New`, this.clear)}
        ${keyButton(html, { label: 'Save score' }, html`${icon('share', 16)}Save score`, this.save)}
        ${keyButton(html, { label: 'Open' }, html`${icon('folder', 16)}Open`, () => this.picker.value?.click())}
        ${keyButton(html, { label: 'Swap back', disabled: !this.documents.canRevert }, html`${icon('swap', 16)}Swap back`, this.swap)}
      </div>
      ${this.documents.saveState ? html`<span role="status">Browser copy · ${this.documents.saveState}</span>` : null}
      ${this.problem ? html`<p role="alert">${this.problem}</p>` : null}
    `
  }
}
customElements.define('music-song-files', SongFiles)

export function documentsApp(documents: MusicDocuments): DesktopApp {
  return {
    id: 'documents',
    title: 'Song Files',
    description: 'Start or save a song, open another one, or swap back to the one before.',
    icon: 'json',
    width: 340,
    view: () => html`<music-song-files .documents=${documents}></music-song-files>`,
  }
}
