import { html, svg } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { note, research, type Desk, type Faction } from '@4xsimulator/sdk/model'
import { growth, housing, monthlyIncome, researchCost, settlementCost } from '@4xsimulator/sdk/economy'
import { firepower, jumps } from '@4xsimulator/sdk/fleet'

type Branch = Faction['project']
const ink = { Drives: '#83e7ff', Weapons: '#ffb594', Habitats: '#abefae' }
const discoveries: Record<Branch, [string, string][]> = {
  Drives: [
    ['Light sail', 'Crews unfurl a foil so thin that starlight pushes it outward.'],
    ['Ion wake', 'Charged gas leaves a faint blue trail between ports.'],
    ['Pulse coil', 'A magnetic coil holds the energy for a second departure.'],
    ['Relay buoy', 'Every ship can refuel at a jump beacon and keep going.'],
    ['Gravity chart', 'Navigators plot the moving shadows of distant masses.'],
    ['Solar kite', 'A magnetic canopy gathers fuel from stellar winds.'],
    ['Twin clocks', 'Synchronized clocks line up departures across three gates.'],
    ['Gate chain', 'The next gate opens before the first has closed.'],
    ['Wake echo', 'A returning signal charts the shape of a vanished wake.'],
    ['Star compass', 'Even far from a beacon, pulsars reveal the way home.'],
  ],
  Weapons: [
    ['Rangefinder', 'Two light pulses separate a moving hull from its shadow.'],
    ['Arc turret', 'A swiveling emitter follows targets above the orbital plane.'],
    ['Spark lance', 'A thin plasma thread carries a charge across the void.'],
    ['Prism sight', 'Split beams paint the edges of a distant formation.'],
    ['Mirror swarm', 'Small mirrors steer a single beam from many angles.'],
    ['Phase array', 'Several emitters align their waves at the same point.'],
    ['Pulse net', 'A web of intersecting arcs catches ships as they turn.'],
    ['Solar lens', 'A curved field bends sunlight into a narrow ribbon.'],
    ['Flare bank', 'Capacitors store the energy of a stellar outburst.'],
    ['Dawn chorus', 'A fleet fires in perfect time with the pulses of its flagship.'],
  ],
  Habitats: [
    ['Air garden', 'Algae grow on the walls of the first sealed nurseries.'],
    ['Rain vault', 'Cool ceilings bring a gentle rain to every district.'],
    ['Drift farm', 'Root crops thrive in slowly spinning cylinders.'],
    ['Glass reef', 'Transparent mineral shells shelter entire coastal towns.'],
    ['Cloud port', 'Floating harbors anchor cities above the storms.'],
    ['Sky forest', 'Towering orchards share their canopies with the upper decks.'],
    ['Tidal mill', 'Tides pump fresh water through a city of islands.'],
    ['Canal ring', 'A river runs around the inner rim of a rotating city.'],
    ['Seed moon', 'A nursery in orbit sends seedlings down in tiny capsules.'],
    ['Planet loom', 'Linked gardens and reservoirs span both hemispheres.'],
  ],
}

const eras = [
  ['First Light', '#ffbc83'],
  ['Orbit', '#9ce7ff'],
  ['Starflight', '#77efcf'],
  ['Expansion', '#e0c2ff'],
  ['Constellation', '#ffb5da'],
  ['Radiance', '#ffe18c'],
] as const
const total = (f: Faction) => research.reduce((n, key) => n + f.tech[key], 0)

// An age is a reading of the three tracks. There is no separate age state
// to synchronize when research advances or a design edit is undone.
export function age(f: Faction): string {
  return eras[Math.floor(total(f) / 6)]![0]
}

function picker(d: Desk, id: number, label: string, choose: (id: number) => void) {
  return html`<label>Empire
    ${indexedSelect(
      { label },
      d.game.factions.map(f => f.name + (f.extinct ? ' · dissolved' : '')),
      id,
      i => {
        choose(i)
        d.refresh()
      },
    )}
  </label>`
}

function activity(d: Desk, id: number) {
  const g = d.game
  const f = g.factions[id]!
  const active = f.ai && (g.observer || id !== g.player)
  const branch = f.tech[f.project] < 10 ? f.project : research.find(key => f.tech[key] < 10)
  const income = monthlyIncome(g, id)
  return html`<div class="card">
    <div class="row"><strong>${age(f)} · ${total(f)}/30</strong>
      <small style="text-align:right">${f.extinct ? 'Dissolved' : active ? 'AI · ' + f.policy : 'Manual control'}</small>
    </div>
    ${
      !branch || f.extinct
        ? html`<small>${f.extinct ? 'Research suspended' : 'All discoveries recorded'}</small>`
        : html`<small>${branch} · ${discoveries[branch][f.tech[branch]]![0]} · ${f.science} / ${researchCost(f.tech[branch])} science</small>
    <progress aria-label="Next discovery" style="width:100%;height:6px;accent-color:${ink[branch]}"
      max=${researchCost(f.tech[branch])} value=${Math.min(f.science, researchCost(f.tech[branch]))}></progress>
    <small>${income.colonies ? '+' + income.science + ' science per month' : 'Research suspended until settled'}${income.scienceLost ? ' · Debt costs ' + income.scienceLost + ' science' : ''}${active ? ' · AI can change projects.' : ''}</small>`
    }
  </div>`
}

function effects(d: Desk, f: Faction, key: Branch, level: number) {
  const next = { ...f, tech: { ...f.tech, [key]: level } }
  if (key === 'Drives')
    return html`<strong>${jumps(f)} → ${jumps(next)} jumps per month</strong>
    <p>Levels 4 and 8 each add one jump to the ship design.</p>`
  if (key === 'Weapons')
    return html`<strong>${firepower(f)}% → ${firepower(next)}% of base power</strong>
    <p>Each level adds 10% of base power. Includes current ship design, policy and command.</p>`
  const world = d.game.systems[d.system]!.planets[d.planet]!
  const before = settlementCost(f),
    cost = settlementCost(next)
  return html`<strong>Settlement · ${before.credits} → ${cost.credits} credits · ${before.ore} → ${cost.ore} ore</strong>
    <p>On ${world.name} with this empire, housing goes from ${housing(world, f)} to ${housing(world, next)}.
      Base monthly growth before job and supply effects goes from ${growth(world, f)} to ${growth(world, next)}.</p>`
}

function tree(d: Desk): DesktopApp {
  let empire: number | undefined
  let branch: Branch = 'Drives'
  let preview: number | undefined
  return {
    id: 'technology',
    title: 'Technology',
    icon: 'layers',
    width: 452,
    description: 'Browse 30 discoveries and set any empire’s drive, weapons or habitat level.',
    view: () => {
      const id = empire !== undefined && d.game.factions[empire] ? empire : d.game.player
      const f = d.game.factions[id]!
      const current = f.tech[branch]
      const level = preview ?? Math.min(current + 1, 10)
      const [title, story] = discoveries[branch][level - 1]!
      function set(value: number) {
        if (value === current) return
        d.edit(g => {
          const subject = g.factions[id]!
          subject.tech[branch] = value
          note(g, subject.name + ' · ' + branch + ' ' + current + ' → ' + value + ' · ' + age(subject))
        })
      }
      return html`<section class="instrument" data-panel="technology" style="--plate:#1e2f49;--mark:${ink[branch]}">
        ${picker(d, id, 'Technology empire', i => {
          empire = i
          preview = undefined
        })}
        ${activity(d, id)}
        <div role="group" aria-label="Technology branch">
          <svg aria-hidden="true" viewBox="0 0 300 14" style="display:block;width:100%;color:var(--mark)" fill="none" stroke="currentColor">
            <path d="M48 14V11Q48 7 53 7H247Q252 7 252 11V14M150 0V14" opacity=".7"/>
            <circle cx="150" cy="7" r="2.3" fill="currentColor"/>
          </svg>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px">
          ${research.map(
            key => html`<button aria-pressed=${branch === key}
              style="--mark:${ink[key]};display:grid;grid-template-columns:minmax(0,1fr);padding:6px 3px;gap:3px"
              @click=${() => {
                branch = key
                preview = undefined
                d.refresh()
              }}>
              <span>${key} ${f.tech[key]}</span>
              <span aria-hidden="true" style="display:grid;grid-template-columns:repeat(10,1fr);gap:2px">
                ${discoveries[key].map((_, i) => html`<i style="height:4px;background:${i < f.tech[key] ? 'var(--mark)' : '#ffffff26'}"></i>`)}
              </span>
            </button>`,
          )}
          </div>
        </div>
        <div class="card">
          <h3>${branch} · Level ${level}</h3>
          <h2>${title}</h2><p>${story}</p>
          ${effects(d, f, branch, level)}
          <div class="row">
            <button class="primary" ?disabled=${current === level} @click=${() => set(level)}>
              ${current === level ? 'Current level' : 'Set level ' + level}
            </button>
            <button ?disabled=${!current} @click=${() => set(0)}>Reset to 0</button>
          </div>
          <small>Sets this branch directly. Stored science stays intact.</small>
        </div>
        <h3>Preview a discovery</h3>
        <div class="grid" role="group" aria-label="Discoveries">
          ${discoveries[branch].map(
            ([name], i) => html`
            <button style="padding:5px;justify-content:flex-start;text-align:left;gap:5px"
              aria-pressed=${level === i + 1} aria-label=${branch + ' ' + (i + 1) + ' · ' + name + (i < current ? ' · known' : '')}
              @click=${() => {
                preview = i + 1
                d.refresh()
              }}>
              <span class="mono" style="flex:none;display:grid;place-content:center;width:22px;height:22px;border-radius:50%;background:${i < current ? 'var(--mark)' : '#041322'};color:${i < current ? '#071725' : '#acc0d4'}">${i + 1}</span>
              ${name}
            </button>`,
          )}
        </div>
        <p>Filled circles mark discoveries this empire knows.</p>
      </section>`
    },
  }
}

// Each plate adds a layer of orbital engineering to the same landscape.
function plate(era: number) {
  const color = eras[era]![1]
  return svg`<svg aria-hidden="true" viewBox="0 0 144 72" style="width:100%;display:block;background:#071527;border-radius:5px;color:${color}">
    <path d="M0 53L31 28L72 53L101 39L119 31L144 58V72H0Z" fill="currentColor" opacity=".16"/>
    <path d="M9 9h2m13 17h2m-9-10h1m54 8h2m7-13h2m26 4h2m21 6h2m-12 14h1m-63-10h2m-29-15h1m39-5h2" stroke="white" stroke-width="1.3"/>
    <g transform="translate(48 28) rotate(-19)">
      <circle r="26" fill="currentColor" opacity=".09"/><circle r="21" fill="currentColor" opacity=".16"/>
      <circle r="17" fill="currentColor"/>
      <path d="M-9-14A17 17 0 0 1 10 14Q-15 16-9-14" fill="#142043" opacity=".52"/>
      ${
        era >= 1
          ? svg`<ellipse rx="34" ry="5" stroke="currentColor" fill="none" stroke-width="1.4"/>
        <rect x="23" y="2" width="5" height="4" fill="#fff"/>`
          : null
      }
      ${era >= 2 ? svg`<path d="M17 13L70 6L19 16Z" fill="currentColor" opacity=".6"/><path d="M67 5L83 2L75 8H62Z" fill="#fff"/>` : null}
    </g>
    <path d="M0 46L12 44L36 57L63 48L86 51L109 42L144 51V72H0Z" fill="#07111d"/>
    ${Array.from({ length: 3 + era * 2 }, (_, i) => {
      const h = 4 + ((i * 7) % (6 + era * 5))
      return svg`<g transform="translate(${121 - i * 8} ${58 - h})">
        <rect width="6" height=${h} fill="#173148"/>
        <path d="M0 0H5M0 3H3" stroke="currentColor"/>
      </g>`
    })}
    ${era >= 3 ? svg`<path d="M93 57L99 16L105 57M89 29H109M91 37H107" fill="#142538" stroke="currentColor"/>` : null}
    ${era >= 4 ? svg`<ellipse cx="99" cy="18" rx="32" ry="5" fill="#12253b" stroke="currentColor"/><path d="M80 23L99 29L118 23" stroke="currentColor" fill="none"/>` : null}
    ${era >= 5 ? svg`<path d="M0 11Q71 43 144 4M0 15Q71 47 144 8" stroke="currentColor" fill="none"/><circle cx="99" cy="18" r="4" fill="#fff"/>` : null}
    <path d="M0 59H144M19 63H88M104 63H136M60 67H116" stroke="currentColor" opacity=".52"/>
  </svg>`
}

function ages(d: Desk): DesktopApp {
  let empire: number | undefined
  return {
    id: 'ages',
    title: 'Tech Ages',
    icon: 'clock',
    width: 460,
    description: 'Set an era across all three branches and compare the discoveries of every empire.',
    view: () => {
      const id = empire !== undefined && d.game.factions[empire] ? empire : d.game.player
      const f = d.game.factions[id]!
      return html`<section class="instrument" data-panel="ages" style="--plate:#302739;--mark:#ffdfb2">
        ${picker(d, id, 'Age empire', i => {
          empire = i
        })}
        ${activity(d, id)}
        <p>A new age begins every six discoveries. Choose an era to set all three branches to the level shown. Stored science stays intact.</p>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(114px,100%),1fr));gap:7px">
        ${eras.map(([name, color], i) => {
          const level = i * 2
          return html`<button style="display:grid;grid-template-columns:minmax(0,1fr);padding:5px;gap:2px;--mark:${color}"
            aria-label=${'Set ' + name + ' age · all branches at ' + level} aria-pressed=${age(f) === name}
            @click=${() => {
              if (research.every(k => f.tech[k] === level)) return
              d.edit(g => {
                const subject = g.factions[id]!
                for (const k of research) subject.tech[k] = level
                note(g, subject.name + ' · ' + name + ' · all branches set to ' + level)
              })
            }}>
            ${plate(i)}<b>${name}</b><small>Set all to ${level}</small>
          </button>`
        })}
        </div>
        <h3>Discoveries by empire</h3>
        <div class="row">${research.map(k => html`<small style="color:${ink[k]}">● ${k}</small>`)}</div>
        ${d.game.factions.map(
          (other, i) => html`<button style="display:grid;grid-template-columns:minmax(0,1fr);text-align:left"
          aria-pressed=${i === id} @click=${() => {
            empire = i
            d.refresh()
          }}>
          <span class="row"><b>${other.name}${other.extinct ? ' · dissolved' : ''}</b>
            <small style="text-align:right">${age(other)} · ${total(other)}/30</small>
          </span>
          <span style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px">
            ${research.map(
              key => html`<span class="mono" aria-label=${key + ' ' + other.tech[key]}
                style="text-align:right;color:${ink[key]};border-bottom:3px solid #ffffff20;border-image:linear-gradient(to right,${ink[key]} ${other.tech[key] * 10}%,#ffffff20 0) 1">
              ${other.tech[key]}
            </span>`,
            )}
          </span>
        </button>`,
        )}
      </section>`
    },
  }
}

export function technologyApps(d: Desk): DesktopApp[] {
  return [tree(d), ages(d)]
}
