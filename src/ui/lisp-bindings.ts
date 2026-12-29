import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { previewBinding } from '@waterfallsim/studio/controls/binding-preview'
import { isCommand, shapes, slider } from '@waterfallsim/studio/controls/bindings'
import { sourceLabel } from '@waterfallsim/sdk/input'
import { batchLimit, editProfile, integer, sourceId, type BindingState, type BindingView, type Profile } from '@waterfallsim/studio/controls/profiles'
import { isName, show, type Value } from '@waterfallsim/studio/scene/lisp'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bindingInputs, bindingTargets, outputName } from '@waterfallsim/studio/ui/binding-catalog'
import type { Line } from '@waterfallsim/studio/ui/command-log'
import type { Candidate } from '@waterfallsim/studio/ui/completion'

export const bindingCommands = [
  ['bindings', '(bindings "pad:b11")', 'List one input or omit it for all assignments. Each row gives source, target, percent, shape, attack ms, release ms and mode.'],
  ['binding-inputs', '(binding-inputs "R3")', 'Find button, stick and keyboard IDs. Returns IDs you can pass to bindings.'],
  ['binding-targets', '(binding-targets "spray")', 'Find commands, movements and signed sliders. A minus sign lowers a slider.'],
  ['bind-input', '(bind-input "pad:b7" "+spray" :amount 55 :shape "Early" :attack 140 :release 720)', 'Add or update one output. Commands take a threshold and shape. Sliders also accept :mode "Hold" for a temporary offset or "Adjust" to edit the scene.'],
  ['unbind-input', '(unbind-input "pad:b7" "+spray")', 'Remove this output. Omit the target to clear the input.'],
  ['move-bindings', '(move-bindings "pad:b11" "key:-")', 'Move all outputs to a free input.'],
  ['gamepads', '(gamepads :enabled t :dead-zone 16)', 'Read with (gamepads). Set :enabled t or nil and stick :dead-zone from 5 to 50 percent.'],
  ['binding-preview', '(binding-preview "pad:b11" 68 :hold-ms 400 :release-ms 120)', 'Isolated Test. Returns target, held percent and optionally released percent. Omit times for settled levels.'],
  ['show-binding', '(show-binding "pad:b11" 68)', 'Open the mirror. A percent starts Test, which suspends live controls. Use nil to end Test or omit the level to select only.'],
  ['reset-bindings', '(reset-bindings "defaults")', 'Replace both layouts and gamepad options with factory defaults in this browser.'],
] as const
export const bindingCommand = (name: string) => bindingCommands.some(([key]) => key === name)
const switches: Record<string, readonly string[]> = {
  'bind-input': ['amount','shape','mode','attack','release'],
  'binding-preview': ['hold-ms','release-ms'], gamepads: ['enabled','dead-zone'],
}
function options(name: string, args: readonly Value[]) {
  const fields: Record<string, unknown> = {}
  for (let i = 0; i < args.length; i += 2) {
    const key = args[i], value = args[i + 1]
    const id = isName(key) && key.text.startsWith(':') ? key.text.slice(1) : ''
    if (!switches[name]?.includes(id) || value === undefined) throw Error(`Expected a keyword and value for (${name}).`)
    const field = id.replace(/-([a-z])/g, (_: string, c: string) => c.toUpperCase())
    if (Object.hasOwn(fields, field)) throw Error(`Use :${id} once.`)
    if (id === 'enabled' && value !== true && value !== null) throw Error('Use :enabled t or :enabled nil.')
    fields[field] = id === 'enabled' ? value === true : value
  }
  return fields
}

export function bindingChoices(name: string, args: readonly string[], state: () => BindingState, base: Settings, typed: string): Candidate[] {
  const input = !args.length && ['bindings','bind-input','unbind-input','binding-preview','move-bindings','show-binding'].includes(name)
  if (input || (name === 'move-bindings' && args.length === 1)) {
    const source = name === 'unbind-input' || (name === 'move-bindings' && !args.length)
    return bindingInputs(state())
      .filter(row => source ? row.outputs > 0 : name !== 'move-bindings' || !row.outputs)
      .map(({ id, name }) => ({ text: show(id).slice(1, -1), words: name, note: () => name }))
  }
  if ((name === 'bind-input' || name === 'unbind-input') && args.length === 1) {
    if (name === 'unbind-input') {
      const current = Object.entries(state().routes).find(([source]) => show(source) === args[0])
      return (current?.[1] ?? []).map(({ target }) => ({ text: target, note: () => outputName(target, base) }))
    }
    // The prompt mounts every option. Filter the full catalog first so
    // even a target near the end remains reachable by typing its name.
    return bindingTargets(base, typed).slice(0, 64).map(({ id, name }) => ({ text: id, words: name, note: () => name }))
  }
  const key = args.at(-1)
  if (key === ':shape' || key === ':mode')
    return (key === ':shape' ? shapes : ['Hold', 'Adjust']).map(text => ({ text }))
  if (key === ':enabled') return [{ text:'t' }, { text:'nil' }]
  const start = name === 'gamepads' ? 0 : 2
  return args.length >= start && (args.length - start) % 2 === 0
    ? (switches[name] ?? []).map(field => ({ text: `:${field}` })).filter(({ text }) => !args.includes(text)) : []
}

/** A line sees its own edits. Nothing reaches Devices until the entire
 * submission succeeds, including saved definitions and any scene edits. */
export class BindingLine {
  private edits = 0
  profile?: Profile
  view?: BindingView
  constructor(private readonly initial: BindingState) {}

  run(name: string, args: readonly Value[], base: Settings, lines: Line[]): Value {
    const [first, second] = args
    const profile = this.profile ?? this.initial
    const limit = (count: number) => {
      if (args.length > count) throw Error(`Too many arguments to (${name}).`)
    }
    const change = (edit: object) => {
      if (this.initial.learning) throw Error(`Finish Learn in ${appTitles.bindings} first.`)
      if (++this.edits > batchLimit) throw Error(`Use at most ${batchLimit} binding edits per line.`)
      this.profile = editProfile(profile, edit)
      return this.profile
    }
    const list = (entries: Line[]) => {
      lines.push(...entries.slice(0, 12))
      if (!entries.length) lines.push({ text: 'No matches.' })
      if (entries.length > 12) lines.push({ text: `and ${entries.length - 12} more` })
    }
    switch (name) {
      case 'binding-inputs': case 'binding-targets': {
        limit(1)
        if (first !== undefined && typeof first !== 'string') throw Error('Search with a string in quotes.')
        const found = name === 'binding-inputs'
          ? bindingInputs({ ...this.initial, ...profile }, first) : bindingTargets(base, first)
        list(found.map(({ id, name }) => ({ text: show(id), note: name })))
        return found.map(({ id }) => id)
      }
      case 'gamepads': {
        const { enabled, deadZone } = args.length ? change({ action: 'gamepads', ...options(name, args) }) : profile
        const { connected, testing, unavailable, routing } = this.initial
        const zone = Math.round(deadZone * 100)
        const owner = testing ? 'Test' : routing?.app
        lines.push({ text: `Gamepads ${enabled ? 'on' : 'off'} · ${zone}% dead zone`,
          note: unavailable ? 'Gamepad access unavailable' : `${connected} connected${owner ? ` · ${owner}` : ''}` })
        return [enabled || null, zone, connected]
      }
      case 'reset-bindings':
        limit(1)
        if (first !== 'defaults') throw Error('Use (reset-bindings "defaults") to replace both layouts.')
        change({ action: 'reset' })
        lines.push({ text: 'Restored keyboard and gamepad defaults.' })
        return true
      case 'bindings': {
        limit(1)
        const source = first === undefined ? undefined : sourceId(first)
        const ids = source ? [source] : Object.keys(profile.routes)
        const rows = ids.flatMap(id => (profile.routes[id] ?? []).map(link => ({ id, link })))
        const { routing } = this.initial
        if (routing) {
          const text = source ? `${routing.app} · ${routing.assignments.get(source) ?? 'Unassigned'}` : routing.app
          lines.push({ text, note: rows.length ? 'Scene outputs paused' : 'No scene outputs' })
          if (!rows.length) return []
        }
        list(rows.map(({ id, link: { target, amount, shape, attack, release, mode } }) => ({
          text: `${id} → ${target} · ${isCommand(target) ? '≥' : ''}${amount}% ${shape}`,
          note: isCommand(target) ? outputName(target, base) : `${slider(target) ? mode : 'Motion'} · ${attack} / ${release} ms`,
        })))
        return rows.map(({ id, link: r }) => [id, r.target, r.amount, r.shape, r.attack, r.release, r.mode])
      }
      case 'binding-preview': {
        const { outputs } = previewBinding(profile, base, { source: first, level: second, ...options(name, args.slice(2)) })
        list(outputs.map(({ target, held, released }) => ({ text: `${target} · ${held}%`,
          note: released === undefined ? outputName(target, base) : `${released}% after release` })))
        return outputs.map(({ target, held, released }) => released === undefined ? [target, held] : [target, held, released])
      }
      case 'show-binding': {
        limit(2)
        if (this.view) throw Error('Show one input per line.')
        const source = sourceId(first)
        this.view = { source, ...(second !== undefined && { test: second === null ? null : integer(second, 'level', 0, 100) }) }
        lines.push({ text: sourceLabel(source), note: second === null ? 'End test' : second === undefined ? 'Select' : `Test at ${second}%` })
        return source
      }
      case 'bind-input': {
        const source = sourceId(first)
        const { routes } = change({ action: 'set', source, target: second, ...options(name, args.slice(2)) })
        const row = routes[source]?.find(link => link.target === second)
        if (!row) throw Error('Could not find the new binding.')
        lines.push({ text: `${source} → ${row.target} · ${row.amount}% ${row.shape}`, note: outputName(row.target, base) })
        return row.target
      }
      case 'unbind-input':
        limit(2)
        change(second === undefined ? { action: 'clear', source: first } : { action: 'remove', source: first, target: second })
        lines.push({ text: `Unbound ${first}${second === undefined ? '' : ` → ${second}`}` })
        return true
      case 'move-bindings':
        limit(2)
        change({ action: 'move', source: first, to: second })
        lines.push({ text: `Moved ${first} → ${second}` })
        return true
      default: throw Error('Unknown binding command.')
    }
  }
}
