import { appAutomation, command, type AppCommand, type Arguments } from '@waterfallsim/sdk/automation'
import {
  Workshop,
  pinLimit,
  titleLimit,
  motifs,
  inks,
  palettes,
  layouts,
  shuffled,
  settings,
  side,
  opening,
  type Ink,
  type Design,
} from '@calastudio/sdk/document'
import { glazeKeys, strokeLimit, pointLimit, readStroke, penDials } from '@calastudio/sdk/ink'
import { lights, trace, portName } from '@calastudio/sdk/flow'

const int = (minimum: number, maximum: number, description = '') => ({
  type: 'integer',
  minimum,
  maximum,
  description,
})
const pick = (values: readonly string[]) => ({ type: 'string', enum: values })
const read = { readOnly: true, untrusted: true }
const count = side * side
const position = int(1, count, 'One-based position, reading across rows from the top left.')
const saved = int(1, pinLimit, 'One-based slot. The newest entry is first.')
const numberFields = Object.keys(settings.controls) as (keyof typeof settings.controls)[]
const fields = Object.fromEntries(
  numberFields.map(key => {
    const range = settings.controls[key]
    return [key, int(range[1], range[2], [range[0], range[4]].filter(Boolean).join(' · '))]
  }),
)
const properties = {
  title: { type: 'string', maxLength: titleLimit },
  motif: pick(motifs),
  light: pick(lights),
  ...fields,
}
const points = {
  type: 'array',
  minItems: 2,
  maxItems: 2 * pointLimit,
  items: int(0, 100),
  description: 'Alternating x and y percentages, starting at the upper left.',
}

function idle(work: Workshop) {
  if (work.previewing) throw Error('Finish or cancel the active edit first.')
}
function describe(d: Design) {
  const { strokes, ...settings } = d
  return { ...settings, strokes: strokes.length }
}

/** Commands address the same immutable document a person edits. Large data
 * is read one item at a time to keep script answers and tool replies bounded. */
export function projectCommands(work: Workshop, replaced?: () => void): AppCommand[] {
  const view = () => describe(work.design)
  const edit = (action: () => unknown, replace = false) => {
    idle(work)
    action()
    if (replace) replaced?.()
    return view()
  }
  const status = () => ({ ...view(), saved: work.pins.length, editing: work.previewing })
  const patch = (args: Arguments) => {
    if (!Object.keys(args).length) throw Error('Choose at least one setting.')
    const replace = 'turns' in args || ('inlet' in args && args.inlet !== work.design.inlet)
    return edit(() => work.patch(args as Partial<Design>), replace)
  }
  const commands: AppCommand[] = [
    command(
      'get_status',
      'Inspect project',
      'Read current settings, edit state and saved entry count. Use get_stroke for individual strokes.',
      {},
      [],
      status,
      read,
    ),
    command(
      'get_controls',
      'Inspect controls',
      'Read numeric defaults, units, limits, styles and available ink names.',
      {},
      [],
      () => ({
        controls: settings.controls,
        defaults: settings.defaults,
        motif: motifs,
        light: lights,
        ink: inks,
      }),
      read,
    ),
    command(
      'set_project',
      'Edit project',
      'Change named settings together. Omitted fields keep their current values.',
      properties,
      [],
      patch,
    ),
    command(
      'list_presets',
      'Browse presets',
      'List turns and colors presets in panel order. Indices start at one.',
      {},
      [],
      () => ({
        turns: layouts.map(p => p.name),
        colors: palettes.map(p => p.name),
      }),
      read,
    ),
    command(
      'apply_preset',
      'Apply preset',
      'Replace either turns or colors, or both together. Other settings are preserved.',
      {
        turns: int(1, layouts.length),
        colors: int(1, palettes.length),
      },
      [],
      args => {
        if (!Object.keys(args).length) throw Error('Choose at least one preset.')
        return patch({
          ...(args.turns === undefined ? {} : { turns: layouts[Number(args.turns) - 1]!.turns }),
          ...(args.colors === undefined ? {} : { colors: palettes[Number(args.colors) - 1]!.colors }),
        })
      },
    ),
    command(
      'set_colors',
      'Edit colors',
      'Set one or more colors entries using #RRGGBB values.',
      Object.fromEntries(inks.map(k => [k, { type: 'string', minLength: 7, maxLength: 7 }])),
      [],
      args => {
        if (!Object.keys(args).length) throw Error('Choose at least one ink.')
        const values = { ...work.design.colors }
        for (const [key, value] of Object.entries(args)) values[key as Ink] = String(value)
        return patch({ colors: values })
      },
    ),
    command(
      'turn',
      'Adjust one position',
      'Apply signed quarter turns at a position. The default is one positive turn.',
      { position, amount: int(-64, 64) },
      ['position'],
      args => edit(() => work.turn(Number(args.position) - 1, Number(args.amount ?? 1))),
    ),
    command(
      'set_turns',
      'Replace turns',
      'Write the entire four by four arrangement in row order. Each integer is a quarter turn.',
      { values: { type: 'array', minItems: count, maxItems: count, items: int(0, 3) } },
      ['values'],
      args => patch({ turns: args.values }),
    ),
    command(
      'seed_turns',
      'Generate turns',
      'Set reproducible turns from a 32-bit seed without changing other settings.',
      { seed: int(0, 4294967295) },
      ['seed'],
      args => patch({ turns: shuffled(Number(args.seed)) }),
    ),
    command(
      'inspect_flow',
      'Inspect flow',
      'Read the current inlet, outlet and number of bends without changing the project.',
      {},
      [],
      () => {
        const r = trace(work.design.turns, work.design.inlet)
        return { inlet: r.inlet, outlet: r.outlet, label: portName(r.outlet), bends: r.bends.length }
      },
      read,
    ),
    command(
      'get_stroke',
      'Read stroke',
      'Read one saved stroke by its one-based index.',
      { index: int(1, strokeLimit) },
      ['index'],
      args => {
        const item = work.design.strokes[Number(args.index) - 1]
        if (!item) throw Error('No stroke at this index.')
        return item
      },
      read,
    ),
    command(
      'put_stroke',
      'Add or replace stroke',
      'Omit index to append. Set index to replace an existing stroke. Supply complete x and y pairs.',
      {
        index: int(1, strokeLimit),
        ink: pick(glazeKeys),
        size: int(penDials.controls.size[1], penDials.controls.size[2]),
        repeat: { type: 'boolean' },
        points,
      },
      ['ink', 'size', 'repeat', 'points'],
      ({ index, ...args }) => {
        const items = work.design.strokes.slice()
        if (index !== undefined && Number(index) > items.length)
          throw Error('Choose an existing index, or omit it to append.')
        items[index === undefined ? items.length : Number(index) - 1] = readStroke(args)
        return patch({ strokes: items })
      },
    ),
    command(
      'remove_stroke',
      'Remove stroke',
      'Remove one stroke. Later indices move down by one.',
      { index: int(1, strokeLimit) },
      ['index'],
      args => {
        const items = work.design.strokes.slice()
        if (!items.splice(Number(args.index) - 1, 1).length) throw Error('No stroke at this index.')
        return patch({ strokes: items })
      },
    ),
    command(
      'list_saved',
      'List saved entries',
      'Read the saved titles and indices for this session.',
      {},
      [],
      () => work.pins.map((d, i) => ({ index: i + 1, title: d.title, motif: d.motif })),
      read,
    ),
    command(
      'inspect_saved',
      'Inspect saved entry',
      'Read settings for a saved entry without loading it.',
      { index: saved },
      ['index'],
      args => {
        const d = work.pins[Number(args.index) - 1]
        if (!d) throw Error('No entry at this index.')
        return describe(d)
      },
      read,
    ),
    command(
      'save_entry',
      'Keep current version',
      'Add a copy to the session. No file is written.',
      {},
      [],
      () => {
        idle(work)
        work.pin()
        return { saved: work.pins.length }
      },
    ),
    command(
      'load_entry',
      'Recall saved version',
      'Load a saved entry as one reversible edit.',
      { index: saved },
      ['index'],
      args => edit(() => work.recall(Number(args.index) - 1), true),
    ),
    command(
      'remove_entry',
      'Remove saved entry',
      'Remove a saved entry. The active settings stay unchanged.',
      { index: saved },
      ['index'],
      args => {
        idle(work)
        work.unpin(Number(args.index) - 1)
        return { saved: work.pins.length }
      },
    ),
    command(
      'reset_project',
      'Restore starting settings',
      'Restore the starting project. Keep all session entries.',
      {},
      [],
      () => edit(() => work.load(opening), true),
    ),
  ]
  // Editing commands can echo a user-supplied title as well.
  return commands.map(item => ({ ...item, annotations: { ...item.annotations, untrustedContentHint: true } }))
}

/** A script stages edits on a fresh document. Only a successful submission
 * replaces the live snapshot, so it produces at most one Undo entry. */
export function projectAutomation(work: Workshop, host: readonly AppCommand[] = [], replaced?: () => void) {
  const history = (redo: boolean) => {
    idle(work)
    if (redo ? work.canRedo : work.canUndo) {
      if (redo) work.redo()
      else work.undo()
    }
    return { canUndo: work.canUndo, canRedo: work.canRedo }
  }
  return appAutomation({
    prefix: 'cala',
    commands: [
      ...projectCommands(work, replaced),
      command('undo', 'Undo', 'Undo the last project edit.', {}, [], () => history(false), { script: false }),
      command('redo', 'Redo', 'Redo the next project edit.', {}, [], () => history(true), { script: false }),
      command(
        'get_history',
        'Inspect history',
        'Read project history availability and current revision.',
        {},
        [],
        () => ({ canUndo: work.canUndo, canRedo: work.canRedo, revision: work.revision }),
        { ...read, script: false },
      ),
      ...host,
    ],
    session: () => {
      const before = work.saved
      // Stage view resets too. A failed submission must leave the live session untouched.
      let replace = false
      const draft = new Workshop(before.design, before.pins)
      // Reads mirror a gesture in progress. An edit cannot steal its preview.
      if (work.previewing) draft.preview(work.design)
      return {
        commands: projectCommands(draft, () => {
          replace = true
        }),
        commit() {
          idle(work)
          if (before !== work.saved) throw Error('The project changed. Run the script again.')
          work.loadFolio(draft.saved)
          if (replace) replaced?.()
        },
      }
    },
  })
}
