import { commands } from '@4xsimulator/sdk/perspective'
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
  speedLabel,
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
      return html`<section class="instrument" data-panel=${id}>
        ${systems(d, 'Work site')}
        ${
          system
            ? null
            : choice(
                'World',
                s.planets.map(v => v.name + ' · ' + v.climate),
                d.planet,
                k => d.select(d.system, k),
              )
        }
        ${system ? null : html`<strong>${climateStatus(p, f, s)}</strong><small>Native or temperate climates allow settlement. Habitats enable colonies on hostile worlds. Existing colonies survive removal.</small>`}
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
                @click=${() => d.edit(g => improve(g, d.system, system ? undefined : d.planet, item.kind, !!built, builder))}>${built ? 'Remove' : 'Install'}</button>
            </div>
            ${built ? html`<small>${g.factions[built.owner]!.name}</small>` : null}
            <p>${effect} · −${item.cost} mana / month</p>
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
        const officers = f.leaders.filter(l => l.role === role)
        const peers = g.fleets.filter(
          v => !v.science && v.at === fleet.at && v.owner === fleet.owner && v.id !== id,
        )
        const cost = fleetCost(f, fleet.power)
        const path = route(g, fleet.at, d.system)
        const end = g.systems[fleet.path.at(-1) ?? -1]
        return html`
          ${choice(
            'Active formation',
            choices.map(v => v.name + ' · ' + g.factions[v.owner]!.name + ' · ' + g.systems[v.at]!.name),
            choices.indexOf(fleet),
            i => select(choices[i]!.id),
          )}
          <div class="card">
            <div class="row"><strong>${science ? 'Science ship' : shipCount(fleet) + ' ships · ' + strength(g, fleet) + ' strength'}</strong>
            <button @click=${() => {
              select(id)
              d.select(fleet.at)
            }}>Locate</button></div>
            <p>${g.systems[fleet.at]!.name} ${end ? ' → ' + end.name + ' · ' + fleet.path.length + ' jumps' : fleet.explore ? ' · Exploring' : ' · Holding'}</p>
            <small>${fleet.power} hull · ${speedLabel(f)} · −${cost.credits} mana, −${cost.ore} ore / month</small>
            ${choice(role, ['Unassigned', ...officers.map(l => l.name + ' · Skill ' + l.skill + (l.command !== undefined && l !== leader ? ' · Reassign from ' + g.fleets.find(v => v.id === l.command)?.name : ''))], leader ? officers.indexOf(leader) + 1 : 0, i => d.edit(draft => assignCommand(draft, id, i ? f.leaders.indexOf(officers[i - 1]!) : -1)))}
            ${science ? html`<p>${leader ? 'First survey earns ' + (8 + leader.skill * 3) + ' science and 15 XP.' : 'Assign a scientist to move or survey.'}</p>` : html`<small>A general adds 5% of base firepower per skill level.</small>`}
            ${!officers.length ? html`<button @click=${() => d.open?.('academy')}>Recruit in Academy</button>` : null}
            <div class="row">
              <button class="primary" ?disabled=${!path?.length || (science && !leader)} @click=${() => d.edit(g => directOrder(g, id, d.system))}>Send to ${g.systems[d.system]!.name}</button>
              ${science ? html`<button ?disabled=${!leader || fleet.explore} @click=${() => d.edit(g => explore(g, id))}>Auto survey</button>` : null}
              <button ?disabled=${!end && !fleet.explore} @click=${() => d.edit(g => directOrder(g, id, fleet.at))}>Hold</button>
            </div>
            <small>${path ? (path.length ? 'Route · ' + path.map(i => g.systems[i]!.name).join(' → ') : 'Choose a different destination above.') : 'No route via open lanes.'}</small>
          </div>
          ${
            science
              ? null
              : html`<div class="card">
            <h3>Fleet stack</h3>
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
