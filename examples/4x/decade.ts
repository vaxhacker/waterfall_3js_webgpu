import { corridor, openRoute } from '@4xsimulator/sdk/caravans'
import { setRelation } from '@4xsimulator/sdk/council'
import { opinion, remember } from '@4xsimulator/sdk/diet'
import { capital } from '@4xsimulator/sdk/domains'
import { grantFief } from '@4xsimulator/sdk/fealty'
import { books, post } from '@4xsimulator/sdk/finance'
import { directOrder, launchIssue, spawnFleet } from '@4xsimulator/sdk/fleet'
import { defaults } from '@4xsimulator/sdk/institutions'
import { adopt, adult, citizen, invest, line, rule, succession } from '@4xsimulator/sdk/lineage'
import { date, note, type Decade, type Galaxy } from '@4xsimulator/sdk/model'
import { takeSeat } from '@4xsimulator/sdk/perspective'
import { commission, seat, sovereign } from '@4xsimulator/sdk/privileges'
import { deposits, initialRules } from '@4xsimulator/sdk/society'

const years = 10
const duration = years * 12
const closing = 'Verdict · '

function record(g: Galaxy, text: string) {
  const history = g.decade!.chronicle
  history.push((date(g.turn) + ' · ' + text).slice(0, 500))
  if (history.length > 160) history.shift()
  note(g, text)
}

function home(g: Galaxy, realm: number) {
  const at = capital(g, realm)
  return at && g.systems[at[0]]!.planets[at[1]]
}

// Follow the founding ruler's adopted child even after a change of law or a coronation.
function court(g: Galaxy, d: Decade) {
  const crown = seat(g, d.realm)
  const people = g.archive?.people ?? []
  const founder = crown?.reigns[0]?.person ?? -1
  const child = people.findIndex(p => p.realm === d.realm && p.died === null && p.adopted.includes(founder))
  const heir = child >= 0 ? child : ((crown && g.archive && line(g.archive, crown)[0]) ?? crown?.holder ?? -1)
  const duke = sovereign(g, d.rival)
  const voters = people.flatMap((p, i) => (p.realm === d.realm && i !== heir && adult(g, i) ? [i] : []))
  const support =
    heir < 0 || !voters.length
      ? 0
      : Math.round(voters.reduce((sum, i) => sum + opinion(g, i, heir).value, 0) / voters.length)
  const favour = duke >= 0 && heir >= 0 ? opinion(g, duke, heir).value : 0
  return { crown, heir, duke, voters, support, favour, name: people[heir]?.name ?? 'the claimant' }
}

export function beginDecade(g: Galaxy): void {
  if (g.decade) throw Error('The First Decade is already under way.')
  const realm = 0
  const neighbour = g.factions
    .flatMap((f, id) => {
      if (!id || f.extinct) return []
      const path = corridor(g, realm, id).path
      return path.length ? [{ id, hops: path.length - 1 }] : []
    })
    .sort((a, b) => a.hops - b.hops)[0]
  const port = home(g, realm)
  if (!neighbour || !port || !g.archive) throw Error('The ducal charter requires two connected courts.')
  const rival = neighbour.id
  const crown = g.factions[realm]!
  const duchy = g.factions[rival]!
  g.decade = { start: g.turn, realm, rival, answers: [], chronicle: [] }
  takeSeat(g, realm)
  crown.ai = false
  rule(g, realm, 'Feudal monarchy')
  rule(g, rival, 'Merchant principality')
  seat(g, rival)!.name = 'Duke of the Crossing'
  const ruler = sovereign(g, realm)
  const heir = citizen(g, realm, 18)
  adopt(g, ruler, heir)
  // The home march gives the heir income and a place on the electoral roll.
  grantFief(g, realm, capital(g, realm)![0], -1, heir, 70, 10)
  const courtier = court(g, g.decade)
  for (const i of courtier.voters) remember(g, i, heir, -45, 'The disputed adoption')
  remember(g, courtier.duke, heir, -15, 'Contested the toll charter')

  // Bond proceeds have already gone to the old fleet. The interest is settled by Finance.
  post(g, realm, 'Scenario', 'Arrears of the Admiralty', -155)
  crown.finance!.debt = 600
  commission(g, realm)
  crown.engine!.deck = 1
  port.population = 36
  port.focus = 'Research'
  port.priority = 'Laboratories'
  port.resources = { ...deposits(port), Power: 5 }
  port.luxury = 1
  home(g, rival)!.luxury = 0
  Object.assign(crown.finance!.society.stores, { Alloys: 5, Energy: 36 })
  crown.vault = [1, 12, 0, 0]
  duchy.vault = [15, 0, 0, 0]
  setRelation(g, realm, rival, 'Trade')
  openRoute(g, realm, rival, 1, 0)
  record(
    g,
    'The Crown owes 600 mana at 12 a month. The court disputes the adoption of ' +
      courtier.name +
      ' and the grant of the home march. Duke ' +
      g.archive.people[courtier.duke]!.name +
      ' of ' +
      duchy.name +
      ' holds the silk road, ' +
      neighbour.hops +
      ' jumps to the gold works. Below 6 alloys the engine imports 12 more for 1 gold.',
  )
}

type Choice = {
  label: string
  effect: string
  mana?: number
  support?: number
  favour?: number
  apply?: () => void
}
type Docket = { title: string; body: string; choices: Choice[] }

function terms(c: Choice) {
  const signed = (n: number) => (n > 0 ? '+' : '') + n
  return [
    c.effect,
    c.mana && signed(c.mana) + ' mana',
    c.support && signed(c.support) + ' court opinion',
    c.favour && signed(c.favour) + ' ducal opinion',
  ]
    .filter(Boolean)
    .join(' · ')
}

function docket(g: Galaxy): Docket | undefined {
  const d = g.decade
  if (!d || d.answers.length >= years || g.turn - d.start < 12 * d.answers.length) return
  const { realm, rival, answers } = d
  const f = g.factions[realm]!
  if (f.extinct) return
  const { name, crown, heir, favour, support } = court(g, d)
  const b = books(f)
  const { institutions, stores } = b.society
  const policy = institutions.policy
  const port = home(g, realm)
  const line = f.caravan?.partner === rival ? f.caravan : undefined
  const duchy = g.factions[rival]!
  const discount = favour >= 0
  const retire = (cap: number) => Math.min(b.debt, cap)
  const pay = (amount: number) => {
    b.debt -= amount
  }
  const cargo = (alloys: number) => {
    stores.Alloys = Math.min(1e9, stores.Alloys + alloys)
  }
  const road = corridor(g, realm, rival)
  const partner = !duchy.extinct && road.path.length > 0
  const pact = () => {
    setRelation(g, realm, rival, 'Trade')
    if (!line || line.out !== 1 || line.back !== 0) openRoute(g, realm, rival, 1, 0)
  }
  const transferPower = (government: string) => {
    rule(g, realm, government)
    if (crown) succession(g, crown)
  }
  switch (answers.length) {
    case 0:
      return {
        title: 'Six seals in pawn',
        body:
          'Six bonds cost 12 mana a month. The court refuses to swear to ' +
          name +
          '. The Duke of ' +
          duchy.name +
          ' offers to strike two seals in return for the customs house.',
        choices: [
          {
            label: 'Lease the customs house',
            effect: 'Cancel ' + retire(200) + ' debt. Mercantilist tariffs',
            support: -10,
            favour: 22,
            apply() {
              pay(retire(200))
              policy.trade = 'Mercantilism'
            },
          },
          {
            label: 'Sell the coronation plate',
            effect: 'Cancel ' + retire(100) + ' debt',
            mana: 25,
            support: 8,
            favour: -10,
            apply() {
              pay(retire(100))
            },
          },
          {
            label: 'Tax the landing quays',
            effect: 'Set income tax to 20%',
            mana: 60,
            support: -6,
            apply() {
              b.budget.tax = 20
            },
          },
        ],
      }
    case 1:
      return {
        title: 'The empty chair',
        body:
          (answers[0] === 0
            ? 'A ducal clerk now sits beside the throne.'
            : 'The customs keys still hang from the royal belt.') +
          ' At supper, no lord will share a trencher with ' +
          name +
          '. A public gesture could sway the household.',
        choices: [
          {
            label: 'Open the royal kitchens',
            effect: 'Fund services at 4 mana per colony',
            mana: -30,
            support: 26,
            apply() {
              b.budget.services = 4
            },
          },
          {
            label: 'Read the blood rolls',
            effect: 'Make caste hereditary',
            mana: 40,
            support: -12,
            favour: 18,
            apply() {
              policy.caste = 'Hereditary'
            },
          },
          {
            label: 'Seat the guild masters',
            effect: 'Open the castes to apprentices',
            mana: -10,
            support: 14,
            favour: -8,
            apply() {
              policy.caste = 'Open'
            },
          },
        ],
      }
    case 2:
      return {
        title: 'A tooth of gold',
        body:
          'A split pin jams the customs drum. ' +
          stores.Alloys +
          ' alloys remain. Under the ducal pact, when fewer than 6 remain, one gold buys 12 spare bearings. The guild wants its own foundry.',
        choices: [
          {
            label: 'Accept the stamped cogs',
            effect: '12 alloys. Keep the gold contract',
            mana: discount ? -12 : -36,
            favour: 12,
            apply() {
              cargo(12)
            },
          },
          {
            label: 'Cast the parts at home',
            effect: 'Capital shifts to industry and planning. End imports',
            mana: -65,
            support: 12,
            favour: -18,
            apply() {
              if (port) {
                port.focus = 'Industry'
                port.priority = 'Planning'
              }
            },
          },
          {
            label: 'Lay up the engine',
            effect: 'Idle the mill. End imports and sell its dies',
            mana: 80,
            support: -14,
            apply() {
              if (f.engine) f.engine.deck = 3
            },
          },
        ],
      }
    case 3: {
      const dock = road.path[0]
      const gap = road.risk[0]
      const escort: Choice =
        dock !== undefined &&
        gap !== undefined &&
        line &&
        !road.issue &&
        g.player === realm &&
        !launchIssue(g, dock)
          ? {
              label: 'Charter an escort',
              effect: 'Send a 6-power frigate to guard ' + g.systems[gap]!.name,
              mana: -60,
              support: 8,
              apply() {
                const id = g.nextFleet
                spawnFleet(g, dock, 'The Lantern Guard', 6)
                directOrder(g, id, gap)
              },
            }
          : {
              label: 'Let the Duke insure the blimps',
              effect: 'Collect an advance against the next voyage',
              mana: 68,
              support: -10,
              favour: 14,
            }
      return {
        title: line?.losses ? 'The widows of the crossing' : 'The pilots of the crossing',
        body:
          'The convoy ledger shows ' +
          (line?.deliveries ?? 0) +
          ' deliveries and ' +
          (line?.losses ?? 0) +
          ' losses. The families of the aeronauts demand a share of the next silk cargo.',
        choices: [
          {
            label: 'Endow a mariners’ hospital',
            effect: 'Services at 4 mana per colony',
            mana: -45,
            support: 20,
            apply() {
              b.budget.services = 4
            },
          },
          escort,
          {
            label: 'Reserve the shares for crews',
            effect: 'Workers receive provisions first',
            support: 10,
            favour: -8,
            apply() {
              b.society.rules.distribution = 'Workers first'
            },
          },
        ],
      }
    }
    case 4:
      return {
        title: 'The charter of the brass loom',
        body:
          (answers[2] === 1
            ? 'The royal foundry has made a copy of the Duke’s escapement.'
            : 'A smuggler brings a rubbing of the Duke’s escapement.') +
          ' Who owns a design that a thousand hands can build?',
        choices: [
          {
            label: 'Grant letters patent',
            effect: 'Chartered companies and ranked estates',
            mana: 100,
            support: -18,
            favour: 16,
            apply() {
              Object.assign(policy, defaults('Chartered'))
              b.society.rules = initialRules('Estates')
            },
          },
          {
            label: 'Vest the looms in the parishes',
            effect: 'Common ownership and planned production',
            mana: -80,
            support: 18,
            favour: -16,
            apply() {
              Object.assign(policy, defaults('Marxism'))
              b.society.rules = initialRules('Planned')
            },
          },
          {
            label: 'Auction the patterns',
            effect: 'Private ownership and market wages',
            mana: 32,
            support: -5,
            apply() {
              Object.assign(policy, defaults('Capitalism'))
              b.society.rules = initialRules('Market')
            },
          },
        ],
      }
    case 5:
      return {
        title: 'The book of absences',
        body:
          ['The chartered factors', 'The parish delegates', 'The merchant princes'][answers[4]!] +
          ' have punched every missed shift into cards. ' +
          name +
          ' finds the names of sick children among the absentees. The magistrates await a sentence.',
        choices: [
          {
            label: 'Burn the arrears rolls',
            effect: 'Income tax falls to 0%',
            mana: -40,
            support: 24,
            apply() {
              b.budget.tax = 0
            },
          },
          {
            label: 'Collect every tithe',
            effect: 'Income tax set to 30%',
            mana: 85,
            support: -24,
            apply() {
              b.budget.tax = 30
            },
          },
          {
            label: 'Train replacement clerks',
            effect: 'Open castes and train 6 per colony',
            mana: -45,
            support: 10,
            apply() {
              policy.caste = 'Open'
              b.society.rules.training = 6
            },
          },
        ],
      }
    case 6:
      return {
        title: 'A second seal on every sail',
        body:
          'The Duke’s opinion of ' +
          name +
          ' stands at ' +
          favour +
          '. ' +
          (partner
            ? 'The blimps can sail again if the Crown accepts the new toll roll.'
            : 'No safe passage remains to the ducal port. The merchants ask for a royal reserve.'),
        choices: [
          partner
            ? {
                label: 'Renew the ducal pact',
                effect: 'Trade and a silk route for gold. 12 alloys',
                mana: discount ? -16 : -60,
                favour: 18,
                apply() {
                  pact()
                  cargo(12)
                },
              }
            : {
                label: 'Buy the merchants’ reserve',
                effect: '24 alloys',
                mana: -80,
                support: 10,
                apply() {
                  cargo(24)
                },
              },
          {
            label: 'Break the monopoly',
            effect: 'Open customs. End the ducal pact and imports',
            mana: 45,
            support: 12,
            favour: -32,
            apply() {
              policy.trade = 'Open'
              if (g.treaties[realm]![rival] === 'Trade' && !duchy.extinct)
                setRelation(g, realm, rival, 'Peace')
              if (line) delete f.caravan
            },
          },
          {
            label: 'Let the engine barons collect',
            effect: 'Iron Demesne. Engine barons set tolls',
            mana: 125,
            support: -20,
            favour: 10,
            apply() {
              Object.assign(policy, defaults('Technofeudalism'))
            },
          },
        ],
      }
    case 7: {
      const discountDebt = retire(discount ? 300 : 100)
      const bonds = b.debt
      return {
        title: 'The creditor’s masquerade',
        body:
          (b.debt
            ? 'The bondholders arrive at the winter ball in black masks. ' + b.debt + ' mana still falls due.'
            : 'The last bond has been redeemed. The guilds offer to reopen the credit books.') +
          ' A messenger slips a counteroffer into the dance card of ' +
          name +
          '.',
        choices: [
          {
            label: bonds ? 'Buy back the seals' : 'Hold a jubilee',
            effect: bonds ? 'Retire all remaining bonds' : 'Celebrate the paid debt',
            mana: -bonds,
            support: 14,
            apply() {
              pay(bonds)
            },
          },
          {
            label: 'Pledge the customs rolls',
            effect: (discountDebt ? 'Cancel ' + discountDebt + ' debt. ' : '') + 'Mercantilist tariffs',
            support: -12,
            favour: 16,
            apply() {
              pay(discountDebt)
              policy.trade = 'Mercantilism'
            },
          },
          { label: 'Auction the palace silver', effect: 'Replenish the treasury', mana: 115, support: -8 },
        ],
      }
    }
    case 8:
      return {
        title: 'The oath of the lanterns',
        body:
          'At the vigil, each elector lights a lamp for a candidate. Court opinion of ' +
          name +
          ' is ' +
          support +
          '. At dawn the Crown can still change the succession compact.',
        choices: [
          {
            label: 'Swear to the claimant',
            effect: 'Endorse ' + name + ' for the ballot',
            mana: -75,
            support: 20,
            apply() {
              if (adult(g, heir) && g.archive!.people[heir]!.realm === realm) f.nominee = heir
            },
          },
          {
            label: 'Enfranchise the ports',
            effect: 'Open castes. Clear the royal endorsement',
            support: 12,
            favour: -16,
            apply() {
              policy.caste = 'Open'
              delete f.nominee
            },
          },
          {
            label: 'Sell the court warrants',
            effect: 'Raise ticket fares to 4 mana',
            mana: 110,
            support: -16,
            favour: 12,
            apply() {
              b.budget.fare = 4
            },
          },
        ],
      }
    case 9:
      return {
        title: 'Who shall keep the keys?',
        body:
          'The chamberlain sets the keys of the counting house beside the crown. ' +
          (support >= 0 ? 'The benches cheer ' : 'The benches fall silent at the name of ') +
          name +
          '. The last writ transfers power today.' +
          (g.turn - d.start < duration ? ' The books close at the end of the tenth year.' : ''),
        choices: [
          {
            label: 'Crown ' + name,
            effect:
              'Feudal monarchy. ' + (support < 0 ? 'Pay for an armed escort' : 'Collect the coronation gift'),
            mana: support < 0 ? -120 : 60,
            apply() {
              rule(g, realm, 'Feudal monarchy')
              if (crown && heir >= 0) invest(g, crown, heir)
            },
          },
          {
            label: 'Call the electors',
            effect: 'Imperial Diet. Elect a sovereign from the court',
            mana: 30,
            apply() {
              transferPower('Imperial Diet')
            },
          },
          {
            label: 'Convene the computors',
            effect: 'Chancery of Engines. Prefer a scientist and grant 4 extra turns per month',
            mana: -40,
            apply() {
              transferPower('Chancery of Engines')
            },
          },
        ],
      }
  }
}

export function petition(g: Galaxy) {
  const request = docket(g)
  if (!request) return
  return {
    title: request.title,
    body: request.body,
    choices: request.choices.map(c => ({ label: c.label, effect: terms(c) })),
  }
}

export function answer(g: Galaxy, index: number): void {
  const request = docket(g)
  const c = request?.choices[index]
  if (!request || !Number.isInteger(index) || !c) throw Error('Choose a response to a pending petition.')
  const d = g.decade!
  const { voters, heir, duke } = court(g, d)
  if (c.support) for (const id of voters) remember(g, id, heir, c.support, request.title)
  if (c.favour) remember(g, duke, heir, c.favour, request.title)
  post(g, d.realm, 'Scenario', request.title, c.mana ?? 0)
  c.apply?.()
  d.answers.push(index)
  const accession =
    d.answers.length === years
      ? ' · ' + (g.archive?.people[sovereign(g, d.realm)]?.name ?? 'No successor')
      : ''
  record(g, request.title + ' · ' + c.label + ' · ' + terms(c) + accession)
  if (d.answers.length === years && g.turn - d.start >= duration) close(g, d)
}

function reckoning(g: Galaxy, d: Decade) {
  const f = g.factions[d.realm]!
  if (f.extinct) return 'The throne stands empty. The realm has fallen.'
  const { crown, name, support, favour } = court(g, d)
  const ruler = g.archive?.people[crown?.holder ?? -1]?.name ?? 'Vacant seat'
  const debt = books(f).debt
  const line = f.caravan
  const trade = line?.partner === d.rival && !corridor(g, d.realm, d.rival).issue
  return (
    ruler +
    ' · ' +
    f.government +
    ' · ' +
    f.credits +
    ' mana · ' +
    debt +
    ' debt (' +
    debt / 50 +
    '/mo) · Opinion of ' +
    name +
    ' · Court ' +
    support +
    ' · Duke ' +
    favour +
    ' · ' +
    (trade
      ? 'Ducal route ' + line.deliveries + ' delivered, ' + line.losses + ' lost'
      : 'Ducal route closed') +
    ' · ' +
    books(f).society.stores.Alloys +
    ' alloys'
  )
}

function close(g: Galaxy, d: Decade) {
  const f = g.factions[d.realm]!
  const crossing =
    f.caravan?.partner === d.rival && f.caravan.deliveries > 0 && !corridor(g, d.realm, d.rival).issue
  const verdict = f.extinct
    ? 'The broken seal'
    : f.credits < 0
      ? 'An empty treasury'
      : books(f).debt > 0
        ? 'The bondholders endure'
        : court(g, d).support < 0
          ? 'A solvent but divided court'
          : crossing
            ? 'A crown in good standing'
            : 'A crown without its crossing'
  record(g, closing + verdict + ' · ' + reckoning(g, d))
}

export function assessment(g: Galaxy): string {
  const d = g.decade
  if (!d) return 'Keep the treasury solvent, retire six bonds and win the court for the adopted heir.'
  const last = d.chronicle.at(-1)
  if (d.answers.length === years && g.turn - d.start >= duration && last?.includes(closing))
    return last.slice(last.indexOf(closing))
  return reckoning(g, d)
}

export function decadeTurn(g: Galaxy): void {
  const d = g.decade
  if (!d) return
  const elapsed = g.turn - d.start
  if (elapsed <= 0 || elapsed > duration) return
  const f = g.factions[d.realm]!
  const imports = d.answers[2] === undefined || d.answers[2] === 0
  // A delivered gold ingot pays the ducal foundry for a year's bearings.
  // A raid or a closed corridor can strand the mill. Domestic foundries
  // and market purchases can cover the gap without paying the contract.
  if (
    !f.extinct &&
    imports &&
    d.answers[6] !== 1 &&
    f.engine &&
    f.engine.deck !== 3 &&
    f.caravan?.partner === d.rival &&
    f.caravan.back === 0 &&
    f.vault?.[0] &&
    f.finance &&
    f.finance.society.stores.Alloys < 6 &&
    !corridor(g, d.realm, d.rival).issue
  ) {
    f.vault[0]!--
    f.finance.society.stores.Alloys += 12
    record(g, 'A ducal packet unloads 12 alloys for the engine in exchange for 1 gold.')
  }
  if (elapsed === duration && d.answers.length === years) close(g, d)
  else if (elapsed % 12 === 0) record(g, 'Year ' + elapsed / 12 + ' · ' + reckoning(g, d))
}
