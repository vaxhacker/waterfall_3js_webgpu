import { html, svg } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { Desk } from '@4xsimulator/sdk/model'
import { choose } from '@4xsimulator/sdk/leaders'
import { assignCommand, commander, directOrder, explore, siteOf } from '@4xsimulator/sdk/fleet'
import { moveTo } from '@4xsimulator/sdk/muster'
import { spell, tradition } from '@4xsimulator/sdk/culture'
import { scanned, launch, deposit, luxuries, stores, delight, sell } from '@4xsimulator/sdk/voyages'

export function expeditions(d: Desk): DesktopApp {
  let buyer = -1
  return {
    id: 'expeditions',
    title: 'Surveys & Mining',
    width: 505,
    icon: 'atom',
    description: 'Chart unknown systems, extract luxuries and trade stock.',
    view() {
      const g = d.game,
        id = g.player,
        f = g.factions[id]!,
        s = g.systems[d.system]!,
        known = scanned(s, id)
      const vessels = g.fleets.filter(v => v.owner === id && (v.science || v.mining))
      const ship = vessels.find(v => v.id === d.ship) ?? vessels.find(v => v.at === d.system) ?? vessels[0]
      const officers = f.leaders.filter(l => l.role === 'Scientist')
      const leader = ship ? commander(g, ship) : undefined
      const add = (kind: 'Mining' | 'Science') => {
        const k = g.nextFleet
        if (d.edit(g => launch(g, d.system, kind))) {
          d.ship = k
          d.refresh()
        }
      }
      const partners = [
        -1,
        ...g.treaties[id]!.flatMap((t, i) => (t === 'Trade' && !g.factions[i]!.extinct ? [i] : [])),
      ]
      if (!partners.includes(buyer)) buyer = -1
      const positions = g.systems.map(v => ({ x: 12 + v.x * 466, y: 14 + v.y * 236 }))
      return html`<section class="instrument" data-panel="expeditions" style="--mark:#95efde;--plate:#15354b">
 <h2>${f.name} · ${g.systems.filter(s => scanned(s, id)).length} / ${g.systems.length} surveyed</h2>
 <svg viewBox="0 0 490 264" style="width:100%;background:#071324;border-radius:8px;flex:none">
 ${g.links.map(([a, b]) => svg`<line x1=${positions[a]!.x} y1=${positions[a]!.y} x2=${positions[b]!.x} y2=${positions[b]!.y} stroke=${a === d.system || b === d.system ? '#d6ad64' : '#284763'}/>`)}
 ${positions.map(
   (
     { x, y },
     i,
   ) => svg`<g style="cursor:pointer" @click=${() => d.select(i)}><title>${g.systems[i]!.name}</title>
 <circle cx=${x} cy=${y} r="10" fill="transparent" stroke=${i === d.system ? '#ffca74' : 'none'}/>
 <circle cx=${x} cy=${y} r=${scanned(g.systems[i]!, id) ? 5 : 3.5} fill=${scanned(g.systems[i]!, id) ? '#72e3d7' : '#0f1f32'} stroke="#82b2ce"/></g>`,
 )}
 </svg>
 ${choose(
   'Target system',
   g.systems.map(v => (scanned(v, id) ? '◆ ' : '◇ ') + v.name),
   d.system,
   i => d.select(i),
 )}
 <div class="row"><button @click=${() => add('Science')}>Place science ship</button><button @click=${() => add('Mining')}>Place mining ship</button><button @click=${() => d.open?.('system')}>Star System</button></div>
 ${
   ship
     ? html`<div class="card">${choose(
         'Vessel',
         vessels.map(v => v.name + ' · ' + g.systems[v.at]!.name),
         vessels.indexOf(ship),
         i => {
           d.ship = vessels[i]!.id
           d.refresh()
         },
       )}
 ${ship.science ? choose('Scientist', ['Unassigned', ...officers.map(l => l.name + ' · ' + l.skill)], leader ? officers.indexOf(leader) + 1 : 0, k => d.edit(g => assignCommand(g, ship.id, k ? f.leaders.indexOf(officers[k - 1]!) : -1))) : null}
 <p>${ship.science && !leader ? 'Survey paused · Assign a scientist' : ship.path.length ? 'En route to ' + g.systems[ship.path.at(-1)!]!.name : ship.science ? (leader ? (ship.explore ? 'Surveying reachable systems' : 'Surveys this star next month') : 'Requires a scientist') : 'Extracts at a mapped site each month'}</p>
 <div class="row"><button ?disabled=${ship.at === d.system || (!!ship.science && !leader)} @click=${() => d.edit(g => directOrder(g, ship.id, d.system))}>Send to ${s.name}</button>
 ${ship.science ? html`<button ?disabled=${!leader || ship.explore} @click=${() => d.edit(g => explore(g, ship.id))}>Auto survey</button>` : null}
 <button @click=${() => d.select(ship.at)}>Locate</button></div></div>`
     : null
 }
 ${
   known
     ? html`<h3>Deposits · ${s.name}</h3>${[-3, ...s.planets.keys()].map(i => {
         const ore = deposit(s, i)!
         const mining = ship?.mining && ship.at === d.system
         const busy = mining && siteOf(g, ship!) === i && !ship!.path.length
         return html`<div class="row"><b>${s.planets[i]?.name ?? 'Asteroid belt'}</b>
 <small>${luxuries[ore.type]} · +${ore.amount + spell(f, 11)}/mo</small>
 <button ?disabled=${!mining || busy} @click=${() => d.edit(g => moveTo(g, ship!.id, d.system, i))}>${busy ? 'Mining' : 'Mine'}</button></div>`
       })}`
     : html`<p>◇ Unmapped · Send a science ship with a scientist to reveal deposits.</p>`
 }
 <h3>Luxury stores · ${delight(f)} varieties</h3><small>+${delight(f)} credits and +${Math.floor(delight(f) / 3)} growth per colony · One of each consumed annually.</small>
 ${choose(
   'Sell one unit to',
   partners.map(k => g.factions[k]?.name ?? 'Local market'),
   partners.indexOf(buyer),
   n => {
     buyer = partners[n]!
     d.refresh()
   },
 )}
 <div class="grid">${stores(f).map((n, i) => html`<div class="card"><b>${luxuries[i]} × ${n}</b><button ?disabled=${!n} @click=${() => d.edit(g => sell(g, id, i, buyer))}>Sell · +${8 + tradition(f, 11) * 3} credits</button></div>`)}</div>
 </section>`
    },
  }
}
