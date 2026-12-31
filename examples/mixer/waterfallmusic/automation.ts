import { appAutomation, command, type AppCommand } from '@waterfallsim/sdk/automation'
import { type HostKey, shapes } from '@waterfallsim/studio/controls/bindings'
import { batchLimit } from '@waterfallsim/studio/controls/profiles'
import { lowestA, highestA } from '@waterfallsim/studio/scene/concert-pitch'
import { musicInputs, type InputId } from '@waterfallmusic/sdk/gates'
import { divisions, target } from '@waterfallsim/studio/scene/px24'
import type { Parameter } from '@waterfallsim/studio/scene/settings'
import { musicParameters, type MusicControllers, type MusicMixer } from '@waterfallmusic/sdk/controllers'
import { midiEffectFields } from '@waterfallmusic/sdk/midi-effects'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicHistory } from '@waterfallmusic/sdk/history'
import { catalog, addDevice, trackDevices } from '@waterfallmusic/sdk/track-devices'
import { MusicScript, musicFunctions } from '@waterfallmusic/sdk/script'
import { channelNumbers } from '@waterfallmusic/sdk/sequence'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

const number = (minimum: number, maximum: number, description = '') => ({
  type: 'number',
  minimum,
  maximum,
  description,
})
const integer = (min: number, max: number, description = '') => ({
  ...number(min, max, description),
  type: 'integer',
})
const text = { type: 'string', minLength: 1, maxLength: 160 }
const flag = { type: 'boolean' }
const pick = (values: readonly string[]) => ({ type: 'string', enum: values })
const read = { readOnly: true }
const track = integer(1, 16, 'One-based source index in the saved song.')
const channel = integer(1, 16, 'MIDI channel, numbered from one.')
const byte = integer(0, 127)
const bus = pick(musicInputs.map(b => b.id))
const paging = { search: { type: 'string', maxLength: 100 }, offset: integer(0, 100000) }
const identifiers = new Set<string>(musicParameters)
const fx = Object.fromEntries(
  Object.entries(midiEffectFields).map(([key, item]) => [key, integer(item.min, item.max, item.tip)]),
)
const output = { mute: flag, solo: flag }
const parameter = (value: unknown) => {
  if (!identifiers.has(String(value))) throw Error('Choose a Studio setting from find_dials.')
  return value as Parameter
}
function pageOf<T>(all: T[], offset: unknown) {
  const start = Number(offset ?? 0)
  return { count: all.length, offset: start, items: all.slice(start, start + 24) }
}

export function musicControllerCommands(controls: MusicControllers): AppCommand[] {
  const { devices } = controls
  const { dials, commands } = devices.host!
  const keys = Object.keys(dials) as HostKey[]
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
      target: { ...text, description: 'Command ID or signed dial ID such as +@midi1.volume.' },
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
        return { ...result, items: result.items.map(id => ({ id, ...dials[id], value: controls.read(id) })) }
      },
      read,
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
      'Find controller targets for transport, apps and switches. Use offset for the next page.',
      paging,
      [],
      ({ search = '', offset }) =>
        pageOf(
          Object.entries(commands)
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
): AppCommand[] {
  const apps = () =>
    desktop.apps.map(({ id, title }) => ({
      id,
      title,
      open: desktop.isOpen(id),
      active: desktop.active === id,
    }))
  return [
    ...musicSongCommands(project, transport, history),
    command('list_apps', 'Inspect desktop', 'List music windows, IDs and current focus.', {}, [], apps, {
      readOnly: true,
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
      midiOutput: transport.midi.describe(),
      length: sequence.length,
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
      'Read clock, play state, cue position, active step, length, looping, reference pitch and armed MIDI sends. Hardware identities are omitted.',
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
      'Set BPM and optionally the loop length in sixteenths and shared swing percent.',
      { tempo: integer(30, 300), length: integer(1, 24), swing: integer(0, 50) },
      ['tempo'],
      args => {
        project.batch(() => {
          sequence.clock(Number(args.tempo), Number(args.length ?? sequence.length))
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
      async ({ action }) => {
        if (action === 'play') await transport.play()
        else if (action === 'pause') transport.pause()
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
      'Enable or disable repeat on the main transport.',
      { loop: flag },
      ['loop'],
      args => {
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
        note: byte,
        velocity: byte,
        gate: integer(1, 100),
        bar: integer(1, 16),
        shift: integer(0, 16),
        delayMs: integer(0, 499),
        releaseVelocity: integer(-1, 127),
        time: integer(1, 31),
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
      'Choose one MIDI receive channel. Zero disconnects a gate. WF-33 always receives a channel.',
      { bus, channel: integer(0, 16) },
      ['bus', 'channel'],
      args => {
        project.receive(args.bus as InputId, Number(args.channel))
        return { bus: args.bus, channel: project.channel(args.bus as InputId) }
      },
    ),
    command(
      'modulate',
      'Connect modulation',
      'Route A, B, C, D or SC to a Studio key from find_dials. Omit the @studio. prefix.',
      { key: text, source: pick(['A', 'B', 'C', 'D', 'SC']), enabled: flag },
      ['key', 'source', 'enabled'],
      args => {
        const key = parameter(args.key),
          bit = 1 << ['A', 'B', 'C', 'D', 'SC'].indexOf(String(args.source))
        project.connect(key, bit, Boolean(args.enabled))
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
      ({ channel, key }) => {
        try {
          return { uid: addDevice(project, Number(channel), String(key)) }
        } catch (error) {
          // WaterfallScript reserves RangeError for excessive nesting.
          if (error instanceof RangeError) throw Error(error.message, { cause: error })
          throw error
        }
      },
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
    ...(history
      ? [
          command('undo', 'Undo song edit', 'Undo the last edit in the shared song history.', {}, [], () => {
            if (!history.undo()) throw Error('Nothing to undo.')
            return true
          }),
          command('redo', 'Redo song edit', 'Redo the next edit in the shared song history.', {}, [], () => {
            if (!history.redo()) throw Error('Nothing to redo.')
            return true
          }),
        ]
      : []),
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
