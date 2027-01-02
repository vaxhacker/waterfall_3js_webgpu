import type { PlayerPort } from '@waterfallmusic/sdk/live-input'
import { pitches, typingKeys, PlayerKeys } from '@waterfallmusic/sdk/wf33-keys'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import {
  controls as parameters,
  lfoDials,
  channels,
  type Parameter,
} from '@waterfallsim/studio/scene/settings'
import {
  channelNumbers,
  midiFields,
  midiDials,
  type MidiDial,
  type StepSequence,
} from '@waterfallmusic/sdk/sequence'
export { StepSequence } from '@waterfallmusic/sdk/sequence'
import { withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import {
  hostTarget,
  route,
  type HostKey,
  type ControllerDial,
  type Routes,
} from '@waterfallsim/studio/controls/bindings'
import { Devices, type ControllerHost } from '@waterfallsim/studio/controls/devices'
import { copyPadRoutes, tuning } from '@waterfallsim/studio/controls/controllers/profiles'
import { sensePreferences } from '@waterfallsim/studio/controls/sense-types'
import { assignedRange } from '@waterfallsim/studio/scene/route-value'
import { connectControllers, inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import type { Factory } from '@waterfallsim/studio/controls/controllers/presets'
import type { mountClips } from '@waterfallmusic/sdk/clips'

// Internal print destinations share the clip deck, never its Duet windows.
export type MusicMixer = ReturnType<typeof mountClips>
/** What the transport of a desk can do beyond a mixer. */
export interface DeskTransport {
  /** Go on from where playback last stopped. */
  playOn(): void
  toggleLoop(): void
}
export type MusicWindow =
  | 'mixer'
  | 'bindings'
  | 'steps'
  | 'midi'
  | 'wf33'
  | 'agate'
  | 'sensor'
  | 'octopus'
  | 'lfo'
  | 'script'
  | 'documents'
  | 'midi-effects'
type Action = (port?: PlayerPort) => void
/** A MIDI input plays as its own port, a pad as its number, the keyboard as neither. */
const player = (port?: number, midi?: number): PlayerPort | undefined => (midi ? `midi:${midi}` : port)
const retiredCommands: readonly HostKey[] = ['@open.roll']

function adjust(id: HostKey, direction: '+' | '-') {
  return route(`${direction}${id}`, { mode: 'Adjust', amount: 65, attack: 40 })
}

function presets(playable = false): Factory[] {
  const performance: Routes = {
    'pad:b0': [route('@transport.playPause')],
    'pad:b1': [route('@transport.stop')],
    'pad:b2': [route('@midi1.mute')],
    'pad:b3': [route('@midi2.mute')],
    'pad:b4': [route('@midi1.solo')],
    'pad:b5': [route('@midi2.solo')],
    'pad:b8': [route('@open.steps')],
    'pad:b9': [route('@open.bindings')],
    'pad:b10': [route('@open.midi')],
    'pad:b11': [route('@open.wf33')],
    'pad:b12': [route('@open.mixer')],
    'pad:b14': [route('@transport.back')],
    'pad:b15': [route('@transport.forward')],
    'pad:b6': [route('-@midi1.volume', { amount: 100, release: 160 })],
    'pad:b7': [route('-@midi2.volume', { amount: 100, release: 160 })],
  }
  for (const [track, axis] of [
    [1, 0],
    [2, 2],
  ] as const) {
    for (const sign of ['+', '-'] as const) {
      performance[`pad:a${axis}${sign}`] = [adjust(`@midi${track}.pan`, sign)]
      performance[`pad:a${axis + 1}${sign}`] = [adjust(`@midi${track}.volume`, sign === '-' ? '+' : '-')]
    }
  }
  function program(
    title: string,
    tip: string,
    routes: Routes,
    sense = sensePreferences({ touch: 'Off' }),
  ): Factory {
    return {
      group: 'WaterfallMusic',
      title,
      tip,
      routes: copyPadRoutes(routes),
      zone: 0.16,
      tune: tuning(),
      sense,
      edited: false,
    }
  }
  const notes = (...values: number[]) => values.map(note => route(`note:${note}`, { shape: 'Gate' }))
  const shifts: Routes = {
    'pad:b4': [route('@keys.lower')],
    'pad:b5': [route('@keys.higher')],
    'pad:b8': [route('@keys.off')],
    'pad:b9': [route('@open.bindings')],
  }
  const bend = () => sensePreferences({ touch: 'Off', motion: true, noteMotion: 'Bend' })
  const instruments = playable
    ? [
        program(
          'Play notes',
          'Face buttons and D-pad play C to C. LB / RB shift octaves. LT / RT hold chords.',
          {
            'pad:b0': notes(60),
            'pad:b1': notes(62),
            'pad:b2': notes(64),
            'pad:b3': notes(65),
            'pad:b14': notes(67),
            'pad:b13': notes(69),
            'pad:b12': notes(71),
            'pad:b15': notes(72),
            'pad:b6': notes(48, 52, 55),
            'pad:b7': notes(43, 47, 50),
            ...shifts,
          },
          bend(),
        ),
        program(
          'Bass and chords',
          'Face buttons play chords. D-pad plays bass. LB / RB shift octaves.',
          {
            'pad:b0': notes(48, 52, 55),
            'pad:b1': notes(50, 53, 57),
            'pad:b2': notes(53, 57, 60),
            'pad:b3': notes(55, 59, 62),
            'pad:b14': notes(36),
            'pad:b13': notes(38),
            'pad:b12': notes(41),
            'pad:b15': notes(43),
            'pad:b6': notes(45),
            'pad:b7': notes(47),
            ...shifts,
          },
          bend(),
        ),
      ]
    : []
  return [
    ...instruments,
    program(
      'Two hands',
      'Sticks mix MIDI channels 1 and 2. LT and RT dip each channel. A plays, B stops.',
      performance,
    ),
    program('Crossfade', 'Push a trigger to bring one channel up and the other down. Release to return.', {
      ...performance,
      'pad:b6': [route('+@midi1.volume', { amount: 45 }), route('-@midi2.volume', { amount: 100 })],
      'pad:b7': [route('-@midi1.volume', { amount: 100 }), route('+@midi2.volume', { amount: 45 })],
    }),
  ]
}

const banks = new Set(channels.flatMap(letter => Object.keys(lfoDials).map(name => name + letter)))
const absent = (key: string) =>
  Object.hasOwn(withoutSceneEffects, key) ||
  (!key.startsWith('audio') && !key.startsWith('chain') && key !== 'octopusInput' && !banks.has(key))
/** Controls of WaterfallSim that do nothing in a song: its picture and its scene
 * effects. The pickers that both programs share leave them out here. */
export const absentParameters: readonly string[] = Object.freeze(Object.keys(parameters).filter(absent))
/** The interpreter and controller surface share one catalog of validated settings. */
export const musicParameters = Object.freeze(
  (Object.keys(parameters) as Parameter[]).filter(key => {
    if (absent(key)) return false
    const [title, min, max, step] = parameters[key]
    return !!title && min < max && step > 0 && /^[a-z0-9]+$/i.test(key)
  }),
)

/** The two keys of Live that Studio has no saved name for, so they cannot be
 * mapped: Shift+Space goes on from the last stop and Home goes to the start.
 * They stay with a field that takes text or uses the key itself. */
function fixedKey(event: KeyboardEvent): HostKey | undefined {
  if (event.ctrlKey || event.metaKey || event.altKey) return
  const on = event.key === ' ' && event.shiftKey
  if (!on && (event.key !== 'Home' || event.shiftKey)) return
  const path = event.composedPath().filter(node => node instanceof HTMLElement)
  const [field] = path
  if (path.some(node => node.isContentEditable || node.matches('dialog[open], [popover]'))) return
  if (field?.matches('textarea, select, summary')) return
  if (field instanceof HTMLInputElement && (!on || field.type !== 'range')) return
  // A slider, a list and a row of tabs go to their own start with Home.
  if (
    !on &&
    path.some(node =>
      node.matches('[role=slider], [role=listbox], [role=menu], [role=tablist], [role=grid], [role=tree]'),
    )
  )
    return
  return on ? '@transport.playOn' : '@transport.start'
}

/** A host can supply its own mixer and window commands. No DOM traversal,
 * browser event synthesis or access to a simulator instance is needed. */
export function createMusicControllers<App extends string = MusicWindow>(
  mix: MusicMixer & Partial<DeskTransport>,
  open: (id: MusicWindow | App) => void,
  song?: StepSequence,
  project?: MusicProject,
  apps: readonly { id: App; title: string }[] = [],
  transportActive: () => boolean = () => true,
) {
  const keys = song && project ? new PlayerKeys(project) : undefined
  const commands: Record<HostKey, string> = {}
  const dials: Record<HostKey, ControllerDial> = {}
  const actions = new Map<HostKey, Action>()
  const add = (key: HostKey, title: string, action: Action) => {
    commands[key] = title
    actions.set(key, action)
  }
  add('@transport.playPause', 'Play / pause', () => mix.togglePlayback())
  if (mix.playOn) add('@transport.playOn', 'Play from the last stop', () => mix.playOn!())
  if (mix.toggleLoop) add('@transport.loop', 'Loop on / off', () => mix.toggleLoop!())
  add('@transport.stop', 'Stop and rewind', () => mix.stop())
  add('@transport.start', 'Go to the start', () => mix.seek(0))
  add('@transport.back', 'Cue one second earlier', () => mix.seek(mix.position - 1))
  add('@transport.forward', 'Cue one second later', () => mix.seek(mix.position + 1))
  for (const name of ['mixer', 'bindings'] as const)
    add(`@open.${name}`, 'Open ' + { mixer: 'Audio Mixer', bindings: 'KEYBINDINGZ' }[name], () => open(name))
  for (const { id, title } of apps) {
    if (!/^[a-z][a-z0-9-]*$/i.test(id)) throw RangeError('Invalid application ID')
    if (retiredCommands.includes(`@open.${id}`)) continue
    add(`@open.${id}`, 'Open ' + title, () => open(id))
  }
  if (keys) {
    add('@keys.lower', 'Play notes · octave down', port => keys.shift(-1, port))
    add('@keys.higher', 'Play notes · octave up', port => keys.shift(1, port))
    add('@keys.off', 'Play notes · notes off', port => keys.release(port))
  }
  const midi = new Map<HostKey, { channel: number; field: MidiDial }>()
  // A mapped key or stick works the tracks on the desk. It never adds one.
  // A host that calls invoke or set names its channel on purpose, so it can.
  const onDesk = (id: HostKey) => {
    const channel = /^@midi(\d+)\./.exec(id)?.[1]
    return !song || !channel || song.hasTrack(Number(channel))
  }
  const onTracks = (values: ReadonlyMap<HostKey, number>) =>
    values.size ? new Map([...values].filter(([id]) => onDesk(id))) : values
  if (song) {
    for (const name of [
      'steps',
      'midi',
      'wf33',
      'agate',
      'sensor',
      'octopus',
      'lfo',
      'script',
      'documents',
      'midi-effects',
    ] as const)
      add(
        `@open.${name}`,
        'Open ' +
          {
            steps: 'PX-24XXL',
            midi: 'MIDI Mixer',
            wf33: 'WF-33',
            agate: 'Agate',
            sensor: 'Sens0R',
            octopus: 'Octopus',
            lfo: 'LFO Studio',
            script: 'WaterfallScript',
            documents: 'Song Files',
            'midi-effects': 'MIDI Effects',
          }[name],
        () => open(name),
      )
    for (const channel of channelNumbers) {
      const label = 'MIDI ' + channel + ' · '
      for (const field of midiFields) {
        const key = `@midi${channel}.${field}` as const
        midi.set(key, { channel, field })
        dials[key] = { title: label + midiDials[field][0], min: 0, max: 127, step: 1, unit: '' }
      }
      for (const field of ['mute', 'solo'] as const)
        add(`@midi${channel}.${field}`, label + field, () =>
          song.setChannel(channel, { [field]: !song.channel(channel)[field] }),
        )
    }
  }
  const desk = new Map<HostKey, Parameter>()
  if (project) {
    for (const key of musicParameters) {
      const [title, , end, step, unit] = parameters[key],
        [min, max] = assignedRange(key)
      const id = `@studio.${key}` as const
      desk.set(id, key)
      dials[id] = {
        title: 'Studio · ' + title,
        min,
        max,
        step,
        unit,
        ...(end > max && { end }),
        ...(key === 'audioTempo' ? { min: 30, max: 300 } : {}),
      }
    }
  }
  function read(id: HostKey) {
    const key = desk.get(id)
    if (key && project) return project.settings[key]
    const part = midi.get(id)
    if (part && song) return song.channel(part.channel, false)[part.field]
    throw Error('Unknown music dial: ' + id)
  }
  function apply(changes: ReadonlyMap<HostKey, number>, offsets: ReadonlyMap<HostKey, number>) {
    if (song) {
      for (const [id, value] of changes) {
        const part = midi.get(id)
        if (part) song.setChannel(part.channel, { [part.field]: value })
      }
      const held = []
      for (const [id, amount] of offsets) {
        const part = midi.get(id)
        if (part && onDesk(id))
          held.push({ ...part, value: Math.max(0, Math.min(127, Math.round(read(id) + 127 * amount))) })
      }
      song.hold(held)
    }
    if (project) {
      const edits: Partial<Record<Parameter, number>> = {}
      const holds: Partial<Record<Parameter, number>> = {}
      for (const [id, x] of changes) {
        const key = desk.get(id)
        if (key) edits[key] = x
      }
      if (Object.keys(edits).length) project.tune(edits)
      for (const [id, amount] of offsets) {
        const key = desk.get(id)
        if (!key) continue
        const { min, max, step, end = max } = dials[id]!
        const from = read(id),
          next = from + (max - min) * amount
        const value = +(min + Math.round((next - min) / step) * step).toFixed(8)
        holds[key] = Math.max(min, Math.min(from > max ? end : max, value))
      }
      project.hold(holds)
    }
  }

  let impact = 0
  let lastBeat = -1
  function invoke(id: HostKey, port?: PlayerPort) {
    const action = actions.get(id)
    if (!action) throw Error('Unknown music command: ' + id)
    action(port)
    impact = 0.55
  }
  // A host without a score has no MIDI faders. Filter only the factory
  // layouts. A saved layout must survive reopening on the full desk.
  const available = (routes: Routes): Routes =>
    Object.fromEntries(
      Object.entries(routes).filter(([, links]) =>
        links.every(link => hostTarget(link.target, { commands, dials, ...(keys && { notes: pitches }) })),
      ),
    )
  const layouts = song
    ? presets(!!keys)
    : presets()
        .slice(0, 1)
        .map(p => ({
          ...p,
          title: 'Transport',
          tip: 'A plays, B stops. D-pad left and right move the cursor. Up opens the Mixer.',
        }))
  const factory = layouts.map(p => ({ ...p, routes: available(p.routes) }))
  const piano: Routes = {}
  if (keys) {
    for (const [i, key] of [...typingKeys].entries()) piano['key:' + key] = [route(`note:${60 + i}`)]
    piano['key:z'] = [route('@keys.lower')]
    piano['key:x'] = [route('@keys.higher')]
  }
  const host: ControllerHost = {
    namespace: 'waterfallmusic',
    retiredCommands: [
      ...retiredCommands,
      '@open.sampler',
      '@open.constellation-rainradarbox',
      '@open.constellation-junglegymbox',
      '@open.constellation-darwin',
      '@open.constellation-eightings',
      '@open.constellation-foldwater',
    ],
    explorerShortcuts: !!commands['@open.explorer'],
    haptics: false,
    commands,
    dials,
    ...(keys && {
      notes: pitches,
      playNote: (target, velocity, port, midi) => keys.press(target, velocity, player(port, midi)),
      stopNotes: keys.stop,
      expression: keys.expression,
    }),
    perPad: target => target.startsWith('@keys.'),
    invoke(id, port, midi) {
      if (id.startsWith('@transport.') && !transportActive()) return
      if (onDesk(id)) invoke(id, player(port, midi))
    },
    read,
    apply: (changes, offsets) => apply(onTracks(changes), onTracks(offsets)),
    presets: factory,
    defaults: available({
      ...factory[0]!.routes,
      'key: ': [route('@transport.playPause')],
      'key:s': [route('@transport.stop')],
      // As in Live, where the loop is Ctrl+L. The browser keeps that one.
      'key:l': [route('@transport.loop')],
      'key:k': [route('@open.bindings')],
      'key:n': [route('@open.explorer')],
      'key:m': [route('@open.mixer')],
      'key:1': [route('@midi1.mute')],
      'key:2': [route('@midi2.mute')],
    }),
    get motionHint() {
      const port = devices.ports.motionPort
      if (keys?.target(port) === 'preview')
        return 'Preview supports Bend and Tone. Pan and touch need a track.'
      const channel = keys?.channel(port)
      return channel
        ? `MIDI ${channel} · Slide horizontally for pan and vertically for volume.`
        : 'Pan and touch need a MIDI track.'
    },
    motion(input, sense, offsets, port = devices.ports.motionPort) {
      if (!song) return
      if (port === undefined && devices.ports.motionPads.length > 1) return
      const channel = keys ? keys.channel(port) : 1
      if (!channel || !song.hasTrack(channel)) return
      const prefix = `@midi${channel}.` as const
      if (sense.motion && (!sense.noteMotion || sense.noteMotion === 'Pan') && Math.abs(input.bank) > 2)
        offsets.set(`${prefix}pan`, Math.max(-0.5, Math.min(0.5, (input.bank * sense.sensitivity) / 12000)))
      if (sense.touch === 'Effects' && input.touch) {
        offsets.set(`${prefix}pan`, input.touch.x - 0.5)
        offsets.set(`${prefix}volume`, 0.5 - input.touch.y)
      }
    },
    feedback(sense) {
      const beat = mix.playing ? Math.floor((mix.position * (song?.tempo ?? 120)) / 60) : -1
      const pulse = beat >= 0 && lastBeat !== beat
      lastBeat = beat
      const strength = impact
      impact = 0
      return {
        left: 0,
        right: 0,
        strong: strength,
        impact: strength,
        beat: Number(pulse),
        ...(sense.lights && { light: mix.playing ? [35, 220, 145] : [38, 104, 176] }),
      }
    },
  }
  function checkDial(id: HostKey, x: number) {
    const dial = dials[id]
    if (!Object.hasOwn(dials, id) || !dial) throw RangeError('Unknown dial')
    // Whatever `read` returns can be set again, also past the travel of a knob.
    const { min, step, end: max = dial.max } = dial
    if (
      !Number.isFinite(x) ||
      x < min ||
      x > max ||
      Math.abs((x - min) / step - Math.round((x - min) / step)) > 1e-6
    )
      throw RangeError('Value outside dial range or step')
  }
  const devices: Devices = new Devices(host)
  devices.restore()
  keys?.watch(devices.ports)
  // Restoring a profile never fills in missing shortcuts. The player can
  // explicitly add just the unused keys without resetting a custom layout.
  const freeKeys = () => Object.keys(piano).filter(id => !devices.routes[id])
  return {
    devices,
    keys,
    freeKeys,
    mapKeys() {
      const edits = freeKeys().map(source => ({ action: 'set', source, target: piano[source]![0]!.target }))
      if (edits.length) devices.editBindings(edits)
    },
    invoke,
    read,
    describe: () => ({
      ...devices.describe(),
      transport: { playing: mix.playing, position: mix.position, duration: mix.duration },
    }),
    setMany(changes: ReadonlyMap<HostKey, number>) {
      // Validate the whole bank before touching any fader. A batch cannot
      // allocate a missing track half way through an edit.
      for (const [id, value] of changes) {
        checkDial(id, value)
        if (!onDesk(id)) throw Error('Add the MIDI track before editing its faders.')
      }
      // Publish the studio patch first. Studio also checks interdependent
      // settings. All MIDI destinations and values are known good by now.
      const edit = () => {
        const patch: Partial<Record<Parameter, number>> = {}
        for (const [id, value] of changes) {
          const key = desk.get(id)
          if (key) patch[key] = value
        }
        if (Object.keys(patch).length) project!.tune(patch)
        for (const [id, value] of changes) {
          const part = midi.get(id)
          if (part) song!.setChannel(part.channel, { [part.field]: value })
        }
      }
      if (project) project.batch(edit)
      else edit()
    },
    set(id: HostKey, x: number) {
      checkDial(id, x)
      apply(new Map([[id, x]]), new Map())
    },
    connect(options?: Parameters<typeof connectControllers>[1]) {
      const disconnect = connectControllers(devices, options)
      const press = (event: KeyboardEvent, command: HostKey | undefined) => {
        if (!command || devices.learn || devices.testing) return
        if (options?.modal?.() || options?.popup?.()) return
        if (!actions.has(command) || options?.blocked?.()) {
          // The mapped Space key ignores Shift. A rejected resume must not toggle playback.
          if (command === '@transport.playOn') event.preventDefault()
          return
        }
        event.preventDefault()
        // A held key would stop what it has just started.
        if (!event.repeat) host.invoke(command)
      }
      // Space presses a focused button, so Shift+Space has to come first.
      const forget = inputDispatcher.register('preview', event => {
        if (event.key === ' ') press(event, fixedKey(event))
      })
      // Many controls and the title of a window have a Home of their own. It
      // reaches the page only when none of them took it.
      const home = (event: KeyboardEvent) => {
        if (event.key === 'Home' && !event.defaultPrevented) press(event, fixedKey(event))
      }
      window.addEventListener('keydown', home)
      return () => {
        window.removeEventListener('keydown', home)
        forget()
        disconnect()
      }
    },
  }
}
export type MusicControllers = ReturnType<typeof createMusicControllers>
