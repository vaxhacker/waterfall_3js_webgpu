import { html, nothing, svg } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { toggleButton } from '@waterfallsim/sdk/controls'
import { assay, corridor, extraction, luxuries, openRoute, vein } from '@4xsimulator/sdk/caravans'
import { setRelation } from '@4xsimulator/sdk/council'
import { figures, track } from '@4xsimulator/sdk/finance-ui'
import { order, route, travelMonths } from '@4xsimulator/sdk/fleet'
import { choose } from '@4xsimulator/sdk/leaders'
import { note, type Desk, type Faction, type Galaxy } from '@4xsimulator/sdk/model'
import { jobs, setPriority, supplyPlans, type Plan } from '@4xsimulator/sdk/society'
import { empire } from '@4xsimulator/sdk/society-ui'

const fmt = (n: number) => n.toLocaleString('en-US')
const stock = (f: Faction, k: number) => f.vault?.[k] ?? 0

// Households consume from opening stocks. Caravans load after the harvest.
function available(f: Faction, plan: Plan, k: number) {
  return Math.min(1e9, Math.max(0, stock(f, k) - 1) + plan.harvest[k]!)
}

function seal(k: number) {
  const ink = ['#ffd880', '#e3bbff', '#ffac67', '#ff9ba3'][k]!
  const motif = [
    svg`<path d="M8 21l4-9h9l4 9zM10 17h13M17 12l3 9"/>`,
    svg`<path d="M9 12q4 2 7-1t7 0v10q-4-2-7 1t-7 0zM9 17q4 2 7-1t7 0"/>`,
    svg`<path d="M16 7l7 7-3 8-6 2-5-8zM16 7l3 8-5 9M9 16l10-1 4-1"/>`,
    svg`<path d="M9 23l13-13M16 16Q7 16 10 10q6 0 6 6ZM16 17q0 7 6 5 0-5-6-5Z"/>`,
  ]
  return html`<svg width="32" height="32" style="flex:none" aria-hidden="true" fill="none" stroke=${ink} stroke-linejoin="round">
    <circle cx="16" cy="16" r="14.5" stroke-dasharray="1 2"/><circle cx="16" cy="16" r="12.5" fill=${ink} fill-opacity=".1"/>
    <g stroke-width="1.5">${motif[k]}</g></svg>`
}

function deposit(d: Desk, plan: Plan) {
  const g = d.game
  const colony = plan.colonies.find(c => c.system === d.system && c.planet === d.planet) ?? plan.colonies[0]
  if (!colony) return html`<p>Settle a world to harvest luxuries.</p>`
  const { p, system, planet, work } = colony
  const k = vein(p)
  const role = [3, 5, 4, 0][k]!
  const job = jobs[role]!
  const natural = { ...p }
  delete natural.luxury
  return html`<div class="card">
    <div class="ticker"><h3>Natural resources</h3><small>${p.climate} · ${g.systems[system]!.name}</small></div>
    ${choose(
      'Colony',
      plan.colonies.map(
        c => c.p.name + ' · ' + luxuries[vein(c.p)] + ' · ' + extraction(c.p, c.work.filled) + '/mo',
      ),
      plan.colonies.indexOf(colony),
      n => {
        const c = plan.colonies[n]!
        d.select(c.system, c.planet)
      },
    )}
    <div class="grid">
      ${choose(
        'Luxury deposit',
        [...luxuries, 'Climate · ' + luxuries[vein(natural)]],
        p.luxury ?? luxuries.length,
        n =>
          d.edit(v => {
            const world = v.systems[system]!.planets[planet]!
            if (n === luxuries.length) delete world.luxury
            else world.luxury = n
            note(v, world.name + ' now yields ' + luxuries[vein(world)] + '.')
          }),
      )}
      ${numberField(
        'Richness',
        p.richness,
        1,
        5,
        'Shared mineral grade from 1 to 5',
        n =>
          d.edit(v => {
            v.systems[system]!.planets[planet]!.richness = n
            note(v, p.name + ' · mineral richness set to ' + n + '.')
          }),
        true,
      )}
    </div>
    <div class="ticker"><span>${job} · ${work.filled[role]} / ${work.caps[role]} jobs</span>
      <strong>${extraction(p, work.filled)} ${luxuries[k]} / mo</strong></div>
    ${track(extraction(p, work.filled), 5)}
    <p>Each world yields up to five units a month. Richness also affects ore and natural crystal deposits.</p>
    ${
      work.caps[role] || p.priority === job
        ? html`
      <button @click=${() => d.edit(v => setPriority(v, system, planet, p.priority === job ? 'Balanced' : job))}>
        ${p.priority === job ? 'Restore balanced hiring' : 'Prioritize ' + job}</button>
      `
        : html`<p class="loss">No ${job} jobs here. Choose another deposit to harvest a luxury.</p>`
    }
    <small>Current hiring priority · ${p.priority ?? 'Balanced'}</small>
  </div>`
}

function bullion(d: Desk, f: Faction) {
  const gold = stock(f, 0)
  const buy = gold >= 1e9 ? 'Gold vault full.' : f.credits < 8 ? 'You need 8 mana to buy.' : ''
  const sell = !gold ? 'You need 1 gold to sell.' : f.credits + 6 > 1e9 ? 'Mana reserve full.' : ''
  return html`<div class="card">
    <div class="ticker"><h3>Gold exchange</h3><small>${fmt(f.credits)} mana · ${fmt(gold)} gold</small></div>
    <div class="row">
      <button class="primary" ?disabled=${!!buy} @click=${() => d.edit(g => assay(g, g.player, 1), 'Bought 1 gold for 8 mana')}>Buy 1 gold · 8 mana</button>
      <button ?disabled=${!!sell} @click=${() => d.edit(g => assay(g, g.player, -1), 'Sold 1 gold for 6 mana')}>Sell 1 gold · 6 mana</button>
    </div>
    ${buy || sell ? html`<small>${buy} ${sell}</small>` : nothing}
  </div>`
}

function luxuryApp(d: Desk): DesktopApp {
  return {
    id: 'luxuries',
    title: 'Luxuries',
    icon: 'star',
    width: 454,
    description: 'Survey deposits, trade gold for mana and supply the court with four luxuries.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!
      const plan = supplyPlans(g)[g.player]!
      return html`<section class="instrument finance" data-panel="luxuries" style="--plate:#473028;--mark:#ffd68d">
        ${empire(d)}
        ${
          f.extinct
            ? html`<p>This empire has dissolved. Choose a living empire to trade.</p>`
            : html`
          <div class="ticker"><h3>Court vault · ${plan.variety} / 4</h3>
            <strong>Hardship relief ${Math.floor(plan.variety / 2)}</strong></div>
          <div class="grid">${luxuries.map(
            (name, k) => html`<div class="card">
            <div class="row">${seal(k)}<b>${name}</b></div>
            <div class="ticker"><strong>${fmt(stock(f, k))}</strong><small>in stock</small></div>
            <small>Use ${Number(stock(f, k) > 0)} · Yield ${fmt(plan.harvest[k]!)}</small>
            <div class="ticker"><small>Before trade</small><b>${fmt(available(f, plan, k))}</b></div>
          </div>`,
          )}</div>
          <p>Each month the court consumes one of every stocked luxury before harvest. Each pair of different luxuries reduces hardship by one on every colony.</p>
          ${bullion(d, f)}
          ${deposit(d, plan)}
        `
        }
      </section>`
    },
  }
}

type Lane = ReturnType<typeof corridor>
const raidRisk = ({ path, risk }: Lane) => Math.ceil((60 * risk.length) / Math.max(1, path.length))

function chart(d: Desk, { path, risk, months, issue }: Lane, at: number) {
  const g = d.game
  const points = g.systems.map(s => [16 + s.x * 328, 16 + s.y * 104] as const)
  const selected = points[at]!
  const line = g.factions[g.player]!.caravan
  const distance = (path.length - 1) * Math.min(1, (line?.progress ?? 0) / months)
  const start = points[path[Math.floor(distance)]!]!
  const end = points[path[Math.ceil(distance)]!]!
  const offset = distance % 1
  // The stop selector below offers the same action by keyboard.
  function inspect(e: MouseEvent) {
    const rect = (e.currentTarget as SVGSVGElement).getBoundingClientRect()
    let nearest = -1,
      radius = 20
    for (const i of path) {
      const [x, y] = points[i]!
      const delta = Math.hypot(
        e.clientX - rect.left - (x * rect.width) / 360,
        e.clientY - rect.top - (y * rect.height) / 136,
      )
      if (delta < radius) {
        nearest = i
        radius = delta
      }
    }
    if (nearest >= 0) d.select(nearest)
  }
  return html`<svg viewBox="0 0 360 136" role="img" aria-label="Trade route. Gold marks the inspected stop. Red diamonds mark exposed systems."
    @click=${inspect}
    style="display:block;width:100%;background:radial-gradient(ellipse at center,#182f48,#060f20);border-radius:7px;cursor:crosshair;touch-action:manipulation">
    <g stroke="#d6bf8938" fill="none">
      <ellipse cx="180" cy="68" rx="170" ry="54"/>
      <ellipse cx="180" cy="68" rx="145" ry="40" transform="rotate(-10 180 68)"/>
      <path d="M4 68H356M180 4V132" stroke-dasharray="2 5"/>
    </g>
    ${points.map(([x, y]) => svg`<circle cx=${x} cy=${y} r="1.4" fill="#adc3e95e"/>`)}
    <polyline points=${path.map(i => points[i]!.join(',')).join(' ')} stroke="#dfc892" stroke-width="2" fill="none"/>
    ${path.map(i => {
      const [x, y] = points[i]!
      return svg`<g transform="translate(${x} ${y})">
        <title>${g.systems[i]!.name} · ${risk.includes(i) ? 'Exposed' : 'Protected'}</title>
        ${risk.includes(i) ? svg`<path d="M0 -6L6 0 0 6-6 0Z" fill="#ff967b"/>` : svg`<circle r="5" fill="#86f2d5"/>`}
        <circle r="2" fill="#142237"/>
      </g>`
    })}
    <circle cx=${selected[0]} cy=${selected[1]} r="10" fill="none" stroke="#ffda84" stroke-width="2"/>
    ${
      line && !issue
        ? svg`<path fill="white" stroke="#161b32" d="M0 -7L3 -2 8 0 3 2 0 7 -3 2 -8 0 -3 -2Z"
      transform="translate(${start[0] + (end[0] - start[0]) * offset} ${start[1] + (end[1] - start[1]) * offset})">
      <title>Caravan · month ${line.progress} of ${months}</title></path>`
        : nothing
    }
  </svg>`
}

function patrol(d: Desk, partner: number, at: number, selected: number, select: (id: number) => void) {
  const g = d.game
  const own = g.fleets.filter(s => s.owner === g.player && !s.science)
  const fleet = own.find(s => s.id === selected) ?? own[0]
  if (!fleet) return html`<small>You have no military fleets to send.</small>`
  const course = route(g, fleet.at, at)
  const end = fleet.path.at(-1)
  const issue = !course
    ? 'No connecting lanes.'
    : end === at
      ? 'Already bound for this stop.'
      : !course.length && end === undefined
        ? 'Already stationed here.'
        : ''
  const eta =
    course &&
    travelMonths(g.factions[g.player]!, course.length, course[0] === fleet.path[0] ? fleet.passage : 0)
  const fleets = g.fleets.map(s => (s === fleet ? { ...s, at } : s))
  const projected = corridor({ ...g, fleets }, g.player, partner)
  const danger = course?.find(
    i =>
      g.systems[i]!.planets.some(p => g.treaties[g.player]![p.owner] === 'War') ||
      g.fleets.some(s => s.at === i && g.treaties[g.player]![s.owner] === 'War'),
  )
  return html`
    ${choose(
      'Patrol fleet',
      own.map(s => s.name + ' · ' + g.systems[s.at]!.name),
      own.indexOf(fleet),
      n => select(own[n]!.id),
    )}
    <small>Power ${fleet.power} · ${end === undefined ? 'Holding position' : 'Bound for ' + g.systems[end]!.name}</small>
    ${
      issue
        ? html`<small>${issue}</small>`
        : html`
      ${end !== undefined ? html`<small class="loss">This replaces the current course.</small>` : nothing}
      ${danger !== undefined ? html`<small class="loss">Hostile forces at ${g.systems[danger]!.name} may interrupt this course.</small>` : nothing}
      ${
        fleet.at !== at
          ? html`<small>Raid risk after arrival · ${raidRisk(projected)}% if other fleets hold position.
        ${projected.risk.includes(fleet.at) ? g.systems[fleet.at]!.name + ' will lose protection.' : ''}</small>`
          : nothing
      }
      <button @click=${() => d.edit(v => order(v, fleet.id, at))}>
        ${at === fleet.at ? 'Halt and guard this stop' : 'Send patrol to ' + g.systems[at]!.name + ' · ' + eta + ' mo'}</button>
    `
    }
  `
}

function protection(d: Desk, lane: Lane, partner: number, selected: number, select: (id: number) => void) {
  const g = d.game
  const { path, risk, months } = lane
  if (!path.length) return html`<p>No connected ports. Both empires need a colony linked by jump lanes.</p>`
  const at = path.includes(d.system) ? d.system : (risk[0] ?? path[0]!)
  const here = g.fleets.filter(s => s.at === at)
  const exposed = risk.includes(at)
  const name = (i: number) => g.systems[i]!.name
  const chance = raidRisk(lane)
  return html`<div class="card">
    <div class="ticker"><h3>${name(path[0]!)} → ${name(path.at(-1)!)}</h3><small>${months} mo per exchange</small></div>
    <div class="ticker"><b class="gain">${path.length - risk.length} / ${path.length} protected</b>
      <b class=${chance ? 'loss' : 'gain'}>Raid risk ${chance}%</b></div>
    ${chart(d, lane, at)}
    <small>Pick a stop on the chart or below. Red diamonds mark exposed stops.</small>
    ${choose(
      'Inspect stop',
      path.map((i, n) => n + 1 + ' · ' + name(i) + ' · ' + (risk.includes(i) ? 'Exposed' : 'Protected')),
      path.indexOf(at),
      n => d.select(path[n]!),
    )}
    <div class="ticker"><h3>Fleets at ${name(at)}</h3><b class=${exposed ? 'loss' : 'gain'}>${exposed ? 'Exposed' : 'Protected'}</b></div>
    ${
      here.length
        ? here.map(
            s => html`<div class="ticker">
      <span>${s.name}</span><small>${g.factions[s.owner]!.name} · ${s.science ? 'Science' : s.power + ' power'}
      ${s.path.length ? ' → ' + name(s.path.at(-1)!) : ''}</small>
    </div>`,
          )
        : html`<small>No fleets stationed here.</small>`
    }
    <p>Station a military fleet from either partner at each stop. Raid risk rises with the share of unguarded stops, up to 60%. A raid costs the export and returns nothing.</p>
    ${patrol(d, partner, at, selected, select)}
  </div>`
}

type Proposal = { owner: number; partner: number; out: number; back: number }

function routeApp(d: Desk): DesktopApp {
  let draft: Proposal | undefined
  let fleet = -1
  function propose(next: Proposal | undefined) {
    draft = next
    d.refresh()
  }
  function manifest(g: Galaxy) {
    const owner = g.player,
      f = g.factions[owner]!,
      line = f.caravan
    if (f.extinct) return html`<p>This empire has dissolved. Choose a living empire to trade.</p>`
    const partners = g.factions.flatMap((q, i) => (i !== owner && !q.extinct ? [i] : []))
    if (!line && !partners.length) return html`<p>A trade route requires a second living empire.</p>`
    const proposal = draft?.owner === owner && partners.includes(draft.partner) ? draft : undefined
    const partner = line?.partner ?? proposal?.partner ?? partners[0]!
    const other = g.factions[partner]!
    const relation = g.treaties[owner]![partner]!
    const lane = corridor(g, owner, partner)
    const plans = supplyPlans(g)
    const reserves = (i: number) => luxuries.map((_, k) => available(g.factions[i]!, plans[i]!, k))
    const local = reserves(owner),
      foreign = reserves(partner)
    const out = line?.out ?? proposal?.out ?? local.indexOf(Math.max(...local))
    const offers = foreign.map((n, i) => (i === out ? -1 : n))
    const back = line?.back ?? proposal?.back ?? offers.indexOf(Math.max(...offers))
    const cargo = { owner, partner, out, back }
    const issue = other.extinct ? 'The partner empire has dissolved.' : lane.issue
    const short = [
      local[out] ? '' : f.name + ' needs ' + luxuries[out],
      foreign[back] ? '' : other.name + ' needs ' + luxuries[back],
    ].filter(Boolean)
    const full = local[back]! >= 1e9 || foreign[out]! >= 1e9
    const pending = short.join(' · ')
    const selectPartner = (n: number) => {
      const id = partners[n]!
      const wares = reserves(id).map((amount, k) => (k === out ? -1 : amount))
      propose({ ...cargo, partner: id, back: wares.indexOf(Math.max(...wares)) })
    }
    const cancel = () => {
      if (
        d.edit(v => {
          delete v.factions[owner]!.caravan
          note(v, f.name + ' cancelled its route to ' + other.name + '.')
        })
      )
        propose(cargo)
    }
    const generate = () => {
      if (d.edit(v => openRoute(v, owner, partner, out, back))) propose(undefined)
    }
    return html`
      <div class="card">
        ${
          line
            ? html`<div class="ticker"><h3>Trading partner</h3><b>${other.name}</b></div>`
            : choose(
                'Trading partner',
                partners.map(i => g.factions[i]!.name + ' · ' + g.treaties[owner]![i]),
                partners.indexOf(partner),
                selectPartner,
              )
        }
        ${
          other.extinct
            ? html`<p class="loss">${issue}</p>`
            : html`
          <div class="ticker"><small>Relations · ${relation}</small>
            ${
              relation === 'Trade'
                ? html`
              <button @click=${() => d.edit(v => setRelation(v, owner, partner, 'Peace'))}>End trade pact</button>
            `
                : html`
              <button @click=${() => d.edit(v => setRelation(v, owner, partner, 'Trade'))}>
                ${relation === 'War' ? 'End war and sign trade pact' : 'Sign trade pact'}</button>
            `
            }
          </div>
          <div class="grid">
            <div class="stack">
              ${
                line
                  ? html`<b>Export · ${luxuries[out]}</b>`
                  : choose('Export', luxuries, out, n =>
                      propose({ ...cargo, out: n, back: n === back ? out : back }),
                    )
              }
              <small>${fmt(stock(f, out))} in stock · ${fmt(local[out]!)} after harvest</small>
            </div>
            <div class="stack">
              ${
                line
                  ? html`<b>Import · ${luxuries[back]}</b>`
                  : choose('Import', luxuries, back, n =>
                      propose({ ...cargo, back: n, out: n === out ? back : out }),
                    )
              }
              <small>${fmt(stock(other, back))} abroad · ${fmt(foreign[back]!)} after harvest</small>
            </div>
          </div>
          ${
            relation === 'Trade' && (line || other.caravan?.partner === owner)
              ? html`<small>Ending the pact pauses trade between these empires.</small>`
              : nothing
          }
          ${issue ? html`<p class="loss">${issue}</p>` : nothing}
          ${pending ? html`<p class="loss">${pending}. The route waits for both cargoes after monthly consumption and harvest.</p>` : nothing}
          ${full ? html`<p class="loss">A receiving vault is full. Make room before delivery or the caravan returns without exchanging cargo.</p>` : nothing}
        `
        }
        ${
          line
            ? html`
          <div class="ticker">
            <strong>${issue || pending ? 'Waiting' : 'Underway'}</strong>
            <small>${line.progress} / ${lane.path.length ? lane.months : '—'} months</small>
          </div>
          ${lane.path.length ? track(Math.min(line.progress, lane.months), lane.months) : nothing}
          ${figures(['Deliveries', line.deliveries], ['Lost cargoes', line.losses])}
          <button @click=${cancel}>Cancel route</button>
          <small>Cancellation clears route history and leaves diplomacy unchanged.</small>
        `
            : html`
          <small>Each empire can charter one route. Caravans swap one unit each way. Each crossing takes three months per jump, with a three-month minimum.</small>
          <button class="primary" ?disabled=${!!issue} @click=${generate}>Generate route</button>
        `
        }
      </div>
      ${
        other.extinct
          ? nothing
          : protection(d, lane, partner, fleet, id => {
              fleet = id
              d.refresh()
            })
      }
    `
  }
  return {
    id: 'routes',
    title: 'Trade Routes',
    icon: 'swap',
    width: 464,
    description: 'Sign a trade pact, exchange luxuries between ports and station fleets to deter raiders.',
    view: () => html`<section class="instrument finance" data-panel="routes" style="--plate:#173f42;--mark:#f1d28d">
      ${empire(d)}
      <div class="ticker"><h3>Caravan charter</h3>
        ${toggleButton({ text: 'Trade lanes on map', pressed: !!d.tradeOverlay }, () => {
          d.tradeOverlay = !d.tradeOverlay
          d.refresh()
        })}
      </div>
      ${manifest(d.game)}
    </section>`,
  }
}

export function bourseApps(d: Desk): DesktopApp[] {
  return [luxuryApp(d), routeApp(d)]
}
