import { colonyPanel, podPanel } from '@4xsimulator/sdk/colony-ui'
import { loadPod } from '@4xsimulator/sdk/colonies'
import { launch } from '@4xsimulator/sdk/voyages'
import { html } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { Desk } from '@4xsimulator/sdk/model'
import { grades, landmarks, climateStatus, facilities, improve } from '@4xsimulator/sdk/works'
import {
  assignCommand,
  commander,
  directOrder,
  explore,
  hull,
  jumps,
  mergeStack,
  resizeStack,
  retireShip,
  route,
  shipCount,
  spawnFleet,
  splitStack,
  strength,
} from '@4xsimulator/sdk/fleet'
import { fleetCost } from '@4xsimulator/sdk/economy'

function choice(label: string, entries: string[], i: number, pick: (i: number) => void) {
  return html`<label>${label}${indexedSelect({ label }, entries, i, pick)}</label>`
}
function systems(d: Desk, label: string) {
  return choice(
    label,
    d.game.systems.map(s => s.name),
    d.system,
    i => d.select(i),
  )
}
function worksApp(d: Desk, system: boolean): DesktopApp {
  const id = system ? 'system-works' : 'planet-works'
  return {
    id,
    title: system ? 'System Works' : 'Planet Works',
    icon: system ? 'star' : 'layers',
    width: 405,
    description: system
      ? 'Manage orbital facilities and regional defences.'
      : 'Improve planets with habitats, mines, markets, labs and fortresses.',
    view: () => {
      const g = d.game,
        s = g.systems[d.system]!,
        p = s.planets[d.planet]!,
        site = system ? s : p,
        builder = d.realm !== undefined && g.factions[d.realm] ? d.realm : g.player,
        f = g.factions[builder]!
      if (!system)
        return html`<section class="instrument" data-panel=${id}>
       ${systems(d, 'Work site')}${choice(
         'World',
         s.planets.map(v => v.name + ' · ' + v.climate),
         d.planet,
         k => d.select(d.system, k),
       )}
       <strong>${climateStatus(p, g.factions[p.owner] ?? g.factions[g.player], s)}</strong>
       ${p.owner < 0 ? podPanel(d) : html`<button @click=${() => d.inspect(d.planet)}>Enter orbit</button>`}
       ${colonyPanel(d)}
       </section>`
      return html`<section class="instrument" data-panel=${id}>
        ${systems(d, 'Work site')}
        ${choice(
          'Builder',
          g.factions.map(v => v.name),
          builder,
          i => {
            d.realm = i
            d.person = -1
            d.titleIndex = 0
            d.refresh()
          },
        )}
        <small>Place instantly. The named empire receives production and pays monthly upkeep, even on unclaimed worlds.</small>
        ${facilities
          .filter(v => v.system === system)
          .map(item => {
            const built = site.works?.find(w => w.kind === item.kind)
            const source = landmarks.findIndex(v => v.work === item.kind)
            const effect =
              source > 0
                ? '+' +
                  2 * grades(s)[source]! +
                  ' ' +
                  landmarks[source]!.resource +
                  (item.credits ? ' · +' + item.credits + ' credits' : '')
                : item.defence
                  ? '+' + item.defence + ' defence per friendly colony'
                  : item.science
                    ? '+' + item.science + ' science'
                    : item.ore
                      ? '+' + item.ore + ' ore'
                      : item.credits
                        ? '+' + item.credits + ' credits'
                        : 'Life support'
            return html`<div class="card">
            <div class="row"><strong>${item.kind}</strong>
              <button aria-label=${(built ? 'Remove ' : 'Install ') + item.kind} ?disabled=${!built && f.extinct}
                @click=${() => d.edit(g => improve(g, d.system, system ? undefined : d.planet, item.kind, !!built, builder))}>${built ? 'Remove' : 'Install'}</button>
            </div>
            ${built ? html`<small>${g.factions[built.owner]!.name}</small>` : null}
            <p>${effect} · −${item.cost} credits / month</p>
          </div>`
          })}
        <button @click=${() => d.open?.('economy')}>Monthly economy</button>
      </section>`
    },
  }
}
function starships(d: Desk): DesktopApp {
  return {
    id: 'starships',
    title: 'Starships',
    icon: 'onward',
    width: 440,
    description: 'Place a fleet or science ship. Assign leaders, split stacks and explore along jump lanes.',
    view: () => {
      const g = d.game,
        player = g.factions[g.player]!
      const fleet =
        g.fleets.find(v => v.id === d.ship) ??
        g.fleets.find(v => v.owner === g.player && v.at === d.system) ??
        g.fleets.find(v => v.owner === g.player) ??
        g.fleets[0]
      const select = (id: number) => {
        d.ship = id
        d.refresh()
      }
      const add = (science: boolean) => {
        const id = g.nextFleet
        if (
          d.edit(g =>
            spawnFleet(
              g,
              d.system,
              (science ? 'Surveyor ' : 'Task force ') + id,
              science ? hull : 3 * hull,
              science,
            ),
          )
        )
          select(id)
      }
      const panel = () => {
        if (!fleet) return html`<p>Place a ship at any star.</p>`
        const f = g.factions[fleet.owner]!,
          id = fleet.id,
          science = fleet.science
        const role = science ? 'Scientist' : 'General'
        const leader = commander(g, fleet)
        const officers = f.leaders.filter(l => l.role === role)
        const peers = g.fleets.filter(
          v => !v.science && !v.mining && v.at === fleet.at && v.owner === fleet.owner && v.id !== id,
        )
        const cost = fleetCost(f, fleet.power)
        const path = route(g, fleet.at, d.system)
        const end = g.systems[fleet.path.at(-1) ?? -1]
        return html`
          ${choice(
            'Active formation',
            g.fleets.map(v => v.name + ' · ' + g.factions[v.owner]!.name + ' · ' + g.systems[v.at]!.name),
            g.fleets.indexOf(fleet),
            i => select(g.fleets[i]!.id),
          )}
          <div class="card">
            <div class="row"><strong>${fleet.mining ? 'Mining ship' : science ? 'Science ship' : shipCount(fleet) + ' ships · ' + strength(g, fleet) + ' strength'}</strong>
            <button @click=${() => {
              select(id)
              d.select(fleet.at)
            }}>Locate</button></div>
            <p>${g.systems[fleet.at]!.name} ${science && !leader ? ' · Survey paused · Assign a scientist' : end ? ' → ' + end.name + ' · ' + fleet.path.length + ' jumps' : fleet.explore ? ' · Exploring' : ' · Holding'}</p>
            <small>${fleet.power} hull · ${jumps(f)} jumps / month · −${cost.credits} credits, −${cost.ore} ore / month</small>
            ${
              fleet.mining
                ? html`<button @click=${() => d.open?.('expeditions')}>Choose a deposit</button>`
                : html`
            ${choice(role, ['Unassigned', ...officers.map(l => l.name + ' · Skill ' + l.skill + (l.command !== undefined && l !== leader ? ' · Reassign from ' + g.fleets.find(v => v.id === l.command)?.name : ''))], leader ? officers.indexOf(leader) + 1 : 0, i => d.edit(draft => assignCommand(draft, id, i ? f.leaders.indexOf(officers[i - 1]!) : -1)))}
            ${science ? html`<p>${leader ? 'First survey earns ' + (8 + leader.skill * 3) + ' science and 15 XP.' : 'Assign a scientist to move or survey.'}</p>` : html`<small>A general adds 5% of base firepower per skill level.</small>`}
            ${!officers.length ? html`<button @click=${() => d.open?.('academy')}>Recruit in Academy</button>` : null}
            `
            }
            <div class="row">
              <button class="primary" ?disabled=${!path?.length || (science && !leader)} @click=${() => d.edit(g => directOrder(g, id, d.system))}>Send to ${g.systems[d.system]!.name}</button>
              ${science ? html`<button ?disabled=${!leader || fleet.explore} @click=${() => d.edit(g => explore(g, id))}>Auto survey</button>` : null}
              <button ?disabled=${!end && !fleet.explore} @click=${() => d.edit(g => directOrder(g, id, fleet.at))}>Hold</button>
            </div>
            <small>${path ? (path.length ? 'Route · ' + path.map(i => g.systems[i]!.name).join(' → ') : 'Choose a different destination above.') : 'No route via open lanes.'}</small>
          </div>
          ${
            science || fleet.mining
              ? null
              : html`<div class="card">
            <h3>Fleet stack</h3>
            <p>${fleet.pods ?? 0} colony pods · ${fleet.marines ?? 0} troops aboard</p>
            <div class="row"><button @click=${() => d.edit(g => loadPod(g, id))}>Load colony pod</button>
            <button @click=${() => {
              d.ship = id
              d.select(fleet.at)
              d.open?.('system')
            }}>Open local system</button></div>
            <p>${Math.floor(fleet.power / hull)} full ships${fleet.power % hull ? ' · One damaged ship at ' + (fleet.power % hull) + '/' + hull + ' hull' : ''}</p>
            <div class="row">
              <button ?disabled=${fleet.power > 9999 - hull} @click=${() => d.edit(g => resizeStack(g, id, 1))}>Add ship</button>
              <button ?disabled=${fleet.power <= hull} @click=${() => d.edit(g => resizeStack(g, id, -1))}>Remove ship</button>
              <button ?disabled=${fleet.power <= hull} @click=${() => d.edit(g => splitStack(g, id))}>Split fleet</button>
            </div>
            ${peers.map(v => html`<button @click=${() => d.edit(g => mergeStack(g, id, v.id))}>Merge in ${v.name} · ${shipCount(v)}</button>`)}
          </div>`
          }
          <button @click=${() => d.edit(g => retireShip(g, id))}>Retire ${fleet.name}</button>`
      }
      return html`<section class="instrument" data-panel="starships" style="overflow-wrap:anywhere">
        ${systems(d, 'Destination or placement')}
        <div class="row">
          <button ?disabled=${player.extinct} @click=${() => add(true)}>Place science ship</button>
          <button ?disabled=${player.extinct} @click=${() => add(false)}>Place fleet</button>
          <button ?disabled=${player.extinct} @click=${() => {
            const id = g.nextFleet
            if (d.edit(g => launch(g, d.system, 'Mining'))) select(id)
          }}>Place mining ship</button>
          <button @click=${() => d.open?.('expeditions')}>Surveys & mining</button>
        </div>
        <small>${player.name} · Free placement. Orders advance on the simulation clock.</small>
        ${panel()}
      </section>`
    },
  }
}
export function operations(d: Desk) {
  return [starships(d), worksApp(d, false), worksApp(d, true)]
}
