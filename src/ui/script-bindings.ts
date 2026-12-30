import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { previewBinding } from '@waterfallsim/studio/controls/binding-preview'
import { isCommand, slider } from '@waterfallsim/studio/controls/bindings'
import { sourceLabel } from '@waterfallsim/sdk/input/names'
import { batchLimit, editProfile, integer, sourceId, type BindingState, type BindingView, type Profile } from '@waterfallsim/studio/controls/profiles'
import { Fields, type Value } from '@waterfallsim/studio/scene/waterfall-script'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { bindingInputs, bindingTargets, outputName } from '@waterfallsim/studio/ui/binding-catalog'
import type { Line } from '@waterfallsim/studio/ui/script-shown'
import type { Candidate } from '@waterfallsim/studio/ui/completion'

export const bindingCommands = [
  ['bindings', 'bindings("pad:b11")', 'List one input or omit it for all assignments. Each row gives source, target, percent, shape, attack ms, release ms and mode.'],
  ['bindingInputs', 'bindingInputs("R3")', 'Find button, stick and keyboard IDs. Returns IDs you can pass to bindings.'],
  ['bindingTargets', 'bindingTargets("spray")', 'Find commands, movements and signed sliders. A minus sign lowers a slider.'],
  ['bindInput', 'bindInput("pad:b7", "+spray", { amount: 55, shape: "Early", attack: 140, release: 720 })', 'Add or update one output. Commands take a threshold and shape. Choose "Hold" for a temporary offset, "Adjust" for continuous travel or "Absolute" to follow a physical fader.'],
  ['unbindInput', 'unbindInput("pad:b7", "+spray")', 'Remove this output. Omit the target to clear the input.'],
  ['moveBindings', 'moveBindings("pad:b11", "key:-")', 'Move all outputs to a free input.'],
  ['gamepads', 'gamepads({ enabled: true, deadZone: 16 })', 'Read with gamepads(). Set enabled to true or false and deadZone from 5 to 50 percent.'],
  ['bindingPreview', 'bindingPreview("pad:b11", 68, { holdMs: 400, releaseMs: 120 })', 'Isolated Test. Returns target, held percent and optionally released percent. Omit times for settled levels.'],
  ['showBinding', 'showBinding("pad:b11", 68)', 'Open the mirror. A percent starts Test, which suspends live controls. Use null to end Test or omit the level to select only.'],
  ['resetBindings', 'resetBindings("defaults")', 'Reset keyboard and gamepad mappings, tuning and feedback. Clears controller overrides and keeps saved presets.'],
] as const
export const bindingCommand = (name: string) => bindingCommands.some(([key]) => key === name)
const switches: Record<string, readonly string[]> = {
  'bindInput': ['amount','shape','mode','attack','release'],
  'bindingPreview': ['holdMs','releaseMs'], gamepads: ['enabled','deadZone'],
}
function options(name: string, args: readonly Value[]) {
  const fields: Record<string, unknown> = {}
  if (!args.length) return fields
  const [object] = args
  if (args.length !== 1 || !(object instanceof Fields) || !object.entries.size)
    throw Error(`Pass a nonempty options object to ${name}().`)
  for (const [key, value] of object.entries) {
    if (!switches[name]?.includes(key)) throw Error(`Unknown option ${key} for ${name}().`)
    if (typeof value !== 'string' && typeof value !== 'boolean' && typeof value !== 'number')
      throw Error(`Expected a value for ${key}.`)
    if (key === 'enabled' && typeof value !== 'boolean') throw Error('Use enabled with true or false.')
    fields[key] = value
  }
  return fields
}

export function bindingChoices(name: string, args: readonly string[], state: () => BindingState, base: Settings, typed: string): Candidate[] {
  const input = !args.length && ['bindings','bindInput','unbindInput','bindingPreview','moveBindings','showBinding'].includes(name)
  if (input || (name === 'moveBindings' && args.length === 1)) {
    const source = name === 'unbindInput' || (name === 'moveBindings' && !args.length)
    return bindingInputs(state())
      .filter(row => source ? row.outputs > 0 : name !== 'moveBindings' || !row.outputs)
      .map(({ id, name }) => ({ text: id, words: name, note: () => name }))
  }
  if ((name === 'bindInput' || name === 'unbindInput') && args.length === 1) {
    if (name === 'unbindInput') {
      const current = Object.entries(state().routes).find(([source]) => source === args[0])
      return (current?.[1] ?? []).map(({ target }) => ({ text: target, note: () => outputName(target, base) }))
    }
    // The prompt mounts every option. Filter the full catalog first so
    // even a target near the end remains reachable by typing its name.
    return bindingTargets(base, typed).slice(0, 64).map(({ id, name }) => ({ text: id, words: name, note: () => name }))
  }
  return []
}

/** A line sees its own edits. Nothing reaches Devices until the entire
 * submission succeeds, including any scene edits. */
export class BindingLine {
  private edits = 0
  profile?: Profile
  view?: BindingView
  constructor(private readonly initial: BindingState) {}

  run(name: string, args: readonly Value[], base: Settings, lines: Line[]): Value {
    if (args.some((arg, i) => arg === undefined || (arg === null && !(name === 'showBinding' && i === 1))))
      throw Error(`Missing argument for ${name}().`)
    const [first, second] = args
    const profile = this.profile ?? this.initial
    const limit = (count: number) => {
      if (args.length > count) throw Error(`Too many arguments to ${name}().`)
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
      case 'bindingInputs': case 'bindingTargets': {
        limit(1)
        if (first !== undefined && typeof first !== 'string') throw Error('Search with a string in quotes.')
        const found = name === 'bindingInputs'
          ? bindingInputs({ ...this.initial, ...profile }, first) : bindingTargets(base, first)
        list(found.map(({ id, name }) => ({ text: JSON.stringify(id), note: name })))
        return found.map(({ id }) => id)
      }
      case 'gamepads': {
        const { enabled, deadZone } = args.length ? change({ action: 'gamepads', ...options(name, args) }) : profile
        const { connected, testing, unavailable, routing } = this.initial
        const zone = Math.round(deadZone * 100)
        const owner = testing ? 'Test' : routing?.app
        lines.push({ text: `Gamepads ${enabled ? 'on' : 'off'} · ${zone}% dead zone`,
          note: unavailable ? 'Gamepad access unavailable' : `${connected} connected${owner ? ` · ${owner}` : ''}` })
        return [enabled, zone, connected]
      }
      case 'resetBindings':
        limit(1)
        if (first !== 'defaults') throw Error('Use resetBindings("defaults") to replace both layouts.')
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
      case 'bindingPreview': {
        const { outputs } = previewBinding(profile, base, { source: first, level: second, ...options(name, args.slice(2)) })
        list(outputs.map(({ target, held, released }) => ({ text: `${target} · ${held}%`,
          note: released === undefined ? outputName(target, base) : `${released}% after release` })))
        return outputs.map(({ target, held, released }): (string | number)[] =>
          released === undefined ? [String(target), held] : [String(target), held, released])
      }
      case 'showBinding': {
        limit(2)
        if (this.view) throw Error('Show one input per line.')
        const source = sourceId(first)
        this.view = { source, ...(second !== undefined && { test: second === null ? null : integer(second, 'level', 0, 100) }) }
        lines.push({ text: sourceLabel(source), note: second === null ? 'End test' : second === undefined ? 'Select' : `Test at ${second}%` })
        return source
      }
      case 'bindInput': {
        const source = sourceId(first)
        const { routes } = change({ action: 'set', source, target: second, ...options(name, args.slice(2)) })
        const row = routes[source]?.find(link => link.target === second)
        if (!row) throw Error('Could not find the new binding.')
        lines.push({ text: `${source} → ${row.target} · ${row.amount}% ${row.shape}`, note: outputName(row.target, base) })
        return row.target
      }
      case 'unbindInput':
        limit(2)
        change(second === undefined ? { action: 'clear', source: first } : { action: 'remove', source: first, target: second })
        lines.push({ text: `Unbound ${first}${second === undefined ? '' : ` → ${second}`}` })
        return true
      case 'moveBindings':
        limit(2)
        change({ action: 'move', source: first, to: second })
        lines.push({ text: `Moved ${first} → ${second}` })
        return true
      default: throw Error('Unknown binding command.')
    }
  }
}
