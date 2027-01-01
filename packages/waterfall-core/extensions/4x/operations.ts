import { commands, contact } from '@4xsimulator/sdk/perspective'
import { colonyPanel, podPanel } from '@4xsimulator/sdk/colony-ui'
import { loadPod } from '@4xsimulator/sdk/colonies'
import { launch, scanned } from '@4xsimulator/sdk/voyages'
import { moveTo } from '@4xsimulator/sdk/muster'
import { html } from 'lit'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import type { Desk, Fleet } from '@4xsimulator/sdk/model'
import { grades, landmarks, climateStatus, facilities, improve } from '@4xsimulator/sdk/works'
import {
  assignCommand,
  commander,
  directOrder,
  explore,
  hull,
  speedLabel,
  siteOf,
  surveyYield,
  travelMonths,
  miningStatus,
  mergeStack,
  resizeStack,
  retireShip,
  route,
  shipCount,
  spawnFleet,
  splitStack,
  strength,
} from '@4xsimulator/sdk/fleet'
import { fleetCost, settlementCost } from '@4xsimulator/sdk/economy'

function choice(label: string, entries: string[], i: number, pick: (i: number) => void) {
  return html`<label>${label}${indexedSelect({ label }, entries, i, pick)}</label>`
}
function systems(d: Desk, label: string) {
  return choice(
    label,
    d.game.systems.map((s, at) => s.name + (contact(d.game, at) ? '' : ' · Uncharted')),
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
       ${p.owner < 0 ? podPanel(d) : null}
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
          .filter(v => v.system)
          .map(item => {
            const built = s.works?.find(w => w.kind === item.kind)
            const source = landmarks.findIndex(v => v.work === item.kind)
            const effect =
              source > 0
                ? '+' +
                  2 * grades(s)[source]! +
                  ' ' +
                  landmarks[source]!.resource +
                  (item.credits ? ' · +' + item.credits + ' mana' : '')
                : item.defence
                  ? '+' + item.defence + ' defence per friendly colony'
                  : item.science
                    ? '+' + item.science + ' science'
                    : item.ore
                      ? '+' + item.ore + ' ore'
                      : item.credits
                        ? '+' + item.credits + ' mana'
                        : 'Life support'
            return html`<div class="card">
            <div class="row"><strong>${item.kind}</strong>
              <button aria-label=${(built ? 'Remove ' : 'Install ') + item.kind} ?disabled=${!built && f.extinct}
                @click=${() => d.edit(g => improve(g, d.system, undefined, item.kind, !!built, builder))}>${built ? 'Remove' : 'Install'}</button>
            </div>
            ${built ? html`<small>${g.factions[built.owner]!.name}</small>` : null}
            <p>${effect} · −${item.cost} mana / month</p>
          </div>`
          })}
      </section>`
    },
  }
}
function miningPanel(d: Desk, ship: Fleet) {
  const g = d.game,
    s = g.systems[ship.at]!
  if (ship.path.length) return html`<p>Mining resumes after arrival and deposit selection.</p>`
  if (!scanned(s, ship.owner))
    return html`<p>Send a science ship with a scientist to ${s.name} to map its deposits.</p>`
  const sites = [-3, ...s.planets.keys()]
  const labels = sites.map(
    site => (s.planets[site]?.name ?? 'Asteroid belt') + ' · ' + miningStatus(g, ship, site),
  )
  const current = sites.indexOf(siteOf(g, ship))
  return choice('Mining site', ['Idle', ...labels], current + 1, i => {
    d.edit(g => moveTo(g, ship.id, ship.at, i ? sites[i - 1]! : -1))
  })
}

function starships(d: Desk): DesktopApp {
  return {
    id: 'starships',
    title: 'Starships',
    icon: 'onward',
    width: 440,
    description: 'Assign officers, split fleets, survey systems and mine luxury deposits.',
    view: () => {
      const g = d.game,
        player = g.factions[g.player]!
      const choices = g.fleets.filter(v => commands(g, v.owner))
      const fleet =
        choices.find(v => v.id === d.ship) ??
        g.fleets.find(v => v.owner === g.player && v.at === d.system) ??
        g.fleets.find(v => v.owner === g.player) ??
        choices[0]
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
        const officers = f.leaders.filter(
          l => l.role === role && (l.person === undefined || l.person !== f.airship?.passenger),
        )
        const peers = g.fleets.filter(
          v =>
            !v.science &&
            !v.mining &&
            v.at === fleet.at &&
            v.owner === fleet.owner &&
            v.id !== id &&
            siteOf(g, v) === siteOf(g, fleet),
        )
        const cost = fleetCost(f, fleet.power)
        const pod = settlementCost(f)
        const port = g.systems[fleet.at]!.planets.some(p => p.owner === fleet.owner)
        const path = route(g, fleet.at, d.system)
        const end = g.systems[fleet.path.at(-1) ?? -1]
        const remaining = travelMonths(f, fleet.path.length, fleet.passage)
        const eta = path && travelMonths(f, path.length, path[0] === fleet.path[0] ? fleet.passage : 0)
        return html`
          ${choice(
            'Active formation',
            choices.map(v => v.name + ' · ' + g.factions[v.owner]!.name + ' · ' + g.systems[v.at]!.name),
            choices.indexOf(fleet),
            i => select(choices[i]!.id),
          )}
          <div class="card">
            <div class="row"><strong>${fleet.mining ? 'Mining ship' : science ? 'Science ship' : shipCount(fleet) + ' ships · ' + strength(g, fleet) + ' strength'}</strong>
            <button @click=${() => {
              select(id)
              d.select(fleet.at)
            }}>Locate</button></div>
            <p>${g.systems[fleet.at]!.name} ${science && !leader ? ' · Survey paused' : end ? ' → ' + end.name + ' · ' + remaining + ' mo left' : fleet.explore ? ' · Exploring' : ' · Holding'}</p>
            <small>${fleet.power} hull · ${speedLabel(f)} · −${cost.credits} mana, −${cost.ore} ore / month</small>
            ${
              fleet.mining
                ? miningPanel(d, fleet)
                : html`
            ${choice(role, ['Unassigned', ...officers.map(l => l.name + ' · Skill ' + l.skill + (l.command !== undefined && l !== leader ? ' · Reassign from ' + g.fleets.find(v => v.id === l.command)?.name : ''))], leader ? officers.indexOf(leader) + 1 : 0, i => d.edit(draft => assignCommand(draft, id, i ? f.leaders.indexOf(officers[i - 1]!) : -1)))}
            ${science ? html`<p>${leader ? 'First survey earns ' + surveyYield(f, leader.skill) + ' science and 15 XP.' : 'Assign a scientist to move or survey.'}</p>` : html`<small>A general adds 5% of base firepower per skill level.</small>`}
            ${!officers.length ? html`<small>No ${role.toLowerCase()} available. Recruit one in Academy.</small>` : null}
            `
            }
            <div class="row">
              <button class="primary" ?disabled=${!path?.length || (science && !leader)} @click=${() => d.edit(g => directOrder(g, id, d.system))}>Send to ${g.systems[d.system]!.name}</button>
              ${science ? html`<button ?disabled=${!leader || fleet.explore} @click=${() => d.edit(g => explore(g, id))}>Auto survey</button>` : null}
              <button ?disabled=${!end && !fleet.explore} @click=${() => d.edit(g => directOrder(g, id, fleet.at))}>Hold</button>
            </div>
            <small>${path ? (path.length ? eta + ' mo · ' + path.map(i => g.systems[i]!.name).join(' → ') : 'Choose a different destination above.') : 'No route via open lanes.'}</small>
          </div>
          ${
            science || fleet.mining
              ? null
              : html`<div class="card">
            <h3>Fleet stack</h3>
            <p>${fleet.pods ?? 0} colony pods · ${fleet.marines ?? 0} troops aboard</p>
            <button ?disabled=${!port || (fleet.pods ?? 0) >= 99} @click=${() => d.edit(g => loadPod(g, id))}>Load colony pod</button>
            <small>${!port ? 'Load pods at a friendly colony.' : (fleet.pods ?? 0) >= 99 ? 'Pod hold full.' : '12 settlers · ' + pod.credits + ' mana · ' + pod.ore + ' ore per pod'}</small>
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
