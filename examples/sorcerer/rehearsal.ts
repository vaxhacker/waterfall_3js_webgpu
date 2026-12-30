import { blankWorld } from '@sorcerersimulator/sdk/generate'
import { book, Project, type Book } from '@sorcerersimulator/sdk/project'
import { ahead, deploy } from '@sorcerersimulator/sdk/rules'
import { cell, number } from '@sorcerersimulator/sdk/world'

export type Encounter = 'tactics' | 'discussion'

/** An independent one-room test with the company's gear, ranks and spells.
 * Rest the party, keep their resources and start a fresh clock and local history.
 */
export function rehearse(source: Book, kind: Encounter, index: number): Project {
  const combat = kind === 'tactics'
  number(index, (combat ? source.world.enemies : source.world.events).length - 1)
  const stage = book(blankWorld(9, 1, source.world))
  const { world, run } = stage
  const current = source.run
  run.party = current.party.map((hero, i) => ({
    ...hero,
    hp: world.heroes[i]!.hp,
    mana: world.heroes[i]!.mana,
  }))
  run.bag = [...current.bag]
  const { gold, tech, lore, threat, active, key } = current
  Object.assign(run, { gold, tech, lore, threat, active, key })
  if (combat) {
    world.floors[0]!.cells[ahead(world, run)] = cell('enemy', index)
    deploy(world, run)
    run.log = ['Practice against ' + world.enemies[index]!.name]
  } else {
    run.discussion = index
    run.log = ['Rehearsing with ' + world.events[index]!.speaker]
  }
  return new Project(stage)
}
