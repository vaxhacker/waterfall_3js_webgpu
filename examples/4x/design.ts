import { terrainSeed } from '@4xsimulator/sdk/surface'
import { replaceGalaxy } from '@4xsimulator/sdk/actions'
import { reconcileWars } from '@4xsimulator/sdk/fealty'
import { shield } from '@4xsimulator/sdk/court-ui'
import { geology, terrain } from '@4xsimulator/sdk/colonies'
import { illustrated, token } from '@4xsimulator/sdk/board'
import { rule } from '@4xsimulator/sdk/lineage'
import { specialColors, starTypes } from '@4xsimulator/sdk/model'
import { climateStatus } from '@4xsimulator/sdk/works'
import { stylesByRegime, policy } from '@4xsimulator/sdk/institutions'
import { html, nothing, svg } from 'lit'
import { indexedSelect, toggleButton } from '@waterfallsim/sdk/controls'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { age } from '@4xsimulator/sdk/technology'
import { growth, production, housing } from '@4xsimulator/sdk/economy'
import { route } from '@4xsimulator/sdk/fleet'
import { addFaction, addPlanet, courtGalaxy as generate } from '@4xsimulator/sdk/genesis'
import {
  climates,
  economies,
  note,
  neighbours,
  owner,
  policies,
  type Desk,
  type Faction,
  type Galaxy,
  type Planet,
  type System,
} from '@4xsimulator/sdk/model'

function choice(label: string, labels: readonly string[], index: number, pick: (i: number) => void) {
  return html`<label>${label}${indexedSelect({ label }, labels, index, pick)}</label>`
}

function field(label: string, value: string, change: (name: string) => void, max = 48) {
  return html`<label>${label}<input required type="text" maxlength=${max} .value=${value}
    @change=${(event: Event) => {
      const input = event.currentTarget as HTMLInputElement
      const next = input.value.trim().slice(0, max)
      input.value = next || value
      if (next && next !== value) change(next)
    }}
    @keydown=${(event: KeyboardEvent) => {
      const input = event.currentTarget as HTMLInputElement
      if (event.isComposing) return
      if (event.key === 'Escape') input.value = value
      if (event.key === 'Enter' || event.key === 'Escape') {
        event.stopPropagation()
        event.preventDefault()
        input.blur()
      }
    }}></label>`
}

function systemPicker(d: Desk, label: string) {
  return choice(
    label,
    d.game.systems.map(s => s.name),
    d.system,
    i => d.select(i),
  )
}

function planetPicker(d: Desk, label: string) {
  return choice(
    label,
    d.game.systems[d.system]!.planets.map(
      p => p.name + ' · ' + (d.game.factions[p.owner]?.name ?? 'unclaimed'),
    ),
    d.planet,
    i => d.select(d.system, i),
  )
}

const starColors = {
  Amber: '#ff892b',
  Pulsar: '#6cf8ff',
  Binary: '#fff095',
  Gold: '#ffcc78',
  White: '#edffff',
  Blue: '#74cfff',
  Red: '#ff8f78',
}
const stars = Object.keys(starColors) as System['star'][]

function updateWorld(p: Planet, patch: Partial<Planet>) {
  if (patch.climate && patch.climate !== p.climate) delete p.surface
  return Object.assign(p, patch)
}

function worlds(d: Desk) {
  const i = d.system,
    j = d.planet,
    system = d.game.systems[i]!,
    planet = system.planets[j]!
  const living = d.game.factions.map((f, index) => ({ f, index })).filter(({ f }) => !f.extinct)
  const setStar = (patch: Partial<System>) => d.edit(g => Object.assign(g.systems[i]!, patch))
  const setWorld = (patch: Partial<Planet>) => d.edit(g => updateWorld(g.systems[i]!.planets[j]!, patch))
  const add = () => {
    if (
      d.edit(g => {
        addPlanet(g, i)
        const added = g.systems[i]!.planets.at(-1)!
        // A removed inner world may have left a later planet with this numeral.
        const used = new Set(system.planets.map(p => p.name))
        for (let k = 1; used.has(added.name); k++) added.name = system.name.slice(0, 44) + ' ' + k
      }, 'New planet in ' + system.name)
    ) {
      d.select(i, d.game.systems[i]!.planets.length - 1)
    }
  }
  const remove = () => {
    if (
      d.edit(
        g => {
          const planets = g.systems[i]!.planets
          if (planets.length === 1) throw Error('Keep one planet in every system.')
          for (let k = j + 1; k < planets.length; k++) planets[k]!.terrainSeed ??= terrainSeed(g, i, k)
          planets.splice(j, 1)
          for (const w of g.wars ?? [])
            if (w.system === i) {
              if (w.planet === j) {
                w.system = -1
                w.planet = -1
              } else if (w.planet > j) w.planet--
            }
          for (const f of g.factions) {
            if (f.capital?.[0] === i) {
              if (f.capital[1] === j) delete f.capital
              else if (f.capital[1] > j) f.capital[1]--
            }
            if (f.visits?.system === i) {
              if (f.visits.planet === j) delete f.visits
              else if (f.visits.planet > j) f.visits.planet--
            }
          }
          if (g.archive) g.archive.titles = g.archive.titles.filter(t => t.seat !== i || t.world !== j)
          for (const t of g.archive?.titles ?? [])
            if (t.seat === i) {
              if (t.world > j) t.world--
            }
          for (const v of g.fleets)
            if (v.at === i && v.site !== undefined && v.site >= j) v.site = v.site === j ? 0 : v.site - 1
        },
        planet.name + ' removed from ' + system.name,
      )
    )
      d.select(i, Math.max(0, j - 1))
  }
  return html`<section class="instrument" data-panel="worlds" style="--mark:#ffcf89;--plate:#302438">
    <div class="grid">${systemPicker(d, 'Star system')}${planetPicker(d, 'Planet')}</div>
    <div class="card">
      <div class="row"><span style="flex:none;width:20px;height:20px;border-radius:50%;background:${starColors[system.star]};box-shadow:0 0 16px ${starColors[system.star]}"></span>
      <h3>Primary star</h3><small>${system.planets.length} of 8 orbits</small></div>
      <div class="grid">
        ${field('System name', system.name, name => setStar({ name }))}
        ${illustrated(
          'Star type',
          stars.map(k => starTypes[k]),
          stars.indexOf(system.star),
          i => {
            const kind = stars[i]!,
              color = starColors[kind]
            return svg`<svg aria-hidden="true" width="32" height="32" viewBox="-20 -20 40 40" style="color:${color}">
            <circle r="17" fill="currentColor" opacity=".13"/>
            ${kind === 'Pulsar' ? svg`<path d="M-11 19L-2 -1L11 -19L2 1Z" fill="#97ffff"/><ellipse rx="17" ry="4" fill="none" stroke="currentColor" transform="rotate(28)"/>` : null}
            <circle cx=${kind === 'Binary' ? -5 : 0} r=${kind === 'Pulsar' ? 5 : kind === 'Red' ? 8 : kind === 'Blue' || kind === 'Amber' ? 14 : 10} fill="currentColor" stroke="#fff9"/>
            ${kind === 'Binary' ? svg`<circle cx="9" cy="5" r="7" fill="#ff8964" stroke="#ffc881"/>` : null}
            </svg>`
          },
          n => setStar({ star: stars[n]! }),
        )}
      </div>
      <button ?disabled=${system.planets.length >= 8} @click=${add}>Add planet</button>
    </div>
    ${planet.surface ? html`<small>Changing climate class resets the custom atmosphere and oceans.</small>` : null}
    <h3>World · ${j + 1} · ${climateStatus(planet, d.game.factions[d.game.player], system)}</h3>
    <div class="grid">
      ${field('Planet name', planet.name, name => setWorld({ name }))}
      ${illustrated(
        'Climate',
        climates,
        climates.indexOf(planet.climate),
        i => token({ climate: climates[i]! }, 0, 32),
        n => setWorld({ climate: climates[n]! }),
      )}
      ${choice(
        'Terrain type',
        terrain[planet.climate].slice(0, 2),
        terrain[planet.climate].findIndex(v => v === geology(planet).name),
        subtype => setWorld({ subtype }),
      )}
      ${numberField('Size', planet.size, 1, 10, 'Planet size from 1 to 10', size => setWorld({ size }), true)}
      ${numberField('Richness', planet.richness, 1, 5, 'Resource abundance from 1 to 5', richness => setWorld({ richness }), true)}
      ${numberField(
        'Orbit (AU)',
        +planet.orbit.toFixed(5),
        0.1,
        100,
        'Distance from the star in astronomical units',
        orbit => setWorld({ orbit }),
        false,
        n =>
          system.planets.some((p, k) => k !== j && p.orbit === n) ? 'Another planet has that orbit.' : '',
      )}
      ${numberField('Start angle (°)', +((planet.phase * 180) / Math.PI).toFixed(2), 0, 360, 'Orbital position at the beginning of the simulation', v => setWorld({ phase: (v * Math.PI) / 180 }))}
    </div>
    <div class="card">
      <h3>Scenario ownership</h3>
      <p>Assigning a world here changes its allegiance immediately. Releasing it clears its settlement.</p>
      ${choice(
        'Owner',
        ['Unclaimed', ...living.map(({ f }) => f.name)],
        living.findIndex(({ index }) => index === planet.owner) + 1,
        n =>
          d.edit(g => {
            const target = g.systems[i]!,
              world = target.planets[j]!
            world.owner = n ? living[n - 1]!.index : -1
            world.population = n ? Math.max(1, world.population) : 0
            if (!n) {
              world.level = 0
              delete world.construction
              delete world.works
            } else if (!target.surveyed.includes(world.owner)) target.surveyed.push(world.owner)
          }),
      )}
      ${numberField('Infrastructure level', planet.level, 0, 10, 'Set development directly on any planet', level => setWorld({ level }), true)}
      ${
        planet.owner >= 0
          ? numberField(
              'Population',
              planet.population,
              0,
              1000,
              'Settlement population',
              population => setWorld({ population }),
              true,
            )
          : nothing
      }
      ${
        system.planets.length > 1
          ? html`<details>
        <summary class="danger">Remove ${planet.name}</summary>
        <p>Remove this world, ${planet.population} residents and ${planet.troops.reduce((sum, n) => sum + n, 0)} troops.</p>
        <button class="danger" @click=${remove}>Remove planet</button>
      </details>`
          : nothing
      }
    </div>
  </section>`
}

const benefits = {
  Pioneer: 'Settlements cost 25 less mana and 15 less ore.',
  Scholar: 'Each colony produces 2 additional science per month.',
  Merchant: 'Each colony earns 2 extra mana per month.',
  Warlord: 'Fleet weapons carry the equivalent of two extra research levels.',
}

// Keep indices stable. Campaign history, crew manifests and garrison arrays all
// use this ID, including after the empire is restored in a different system.
export function dissolveEmpire(g: Galaxy, id: number) {
  const f = g.factions[id]
  if (!f || f.extinct) throw Error('Select a living empire.')
  f.ai = false
  f.extinct = true
  delete f.airship
  delete f.caravan
  for (const leader of f.leaders) delete leader.command
  for (const system of g.systems) {
    for (const site of [system, ...system.planets])
      if (site.works) site.works = site.works.filter(w => w.owner !== id)
    system.surveyed = system.surveyed.filter(i => i !== id)
    for (const p of system.planets) {
      if (p.siege?.attacker === id || p.owner === id) delete p.siege
      p.troops[id] = 0
      if (p.owner !== id) continue
      delete p.construction
      p.owner = -1
      p.population = 0
      p.level = 0
    }
  }
  for (const row of g.treaties) row[id] = 'Peace'
  g.treaties[id]!.fill('Peace')
  reconcileWars(g)
  delete f.capital
  delete f.visits
  g.fleets = g.fleets.filter(v => v.owner !== id)
  if (g.player === id) {
    g.observer = true
    const next = g.factions.findIndex(v => !v.extinct)
    if (next !== -1) g.player = next
  }
  note(g, f.name + ' dissolved. Its settlements and forces have disbanded.')
}

export function reviveEmpire(g: Galaxy, id: number, system: number, planet: number) {
  const f = g.factions[id],
    s = g.systems[system],
    p = s?.planets[planet]
  if (!f?.extinct) throw Error('Select a dissolved empire.')
  if (!s || !p || p.owner !== -1) throw Error('Choose an unclaimed world for restoration.')
  f.extinct = false
  f.ai = true
  p.owner = id
  p.population = Math.max(12, p.population)
  p.level = Math.max(1, p.level)
  if (!s.surveyed.includes(id)) s.surveyed.push(id)
  if (g.observer) g.player = id
  note(g, f.name + ' re-established on ' + p.name + ' in ' + s.name + '.')
}

function foundation(d: Desk, resurrect: number | undefined, select: (i: number) => void) {
  const g = d.game,
    site = g.systems[d.system]!.planets[d.planet]!
  const restoring = resurrect !== undefined
  const splitting = !restoring && site.owner !== -1
  const blocked =
    !restoring && g.factions.length >= 12
      ? 'All 12 empire records are in use. Select a dissolved empire to restore it.'
      : !restoring && (g.nextFleet >= Number.MAX_SAFE_INTEGER - 1 || g.fleets.length >= 512)
        ? 'Make room for a founding fleet.'
        : restoring && site.owner !== -1
          ? 'Choose an unclaimed homeworld.'
          : ''
  const found = () => {
    const id = resurrect ?? g.factions.length
    if (
      d.edit(
        draft => {
          if (restoring) reviveEmpire(draft, id, d.system, d.planet)
          else {
            const p = draft.systems[d.system]!.planets[d.planet]!
            const former = draft.factions[p.owner]
            p.owner = -1
            addFaction(draft, d.system, d.planet)
            // A secession keeps the colony and its knowledge. Each side owns a
            // separate design, so later edits do not propagate between empires.
            if (former) {
              const successor = draft.factions[id]!
              p.population = site.population
              p.level = site.level
              successor.species = former.species
              successor.tech = { ...former.tech }
              successor.design = { ...former.design }
              note(draft, site.name + ' declared independence from ' + former.name + '.')
            }
            if (draft.observer) draft.player = id
          }
        },
        (restoring ? 'Empire restored on ' : 'New empire on ') + site.name,
      )
    )
      select(id)
  }
  const firstOpen = () => {
    for (let step = 0; step < g.systems.length; step++) {
      const system = (d.system + step) % g.systems.length
      const planet = g.systems[system]!.planets.findIndex(p => p.owner === -1)
      if (planet !== -1) return d.select(system, planet)
    }
  }
  return html`<div class="card">
    <h3>${restoring ? 'Revive ' + g.factions[resurrect]!.name : 'Found an empire'}</h3>
    <div class="grid">${systemPicker(d, restoring ? 'Revival system' : 'Home system')}${planetPicker(d, restoring ? 'Revival world' : 'Homeworld')}</div>
    <div class="row">
      ${site.owner !== -1 && g.systems.some(s => s.planets.some(p => p.owner === -1)) ? html`<button @click=${firstOpen}>Find open world</button>` : nothing}
      <button class="primary" ?disabled=${!!blocked} @click=${found}>${restoring ? 'Revive empire' : splitting ? 'Declare independence' : 'Found empire'}</button>
    </div>
    <p>${blocked || (restoring ? 'Resume with a new colony, the same technology and AI enabled.' : splitting ? site.name + ' will leave ' + g.factions[site.owner]!.name + ' and inherit its species, technology and ship design. Existing troops keep their allegiance.' : 'Create a civilization with a home colony and founding fleet.')}</p>
  </div>`
}

function factions(d: Desk): DesktopApp {
  let editing = d.game.player
  // Inspect other empires while directing one. In observer mode selecting a
  // living empire also makes it the subject of the other instruments.
  let previous = d.game.player
  const select = (i: number) => {
    editing = i
    previous = d.game.player
    d.refresh()
  }
  return {
    id: 'factions',
    title: 'Empires',
    icon: 'layers',
    width: 456,
    description: 'Design any civilization, found or dissolve empires and watch them develop.',
    view: () => {
      const g = d.game
      if (!g.factions[editing] || previous !== g.player) editing = g.player
      previous = g.player
      const i = editing,
        f = g.factions[i]!,
        directed = !g.observer && i === g.player
      const set = (patch: Partial<Faction>) => d.edit(draft => Object.assign(draft.factions[i]!, patch))
      const all = g.systems.flatMap(s => s.planets)
      const worlds = all.filter(p => p.owner === i)
      const fleets = g.fleets.filter(v => v.owner === i).length
      const people = worlds.reduce((sum, p) => sum + p.population, 0)
      const troops = all.reduce((sum, p) => sum + p.troops[i]!, 0)
      const pacts = g.treaties[i]!.filter(t => t !== 'Peace').length
      const direct = () =>
        d.edit(draft => {
          draft.player = i
          draft.observer = false
        }, 'Directing ' + f.name)
      const observe = () =>
        d.edit(draft => {
          draft.observer = true
          if (!f.extinct) draft.player = i
        }, 'Watching all empires')
      const dissolve = () => {
        if (d.edit(draft => dissolveEmpire(draft, i), f.name + ' dissolved')) select(i)
      }
      return html`<section class="instrument" data-panel="factions" style="--mark:#e3baff;--plate:#281e3c">
      <div class="row">${g.factions.map((r, k) => html`<button aria-pressed=${i === k} title=${r.name} @click=${() => select(k)}>${shield(r, 24)}${r.name}</button>`)}</div>
      <div class="row">${[
        ['council', 'Council'],
        ['travel', 'Court Travel'],
        ['diplomacy', 'Diplomacy'],
      ].map(
        ([app, label]) =>
          html`<button @click=${() => {
            d.realm = i
            d.open?.(app!)
          }}>${label}</button>`,
      )}</div>
        ${choice(
          'Edit empire',
          g.factions.map(
            (v, k) =>
              v.name +
              (v.extinct
                ? ' · Dissolved'
                : g.player === k
                  ? g.observer
                    ? ' · Watching'
                    : ' · Directing'
                  : ''),
          ),
          i,
          k => {
            if (g.observer && !g.factions[k]!.extinct && k !== g.player)
              d.edit(draft => {
                draft.player = k
              })
            select(k)
          },
        )}
        <div class="card" style="grid-template-columns:60px minmax(0,1fr);align-items:center;border-left:3px solid ${f.color}">
          <svg viewBox="0 0 60 68" width="58" aria-hidden="true">
            <path fill="${f.color}" fill-opacity=".18" stroke="${f.color}" d="M30 2L57 11V40L30 66L3 40V11Z"/>
            <path fill="none" stroke="${f.color}" d="M9 16V38L30 58L51 38V16"/>
            <text x="30" y="37" text-anchor="middle" fill="${f.color}" font-size=${f.emblem.length > 2 ? 12 : 21}>${f.emblem.slice(0, 4)}</text>
          </svg>
          <div>
            <strong>${f.name}</strong>
            <p>${age(f)} · ${f.government} · ${policy(f).government} · ${stylesByRegime[policy(f).regime]}</p>
            <small>${f.extinct ? 'Dissolved' : worlds.length + ' worlds · ' + fleets + ' fleets · ' + troops + ' troops'}</small>
          </div>
        </div>
        ${
          f.extinct
            ? foundation(d, i, select)
            : html`<div class="card">
          <div class="row">
            ${toggleButton({ text: 'Watch all', pressed: g.observer }, () => {
              if (!g.observer) observe()
            })}
            ${toggleButton({ text: 'Take command', pressed: directed }, () => {
              if (!directed) direct()
            })}
            ${toggleButton({ text: f.ai ? 'AI enabled' : 'AI disabled', pressed: f.ai, label: 'Autonomous decisions' }, () => set({ ai: !f.ai }))}
          </div>
          <p>${g.observer ? 'Watching all empires.' : 'Directing ' + g.factions[g.player]!.name + '.'}
            ${directed ? 'Your orders replace its AI until you return to watching.' : f.ai ? f.name + ' makes its own decisions.' : 'Autonomous decisions are off for ' + f.name + '.'}</p>
        </div>`
        }
        <div class="grid">
          ${field('Empire name', f.name, name => set({ name }))}
          ${field('Species', f.species, species => set({ species }))}
          ${field('Government', f.government, government => d.edit(g => rule(g, i, government), f.name + ' adopted ' + government))}
          ${choice('Policy', policies, policies.indexOf(f.policy), n => set({ policy: policies[n]! }))}
          ${field('Emblem', f.emblem, emblem => set({ emblem }), 4)}
          <label>Banner color<input type="color" style="padding:3px" .value=${f.color}
            @change=${(e: Event) => set({ color: (e.currentTarget as HTMLInputElement).value })}></label>
        </div>
        <div class="row"><button @click=${() => {
          d.realm = i
          d.open?.('dynasty')
        }}>Dynasty & titles</button>
        <button @click=${() => {
          d.realm = i
          d.open?.('faiths')
        }}>Faiths</button></div>
        <p><strong>${f.policy}</strong> · ${benefits[f.policy]}</p>
        ${g.factions.some((v, k) => k !== i && !v.extinct && v.color.toLowerCase() === f.color.toLowerCase()) ? html`<small class="danger">Another empire uses this color. MapSimulator imports will combine them.</small>` : nothing}
        <div class="row">${['✦', '◈', '☄', '♜', 'Ψ', 'Ω'].map(emblem => toggleButton({ text: emblem, label: 'Use emblem ' + emblem, pressed: f.emblem === emblem }, () => set({ emblem })))}</div>
        <details><summary>Leadership · ${f.leaders.filter(l => l.active).length} active</summary>
          ${f.leaders.filter(l => l.active).map(l => html`<p>${l.role} · <strong>${l.name}</strong> · ${l.trait} · Skill ${l.skill}</p>`)}
        </details>
        ${!f.extinct || g.factions.every(v => v.extinct) ? foundation(d, undefined, select) : nothing}
        ${
          f.extinct
            ? nothing
            : html`
          <details class="card">
            <summary class="danger">Dissolve ${f.name}</summary>
            <div class="stack">
              <p>Free ${worlds.length} worlds and clear their settlements (${people} population). Disband ${troops} troops and ${fleets} fleets. End ${pacts} trade agreements and wars.</p>
              <p>Keep its identity, treasury, leaders and technology for revival on an unclaimed world. Undo restores the whole empire.</p>
              <button class="danger" @click=${dissolve}>Dissolve empire</button>
            </div>
          </details>`
        }
      </section>`
    },
  }
}

// The picker uses MapSimulator's normalized addresses. It remains usable even
// with the main camera turned away from the two ends of a proposed lane.
function overview(g: Galaxy, source = -1, target = -1, pick?: (index: number) => void) {
  const x = (i: number) => 8 + g.systems[i]!.x * 384
  const y = (i: number) => 8 + g.systems[i]!.y * 176
  const lane = (a: number, b: number) => 'M' + x(a) + ' ' + y(a) + 'L' + x(b) + ' ' + y(b)
  const hit = (event: MouseEvent) => {
    if (!pick) return
    const rect = (event.currentTarget as SVGSVGElement).getBoundingClientRect()
    const px = (400 * (event.clientX - rect.left)) / rect.width
    const py = (192 * (event.clientY - rect.top)) / rect.height
    let closest = 20 ** 2,
      id = -1
    for (let i = 0; i < g.systems.length; i++) {
      const dist = (px - x(i)) ** 2 + (py - y(i)) ** 2
      if (dist < closest) {
        closest = dist
        id = i
      }
    }
    if (id >= 0 && id !== source) pick(id)
  }
  return html`<svg viewBox="0 0 400 192" width="100%" role="img" aria-label=${pick ? 'Pick the second end of a jump lane' : 'Preview of the proposed galaxy'}
    style="display:block;touch-action:manipulation;background:radial-gradient(ellipse at 50% 45%,#20395c,#060f23);border-radius:8px;cursor:${pick ? 'crosshair' : 'default'}"
    @click=${hit}>
    <path d=${g.links.map(([a, b]) => lane(a, b)).join('')} stroke="#648ab4" stroke-width="1" fill="none"/>
    ${pick ? svg`<path d=${lane(source, target)} stroke="#ffdf85" stroke-dasharray="4 2" stroke-width="2"/>` : nothing}
    ${g.systems.map((s, i) => {
      const f = g.factions[owner(s)]
      const selected = i === source || i === target
      return svg`<g transform="translate(${x(i)} ${y(i)})">
        <title>${s.name}</title>
        ${f ? svg`<circle r="7" fill=${f.color} fill-opacity=".3"/>` : nothing}
        <circle r=${f ? 3.5 : 2} fill=${f?.color ?? starColors[s.star]}/>
        ${selected ? svg`<circle r="7" stroke=${i === source ? '#83ffee' : '#ffdf85'} stroke-width="2" fill="none"/>` : nothing}
      </g>`
    })}
  </svg>`
}

function lanes(d: Desk, g: Galaxy, b: number, setTarget: (id: number) => void) {
  const a = d.system
  const source = g.systems[a]!,
    target = g.systems[b]!
  const exits = neighbours(g, a)
  const connects = (u: number, v: number) => (u === a && v === b) || (u === b && v === a)
  const linked = exits.includes(b)
  const usesLane = (f: Galaxy['fleets'][number]) =>
    f.path.some((id, n) => connects(n === 0 ? f.at : f.path[n - 1]!, id))
  const traffic = linked ? g.fleets.filter(usesLane).length : 0
  const withoutLane = (map: Galaxy) => map.links.filter(([u, v]) => !connects(u, v))
  const splits = linked && !route({ ...g, links: withoutLane(g) }, a, b)
  const change = () => {
    if (
      d.edit(
        draft => {
          if (linked) {
            draft.links = withoutLane(draft)
            for (const fleet of draft.fleets) {
              if (!usesLane(fleet)) continue
              delete fleet.passage
              fleet.path = route(draft, fleet.at, fleet.path.at(-1)!) ?? []
              note(draft, fleet.name + (fleet.path.length ? ' rerouted.' : ' halted.'))
            }
          } else draft.links.push([a, b])
        },
        source.name + ' ↔ ' + target.name + (linked ? ' lane removed' : ' connected'),
      )
    )
      setTarget(b)
  }
  const coord = (label: string, key: 'x' | 'y' | 'z') =>
    numberField(
      label,
      +(100 * source[key]).toFixed(3),
      key === 'z' ? -100 : 0,
      100,
      'Position on the chart',
      n =>
        d.edit(draft => {
          draft.systems[a]![key] = n / 100
        }),
      false,
      n =>
        g.systems.some(
          (s, k) =>
            k !== a &&
            s.x === (key === 'x' ? n / 100 : source.x) &&
            s.y === (key === 'y' ? n / 100 : source.y),
        )
          ? 'Another system occupies that position.'
          : '',
    )
  return html`
    <div class="row"><strong>${g.systems.length} stars</strong><small>${g.links.length} lanes · Seed ${g.seed}</small></div>
    ${overview(g, a, b, setTarget)}
    <p>Choose an origin, then pick a destination on the chart or in the list. Lanes carry fleets both ways.</p>
    <div class="grid">
      ${systemPicker(d, 'Origin')}
      ${choice(
        'Destination',
        g.systems.map(s => s.name),
        b,
        setTarget,
      )}
    </div>
    <button class=${linked ? 'danger' : 'primary'} ?disabled=${a === b} @click=${change}>${linked ? 'Remove lane' : 'Add lane'}</button>
    ${traffic ? html`<small>Affected fleets · ${traffic}. Fleets take another route if available. Otherwise they stop.</small>` : a === b ? html`<small>Choose two different systems.</small>` : nothing}
    ${splits ? html`<small class="danger">Removing this lane leaves no route between these stars.</small>` : nothing}
    <div class="card">
      <h3>Direct lanes from ${source.name}</h3>
      <div class="row">${exits.length ? exits.map(id => toggleButton({ text: g.systems[id]!.name, pressed: b === id }, () => setTarget(id))) : html`<p>Isolated system</p>`}</div>
    </div>
    <details><summary>Move ${source.name}</summary>
      <div class="grid">${coord('Across (%)', 'x')}${coord('Down (%)', 'y')}${coord('Height (%)', 'z')}</div>
      <small>Attached lanes move with the star.</small>
    </details>
  `
}

function galaxy(d: Desk): DesktopApp {
  let endpoint = -1
  let preview: Galaxy | undefined
  const setTarget = (id: number) => {
    endpoint = id
    d.refresh()
  }
  function proposal(chart: Galaxy) {
    const { seed, columns, rows, factions } = chart
    const rebuild = (nextSeed = seed, w = columns, h = rows, n = factions.length) => {
      preview = generate(nextSeed, w, h, n)
      d.refresh()
    }
    const start = () => {
      const next = preview
      if (!next) return
      const speed = d.speed
      if (d.edit(g => replaceGalaxy(g, structuredClone(next)), 'New galaxy generated')) {
        d.speed = speed
        preview = undefined
        endpoint = -1
        d.select(next.fleets[0]!.at)
      }
    }
    return html`
      <div class="row"><strong>${columns * rows} systems</strong><small>${factions.length} empires · Preview</small></div>
      ${overview(chart)}
      <div class="row">
        <button @click=${() => rebuild(seed, 6, 6, 2)}>Twins</button>
        <button @click=${() => rebuild(seed, 10, 6, 4)}>Frontier</button>
        <button @click=${() => rebuild(seed, 16, 9, 8)}>Expanse</button>
      </div>
      <div class="grid">
        ${numberField('Seed', seed, -2147483648, 4294967295, 'Reuse a seed and dimensions to recreate the same stars', v => rebuild(v), true)}
        ${numberField('Empires', factions.length, 1, 12, 'Starting empires', v => rebuild(seed, columns, rows, v), true)}
        ${numberField('Columns', columns, 6, 20, 'Chart width', v => rebuild(seed, v), true)}
        ${numberField('Rows', rows, 6, 12, 'Chart height', v => rebuild(seed, columns, v), true)}
      </div>
      <button @click=${() => rebuild(Math.floor(Math.random() * 4294967296))}>Shuffle seed</button>
      <p>Starting over replaces the current galaxy at the current playback speed. Undo restores the previous galaxy.</p>
      <button class="primary" @click=${start}>Start new galaxy</button>
    `
  }
  return {
    id: 'galaxy',
    title: 'Galaxy',
    icon: 'star',
    width: 452,
    description: 'Edit jump lanes, move stars and generate a seeded MapSimulator chart.',
    view: () => {
      const g = d.game
      const target = g.systems[endpoint]
        ? endpoint
        : (neighbours(g, d.system)[0] ?? (d.system + 1) % g.systems.length)
      return html`<section class="instrument" data-panel="galaxy" style="--mark:#92d6ff;--plate:#142844">
        <div class="grid">
          ${toggleButton({ text: 'Jump lanes', pressed: !preview }, () => {
            preview = undefined
            d.refresh()
          })}
          ${toggleButton({ text: 'New galaxy', pressed: !!preview }, () => {
            preview ??= generate(g.seed, g.columns, g.rows, g.factions.length)
            d.refresh()
          })}
        </div>
        ${preview ? proposal(preview) : lanes(d, g, target, setTarget)}
      </section>`
    },
  }
}

// Apply a climate and settlement proposal to a preview first. The same patches
// reach the history draft in a single edit, even across several empires.
type BiospherePlan = {
  climate: Planet['climate'] | undefined
  richness: number
  focus: Planet['focus'] | undefined
  migration: number
}
const terrainPlans: Record<string, BiospherePlan> = {
  Rewild: { climate: 'Garden', richness: 3, focus: 'Trade', migration: 20 },
  'Ice labs': { climate: 'Ice', richness: 2, focus: 'Research', migration: 0 },
  Eruption: { climate: 'Volcanic', richness: 5, focus: 'Industry', migration: -15 },
  'Reef cities': { climate: 'Ocean', richness: 4, focus: 'Trade', migration: 40 },
}
const colors: Record<Planet['climate'], string> = {
  Garden: '#97e99f',
  Ice: '#a0e2fc',
  Volcanic: '#ff784c',
  Ocean: '#39afd6',
  Barren: '#bda797',
  Forest: '#88df89',
  Tundra: '#aad8dd',
  Crystal: '#d397fc',
  ...specialColors,
  Toxic: '#d6db61',
  Desert: '#ffcf81',
  'Gas giant': '#ed97c3',
}

function changedWorld(p: Planet, plan: BiospherePlan): Planet {
  return updateWorld(
    { ...p },
    {
      climate: plan.climate ?? p.climate,
      richness: plan.richness || p.richness,
      focus: plan.focus ?? p.focus,
      population: p.owner < 0 ? p.population : Math.min(1000, Math.max(0, p.population + plan.migration)),
    },
  )
}

function forecast(g: Galaxy, worlds: Planet[]) {
  const totals = { population: 0, capacity: 0, growth: 0, credits: 0, ore: 0, science: 0 }
  for (const p of worlds) {
    if (p.owner < 0) continue
    const f = g.factions[p.owner]!
    const income = production(p, f)
    totals.population += p.population
    totals.capacity += housing(p, f)
    totals.growth += growth(p, f)
    totals.credits += income.credits
    totals.ore += income.ore
    totals.science += income.science
  }
  return totals
}

function habitatStrip(worlds: Planet[]) {
  if (!worlds.length) return nothing
  const histogram = new Map<Planet['climate'], number>()
  for (const p of worlds) histogram.set(p.climate, (histogram.get(p.climate) ?? 0) + 1)
  const bins = climates.filter(c => histogram.has(c))
  return html`<div style="display:flex;gap:2px;height:9px;overflow:hidden;border-radius:5px" aria-hidden="true">
    ${bins.map(c => html`<span style="flex:${histogram.get(c)};background:${colors[c]}"></span>`)}
  </div><small>${bins.map(c => html`<span style="color:${colors[c]}">${histogram.get(c)} ${c}　</span>`)}</small>`
}

function biosphere(d: Desk): DesktopApp {
  const scopes = ['Selected planet', 'Star system', 'System and neighbors', 'Whole galaxy']
  let scope = 0,
    filter = 0
  const empty: BiospherePlan = { climate: undefined, richness: 0, focus: undefined, migration: 0 }
  let plan = empty
  const change = (patch: Partial<BiospherePlan>) => {
    plan = { ...plan, ...patch }
    d.refresh()
  }
  return {
    id: 'biosphere',
    title: 'Biosphere',
    icon: 'droplet',
    width: 464,
    description: 'Terraform planets and forecast migration, habitat capacity and production across a region.',
    view: () => {
      const g = d.game
      if (filter >= g.factions.length + 3) filter = 0
      const region = new Set([d.system, ...neighbours(g, d.system)])
      const targets = (map: Galaxy) => {
        const star = map.systems[d.system]!
        const worlds =
          scope === 0
            ? [star.planets[d.planet]!]
            : scope === 1
              ? star.planets
              : map.systems.flatMap((s, i) => (scope === 3 || region.has(i) ? s.planets : []))
        return worlds.filter(
          p =>
            filter === 0 ||
            (filter === 1 ? p.owner < 0 : filter === 2 ? p.owner >= 0 : p.owner === filter - 3),
        )
      }
      const current = targets(g)
      const next = current.map(p => changedWorld(p, plan))
      const colonies = current.filter(p => p.owner >= 0)
      const before = forecast(g, current),
        after = forecast(g, next)
      const changes = current.filter((p, i) => {
        const q = next[i]!
        return (
          p.climate !== q.climate ||
          p.richness !== q.richness ||
          p.focus !== q.focus ||
          p.population !== q.population
        )
      }).length
      const summary = changes + ' ' + (changes === 1 ? 'world' : 'worlds') + ' changed'
      const apply = () => {
        if (
          d.edit(draft => {
            for (const p of targets(draft)) updateWorld(p, changedWorld(p, plan))
            note(draft, 'Biosphere · ' + summary + ' · ' + scopes[scope])
          }, summary)
        ) {
          plan = empty
          d.refresh()
        }
      }
      const metric = (label: string, key: keyof typeof before) => html`<div>
        <small>${label}</small>
        <div class="mono">${before[key]} → <strong>${after[key]}</strong></div>
      </div>`
      return html`<section class="instrument" data-panel="biosphere" style="--mark:#96ecbc;--plate:#133833">
        <div class="grid">
          ${choice('Extent', scopes, scope, k => {
            scope = k
            d.refresh()
          })}
          ${choice(
            'Include',
            ['Every world', 'Unclaimed', 'Settled', ...g.factions.map(f => f.name)],
            filter,
            k => {
              filter = k
              d.refresh()
            },
          )}
        </div>
        ${scope < 3 ? html`<div class="grid">${systemPicker(d, 'Center system')}${scope === 0 ? planetPicker(d, 'Planet') : html`<small>${scope === 1 ? 'All orbits in this system.' : region.size + ' systems within one jump, including the center.'}</small>`}</div>` : nothing}
        <div class="card">
          <h3>${current.length} ${current.length === 1 ? 'world' : 'worlds'} · ${colonies.length} settled</h3>
          ${habitatStrip(current)}
          <div class="grid">
            ${Object.entries(terrainPlans).map(
              ([label, preset]) => html`<button @click=${() => change(preset)}>
              <span aria-hidden="true" style="width:14px;height:14px;flex:none;border-radius:50%;background:radial-gradient(circle at 30% 25%,white,${colors[preset.climate!]} 35%,#080e1f 95%)"></span>
              ${label}
            </button>`,
            )}
          </div>
        </div>
        <div class="grid">
          ${plan.climate && current.some(p => p.surface && p.climate !== plan.climate) ? html`<small>Changing climate class resets custom atmospheres and oceans on affected worlds.</small>` : null}
          ${choice('New climate', ['Keep climate', ...climates], plan.climate ? climates.indexOf(plan.climate) + 1 : 0, k => change({ climate: climates[k - 1] }))}
          ${choice('New focus', ['Keep focus', ...economies], plan.focus ? economies.indexOf(plan.focus) + 1 : 0, k => change({ focus: economies[k - 1] }))}
          ${choice('Richness', ['Keep richness', '1', '2', '3', '4', '5'], plan.richness, k => change({ richness: k }))}
          ${numberField('People per colony (±)', plan.migration, -1000, 1000, 'Add or remove people from each inhabited world.', migration => change({ migration }), true)}
        </div>
        <div class="card" aria-live="polite">
          <h3>Preview · ${changes} affected</h3>
          ${!changes && current.length ? html`<small>Choose a preset or change a field to apply a different environment.</small>` : nothing}
          ${changes ? habitatStrip(next) : nothing}
          ${
            colonies.length
              ? html`<div class="grid">
            ${metric('Population', 'population')}${metric('Housing', 'capacity')}
            ${metric('Growth / month', 'growth')}${metric('Mana / month', 'credits')}
            ${metric('Ore / month', 'ore')}${metric('Science / month', 'science')}
          </div>
          <small>Base forecast before upkeep, treaties, migration and shortages. Each colony holds 0 to 1,000 residents.</small>`
              : html`<small>${current.length ? 'Unclaimed planets have no settlement output.' : 'Choose a wider region or change the filter.'}</small>`
          }
        </div>
        <div class="row">
          <button @click=${() => change(empty)}>Clear changes</button>
          <button class="primary" ?disabled=${!changes} @click=${apply}>Apply to ${changes} ${changes === 1 ? 'world' : 'worlds'}</button>
        </div>
      </section>`
    },
  }
}

export function designApps(d: Desk): DesktopApp[] {
  return [
    galaxy(d),
    factions(d),
    biosphere(d),
    {
      id: 'worlds',
      title: 'Worlds',
      icon: 'atom',
      width: 432,
      description: 'Shape stars, add planets and set climate, orbit and ownership.',
      view: () => worlds(d),
    },
  ]
}
