import { ministry, factions } from '@4xsimulator/sdk/diet'
import { note, type Faction, type Galaxy } from '@4xsimulator/sdk/model'
import { adult } from '@4xsimulator/sdk/lineage'
import { post } from '@4xsimulator/sdk/finance'

export const charters = [
  ['Charter of the Boroughs', 'Town councils add 1 commercial credit per colony.'],
  ['Feudal Tenure', 'A landed title with a living holder yields 3 extra ore on that estate.'],
  ['Guild Monopoly', 'Guilds add 4 commerce per colony but charge every household an extra toll.'],
  ['College of Artificers', 'Workshops add 1 science per colony.'],
  ['Patent of the Mill', 'The analytical engine can turn twice more each month.'],
  ['Royal Packet', 'Couriers shave one month off every leg of a diplomatic voyage.'],
] as const
export const virtues = [
  ['Steward of the Seal', 'The ruler audits the rent rolls for 2 commerce per colony.'],
  ['Almoner', 'The ruler opens the granaries, easing hardship by one point.'],
  ['Master of the Mint', 'Mint inspectors recover 3 ore per colony.'],
  ['Natural Philosopher', 'The court contributes 2 science per colony.'],
  ['Keeper of the Tables', 'An expert mathematician permits two more engine turns per month.'],
  ['Silver Tongue', 'When this ruler travels in person, foreign courts waive the treaty gift.'],
] as const
export const parent = (i: number) => (i % 3 ? i - (i % 3) : -1)
export const civicCost = (i: number) => (parent(i) < 0 ? 20 : 35)
export const seat = (g: Galaxy, i: number) => g.archive?.titles.find(t => t.realm === i && t.seat === -1)
export const sovereign = (g: Galaxy, i: number) => seat(g, i)?.holder ?? -1
export function validTree(tree: number[]) {
  return (
    Array.isArray(tree) &&
    tree.length <= 3 &&
    new Set(tree).size === tree.length &&
    tree.every(
      i =>
        Number.isInteger(i) && i >= 0 && i < charters.length && (parent(i) < 0 || tree.includes(parent(i))),
    )
  )
}
export function enact(g: Galaxy, i: number, personal: boolean, k: number) {
  const f = g.factions[i],
    holder = sovereign(g, i)
  const p = g.archive?.people[holder]
  if (!f || f.extinct) throw Error('Choose a living realm.')
  if (personal && (!p || !adult(g, holder) || f.airship?.passenger === holder))
    throw Error('The ruler must be of age and present at court.')
  const old = (personal ? p?.virtues : f.charters) ?? []
  const had = old.includes(k)
  const tree = had ? old.filter(n => n !== k) : [...old, k]
  if (!validTree(tree)) throw Error('Keep at most three seals and their founding privileges.')
  const title = (personal ? virtues : charters)[k]![0]
  if (!had) {
    if (f.credits < civicCost(k)) throw Error('The exchequer cannot afford that seal.')
    post(g, i, 'Infrastructure', title, -civicCost(k))
  }
  if (personal) p!.virtues = tree
  else f.charters = tree
  note(g, (personal ? p!.name : f.name) + (had ? ' relinquished ' : ' adopted ') + title + '.')
}
export function privileges(g: Galaxy, i: number) {
  const f = g.factions[i]!,
    k = sovereign(g, i)
  const away = k >= 0 && f.airship?.passenger === k
  const person = g.archive?.people[k]
  const learned = (!away && adult(g, k) ? person?.virtues : undefined) ?? []
  const has = (n: number) => Number(learned.includes(n))
  const law = (n: number) => Number(f.charters?.includes(n) ?? false)
  const faith = g.archive?.states[i]
  const groups = factions(g, i)
  const people = groups.reduce((a, b) => a + b.people, 0)
  const consent = people ? Math.round(groups.reduce((a, b) => a + b.people * b.approval, 0) / people) : 50
  const unrest = consent < 35 && !!f.blend
  const element = (n: number) => f.blend?.[n] ?? 0
  return {
    away,
    consent,
    unrest,
    commerce:
      2 * ministry(f, 0) +
      element(6) +
      element(4) +
      law(0) +
      4 * law(2) +
      2 * has(0) +
      (f.government === 'Council of Syndics' ? 4 : 0),
    ore: 2 * ministry(f, 3) + element(7) + 3 * has(2),
    fiefs: law(1) > 0,
    toll: law(2) * 25 + (f.government === 'Council of Syndics' ? 35 : 0),
    science:
      2 * ministry(f, 2) +
      element(3) +
      law(3) +
      2 * has(3) +
      (f.government === 'Arcane Despotate' ? Math.min(5, 1 + (f.codex?.magic.length ?? 0)) : 0),
    relief: has(1) + element(1) + element(2) - Number(unrest),
    faith: f.government === 'Theocracy' ? faith : undefined,
    turns: 2 * has(4) + 2 * law(4) + (f.government === 'Chancery of Engines' ? 4 : 0),
    courier: law(5),
  }
}

export const decks = ['Almanac', 'Customs roll', 'Assay tables', 'Idle'] as const
export const cards = ['Add clerks', 'Add scholars', 'Double', 'Halve', 'Subtract one', 'Square'] as const
export type Machine = { deck: number; cards: number[] }
export function commission(g: Galaxy, i: number) {
  const f = g.factions[i]!
  if (f.extinct || f.engine || f.credits < 65 || f.ore < 28)
    throw Error('One engine per realm. Requires 65 mana and 28 ore.')
  post(g, i, 'Infrastructure', 'Analytical engine', -65, -28)
  f.engine = { deck: 0, cards: [0, 2, 1, 3] }
  note(g, f.name + ' commissioned an analytical engine.')
}
export function calculate(
  f: Faction,
  clerks: number,
  scholars: number,
  bonus: number,
  energy: number,
  alloys: number,
) {
  const engine = f.engine
  let register = 0
  const trace = (engine?.cards ?? []).map(card => {
    register = Math.min(
      9999,
      [
        register + clerks,
        register + scholars,
        register * 2,
        Math.floor(register / 2),
        Math.max(0, register - 1),
        register ** 2,
      ][card]!,
    )
    return register
  })
  const capacity = 4 + bonus
  const turns =
    engine && engine.deck !== 3 && clerks && scholars
      ? Math.min(capacity, register, Math.floor(energy / 2), alloys * 4)
      : 0
  const issue = !engine
    ? 'No engine'
    : engine.deck === 3
      ? 'Mill stopped'
      : !clerks || !scholars
        ? 'Needs both planning and laboratory staff'
        : !register
          ? 'Empty register'
          : energy < 2
            ? 'Power shortage'
            : !alloys
              ? 'No alloys for repairs'
              : 'Mill in service'
  return {
    clerks,
    scholars,
    trace,
    capacity,
    turns,
    issue,
    energy: turns * 2,
    alloys: Math.ceil(turns / 4),
    science: engine?.deck === 0 ? turns : 0,
    commerce: engine?.deck === 1 ? turns * 2 : 0,
    ore: engine?.deck === 2 ? turns : 0,
  }
}
