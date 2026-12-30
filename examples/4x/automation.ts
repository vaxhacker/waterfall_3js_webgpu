import { adult, living } from '@4xsimulator/sdk/lineage'
import { appoint, doctrine, elements, factions, ministries, opinion, validBlend } from '@4xsimulator/sdk/diet'
import {
  cards,
  charters,
  civicCost,
  commission,
  decks,
  enact,
  parent,
  privileges,
  sovereign,
  virtues,
} from '@4xsimulator/sdk/privileges'
import { assay, corridor, luxuries, openRoute } from '@4xsimulator/sdk/caravans'
import {
  answers,
  audience,
  buildPacket,
  decide,
  depart,
  envoys,
  journey,
  recall,
} from '@4xsimulator/sdk/airships'
import { draftCouncil, seatCouncil, priorities as councilGoals } from '@4xsimulator/sdk/cabinet'
import { signEstates } from '@4xsimulator/sdk/baronies'
import { adopt as adoptFaith, adoptions } from '@4xsimulator/sdk/creed'
import { learnPath } from '@4xsimulator/sdk/grimoires'
import { launchArmada, orders as armadaOrders, perWing } from '@4xsimulator/sdk/armada'
import { queueWorks, projects as publicProjects } from '@4xsimulator/sdk/publicworks'
import { replaceGalaxy } from '@4xsimulator/sdk/actions'
import { causes, terms, declare, peace, warScore, grantFief, appease } from '@4xsimulator/sdk/fealty'
import {
  capital,
  ministries as officesOfState,
  appointMinister,
  bonus,
  seats,
  moveCapital,
  syncDomains,
} from '@4xsimulator/sdk/domains'
import { study, paths, topics, scheme, missions, change, traits, rigs } from '@4xsimulator/sdk/culture'
import { assignCommand, explore, mergeStack, splitStack } from '@4xsimulator/sdk/fleet'
import {
  deposit,
  scanned,
  luxuries as minerals,
  launch,
  sell,
  embarkTour,
  contests,
  purposes,
} from '@4xsimulator/sdk/voyages'
import { plans, enqueue, manage, settlePod, loadPod, geology } from '@4xsimulator/sdk/colonies'
import { moveTo, embark, muster } from '@4xsimulator/sdk/muster'
import { improve, facilities } from '@4xsimulator/sdk/works'
import { kinship } from '@4xsimulator/sdk/kinship'
import { familyStats } from '@4xsimulator/sdk/pedigree'
import {
  marry,
  divorce,
  adopt,
  conceive,
  health,
  invest,
  rule,
  doctrines,
  setCourtship,
  spouse,
  years,
} from '@4xsimulator/sdk/lineage'
import {
  classPay,
  castes,
  charter,
  constitutions,
  customs,
  governments,
  mandates,
  policy,
  reform,
  regimes,
  titles,
  vote,
} from '@4xsimulator/sdk/institutions'
import {
  commodities,
  configure,
  deposits,
  distributions,
  jobs,
  priorities,
  profiles,
  resources,
  setPriority,
  setResource,
  society,
  supplyPlans,
  systems,
} from '@4xsimulator/sdk/society'
import {
  bond,
  books,
  deal,
  dealGoods,
  quoteGoods,
  journal,
  market,
  quote,
  setBudget,
  setReserves,
  statements,
} from '@4xsimulator/sdk/finance'
import { appAutomation, command } from '@waterfallsim/sdk/automation'
import {
  collectNotes,
  climates,
  economies,
  neighbours,
  note,
  policies,
  relations,
  research,
  type Desk,
  type Galaxy,
} from '@4xsimulator/sdk/model'
import { addFaction, addPlanet, generate } from '@4xsimulator/sdk/genesis'
import { environment, setSurface, surfaceGrowth } from '@4xsimulator/sdk/surface'
import {
  colonize,
  upgrade,
  setFocus,
  setProject,
  monthlyIncome,
  planetAccount,
  setPopulation,
} from '@4xsimulator/sdk/economy'
import { buildFleet, order, route, spawnFleet } from '@4xsimulator/sdk/fleet'
import { setRelation, councilPowers, fullAutonomy } from '@4xsimulator/sdk/council'
import { directives, schedule, cancel } from '@4xsimulator/sdk/decrees'
import { signals, observed } from '@4xsimulator/sdk/watches'
import { interval, target } from '@4xsimulator/sdk/chronometer'

const integer = (maximum: number, description: string, minimum = 0) =>
  ({ type: 'integer', minimum, maximum, description }) as const
const choice = <T extends string>(values: readonly T[]) => ({ type: 'string', enum: values }) as const
const text = { type: 'string', minLength: 1, maxLength: 48 } as const
const faction = integer(11, 'Zero-based faction index from get_status.')
const person = integer(99999, 'Person ID from get_court().people.results.')
const symbols = elements.map(([symbol]) => symbol)
const offices = ministries.map(([office]) => office)
const civics = [charters, virtues].flatMap((tree, group) =>
  tree.map(([civic], index) => ({
    civic,
    index,
    personal: group === 1,
    mana: civicCost(index),
    requires: tree[parent(index)]?.[0] ?? null,
  })),
)
const system = integer(239, 'Zero-based system index from list_systems.')
const planet = integer(7, 'Zero-based planet index within get_system().planets.')
const fleet = integer(Number.MAX_SAFE_INTEGER - 1, 'Fleet id from list_fleets.')
const offset = integer(512, 'First result to return, starting at zero.')
const world = { system, planet }
const troops = integer(1_000_000, 'Troops stationed here for this faction. Zero removes them.')
const reserve = integer(1e9, 'Signed balance. A negative amount starts in debt.', -1e9)
const moduleLevel = integer(5, 'Component rating across all ships of this faction.', 1)
const flag = { type: 'boolean' } as const
const read = true
const write = false

type Value<F> = F extends { enum: readonly (infer V)[] }
  ? V
  : F extends { type: 'string' }
    ? string
    : F extends { type: 'boolean' }
      ? boolean
      : number
type Input<P, K extends keyof P> = { [F in K]: Value<P[F]> } & { [F in Exclude<keyof P, K>]?: Value<P[F]> }

function at<T>(records: T[], index: number, label: string) {
  const item = records[index]
  if (!item) throw Error('Unknown ' + label + ' index ' + index)
  return item
}

function page<T>(items: T[], start = 0) {
  const end = start + 10
  return {
    total: items.length,
    results: items.slice(start, end),
    ...(end < items.length && { nextOffset: end }),
  }
}

function patch<T extends object>(target: T, fields: Partial<T>) {
  if (!Object.keys(fields).length) throw Error('Supply at least one field to change.')
  return Object.assign(target, fields)
}

function activeFaction(g: Galaxy, id: number) {
  const f = at(g.factions, id, 'faction')
  if (f.extinct) throw Error('Restore this empire before issuing orders.')
  return f
}

function civicStatus(g: Galaxy, faction: number, entry: (typeof civics)[number]) {
  const tree = entry.personal
    ? g.archive?.people[sovereign(g, faction)]?.virtues
    : g.factions[faction]!.charters
  return tree?.includes(entry.index) ?? false
}

function court(g: Galaxy, faction: number, offset: number) {
  const f = at(g.factions, faction, 'faction')
  const ruler = sovereign(g, faction)
  const records = g.archive?.people ?? []
  const ids: number[] = []
  records.forEach((p, id) => {
    if (p.realm === faction && living(p)) ids.push(id)
  })
  const people = page(ids, offset)
  const { consent, unrest } = privileges(g, faction)
  return {
    faction,
    government: f.government,
    familyRecords: !!g.archive,
    ruler,
    consent,
    unrest,
    people: {
      ...people,
      results: people.results.map(id => ({
        id,
        person: id,
        name: records[id]!.name,
        age: years(g, records[id]!),
        adult: adult(g, id),
        element: symbols[doctrine(g, id)],
        opinion: ruler >= 0 && id !== ruler ? opinion(g, id, ruler).value : null,
        away: f.airship?.passenger === id,
      })),
    },
    capital: capital(g, faction),
    council: officesOfState.map((office, i) => ({ office, person: seats(f)[i], bonus: bonus(f, i) })),
    visit: f.visits ?? null,
    contacts: f.contacts ?? [],
    games: f.games ?? [],
    titles: g.archive?.titles.filter(t => t.realm === faction),
    ministries: offices.map((office, i) => ({ office, person: f.ministers?.[i] ?? -1 })),
    elements: factions(g, faction).map((group, i) => ({
      element: symbols[i],
      name: elements[i]![1],
      opposite: symbols[i ^ 1],
      stance: elements[i]![2],
      ...group,
      minister: group.minister ?? false,
    })),
    civics: civics.map(entry => ({ ...entry, enabled: civicStatus(g, faction, entry) })),
  }
}

function station(g: Galaxy, faction: number, system: number, planet: number, troops: number) {
  activeFaction(g, faction)
  const target = at(at(g.systems, system, 'system').planets, planet, 'planet')
  target.troops[faction] = troops
}

function surfaceReport(g: Galaxy, system: number, planet: number) {
  const p = at(at(g.systems, system, 'system').planets, planet, 'planet')
  return {
    system,
    planet,
    name: p.name,
    modified: !!p.surface,
    growthModifier: surfaceGrowth(p),
    ...environment(g, system, planet),
  }
}

/** A detached sample stays valid after the next simulated month. */
function snapshot(g: Galaxy, faction: number) {
  const f = at(g.factions, faction, 'faction')
  let troops = 0
  for (const system of g.systems) for (const p of system.planets) troops += p.troops[faction]!
  const monthly = monthlyIncome(g, faction)
  return {
    faction,
    turn: g.turn,
    credits: f.credits,
    ore: f.ore,
    science: f.science,
    budget: { ...books(f).budget },
    bonds: books(f).debt,
    system: society(f).rules.system,
    stores: { ...society(f).stores },
    population: monthly.population,
    troops,
    fleets: g.fleets.filter(fleet => fleet.owner === faction).length,
    tech: { ...f.tech },
    monthly,
  }
}

/** Both tool calls and scripts use the simulation rules. Script reads see earlier
 * edits, but only a successful submission reaches the desktop history. */
export function automation(d: Desk, advance: (g: Galaxy, steps: number) => void) {
  function publish(game: Galaxy, events: string[]) {
    syncDomains(game)
    if (!d.edit(draft => replaceGalaxy(draft, game), undefined, events.length ? events : undefined))
      throw Error('Could not commit this simulation edit.')
  }

  function catalog(stage?: Galaxy, stream?: string[]) {
    let months = 0
    let generated = false
    let forecastMonths = 0
    const selected = (g: Galaxy) => (g.systems[d.system] ? d.system : 0)
    function tool<P extends Record<string, object>, K extends keyof P & string>(
      readOnly: boolean,
      name: string,
      title: string,
      description: string,
      properties: P,
      required: K[],
      act: (g: Galaxy, input: Input<P, K>) => unknown,
    ) {
      return command(
        name,
        title,
        description,
        properties,
        required,
        args => {
          const g = stage ?? (readOnly ? d.game : structuredClone(d.game))
          for (const value of Object.values(args))
            if (typeof value === 'string' && !value.trim()) throw Error('Text cannot be blank.')
          try {
            const invoke = () => act(g, args as Input<P, K>)
            if (readOnly) return invoke() ?? true
            const events = stream ?? []
            const result = collectNotes(g, events, invoke)
            if (name === 'generate') events.splice(0, events.length, ...g.log.slice().reverse())
            if (!stage) publish(g, events)
            return result ?? true
          } catch (error) {
            // The interpreter reserves RangeError for recursion limits.
            if (error instanceof RangeError) throw Error(error.message)
            throw error
          }
        },
        { readOnly, untrusted: true },
      )
    }
    return [
      tool(
        read,
        'get_status',
        'Simulation status',
        'Read time, selection, faction indices, resources and recent events.',
        {},
        [],
        g => ({
          seed: g.seed,
          turn: g.turn,
          player: g.player,
          observer: g.observer,
          systems: g.systems.length,
          fleets: g.fleets.length,
          speed: d.speed,
          system: selected(g),
          planet: g.systems[d.system]?.planets[d.planet] ? d.planet : 0,
          events: g.log.slice(0, 3).map(line => line.slice(0, 240)),
          factions: g.factions.map(({ name, credits, ore, science, ai, extinct }, faction) => ({
            faction,
            name,
            ai,
            extinct,
            credits,
            ore,
            science,
          })),
        }),
      ),
      tool(
        read,
        'list_systems',
        'Find systems',
        'Read ten systems at a time. Filter names by substring and pass nextOffset as offset.',
        { offset, query: text },
        [],
        (g, a) =>
          page(
            g.systems
              .map((s, system) => ({
                system,
                name: s.name,
                planets: s.planets.length,
                surveyed: s.surveyed.includes(g.player),
                owners: [...new Set(s.planets.map(p => p.owner).filter(i => i >= 0))],
              }))
              .filter(s => !a.query || s.name.toLowerCase().includes(a.query.toLowerCase())),
            a.offset,
          ),
      ),
      tool(
        read,
        'get_system',
        'Inspect system',
        'Read a star, planets, survey records and jump destinations. Defaults to the current system.',
        { system },
        [],
        (g, { system = selected(g) }) => ({
          system,
          ...at(g.systems, system, 'system'),
          neighbours: neighbours(g, system),
        }),
      ),
      tool(
        read,
        'get_surface',
        'Inspect planetary climate',
        'Read mean and target temperature (°C), solar declination (° north), orbital period (months), and the colony growth modifier before limits.',
        world,
        ['system', 'planet'],
        (g, a) => surfaceReport(g, a.system, a.planet),
      ),
      tool(
        write,
        'set_surface',
        'Adjust planetary climate',
        'Change at least one setting. Temperature approaches its target each month. Use reset_surface to restore natural conditions.',
        {
          ...world,
          water: integer(100, 'Water coverage in percent, including ice. Gas giants have zero.'),
          tilt: integer(90, 'Axial tilt in degrees.'),
          pressure: integer(500, 'Atmospheric pressure in kPa.'),
          forcing: integer(80, 'Additional heating or cooling in °C.', -80),
        },
        ['system', 'planet'],
        (g, { system, planet, ...values }) => {
          if (!Object.keys(values).length) throw Error('Supply water, tilt, pressure or forcing.')
          setSurface(g, system, planet, values)
          return surfaceReport(g, system, planet)
        },
      ),
      tool(
        write,
        'reset_surface',
        'Restore natural climate',
        'Remove all planetary climate adjustments and immediately restore natural temperature.',
        world,
        ['system', 'planet'],
        (g, { system, planet }) => {
          setSurface(g, system, planet, null)
          return surfaceReport(g, system, planet)
        },
      ),
      tool(
        read,
        'preview_route',
        'Plan a route',
        'Find the shortest sequence of jumps excluding the origin. An isolated destination returns null.',
        { from: system, to: system },
        ['from', 'to'],
        (g, a) => ({ path: route(g, a.from, a.to) }),
      ),
      tool(
        read,
        'get_faction',
        'Inspect faction',
        'Read an empire, leadership roster, designs, research and treaties. Defaults to the selected faction.',
        { faction },
        [],
        (g, { faction = g.player }) => {
          const { finance: _finance, ...side } = at(g.factions, faction, 'faction')
          return { faction, ...side, treaties: g.treaties[faction] }
        },
      ),
      tool(
        read,
        'get_court',
        'Inspect the court',
        'Read ministries, civic costs in mana, elements and ten courtiers with opinions of the ruler. Pass people.nextOffset as offset.',
        { faction, offset: integer(99999, 'First courtier to include, starting at zero.') },
        [],
        (g, { faction = g.player, offset = 0 }) => court(g, faction, offset),
      ),
      tool(
        write,
        'set_element',
        'Choose an element',
        'Supply intensity for the realm or a person ID for a living courtier. A realm can spend three points with no opposing pair.',
        {
          faction,
          element: choice(symbols),
          intensity: integer(2, 'Realm points. Zero clears the element.'),
          person,
        },
        ['element'],
        (g, { faction = g.player, element, intensity, person }) => {
          const f = activeFaction(g, faction)
          const k = symbols.indexOf(element)
          if (person !== undefined) {
            if (intensity !== undefined) throw Error('Use intensity only for the realm.')
            const p = g.archive?.people[person]
            if (!p || p.realm !== faction || !living(p))
              throw Error('Choose a living courtier of this realm.')
            p.element = k
            note(g, p.name + ' chose ' + elements[k]![1] + '.')
            return { person, element }
          }
          if (intensity === undefined) throw Error('Supply a realm intensity or a person ID.')
          const current = f.blend ?? elements.map(() => 0)
          if (current[k] !== intensity) {
            const blend = current.with(k, intensity)
            if (!validBlend(blend))
              throw Error('Use at most three points and clear the opposing element first.')
            f.blend = blend
            note(g, f.name + ' · ' + elements[k]![1] + ' ' + intensity + '/2')
          }
          return { faction, element, intensity }
        },
      ),
      tool(
        write,
        'set_civic',
        'Change a civic',
        'Adopt or relinquish a charter or ruling virtue. Check get_court().civics for costs and prerequisites.',
        { faction, civic: choice(civics.map(entry => entry.civic)), enabled: flag },
        ['civic', 'enabled'],
        (g, { faction = g.player, civic, enabled }) => {
          const f = activeFaction(g, faction)
          const entry = civics.find(item => item.civic === civic)!
          if (civicStatus(g, faction, entry) !== enabled) enact(g, faction, entry.personal, entry.index)
          return { civic, enabled, mana: f.credits }
        },
      ),
      tool(
        write,
        'appoint_minister',
        'Appoint a minister',
        'Choose an adult courtier for a ministry or a leader for the officer council. Use -1 to vacate the office.',
        { faction, office: choice([...offices, ...officesOfState]), person: { ...person, minimum: -1 } },
        ['office', 'person'],
        (g, { faction = g.player, office, person }) => {
          activeFaction(g, faction)
          if (!g.archive) throw Error('Found the houses before making appointments.')
          const seat = officesOfState.findIndex(label => label === office)
          if (seat >= 0) appointMinister(g, faction, seat, person)
          else
            appoint(
              g,
              faction,
              offices.findIndex(label => label === office),
              person,
            )
          return { office, person }
        },
      ),
      tool(
        read,
        'get_ledger',
        'Read account history',
        'List the latest transactions or monthly statements, ten at a time.',
        { faction, offset, report: choice(['Entries', 'Statements'] as const) },
        [],
        (g, a) => {
          const b = books(at(g.factions, a.faction ?? g.player, 'faction'))
          return a.report === 'Statements' ? page(statements(b), a.offset) : page(journal(b), a.offset)
        },
      ),
      tool(
        read,
        'get_supply',
        'Report economic systems and goods',
        'Read class membership, pay, employment, production, projected stocks, luxuries, caravan route and analytical engine output.',
        { faction },
        [],
        (g, { faction = g.player }) => {
          const f = at(g.factions, faction, 'faction')
          const s = society(f),
            p = supplyPlans(g)[faction]!
          const profile = profiles[s.rules.system]
          return structuredClone({
            rules: s.rules,
            classes: constitutions[policy(f).regime].classes ?? profile.classes,
            pay: classPay(f, profile.pay),
            members: p.classes,
            employedByClass: p.occupied,
            access: p.access,
            dependents: p.dependents,
            stores: s.stores,
            luxuries: luxuries.map((good, i) => ({ good, stock: f.vault?.[i] ?? 0, harvest: p.harvest[i] })),
            caravan: f.caravan
              ? {
                  ...f.caravan,
                  out: luxuries[f.caravan.out],
                  back: luxuries[f.caravan.back],
                  ...corridor(g, faction, f.caravan.partner),
                }
              : null,
            engine: {
              deck: f.engine ? decks[f.engine.deck] : null,
              cards: f.engine?.cards.map(k => cards[k]) ?? [],
              ...p.mill,
            },
            needs: p.needs,
            closing: p.closing,
            ...p.report,
          })
        },
      ),
      tool(
        read,
        'get_jobs',
        'Inspect jobs and natural resources',
        'Read resource grades and staffing for one planet.',
        world,
        ['system', 'planet'],
        (g, a) => {
          const p = at(at(g.systems, a.system, 'system').planets, a.planet, 'planet')
          const d = {
            name: p.name,
            resources: { ...deposits(p), Ore: p.richness },
            population: p.population,
            priority: p.priority ?? 'Balanced',
          }
          if (p.owner < 0) return d
          const data = planetAccount(g, a.system, a.planet)
          if (!data) return d
          const { colony: c, credits, ore, science, growth, households, taxes } = data
          const w = c.work
          return {
            ...d,
            jobs: jobs.map((job, i) => ({ job, filled: w.filled[i], capacity: w.caps[i] })),
            payroll: w.payroll,
            employed: w.employed,
            idle: w.idle,
            dependents: w.dependents,
            classes: w.classes,
            growth,
            credits,
            ore,
            science,
            taxes,
            households: households.totals,
            migration: c.migration,
            output: w.made,
            needs: w.needs,
          }
        },
      ),
      tool(
        read,
        'get_households',
        'Household accounts',
        'Inspect work, private charges, public remittances and class income by empire.',
        { faction },
        [],
        (g, { faction = g.player }) => {
          const side = at(g.factions, faction, 'faction')
          const plan = supplyPlans(g)[faction]!
          const r = policy(side)
          const names = constitutions[r.regime].classes ?? profiles[society(side).rules.system].classes
          return structuredClone({ policy: r, classes: names, ...plan.households, council: plan.result })
        },
      ),
      tool(
        write,
        'set_institutions',
        'Political economy',
        'Choose a constitution or tune its rules. A new regime reloads automation, capture and service fees.',
        {
          faction,
          regime: choice(regimes),
          government: choice(governments),
          trade: choice(customs),
          caste: choice(castes),
          dynasty: text,
          capture: integer(100, 'Private share of commercial surplus.'),
          automation: integer(100, 'Automation intensity.'),
          fee: integer(100, 'Service charge index.'),
        },
        [],
        (g, { faction = g.player, ...patch }) => {
          const f = activeFaction(g, faction)
          reform({ ...g, player: faction }, patch)
          return structuredClone(policy(f))
        },
      ),
      tool(
        write,
        'council_vote',
        'Vote in a workers’ council',
        'Set the mandate of one of the three elected blocs.',
        { bloc: integer(2, 'Class index from get_households.'), motion: choice(mandates) },
        ['bloc', 'motion'],
        (g, a) => vote(g, a.bloc, a.motion),
      ),
      tool(
        write,
        'grant_title',
        'Grant a territorial charter',
        'Assign one corporate title to a colony. Replacing a grant starts a new account.',
        { ...world, holder: text, rank: choice(titles) },
        ['system', 'planet', 'holder', 'rank'],
        (g, a) => charter(g, a.system, a.planet, { holder: a.holder, rank: a.rank }),
      ),
      tool(
        write,
        'revoke_title',
        'Revoke corporate title',
        'Return the local concession to public control.',
        world,
        ['system', 'planet'],
        (g, a) => charter(g, a.system, a.planet, null),
      ),
      tool(
        write,
        'set_economy',
        'Configure economic system',
        'Choose a preset to reset rules. Omit system to tune existing rules.',
        {
          faction,
          system: choice(systems),
          distribution: choice(distributions),
          participation: integer(100, 'Labour participation percent.', 40),
          training: integer(10, 'Monthly class transfers per world.'),
          migration: integer(5, 'Monthly relocation limit.'),
          productivity: integer(200, 'Job productivity percent.', 50),
          consumption: integer(200, 'Consumption percent.', 50),
        },
        [],
        (g, { faction = g.player, ...rules }) => {
          const f = activeFaction(g, faction)
          configure({ ...g, player: faction }, rules)
          return { ...society(f).rules }
        },
      ),
      tool(
        write,
        'set_population',
        'Change population',
        'Set the number of residents on a settled world.',
        { ...world, population: integer(1000, 'Residents on this planet.') },
        ['system', 'planet', 'population'],
        (g, a) => setPopulation(g, a.system, a.planet, a.population),
      ),
      tool(
        write,
        'set_job',
        'Prioritize jobs',
        'Fill a job first in its class or balance assignments.',
        { ...world, priority: choice(priorities) },
        ['system', 'planet', 'priority'],
        (g, a) => setPriority(g, a.system, a.planet, a.priority),
      ),
      tool(
        write,
        'set_resource',
        'Set natural resource grade',
        'Override a world’s natural deposits.',
        { ...world, resource: choice(resources), grade: integer(5, '0 is absent, 5 is rich.') },
        ['system', 'planet', 'resource', 'grade'],
        (g, a) => setResource(g, a.system, a.planet, a.resource, a.grade),
      ),
      tool(
        read,
        'quote_goods',
        'Quote commodity',
        'Get a price in mana and check whether this order can settle.',
        {
          good: choice(commodities),
          side: choice(['Buy', 'Sell'] as const),
          lots: integer(12, 'Lots of ten units.', 1),
        },
        ['good', 'side', 'lots'],
        (g, a) => quoteGoods(g, a.good, a.side, a.lots),
      ),
      tool(
        write,
        'trade_goods',
        'Trade commodities',
        'Execute a trade for the selected empire.',
        {
          good: choice(commodities),
          side: choice(['Buy', 'Sell'] as const),
          lots: integer(12, 'Lots of ten units.', 1),
        },
        ['good', 'side', 'lots'],
        (g, a) => dealGoods(g, a.good, a.side, a.lots),
      ),
      tool(
        read,
        'quote_ore',
        'Quote ore',
        'Check the price in mana of a purchase or sale without placing an order.',
        { side: choice(['Buy', 'Sell'] as const), lots: integer(12, 'Lots of ten ore.', 1) },
        ['side', 'lots'],
        (g, a) => {
          const { supply, demand, bid, ask } = market(g)
          return { supply, demand, bid, ask, ...quote(g, a.side, a.lots) }
        },
      ),
      tool(
        write,
        'trade_ore',
        'Trade ore',
        'Execute an order for the selected empire.',
        { side: choice(['Buy', 'Sell'] as const), lots: integer(12, 'Lots of ten ore.', 1) },
        ['side', 'lots'],
        (g, a) => deal(g, a.side, a.lots),
      ),
      tool(
        write,
        'commission_engine',
        'Commission an analytical engine',
        'Pay 65 mana and 28 ore for the realm’s first engine. Inspect output with get_supply().engine.',
        { faction },
        [],
        (g, { faction = g.player }) => {
          activeFaction(g, faction)
          commission(g, faction)
        },
      ),
      tool(
        write,
        'set_engine',
        'Program an analytical engine',
        'Choose the deck or replace a punch card by specifying both slot and card.',
        {
          faction,
          deck: choice(decks),
          slot: integer(3, 'Zero-based punch card slot.'),
          card: choice(cards),
        },
        [],
        (g, { faction = g.player, deck, slot, card }) => {
          const engine = activeFaction(g, faction).engine
          if (!engine) throw Error('Commission an analytical engine first.')
          if ((slot === undefined) !== (card === undefined)) throw Error('Specify both slot and card.')
          if (deck === undefined && card === undefined) throw Error('Choose a deck or punch card.')
          if (deck !== undefined) engine.deck = decks.indexOf(deck)
          if (card !== undefined && slot !== undefined) engine.cards[slot] = cards.indexOf(card)
          return { deck: decks[engine.deck], cards: engine.cards.map(k => cards[k]) }
        },
      ),
      tool(
        write,
        'trade_gold',
        'Trade gold bullion',
        'Buy one gold for 8 mana or sell one for 6 mana.',
        { faction, side: choice(['Buy', 'Sell'] as const) },
        ['side'],
        (g, { faction = g.player, side }) => {
          const f = activeFaction(g, faction)
          assay(g, faction, side === 'Buy' ? 1 : -1)
          return { gold: f.vault![0], mana: f.credits }
        },
      ),
      tool(
        write,
        'open_caravan',
        'Open a trade route',
        'Start or replace a caravan. Select a trade partner and two different wares. Replacing a route resets its progress.',
        { faction, partner: faction, out: choice(luxuries), back: choice(luxuries) },
        ['partner', 'out', 'back'],
        (g, { faction = g.player, partner, out, back }) => {
          activeFaction(g, faction)
          activeFaction(g, partner)
          openRoute(g, faction, partner, luxuries.indexOf(out), luxuries.indexOf(back))
          return corridor(g, faction, partner)
        },
      ),
      tool(
        write,
        'close_caravan',
        'Close a trade route',
        'Cancel the current caravan and discard its progress.',
        { faction },
        [],
        (g, { faction = g.player }) => {
          const f = activeFaction(g, faction)
          if (!f.caravan) throw Error('No active caravan.')
          note(g, f.name + ' cancelled its route to ' + g.factions[f.caravan.partner]!.name + '.')
          delete f.caravan
        },
      ),
      tool(
        read,
        'get_voyage',
        'Inspect an embassy',
        'Read ship status, envoy IDs and any audience price. Supply a host for a route and fare in mana.',
        { faction, host: faction },
        [],
        (g, { faction = g.player, host }) => {
          const ship = at(g.factions, faction, 'faction').airship
          if (host !== undefined) {
            activeFaction(g, host)
            if (host === faction) throw Error('Choose a foreign host.')
          }
          const meeting = g.archive && ship?.stage === 'Audience' ? audience(g, faction) : null
          return {
            ship: ship ?? null,
            envoys: envoys(g, faction),
            journey: host === undefined ? null : journey(g, faction, host),
            audience: meeting && {
              speaker: meeting.speaker,
              standing: meeting.standing,
              price: meeting.price,
              war: meeting.war,
            },
          }
        },
      ),
      tool(
        write,
        'build_packet',
        'Build a diplomatic airship',
        'Launch a named packet at a port for 50 mana and 20 ore.',
        { faction, name: text },
        ['name'],
        (g, { faction = g.player, name }) => {
          activeFaction(g, faction)
          buildPacket(g, faction, name)
        },
      ),
      tool(
        write,
        'send_envoy',
        'Dispatch an embassy',
        'Send a person from get_voyage().envoys to a foreign court and pay the fare in mana.',
        { faction, host: faction, person },
        ['host', 'person'],
        (g, { faction = g.player, host, person }) => {
          activeFaction(g, faction)
          activeFaction(g, host)
          depart(g, faction, host, person)
        },
      ),
      tool(
        write,
        'answer_audience',
        'Answer a foreign ruler',
        'Pay for peace or trade, exchange surveys in peacetime or decline. The airship then returns home.',
        { faction, answer: choice(answers) },
        ['answer'],
        (g, { faction = g.player, answer }) => {
          activeFaction(g, faction)
          decide(g, faction, answers.indexOf(answer))
        },
      ),
      tool(
        write,
        'recall_envoy',
        'Recall the airship',
        'End a diplomatic voyage and set course for home.',
        { faction },
        [],
        (g, { faction = g.player }) => {
          activeFaction(g, faction)
          recall(g, faction)
        },
      ),
      tool(
        write,
        'set_budget',
        'Set budget',
        'Change one or more fiscal settings of the selected empire.',
        {
          tax: integer(30, 'Income tax rate of 0, 10, 20 or 30 percent.'),
          services: integer(4, 'Spend 0, 2 or 4 mana per colony.'),
          grants: integer(4, 'Spend 0, 2 or 4 mana per colony.'),
          fare: integer(4, 'Ticket price in mana.', 1),
        },
        [],
        (g, a) => {
          setBudget(g, a)
          return snapshot(g, g.player)
        },
      ),
      tool(
        write,
        'treasury_bond',
        'Treasury bond',
        'Issue or repay one bond of 100 mana at 2 mana per month.',
        { action: choice(['Issue', 'Repay'] as const) },
        ['action'],
        (g, a) => {
          bond(g, a.action)
          return snapshot(g, g.player)
        },
      ),
      tool(
        read,
        'get_economy',
        'Inspect economy',
        'Read balances, population, troop count and net monthly income including upkeep and trade.',
        { faction },
        [],
        (g, { faction = g.player }) => snapshot(g, faction),
      ),
      tool(
        read,
        'forecast',
        'Simulate an experiment',
        'Run a private copy for up to 12 months. Optionally set troops on one planet first. Returns opening and closing accounts without advancing the live clock. Up to 24 forecast months per script.',
        { faction, steps: integer(12, 'Months to simulate, default 1.', 1), ...world, troops },
        [],
        (g, { faction = g.player, steps = 1, system, planet, troops }) => {
          if (stage) {
            forecastMonths += steps
            if (forecastMonths > 24) throw Error('Forecast at most 24 months per submission.')
          }
          const trial = structuredClone(g)
          if (system !== undefined || planet !== undefined || troops !== undefined) {
            if (system === undefined || planet === undefined || troops === undefined)
              throw Error('Include system, planet and troops together to trial a deployment.')
            station(trial, faction, system, planet, troops)
          }
          const start = snapshot(trial, faction)
          advance(trial, steps)
          return { start, end: snapshot(trial, faction) }
        },
      ),
      tool(
        read,
        'list_fleets',
        'Fleet registry',
        'Read ten fleets and their next hops. Defaults to the selected faction. Pass nextOffset as offset.',
        { offset, faction },
        [],
        (g, { faction = g.player, offset }) => {
          at(g.factions, faction, 'faction')
          return page(
            g.fleets
              .filter(f => f.owner === faction)
              .map(({ path, ...f }) => ({
                ...f,
                next: path[0] ?? null,
                destination: path.at(-1) ?? null,
                hops: path.length,
              })),
            offset,
          )
        },
      ),
      tool(
        write,
        'generate',
        'Generate galaxy',
        'Replace this simulation with a seeded star chart. Defaults to 10 columns, 6 rows and 4 factions.',
        {
          seed: integer(4294967295, 'Random seed.', -2147483648),
          columns: integer(20, 'Star columns.', 6),
          rows: integer(12, 'Star rows.', 6),
          count: integer(12, 'Factions.', 1),
        },
        ['seed'],
        (g, a) => {
          if (stage) {
            if (generated) throw Error('Generate only one chart per submission.')
            generated = true
          }
          replaceGalaxy(g, generate(a.seed, a.columns, a.rows, a.count))
          return { seed: g.seed, systems: g.systems.length }
        },
      ),
      tool(
        write,
        'edit_system',
        'Design star',
        'Change the name or stellar type of any system.',
        {
          system,
          name: text,
          star: choice(['Gold', 'Blue', 'Red', 'White', 'Amber', 'Pulsar', 'Binary']),
        },
        ['system'],
        (g, { system, ...values }) => patch(at(g.systems, system, 'system'), values).name,
      ),
      tool(
        write,
        'add_planet',
        'Add planet',
        'Create a new world in a system with fewer than eight planets.',
        { system },
        ['system'],
        (g, a) => {
          const s = at(g.systems, a.system, 'system')
          addPlanet(g, a.system)
          return { system: a.system, planets: s.planets.length }
        },
      ),
      tool(
        write,
        'edit_planet',
        'Design planet',
        'Edit any world, including its orbit in AU and initial angle in radians. Changing climate class resets surface adjustments.',
        {
          ...world,
          name: text,
          climate: choice(climates),
          subtype: integer(1, 'First or second terrain variant.'),
          size: integer(10, 'World size.', 1),
          richness: integer(5, 'Mineral richness.', 1),
          owner: integer(11, 'Existing empire index or -1 to release and clear a colony.', -1),
          population: integer(1000, 'Population of a settled world.', 1),
          level: integer(10, 'Infrastructure level.'),
          orbit: { type: 'number', minimum: 0.1, maximum: 100 },
          phase: { type: 'number', minimum: 0, maximum: Math.PI * 2 },
        },
        ['system', 'planet'],
        (g, { system, planet, ...values }) => {
          const star = at(g.systems, system, 'system')
          const planets = star.planets
          if (planets.some((p, i) => i !== planet && p.orbit === values.orbit))
            throw Error('Another planet has that orbit.')
          const p = at(planets, planet, 'planet')
          if (values.climate && values.climate !== p.climate) delete p.surface
          patch(p, values)
          if (p.owner < 0 && values.population !== undefined) throw Error('Set an owner for this population.')
          if (values.owner === -1) {
            delete p.construction
            delete p.works
            p.population = 0
            p.level = values.level ?? 0
          } else if (values.owner !== undefined) {
            activeFaction(g, p.owner)
            if (!star.surveyed.includes(p.owner)) star.surveyed.push(p.owner)
            p.population = Math.max(1, p.population)
          }
          return p
        },
      ),
      tool(
        write,
        'add_faction',
        'Found faction',
        'Create a faction on an unclaimed world. Returns its faction index.',
        world,
        ['system', 'planet'],
        (g, a) => {
          at(at(g.systems, a.system, 'system').planets, a.planet, 'planet')
          addFaction(g, a.system, a.planet)
          return { faction: g.factions.length - 1 }
        },
      ),
      tool(
        write,
        'edit_faction',
        'Design faction',
        'Change identity, policy or AI for any faction.',
        {
          faction,
          name: text,
          species: text,
          government: text,
          policy: choice(policies),
          emblem: { ...text, maxLength: 4 },
          ai: flag,
          color: { ...text, description: 'Six-digit hex colour including #.' },
        },
        ['faction'],
        (g, { faction, ...values }) => {
          if (values.color && !/^#[a-f0-9]{6}$/i.test(values.color))
            throw Error('Use a colour such as #89efcd.')
          const f = at(g.factions, faction, 'faction')
          if (values.ai && f.extinct) throw Error('Restore this empire before enabling its AI.')
          patch(f, values)
          if (values.government) rule(g, faction, values.government)
          return { faction, ...values }
        },
      ),
      tool(
        write,
        'set_observer',
        'Watch empires',
        'Enable autonomous development for every AI-enabled empire, or suspend AI for the selected empire. Optionally change the selection.',
        { enabled: flag, faction },
        ['enabled'],
        (g, { enabled, faction = g.player }) => {
          if (!enabled) activeFaction(g, faction)
          else at(g.factions, faction, 'faction')
          g.observer = enabled
          g.player = faction
          return { observer: g.observer, player: g.player }
        },
      ),
      tool(
        write,
        'set_troops',
        'Station troops',
        'Set an empire’s troop count on any planet. Returns its resulting monthly income, including deployment costs.',
        { faction, ...world, troops },
        ['faction', 'system', 'planet', 'troops'],
        (g, a) => {
          station(g, a.faction, a.system, a.planet, a.troops)
          note(
            g,
            g.factions[a.faction]!.name +
              ' stationed ' +
              a.troops +
              ' troops on ' +
              g.systems[a.system]!.planets[a.planet]!.name +
              '.',
          )
          return snapshot(g, a.faction)
        },
      ),
      tool(
        write,
        'set_treasury',
        'Set reserves',
        'Edit mana, ore or science. Mana and ore can be negative to model debt.',
        {
          faction,
          credits: { ...reserve, description: 'Mana balance. A negative amount starts in debt.' },
          ore: reserve,
          science: integer(1e9, 'Research points in reserve.'),
        },
        ['faction'],
        (g, { faction, ...values }) => {
          const f = at(g.factions, faction, 'faction')
          const next = patch({ ...f }, values)
          setReserves(g, faction, next.credits, next.ore)
          f.science = next.science
          return snapshot(g, faction)
        },
      ),
      tool(
        write,
        'set_technology',
        'Set technology level',
        'Set an empire’s research level directly, without spending science.',
        { faction, branch: choice(research), level: integer(10, 'Completed discoveries in this branch.') },
        ['faction', 'branch', 'level'],
        (g, a) => {
          const f = at(g.factions, a.faction, 'faction')
          f.tech[a.branch] = a.level
          return f.tech
        },
      ),
      tool(
        write,
        'design_ships',
        'Set ship design',
        'Change one or more ship components across an empire. Read get_economy for the effect on upkeep.',
        { faction, hull: moduleLevel, drive: moduleLevel, weapons: moduleLevel },
        ['faction'],
        (g, { faction, ...values }) => patch(at(g.factions, faction, 'faction').design, values),
      ),
      tool(
        write,
        'edit_leader',
        'Edit a leader',
        'Rename, train or appoint a leader. An active appointee replaces the current holder of the same office.',
        {
          faction,
          leader: integer(23, 'Zero-based index in get_faction().leaders.'),
          name: text,
          role: choice(['Governor', 'Scientist', 'Admiral', 'General']),
          active: flag,
          age: integer(200, 'Age in years.', 18),
          skill: integer(10, 'Office bonus.', 1),
          experience: integer(99, 'Progress toward the next skill level.'),
          portrait: integer(11, 'Portrait index.'),
          trait: {
            ...text,
            description:
              'Quick study, Mentor, Veteran, Peacemaker and Long-lived confer bonuses. Other traits are descriptive.',
          },
        },
        ['faction', 'leader'],
        (g, { faction, leader, ...values }) => {
          const roster = at(g.factions, faction, 'faction').leaders
          const person = patch(at(roster, leader, 'leader'), values)
          if (person.active)
            for (const other of roster)
              if (other !== person && other.role === person.role) other.active = false
          return person
        },
      ),
      tool(
        write,
        'take_command',
        'Take command',
        'Select an empire and suspend its AI. Call set_observer({enabled:true}) to resume observation.',
        { faction },
        ['faction'],
        (g, a) => {
          activeFaction(g, a.faction)
          g.observer = false
          g.player = a.faction
          return { player: g.player }
        },
      ),
      tool(
        write,
        'set_treaty',
        'Diplomacy',
        'Set relations between any two empires. The first party defaults to the selected empire.',
        { from: faction, faction, status: choice(relations) },
        ['faction', 'status'],
        (g, a) => setRelation(g, a.from ?? g.player, a.faction, a.status),
      ),
      tool(
        write,
        'build_fleet',
        'Commission fleet',
        'Spend resources to build a named fleet in an owned system.',
        { system, name: text, groups: integer(8, 'Squadrons, default one.', 1) },
        ['system', 'name'],
        (g, a) => {
          buildFleet(g, a.system, a.name, a.groups)
          return { id: g.fleets.at(-1)!.id }
        },
      ),
      tool(
        write,
        'spawn_fleet',
        'Place fleet',
        'Place a named fleet in any system for the selected empire. Only ongoing upkeep applies.',
        { system, name: text, power: integer(9999, 'Hull power.', 1) },
        ['system', 'name', 'power'],
        (g, a) => {
          spawnFleet(g, a.system, a.name, a.power)
          return { id: g.fleets.at(-1)!.id }
        },
      ),
      tool(
        write,
        'order_fleet',
        'Dispatch fleet',
        'Route a selected empire’s fleet to a destination system. Get its stable ID from list_fleets.',
        {
          id: integer(Number.MAX_SAFE_INTEGER, 'Fleet ID.'),
          system,
        },
        ['id', 'system'],
        (g, a) => order(g, a.id, a.system),
      ),
      tool(
        write,
        'colonize',
        'Settle planet',
        'Settle an unclaimed planet for the selected empire.',
        world,
        ['system', 'planet'],
        (g, a) => colonize(g, a.system, a.planet),
      ),
      tool(
        write,
        'upgrade',
        'Improve infrastructure',
        'Improve any settled colony and charge its owner.',
        world,
        ['system', 'planet'],
        (g, a) => upgrade(g, a.system, a.planet),
      ),
      tool(
        write,
        'set_focus',
        'Colony focus',
        'Set production priorities for any settled colony.',
        { ...world, focus: choice(economies) },
        ['system', 'planet', 'focus'],
        (g, a) => setFocus(g, a.system, a.planet, a.focus),
      ),
      tool(
        write,
        'set_project',
        'Research project',
        'Choose an unfinished research branch for the selected empire.',
        { project: choice(research) },
        ['project'],
        (g, a) => setProject(g, a.project),
      ),
      tool(
        read,
        'get_wars',
        'War register',
        'Active campaigns and recent peace treaties.',
        { offset },
        [],
        (g, a) =>
          page(
            (g.wars ?? []).map(w => ({
              ...w,
              reason: causes[w.cause],
              terms: terms[w.settlement] ?? null,
              ...(w.end < 0 ? warScore(g, w) : {}),
            })),
            a.offset,
          ),
      ),
      tool(
        write,
        'declare_war',
        'Declare war',
        'Choose a cause and an enemy objective. Force bypasses truces and cause requirements.',
        { ...world, attacker: faction, defender: faction, cause: choice(causes), force: flag },
        ['system', 'planet', 'attacker', 'defender', 'cause'],
        (g, a) => {
          at(at(g.systems, a.system, 'system').planets, a.planet, 'planet')
          declare(g, a.attacker, a.defender, causes.indexOf(a.cause), a.system, a.planet, a.force)
        },
      ),
      tool(
        write,
        'sign_peace',
        'Negotiate peace',
        'Choose terms relative to the original attacker. Force imposes the settlement.',
        {
          attacker: faction,
          defender: faction,
          terms: choice(terms),
          months: integer(240, 'Truce in months.'),
          force: flag,
        },
        ['attacker', 'defender', 'terms'],
        (g, a) => peace(g, a.attacker, a.defender, terms.indexOf(a.terms), a.months ?? 24, a.force),
      ),
      tool(
        write,
        'grant_fief',
        'Grant fief',
        'Grant or amend an oath to a lord. Omit planet for a system title.',
        {
          ...world,
          faction,
          person,
          tax: integer(100, 'Percent remitted.'),
          levy: integer(100, 'Percent of potential levies.'),
        },
        ['system', 'faction', 'person', 'tax', 'levy'],
        (g, a) => grantFief(g, a.faction, a.system, a.planet ?? -1, a.person, a.tax, a.levy),
      ),
      tool(
        write,
        'send_gift',
        'Send a gift',
        'Give a lord 40 mana for 20 loyalty.',
        { faction, title: integer(9999, 'Local title index from get_court.') },
        ['faction', 'title'],
        (g, a) =>
          appease(g, at(g.archive?.titles.filter(t => t.realm === a.faction) ?? [], a.title, 'title')),
      ),
      tool(
        write,
        'set_capital',
        'Move capital',
        'Set the capital of the colony owner.',
        world,
        ['system', 'planet'],
        (g, a) => moveCapital(g, a.system, a.planet),
      ),
      tool(
        write,
        'court_journey',
        'Travel or host games',
        'Travel from the capital to a settled world. A tournament at home starts next month.',
        {
          ...world,
          faction,
          person,
          purpose: choice(purposes),
          escort: integer(8, 'Escort size.'),
          contest: choice(contests),
        },
        ['system', 'planet', 'faction', 'person', 'purpose'],
        (g, a) =>
          embarkTour(
            g,
            a.faction,
            a.person,
            a.system,
            a.planet,
            purposes.indexOf(a.purpose),
            a.escort ?? 0,
            contests.indexOf(a.contest ?? contests[0]),
          ),
      ),
      tool(
        read,
        'get_genealogy',
        'Trace a family',
        'Read relatives by id. Defaults to the selected empire’s ruler. Supply other to trace their kinship.',
        { person, other: person },
        [],
        (g, { person, other }) => {
          const a = g.archive
          if (!a) throw Error('This galaxy has no family records.')
          const id = person ?? a.titles.find(t => t.realm === g.player && t.seat < 0)?.holder
          if (id === undefined || id < 0) throw Error('Vacant office. Supply a person id from get_court.')
          const p = at(a.people, id, 'person')
          if (other !== undefined) at(a.people, other, 'person')
          const stats = familyStats(a, id)
          return {
            person: id,
            name: p.name,
            house: p.house,
            realm: p.realm,
            age: years(g, p),
            born: p.born,
            died: p.died,
            parents: p.parents.slice(),
            adopted: p.adopted.slice(),
            spouse: spouse(a, id),
            children: stats.levels[0] ?? [],
            siblings: stats.siblings,
            descendants: stats.descendants.length,
            generations: stats.generations,
            courtship: a.families ? (a.courtship ?? 'rulers') : 'off',
            ...(other !== undefined && { other, kinship: kinship(a, id, other) }),
          }
        },
      ),
      tool(
        write,
        'set_courtship',
        'Automatic courtship',
        'Choose automatic family growth for rulers, within realms, across realms or off.',
        { mode: choice(['off', 'rulers', 'realm', 'galaxy'] as const) },
        ['mode'],
        (g, { mode }) => setCourtship(g, mode),
      ),
      tool(
        write,
        'family_action',
        'Family ties',
        'Choose an adult and optional partner or child.',
        { person, other: person, action: choice(['Marry', 'Divorce', 'Adopt', 'Conceive'] as const) },
        ['person', 'action'],
        (g, a) => {
          if (a.action === 'Divorce') return divorce(g, a.person)
          if (a.other === undefined) throw Error('Select another person.')
          return { Marry: marry, Adopt: adopt, Conceive: conceive }[a.action](g, a.person, a.other)
        },
      ),
      tool(
        write,
        'set_health',
        'Health',
        'Set personal health.',
        { person, health: integer(100, 'Health.') },
        ['person', 'health'],
        (g, a) => health(g, a.person, a.health),
      ),
      tool(
        write,
        'invest_title',
        'Invest a title',
        'Choose a realm title and a holder.',
        { faction, person, title: integer(5000, 'Local title index in get_court.') },
        ['faction', 'title', 'person'],
        (g, a) =>
          invest(
            g,
            at(g.archive?.titles.filter(t => t.realm === a.faction) ?? [], a.title, 'title'),
            a.person,
          ),
      ),
      tool(
        read,
        'get_sites',
        'Survey report',
        'Read known luxury deposits and terrain. Site -3 is the asteroid belt.',
        { system },
        ['system'],
        (g, a) => {
          const s = at(g.systems, a.system, 'system')
          return [-3, ...s.planets.keys()].map(site => {
            const v = deposit(s, site)!
            return {
              site,
              terrain: site < 0 ? null : geology(s.planets[site]!),
              luxury: scanned(s, g.player) ? minerals[v.type] : null,
              yield: scanned(s, g.player) ? v.amount : null,
            }
          })
        },
      ),
      tool(
        write,
        'queue_project',
        'Queue building',
        'Queue an improvement or clear a sector on a colony.',
        { ...world, kind: choice(plans) },
        ['system', 'planet', 'kind'],
        (g, a) => enqueue(g, a.system, a.planet, a.kind),
      ),
      tool(
        write,
        'manage_queue',
        'Manage building queue',
        'Reorder, refund or instantly complete a project.',
        {
          ...world,
          index: integer(10, 'Queue position.'),
          action: choice(['Cancel', 'First', 'Finish'] as const),
        },
        ['system', 'planet', 'index', 'action'],
        (g, a) => manage(g, a.system, a.planet, a.index, a.action),
      ),
      tool(
        write,
        'install_work',
        'Install or remove facility',
        'Place a facility immediately. Omit planet for system works.',
        { ...world, faction, kind: choice(facilities.map(v => v.kind)), remove: flag },
        ['system', 'kind'],
        (g, a) => improve(g, a.system, a.planet, a.kind, a.remove ?? false, a.faction ?? g.player),
      ),
      tool(
        write,
        'load_pod',
        'Load colony pod',
        'Load a military fleet at a friendly colony.',
        { fleet },
        ['fleet'],
        (g, a) => loadPod(g, a.fleet),
      ),
      tool(
        write,
        'land_pod',
        'Land a colony pod',
        'Use a carried pod or buy one. Seal it for hostile worlds.',
        { ...world, faction, fleet, sealed: flag },
        ['system', 'planet'],
        (g, a) => settlePod(g, a.system, a.planet, a.faction ?? g.player, a.fleet, a.sealed),
      ),
      tool(
        write,
        'launch_ship',
        'Place formation',
        'Place a mining ship, a science ship or a fleet. Returns its id.',
        { system, kind: choice(['Mining', 'Science', 'Fleet'] as const) },
        ['system', 'kind'],
        (g, a) => launch(g, a.system, a.kind),
      ),
      tool(
        write,
        'command_ship',
        'Assign officer',
        'Assign a scientist or general. Use -1 to release.',
        { fleet, leader: integer(23, 'Roster index.', -1) },
        ['fleet', 'leader'],
        (g, a) => assignCommand(g, a.fleet, a.leader),
      ),
      tool(
        write,
        'auto_survey',
        'Explore',
        'Survey unknown deposits with a crewed science ship.',
        { fleet },
        ['fleet'],
        (g, a) => explore(g, a.fleet),
      ),
      tool(
        write,
        'move_to_site',
        'Move formation',
        'Move inside a system. Landmarks are -1 to -5, planets start at 0.',
        { fleet, system, site: integer(7, 'Planet or landmark.', -5) },
        ['fleet', 'system', 'site'],
        (g, a) => moveTo(g, a.fleet, a.system, a.site),
      ),
      tool(
        write,
        'fleet_stack',
        'Split or merge',
        'Supply a second fleet to merge or omit it to split.',
        { fleet, other: fleet },
        ['fleet'],
        (g, a) => (a.other === undefined ? splitStack(g, a.fleet) : mergeStack(g, a.fleet, a.other)),
      ),
      tool(
        write,
        'muster',
        'Raise levies',
        'Have the local ruler raise a levy.',
        world,
        ['system', 'planet'],
        (g, a) => muster(g, a.system, a.planet),
      ),
      tool(
        write,
        'transfer_troops',
        'Move troops',
        'Embark a positive number of troops or land a negative number.',
        {
          ...world,
          fleet,
          amount: integer(1000000, 'Signed troop count.', -1000000),
          stance: integer(2, 'Landing stance.'),
        },
        ['fleet', 'system', 'planet', 'amount'],
        (g, a) => embark(g, a.fleet, a.system, a.planet, a.amount, a.stance),
      ),
      tool(
        write,
        'sell_luxury',
        'Sell luxury',
        'Sell one unit locally or to a trade partner.',
        { faction, luxury: choice(minerals), buyer: faction },
        ['faction', 'luxury'],
        (g, a) => sell(g, a.faction, minerals.indexOf(a.luxury), a.buyer),
      ),
      tool(read, 'get_paths', 'Research catalog', 'List discoveries and bonuses.', {}, [], () => ({
        magic: paths[0],
        traditions: paths[1],
      })),
      tool(
        write,
        'study_path',
        'Learn discovery',
        'Study or grant magic and traditions.',
        {
          faction,
          branch: choice(topics),
          node: integer(paths[0].length - 1, 'Discovery index.'),
          grant: flag,
        },
        ['faction', 'branch', 'node'],
        (g, a) => study(g, a.faction, a.branch === 'magic' ? 0 : 1, a.node, a.grant),
      ),
      tool(
        write,
        'set_culture',
        'Species and traditions',
        'Design species, ship rig and research options.',
        {
          faction,
          trait: choice(traits),
          climate: choice(climates),
          rig: choice(rigs),
          web: flag,
          free: flag,
        },
        ['faction'],
        (g, a) => {
          const c = change(activeFaction(g, a.faction))
          if (a.trait) c.trait = traits.indexOf(a.trait)
          if (a.climate) c.climate = climates.indexOf(a.climate)
          if (a.rig) c.rig = rigs.indexOf(a.rig)
          if (a.web !== undefined) c.web = a.web
          if (a.free !== undefined) c.free = a.free
        },
      ),
      tool(
        write,
        'scheme',
        'Start intrigue',
        'Assign an adult agent to a mission.',
        { faction, target: faction, person, mission: choice(missions) },
        ['faction', 'target', 'person', 'mission'],
        (g, a) => scheme(g, a.faction, a.target, a.person, missions.indexOf(a.mission)),
      ),
      tool(
        write,
        'seat_council',
        'Seat a council',
        'Draft and appoint a full council. An optional house name gives its eligible members preference.',
        { faction, priority: choice([...councilGoals, 'Credits'] as const), house: text },
        ['faction'],
        (g, a) => {
          activeFaction(g, a.faction)
          // Older exported designs called the treasury priority Credits.
          const priority = a.priority === 'Credits' ? 'Mana' : a.priority
          const ids = draftCouncil(g, a.faction, priority, a.house)
          seatCouncil(g, a.faction, ids)
          return { people: ids }
        },
      ),
      tool(
        write,
        'distribute_fiefs',
        'Distribute estates',
        'Grant every settled world in a realm under the same terms. Omit person to rotate through the court.',
        { faction, person, tax: integer(100, 'Tax percentage.'), levy: integer(100, 'Levy percentage.') },
        ['faction', 'tax', 'levy'],
        (g, a) => signEstates(g, a.faction, { estate: '', person: a.person ?? -1, tax: a.tax, levy: a.levy }),
      ),
      tool(
        write,
        'adopt_faith',
        'Adopt a faith',
        'Enter an existing faith index or found a new faith with name, doctrine and office. By default local exceptions remain.',
        {
          faction,
          faith: integer(255, 'Existing faith index from the archive.'),
          name: text,
          doctrine: choice(doctrines),
          office: text,
          adoption: choice(adoptions),
        },
        ['faction'],
        (g, a) => {
          const mode = a.adoption ?? adoptions[0]
          if (a.faith !== undefined) {
            if (a.name || a.office || a.doctrine)
              throw Error('Choose an existing faith or provide a new foundation.')
            adoptFaith(g, a.faction, a.faith, mode)
          } else {
            if (!a.name || !a.doctrine || !a.office)
              throw Error('A new faith needs a name, doctrine and office.')
            adoptFaith(g, a.faction, { name: a.name, doctrine: a.doctrine, office: a.office }, mode)
          }
          return { faith: g.archive!.states[a.faction] }
        },
      ),
      tool(
        write,
        'learn_path',
        'Learn an entire path',
        'Complete a discovery and its missing prerequisites. Pay the realm cost unless grant is true.',
        {
          faction,
          branch: choice(topics),
          node: integer(paths[0].length - 1, 'Destination index from get_paths.'),
          grant: flag,
        },
        ['faction', 'branch', 'node'],
        (g, a) => learnPath(g, a.faction, a.branch === 'magic' ? 0 : 1, a.node, a.grant ? 'grant' : 'realm'),
      ),
      tool(
        write,
        'launch_armada',
        'Launch an armada',
        'Place fleet stacks and civilian ships at an owned colony. Available officers take command unless orders are vacant. Normal upkeep applies.',
        {
          faction,
          ...world,
          wings: integer(512, 'Combat fleet count.'),
          ships: integer(perWing, 'Warships per wing.', 1),
          science: integer(512, 'Science ship count.'),
          miners: integer(512, 'Mining ship count.'),
          orders: choice(armadaOrders),
        },
        ['faction', 'system', 'planet'],
        (g, a) =>
          launchArmada(g, a.faction, {
            system: a.system,
            planet: a.planet,
            wings: a.wings ?? 0,
            ships: a.ships ?? 1,
            science: a.science ?? 0,
            miners: a.miners ?? 0,
            orders: a.orders ?? 'hold',
          }),
      ),
      tool(
        write,
        'queue_works',
        'Order public works',
        'Queue a project and optional second project on eligible colonies across one empire. Existing queues are kept.',
        { faction, project: choice(publicProjects), second: choice(publicProjects) },
        ['faction', 'project'],
        (g, a) => queueWorks(g, a.faction, a.second ? [a.project, a.second] : [a.project]),
      ),
      tool(
        read,
        'get_experiment',
        'Inspect experiment',
        'List council permissions, scheduled decrees and current measurements for a realm.',
        { faction },
        ['faction'],
        (g, { faction: id }) => {
          const f = at(g.factions, id, 'faction')
          return {
            turn: g.turn,
            powers: councilPowers,
            mask: f.autonomy ?? fullAutonomy,
            decrees: (f.decrees ?? []).map(({ turn, kind, amount }, index) => ({
              index,
              turn,
              kind: directives[kind],
              amount,
            })),
            conditions: signals.map((name, i) => ({ name, now: observed(g, id, i) })),
          }
        },
      ),
      tool(
        write,
        'set_autonomy',
        'Set council permissions',
        'Limit the existing AI council for one empire. Does not turn the council on.',
        {
          faction,
          mask: integer(
            fullAutonomy,
            'Sum any of diplomacy 1, priorities 2, settlement 4, construction 8, orders 16 and garrisons 32.',
          ),
        },
        ['faction', 'mask'],
        (g, a) => {
          at(g.factions, a.faction, 'faction').autonomy = a.mask
          return { mask: a.mask }
        },
      ),
      tool(
        write,
        'schedule_decree',
        'Schedule a decree',
        'Queue an intervention for the start of a future month. Inspect it with get_experiment.',
        {
          faction,
          after: integer(1200, 'Months from now.', 1),
          kind: choice(directives),
          amount: integer(
            1e9,
            'Positive grant, 1 to 1000 arrivals, signed troop change or zero-based policy or research index.',
            -1e6,
          ),
        },
        ['faction', 'after', 'kind', 'amount'],
        (g, a) => {
          schedule(g, a.faction, g.turn + a.after, directives.indexOf(a.kind), a.amount)
          return { turn: g.turn + a.after }
        },
      ),
      tool(
        write,
        'cancel_decree',
        'Cancel a decree',
        'Cancel a still-pending decree for one realm.',
        { faction, index: integer(31, 'Pending index from get_experiment.') },
        ['faction', 'index'],
        (g, a) => cancel(g, a.faction, a.index),
      ),
      tool(
        write,
        'advance_until',
        'Simulate to a condition',
        'Check the selected empire at the end of each month. Shares the twelve-month script limit with advance.',
        {
          faction,
          signal: choice(signals),
          threshold: integer(1e9, 'Mana below or population at least. Defaults to zero.', -1e9),
          steps: integer(12, 'Maximum number of months. Defaults to twelve.', 1),
        },
        ['faction', 'signal'],
        (g, a) => {
          const limit = a.steps ?? 12
          if (stage && months + limit > 12) throw Error('Advance at most twelve months per submission.')
          const goal = target(g, a.faction, limit, signals.indexOf(a.signal), a.threshold ?? 0)
          const { advanced, reason } = interval(g, limit, goal)
          if (stage) months += advanced
          return { turn: g.turn, advanced, reason }
        },
      ),
      tool(
        write,
        'advance',
        'Advance simulation',
        'Simulate one month by default. A script can advance at most twelve months in total.',
        {
          steps: integer(12, 'Months to simulate.', 1),
        },
        [],
        (g, { steps = 1 }) => {
          if (stage) {
            months += steps
            if (months > 12) throw Error('Advance at most twelve months per submission.')
          }
          advance(g, steps)
          return { turn: g.turn }
        },
      ),
    ]
  }

  return appAutomation({
    prefix: 'fourx',
    commands: catalog(),
    session() {
      const draft = structuredClone(d.game)
      const events: string[] = []
      return { commands: catalog(draft, events), commit: () => publish(draft, events) }
    },
  })
}
