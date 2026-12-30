import { atlas } from '@4xsimulator/sdk/atlas'
import { deposit, luxuries, scanned } from '@4xsimulator/sdk/voyages'
import { localSummary } from '@4xsimulator/sdk/realm'
import { html, svg } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { choose } from '@4xsimulator/sdk/leaders'
import { siteOf, defence, shipCount } from '@4xsimulator/sdk/fleet'
import { levy, muster, moveTo, embark, stances } from '@4xsimulator/sdk/muster'
import { climateStatus, grades, landmarks, improve } from '@4xsimulator/sdk/works'
import { specialColors, note, type Desk, type Planet } from '@4xsimulator/sdk/model'

const palette = {
  Forest: '#6bca6a',
  Tundra: '#a1c6d0',
  Crystal: '#c086fe',
  ...specialColors,
  Toxic: '#c5dc67',
  Garden: '#64c09c',
  Ocean: '#519de8',
  Desert: '#f1ae6a',
  Ice: '#bbe9fd',
  Barren: '#a6a1af',
  Volcanic: '#df6244',
  'Gas giant': '#d59f86',
}
export function token(p: Pick<Planet, 'climate'> | undefined, j: number, size = 42) {
  const color = p ? palette[p.climate] : ['#efc36f', '#b39cf2', '#c69e8a', '#97e5fa', '#ffb74f'][-j - 1]
  return svg`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 48 48" style="flex:none;filter:drop-shadow(0 2px 4px #0009)">
    <g fill=${color} stroke=${color} stroke-linejoin="round">
    ${
      p
        ? svg`<circle cx="24" cy="24" r="17"/>
      ${
        p.climate === 'Gas giant'
          ? svg`<path fill="none" stroke="#fff9" stroke-width="4" d="M11 16Q26 22 39 16M8 24Q26 31 40 24"/>
        <ellipse transform="rotate(-19 24 24)" cx="24" cy="24" rx="24" ry="5" fill="none" stroke-width="2" stroke="#ffdeb6"/>`
          : svg`<path d="M10 17L15 11L25 10L24 16L29 20L23 27L20 37L16 28L10 24Z M36 15L40 21L35 29L31 25Z" fill="#fff5" stroke="none"/>`
      }
      <path fill="#07112780" stroke="none" d="M28 7A17 17 0 1 1 8 30Q36 32 28 7Z"/>`
        : j === -1
          ? svg`<circle fill="none" cx="24" cy="24" r="17" stroke-width="3"/><path d="M10 38L24 4L38 38L24 27Z"/>`
          : j === -2
            ? svg`<path d="M5 39L9 17L14 26L24 4L34 26L39 17L43 39Z"/><path stroke="#241541" stroke-width="4" d="M24 22V39M16 29H32"/>`
            : j === -3
              ? svg`<path d="M4 19L11 9L26 13L29 28L15 37L5 31Z M32 24L40 19L46 32L37 40L30 35Z M28 9L39 4L35 15Z"/><path d="M4 19L23 23L15 37Z" fill="#0005"/>`
              : j === -4
                ? svg`<path d="M7 26L39 4L28 24L46 13L21 40Z"/><circle cx="15" cy="32" r="10" fill="#dbffff"/>`
                : svg`<path d="M4 30L16 20L11 7L25 15L32 4L34 19L46 25L32 33L29 44L19 35L5 40Z"/><circle cx="24" cy="24" r="10" fill="#fffbaa"/>`
    }
    </g>
 </svg>`
}
const formats = ['Hexes', '4 × 4', 'Slots', 'Orbits']
export function tabletop(d: Desk, diagram: () => unknown) {
  const map = atlas(d, token)
  let format = 0,
    site = 0,
    last = -1,
    lastPlanet = -1
  return () => {
    const g = d.game,
      s = g.systems[d.system]!
    if (
      last !== d.system ||
      lastPlanet !== d.planet ||
      site >= s.planets.length ||
      (site >= 0 && site !== d.planet)
    ) {
      last = d.system
      lastPlanet = d.planet
      site = d.planet
    }
    const p = s.planets[site],
      land = landmarks[-site - 1]
    const ships = g.fleets.filter(f => f.at === d.system)
    const active = ships.find(v => v.id === d.ship) ?? ships[0]
    const cells = [...s.planets.map((_, i) => i), ...landmarks.map((_, i) => -i - 1)]
    const select = (i: number) => {
      site = i
      if (i >= 0) d.select(d.system, i)
      else d.refresh()
    }
    const item = (i: number) => {
      const world = s.planets[i],
        landmark = landmarks[-i - 1]
      const fleets = ships.filter(f => siteOf(g, f) === i)
      const soldiers = world?.troops.reduce((a, b) => a + b, 0) ?? 0
      const color = world ? g.factions[world.owner]?.color : undefined
      const label = world?.name ?? landmark!.name
      return html`<button aria-label=${label} aria-pressed=${site === i} title=${label} data-site=${i} style="--faction:${color ?? '#90adce'}" @click=${() => select(i)}>
       ${token(world, i, format === 1 ? 30 : 38)}
       <b>${label}</b>
       <small>${fleets.length ? '➤ ' + fleets.length + ' ' : ''}${soldiers ? '♟ ' + soldiers : landmark?.resource ? landmark.resource + ' ' + grades(s)[-i - 1] : (world?.climate ?? 'Lanes')}</small>
     </button>`
    }
    const luxury = deposit(s, site)
    const ore = grades(s)[-site - 1] ?? 0
    const extractor = s.works?.find(w => w.kind === land?.work)
    return html`<div class="row">${formats.map(
      (label, i) =>
        html`<button aria-pressed=${format === i} @click=${() => {
          format = i
          d.refresh()
        }}>${label}</button>`,
    )}</div>
    ${
      format === 0
        ? map(site, select)
        : format === 3
          ? diagram()
          : html`<div class=${'tiles ' + ['hexes', 'squares', 'slots'][format]}>
       ${cells.map(item)}
       ${format === 1 ? Array.from({ length: 16 - cells.length }, () => html`<i aria-hidden="true"></i>`) : null}
    </div>`
    }
    <div class="card">
      <div class="portrait-picker">${token(p, site, 54)}<div><h2>${p?.name ?? land!.name}</h2>
      <p>${p ? climateStatus(p, g.factions[p.owner] ?? g.factions[g.player], s) + ' · ' + (g.factions[p.owner]?.name ?? 'Unclaimed') + ' · ' + p.population + ' pop.' : land?.resource ? land.resource + ' · Grade ' + ore + ' / 5' : 'Lanes connect neighbouring stars.'}</p></div></div>
      <div class="row"><button @click=${() => d.open?.('expeditions')}>Surveys & mining</button>${luxury ? html`<small>${scanned(s, g.player) ? luxuries[luxury.type] + ' · ' + luxury.amount + ' per miner' : 'Undiscovered deposit'}</small>` : null}</div>
      ${
        p
          ? html`${localSummary(d)}<div class="row">
        <button @click=${() => d.inspect(site)}>Enter orbit</button>
        <button @click=${() => d.open?.('planet-works')}>${p.owner < 0 ? 'Colonize' : 'Build · ' + (p.construction?.length ?? 0) + ' queued'}</button>
        <button @click=${() => d.open?.('landing')}>Armies & landings</button>
        <button @click=${() => d.open?.('resources')}>Resources</button>
      </div>`
          : land?.resource
            ? html`<div class="row">
        ${numberField(
          land.resource + ' grade',
          ore,
          0,
          5,
          'Landmark resource grade',
          n =>
            d.edit(g => {
              const v = g.systems[d.system]!
              v.deposits = grades(v).slice()
              v.deposits[-site - 1] = n
              note(g, land.name + ' · ' + land.resource + ' grade ' + n)
            }),
          true,
        )}
        <button @click=${() => d.edit(g => improve(g, d.system, undefined, land.work, !!extractor))}>${extractor ? 'Remove ' : 'Install '}${land.work}</button>
        <small>${g.factions[extractor?.owner ?? g.player]!.name} · ${2 * ore} ${land.resource} / month with ${land.work}</small>
      </div>`
            : null
      }
      ${
        active
          ? html`${choose(
              'Formation',
              ships.map(
                f => f.name + ' · ' + (s.planets[siteOf(g, f)]?.name ?? landmarks[-siteOf(g, f) - 1]?.name),
              ),
              ships.indexOf(active),
              i => {
                d.ship = ships[i]!.id
                d.refresh()
              },
            )}
      <button ?disabled=${siteOf(g, active) === site && active.site !== undefined} @click=${() => {
        d.ship = active.id
        d.edit(g => moveTo(g, active.id, d.system, site))
      }}>Move ${active.name} here</button>`
          : html`<button @click=${() => d.open?.('starships')}>Place ships</button>`
      }
    </div>`
  }
}
export function landingApp(d: Desk): DesktopApp {
  let amount = 3,
    stance = 1
  return {
    id: 'landing',
    title: 'Planet Battle',
    width: 465,
    icon: 'layers',
    description: 'Raise noble levies, board spelljammers and lead a planetary assault.',
    view: () => {
      const g = d.game,
        s = g.systems[d.system]!,
        p = s.planets[d.planet]!,
        b = p.siege,
        call = levy(g, d.system, d.planet)
      const ships = g.fleets.filter(f => f.at === d.system && !f.science && !f.mining)
      const ship = ships.find(v => v.id === d.ship) ?? ships.find(v => v.owner === g.player) ?? ships[0]
      const select = (n: number) => {
        stance = n
        if (b)
          d.edit(g => {
            g.systems[d.system]!.planets[d.planet]!.siege!.stance = n
          }, 'Landing · ' + stances[n])
        d.refresh()
      }
      return html`<section class="instrument" data-panel="landing" style="--plate:#362b30;--mark:#ffcf85">
     ${choose(
       'System',
       g.systems.map(s => s.name),
       d.system,
       i => d.select(i),
     )}
     ${choose(
       'Battlefield',
       s.planets.map(v => v.name),
       d.planet,
       i => d.select(d.system, i),
     )}
     <div class="card">
     <div class="portrait-picker">${token(p, d.planet, 60)}<div><h2>${p.name}</h2><p>${g.factions[p.owner]?.name ?? 'Neutral'} · Defence ${defence(p, s)}</p></div></div>
     <div class="row">${['Landing zone', 'Rampart', 'Citadel'].map((n, i) => html`<div style="text-align:center;border:1px solid #cbbb8755;border-radius:7px;padding:10px;background:${b && b.progress >= i * 33 ? '#733d46' : '#132c3a'}"><h2>${['⚑', '♜', '♛'][i]}</h2>${n}</div>`)}</div>
     <progress value=${b?.progress ?? 0} max=100 style="width:100%;accent-color:#ffc66a"></progress>
     <p>${b ? g.factions[b.attacker]!.name + ' · Round ' + b.round + ' · ' + b.progress + '% secured' : 'No active siege'} · ${p.troops[p.owner] ?? 0} defenders</p>
     ${p.troops.map((n, i) => (n ? html`<p>${g.factions[i]!.name} · ${n} on the ground</p>` : null))}
     <div class="row">${stances.map((n, i) => html`<button aria-pressed=${(b?.stance ?? stance) === i} @click=${() => select(i)}>${n}</button>`)}</div>
     <small>Fortify limits losses. Storm takes ground faster at higher cost. A general in orbit aids the landing. Each month resolves one round.</small>
     <button @click=${() => d.open?.('time')}>Advance in Simulation</button>
     </div>
     <div class="card"><h3>${call.t?.name ?? 'Unclaimed'} · ${call.ruler?.name ?? 'Vacant'}</h3>
     <button ?disabled=${!!call.issue} @click=${() => d.edit(g => muster(g, d.system, d.planet))}>Raise ${call.force} levies</button>
     <small>${call.issue || 'One muster per world per year. The local title takes precedence over the crown.'}</small>
     <div class="row"><button @click=${() => {
       d.realm = p.owner
       d.open?.('dynasty')
     }}>Titles</button><button @click=${() => d.open?.('garrisons')}>Edit garrison</button></div></div>
     ${
       ship
         ? html`<div class="card">
        ${choose(
          'Transport',
          ships.map(f => f.name + ' · ' + g.factions[f.owner]!.name),
          ships.indexOf(ship),
          i => {
            d.ship = ships[i]!.id
            d.refresh()
          },
        )}
        <p>${shipCount(ship)} ships · ${ship.marines ?? 0} aboard ${ship.banner ? '· House ' + ship.banner : ''}</p>
        ${
          siteOf(g, ship) !== d.planet
            ? html`<button @click=${() => d.edit(g => moveTo(g, ship.id, d.system, d.planet))}>Move into orbit</button>`
            : html`
        ${numberField(
          'Soldiers',
          amount,
          1,
          1000000,
          'Soldiers to move',
          n => {
            amount = n
            d.refresh()
          },
          true,
        )}
        <div class="row"><button @click=${() => d.edit(g => embark(g, ship.id, d.system, d.planet, amount))}>Embark</button>
        <button @click=${() => d.edit(g => embark(g, ship.id, d.system, d.planet, -amount, stance))}>Land troops</button></div>`
        }
     </div>`
         : null
     }
     <div class="row"><button @click=${() => d.open?.('starships')}>Starships</button><button @click=${() => d.open?.('system')}>System board</button></div>
   </section>`
    },
  }
}

/** Inline disclosure keeps previews inside a scrollable desktop window. */
export function illustrated(
  label: string,
  items: readonly string[],
  value: number,
  art: (i: number) => unknown,
  set: (i: number) => void,
) {
  return html`<details class="pictures">
    <summary aria-label=${label + ' · ' + items[value]}>${art(value)}<span><small>${label}</small><br>${items[value]}</span><span>▾</span></summary>
    <div>${items.map(
      (name, i) =>
        html`<button aria-pressed=${value === i} @click=${(e: Event) => {
          const list = (e.currentTarget as HTMLElement).closest('details')!
          list.open = false
          list.querySelector('summary')?.focus()
          set(i)
        }}>${art(i)} ${name}</button>`,
    )}</div>
  </details>`
}
