import { html, svg } from 'lit'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { spell } from '@4xsimulator/sdk/culture'
import { capital } from '@4xsimulator/sdk/domains'
import { monthlyIncome } from '@4xsimulator/sdk/economy'
import { signed } from '@4xsimulator/sdk/finance-ui'
import { assignCommand, explore, hull, spawnFleet, strength } from '@4xsimulator/sdk/fleet'
import { choose } from '@4xsimulator/sdk/leaders'
import type { Desk, Galaxy } from '@4xsimulator/sdk/model'
import { deposit, launch, luxuries } from '@4xsimulator/sdk/voyages'

export interface Armada {
  system: number
  planet: number
  wings: number
  ships: number
  science: number
  miners: number
  orders: 'survey' | 'hold' | 'vacant'
}

const capacity = 512
export const perWing = Math.floor(9999 / hull)
export const orders = ['survey', 'hold', 'vacant'] as const
const orderNames = {
  survey: 'Staff ships · Auto survey',
  hold: 'Staff ships · Hold position',
  vacant: 'Leave commands vacant',
}

function issue(g: Galaxy, id: number, plan: Armada) {
  const { system, planet, wings, ships, science, miners } = plan
  const f = g.factions[id]
  if (!Number.isInteger(id) || !f || f.extinct) return 'Choose an active realm.'
  if (
    !Number.isInteger(system) ||
    !Number.isInteger(planet) ||
    g.systems[system]?.planets[planet]?.owner !== id
  )
    return 'Choose a colony of this realm.'
  if (![wings, science, miners].every(n => Number.isInteger(n) && n >= 0))
    return 'Choose whole numbers of wings and ships.'
  if (!Number.isInteger(ships) || ships < 1 || ships > perWing)
    return 'Choose 1 to ' + perWing + ' warships per wing.'
  if (!orders.includes(plan.orders)) return 'Choose command orders.'
  const count = wings + science + miners
  if (!count) return 'Add a wing, science ship or mining ship.'
  const slots = capacity - g.fleets.length
  if (count > slots)
    return (
      'Fleet slots needed · ' + count + ' of ' + slots + ' available. Each wing or civilian ship uses one.'
    )
  if (count > Number.MAX_SAFE_INTEGER - 1 - g.nextFleet) return 'Too few fleet IDs remain.'
  return ''
}

export function launchArmada(g: Galaxy, id: number, plan: Armada) {
  const problem = issue(g, id, plan)
  if (problem) throw Error(problem)
  const { system, planet, wings, ships, science, miners, orders } = plan
  const f = g.factions[id]!
  const available = (role: 'General' | 'Scientist') =>
    f.leaders
      .flatMap((l, i) => (l.role === role && l.command === undefined && orders !== 'vacant' ? [i] : []))
      .sort((a, b) => f.leaders[b]!.skill - f.leaders[a]!.skill)
  const generals = available('General')
  const scientists = available('Scientist')
  // The launch operations read the current player. Keep the original galaxy
  // identity for the chronicle and restore the player before any forecast.
  const player = g.player
  try {
    g.player = id
    for (let i = 0; i < wings + science; i++) {
      const surveyor = i >= wings
      const officer = surveyor ? scientists[i - wings] : generals[i]
      const name = (surveyor ? 'Star Scribe ' : 'Sunlance ') + g.nextFleet
      spawnFleet(g, system, name, surveyor ? hull : ships * hull, surveyor)
      const fleet = g.fleets.at(-1)!
      fleet.site = planet
      if (officer !== undefined) {
        assignCommand(g, fleet.id, officer)
        if (surveyor && orders === 'survey') explore(g, fleet.id)
      }
    }
    for (let i = 0; i < miners; i++) launch(g, system, 'Mining')
  } finally {
    g.player = player
  }
  return {
    generals: Math.min(generals.length, wings),
    scientists: Math.min(scientists.length, science),
  }
}

export function previewArmada(g: Galaxy, id: number, plan: Armada) {
  const problem = issue(g, id, plan)
  if (problem) throw Error(problem)
  const f = g.factions[id]!
  const star = g.systems[plan.system]!
  // Isolate the only existing records touched by launch and assignment.
  const draft: Galaxy = {
    ...g,
    fleets: [...g.fleets],
    log: [],
    systems: [...g.systems],
    factions: [...g.factions],
  }
  draft.systems[plan.system] = { ...star, surveyed: [...star.surveyed] }
  draft.factions[id] = { ...f, leaders: f.leaders.map(l => ({ ...l })) }
  const command = launchArmada(draft, id, plan)
  const added = draft.fleets.slice(g.fleets.length)
  const belt = deposit(star, -3)!
  return {
    ...command,
    count: plan.wings * plan.ships + plan.miners + plan.science,
    strength: added.reduce((total, fleet) => total + strength(draft, fleet), 0),
    luxury: luxuries[belt.type]!,
    yield: plan.miners * (belt.amount + spell(f, 11)),
    before: monthlyIncome(g, id),
    after: monthlyIncome(draft, id),
  }
}

const charters = [
  { name: 'Sun guard', wings: 2, ships: 4, science: 0, miners: 0 },
  { name: 'Star atlas', wings: 1, ships: 3, science: 1, miners: 1 },
  { name: 'Gem guild', wings: 1, ships: 2, science: 0, miners: 3 },
] as const

function pennant(index: number) {
  return svg`<svg viewBox="0 0 88 48" width="76" height="44" style="max-width:100%" aria-hidden="true">
    <path fill="#ffdf9b" d="M10 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1zM75 3l1 4 4 1-4 1-1 4-1-4-4-1 4-1z"/>
    <path stroke="#b6e6ff" opacity=".7" d="M6 27h17M13 34h19M11 38h7"/>
    <circle cx="37" cy="24" r="22" fill="var(--realm-color)" opacity=".16"/>
    <path stroke="#ffdc9f" stroke-width="1.5" d="M41 36V4m0 4L28 5l13-1M24 35V17"/>
    <path fill="var(--realm-color)" stroke="#f4e6c7" d="M26 18q7 4 10 12H26z"/>
    ${
      [
        svg`<path fill="#ffe7b1" d="M44 7q18 9 16 22H44q5-10 0-22Z"/>
        <path fill="var(--realm-color)" stroke="#ffedcb" d="M64 13l9 14-10 2z"/>
        <path fill="#cf9050" d="M15 25l14 7h27l26-9-19 14-29 5-13-6z"/>`,
        svg`<path fill="#fff2cd" d="M44 6l22 17-22 6z"/>
        <circle cx="60" cy="24" r="8" fill="#0a2135" stroke="#f3c588"/>
        <ellipse cx="60" cy="24" rx="12" ry="3" fill="none" stroke="#85f6e4" transform="rotate(-35 60 24)"/>
        <circle cx="60" cy="24" r="2" fill="#fff"/>
        <path fill="#dba659" d="M18 27l13 5h31l13-3-14 9-27 2-10-4z"/>`,
        svg`<path fill="#ffe4ac" d="M43 7l13 9H43z"/>
        <path stroke="#fca" fill="#6fe4cb" d="M43 33l3-11 4 2 3 10zm11 0 2-14 5-2 2 15zm10-1 4-8 4 1-2 7z"/>
        <path fill="#d89d58" d="M15 29l10 3h49l-6 10H31z"/>`,
      ][index]
    }
    <path stroke="#322233" stroke-width="2" stroke-dasharray="3 3" d="M33 36h24"/>
  </svg>`
}

function forecast(g: Galaxy, id: number, plan: Armada) {
  const {
    before,
    after,
    count,
    strength,
    generals,
    scientists,
    luxury,
    yield: output,
  } = previewArmada(g, id, plan)
  const short = after.closing < 0 || g.factions[id]!.ore + after.ore < 0
  const credits = after.fleetCredits - before.fleetCredits
  const command = [
    plan.wings && 'Generals ' + generals + '/' + plan.wings,
    plan.science && 'Scientists ' + scientists + '/' + plan.science,
    plan.orders === 'survey' && scientists && 'Auto survey on',
  ]
    .filter(Boolean)
    .join(' · ')
  const net = (n: number) => html`<b class=${n < 0 ? 'danger' : ''}>${signed(n)}</b>`
  return html`<div class="card" style="font-variant-numeric:tabular-nums">
    <strong>${count.toLocaleString()} ${count === 1 ? 'ship' : 'ships'} · ${strength.toLocaleString()} combat strength</strong>
    ${command ? html`<p>${command}${plan.orders !== 'vacant' ? ' · Unassigned officers only' : ''}</p>` : null}
    ${scientists < plan.science ? html`<small class="danger">Science ships without a scientist must stay in port and still cost upkeep.</small>` : null}
    ${output ? html`<p>Belt harvest · ${luxury} × ${output} per month</p>` : null}
    <table style="table-layout:fixed;width:100%;text-align:right;font-size:13px">
      <thead><tr><th style="text-align:left;width:38%" scope="col">Monthly net</th>
        <th scope="col">Current</th><th scope="col">With ships</th></tr></thead>
      <tbody>
        <tr><th style="text-align:left" scope="row">Credits</th><td>${signed(before.credits)}</td><td>${net(after.credits)}</td></tr>
        <tr><th style="text-align:left" scope="row">Ore</th><td>${signed(before.ore)}</td><td>${net(after.ore)}</td></tr>
      </tbody>
    </table>
    <small>No launch fee. Monthly upkeep rises by ${credits} ${credits === 1 ? 'credit' : 'credits'} and ${after.fleetOre - before.fleetOre} ore.</small>
    ${short ? html`<small class="danger">Reserves would fall below zero. Ships risk losing hull each month.</small>` : null}
  </div>`
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let berth: [number, number] | undefined
  let composition: Omit<Armada, 'system' | 'planet'> = { ...charters[1], orders: 'survey' }
  const change = (patch: Partial<typeof composition>) => {
    composition = { ...composition, ...patch }
    d.refresh()
  }
  return () => {
    const g = d.game
    const id = realm()
    const home = capital(g, id)
    if (!home) return html`<p>This realm needs a colony to launch ships.</p>`
    const ports = g.systems.flatMap((s, system) =>
      s.planets.flatMap((p, planet) =>
        p.owner === id ? [{ system, planet, label: p.name + ' · ' + s.name }] : [],
      ),
    )
    const [system, planet] = berth ?? home
    const location = ports.findIndex(p => p.system === system && p.planet === planet)
    // A captured colony must not silently redirect an order to another world.
    const labels = ports.map(p => p.label)
    if (location < 0) labels.push('Choose a new launch colony')
    const plan: Armada = { ...composition, system, planet }
    const problem = issue(g, id, plan)
    const choices = plan.science ? orders : orders.slice(1)
    const apply = () => {
      if (problem || realm() !== id) return
      d.edit(next => launchArmada(next, id, plan), 'Launched ships at ' + ports[location]!.label)
    }
    const field = (key: 'wings' | 'ships' | 'science' | 'miners', label: string, tip: string) =>
      numberField(
        label,
        plan[key],
        key === 'ships' ? 1 : 0,
        key === 'ships' ? perWing : capacity,
        tip,
        n => change({ [key]: n }),
        true,
      )
    return html`
      ${choose('Launch colony', labels, location < 0 ? ports.length : location, i => {
        const port = ports[i]
        if (!port) return
        berth = [port.system, port.planet]
        d.refresh()
      })}
      <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px">
        ${charters.map(
          (
            c,
            i,
          ) => html`<button style="display:grid;justify-items:center;gap:2px;padding:5px 2px;font-size:12px"
            title=${c.wings * c.ships + ' warships · ' + c.science + ' science · ' + c.miners + ' mining'}
            aria-pressed=${plan.wings === c.wings && plan.ships === c.ships && plan.science === c.science && plan.miners === c.miners}
            @click=${() => change(c)}>${pennant(i)}${c.name}</button>`,
        )}
      </div>
      <div class="grid">
        ${field('wings', 'Warship wings', 'Each wing moves as one fleet. Set zero for civilian ships only.')}
        ${field('ships', 'Ships per wing', 'Each warship contributes ' + hull + ' hull.')}
        ${field('science', 'Science ships', 'Each needs one scientist to set sail.')}
        ${field('miners', 'Mining ships', 'Each works the local asteroid belt.')}
      </div>
      ${
        plan.wings || plan.science
          ? choose(
              'Command orders',
              choices.map(key => orderNames[key]),
              Math.max(0, choices.indexOf(plan.orders)),
              i => change({ orders: choices[i]! }),
            )
          : null
      }
      ${problem ? html`<p role="status" class="danger">${problem}</p>` : forecast(g, id, plan)}
      <button class="primary" ?disabled=${!!problem} @click=${apply}>Launch armada</button>
    `
  }
}
