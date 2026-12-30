import { illustrated } from '@4xsimulator/sdk/board'
import { codex, change, rigs } from '@4xsimulator/sdk/culture'
import { html, nothing, svg } from 'lit'
import { live } from 'lit/directives/live.js'
import { selectField, indexedSelect } from '@waterfallsim/sdk/controls'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import {
  armour,
  attrition,
  retireShip,
  firepower,
  launchIssue,
  spawnFleet,
  buildCost,
  buildFleet,
  buildIssue,
  defence,
  speedLabel,
  travelMonths,
  order,
  route,
  strength,
} from '@4xsimulator/sdk/fleet'
import { fleetCost } from '@4xsimulator/sdk/economy'
import { leadership } from '@4xsimulator/sdk/leaders'
import { note, owner, type Desk, type Fleet, type Galaxy, type Faction } from '@4xsimulator/sdk/model'

function systemChoice(d: Desk, label: string) {
  const g = d.game
  return html`<label>${label}
    ${selectField(
      { label },
      g.systems.map(
        (s, i) => html`<option .selected=${i === d.system} value=${i}>
      ${s.name}${s.planets.some(p => p.owner === g.player) ? ' · colony' : !s.surveyed.includes(g.player) ? ' · unknown' : ''}
    </option>`,
      ),
      value => d.select(Number(value)),
    )}
  </label>`
}

function hostiles(g: Galaxy, at: number) {
  const enemy = (id: number) => g.treaties[g.player]![id] === 'War'
  const colonies = g.systems[at]!.planets.filter(p => enemy(p.owner))
  const guard = colonies.reduce((sum, p) => sum + defence(p, g.systems[at]), 0)
  const ships = g.fleets
    .filter(f => f.at === at && enemy(f.owner))
    .reduce((sum, f) => sum + strength(g, f), 0)
  return guard + ships
}

// A compact plotting surface stays available when the desktop is covered.
// The native destination list offers the same selection by keyboard.
function plot(d: Desk, fleet: Fleet, path: number[]) {
  const g = d.game
  const points = g.systems.map(s => ({ x: 14 + s.x * 352, y: 14 + s.y * 142 }))
  const p = points[fleet.at]!
  const selected = points[d.system]!
  const line = (indices: number[]) =>
    [fleet.at, ...indices].map(i => points[i]!.x + ',' + points[i]!.y).join(' ')
  function target(event: MouseEvent) {
    const box = (event.currentTarget as SVGSVGElement).getBoundingClientRect()
    const x = ((event.clientX - box.left) / box.width) * 380
    const y = ((event.clientY - box.top) / box.height) * 170
    let best = 18
    let next = -1
    for (const [i, pt] of points.entries()) {
      const dist = Math.hypot(x - pt.x, y - pt.y)
      if (dist < best) {
        best = dist
        next = i
      }
    }
    if (next !== -1) d.select(next)
  }
  return html`<svg viewBox="0 0 380 170" width="380" height="170" role="img" aria-label="Route preview. Choose a star here or in Destination."
    style="width:100%;height:auto;display:block;background:#050f1b;border:1px solid #79bdd940;border-radius:8px;cursor:crosshair;touch-action:manipulation"
    @click=${target}>
    <path stroke="#14303e" stroke-dasharray="1 6" d="M95 0V170M190 0V170M285 0V170M0 42H380M0 85H380M0 128H380"/>
    <path fill="none" stroke="#345165" d=${g.links.map(([a, b]) => 'M' + points[a]!.x + ' ' + points[a]!.y + 'L' + points[b]!.x + ' ' + points[b]!.y).join('')}/>
    <polyline points=${line(fleet.path)} stroke="#ffa951" stroke-width="4" stroke-dasharray="5 3" fill="none"/>
    <polyline points=${line(path)} stroke="var(--mark)" stroke-width="2" fill="none"/>
    ${points.map(({ x, y }, i) => {
      const s = g.systems[i]!
      const who = g.factions[owner(s)]
      return svg`<circle cx=${x} cy=${y} r=${who ? 4 : 2.5} stroke=${who?.color ?? '#899fab'}
        fill=${who?.color ?? (s.surveyed.includes(g.player) ? '#fff' : '#091522')}><title>${s.name}</title></circle>`
    })}
    <circle cx=${selected.x} cy=${selected.y} r="9" stroke="var(--mark)" stroke-width="1.5" fill="none"/>
    <path transform=${'translate(' + p.x + ' ' + p.y + ')'} d="M0 -9 6 6 0 3 -6 6Z" fill="#ffcd82" stroke="#362007"/>
  </svg>`
}

function navigation(d: Desk, fleet: Fleet) {
  const g = d.game
  const f = g.factions[g.player]!
  const path = route(g, fleet.at, d.system)
  const end = fleet.path.at(-1)
  const name = (i: number) => g.systems[i]!.name
  const danger = path?.find(i => hostiles(g, i) > 0)
  const hops = path?.length ?? 0
  const eta = travelMonths(f, hops, end === d.system ? fleet.passage : 0)
  const issue = !path
    ? 'No lane connects these systems.'
    : !hops
      ? 'Already here. Choose another star.'
      : end === d.system
        ? 'This course is already set.'
        : ''
  return html`
    <div class="row">
      <strong>${name(fleet.at)}</strong>
      <span class="mono">${strength(g, fleet)} strength · ${speedLabel(f)}</span>
      <button @click=${() => d.select(fleet.at)}>Locate</button>
    </div>
    ${
      end === undefined
        ? nothing
        : html`<div class="row">
      <span style="color:#ffcd82">Underway to ${name(end)} · ${fleet.path.length} left · ${travelMonths(f, fleet.path.length, fleet.passage)} mo</span>
      <button @click=${() => d.edit(g => order(g, fleet.id, fleet.at))}>Halt</button>
    </div>`
    }
    ${upkeep(f, fleet.power)}
    ${plot(d, fleet, path ?? [])}
    ${systemChoice(d, 'Destination')}
    <div class="card" style="overflow-wrap:anywhere" aria-live="polite">
      ${
        hops
          ? html`<strong>${hops} ${hops === 1 ? 'jump' : 'jumps'} · ${eta} ${eta === 1 ? 'month' : 'months'}</strong>
        <p style="max-height:5.5em;overflow:auto">${[fleet.at, ...path!].map(name).join(' → ')}</p>`
          : nothing
      }
      ${danger === undefined ? nothing : html`<p class="danger">Hostile stop at ${name(danger)} · ${hostiles(g, danger)} combined defence. Combat interrupts this route.</p>`}
      <p>${issue || 'Travel begins next month. Each jump surveys the arrival system.'}</p>
      <button class="primary" ?disabled=${!!issue} @click=${() => d.edit(g => order(g, fleet.id, d.system))}>${end === undefined ? 'Set course' : 'Change course'}</button>
    </div>
    <details>
      <summary>Edit fleet · name, power and position</summary>
      <div class="stack">
      <label>Call sign
        <input maxlength="48" .value=${fleet.name}
          @change=${(event: Event) => {
            const field = event.target as HTMLInputElement
            const value = field.value.trim()
            if (value && value !== fleet.name)
              d.edit(draft => {
                draft.fleets.find(v => v.id === fleet.id)!.name = value
              })
            field.value = value || fleet.name
          }}>
      </label>
      ${numberField(
        'Hull power',
        fleet.power,
        1,
        9999,
        'Total undamaged hull power',
        power =>
          d.edit(draft => {
            draft.fleets.find(v => v.id === fleet.id)!.power = power
          }),
        true,
      )}
      <button @click=${() =>
        d.edit(draft => {
          const moving = draft.fleets.find(v => v.id === fleet.id)!
          delete moving.site
          moving.at = d.system
          delete moving.passage
          moving.path = []
          const target = draft.systems[d.system]!
          if (!target.surveyed.includes(moving.owner)) target.surveyed.push(moving.owner)
          note(draft, moving.name + ' redeployed to ' + target.name)
        })}>Place now at ${name(d.system)}</button>
      <button class="danger" @click=${() =>
        d.edit(draft => {
          retireShip(draft, fleet.id)
        })}>Remove fleet</button>
      <small>Placement clears the current route and surveys the destination. Removal has no refund.</small>
      </div>
    </details>`
}

function upkeep(f: Faction, power: number) {
  const cost = fleetCost(f, power)
  const loss = attrition(f, power)
  return html`<small>Upkeep · ${cost.credits} mana and ${cost.ore} ore per month</small>
    ${loss ? html`<small class="danger">Current debt would cost ${loss} hull power this month.</small>` : nothing}`
}

export function fleetApps(d: Desk): DesktopApp[] {
  let selected = -1
  let groups = 1
  let name = ''
  let free = true
  let power: number = buildCost.power
  return [
    {
      id: 'fleets',
      title: 'Fleets',
      icon: 'onward',
      width: 420,
      description: 'Plot routes, explore unknown systems and engage hostile fleets',
      view: () => {
        const g = d.game
        const owned = g.fleets.filter(f => f.owner === g.player && !f.science && !f.mining)
        const fleet = owned.find(f => f.id === selected) ?? owned[0]
        return html`<section class="instrument" data-panel="fleets" style="--mark:#86edff;--plate:#10354b;overflow-wrap:anywhere">
        <h3>${g.factions[g.player]!.name} · ${owned.length} in service</h3>
        ${
          !fleet
            ? html`<p>No ships in service. Shipyard can place fleets at any star.</p>`
            : html`<label>Fleet
            ${selectField(
              { label: 'Fleet' },
              owned.map(
                f => html`<option value=${f.id} .selected=${f.id === fleet.id}>
              ${f.name} · ${g.systems[f.at]!.name}
            </option>`,
              ),
              value => {
                selected = Number(value)
                d.refresh()
              },
            )}
            </label>
            ${navigation(d, fleet)}`
        }
      </section>`
      },
    },
    {
      id: 'shipyard',
      title: 'Shipyard',
      icon: 'layers',
      width: 400,
      description: 'Place fleets anywhere or pay a colony to build squadrons',
      view: () => {
        const g = d.game
        const f = g.factions[g.player]!
        const issue = free ? launchIssue(g, d.system) : buildIssue(g, d.system, groups)
        const hull = free ? power : groups * buildCost.power
        const defaultName = 'Wing ' + g.nextFleet
        function commission() {
          const id = g.nextFleet
          const title = name.trim() || defaultName
          if (
            d.edit(next =>
              free ? spawnFleet(next, d.system, title, power) : buildFleet(next, d.system, title, groups),
            )
          ) {
            name = ''
            selected = id
            d.refresh()
          }
        }
        return html`<section class="instrument" data-panel="shipyard" style="--mark:#ffd594;--plate:#382d2b;overflow-wrap:anywhere">
        <h3>${f.name}</h3>
        <div class="grid">
          <button aria-pressed=${free} @click=${() => {
            free = true
            d.refresh()
          }}>Free placement</button>
          <button aria-pressed=${!free} @click=${() => {
            free = false
            d.refresh()
          }}>Colony order</button>
        </div>
        ${systemChoice(d, 'Launch system')}
        <label>Fleet name
          <input maxlength="48" .value=${live(name)} placeholder=${defaultName}
            @input=${(event: Event) => {
              name = (event.target as HTMLInputElement).value
            }}>
        </label>
        ${
          free
            ? numberField(
                'Hull power',
                power,
                1,
                9999,
                'Fleet size for immediate free placement',
                n => {
                  power = n
                  d.refresh()
                },
                true,
              )
            : numberField(
                'Squadrons',
                groups,
                1,
                8,
                'Each squadron adds 24 hull power.',
                n => {
                  groups = n
                  d.refresh()
                },
                true,
              )
        }
        <div class="card">
          ${
            free
              ? blueprint(f)
              : html`<svg aria-hidden="true" viewBox="0 0 320 62" style="width:100%">
            ${Array.from(
              { length: groups },
              (_, i) => svg`<g transform=${'translate(' + (160 + (i - (groups - 1) / 2) * 39) + ' 31)'}>
              <path fill="#7ac9ed" d="M-5 15 0 31 5 15Z"/>
              <path d="M0 -29 6 -8 15 13 15 23 5 15 0 19 -5 15 -15 23 -15 13 -6 -8Z" fill="#675b49" stroke="#fbe4b4"/>
              <path d="M0 -29 4 13 0 19 -4 13Z" fill="#e6cb98"/>
              <path d="M0 -13 2 0 -2 0Z" fill="#3b434a"/>
            </g>`,
            )}
          </svg>`
          }
          <strong>${hull} hull power · ${speedLabel(f)}</strong>
          <p>${free ? 'No launch cost. Monthly upkeep applies.' : 'Launch cost · ' + groups * buildCost.credits + ' mana · ' + groups * buildCost.ore + ' ore'}</p>
          ${upkeep(f, hull)}
          <p>Available · ${f.credits} mana · ${f.ore} ore</p>
        </div>
        ${issue ? html`<p>${issue}</p>` : nothing}
        <button class="primary" ?disabled=${!!issue} @click=${commission}>Launch fleet</button>
        <small>${f.ai && g.observer ? 'This empire may issue orders to the fleet next month.' : 'New fleets hold position until given orders.'}</small>
      </section>`
      },
    },
    shipsApp(d),
  ]
}

// Orthographic ship plan. Plate count, paired guns and exhaust banks are
// driven directly by the editable ratings of the selected empire.
function blueprint(f: Faction) {
  const { hull, weapons, drive } = f.design
  return html`<svg role="img" aria-label=${'Ship plan with ' + hull + ' armour plates, ' + weapons + ' pairs of cannons and ' + drive + ' drives'}
    viewBox="0 0 356 150" style="width:100%;display:block;background:#06172a;border-radius:6px">
    <g fill="none" stroke="#487588" stroke-opacity=".32">
      ${Array.from({ length: 17 }, (_, i) => svg`<path d=${'M' + (18 + 20 * i) + ' 0v150'}/>`)}
      ${Array.from({ length: 7 }, (_, i) => svg`<path d=${'M0 ' + (15 + 20 * i) + 'h356'}/>`)}
      <path d="M6 24V7H24M332 7H350V24M6 126V143H24M332 143H350V126" stroke="#a4cfdc" stroke-opacity="1"/>
      <path d="M7 75H349M178 7V143" stroke="#c1f9fc" stroke-opacity=".7" stroke-dasharray="4 6"/>
    </g>
    <g transform="translate(0 75)" stroke-linejoin="round">
    ${[-1, 1].map(
      sign => svg`<g transform=${'scale(1 ' + sign + ')'}><path d="M121 4L136 73L263 33L264 5Z" fill=${f.color} opacity=".35" stroke="#ffe8a6"/><path d="M136 73L132 6M215 48L206 4" stroke="#debe73" stroke-width="3"/>
     ${Array.from({ length: codex(f).rig + 1 }, (_, i) => svg`<path d=${'M' + (139 + i * 23) + ' 68l10 -38l8 31Z'} fill="#ffe1a4" opacity=".85"/>`)}
    </g>`,
    )}
      ${[-1, 1].map(
        sign => svg`<g transform=${'scale(1 ' + sign + ')'}>
        <path d="M92 0 68 53 89 65 149 49 234 23 307 0Z" fill="#2b485a" stroke="#7c9ead"/>
        <path d="M88 28 84 56 153 44 184 27" fill=${f.color} fill-opacity=".52"/>
        <path d="M69 47 99 32 197 31 163 40 102 45 82 55Z" fill="#a6c1cf" stroke="#233447"/>
        ${Array.from(
          { length: weapons },
          (_, i) => svg`<g transform=${'translate(' + (96 + 30 * i) + ' ' + (53 - i * 6) + ')'}>
          <path d="M-6 -4H9L17 0 9 4H-6Z" fill="#324958" stroke="#b4c7d2"/>
          <path d="M0 0H35" stroke="#ebd094" stroke-width="3"/><path d="M33 0h5" stroke="#ff8750" stroke-width="3"/>
        </g>`,
        )}
      </g>`,
      )}
      <path d="M78 -27 187 -30 242 -18 330 0 242 18 187 30 78 27Z" fill="#506f87" stroke="#c3ddea"/>
      <path d="M93 -24 188 -26 317 0H87Z" fill="#bcdbec"/>
      <path d="M105 23 184 25 317 0H87Z" fill="#253749"/>
      ${Array.from(
        { length: hull },
        (_, i) => svg`<g transform=${'translate(' + (90 + i * 24) + ' 0)'}>
        <path d="M-5 -31H12L21 0 12 31H-5L2 0Z" stroke="#102e44" fill="#aec8db"/>
        <path d="M2 0H21L12 31H-5Z" fill="#3c536a"/>
        <path d="M2 -27H10L17 0H8Z" fill=${f.color}/>
      </g>`,
      )}
      <path d="M76 -8 222 -14 293 0 222 14 76 8Z" fill="#233e51" stroke="#b1d5e5"/>
      <path d="M85 -3H204L223 0 204 3H85Z" fill=${f.color}/>
      <path d="M228 -10 259 -5 271 0 259 5 228 10 237 0Z" fill="#76e0f9"/>
      ${Array.from(
        { length: drive },
        (_, i) => svg`<g transform=${'translate(75 ' + ((i - (drive - 1) / 2) * 13) + ')'}>
        <path d="M-12 -6 -65 0 -12 6Z" fill="#59bce8" opacity=".4"/>
        <path d="M-12 -4 -50 0 -12 4Z" fill="#a9f9ff"/>
        <path d="M-13 -6H6L21 0 6 6H-13Z" fill="#223e54" stroke="#bbd7ea"/>
        <path d="M-8 -4V4M-3 -4V4" stroke="#63effc" stroke-width="2"/>
      </g>`,
      )}
    </g>
  </svg>`
}

function shipsApp(d: Desk): DesktopApp {
  let chosen: number | undefined
  return {
    id: 'ships',
    title: 'Ship Designer',
    icon: 'sliders',
    width: 438,
    description: 'Refit the hulls, weapons and jump drives of an entire empire',
    view: () => {
      const g = d.game
      const id = chosen !== undefined && g.factions[chosen] ? chosen : g.player
      const f = g.factions[id]!
      const fleet = g.fleets.filter(v => v.owner === id)
      const total = fleet.reduce(
        (sum, v) => {
          const bill = fleetCost(f, v.power)
          sum.credits += bill.credits
          sum.ore += bill.ore
          return sum
        },
        { credits: 0, ore: 0 },
      )
      const edit = (patch: Partial<Faction['design']>) =>
        d.edit(next => Object.assign(next.factions[id]!.design, patch))
      const part = (key: keyof Faction['design'], label: string, benefit: string) => html`
        <div class="stack">
          <div class="row"><strong>${label}</strong><small style="text-align:right">${benefit}</small></div>
          <div role="group" aria-label=${label} style="display:grid;grid-template-columns:repeat(5, minmax(0,1fr));gap:5px">
            ${[1, 2, 3, 4, 5].map(
              n => html`<button aria-pressed=${f.design[key] === n} aria-label=${label + ' grade ' + n}
              @click=${() => edit({ [key]: n })}>${n}</button>`,
            )}
          </div>
        </div>`
      return html`<section class="instrument" data-panel="ships" style="--mark:#a8d9ff;--plate:#16314b">
        <label>Empire
          ${indexedSelect(
            { label: 'Empire' },
            g.factions.map(f => f.name),
            id,
            i => {
              chosen = i
              d.refresh()
            },
          )}
        </label>
        ${illustrated(
          'Spelljammer rig',
          rigs,
          codex(f).rig,
          i => svg`<svg width="42" height="34" viewBox="0 0 50 40" aria-hidden="true">
          <path d="M2 24L27 27L49 21L37 34L12 32Z" fill=${f.color} stroke="#fac981"/>
          ${Array.from({ length: i + 1 }, (_, k) => svg`<path d="M0 23V2L11 20Z" transform="translate(${5 + (34 / (i + 1)) * k} 0) scale(${2 / (1 + i)} 1)" fill="#f5d187" stroke="#fff3df"/>`)}
          <path d="M9 28L36 30" stroke="#0b2036" stroke-width="2" stroke-dasharray="3 2"/>
          </svg>`,
          n =>
            d.edit(g => {
              change(g.factions[id]!).rig = n
              note(g, f.name + ' equipped ' + rigs[n])
            }),
        )}
        <small>${['Standard upkeep', '+1 jump', '+15% firepower', '+20% armour'][codex(f).rig]} · Special rigs increase monthly upkeep.</small>
        ${blueprint(f)}
        <div class="card">
          <h3>Fleet standard · ${fleet.length} in service</h3>
          <strong class="mono">${total.credits} mana · ${total.ore} ore per month</strong>
          <small>Changes refit all current and future ships. Reference squadron · 24 hull power</small>
          ${upkeep(f, buildCost.power)}
        </div>
        ${part('hull', 'Hull', armour(f) + '% durability')}
        ${part('weapons', 'Weapons', firepower(f) + '% firepower')}
        ${part('drive', 'Drive', speedLabel(f))}
        <small>Firepower includes +${10 * f.tech.Weapons}% research, +${4 * leadership(f, 'Admiral')}% admiral skill${f.policy === 'Warlord' ? ' and +20% Warlord training' : ''}.</small>
        <div class="row">
          <button @click=${() => edit({ hull: 1, weapons: 1, drive: 5 })}>Pathfinder</button>
          <button @click=${() => edit({ hull: 5, weapons: 5, drive: 2 })}>Heavy cruiser</button>
          <button @click=${() => edit({ hull: 1, weapons: 1, drive: 1 })}>Standard</button>
        </div>
      </section>`
    },
  }
}
