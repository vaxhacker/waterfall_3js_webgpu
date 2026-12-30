import { adult, living, rule, years } from '@4xsimulator/sdk/lineage'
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
import { setRelation } from '@4xsimulator/sdk/council'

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
        name: records[id]!.name,
        age: years(g, records[id]!),
        adult: adult(g, id),
        element: symbols[doctrine(g, id)],
        opinion: ruler >= 0 && id !== ruler ? opinion(g, id, ruler).value : null,
        away: f.airship?.passenger === id,
      })),
    },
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
  function publish(game: Galaxy) {
    if (!d.edit(draft => Object.assign(draft, game))) throw Error('Could not commit this simulation edit.')
  }

  function catalog(stage?: Galaxy) {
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
            const result = act(g, args as Input<P, K>)
            if (!readOnly && !stage) publish(g)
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
        'Assign an adult from get_court().people.results to a ministry. Use -1 to vacate the office.',
        { faction, office: choice(offices), person: { ...person, minimum: -1 } },
        ['office', 'person'],
        (g, { faction = g.player, office, person }) => {
          activeFaction(g, faction)
          if (!g.archive) throw Error('Found the houses before making appointments.')
          appoint(g, faction, offices.indexOf(office), person)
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
          Object.assign(g, generate(a.seed, a.columns, a.rows, a.count))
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
        'Edit any world, including its orbit in AU and initial angle in radians.',
        {
          ...world,
          name: text,
          climate: choice(climates),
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
          const p = patch(at(planets, planet, 'planet'), values)
          if (p.owner < 0 && values.population !== undefined) throw Error('Set an owner for this population.')
          if (values.owner === -1) {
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
          role: choice(['Governor', 'Scientist', 'Admiral']),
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
      return { commands: catalog(draft), commit: () => publish(draft) }
    },
  })
}
