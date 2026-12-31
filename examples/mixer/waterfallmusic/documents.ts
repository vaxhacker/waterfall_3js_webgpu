import {
  mixerBuses,
  checkedReturns,
  checkedSends,
  legacySends,
  type SendModes,
  checkedStripFeeds,
  type StripFeeds,
  checkedSubmix,
  type Submix,
} from '@waterfallsim/studio/scene/mixer'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { restoreVersions, soundVersion } from '@waterfallmusic/sdk/devices/types'
import { classicWaveKeys, initialWave } from '@waterfallmusic/sdk/devices/one-model'
import { readDevices, type DeviceList } from '@waterfallmusic/sdk/owners'
import { readRack, type Rack } from '@waterfallmusic/sdk/constellation/bank'
import { generate, generators, type GeneratorState } from '@waterfallmusic/sdk/generators/bank'
import {
  checkDestination,
  everyTrack,
  instrumentChannels,
  legacyClipOutputs,
  Px24XXL,
  type AudioDestination,
  type ClipDestination,
  type MusicProject,
  type MusicTracks,
  readTrackLayout,
} from '@waterfallmusic/sdk/project'
import { sameFields as same, savedPatch, withoutEffects } from '@waterfallmusic/sdk/receiver'
import {
  type MidiChain,
  emptyMidiChain,
  type MidiEffects,
  defaultMidiEffects,
} from '@waterfallmusic/sdk/midi-effects'
import { css, html, LitElement, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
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
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import { readReturns, returnGraph, returnIds, type ReturnLanes } from '@waterfallmusic/sdk/returns'
import { checkedRange, type StepRange } from '@waterfallmusic/sdk/loop-clock'
import { signatureText, type BeatUnit } from '@waterfallmusic/sdk/time-signature'
import type { SongKey } from '@waterfallmusic/sdk/scales'
import { highestA, lowestA } from '@waterfallsim/studio/scene/concert-pitch'
import { readAppPatch } from '@waterfallsim/studio/scene/config'
import { musicInputs, type InputId } from '@waterfallmusic/sdk/gates'
import { readPattern, steps, type Pattern } from '@waterfallsim/studio/scene/px24'
import { defaults, settingNames, type Settings } from '@waterfallsim/studio/scene/settings'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { readJSON } from '@waterfallsim/studio/ui/json-files'

/** Arrays start at track/channel 1. Keep all 24 cells, including rests and
 * steps outside the current loop. Inputs are bus IDs, never port IDs. */
interface SongData {
  soundVersion?: number
  format: 'WaterfallMusic'
  tempo: number
  length: number
  loop: boolean
  concertA: number
  channels: MidiChannel[]
  chains?: MidiChain[]
  audioTo?: AudioDestination[]
  trackLayout?: MusicTracks
  mixer?: { audio: number; names: string[]; midi: number; midiNames: string[]; extra: Record<string, never> }
  samplerChannel?: number
  tracks: (MidiTrack & {
    steps: Step[]
    bank?: PatternBank
    pattern: Pattern
    effects?: MidiEffects
    generator?: GeneratorState
    layers?: number[]
  })[]
  inputs: Record<InputId, number> & LegacyGates
  settings: Partial<Settings>
}

/** V3 distinguishes unassigned instruments from older native-source projects.
 * Older readers reject that version to prevent loss of the routes. */
type SongVersion =
  | { version: 1; routing?: never; submix?: never; sendModes?: never }
  | { version: 2; routing: TrackRouting[]; submix?: Submix; sendModes?: SendModes }
  | (({ version: 3; devices?: never } | { version: 4; devices: DeviceList }) & {
      routing: TrackRouting[]
      submix?: Submix
      sendModes?: SendModes
      stripFeeds?: StripFeeds
      constellation?: Rack
      /** What returns A to D hold beyond the settings. A song with plain A and B has no such field. */
      returns?: ReturnLanes
      clipOutputs: [ClipDestination, ClipDestination]
      legacySources: boolean
      /** The note that counts as a beat, where the length of the bar alone would
       * say another one: 8 for 6/8, which is as long as 3/4. */
      beatUnit?: BeatUnit
      /** The key of the piano roll. Absent when it is off. */
      key?: SongKey
      /** The part of the song that repeats, in sixteenths. Without it all of it. */
      loopRange?: StepRange
    })

export type MusicSong = SongData & SongVersion
export type LoadedSong = Extract<MusicSong, { version: 3 | 4 }>

const limit = 8 * 1024 * 1024
const buses = musicInputs.map(strip => strip.id)

// Early desks saved unassigned inputs for the simulator rack. Keep those
// fields on round trip without adding devices or silently dropping a patch.
const legacyGates = [
  'rack:glaciermill',
  'rack:glasslake',
  'rack:floodbell',
  'rack:eightings',
  'rack:foldwater',
  'rack:beaconrock',
  'rack:slatequarry',
  'rack:facets',
  'rack:windover',
  'rack:mouthriver',
] as const
type LegacyGates = Partial<Record<(typeof legacyGates)[number], 0>>

function readLegacyGates(inputs: SongData['inputs']) {
  if (!object(inputs)) throw TypeError('Invalid instrument inputs.')
  const gates: LegacyGates = {}
  for (const id of legacyGates) {
    if (!Object.hasOwn(inputs, id)) continue
    if (inputs[id] !== 0) throw TypeError(`This song requires ${id}, which is unavailable on this desk.`)
    gates[id] = 0
  }
  if (!fields(inputs, [...buses, ...Object.keys(gates)]))
    throw TypeError('Expected one input per mixer strip.')
  return gates
}

// The sequencer owns both clocks, including the tempos outside Studio's dial range.
// A file from 1.28 or earlier may hold a scene effect this desk no longer has.
// Read it, so that the song opens, and leave the effect out.
const allowed = new Set<string>(settingNames.filter(key => key !== 'tempo' && key !== 'audioTempo'))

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
  return generator.active || generator.layer || Object.keys(generator.patches).length ? { generator } : {}
}

function savedRouting(
  sequence: Px24XXL,
  submix: Submix = {},
  sendModes = legacySends,
  routing = channelNumbers.map(n => sequence.routing(n)),
): Extract<SongVersion, { version: 1 | 2 }> {
  if (!same(sendModes, legacySends))
    return { version: 2, routing, sendModes, ...(Object.keys(submix).length ? { submix } : {}) }
  if (Object.keys(submix).length) return { version: 2, routing, submix }
  return routing.some(route => route.feed || route.take || route.to)
    ? { version: 2, routing }
    : { version: 1 }
}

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
    channels: rows.map(row => row.channel),
    chains: rows.map(row => row.chain),
    tracks: rows.map(row => row.track),
    routing: rows.map(row => row.routing),
  }
}

function checkSize(text: string) {
  if (typeof text !== 'string' || text.length > limit || new Blob([text]).size > limit)
    throw RangeError('Choose a WaterfallMusic file up to 8 MB.')
}

function checkedPatch(patch: Partial<Settings>) {
  if (!object(patch) || Array.isArray(patch)) throw TypeError('Invalid Studio settings.')
  if (!Object.keys(patch).length) return {}
  const clean = readAppPatch(patch, allowed)
  if (!same(clean, patch)) throw TypeError('Unexpected fields in Studio settings.')
  return clean
}

function inputChannel(song: MusicSong, id: InputId): number {
  const channel = song.inputs[id]
  if (typeof channel !== 'number') throw TypeError('Missing MIDI channel for ' + id)
  return channel
}

/** A lent strip takes sends only, so nothing else in the song may use it. */
function checkedSongReturns(song: LoadedSong) {
  const returns = readReturns(song.returns)
  const audio = song.trackLayout?.audio
  if (!Object.keys(returns).length || !same(returns, song.returns) || !audio)
    throw TypeError('Expected returns with a track layout.')
  const lanes = Object.values(returns).filter(lane => lane !== null)
  const strips = new Set<string>(lanes.flatMap(lane => ('strip' in lane ? [lane.strip] : [])))
  const { submix = {}, stripFeeds = {} } = song
  const used = [
    ...audio,
    ...song.audioTo!,
    ...song.clipOutputs,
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

function readSong(text: string, revision = false) {
  checkSize(text)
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
  if (!object(song) || (song.version !== 1 && song.version !== 2 && song.version !== 3 && song.version !== 4))
    throw TypeError('Choose a WaterfallMusic version 1, 2, 3 or 4 song.')
  const modern = song.version === 3 || song.version === 4
  // Older files mixed each receiver on its instrument strip.
  if (song.version === 1) {
    if (!Object.hasOwn(song, 'chains')) song.chains = channelNumbers.map(() => emptyMidiChain())
    if (!Object.hasOwn(song, 'audioTo')) song.audioTo = channelNumbers.map(() => 'source')
  }
  if (
    !fields(song, [
      ...(Object.hasOwn(song, soundVersion.key) ? [soundVersion.key] : []),
      ...(Object.hasOwn(song, 'trackLayout') ? ['trackLayout'] : []),
      ...(Object.hasOwn(song, 'mixer') ? ['mixer'] : []),
      ...(modern ? ['clipOutputs', 'legacySources'] : []),
      ...(song.version === 4 ? ['devices'] : []),
      ...(modern && Object.hasOwn(song, 'stripFeeds') ? ['stripFeeds'] : []),
      ...(modern && Object.hasOwn(song, 'constellation') ? ['constellation'] : []),
      ...(modern && Object.hasOwn(song, 'returns') ? ['returns'] : []),
      ...(modern && Object.hasOwn(song, 'beatUnit') ? ['beatUnit'] : []),
      ...(modern && Object.hasOwn(song, 'key') ? ['key'] : []),
      ...(modern && Object.hasOwn(song, 'loopRange') ? ['loopRange'] : []),
      ...(song.version !== 1 ? ['routing'] : []),
      ...(song.version !== 1 && Object.hasOwn(song, 'sendModes') ? ['sendModes'] : []),
      ...(song.version !== 1 && Object.hasOwn(song, 'submix') ? ['submix'] : []),
      ...(song.version !== 1 || Object.hasOwn(song, 'samplerChannel') ? ['samplerChannel'] : []),
      'chains',
      'audioTo',
      'format',
      'version',
      'tempo',
      'length',
      'loop',
      'concertA',
      'channels',
      'tracks',
      'inputs',
      'settings',
    ]) ||
    song.format !== 'WaterfallMusic'
  )
    throw TypeError('Unexpected or missing song fields.')
  if (
    typeof song.loop !== 'boolean' ||
    !Number.isFinite(song.concertA) ||
    song.concertA < lowestA ||
    song.concertA > highestA
  )
    throw RangeError('Invalid loop or tuning.')
  if (song.soundVersion === undefined) song.soundVersion = soundVersion.legacyValue
  if (song.soundVersion !== 0 && song.soundVersion !== soundVersion.value)
    throw RangeError('Invalid sound version.')
  const gates = readLegacyGates(song.inputs)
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
  if (song.trackLayout !== undefined) song.trackLayout = readTrackLayout(song.trackLayout)
  const layout = song.mixer
  if (layout !== undefined) {
    if (
      !fields(layout, ['audio', 'midi', 'names', 'midiNames', 'extra']) ||
      layout.midi !== channelNumbers.length ||
      layout.audio !== mixerBuses.length ||
      !Array.isArray(layout.midiNames) ||
      layout.midiNames.length !== layout.midi ||
      !Array.isArray(layout.names) ||
      layout.names.length !== 32 ||
      layout.names.slice(layout.audio).some(name => name !== '') ||
      !fields(layout.extra, []) ||
      [...layout.names, ...layout.midiNames].some(name => channelName(name) !== name)
    )
      throw TypeError('Invalid mixer layout.')
    for (const [i, name] of layout.midiNames.entries()) sequence.renameChannel(i + 1, name)
    if (!layout.names.some(Boolean) && !layout.midiNames.some(Boolean)) delete song.mixer
  }
  if (modern) {
    if (song.constellation !== undefined) {
      const rack = readRack(song.constellation)
      if (!rack) throw TypeError('Invalid Constellation rack.')
      if (Object.keys(rack).length) song.constellation = rack
      else delete song.constellation
    }
    if (song.version === 4) {
      if (!song.trackLayout) throw TypeError('Missing device tracks.')
      song.devices = readDevices(song.devices, song.trackLayout.midi, song.constellation ?? {})
    }
    if (
      typeof song.legacySources !== 'boolean' ||
      !Array.isArray(song.clipOutputs) ||
      song.clipOutputs.length !== 2 ||
      !song.clipOutputs.every(id => id === 'off' || mixerBuses.some(bus => bus.id === id))
    )
      throw TypeError('Expected two recording outputs and a valid input mode.')
    if (song.legacySources && !same(song.clipOutputs, legacyClipOutputs))
      throw TypeError('Legacy clip outputs must match the original patch.')
  }
  if (song.samplerChannel !== undefined && (song.samplerChannel !== 0 || !modern))
    sequence.channel(song.samplerChannel)
  sequence.clock(song.tempo, song.length)
  if (modern) {
    if (song.beatUnit !== undefined) {
      sequence.setSignature((song.length * song.beatUnit) / 16, song.beatUnit)
      if (sequence.chosenBeat !== song.beatUnit)
        throw TypeError('Expected another beat than the bar implies.')
    }
    if (song.key !== undefined) {
      sequence.setKey(song.key)
      if (!same(sequence.key, song.key)) throw TypeError('Unexpected fields in the key.')
    }
    if (song.loopRange !== undefined && !same(checkedRange(song.loopRange), song.loopRange))
      throw TypeError('Unexpected fields in the loop range.')
  }
  for (const id of buses) {
    const channel = inputChannel(song, id)
    if (channel !== 0 || (!modern && id === 'Wf33')) sequence.channel(channel)
  }
  for (const n of channelNumbers) {
    sequence.setChannel(n, song.channels[n - 1]!)
    // Only a complete pre-stretch patch may omit the nine new controls.
    // Keep strict equality below for partial edits and out-of-range values.
    const chain = song.chains[n - 1]!
    const wave = chain?.patches?.onewave
    if (wave && fields(wave, classicWaveKeys) && wave.warp! <= 3 && wave.warpStyle! <= 2)
      Object.assign(wave, { ...initialWave, ...wave })
    restoreVersions(chain, chain.order, id => deviceBank.get(id))
    sequence.setChain(n, chain)
    checkDestination(song.audioTo[n - 1]!)
    const saved = song.tracks[n - 1]!
    // A v1 desk predating MIDI Effects wrote the same track without a rack.
    if (song.version === 1 && !Object.hasOwn(saved, 'effects')) saved.effects = defaultMidiEffects()
    const { steps: cells, bank, pattern, effects, generator, layers, ...track } = saved
    if (generator) {
      restoreVersions(generator, generator.active ? [generator.active] : [], id => generators[id])
      sequence.setGenerator(n, generator)
    }
    if (!effects) throw TypeError('Invalid MIDI effects.')
    sequence.setEffects(n, effects)
    if (!Array.isArray(cells) || cells.length !== steps) throw TypeError('Expected 24 steps per track.')
    sequence.setTrack(n, track)
    if (layers !== undefined) sequence.setLayers(n, layers)
    sequence.setPattern(n, pattern)
    // readPattern has already validated the retired field. Ignore only that
    // field when comparing the original v1 save with the canonical score.
    if (song.version === 1 && 'swing' in pattern) delete pattern.swing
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
  // A channel tap depends on every track's final output assignment. Validate
  // the full graph here, before stopping playback or updating swap history.
  if (song.version !== 1) {
    sequence.replaceRouting(song.routing)
    if (song.submix !== undefined) {
      song.submix = checkedSubmix(song.submix)
      if (!Object.keys(song.submix).length) throw TypeError('Expected nonempty audio routes.')
    }
    if (modern && song.stripFeeds !== undefined) {
      song.stripFeeds = checkedStripFeeds(song.stripFeeds, song.submix ?? {})
      if (!Object.keys(song.stripFeeds).length) throw TypeError('Expected nonempty strip inputs.')
    }
    if (song.sendModes !== undefined) {
      song.sendModes = checkedSends(song.sendModes)
      if (same(song.sendModes, legacySends)) throw TypeError('Expected an edited send mode.')
    }
    if (modern && song.returns !== undefined) song.returns = checkedSongReturns(song)
    const normalized = savedRouting(sequence, song.submix, song.sendModes)
    const expected =
      modern && !normalized.routing ? channelNumbers.map(n => sequence.routing(n)) : normalized.routing
    if (!same(expected, song.routing)) throw TypeError('Expected nonempty MIDI routing or notes.')
  }
  // The desk drops links to effects it does not have. Drop them here too, so an
  // opened song and its own file compare as equal.
  const patch = checkedPatch(song.settings)
  // Internal steps have already passed the desk's scene-effect filter.
  song.settings = revision ? patch : savedPatch(withoutEffects({ ...defaults, ...patch }))
  return { song, sequence, gates }
}

/** The tracks of a song, with any that its layout leaves out although an instrument plays there. */
function withPlayers({
  inputs,
  samplerChannel = 0,
  chains,
  constellation,
  audioTo,
  trackLayout,
}: LoadedSong) {
  const { midi, audio } = trackLayout!
  const playing = instrumentChannels(
    [...buses.map(id => inputs[id]), samplerChannel],
    chains!,
    constellation ?? {},
  )
  const added = [...playing].filter(n => !midi.includes(n))
  const strips = added.map(n => audioTo![n - 1]!).filter(to => to !== 'source' && to !== 'off')
  return readTrackLayout({ midi: [...midi, ...added], audio: [...new Set([...audio, ...strips])] })
}

function summary(
  sequence: Px24XXL,
  loop: boolean,
  concertA: number,
  receiver: number,
  submix: Submix = {},
  sends = legacySends,
  feeds: StripFeeds = {},
) {
  const paths = Object.keys(submix).length + Object.keys(feeds).length
  const { routing } = savedRouting(sequence)
  // Count each authored source once under its assigned channel. Sending it
  // to a second instrument or monitoring it must not multiply its note count.
  const hits = channelNumbers.map(() => 0)
  for (const n of channelNumbers) {
    const index = sequence.track(n).channel - 1
    let count = hits[index] ?? 0
    const take = routing?.[n - 1]?.take
    if (take?.active) {
      hits[index] = count + take.notes.filter(note => note.at < sequence.length * sequence.bars).length
      continue
    }
    const source = sequence.generator(n)
    if (source.active) count += generate(source, sequence.length).length
    if (!source.active || source.layer)
      count += sequence
        .steps(n)
        .slice(0, sequence.length)
        .filter(s => s.velocity > 0).length
    hits[index] = count
  }
  const routes = routing && {
    feeds: routing.filter(route => route.feed).length,
    rolls: routing.filter(route => route.take?.active).length,
  }
  return {
    tempo: sequence.tempo,
    length: sequence.length,
    ...(sequence.chosenBeat ? { signature: sequence.signature } : {}),
    loop,
    concertA,
    receiver,
    hits,
    ...(routes ? { routes } : {}),
    ...(paths || !same(sends, legacySends) ? { audio: { paths, ...sends } } : {}),
  }
}

/** Explicit, local song exchange. A swap keeps just one prior song in memory.
 * Neither a script calling save() nor an inspector needs any file permission. */
export class MusicDocuments extends EventTarget {
  private previous: string | undefined
  private legacyGates: LegacyGates = {}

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
      this.project.submix,
      this.project.sendModes,
      this.project.stripFeeds,
    )
  }

  inspect(json: string) {
    const { song, sequence } = readSong(json)
    return summary(
      sequence,
      song.loop,
      song.concertA,
      song.inputs.Wf33,
      song.submix,
      song.sendModes,
      song.version === 3 || song.version === 4 ? song.stripFeeds : undefined,
    )
  }

  // A fader move can share the entire score. The document revision counts
  // inactive patterns and generator edits too, but never controller holds.
  private readonly rows = new WeakMap<object, ScoreRow>()
  private written: { version: number; score: ReturnType<typeof score> } | undefined
  private snapshot(history = false): LoadedSong {
    const { sequence, receiver, constellation, placements } = this.project
    const devices = placements.saved
    const midiNames = channelNumbers.map(n => sequence.channelName(n))
    const names = this.project.audioNames
    // Keep the reserved 32nd audio name empty for the expandable mixer.
    const mixer =
      midiNames.some(Boolean) || names.some(Boolean)
        ? { midi: midiNames.length, midiNames, audio: names.length, names: [...names, ''], extra: {} }
        : undefined
    if (this.written?.version !== sequence.version) {
      this.written = {
        version: sequence.version,
        score: score(sequence, this.rows),
      }
    }
    const { submix, sendModes } = this.project
    const { routing, ...music } = this.written.score
    const settings = receiver.songPatch()
    if (history) delete settings.audioLevel
    const returns = this.project.returnLanes
    return {
      format: 'WaterfallMusic',
      soundVersion: this.project.soundVersion,
      trackLayout: this.project.tracks,
      ...(mixer ? { mixer } : {}),
      ...savedRouting(sequence, submix, sendModes, routing),
      ...(devices ? { version: 4 as const, devices } : { version: 3 as const }),
      legacySources: this.project.instruments.legacy,
      ...(Object.keys(constellation).length ? { constellation } : {}),
      ...(Object.keys(this.project.stripFeeds).length ? { stripFeeds: this.project.stripFeeds } : {}),
      ...(Object.keys(returns).length ? { returns } : {}),
      ...(sequence.chosenBeat ? { beatUnit: sequence.chosenBeat } : {}),
      ...(sequence.key ? { key: sequence.key } : {}),
      ...(this.transport.chosenRange ? { loopRange: this.transport.chosenRange } : {}),
      clipOutputs: [this.project.clipTo(0), this.project.clipTo(1)],
      routing,
      ...music,
      samplerChannel: this.project.sampler.routing.channel,
      audioTo: channelNumbers.map(n => this.project.audioTo(n)),
      loop: this.transport.loop,
      concertA: receiver.tuning,
      inputs: {
        ...Object.fromEntries(buses.map(id => [id, this.project.channel(id)])),
        ...this.legacyGates,
      } as MusicSong['inputs'],
      settings: history ? settings : checkedPatch(settings),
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
    target: LoadedSong,
    state: ReturnType<MusicProject['editState']>,
    crossedOpen: boolean,
    local: () => void,
  ) {
    const { song, sequence, gates } = readSong(JSON.stringify(target), true)
    if ((song.version !== 3 && song.version !== 4) || !song.trackLayout || !same(song, target))
      throw TypeError('Invalid song revision')
    const { project, transport } = this
    const { receiver } = project
    const tracks = song.trackLayout
    const current = this.historySong()
    // Swap back must still have the other song after Undo crosses an Open.
    // Keep its existing single slot and publish it only on a successful jump.
    const swap = crossedOpen ? this.save() : undefined
    const scoreChanged =
      !same(current.tracks, song.tracks) ||
      !same(current.channels, song.channels) ||
      !same(current.chains, song.chains) ||
      !same(current.routing, song.routing) ||
      current.tempo !== song.tempo ||
      current.length !== song.length ||
      current.beatUnit !== song.beatUnit ||
      !same(current.mixer?.midiNames, song.mixer?.midiNames)
    const settings = !same(current.settings, song.settings)
    const swing = current.settings.audioSwing !== song.settings.audioSwing
    return () =>
      transport.revise(song.loop, song.loopRange, () =>
        project.revisit(
          tracks,
          song.mixer?.names,
          song.audioTo!,
          song.clipOutputs,
          song.submix ?? {},
          song.sendModes ?? legacySends,
          song.stripFeeds ?? {},
          song.returns ?? {},
          state,
          () => {
            project.instruments.legacy = song.legacySources
            project.soundVersion = song.soundVersion ?? soundVersion.legacyValue
            if (!same(current.constellation, song.constellation) || !same(current.devices, song.devices)) {
              project.placements.restore(undefined, true)
              project.setConstellation(song.constellation ?? {})
              project.placements.restore(song.devices, true)
            }
            if (settings) receiver.restorePatch(current.settings, song.settings, song.tempo)
            if (song.concertA !== receiver.tuning) receiver.tuneA(song.concertA)
            for (const bus of buses) {
              const channel = song.inputs[bus]
              if (project.channel(bus) !== channel) project.receive(bus, channel)
            }
            this.legacyGates = gates
            if (scoreChanged) project.sequence.replaceFrom(sequence)
            else project.sequence.hold([])
            // Swing is a setting of the studio, but it moves every note.
            if (swing && !scoreChanged) project.sequence.timingChanged()
            // The key only helps to draw, so it alone never plans the notes again.
            if (!same(project.sequence.key, song.key)) project.sequence.setKey(song.key)
            local()
            if (swap !== undefined) this.previous = swap
          },
        ),
      )
  }

  save(): string {
    const text = JSON.stringify(this.snapshot())
    checkSize(text)
    return text
  }

  load(json: string): void {
    const { song: file, sequence, gates } = readSong(json)
    const { project, transport } = this
    // Compare the migrated state before spending the only Swap back slot.
    // A v1 file without a sampler input inherits the local channel or defaults to 10.
    const samplerChannel = file.samplerChannel ?? (project.sampler.routing.channel || 10)
    const song: LoadedSong =
      file.version === 3 || file.version === 4
        ? file
        : {
            ...file,
            version: 3,
            legacySources: true,
            clipOutputs: [...legacyClipOutputs],
            routing: file.routing ?? channelNumbers.map(n => sequence.routing(n)),
            samplerChannel,
          }
    if (file.version === 1 || file.version === 2 || !song.trackLayout) song.trackLayout = everyTrack
    const tracks = withPlayers(song)
    song.trackLayout = tracks
    const current = this.snapshot()
    if (same(current, song)) return
    const previous = JSON.stringify(current)
    checkSize(previous)
    this.dispatchEvent(new Event('before-open'))
    transport.stop()
    project.batch(() => {
      // The checked song decides its own tracks. Its parts can go in while every address is open.
      project.restoreTracks(everyTrack)
      project.hold({})
      // The next song may use the strips that C and D borrow now.
      project.restoreReturns()
      for (const i of project.audioNames.keys()) project.renameAudio(i + 1, song.mixer?.names[i] ?? '')
      project.instruments.legacy = song.legacySources
      project.soundVersion = song.soundVersion ?? soundVersion.legacyValue
      for (const slot of [0, 1] as const) project.routeClip(slot, song.clipOutputs[slot])
      project.setConstellation(song.constellation ?? {})
      project.placements.restore(song.devices)
      project.receiver.setScene({ ...defaults, ...song.settings, tempo: song.tempo, audioTempo: song.tempo })
      project.receiver.tuneA(song.concertA)
      for (const bus of buses) {
        const channel = inputChannel(song, bus)
        if (project.channel(bus) !== channel) project.receive(bus, channel)
      }
      project.sampler.place(samplerChannel)
      for (const n of channelNumbers) project.routeAudio(n, song.audioTo![n - 1]!, false)
      project.clearInputUndo()
      project.replaceSubmix(song.submix ?? {}, false, song.sendModes ?? legacySends, song.stripFeeds ?? {})
      transport.loop = song.loop
      this.legacyGates = gates
      project.sequence.replaceFrom(sequence)
      // Songs written before optional strips exposed the complete desk.
      project.restoreReturns(song.returns)
      project.restoreTracks(tracks)
    })
    // The transport has heard of the new bars by now, so they do not stretch it.
    transport.restorePosition(song.loopRange)
    this.previous = previous
    this.dispatchEvent(new Event('change'))
  }

  get canRevert() {
    return this.previous !== undefined
  }

  /** Swap again to recover edits made after loading. */
  revert(): void {
    if (this.previous !== undefined) this.load(this.previous)
  }
}

type Summary = ReturnType<MusicDocuments['describe']>

function meter(label: string, song: Summary) {
  const notes = song.hits.reduce((sum, n) => sum + n, 0)
  const channels = song.hits.filter(n => n > 0).length
  return html`<section aria-label=${label}>
    <header><b>${label}</b><span>${song.tempo} BPM</span><span>${song.length} steps${song.signature ? ' · ' + signatureText(song.signature) : ''}</span>
      <span>${song.loop ? 'Loop' : 'One pass'}</span></header>
    <div class="meter" aria-hidden="true">
      ${song.hits.map(
        (n, i) => html`<div title=${`MIDI channel ${i + 1} · ${n} ${n === 1 ? 'note' : 'notes'}`}>
        <i style=${'height:' + Math.min(100, (100 * n) / song.length) + '%'}></i>${String(i + 1).padStart(2, '0')}
      </div>`,
      )}
    </div>
    <footer>${notes} source ${notes === 1 ? 'note' : 'notes'} · ${channels} ${channels === 1 ? 'channel' : 'channels'} · WF-33 ${song.receiver ? 'CH ' + song.receiver : 'off'} · A ${song.concertA} Hz</footer>
    ${song.audio ? html`<div>Strip routes ${song.audio.paths} · Send A ${song.audio.TapeA} · Send B ${song.audio.TapeB}</div>` : null}
    ${song.routes ? html`<div>MIDI feeds ${song.routes.feeds} · Piano rolls ${song.routes.rolls}</div>` : null}
  </section>`
}

/** A chooser only stages text. Closing the view discards the preview,
 * including a file read that may still be in flight. */
export class SongFiles extends LitElement {
  static override properties = { documents: { attribute: false } }
  static override styles = [
    ...foundation,
    css`
      :host { display:grid; gap:10px; padding:10px; color:#21242a; background:#d6d7db;
        font:13px/1.4 Arial,sans-serif; container-type:inline-size }
      section { background:#20262c; color:#b1eddb; border:1px solid #15171c; border-radius:5px;
        padding:8px; box-shadow:inset 0 2px 6px #0007,0 1px #fff; font:12px/1.5 monospace }
      header, .actions { display:flex; gap:6px 10px; align-items:center; flex-wrap:wrap }
      b { color:#ffc087; letter-spacing:.08em; margin-right:auto; text-transform:uppercase }
      footer { color:#d6dde3; margin-top:5px }
      .meter { display:grid; grid-template-columns:repeat(16,minmax(0,1fr)); gap:3px; margin-top:6px }
      .meter div { display:grid; grid-template-rows:32px auto; text-align:center; align-items:end;
        color:#c8d6db; font:12px/1.5 monospace; background:linear-gradient(#344449 32px,transparent 32px) }
      i { background:repeating-linear-gradient(to top,#87e6c0 0 3px,transparent 3px 4px); min-height:0 }
      button { min-height:34px; flex:auto; padding:4px 10px; gap:6px; border-radius:4px; color:#1c2229;
        background:linear-gradient(#fff,#bcbfc7); box-shadow:inset 0 1px white,0 1px 1px #2224;
        border:1px solid #656872; font-weight:bold }
      button:enabled:hover { background:white; color:#12171d }
      button:enabled:active { box-shadow:inset 0 2px 4px #0004 }
      button:disabled { opacity:.55 }
      .load { background:#24574e; color:white; box-shadow:inset 0 1px #458879; border-color:#0c302a }
      .load:enabled:hover { background:#143c37; color:white }
      button:focus-visible { text-decoration:underline; text-underline-offset:3px }
      p { margin:0; overflow-wrap:anywhere }
      .detail { font-size:12px; color:#383c44 }
      [role=status] { font-weight:bold }
      [role=status]:empty { display:none }
      @media (pointer:coarse) { button { min-height:44px } }
      @container(max-width:310px) { .meter { gap:1px } .meter div { letter-spacing:-.07em } }
    `,
  ]
  declare documents: MusicDocuments
  private readonly picker = createRef<HTMLInputElement>()
  private scope?: AbortController
  private pending: { text: string; preview: Summary } | undefined
  private notice = ''
  private reading = false

  private listen() {
    this.scope?.abort()
    this.scope = new AbortController()
    const refresh = () => this.requestUpdate()
    const { project, transport } = this.documents
    for (const target of [this.documents, project, transport, transport.midi])
      target.addEventListener('change', refresh, { signal: this.scope.signal })
  }

  override connectedCallback() {
    super.connectedCallback()
    if (this.documents) this.listen()
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('documents')) {
      this.reset()
      this.listen()
    }
  }

  override disconnectedCallback() {
    this.scope?.abort()
    this.reset()
    super.disconnectedCallback()
  }

  private reset(message = '') {
    this.pending = undefined
    this.reading = false
    this.notice = message
    this.requestUpdate()
  }

  private async choose(event: Event) {
    const input = event.currentTarget as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (!file || this.reading) return
    this.pending = undefined
    this.reading = true
    this.notice = 'Checking song…'
    this.requestUpdate()
    const signal = this.scope!.signal
    try {
      const text = await readJSON(file)
      if (signal.aborted) return
      this.pending = { text, preview: this.documents.inspect(text) }
      this.reading = false
      this.notice = file.name
      this.requestUpdate()
    } catch {
      if (!signal.aborted)
        this.reset('Could not open this file. Choose a WaterfallMusic v1, v2, v3 or v4 song up to 8 MB.')
    }
  }

  private save() {
    try {
      const text = this.documents.save()
      download(new Blob([text], { type: 'application/json' }), 'WaterfallMusic.song.json')
      this.notice = 'Song download requested.'
    } catch {
      this.notice = 'Could not save this song. Check the instrument settings and file size.'
    }
    this.requestUpdate()
  }

  private apply(text?: string) {
    try {
      if (text === undefined) this.documents.revert()
      else this.documents.load(text)
      this.reset(text === undefined ? 'Songs swapped.' : 'Song ready.')
    } catch {
      this.reset('Could not recall this song. Check the instrument settings.')
    }
  }

  protected override render() {
    const staged = this.pending
    const { armed } = this.documents.transport.midi.describe()
    return html`
      ${meter('Current', this.documents.describe())}
      <p>Song files include all PX-24XXL tracks, automation, MIDI channels, inputs, piano roll notes, instruments,
        Scripture selections, mixer effects, routing, tuning and timing.</p>
      <p class="detail">Sampler pads, controller bindings and device choices stay on this desk.</p>
      ${armed.length ? html`<p>MIDI OUT stays armed on channels ${armed.join(', ')} when switching songs.</p>` : null}
      <input type="file" hidden accept=".json,application/json" ${ref(this.picker)} @change=${this.choose}>
      <p role="status">${this.notice}</p>
      ${
        staged
          ? html`
        ${meter('Selected', staged.preview)}
        <p>Loading a different song stops playback and replaces the current song. Swap back restores it.</p>
        <div class="actions">
          <button @click=${() => this.reset()}>Cancel</button>
          <button class="load" @click=${() => this.apply(staged.text)}>${icon('open', 16)}Load song</button>
        </div>`
          : html`
        <div class="actions">
          <button @click=${this.save}>${icon('share', 16)}Save song</button>
          <button ?disabled=${this.reading} @click=${() => this.picker.value?.click()}>${icon('folder', 16)}Choose file</button>
          <button ?disabled=${!this.documents.canRevert || this.reading} @click=${() => this.apply()}>${icon('swap', 16)}Swap back</button>
        </div>
        ${this.documents.canRevert ? html`<p class="detail">Swap back stops playback and exchanges this song with the previous one, including recent edits.</p>` : null}
      `
      }
    `
  }
}
customElements.define('music-song-files', SongFiles)

export function documentsApp(documents: MusicDocuments): DesktopApp {
  return {
    id: 'documents',
    title: 'Song Files',
    description: 'Save or load a WaterfallMusic song and swap back to the previous song.',
    icon: 'json',
    width: 452,
    view: () => html`<music-song-files .documents=${documents}></music-song-files>`,
  }
}
