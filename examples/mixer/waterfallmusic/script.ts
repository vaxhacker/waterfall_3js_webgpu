import { scriptCommands, type AppCommand } from '@waterfallsim/sdk/automation'
import { setConnection } from '@waterfallsim/studio/scene/routing'
import { wf33Sounds } from '@waterfallsim/studio/scene/wf33-design'
import { lowestA, highestA } from '@waterfallsim/studio/scene/concert-pitch'
import { TabGroup } from '@waterfallsim/studio/ui/tab-group'
import { completeScript, names, placeAt, type Place } from '@waterfallsim/studio/ui/script-syntax'
import type { PromptPosition } from '@waterfallsim/studio/ui/command-prompt'
import type { Appearance } from '@waterfallsim/studio/ui/command-appearance'
import { midiEffectFields } from '@waterfallmusic/sdk/midi-effects'
export { musicScriptApp } from '@waterfallmusic/sdk/script-console'
import {
  WaterfallScript,
  Fields,
  Part,
  type ScriptFunction,
  display,
  type Value,
  type Host,
} from '@waterfallsim/studio/scene/waterfall-script'
import { musicParameters as keys } from '@waterfallmusic/sdk/controllers'
import { controls as parameters, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import { musicPatch, Px24XXL, type MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

import { isSelect, isToggle } from '@waterfallsim/studio/ui/script-names'
import { makePanel } from '@waterfallsim/studio/ui/script-studio'
import type { View } from '@waterfallsim/studio/ui/script-panel'

const layouts = {
  label: 'label("Lead") displays text.',
  button: 'button("Center", () => channel(1, {pan:64})) runs a function on click.',
  slider: 'slider("audioWf33X") edits a numeric music setting.',
  toggle: 'toggle("audioInfinityLoop") switches a music setting on or off.',
  select: 'select("audioWf33Sound") chooses a music setting value.',
  meter: 'meter("audioWf33X") shows the current setting.',
  plot: 'plot("audioWf33X") traces changes to a setting.',
  row: 'row(label("Lead"), slider("audioWf33X")) puts controls side by side.',
  column: 'column(label("Lead"), slider("audioWf33X")) stacks controls.',
  splitView: 'splitView(label("Left"), label("Right")) divides two panels evenly.',
  grid: 'grid(label("A"), label("B")) arranges a grid.',
  tabs: 'tabs(slider("audioWf33X"), slider("audioWf33Y")) puts each control on its own tab.',
}
const panelControls = ['slider', 'toggle', 'select', 'meter', 'plot']
const transportControls = ['audioTempo', 'audioSwing', 'audioLevel']

export const musicFunctions = {
  ...layouts,
  describe: 'describe("audioWf33X") gives a setting’s name, range, step and current value.',
  help: 'help() lists operations. help("channel") explains one.',
  print: 'print(value, ...) or console.log(value, ...) writes a line to this terminal.',
  vars: 'vars() lists names in this terminal.',
  source: 'source("name") shows the declaration of a variable or function.',
  forget: 'forget("name") removes one binding from this terminal.',
  clear: 'clear() clears this transcript, keeping variables and recall.',
  reset: 'reset() clears this terminal, including variables and recall. The song stays as it is.',
  find: 'find("filter", 0) lists up to 30 Studio setting keys with an optional offset.',
  get: 'get("audioRoot") reads the current value.',
  set: 'set("audioRoot", 110) changes a Studio setting in its normal range.',
  clock: 'clock() reads the song clock. clock(120, 16, 25) sets BPM, sixteenths and optional swing percent.',
  channel: 'channel(1) reads a MIDI part. channel(1, {pan: 64}) edits it.',
  effects: 'effects(1) reads a MIDI rack. effects(1, {gateScale: 75}) sets gate length as a percentage.',
  track: 'track(1) reads a PX-24XXL track. track(1, {channel: 3}) changes its output.',
  step: 'step(1, 1) reads one step. Add a third argument with note, velocity, releaseVelocity, gate, bar, shift, time or delayMs to edit.',
  route: 'route("audioWf33X", "A", true) connects A, B, C, D or EF. Omit the switch to inspect.',
  tuning: 'tuning() reads reference A in Hz. tuning(440) sets it.',
  loop: 'loop() reads repeat mode. loop(true) repeats playback.',
  buses: 'buses() lists Studio audio inputs.',
  receive: 'receive("Wf33") reads a channel. receive("Wf33", 3) sets it. Use 0 to disconnect the input.',
  position: 'position() reads the transport time in seconds.',
  seek: 'seek(0) cues a position in seconds.',
  play: 'play() starts the transport.',
  pause: 'pause() holds the transport.',
  stop: 'stop() stops the transport and rewinds.',
}

function numeric(v: Value) {
  if (typeof v !== 'number' || !Number.isFinite(v)) throw Error('Expected a finite number')
  return v
}
function text(v: Value) {
  if (typeof v !== 'string') throw Error('Expected text')
  return v
}
function asFields(object: object) {
  return new Fields(new Map<string, Value>(Object.entries(object)))
}
function patch(v: Value) {
  if (!(v instanceof Fields)) throw Error('Expected an object with named controls')
  for (const item of v.entries.values())
    if (typeof item !== 'number' && typeof item !== 'boolean') throw Error('Expected a number or switch')
  return Object.fromEntries(v.entries)
}
const named = new Set(keys)

const scoreFields: Record<string, readonly string[]> = {
  step: ['note', 'velocity', 'releaseVelocity', 'gate', 'bar', 'shift', 'time', 'delayMs'],
  channel: ['pan', 'volume', 'expression', 'program', 'mute', 'solo'],
  track: ['channel', 'transpose', 'velocityScale', 'mute', 'solo'],
  effects: ['bypass', ...Object.keys(midiEffectFields)],
}
const settings = keys.map(text => ({ text, note: () => parameters[text][0] }))
const panelSettings = (kind: string) =>
  settings.filter(({ text: key }) => {
    if (kind === 'meter' || kind === 'plot') return true
    if (transportControls.includes(key)) return false
    if (kind === 'toggle') return isToggle(key)
    if (kind === 'select') return isSelect(key)
    return !isSelect(key) && !isToggle(key)
  })
const literal = (value = '') => (/^(['"]).*\1$/s.test(value) ? value.slice(1, -1) : '')

export class MusicTerminal {
  readonly language = new WaterfallScript()
  readonly id: string
  readonly label: string
  readonly shortLabel: string
  draft = ''
  position?: PromptPosition | undefined
  scroll = 0
  appearance: Appearance = { scheme: 'Ocean', opacity: 100 }
  typed: readonly string[] = []
  entries: {
    source: string
    answer: string
    error: boolean
    view?: View
    commands?: string[]
    visit?: object
    action?: string
  }[] = []
  constructor(number: number) {
    this.id = String(number)
    this.label = 'Terminal ' + number
    this.shortLabel = 'T' + number
  }
  reset() {
    this.language.reset()
    this.entries = []
    this.typed = []
    this.draft = ''
    this.position = undefined
    this.scroll = 0
  }
}

/** Only explicitly named operations cross the interpreter boundary. No
 * file, device, DOM or arbitrary object handles enter a program. */
export class MusicScript {
  readonly terminals = new TabGroup(n => new MusicTerminal(n), 8)
  get language() {
    return this.terminals.selected.language
  }
  constructor(
    readonly project: MusicProject,
    readonly transport: MusicTransport,
    readonly commands: readonly AppCommand[] = [],
    readonly offline = false,
  ) {}
  reset() {
    this.terminals.selected.reset()
  }
  private operation(name: string) {
    return this.commands.find(op => op.name === name && op.script !== false)
  }
  private fields(name: string) {
    if (Object.hasOwn(scoreFields, name)) return names(scoreFields[name]!)
    const op = this.operation(name)
    if (op) return names(Object.keys(op.inputSchema.properties))
    return undefined
  }
  private choices({ head, args, parent, previous, before, arg }: Place) {
    if (parent) {
      if (previous !== ':') return this.fields(parent) ?? []
      const spec = this.operation(parent)?.inputSchema.properties[before]
      if (spec && 'enum' in spec && Array.isArray(spec.enum))
        return names(spec.enum.filter(v => typeof v === 'string'))
      return []
    }
    if (arg) return []
    if (!args.length) {
      if (head === 'help') return [...this.operations(), ...settings]
      if (head === 'source' || head === 'forget') return names(this.language.names)
      if (panelControls.includes(head)) return panelSettings(head)
      if (['get', 'set', 'route', 'find', 'describe'].includes(head)) return settings
      if (head === 'receive') return names(mixerBuses.map(bus => bus.id))
    }
    if (args.length === 1) {
      if (head === 'route') return names(['A', 'B', 'C', 'D', 'EF'])
      if (head === 'help' && this.operation(literal(args[0]))) return this.fields(literal(args[0])) ?? []
    }
    return []
  }
  private operations() {
    return [
      ...Object.entries(musicFunctions)
        .filter(([name]) => !this.offline || name !== 'play')
        .map(([text, usage]) => ({ text, note: () => usage })),
      ...this.commands
        .filter(op => op.script !== false)
        .map(op => ({ text: op.name, note: () => op.description })),
    ]
  }
  readonly complete = (line: string, caret: number) =>
    completeScript(line, caret, this.language.names, {
      commands: this.operations(),
      strings: place => this.choices(place),
      keys: parent => (parent === 'set' ? settings : this.fields(parent)),
      fields: typed => {
        const prefix = typed.toLowerCase()
        return settings.filter(s => s.text.toLowerCase().startsWith(prefix))
      },
    })
  hint(line: string) {
    const place = placeAt(line, line.length)
    if (!place?.head || place.arg || place.typed || place.quote) return ''
    return (
      this.operations()
        .find(op => op.text === place.head)
        ?.note() ?? ''
    )
  }
  run(source: string, report?: (value: Value) => void, callback?: ScriptFunction): string {
    const { project, transport, language, offline } = this
    const terminal = this.terminals.selected
    const printed: string[] = []
    let clear = false,
      reset = false
    // Stage writes against a detached score. A later failing operation or
    // work-limit exception must discard all edits and any playback command.
    const edits: Partial<Settings> = {}
    const inputs = new Map<Bus, number>()
    let repeat: boolean | undefined
    let tuning: number | undefined
    let changed = false
    let copy: Px24XXL | undefined
    const edited = new Set<number>()
    let action: (() => void) | undefined
    function schedule(fn: () => void) {
      if (action) throw Error('Choose one transport command per submission')
      action = fn
      return 'Queued'
    }
    function score(write: boolean) {
      if (write && !copy) {
        copy = new Px24XXL(undefined, n => edited.add(n))
        copy.replaceFrom(project.sequence)
      }
      if (write) changed = true
      return copy ?? project.sequence
    }
    const extensions = scriptCommands(this.commands)
    const list = () => this.operations().map(item => item.text)
    const host: Host = {
      knows: name =>
        named.has(name as Parameter) || Object.hasOwn(musicFunctions, name) || extensions.knows(name),
      call(name, args, spend, direct): Value {
        if (named.has(name as Parameter))
          return host.call(args.length ? 'set' : 'get', [name, ...args], spend, direct)
        if (Object.hasOwn(layouts, name)) {
          spend(100)
          const kind = name === 'splitView' ? 'split-view' : name
          if (panelControls.includes(name)) {
            const key = text(args[0])
            if (!named.has(key as Parameter)) throw Error('Choose a music setting with find().')
            if (transportControls.includes(key) && !['meter', 'plot'].includes(name))
              throw Error('Use the shared transport for this control.')
          }
          const part = new Part(kind, args)
          // Validate even nested and discarded parts before accepting any edit.
          makePanel(part, isSelect)
          return part
        }
        if (!Object.hasOwn(musicFunctions, name)) return extensions.call(name, args, spend, direct)
        const [x, y, z] = args
        spend(50)
        function arity(min: number, max = min) {
          if (args.length < min || args.length > max)
            throw Error(musicFunctions[name as keyof typeof musicFunctions])
        }
        switch (name) {
          case 'help': {
            if (!args.length) return list()
            const key = text(x)
            if (named.has(key as Parameter)) {
              arity(1)
              return host.call('describe', [key], spend, direct)
            }
            if (!Object.hasOwn(musicFunctions, key)) return extensions.call('help', args, spend, false)
            arity(1)
            return musicFunctions[key as keyof typeof musicFunctions]
          }
          case 'print': {
            const line = args
              .map(v => {
                const part = typeof v === 'string' ? v : display(v)
                spend(part.length)
                return part
              })
              .join(' ')
            printed.push(line)
            return undefined
          }
          case 'vars':
            arity(0)
            return language.names.filter(key => key !== '_')
          case 'source':
          case 'forget': {
            arity(1)
            const key = text(x)
            const code = language.source(key)
            if (code === undefined) throw Error('Choose a name from vars().')
            if (name === 'source') return code
            language.forget(key)
            return undefined
          }
          case 'clear':
          case 'reset':
            arity(0)
            clear = true
            reset ||= name === 'reset'
            return undefined
          case 'find': {
            arity(1, 2)
            spend(3000)
            const q = text(x).toLowerCase(),
              offset = y === undefined ? 0 : numeric(y)
            if (offset < 0 || !Number.isInteger(offset)) throw Error('Expected a whole offset')
            return keys
              .filter(k => (k + ' ' + parameters[k][0]).toLowerCase().includes(q))
              .slice(offset, offset + 30)
          }
          case 'route': {
            arity(2, 3)
            const key = text(x) as Parameter
            const index = ['A', 'B', 'C', 'D', 'EF'].indexOf(text(y) === 'SC' ? 'EF' : text(y))
            if (!named.has(key) || index < 0) throw Error('Expected a music control and A, B, C, D or EF')
            const bit = 1 << index
            if (args.length === 3) {
              if (typeof z !== 'boolean') throw Error('Expected a connection switch')
              spend(3000)
              Object.assign(edits, setConnection({ ...project.settings, ...edits }, key, bit, z))
            }
            return !!(((edits.routes ?? project.settings.routes)[key] ?? 0) & bit)
          }
          case 'tuning': {
            arity(0, 1)
            if (args.length) {
              tuning = numeric(x)
              if (tuning < lowestA || tuning > highestA) throw Error('Reference A outside range')
            }
            return tuning ?? project.receiver.tuning
          }
          case 'loop': {
            arity(0, 1)
            if (args.length) {
              if (typeof x !== 'boolean') throw Error('Expected a loop switch')
              repeat = x
            }
            return repeat ?? transport.loop
          }
          case 'buses':
            arity(0)
            return mixerBuses.map(b => b.id)
          case 'get':
          case 'describe':
          case 'set': {
            if (name === 'set' && x instanceof Fields) {
              arity(1)
              if (!x.entries.size) throw Error('Choose at least one music setting.')
              for (const [key, value] of x.entries) host.call('set', [key, value], spend, direct)
              return x
            }
            arity(name === 'set' ? 2 : 1)
            const key = text(x) as Parameter
            if (!named.has(key)) throw Error('Unknown setting. Use find() to search.')
            const [label, min, max, step] =
              key === 'audioTempo' ? (['BPM', 30, 300, 1] as const) : parameters[key]
            if (name === 'describe')
              return asFields({ key, label, min, max, step, value: host.call('get', [key], spend, direct) })
            const wfChannel = inputs.get('Wf33') ?? project.receiver.channel
            if (name === 'get') {
              if (key === 'audioTempo') return score(false).tempo
              if (key === 'audioWf33Sound' && wfChannel) {
                const program = score(false).channel(wfChannel, false).program
                return program < wf33Sounds.length ? program : (edits[key] ?? project.receiver.authoredSound)
              }
              return edits[key] ?? project.settings[key]
            }
            const n = numeric(y)
            if (
              n < min ||
              n > max ||
              !step ||
              Math.abs((n - min) / step - Math.round((n - min) / step)) > 1e-6
            )
              throw Error('Expected ' + min + ' to ' + max + ' in increments of ' + step)
            if (key === 'audioTempo') score(true).clock(n)
            else {
              edits[key] = n
              // A program of another device on the channel stays.
              if (key === 'audioWf33Sound' && wfChannel) {
                const { program } = score(false).channel(wfChannel, false)
                if (program < wf33Sounds.length) score(true).setChannel(wfChannel, { program: n })
              }
            }
            return n
          }
          case 'clock': {
            arity(0, 3)
            const current = score(args.length > 0)
            if (args.length) current.clock(numeric(x), args.length >= 2 ? numeric(y) : current.length)
            if (args.length === 3) {
              const swing = numeric(z)
              if (!Number.isInteger(swing) || swing < 0 || swing > 50)
                throw Error('Swing must be 0–50 percent.')
              edits.audioSwing = swing
            }
            return asFields({
              tempo: current.tempo,
              length: current.length,
              swing: edits.audioSwing ?? project.settings.audioSwing,
            })
          }
          case 'step': {
            arity(2, 3)
            const current = score(args.length === 3)
            const track = numeric(x),
              step = numeric(y)
            if (step < 1 || step > 24 || !Number.isInteger(step)) throw Error('Expected step 1 to 24')
            if (args.length === 3) current.setStep(track, step, patch(z))
            return asFields(current.steps(track)[step - 1]!)
          }
          case 'effects': {
            arity(1, 2)
            const current = score(args.length === 2),
              n = numeric(x)
            if (args.length === 2) current.setEffects(n, patch(y))
            return asFields(current.effects(n))
          }
          case 'track':
          case 'channel': {
            arity(1, 2)
            const current = score(args.length === 2),
              n = numeric(x)
            if (args.length === 2) {
              if (name === 'channel') current.setChannel(n, patch(y))
              else current.setTrack(n, patch(y))
            }
            return asFields(name === 'channel' ? current.channel(n, false) : current.track(n))
          }
          case 'receive': {
            arity(1, 2)
            const bus = text(x) as Bus
            if (!mixerBuses.some(b => b.id === bus)) throw Error('Unknown input. Use buses().')
            if (args.length === 2) {
              const channel = numeric(y)
              if (channel !== 0) project.sequence.channel(channel)
              inputs.set(bus, channel)
            }
            return inputs.get(bus) ?? project.channel(bus)
          }
          case 'position':
            arity(0)
            return transport.position
          case 'seek': {
            arity(1)
            const t = numeric(x)
            return schedule(() => transport.seek(t))
          }
          case 'play':
            arity(0)
            if (offline) throw Error('Playback needs the WaterfallMusic desktop.')
            return schedule(() => void transport.play())
          case 'pause':
            arity(0)
            return schedule(transport.pause)
          case 'stop':
            arity(0)
            return schedule(transport.stop)
          default:
            throw Error('Unknown operation')
        }
      },
    }
    return language.run(
      source,
      host,
      value => {
        if (value !== undefined || !printed.length)
          printed.push(typeof value === 'string' ? value : display(value))
        const result = printed.join('\n')
        if (result.length > 8192) throw Error('Too much output. Print a smaller part of it.')
        // The score owns its transaction. Edits to a sampler or binding profile
        // have separate histories and must never partially commit it.
        if (
          extensions.pending &&
          (changed ||
            action ||
            inputs.size ||
            Object.keys(edits).length ||
            tuning !== undefined ||
            repeat !== undefined)
        )
          throw Error('Submit a desk command separately from a score edit.')
        musicPatch(edits)
        extensions.commit()
        project.batch(() => {
          if (changed && copy) project.sequence.replaceFrom(copy, edited)
          for (const [bus, channel] of inputs) project.receive(bus, channel)
          if (Object.keys(edits).length) project.tune(edits, { updateProgram: false })
          if (tuning !== undefined) project.receiver.tuneA(tuning)
          if (repeat !== undefined) transport.loop = repeat
        })
        action?.()
        if (reset) terminal.reset()
        else if (clear) terminal.entries = []
        report?.(value)
        return result
      },
      callback,
    )
  }
}
