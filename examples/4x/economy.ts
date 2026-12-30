import { surfaceGrowth } from '@4xsimulator/sdk/surface'
import { delight } from '@4xsimulator/sdk/voyages'
import { bonus } from '@4xsimulator/sdk/domains'
import { trait, spell, tradition, rig } from '@4xsimulator/sdk/culture'
import { faithAt, marriageTie } from '@4xsimulator/sdk/lineage'
import { grades, facilities, liveable } from '@4xsimulator/sdk/works'
import { incidence, policy } from '@4xsimulator/sdk/institutions'
import {
  basket,
  commitSupply,
  goods,
  housingSpace,
  society,
  supplyPlans,
  workforce,
  type Colony,
  type Plan,
} from '@4xsimulator/sdk/society'
import { books, closeMonth, market, post, settle, statement, tax } from '@4xsimulator/sdk/finance'
import { leadership, leadersTurn } from '@4xsimulator/sdk/leaders'
import { economies, note, research, type Faction, type Galaxy, type Planet } from '@4xsimulator/sdk/model'

export function settlementCost(f: Faction) {
  const pioneer = f.policy === 'Pioneer'
  return {
    credits: 90 - (pioneer ? 25 : 0) - 3 * f.tech.Habitats,
    ore: 55 - (pioneer ? 15 : 0) - 2 * f.tech.Habitats,
  }
}

export function upgradeCost(p: Planet) {
  return { credits: 30 + p.level * 15, ore: 25 + p.level * 10 }
}

export function researchCost(level: number) {
  return 60 + 35 * level + 12 * level ** 2
}

export function housing(p: Planet, f: Faction) {
  return housingSpace(p, f)
}

export function troopCost(n: number) {
  return { credits: Math.ceil(n / 4), ore: Math.ceil(n / 10) }
}

export function fleetCost(f: Faction, power: number) {
  const { hull, weapons, drive } = f.design
  return {
    credits: Math.ceil((power * (hull + weapons + drive + Number(!rig(f, 0)))) / 36),
    ore: Math.ceil((power * (2 * hull + weapons + drive)) / 72),
  }
}

function stationed(p: Planet) {
  return p.troops.reduce((n, count) => n + count, 0)
}

/** All garrisons shop locally, even when a different empire is paying them. */
export function troopTrade(p: Planet) {
  return Math.ceil(Math.min(stationed(p), p.population) / 8)
}

export function growth(p: Planet, f: Faction, colony?: Colony) {
  const space = Math.max(0, housing(p, f) - p.population)
  const births = p.climate === 'Gaia' ? 4 : p.climate === 'Garden' || p.climate === 'Ocean' ? 3 : 1
  const { tax, services } = books(f).budget
  const system = society(f).rules.system
  const levy = system === 'Hive' ? 0 : 1 - tax / 10
  const natural =
    system === 'Machine' ? 0 : Math.max(0, births + Math.floor(f.tech.Habitats / 2) + levy + services / 2)
  const rate =
    Math.round((natural * (colony?.comfort ?? 100)) / 100) +
    Math.floor(delight(f) / 3) +
    spell(f, 3) +
    trait(f, 2) +
    surfaceGrowth(p) +
    (colony?.change ?? (system === 'Machine' ? 1 : 0))
  const shortage = f.credits < 0 || f.ore < 0
  const pressure = Math.min(3, Math.ceil(Math.max(0, stationed(p) - p.population) / 8))
  const change =
    Math.min(space, shortage || !liveable(p, f) ? Math.min(0, rate) : rate) -
    pressure +
    (colony?.migration ?? 0)
  return Math.max(-p.population, change)
}

export function production(
  p: Planet,
  f: Faction,
  focus = p.focus,
  plan?: Plan,
  work = workforce(p, f, focus),
) {
  const impact = incidence(f, p, work, plan?.outputRate ?? 100, plan?.result.winner ?? 'Dividend')
  const labor = 1 + p.level + Math.floor(p.population / 40)
  const mining = p.richness + (p.climate === 'Volcanic' ? 2 : 0)
  const labs = p.climate === 'Gas giant' || p.climate === 'Ice' ? 2 : 1
  const governance = Math.ceil(leadership(f, 'Governor') / 2)
  const researchBonus = Math.ceil(leadership(f, 'Scientist') / 2)
  const output =
    impact.science +
    Math.floor((work.science * (plan?.scienceRate ?? 100)) / 100) +
    books(f).budget.grants / 2 +
    labs +
    Math.floor(labor / 3) +
    researchBonus +
    (f.policy === 'Scholar' ? 2 : 0) +
    (focus === 'Research' ? 2 + labor : 0)
  const science = f.credits < 0 || f.ore < 0 ? Math.floor(output / 2) : output
  const localTrade = troopTrade(p)
  return {
    credits:
      impact.totals.public +
      2 +
      labor +
      governance +
      localTrade +
      (f.policy === 'Merchant' ? 2 : 0) +
      (focus === 'Trade' ? 4 + 2 * labor : 0),
    ore:
      Math.floor((work.ore * (plan?.outputRate ?? 100)) / 100) +
      mining +
      (p.climate === 'Tomb' ? 3 : 0) +
      Math.floor(labor / 2) +
      (focus === 'Industry' ? mining + labor : 0),
    science,
    localTrade,
    governance,
    researchBonus,
    scienceLost: output - science,
  }
}

/** Planet output before fleets, freight, refining and public spending are pooled. */
function colonyOutput(g: Galaxy, f: Faction, plan: Plan, { p, work }: Colony) {
  const income = production(p, f, p.focus, plan, work)
  const worship = faithAt(g, p)?.doctrine
  if (worship === 'Stewardship') income.ore += 2
  if (worship === 'Inquiry') income.science += 2
  if (worship === 'Pilgrimage' || (worship === 'Martial order' && p.troops[p.owner])) income.credits += 2
  income.credits += delight(f) + bonus(f, 0) + tradition(f, 0) + 2 * tradition(f, 2) + 4 * tradition(f, 9)
  income.science += bonus(f, 1) + spell(f, 0) + 4 * spell(f, 9) + 2 * tradition(f, 6) + 2 * trait(f, 4)
  income.ore += 2 * tradition(f, 15) + 3 * spell(f, 7) + tradition(f, 5) + 2 * trait(f, 3)
  return income
}

function accounts(g: Galaxy, plans: Plan[]) {
  const funds = g.factions.map(() => ({
    facilityCost: 0,
    facilityCredits: 0,
    facilityOre: 0,
    facilityScience: 0,
    taxes: 0,
    excluded: 0,
    privateFees: 0,
    householdNet: 0,
    crown: 0,
    companyRents: 0,
    employed: 0,
    unemployed: 0,
    supplied: 100,
    refined: 0,
    migrants: 0,
    payroll: 0,
    credits: 0,
    ore: 0,
    science: 0,
    trade: 0,
    colonies: 0,
    population: 0,
    growth: 0,
    localTrade: 0,
    upkeepCredits: 0,
    upkeepOre: 0,
    troopCredits: 0,
    troopOre: 0,
    fleetCredits: 0,
    fleetOre: 0,
    governance: 0,
    researchBonus: 0,
    scienceLost: 0,
  }))
  for (const star of g.systems)
    for (const site of [star, ...star.planets])
      for (const work of site.works ?? []) {
        const item = facilities.find(v => v.kind === work.kind)!
        const total = funds[work.owner]!
        total.facilityCost += item.cost
        total.facilityCredits += item.credits
        const minerals = work.kind === 'Asteroid refinery' ? 2 * grades(star)[2]! : item.ore
        total.facilityOre += minerals
        total.facilityScience += item.science
        total.credits += item.credits
        total.ore += minerals
        total.science += item.science
      }
  for (const star of g.systems)
    for (const p of star.planets) {
      // The host can be unsettled. Every empire still supplies its own troops.
      p.troops.forEach((count, i) => {
        if (!count || g.factions[i]!.extinct) return
        const cost = troopCost(count)
        funds[i]!.troopCredits += cost.credits
        funds[i]!.troopOre += cost.ore
      })
    }
  for (const [id, plan] of plans.entries()) {
    const f = g.factions[id]!
    const total = funds[id]!
    const distribution = plan.households.totals
    total.excluded = distribution.excluded
    total.privateFees = distribution.fees
    total.householdNet = distribution.net
    total.crown = distribution.crown
    total.companyRents = distribution.companies
    total.employed = plan.report.employed
    total.unemployed = plan.report.idle
    total.supplied = plan.report.supplied
    total.refined = plan.refined
    total.migrants = plan.report.migrants
    total.payroll = plan.payroll
    total.ore -= 2 * plan.refined
    for (const colony of plan.colonies) {
      const { p, work } = colony
      const income = colonyOutput(g, f, plan, colony)
      total.colonies++
      total.taxes += tax(p, f, work.payroll)
      total.population += p.population
      total.growth += growth(p, f, colony)
      total.ore += income.ore
      total.credits += income.credits
      total.science += income.science
      total.localTrade += income.localTrade
      total.governance += income.governance
      total.researchBonus += income.researchBonus
      total.scienceLost += income.scienceLost
    }
  }
  for (const fleet of g.fleets) {
    const f = g.factions[fleet.owner]!
    if (f.extinct) continue
    const cost = fleetCost(f, fleet.power)
    const total = funds[fleet.owner]!
    const transported = troopCost(fleet.marines ?? 0)
    total.troopCredits += transported.credits
    total.troopOre += transported.ore
    total.fleetCredits += cost.credits
    total.fleetOre += cost.ore
  }
  funds.forEach((fund, i) => {
    if (fund.colonies)
      for (const [j, status] of g.treaties[i]!.entries()) {
        if (status === 'Trade' && j !== i && funds[j]!.colonies > 0) {
          const protectedHome = policy(g.factions[i]!).trade === 'Mercantilism'
          const protectedPartner = policy(g.factions[j]!).trade === 'Mercantilism'
          fund.trade += (protectedPartner ? 3 : protectedHome ? 7 : 5) + (marriageTie(g, i, j) ? 2 : 0)
        }
      }
    fund.upkeepCredits = fund.troopCredits + fund.fleetCredits
    fund.upkeepOre = fund.troopOre + fund.fleetOre
    fund.credits += fund.trade - fund.upkeepCredits
    fund.ore -= fund.upkeepOre
  })
  return funds.map((fund, i) => ({ ...fund, ...settle(g, i, fund) }))
}

// Annual retirements and promotions occur just before settlement. Project
// only the fields that leadersTurn edits to avoid copying charts and journals.
export function forecast(g: Galaxy) {
  const next = {
    ...g,
    turn: g.turn + 1,
    log: [],
    factions: g.factions.map(f => ({ ...f, leaders: f.leaders.map(l => ({ ...l })) })),
  }
  leadersTurn(next, true)
  const plans = supplyPlans(next)
  return { factions: next.factions, accounts: accounts(next, plans), plans }
}

// Changing a focus moves workers between jobs. Recompute supply for the
// alternative on a copy so the active row and the ledger share one forecast.
export function focusOutput(
  g: Galaxy,
  system: number,
  planet: number,
  focus: Planet['focus'],
  next: ReturnType<typeof forecast>,
) {
  const star = g.systems[system]!
  const p = star.planets[planet]!
  const f = next.factions[p.owner]!
  let plan = next.plans[p.owner]!
  if (p.focus !== focus) {
    const planets = star.planets.slice()
    planets[planet] = { ...p, focus }
    const systems = g.systems.slice()
    systems[system] = { ...star, planets }
    plan = supplyPlans({ ...g, systems, factions: next.factions, turn: g.turn + 1 })[p.owner]!
  }
  const colony = plan.colonies.find(c => c.system === system && c.planet === planet)!
  return colonyOutput(g, f, plan, colony)
}

export function monthlyIncome(g: Galaxy, factionIndex = g.player) {
  return forecast(g).accounts[factionIndex]!
}

function nextProject(f: Faction) {
  if (f.tech[f.project] === 10) f.project = research.find(key => f.tech[key] < 10) ?? f.project
}

/** Forecasts use opening populations, so growth and new discoveries affect next month's income. */
export function economyTurn(g: Galaxy) {
  const plans = supplyPlans(g)
  const funds = accounts(g, plans)
  const price = market(g).ask
  const asks = basket()
  for (const k of goods) asks[k] = market(g, k, plans).ask
  for (const [id, plan] of plans.entries())
    for (const colony of plan.colonies) {
      const p = colony.p
      p.population += growth(p, g.factions[id]!, colony)
      p.cohorts = colony.work.cohorts
    }
  g.factions.forEach((f, i) => {
    if (f.extinct) {
      if (f.finance) {
        f.finance.orders = f.finance.volume = 0
        f.finance.society.orders = basket()
        f.finance.society.volume = basket()
      }
      return
    }
    const income = funds[i]!
    const inDebt = f.credits < 0 || f.ore < 0
    closeMonth(g, i, statement(g, i, income, g.turn, price))
    commitSupply(g, i, plans[i]!, asks)
    if (inDebt !== (f.credits < 0 || f.ore < 0))
      note(g, f.name + (inDebt ? ' cleared its debt.' : ' exhausted its reserves.'))
    f.science = Math.min(1e9, f.science + income.science)
    nextProject(f)
    const cost = researchCost(f.tech[f.project])
    if (!income.colonies || f.tech[f.project] === 10 || f.science < cost) return
    f.science -= cost
    f.tech[f.project]++
    note(g, `${f.name} completed ${f.project} ${f.tech[f.project]}.`)
    nextProject(f)
  })
}

function target(g: Galaxy, system: number, planet: number) {
  const p = g.systems[system]?.planets[planet]
  if (!Number.isInteger(system) || !Number.isInteger(planet) || !p) throw Error('Choose an existing planet.')
  return p
}

export function settlementIssue(g: Galaxy, system: number, planet: number, id = g.player) {
  const p = target(g, system, planet)
  if (p.owner !== -1) return 'A colony already occupies this planet.'
  if (!liveable(p, g.factions[id])) return 'This world needs a Habitat. Use a sealed colony pod.'
  if (g.factions[id]!.extinct) return 'Choose an active empire to establish a colony.'
  return ''
}

export function colonize(g: Galaxy, system: number, planet: number, id = g.player, prepaid = false) {
  const issue = settlementIssue(g, system, planet, id)
  if (issue) throw Error(issue)
  const f = g.factions[id]!
  const p = g.systems[system]!.planets[planet]!
  const cost = settlementCost(f)
  if (!prepaid) post(g, id, 'Settlement', p.name, -cost.credits, -cost.ore)
  const surveys = g.systems[system]!.surveyed
  if (!surveys.includes(id)) surveys.push(id)
  p.owner = id
  p.population = Math.max(12, p.population)
  note(g, `${f.name} settled ${p.name} in ${g.systems[system]!.name}.`)
}

export function upgradeIssue(g: Galaxy, system: number, planet: number) {
  const p = target(g, system, planet)
  if (p.owner < 0) return 'Choose a settled planet.'
  if (p.level >= 10) return 'Infrastructure is complete.'
  return ''
}

export function upgrade(g: Galaxy, system: number, planet: number) {
  const issue = upgradeIssue(g, system, planet)
  if (issue) throw Error(issue)
  const p = g.systems[system]!.planets[planet]!
  const cost = upgradeCost(p)
  post(g, p.owner, 'Infrastructure', p.name, -cost.credits, -cost.ore)
  p.level++
  note(g, `${p.name} infrastructure reached level ${p.level}.`)
}

export function setFocus(g: Galaxy, system: number, planet: number, focus: Planet['focus']) {
  const p = target(g, system, planet)
  if (p.owner < 0) throw Error('Choose a settled planet.')
  if (!economies.includes(focus)) throw Error('Unknown production focus.')
  p.focus = focus
}

export function setProject(g: Galaxy, project: Faction['project']) {
  const f = g.factions[g.player]!
  if (!research.includes(project) || f.tech[project] >= 10)
    throw Error('Choose an unfinished research branch.')
  f.project = project
}

/** Keep local labour, tax and supply figures on the same projection as the realm ledger. */
export function planetAccount(
  g: Galaxy,
  system: number,
  planet: number,
  projection?: ReturnType<typeof forecast>,
) {
  const p = g.systems[system]!.planets[planet]!
  const id = p.owner
  if (id < 0 || g.factions[id]!.extinct) return
  const next = projection ?? forecast(g),
    plan = next.plans[id]!,
    f = next.factions[id]!
  const index = plan.colonies.findIndex(c => c.p === p)
  const colony = plan.colonies[index]!
  const income = colonyOutput(g, f, plan, colony)
  const cost = troopCost(p.troops[id]!)
  const works = (p.works ?? []).filter(w => w.owner === id).map(w => facilities.find(v => v.kind === w.kind)!)
  const building = works.reduce(
    (b, v) => ({
      credits: b.credits + v.credits - v.cost,
      ore: b.ore + v.ore,
      science: b.science + v.science,
    }),
    { credits: 0, ore: 0, science: 0 },
  )
  const { services, grants } = books(f).budget
  const taxes = tax(p, f, colony.work.payroll)
  return {
    building,
    taxes,
    services,
    grants,
    science: income.science + building.science,
    f,
    colony,
    income,
    cost,
    households: plan.accounts[index]!,
    realm: next.accounts[id]!,
    credits: income.credits + building.credits + taxes - cost.credits - services - grants,
    ore: income.ore + building.ore - cost.ore,
    growth: growth(p, f, colony),
    access: plan.access,
  }
}

export function setPopulation(g: Galaxy, system: number, planet: number, n: number) {
  const p = g.systems[system]?.planets[planet]
  if (!p || p.owner < 0) throw Error('Settle the planet before changing its population.')
  if (!Number.isInteger(n) || n < 0 || n > 1000) throw Error('Choose 0 to 1,000 residents.')
  note(g, p.name + ' · Population changed from ' + p.population + ' to ' + n + '.')
  p.population = n
}
