import { appAutomation, command, type AppCommand } from '@waterfallsim/sdk/automation'
import { type HostKey, Router, shapes } from '@waterfallsim/studio/controls/bindings'
import { batchLimit, sourceId } from '@waterfallsim/studio/controls/profiles'
import { lowestA, highestA } from '@waterfallsim/studio/scene/concert-pitch'
import { musicInputs, type InputId } from '@waterfallmusic/sdk/gates'
import { divisions, target } from '@waterfallsim/studio/scene/px24'
import { routeDestination } from '@waterfallsim/studio/scene/route-units'
import type { Parameter, RouteRange } from '@waterfallsim/studio/scene/settings'
import { musicParameters, type MusicControllers, type MusicMixer } from '@waterfallmusic/sdk/controllers'
import { midiEffectFields } from '@waterfallmusic/sdk/midi-effects'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicHistory } from '@waterfallmusic/sdk/history'
import { catalog, addDevice, trackDevices } from '@waterfallmusic/sdk/track-devices'
import { MusicScript, musicFunctions } from '@waterfallmusic/sdk/script'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import type { MusicDocuments } from '@waterfallmusic/sdk/documents'
import type { BeatUnit } from '@waterfallmusic/sdk/time-signature'
import { routesCommands, selectedMidi } from '@waterfallmusic/sdk/automation-routes'
import { mixerCommands } from '@waterfallmusic/sdk/automation-mixer'
import { devicesCommands } from '@waterfallmusic/sdk/automation-devices'
import { generatorsCommands } from '@waterfallmusic/sdk/automation-generators'
import { scoreCommands, stepFields } from '@waterfallmusic/sdk/automation-score'
import { samplerCommands } from '@waterfallmusic/sdk/automation-sampler'
import { documentCommands, songCommands } from '@waterfallmusic/sdk/automation-song'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

import {
  byte,
  channel,
  flag,
  integer,
  number,
  pageOf,
  paging,
  pick,
  read,
  text,
  track,
} from '@waterfallmusic/sdk/automation-input'

const bus = pick(musicInputs.map(b => b.id))
const identifiers = new Set<string>(musicParameters)
const fx = Object.fromEntries(
  Object.entries(midiEffectFields).map(([key, item]) => [key, integer(item.min, item.max, item.tip)]),
)
const output = { mute: flag, solo: flag }
const parameter = (value: unknown) => {
  if (!identifiers.has(String(value))) throw Error('Choose a Studio setting from find_dials.')
  return value as Parameter
}

export function musicControllerCommands(controls: MusicControllers): AppCommand[] {
  const { devices } = controls
  const { dials, commands, notes } = devices.host!
  const keys = Object.keys(dials) as HostKey[]
  const dial = (id: HostKey) => {
    if (!Object.hasOwn(dials, id)) throw Error('Unknown dial. Use find_dials.')
    return { id, ...dials[id], value: controls.read(id) }
  }
  const summary = () => ({
    revision: devices.revision,
    deadZone: Math.round(devices.deadZone * 100),
    gamepads: devices.enabled,
  })
  const source = { ...text, description: 'Source ID such as key:j, pad:b7, pad:a0- or midi:1:4:cc74.' }
  const change = {
    type: 'object',
    additionalProperties: false,
    required: ['action'],
    properties: {
      action: pick(['set', 'remove', 'clear', 'move', 'gamepads']),
      source,
      to: source,
      target: {
        ...text,
        description: 'Command, note such as note:60, or signed dial such as +@midi1.volume.',
      },
      amount: integer(0, 100),
      shape: pick(shapes),
      mode: pick(['Adjust', 'Absolute', 'Hold']),
      attack: integer(0, 4000),
      release: integer(0, 4000),
      enabled: flag,
      deadZone: integer(5, 50),
    },
  }
  return [
    command(
      'find_dials',
      'Search music controls',
      'Search by ID or title. Return up to 24 dials, their bounds, units, step sizes and current authored values. Use offset for the next page.',
      paging,
      [],
      ({ search = '', offset }) => {
        const term = String(search).toLowerCase()
        const result = pageOf(
          keys.filter(key => (key + ' ' + dials[key]!.title).toLowerCase().includes(term)),
          offset,
        )
        return { ...result, items: result.items.map(dial) }
      },
      read,
    ),
    command(
      'get_dials',
      'Read music controls',
      'Read a set of exact dial IDs from find_dials in request order, including current values and bounds.',
      { ids: { type: 'array', minItems: 1, maxItems: 64, items: text } },
      ['ids'],
      ({ ids }) => (ids as HostKey[]).map(dial),
      read,
    ),
    command(
      'set_dials',
      'Change several music controls',
      'Change up to 64 distinct Studio dials and existing MIDI faders together. Use exact IDs and steps from find_dials. Add missing MIDI tracks first.',
      {
        edits: {
          type: 'array',
          minItems: 1,
          maxItems: 64,
          items: {
            type: 'object',
            additionalProperties: false,
            required: ['id', 'value'],
            properties: { id: text, value: { type: 'number' } },
          },
        },
      },
      ['edits'],
      ({ edits }) => {
        const values = new Map<HostKey, number>()
        for (const { id, value } of edits as { id: HostKey; value: number }[]) {
          if (values.has(id)) throw Error('Give each dial only once.')
          values.set(id, value)
        }
        controls.setMany(values)
        return Array.from(values.keys(), dial)
      },
    ),
    command(
      'set_dial',
      'Set a music control',
      'Use an exact ID and step from find_dials. A Studio control or MIDI fader uses the same controller dispatcher.',
      { id: text, value: { type: 'number' } },
      ['id', 'value'],
      args => {
        const id = args.id as HostKey
        if (!Object.hasOwn(dials, id)) throw Error('Unknown dial. Use find_dials.')
        controls.set(id, Number(args.value))
        return { id, value: controls.read(id) }
      },
    ),
    command(
      'find_commands',
      'Search controller commands',
      'Find controller targets for notes, transport, apps and switches. Use offset for the next page.',
      paging,
      [],
      ({ search = '', offset }) =>
        pageOf(
          Object.entries({ ...commands, ...notes })
            .filter(pair => pair.join(' ').toLowerCase().includes(String(search).toLowerCase()))
            .map(([id, title]) => ({ id, title })),
          offset,
        ),
      read,
    ),
    command(
      'bindings',
      'Inspect KEYBINDINGZ',
      'Get the binding revision and up to 24 routes. Filter by source or target. Hardware names and identifiers are omitted.',
      paging,
      [],
      ({ search = '', offset }) => {
        const term = String(search).toLowerCase()
        const rows = Object.entries(devices.routes).flatMap(([source, links]) =>
          links.map(link => ({ source, ...link })),
        )
        return {
          ...summary(),
          ...pageOf(
            rows.filter(r => (r.source + ' ' + r.target).toLowerCase().includes(term)),
            offset,
          ),
        }
      },
      read,
    ),
    command(
      'get_binding_preview',
      'Preview a controller input',
      'Simulate an input on a private router. Inspect the response in percent after the hold and optional release without playing notes, invoking commands or moving controls.',
      { source, level: integer(0, 100), holdMs: integer(0, 4000), releaseMs: integer(0, 4000) },
      ['source', 'level'],
      args => {
        const id = sourceId(args.source)
        const links = devices.routes[id] ?? []
        const router = new Router(() => {})
        router.routes = { [id]: links }
        router.test(true)
        router.tryInput(id, Number(args.level) / 100)
        const advance = (ms: number) => router.advanceControls(ms / 1000, devices.host!, controls.read)
        advance(Number(args.holdMs ?? 4000))
        const held = links.map(link => router.signal(link) * 100)
        if (args.releaseMs !== undefined) {
          router.tryInput('', 0)
          advance(Number(args.releaseMs))
        }
        return {
          source: id,
          outputs: links.map((link, i) => ({
            target: link.target,
            held: held[i],
            ...(args.releaseMs !== undefined && { released: router.signal(link) * 100 }),
          })),
        }
      },
      read,
    ),
    command(
      'edit_bindings',
      'Edit KEYBINDINGZ',
      'Apply one validated batch to the current revision. Set or remove a source/target pair, clear or move a source, or change gamepad filtering.',
      {
        revision: integer(0, Number.MAX_SAFE_INTEGER),
        edits: { type: 'array', minItems: 1, maxItems: batchLimit, items: change },
      },
      ['revision', 'edits'],
      args => {
        devices.editBindings(args.edits as unknown[], Number(args.revision))
        return summary()
      },
    ),
  ]
}

/** The desk and embedded clients share the same public controllers, sampler,
 * clock and score. There are no simulated clicks or DOM reads here. */
export function musicCommands(
  project: MusicProject,
  transport: MusicTransport,
  controls: MusicControllers,
  _mixer: MusicMixer,
  /** The windows by name. A `Desktop` lists its apps, a launcher the devices too. */
  desktop: {
    readonly apps: readonly { readonly id: string; readonly title: string }[]
    readonly active: string | undefined
    isOpen(id: string): boolean
    close(id: string): void
  },
  launch: (id: string) => unknown,
  history?: MusicHistory,
  documents?: MusicDocuments,
): AppCommand[] {
  const apps = () => {
    const active = desktop.active
    return desktop.apps.map(({ id, title }) => ({
      id,
      title,
      open: desktop.isOpen(id),
      active: active === id,
    }))
  }
  return [
    ...musicSongCommands(project, transport, history),
    ...(documents ? documentCommands(documents) : []),
    command(
      'find_apps',
      'Search windows and devices',
      'Find app and device IDs for set_app. Filter by name or open state without changing focus.',
      { ...paging, open: flag },
      [],
      ({ search = '', offset, open }) => {
        const term = String(search).toLowerCase()
        return pageOf(
          apps().filter(
            app =>
              (open === undefined || app.open === open) &&
              (app.id + ' ' + app.title).toLowerCase().includes(term),
          ),
          offset,
        )
      },
      { ...read, untrusted: true, script: false },
    ),
    command('list_apps', 'Inspect desktop', 'List music windows, IDs and current focus.', {}, [], apps, {
      readOnly: true,
      untrusted: true,
      script: false,
    }),
    command(
      'set_app',
      'Show or close a window',
      'Open, raise or close a named music window. A device opens where it plays, on the selected track first. For a device on no track the picker opens instead, and the song stays as it is.',
      { id: text, open: flag },
      ['id', 'open'],
      async ({ id, open }) => {
        const name = String(id)
        if (!desktop.apps.some(app => app.id === name)) throw Error('Unknown music app. Use list_apps.')
        if (open) await launch(name)
        else desktop.close(name)
        return { id, open: desktop.isOpen(name) }
      },
      { script: false },
    ),
    ...musicControllerCommands(controls),
  ]
}

/** Shared by an open desktop and the offline WaterfallMusic CLI. */
export function musicSongCommands(
  project: MusicProject,
  transport: MusicTransport,
  history?: MusicHistory,
): AppCommand[] {
  const { sequence, sampler } = project
  const padNumber = integer(1, 16, 'Sampler pad, numbered from one.')
  const status = () => {
    const { error: playbackError, ...clock } = transport.describe()
    return {
      ...clock,
      playbackError,
      length: sequence.length,
      signature: sequence.signature,
      bars: sequence.bars,
      chosenBars: sequence.chosenBars ?? null,
      key: sequence.key ?? null,
      songSteps: transport.songSteps,
      loopRange: transport.loopRange,
      pingPong: transport.pingPong,
      selectedChannel: selectedMidi(project),
      tracks: project.tracks,
      returns: project.returns,
      mainLevel: project.settings.audioLevel,
      ...(history && {
        history: { at: history.line.at, canUndo: history.canUndo, canRedo: history.canRedo },
      }),
      swing: project.settings.audioSwing,
      tuning: project.receiver.tuning,
      version: sequence.version,
    }
  }
  const row = (n: number) => ({
    track: n,
    ...sequence.track(n),
    effects: sequence.effects(n),
    playing: sequence.playingSlot(n),
    bank: sequence.patternBank(n),
    steps: sequence.steps(n),
    pattern: sequence.pattern(n),
  })
  const sources = ['A', 'B', 'C', 'D', 'SC']
  const inputs = () =>
    musicInputs.map(({ id, name }) => ({
      id,
      name,
      channel: project.channel(id),
      mode: id === 'Wf33' ? 'notes' : 'gate',
    }))
  return [
    command(
      'get_status',
      'Inspect transport',
      'Start here. Read the clock, key, time signature, bars, loop region, playback, tuning, tracks, returns, Main level and history cursor.',
      {},
      [],
      status,
      read,
    ),
    command(
      'script_reference',
      'List score commands',
      'Read WaterfallScript signatures for staged score edits and routing. Use help() for additional desk commands.',
      {},
      [],
      () => musicFunctions,
      read,
    ),
    command(
      'set_clock',
      'Set tempo and length',
      'Set BPM and optionally sixteenths per bar, beat unit, shared swing percent and song length in bars. Zero bars follows patterns and rolls.',
      {
        tempo: integer(30, 300),
        length: integer(1, 24),
        swing: integer(0, 50),
        unit: { type: 'integer', enum: [4, 8, 16] },
        bars: integer(0, 16),
      },
      ['tempo'],
      args => {
        project.batch(() => {
          sequence.clock(
            Number(args.tempo),
            Number(args.length ?? sequence.length),
            args.unit as BeatUnit | undefined,
          )
          if (args.bars !== undefined) sequence.setBars(Number(args.bars) || undefined)
          if (args.swing !== undefined) project.tune({ audioSwing: Number(args.swing) })
        })
        return status()
      },
    ),
    command(
      'transport',
      'Control playback',
      'Start, pause or stop the shared clock. Stop rewinds all tracks. Browser audio may require a user gesture.',
      { action: pick(['play', 'pause', 'stop']) },
      ['action'],
      async ({ action }, signal) => {
        if (action === 'play') {
          if (
            !transport.playing &&
            !transport.starting &&
            project.audio.state !== 'running' &&
            globalThis.navigator?.userActivation?.hasBeenActive === false
          )
            throw Error('Click the page once before starting sound.')
          await transport.play(signal)
          if (transport.error) throw Error(transport.error)
        } else if (action === 'pause') transport.pause()
        else transport.stop()
        return status()
      },
      { script: false },
    ),
    command(
      'cue',
      'Seek transport',
      'Cue the song in seconds.',
      { seconds: { type: 'number', minimum: 0 } },
      ['seconds'],
      ({ seconds }) => {
        if (Number(seconds) > transport.duration) throw Error('Choose a position inside the song.')
        transport.seek(Number(seconds))
        return status()
      },
    ),
    command(
      'repeat',
      'Set loop mode',
      'Enable or disable repeat on the main transport. Optionally reverse the interior sixteenths on the return trip.',
      { loop: flag, pingPong: flag },
      ['loop'],
      args => {
        if (args.pingPong !== undefined) transport.pingPong = Boolean(args.pingPong)
        transport.loop = Boolean(args.loop)
        return status()
      },
    ),
    command(
      'set_tuning',
      'Set reference A',
      'Tune the music project to reference A in Hz.',
      { hz: number(lowestA, highestA) },
      ['hz'],
      args => {
        project.receiver.tuneA(Number(args.hz))
        return status()
      },
    ),
    command(
      'get_track',
      'Inspect PX-24XXL',
      'Read a track, all 24 cells, both automation lanes, MIDI effects and output routing.',
      { track },
      ['track'],
      args => row(Number(args.track)),
      read,
    ),
    command(
      'set_track',
      'Route PX-24XXL',
      'Set output channel, track mute or solo, semitone transpose and velocity scaling in percent.',
      { track, channel, ...output, transpose: integer(-48, 48), velocityScale: integer(0, 200) },
      ['track'],
      ({ track, ...patch }) => {
        sequence.setTrack(Number(track), patch)
        return sequence.track(Number(track))
      },
    ),
    command(
      'set_step',
      'Edit PX-24XXL step',
      'Edit a step in the running pattern or a specific slot. Velocity zero is a rest. Bar sets repetition, Shift offsets its first pass and Time multiplies duration.',
      {
        track,
        slot: integer(0, 16),
        step: integer(1, 24),
        ...stepFields,
      },
      ['track', 'step'],
      ({ track, step, slot, ...patch }) => {
        const target = slot === undefined ? sequence.playingSlot(Number(track)) : Number(slot)
        sequence.setStep(Number(track), Number(step), patch, target)
        return sequence.steps(Number(track), target)[Number(step) - 1]
      },
    ),
    command(
      'launch_pattern',
      'Launch a PX-24XXL pattern',
      'Switch this source to a note pattern without changing its routing or automation.',
      { track, slot: integer(0, 16) },
      ['track', 'slot'],
      ({ track, slot }) => {
        sequence.launch(Number(track), Number(slot))
        return row(Number(track))
      },
    ),
    command(
      'set_pattern',
      'Set track clock',
      'Set automation power and clock division on a PX-24XXL track. Swing belongs to set_clock.',
      { track, on: flag, sync: flag, division: { type: 'integer', enum: divisions } },
      ['track'],
      ({ track, ...patch }) => {
        const n = Number(track)
        sequence.setPattern(n, { ...sequence.pattern(n), ...patch })
        return sequence.pattern(n)
      },
    ),
    command(
      'set_lane',
      'Edit automation lane',
      'Change the target key, range, glide, length, mute, layering or all 24 step percentages. Use a Studio key without @studio.',
      {
        track,
        lane: integer(1, 2),
        key: text,
        low: { type: 'number' },
        high: { type: 'number' },
        length: integer(1, 24),
        glide: number(0, 100),
        muted: flag,
        layered: flag,
        values: { type: 'array', minItems: 24, maxItems: 24, items: number(0, 100) },
      },
      ['track', 'lane'],
      ({ track, lane, ...patch }) => {
        const n = Number(track),
          p = sequence.pattern(n),
          item = p.lanes[Number(lane) - 1]!
        if (patch.key !== undefined && !target(parameter(patch.key)))
          throw Error('The setting cannot be sequenced.')
        Object.assign(item, patch)
        sequence.setPattern(n, p)
        return sequence.pattern(n).lanes[Number(lane) - 1]
      },
    ),
    command(
      'get_channels',
      'Inspect MIDI mixer',
      'Read all sixteen authored MIDI channels, including mute, solo, program, CC7, CC10 and CC11.',
      {},
      [],
      () => channelNumbers.map(n => ({ channel: n, ...sequence.channel(n, false) })),
      read,
    ),
    command(
      'set_channel',
      'Edit MIDI mixer',
      'Set MIDI volume, pan (64 center), expression, program or switches. The audio mixer remains separate.',
      { channel, ...output, volume: byte, pan: byte, expression: byte, program: byte },
      ['channel'],
      ({ channel, ...patch }) => {
        sequence.setChannel(Number(channel), patch)
        return sequence.channel(Number(channel), false)
      },
    ),
    command(
      'set_effects',
      'Edit MIDI effects',
      'Filter and transform MIDI before synthesis. Set the note window, gate, velocity curve, offset or bypass.',
      { track, bypass: flag, ...fx },
      ['track'],
      ({ track, ...patch }) => {
        sequence.setEffects(Number(track), patch)
        return sequence.effects(Number(track))
      },
    ),
    command(
      'get_inputs',
      'Inspect audio inputs',
      'List mixer bus IDs, MIDI channels, pitched receivers and note gates.',
      {},
      [],
      inputs,
      read,
    ),
    command(
      'set_input',
      'Route an audio strip',
      'Choose one MIDI receive channel for WF-33 or a gate. Zero disconnects the receiver.',
      { bus, channel: integer(0, 16) },
      ['bus', 'channel'],
      args => {
        project.receive(args.bus as InputId, Number(args.channel))
        return { bus: args.bus, channel: project.channel(args.bus as InputId) }
      },
    ),
    command(
      'get_modulation',
      'Inspect Studio modulation',
      'List connected Studio settings. For all sources, depths and ranges on one control, pass its find_dials key without the @studio. prefix.',
      { key: text, ...paging },
      [],
      ({ key, search = '', offset }) => {
        const s = project.settings
        const term = String(search).toLowerCase()
        const keys =
          key === undefined
            ? (Object.keys(s.routes).filter(
                k => identifiers.has(k) && k.toLowerCase().includes(term),
              ) as Parameter[])
            : [parameter(key)]
        const page = pageOf(keys, offset)
        return {
          ...page,
          items: page.items.map(key => ({
            key,
            ...routeDestination(key),
            sources: sources.map((source, index) => {
              const bit = 1 << index
              return {
                source,
                enabled: !!((s.routes[key] ?? 0) & bit),
                amount: s.routeAmounts[key]?.[bit] ?? 1,
                range: s.routeRanges[key]?.[bit] ?? null,
              }
            }),
          })),
        }
      },
      read,
    ),
    command(
      'modulate',
      'Connect modulation',
      'Route an LFO or SC to a key from get_modulation. Omit @studio. Depth is signed. Set range in destination units, or clearRange for ordinary depth. Disconnecting retains settings.',
      {
        key: text,
        source: pick(sources),
        enabled: flag,
        amount: number(-1, 1),
        clearRange: flag,
        range: {
          type: 'object',
          additionalProperties: false,
          required: ['min', 'max', 'scale', 'curve'],
          properties: {
            min: { type: 'number' },
            max: { type: 'number' },
            scale: number(0, 100),
            curve: number(0.1, 5),
            sourceMin: number(0, 100, 'SC only. Give both source endpoints.'),
            sourceMax: number(0, 100, 'SC only. Give both source endpoints.'),
          },
        },
      },
      ['key', 'source', 'enabled'],
      args => {
        const key = parameter(args.key)
        const bit = 1 << sources.indexOf(String(args.source))
        if (args.amount !== undefined || args.range || args.clearRange) {
          if (!args.enabled || (args.range && args.clearRange))
            throw Error('Enable the route and choose at most one of range or clearRange.')
          project.route({
            key,
            bit,
            amount: Number(args.amount ?? project.settings.routeAmounts[key]?.[bit] ?? 1),
            ...(args.range ? { range: args.range as RouteRange } : args.clearRange ? { range: null } : {}),
          })
        } else project.connect(key, bit, Boolean(args.enabled))
        return { key, mask: project.settings.routes[key] ?? 0 }
      },
    ),
    command(
      'pad_source',
      'Inspect a sampler pad',
      'Read pad settings. Captured audio stays in the current session.',
      { pad: padNumber },
      ['pad'],
      ({ pad }) => ({ settings: sampler.pad(Number(pad)) }),
      read,
    ),
    command(
      'sampler_bank',
      'Read sampler',
      'Read base note, channel, chromatic pad and trim settings for all sixteen pads. Audio and file names stay local.',
      {},
      [],
      () => sampler.describe(),
      read,
    ),
    command(
      'route_sampler',
      'Route sampler',
      'Set the MIDI input, first drum note and chromatic pad. Use keyPad zero for consecutive pad mode.',
      { channel: integer(0, 16), baseNote: integer(0, 112), keyPad: integer(0, 16) },
      [],
      args => {
        sampler.route(args)
        return sampler.routing
      },
    ),
    command(
      'edit_pad',
      'Edit sampler pad',
      'Trim by frame (exclusive end), set root, cents, level, gate and reverse on an already loaded pad.',
      {
        pad: integer(1, 16),
        start: integer(0, Number.MAX_SAFE_INTEGER),
        end: integer(1, Number.MAX_SAFE_INTEGER),
        root: byte,
        cents: integer(-2400, 2400),
        level: integer(0, 100),
        gate: flag,
        reverse: flag,
      },
      ['pad'],
      ({ pad, ...patch }) => {
        sampler.edit(Number(pad), patch)
        return sampler.pad(Number(pad))
      },
    ),
    command(
      'tracks',
      'List song tracks',
      'Read the MIDI channels and audio buses present in this song.',
      {},
      [],
      () => project.tracks,
      read,
    ),
    command(
      'add_track',
      'Add track',
      'Add one MIDI or audio track to the mixer.',
      { kind: pick(['midi', 'audio']) },
      ['kind'],
      ({ kind }) =>
        kind === 'midi' ? { channel: project.addMidiTrack() } : { bus: project.addAudioTrack() },
    ),
    command(
      'find_devices',
      'Search devices',
      'Find catalog keys by name, kind or tag, 24 at a time.',
      paging,
      [],
      ({ search = '', offset }) => {
        const q = String(search).toLowerCase()
        return pageOf(
          catalog()
            .filter(({ key, title, kind, tags }) =>
              [key, title, kind, ...tags].join(' ').toLowerCase().includes(q),
            )
            .map(({ key, title, kind }) => ({ key, title, kind })),
          offset,
        )
      },
      read,
    ),
    command(
      'devices',
      'List track devices',
      'Read the device chain on a MIDI channel in signal order.',
      { channel },
      ['channel'],
      ({ channel }) =>
        trackDevices(project, Number(channel)).map(({ uid, entry, bypassed }) => ({
          uid,
          key: entry.key,
          title: entry.title,
          bypassed,
        })),
      read,
    ),
    command(
      'add_device',
      'Add device',
      'Put a catalog device on a MIDI track. Song-wide devices move from their previous track.',
      { channel, key: text },
      ['channel', 'key'],
      ({ channel, key }) => ({ uid: addDevice(project, Number(channel), String(key)) }),
    ),
    command(
      'bypass_device',
      'Bypass device',
      'Set bypass on one device using its uid from devices().',
      { channel, uid: text, bypassed: flag },
      ['channel', 'uid', 'bypassed'],
      ({ channel, uid, bypassed }) => {
        const device = trackDevices(project, Number(channel)).find(item => item.uid === uid)
        if (!device || device.canBypass === false) throw Error('Choose a switchable device from devices().')
        device.setBypassed(Boolean(bypassed))
        return { uid, bypassed }
      },
    ),
    ...routesCommands(project),
    ...mixerCommands(project),
    ...devicesCommands(project),
    ...generatorsCommands(project),
    ...scoreCommands(project),
    ...samplerCommands(project),
    ...songCommands(project, transport, history),
  ]
}

export function musicAutomation(script: MusicScript) {
  return appAutomation({
    prefix: 'music',
    commands: script.commands,
    interpreter: local =>
      local ? script : new MusicScript(script.project, script.transport, script.commands),
  })
}
