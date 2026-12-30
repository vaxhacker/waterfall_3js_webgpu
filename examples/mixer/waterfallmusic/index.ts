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
import { route, type HostKey, type ControllerDial, type Routes } from '@waterfallsim/studio/controls/bindings'
import { Devices, type ControllerHost } from '@waterfallsim/studio/controls/devices'
import { copyPadRoutes, tuning } from '@waterfallsim/studio/controls/controllers/profiles'
import { sensePreferences } from '@waterfallsim/studio/controls/sense-types'
import { connectControllers } from '@waterfallsim/studio/controls/input-dispatcher'
import type { Factory } from '@waterfallsim/studio/controls/controllers/presets'
import { eqPresets } from '@waterfallsim/sdk/audio/eq'
import type { mountClips, Strip } from '@waterfallmusic/sdk/clips'

export type MusicMixer = ReturnType<typeof mountClips>
export type MusicWindow =
  | 'mixer'
  | 'eq'
  | 'history'
  | 'bindings'
  | 'steps'
  | 'midi'
  | 'wf33'
  | 'notes'
  | 'agate'
  | 'octopus'
  | 'lfo'
  | 'clips'
  | 'script'
  | 'documents'
  | 'sampler'
  | 'midi-effects'
type Action = () => void
type Field = keyof MusicMixer['controls']
type Track = 0 | 1
interface Slot {
  track: Track
  field: Field
  dial: ControllerDial
}

function adjust(id: HostKey, direction: '+' | '-') {
  return route(`${direction}${id}`, { mode: 'Adjust', amount: 65, attack: 40 })
}

function presets(): Factory[] {
  const performance: Routes = {
    'pad:b0': [route('@transport.playPause')],
    'pad:b1': [route('@transport.stop')],
    'pad:b2': [route('@track1.mute')],
    'pad:b3': [route('@track2.mute')],
    'pad:b4': [route('@track1.solo')],
    'pad:b5': [route('@track2.solo')],
    'pad:b8': [route('@open.history')],
    'pad:b9': [route('@open.bindings')],
    'pad:b10': [route('@track1.bypass')],
    'pad:b11': [route('@track2.bypass')],
    'pad:b12': [route('@open.mixer')],
    'pad:b13': [route('@open.eq')],
    'pad:b14': [route('@transport.back')],
    'pad:b15': [route('@transport.forward')],
    'pad:b6': [route('-@track1.level', { amount: 100, release: 160 })],
    'pad:b7': [route('-@track2.level', { amount: 100, release: 160 })],
  }
  for (const [track, axis] of [
    [1, 0],
    [2, 2],
  ] as const) {
    for (const sign of ['+', '-'] as const) {
      performance[`pad:a${axis}${sign}`] = [adjust(`@track${track}.pan`, sign)]
      performance[`pad:a${axis + 1}${sign}`] = [adjust(`@track${track}.level`, sign === '-' ? '+' : '-')]
    }
  }
  function program(title: string, tip: string, routes: Routes): Factory {
    return {
      group: 'WaterfallMusic',
      title,
      tip,
      routes: copyPadRoutes(routes),
      zone: 0.16,
      tune: tuning(),
      sense: sensePreferences({ touch: 'Off' }),
      edited: false,
    }
  }
  return [
    program(
      'Two hands',
      'Sticks mix tracks 1 and 2. LT and RT dip each track. A plays, B stops.',
      performance,
    ),
    program('Crossfade', 'Push a trigger to bring one track up and the other down. Release to return.', {
      ...performance,
      'pad:b6': [route('+@track1.level', { amount: 45 }), route('-@track2.level', { amount: 100 })],
      'pad:b7': [route('-@track1.level', { amount: 100 }), route('+@track2.level', { amount: 45 })],
    }),
    program('Equalizers', 'LT and RT sweep the low cuts. Shoulder buttons open each equalizer.', {
      ...performance,
      'pad:b4': [route('@track1.eq')],
      'pad:b5': [route('@track2.eq')],
      'pad:b6': [route('+@track1.audioEqLowCut', { amount: 45, attack: 120, release: 320, shape: 'Late' })],
      'pad:b7': [route('+@track2.audioEqLowCut', { amount: 45, attack: 120, release: 320, shape: 'Late' })],
    }),
  ]
}

function put(patch: Partial<Strip>, field: Field, value: number, base: Strip) {
  if (field === 'pan' || field === 'level') patch[field] = value
  else {
    patch.eq ??= { ...base.eq }
    patch.eq[field] = value
  }
}

function value(strip: Strip, field: Field) {
  return field === 'pan' || field === 'level' ? strip[field] : strip.eq[field]
}

/** The interpreter and controller surface share one catalog of validated settings. */
const banks = new Set(channels.flatMap(letter => Object.keys(lfoDials).map(name => name + letter)))
export const musicParameters = Object.freeze(
  (Object.keys(parameters) as Parameter[]).filter(key => {
    if (!key.startsWith('audio') && !key.startsWith('chain') && key !== 'octopusInput' && !banks.has(key))
      return false
    const [title, min, max, step] = parameters[key]
    return !!title && min < max && step > 0 && /^[a-z0-9]+$/i.test(key)
  }),
)

/** A host can supply its own mixer and window commands. No DOM traversal,
 * browser event synthesis or access to a simulator instance is needed. */
export function createMusicControllers<App extends string = MusicWindow>(
  mix: MusicMixer,
  open: (id: MusicWindow | App) => void,
  song?: StepSequence,
  project?: MusicProject,
  apps: readonly { id: App; title: string }[] = [],
  transportActive: () => boolean = () => true,
) {
  const commands: Record<HostKey, string> = {}
  const dials: Record<HostKey, ControllerDial> = {}
  const actions = new Map<HostKey, Action>()
  const slots = new Map<HostKey, Slot>()
  const add = (key: HostKey, title: string, action: Action) => {
    commands[key] = title
    actions.set(key, action)
  }
  add('@transport.playPause', 'Play / pause', () => mix.togglePlayback())
  add('@transport.stop', 'Stop and rewind', () => mix.stop())
  add('@transport.back', 'Cue one second earlier', () => mix.seek(mix.position - 1))
  add('@transport.forward', 'Cue one second later', () => mix.seek(mix.position + 1))
  for (const name of ['mixer', 'eq', 'history', 'bindings'] as const)
    add(
      `@open.${name}`,
      'Open ' + { mixer: 'Mixer', eq: 'Equalizer', history: 'History', bindings: 'KEYBINDINGZ' }[name],
      () => open(name),
    )
  for (const { id, title } of apps) {
    if (!/^[a-z][a-z0-9-]*$/i.test(id)) throw RangeError('Invalid application ID')
    add(`@open.${id}`, 'Open ' + title, () => open(id))
  }
  const midi = new Map<HostKey, { channel: number; field: MidiDial }>()
  if (song) {
    for (const name of [
      'steps',
      'midi',
      'wf33',
      'notes',
      'agate',
      'octopus',
      'lfo',
      'clips',
      'script',
      'documents',
      'sampler',
      'midi-effects',
    ] as const)
      add(
        `@open.${name}`,
        'Open ' +
          {
            steps: 'PX-24XXL',
            midi: 'MIDI Mixer',
            wf33: 'WF-33',
            notes: 'MIDI Monitor',
            agate: 'Agate',
            octopus: 'Octopus',
            lfo: 'LFO Studio',
            clips: 'Clips',
            script: 'WaterfallScript',
            documents: 'Song Files',
            sampler: 'Sampler',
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
  const eq = eqPresets('audio')
  for (const track of [0, 1] as const) {
    const strip = mix.tracks[track]
    const prefix = `@track${track + 1}.` as const
    const label = `Track ${track + 1} · `
    add(`${prefix}mute`, label + 'Mute', () => strip.toggle('muted'))
    add(`${prefix}solo`, label + 'Solo', () => strip.toggle('solo'))
    add(`${prefix}bypass`, label + 'Bypass EQ', () => strip.toggle('bypass'))
    add(`${prefix}undo`, label + 'Undo', () => strip.undo())
    add(`${prefix}redo`, label + 'Redo', () => strip.redo())
    add(`${prefix}eq`, label + 'Open equalizer', () => {
      mix.select(track)
      open('eq')
    })
    for (const [i, preset] of eq.entries())
      add(`${prefix}preset.${i}`, label + preset.name, () => strip.setPreset(i))
    for (const field of Object.keys(mix.controls) as Field[]) {
      const [name, min, max, step, unit] = mix.controls[field]
      const dial = { title: label + name.replace('Output EQ · ', ''), min, max, step, unit }
      const id = `${prefix}${field}` as const
      dials[id] = dial
      slots.set(id, { track, field, dial })
    }
  }
  const desk = new Map<HostKey, Parameter>()
  if (project) {
    for (const key of musicParameters) {
      const [title, min, max, step, unit] = parameters[key]
      const id = `@studio.${key}` as const
      desk.set(id, key)
      dials[id] = {
        title: 'Studio · ' + title,
        min,
        max,
        step,
        unit,
        ...(key === 'audioTempo' ? { min: 30, max: 300 } : {}),
      }
    }
  }
  function slot(id: HostKey) {
    const entry = slots.get(id)
    if (!entry) throw Error('Unknown music dial: ' + id)
    return entry
  }
  function read(id: HostKey) {
    const key = desk.get(id)
    if (key && project) return project.settings[key]
    const part = midi.get(id)
    if (part && song) return song.channel(part.channel, false)[part.field]
    const { track, field } = slot(id)
    return value(mix.tracks[track].state, field)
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
        if (part)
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
        const { min, max, step } = dials[id]!
        const next = read(id) + (max - min) * amount
        const value = +(min + Math.round((next - min) / step) * step).toFixed(8)
        holds[key] = Math.max(min, Math.min(max, value))
      }
      project.hold(holds)
    }
    let refresh = false
    for (const track of [0, 1] as const) {
      const strip = mix.tracks[track]
      const changesHere: Partial<Strip> = {},
        hold: Partial<Strip> = {}
      for (const [id, x] of changes) {
        if (midi.has(id) || desk.has(id)) continue
        const s = slot(id)
        if (s.track === track) put(changesHere, s.field, x, strip.state)
      }
      const base = { ...strip.state, ...changesHere }
      for (const [id, amount] of offsets) {
        if (midi.has(id) || desk.has(id)) continue
        const {
          track: owner,
          field,
          dial: { min, max, step },
        } = slot(id)
        if (owner !== track) continue
        const raw = value(base, field) + amount * (max - min)
        const x = +(min + Math.round((raw - min) / step) * step).toFixed(8)
        put(hold, field, Math.max(min, Math.min(max, x)), base)
      }
      if (strip.control(changesHere, hold, devices.busy)) refresh = true
    }
    if (refresh) mix.refresh()
  }

  let impact = 0
  let lastBeat = -1
  function invoke(id: HostKey) {
    const action = actions.get(id)
    if (!action) throw Error('Unknown music command: ' + id)
    action()
    impact = 0.55
  }
  const factory = presets()
  const host: ControllerHost = {
    namespace: 'waterfallmusic',
    commands,
    dials,
    invoke(id) {
      if (id.startsWith('@transport.') && !transportActive()) return
      invoke(id)
    },
    read,
    apply,
    presets: factory,
    defaults: {
      ...factory[0]!.routes,
      'key: ': [route('@transport.playPause')],
      'key:s': [route('@transport.stop')],
      'key:k': [route('@open.bindings')],
      'key:m': [route('@open.mixer')],
      'key:e': [route('@open.eq')],
      'key:h': [route('@open.history')],
      'key:1': [route('@track1.mute')],
      'key:2': [route('@track2.mute')],
    },
    motionHint: 'Tilt to pan the selected track. Touch horizontally for pan and vertically for level.',
    motion(input, sense, offsets) {
      const prefix = `@track${mix.selectedTrack + 1}.` as const
      if (sense.motion && Math.abs(input.bank) > 2)
        offsets.set(`${prefix}pan`, Math.max(-0.5, Math.min(0.5, (input.bank * sense.sensitivity) / 12000)))
      if (sense.touch === 'Effects' && input.touch) {
        offsets.set(`${prefix}pan`, input.touch.x - 0.5)
        offsets.set(`${prefix}level`, 0.5 - input.touch.y)
      }
    },
    feedback(sense) {
      const beat = mix.playing ? Math.floor((mix.position * (song?.tempo ?? 120)) / 60) : -1
      const pulse = beat >= 0 && lastBeat !== beat
      lastBeat = beat
      const strength = impact
      impact = 0
      return {
        left: sense.resistance,
        right: sense.resistance,
        strong: strength,
        impact: strength,
        beat: Number(pulse),
        ...(sense.lights && { light: mix.playing ? [35, 220, 145] : [38, 104, 176] }),
      }
    },
  }
  const devices: Devices = new Devices(host)
  devices.restore()
  return {
    devices,
    invoke,
    read,
    describe: () => ({
      ...devices.describe(),
      transport: { playing: mix.playing, position: mix.position, duration: mix.duration },
      tracks: mix.tracks.map(strip => ({ loaded: strip.loaded, ...structuredClone(strip.state) })),
    }),
    set(id: HostKey, x: number) {
      const dial = dials[id]
      if (!dial) throw RangeError('Unknown dial')
      const { min, max, step } = dial
      if (
        !Number.isFinite(x) ||
        x < min ||
        x > max ||
        Math.abs((x - min) / step - Math.round((x - min) / step)) > 1e-6
      )
        throw RangeError('Value outside dial range or step')
      apply(new Map([[id, x]]), new Map())
    },
    connect: (options?: Parameters<typeof connectControllers>[1]) => connectControllers(devices, options),
  }
}
export type MusicControllers = ReturnType<typeof createMusicControllers>
