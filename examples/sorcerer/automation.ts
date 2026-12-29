import { command, appAutomation } from '@waterfallsim/sdk/automation'
import { paint, Project } from '@sorcerersimulator/sdk/project'
import {
  moves,
  answer,
  govern,
  policies,
  useItem,
  deploy,
  tactics,
  type Move,
} from '@sorcerersimulator/sdk/rules'
import { survey, tiles, type Tile } from '@sorcerersimulator/sdk/world'
import { generate } from '@sorcerersimulator/sdk/generate'

const int = (maximum: number, minimum = 0) => ({ type: 'integer', minimum, maximum })
const enumeration = (values: readonly string[]) => ({ type: 'string', enum: values })
const read = { readOnly: true, untrusted: true }
export function commands(p: Project) {
  return [
    command(
      'status',
      'Expedition',
      'Read position, direction, objective, treasury and last event.',
      {},
      [],
      () => {
        const { world: w, run: r } = p.state
        return {
          name: w.name,
          quest: w.quest,
          floor: r.z,
          cell: r.p,
          facing: r.d,
          turn: r.turn,
          gold: r.gold,
          lore: r.lore,
          threat: r.threat,
          active: r.active,
          won: r.won,
          discussion: r.discussion,
          latest: r.log[0],
        }
      },
      read,
    ),
    command(
      'company',
      'Company',
      'Read heroes, ranks and equipment.',
      {},
      [],
      () => structuredClone(p.state.run.party),
      read,
    ),
    command(
      'route',
      'Survey',
      'Check the route to the relic ignoring damage.',
      {},
      [],
      () => survey(p.state.world),
      read,
    ),
    command(
      'creatures',
      'Creatures',
      'Read creature types and combat rules.',
      {},
      [],
      () => structuredClone(p.state.world.enemies),
      read,
    ),
    command(
      'inspect',
      'Inspect',
      'Read an authored tile by zero-based floor and cell.',
      { floor: int(11), cell: int(960) },
      ['floor', 'cell'],
      a => ({ ...p.state.world.floors[Number(a.floor)]!.cells[Number(a.cell)] }),
      read,
    ),
    command(
      'move',
      'Turn',
      'Move or act. West and east strafe relative to facing.',
      { action: enumeration(moves) },
      ['action'],
      a => p.move(a.action as Move),
    ),
    command(
      'paint',
      'Paint',
      'Replace one cell. Ref selects a zero-based catalog entry.',
      { floor: int(11), cell: int(960), kind: enumeration(tiles), ref: int(31) },
      ['floor', 'cell', 'kind'],
      a => p.edit(b => paint(b, Number(a.floor), Number(a.cell), a.kind as Tile, Number(a.ref ?? 0))),
    ),
    command(
      'generate',
      'Generate',
      'Replace the world with a seeded dungeon.',
      { seed: int(4294967295), size: int(31, 9), levels: int(12, 1) },
      ['seed'],
      a => p.replace(generate(Number(a.seed), Number(a.size ?? 15), Number(a.levels ?? 2))),
    ),
    command('select_hero', 'Select hero', 'Make a living hero active.', { index: int(5) }, ['index'], a =>
      p.choose(Number(a.index)),
    ),
    command(
      'prepare',
      'Prepare spell',
      'Ready a spell for the active hero.',
      { index: int(31) },
      ['index'],
      a =>
        p.edit(({ run: r }) => {
          r.party[r.active]!.spell = Number(a.index)
        }),
    ),
    command(
      'use_item',
      'Use item',
      'Equip or consume an item in the bag.',
      { index: int(31) },
      ['index'],
      a => p.edit(b => useItem(b.world, b.run, Number(a.index))),
    ),
    command('buy', 'Buy', 'Buy one item at a market.', { index: int(31) }, ['index'], a =>
      p.buy(Number(a.index)),
    ),
    command('answer', 'Answer', 'Reply to the pending speaker.', { index: int(5) }, ['index'], a =>
      p.edit(b => answer(b.world, b.run, Number(a.index))),
    ),
    command(
      'policy',
      'Policy',
      'Invest gold or lore in your holdings.',
      { action: enumeration(policies) },
      ['action'],
      a => p.edit(b => govern(b.world, b.run, a.action as (typeof policies)[number])),
    ),
    command('deploy', 'Deploy', 'Start tactical combat with an adjacent foe.', {}, [], () =>
      p.edit(b => deploy(b.world, b.run)),
    ),
    command(
      'order',
      'Combat order',
      'Move to an adjacent cell on the 7 × 6 field, strike, cast, wait or withdraw.',
      { action: enumeration(['move', 'strike', 'cast', 'wait', 'withdraw']), cell: int(41) },
      ['action'],
      a =>
        p.edit(b => tactics(b.world, b.run, a.action as Parameters<typeof tactics>[2], Number(a.cell ?? 0))),
    ),
    command('restart', 'Restart', 'Restore the authored world and reset progress.', {}, [], () =>
      p.restart(),
    ),
  ]
}
export function automation(project: Project) {
  return appAutomation({
    prefix: 'sorcerer',
    commands: commands(project),
    session() {
      const copy = new Project(project.state)
      return {
        commands: commands(copy),
        commit() {
          if (copy.canUndo) project.load(copy.save())
        },
      }
    },
  })
}
