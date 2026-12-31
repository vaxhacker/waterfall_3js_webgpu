import { scriptCommands, type AppCommand } from '@waterfallsim/sdk/automation'
import { setConnection } from '@waterfallsim/studio/scene/routing'
import { wf33Sounds } from '@waterfallsim/studio/scene/wf33-design'
import { lowestA, highestA } from '@waterfallsim/studio/scene/concert-pitch'
import { musicPatch } from '@waterfallmusic/sdk/project'
import { html } from 'lit'
import {
  WaterfallScript,
  Fields,
  display,
  type Value,
  type Host,
} from '@waterfallsim/studio/scene/waterfall-script'
import { musicParameters as keys } from '@waterfallmusic/sdk/controllers'
import { controls as parameters, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { mixerBuses, type Bus } from '@waterfallsim/studio/scene/mixer'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { Px24XXL, type MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

export const musicFunctions = {
  help: 'help() lists operations. help("channel") explains one.',
  find: 'find("filter", 0) lists up to 30 Studio setting keys with an optional offset.',
  get: 'get("audioRoot") reads the current value.',
  set: 'set("audioRoot", 110) changes a Studio setting in its normal range.',
  clock: 'clock() reads the song clock. clock(120, 16, 25) sets BPM, sixteenths and optional swing percent.',
  channel: 'channel(1) reads a MIDI part. channel(1, {pan: 64}) edits it.',
  effects: 'effects(1) reads a MIDI rack. effects(1, {gateScale: 75}) sets gate length as a percentage.',
  track: 'track(1) reads a PX-24XXL track. track(1, {channel: 3}) changes its output.',
  step: 'step(1, 1) reads one step. Add a third argument with note, velocity, gate, bar, shift, time or delayMs to edit.',
  route: 'route("audioWf33X", "A", true) connects A, B, C, D or SC. Omit the switch to inspect.',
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

/** Only explicitly named operations cross the interpreter boundary. No
 * file, device, DOM or arbitrary object handles enter a program. */
export class MusicScript {
  readonly language = new WaterfallScript()
  constructor(
    readonly project: MusicProject,
    readonly transport: MusicTransport,
    readonly commands: readonly AppCommand[] = [],
  ) {}
  reset() {
    this.language.reset()
  }
  run(source: string, report?: (value: Value) => void): string {
    const { project, transport } = this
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
    const host: Host = {
      knows: name => Object.hasOwn(musicFunctions, name) || extensions.knows(name),
      call(name, args, spend, direct) {
        if (!Object.hasOwn(musicFunctions, name)) return extensions.call(name, args, spend, direct)
        const [x, y, z] = args
        spend(50)
        function arity(min: number, max = min) {
          if (args.length < min || args.length > max)
            throw Error(musicFunctions[name as keyof typeof musicFunctions])
        }
        switch (name) {
          case 'help': {
            if (!args.length)
              return [
                ...Object.keys(musicFunctions),
                ...(extensions.call('help', [], spend, false) as string[]),
              ]
            const key = text(x)
            if (!Object.hasOwn(musicFunctions, key)) return extensions.call('help', args, spend, false)
            arity(1)
            return musicFunctions[key as keyof typeof musicFunctions]
          }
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
            const index = ['A', 'B', 'C', 'D', 'SC'].indexOf(text(y))
            if (!named.has(key) || index < 0) throw Error('Expected a music control and A, B, C, D or SC')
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
          case 'set': {
            arity(name === 'set' ? 2 : 1)
            const key = text(x) as Parameter
            if (!named.has(key)) throw Error('Unknown setting. Use find() to search.')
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
            const [, min, max, step] = key === 'audioTempo' ? (['BPM', 30, 300, 1] as const) : parameters[key]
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
    return this.language.run(source, host, value => {
      const result = typeof value === 'string' ? value : display(value)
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
      report?.(value)
      return result
    })
  }
}

/** Prompt history lives with the desk, independent of the window lifetime. */
export function musicScriptApp(script: MusicScript, refresh: () => void): DesktopApp {
  let draft = 'help()'
  let past = 0
  const entries: { source: string; answer: string; error: boolean }[] = []
  function submit() {
    if (!draft.trim()) return
    let answer: string,
      error = false
    try {
      answer = script.run(draft)
    } catch (e) {
      answer = (e as Error).message
      error = true
    }
    entries.unshift({ source: draft, answer, error })
    if (entries.length > 60) entries.pop()
    draft = ''
    past = 0
    refresh()
  }
  function key(e: KeyboardEvent) {
    if (e.isComposing) return
    e.stopPropagation()
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && !draft.includes('\n')) {
      e.preventDefault()
      past = Math.min(entries.length, Math.max(0, past + (e.key === 'ArrowUp' ? 1 : -1)))
      draft = entries[past - 1]?.source ?? ''
      refresh()
    }
  }
  return {
    id: 'script',
    title: 'WaterfallScript',
    icon: 'json',
    width: 600,
    description: 'Control the score, mixer and transport',
    view: () => html`<div class="music-script">
      <div class="examples">${[
        'help()',
        'clock()',
        'find("root")',
        'channel(1)',
        'step(1, 1)',
        'buses()',
      ].map(
        example =>
          html`<button @click=${() => {
            draft = example
            refresh()
          }}>${example}</button>`,
      )}</div>
      <div class="prompt"><textarea spellcheck="false" rows="3" maxlength="8192" aria-label="WaterfallScript input"
        .value=${draft} @input=${(e: Event) => {
          draft = (e.target as HTMLTextAreaElement).value
        }} @keydown=${key}></textarea>
      <button class="run" @click=${submit}>Run</button></div>
      <small>Enter runs · Shift + Enter adds a line · ↑ ↓ recalls input</small>
      <div class="results" aria-live="polite">${entries.map(
        item => html`<article><code>${item.source}</code>
        <pre ?data-error=${item.error}>${item.answer}</pre></article>`,
      )}</div>
    </div>`,
  }
}
