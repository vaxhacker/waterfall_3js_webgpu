import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { shapes } from '@waterfallsim/studio/controls/bindings'
import { previewBinding } from '@waterfallsim/studio/controls/binding-preview'
import { sourceLabel } from '@waterfallsim/sdk/input'
import { actions, batchLimit, editProfile, integer, sourceId, type BindingState, type Profile } from '@waterfallsim/studio/controls/profiles'
import { bindingInputs, bindingTargets, outputName } from '@waterfallsim/studio/ui/binding-catalog'
import type { AgentTool } from '@waterfallsim/studio/automation/host'
import { object, oneOf, page, pagination, query, reads, readsShared, text, whole } from '@waterfallsim/studio/automation/input'

const source = query('Input ID from find_binding_controls, e.g. pad:b7, pad:a0-, raw:b2 or key:j. Space is "key: ".')
const percent = { type: 'integer', minimum: 0, maximum: 100 }
const ms = { type: 'integer', minimum: 0, maximum: 4000 }
const edit = object({
  action: { type: 'string', enum: actions }, source,
  target: query('Command, motion or signed slider ID. Case sensitive.'),
  amount: { ...percent, description: 'Output strength in percent. For commands, a 1–100% threshold after shaping.' },
  shape: { type: 'string', enum: shapes }, attack: ms, release: ms,
  mode: { type: 'string', enum: ['Hold', 'Adjust'], description: 'Sliders only. Hold offsets temporarily. Adjust changes the saved scene.' },
  to: query('Free input ID for move.'),
  enabled: { type: 'boolean' }, deadZone: { type: 'integer', minimum: 5, maximum: 50, description: 'Percent of stick travel.' },
}, ['action'])

function status({ enabled, deadZone, connected, unavailable, saved, revision, testing, learning, routing }: BindingState) {
  return { enabled, deadZone: Math.round(deadZone * 100), connected, unavailable, saved, revision, testing, learning,
    ...(routing && { routingApp: routing.app }) }
}

export const bindingTools: readonly AgentTool[] = [
  {
    name: 'find_binding_controls',
    title: 'Find controller inputs and outputs',
    description: `Search ${appTitles.bindings} by name or ID. Inputs include standard buttons and stick directions, channels on connected pads and keyboard keys. Outputs include commands, camera motion and signed sliders. Use these IDs with get_bindings and edit_bindings.`,
    inputSchema: object({
      kind: { type: 'string', enum: ['inputs', 'outputs'] }, query: query('For example R3, key:j, zoom or spray.'), ...pagination,
    }, ['kind']),
    annotations: readsShared,
    run({ bindings, settings }, args) {
      const words = text(args, 'query')
      return oneOf(args, 'kind', ['inputs', 'outputs']) === 'inputs'
        ? page(bindingInputs(bindings.read(), words), args, row => row)
        : page(bindingTargets(settings, words), args, row => row)
    },
  },
  {
    name: 'get_bindings',
    title: 'Read keyboard and gamepad assignments',
    description: 'Read this browser’s input profile and revision. When routingApp is present, routingAction shows that app’s assignment for each input or null if unassigned. Scene outputs are idle. Omit source for all assigned inputs. Each input can have many outputs. Amount and deadZone are percentages, attack and release are milliseconds. saved is false if the settings only last for this page. Use set_app with bindings to see the controller.',
    inputSchema: object({ source, ...pagination }),
    annotations: readsShared,
    run({ bindings, settings }, args) {
      const state = bindings.read()
      const sources = args.source === undefined ? Object.keys(state.routes) : [sourceId(args.source)]
      return { ...status(state), ...page(sources, args, id => ({
        source: id, name: sourceLabel(id),
        ...(state.routing && { routingAction: state.routing.assignments.get(id) ?? null }),
        outputs: (state.routes[id] ?? []).map(link => ({
          ...link, name: outputName(link.target, settings),
        })),
      })) }
    },
  },
  {
    name: 'get_binding_preview',
    title: 'Test an input in isolation',
    description: 'Simulate a fresh press and optional release with the same curves and timing as Test. Each output reports a percentage. A command shows 100 when triggered. No commands run, no scene changes, no live key capture. Omit holdMs for settled levels.',
    inputSchema: object({ source, level: { ...percent, description: 'Input level in percent.' },
      holdMs: { ...ms, default: 4000 }, releaseMs: { ...ms, description: 'Also sample this long after letting go.' } }, ['source', 'level']),
    annotations: reads,
    run: ({ bindings, settings }, args) => previewBinding(bindings.read(), settings, args),
  },
  {
    name: 'show_binding',
    title: 'Show an input on the controller or keyboard',
    description: `Open ${appTitles.bindings} and select a source. Optionally start Test with a percentage on the mirror. Test suspends live controls until endTest, closing or folding the window. Use get_binding_preview for an isolated calculation.`,
    inputSchema: object({ source, level: percent, endTest: { type: 'boolean' } }, ['source']),
    annotations: {},
    run({ bindings }, args) {
      const id = sourceId(args.source)
      if (args.endTest !== undefined && typeof args.endTest !== 'boolean') throw Error('endTest takes true or false.')
      if (args.endTest && args.level !== undefined) throw Error('Choose level or endTest.')
      const test = args.endTest ? null : args.level === undefined ? undefined : integer(args.level, 'level', 0, 100)
      return bindings.show({ source: id, ...(test !== undefined && { test }) }).then(error => {
        if (error) throw Error(error)
        return { source: id, testing: bindings.read().testing }
      })
    },
  },
  {
    name: 'edit_bindings',
    title: 'Edit keyboard and gamepad assignments',
    description: 'Apply browser-local edits together. set adds or updates source + target, keeping omitted options. remove deletes one target. clear unbinds one source. move transfers a source to a free input (to). gamepads takes enabled or deadZone. reset restores factory mappings, tuning and feedback, clearing controller overrides but keeping saved presets. Commands take amount and shape only. Other outputs also accept attack and release in ms. Only sliders have mode. Read back with get_bindings.',
    inputSchema: object({
      revision: { type: 'integer', minimum: 0, description: 'Optional revision from get_bindings to protect against intervening edits.' },
      edits: { type: 'array', minItems: 1, maxItems: batchLimit, items: edit },
    }, ['edits']),
    annotations: {},
    run({ bindings }, args) {
      const state = bindings.read()
      const revision = whole(args, 'revision', 0, Number.MAX_SAFE_INTEGER)
      if (revision !== undefined && revision !== state.revision) throw Error('The bindings changed. Read get_bindings again.')
      if (state.learning) throw Error(`Finish Learn in ${appTitles.bindings} before changing the bindings.`)
      if (!Array.isArray(args.edits) || !args.edits.length || args.edits.length > batchLimit)
        throw Error(`Supply 1–${batchLimit} edits.`)
      let profile: Profile = state
      for (const [i, item] of args.edits.entries()) {
        try { profile = editProfile(profile, item) }
        catch (error) { throw Error(`Edit ${i+1}: ${error instanceof Error ? error.message : String(error)} Nothing was changed.`) }
      }
      bindings.save(profile)
      return { ...status(bindings.read()), applied: args.edits.length }
    },
  },
]
