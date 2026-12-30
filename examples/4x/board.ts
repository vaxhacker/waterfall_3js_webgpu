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
  if (p) {
    // Keep the light and clipping definitions local to each image. Several
    // windows can show the same world and the full climate picker at once.
    const giant = p.climate === 'Gas giant'
    const surface = {
      Gaia: '<path fill="#1778a8" d="M3 9l10 5 3 9 12 4-11 9 2 6H4zm38 1-14 2-3 7 9-2 5 15 7-6z"/><path fill="#c9eb6c" d="M13 5l4 14 8 3-4-8 5-6zm15 24 10-2-8 12-6-3z"/>',
      Tomb: '<path fill="#573c43" d="M6 12l15 6 7-5 14 4-7 13-11-4-8 11-9-7z"/><path fill="none" stroke="#f7ac67" d="M12 6l11 17-5 4 6 15m-2-19 7-2 8 4"/><circle cx="32" cy="14" r="4" fill="#54333e"/>',
      Machine:
        '<path fill="#18395a" d="M5 11h19v9h11v-8h10v24H29v-7H17v12H6z"/><g fill="none" stroke="#a7fafa" stroke-width="1.5"><path d="M17 4v13l5 4h18M34 39V25H11L4 18m22 7v11l-7 7"/><circle cx="26" cy="24" r="6"/></g>',
      Ecumenopolis:
        '<path fill="#503355" d="M3 12h41v24H4z"/><g fill="none" stroke="#ffb84f" stroke-width="1.5"><path d="M10 6l28 33M7 32l34-16M26 2l-7 41M3 19l42 9"/><circle cx="23" cy="23" r="13"/><circle cx="23" cy="23" r="6"/></g><circle cx="23" cy="23" r="3" fill="#fff5cf"/>',
      Forest:
        '<path fill="#146f63" d="M6 14l15 3 3 6-8 3 3 8-8 2zM35 9l-8 5 3 7 8 1-6 7 9 6 3-21z"/><path fill="#cce679" d="M9 11l11 3 5 6 5 3-8 2-6-5zM20 30l9-4-5 11z"/>',
      Tundra:
        '<path fill="#757560" d="M4 20l9-5 10 6 6-6 11 3-6 9-8-3-8 8-10-2z"/><path fill="#eff9ff" d="M6 15l7 3 8-4 8 3 11-6V4H6zM6 36l10-7 5 5 4-4 15 2v10H6z"/>',
      Crystal:
        '<path fill="#6940bb" d="M5 24L22 6l4 17 15-9-8 28-17-10z"/><path fill="#f7d9ff" d="M6 24L20 9l-5 15 8-5-5 16zM27 18l7-8-4 15z"/><path fill="#c998ff" d="M18 35l8-12 6 8-4 9z"/>',
      Toxic:
        '<path fill="#799029" d="M4 26Q11 7 32 16T46 4v14Q40 30 25 23T4 26M5 32Q15 23 24 30T42 21v23H5z"/><path fill="#f8ff98" d="M4 29Q17 18 26 25T46 17Q40 36 26 29T4 29"/>',
      Garden:
        '<path fill="#2671b4" d="M3 16l12-3-1 6 6 2 3-4 5 4-7 5 3 3-8 13H5zM32 10l-5 2 4 6-3 7 7-1-3 8-6 4 3 9 17-4V10z"/><path fill="#cddc80" d="M8 11l12-2 6 6-6-1-4 4zM24 28l6-2-5 8z"/>',
      Ocean:
        '<path fill="#1663b2" d="M4 22Q13 32 25 22T46 12v35H4z"/><path fill="#76e2dc" d="M4 17l8-6 8 1-9 4 7 3-8 3zM31 20l9-4-8 8-7 1zM16 32l7-4-2 4-6 2z"/>',
      Desert:
        '<path fill="#ac5338" d="M6 23Q17 15 28 19T42 11Q41 24 28 22T8 32M13 38Q28 22 41 27L29 44Z"/><path fill="#ffe494" d="M7 20Q15 10 39 14Q19 14 7 20M9 33Q19 21 41 24Q20 26 9 33"/>',
      Ice: '<path fill="#4d9dcd" d="M5 14l17 7-6 5 16 16-11-16 4-4 11-8-12 5zM35 21l-4 7 9 6-5-6 6-10z"/><path fill="#fff" d="M10 18l10 6-8 7zM26 23l11-11-12 3-10-6z"/>',
      Barren:
        '<g fill="#594f64" stroke="#d2c5c2"><circle cx="16" cy="19" r="5"/><circle cx="29" cy="13" r="3"/><circle cx="33" cy="29" r="7"/><circle cx="19" cy="31" r="2.5"/></g>',
      Volcanic:
        '<path fill="#4c2937" d="M7 9l14 7-3 8-9 4zM25 6l-3 12 5 7 15-7V7zM9 31l12-4 8 8 9-14 7 22H8z"/><path stroke="#ffdc69" fill="none" stroke-width="1.6" d="M9 28l11-4 1-7-10-7M20 24l9 7 5-9 8-3"/>',
      'Gas giant':
        '<path fill="none" stroke="#95574f" stroke-width="4" d="M4 11Q23 21 45 12M3 24Q23 34 45 24M3 31Q23 41 45 31"/><path fill="none" stroke="#ffdaa7" stroke-width="3" d="M4 17Q23 27 45 18M4 28Q23 38 45 28"/><ellipse cx="27" cy="28" rx="6" ry="3" fill="#c85d37" stroke="#ffdfaf"/>',
    }[p.climate]
    const clouds = ['Forest', 'Garden', 'Gaia', 'Ocean'].includes(p.climate)
      ? '<path fill="#fff" opacity=".76" d="M7 13Q12 11 17 14T33 12Q25 19 18 16T7 17M7 28Q10 24 20 26T35 23Q30 30 20 28T9 32M18 38Q27 33 36 35L29 42Z"/>'
      : ''
    const art = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
      <defs>
        <clipPath id="limb"><circle cx="24" cy="24" r="17"/></clipPath>
        <radialGradient id="light" cx=".33" cy=".28" r=".74">
          <stop stop-color="#fff" stop-opacity=".38"/><stop offset=".32" stop-color="#fff" stop-opacity="0"/>
          <stop offset=".55" stop-color="#0c1630" stop-opacity=".13"/><stop offset=".76" stop-color="#070d21" stop-opacity=".89"/>
          <stop offset=".9" stop-color="#050b1e" stop-opacity=".98"/><stop offset="1" stop-color="${color}" stop-opacity=".74"/>
        </radialGradient>
      </defs>
      <g clip-path="url(#limb)">
        <rect width="48" height="48" fill="${color}"/>
        <g transform="rotate(${giant ? -18 : (j % 4) * 13 - 15} 24 24)">${surface}${clouds}</g>
        <circle cx="24" cy="24" r="17" fill="url(#light)" stroke="${color}" stroke-width="1.5"/>
      </g>
      <path d="M7 24A17 17 0 0 1 25 7" fill="none" stroke="#fff" stroke-opacity=".78" stroke-width="1.1"/>
      ${giant ? '<g transform="rotate(-18 24 24)" fill="none"><path d="M8 20A23 6 0 1 0 40 20" stroke="#d8a170" stroke-width="3"/><path d="M8 20A23 6 0 1 0 40 20" stroke="#fff3c8" stroke-width="1.1"/></g>' : ''}
    </svg>`
    return svg`<svg aria-hidden="true" width=${size} height=${size} style="flex:none">
      <image width=${size} height=${size} href=${'data:image/svg+xml,' + encodeURIComponent(art)}/>
    </svg>`
  }
  return svg`<svg aria-hidden="true" width=${size} height=${size} viewBox="0 0 48 48" style="flex:none;filter:drop-shadow(0 2px 3px #0009)">
    <g fill=${color} stroke=${color} stroke-linejoin="round">
    ${
      j === -1
        ? svg`<circle fill="#07182b" cx="24" cy="24" r="18" stroke-width="3" stroke-dasharray="24 4.27"/>
          <circle fill="none" cx="24" cy="24" r="14"/><path d="M12 36L24 4L36 36L24 27Z"/><path fill="#fffbcd" d="M12 36L24 4V27Z"/>`
        : j === -2
          ? svg`<path d="M5 39L9 17L14 26L24 4L34 26L39 17L43 39Z"/><path fill="#eadfff" d="M9 17L14 26L24 4V39H10Z"/><path stroke="#241541" stroke-width="4" d="M24 22V39M16 29H32"/>`
          : j === -3
            ? svg`<path d="M4 19L11 9L26 13L29 28L15 37L5 31Z M32 24L40 19L46 32L37 40L30 35Z M28 9L39 4L35 15Z"/><path d="M4 19L23 23L15 37Z M32 24L46 32L37 40Z" fill="#543f43"/><path d="M4 19L11 9L26 13L15 19Z" fill="#f9ddbf"/>`
            : j === -4
              ? svg`<path d="M7 26L39 4L28 24L46 13L21 40Z"/><circle cx="15" cy="32" r="11" fill="#419ee3"/><circle cx="14" cy="31" r="8" fill="#dbffff"/>`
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
