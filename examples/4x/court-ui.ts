import { councilBrief } from '@4xsimulator/sdk/council-ui'
import { html, svg } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { date, type Desk, type Faction } from '@4xsimulator/sdk/model'
import { face } from '@4xsimulator/sdk/court'
import { choose } from '@4xsimulator/sdk/leaders'
import { adult } from '@4xsimulator/sdk/lineage'
import { route } from '@4xsimulator/sdk/fleet'
import {
  ministries,
  vocations,
  seats,
  appointMinister,
  minister,
  bonus,
  capital,
  moveCapital,
} from '@4xsimulator/sdk/domains'
import { stormRisk, purposes, embarkTour, contests, favored } from '@4xsimulator/sdk/voyages'

export function shield(f: Faction, size = 38) {
  return svg`<svg width=${size} height=${size * 1.16} viewBox="0 0 50 58" aria-hidden="true" style="flex:none">
<path stroke="#f5d593" stroke-width="2" fill=${f.color} d="M3 5Q15 8 25 2Q35 8 47 5V27Q46 44 25 55Q4 44 3 27Z"/>
<path fill="#06102988" d="M6 9L44 36L38 43L6 20ZM25 5L25 52Q45 39 44 26V9Z"/>
<text text-anchor="middle" x="25" y="36" fill="white" stroke="#141427" stroke-width="2.5" paint-order="stroke" font-size="26">${Array.from(f.emblem)[0]}</text></svg>`
}
export function courtJourneys(d: Desk): DesktopApp[] {
  const offices = ['mana / colony', 'science / colony', 'troops per levy', '% fleet power']
  let traveler = -1,
    destination = '',
    guard = 2,
    purpose = 0,
    contest = 0
  const visitPerson = (k: number) => {
    d.realm = d.game.archive!.people[k]!.realm
    d.person = k
    d.open?.('family')
  }
  const header = () => {
    const g = d.game,
      id = d.realm !== undefined && g.factions[d.realm] ? d.realm : g.player,
      f = g.factions[id]!
    const c = capital(g, id)
    const worlds = g.systems.flatMap((s, i) =>
      s.planets.flatMap((p, j) =>
        p.owner < 0 ? [] : [{ i, j, p, key: i + '/' + j, label: p.name + ' · ' + s.name }],
      ),
    )
    const own = worlds.filter(w => w.p.owner === id)
    const top = html`<div class="portrait-picker">${shield(f, 46)}${choose(
      'Realm',
      g.factions.map(v => v.name),
      id,
      k => {
        d.realm = k
        d.person = -1
        traveler = -1
        destination = ''
        d.refresh()
      },
    )}</div>
 ${
   c
     ? choose(
         'Capital planet',
         own.map(w => w.label),
         own.findIndex(w => w.i === c[0] && w.j === c[1]),
         k => d.edit(g => moveCapital(g, own[k]!.i, own[k]!.j)),
       )
     : html`<p>Settle a world to establish a capital.</p>`
 }
 <div class="row">${[
   ['council', 'Council'],
   ['diplomacy', 'Diplomacy'],
   ['wars', 'Wars'],
   ['feudal', 'Feudalism'],
   ['travel', 'Court Travel'],
   ['tournaments', 'Space Tournaments'],
 ].map(([app, label]) => html`<button @click=${() => d.open?.(app!)}>${label}</button>`)}</div>`
    return { g, id, f, c, top, worlds }
  }
  const council: DesktopApp = {
    id: 'council',
    title: 'Council',
    icon: 'layers',
    width: 452,
    description: 'Seat leaders, set the capital and inspect council bonuses.',
    view() {
      const { g, id, f, top } = header()
      const choices = f.leaders.filter(l => l.person !== undefined)
      return html`<section class="instrument" data-panel="council" style="--mark:#ffd098;--plate:#352439">${top}
 ${councilBrief(g, id)}
 <small>A leader can hold one seat. Specialists earn double the skill rate.</small>
 ${ministries.map((m, i) => {
   const l = minister(f, i)
   return html`<div class="card"><div class="portrait-picker">${l && g.archive ? face(g, l.person!, 54) : shield(f)}<div><h2>${m}</h2>
 <strong>+${bonus(f, i) * (i === 3 ? 3 : 1)} ${offices[i]}</strong>
 <p>Specialty · ${vocations[i]}</p></div></div>
 ${choose(m, ['Vacant', ...choices.map(q => q.name + ' · ' + q.role + ' ' + q.skill)], 1 + choices.findIndex(q => q.person === seats(f)[i]), k => d.edit(g => appointMinister(g, id, i, choices[k - 1]?.person ?? -1)))}
 ${l ? html`<button @click=${() => visitPerson(l.person!)}>House of ${l.name}</button>` : null}</div>`
 })}</section>`
    },
  }
  const travel = (games: boolean): DesktopApp => ({
    id: games ? 'tournaments' : 'travel',
    title: games ? 'Space Tournaments' : 'Court Travel',
    icon: games ? 'star' : 'swap',
    width: 486,
    description: games
      ? 'Send champions to three contests, host a tournament or review past standings.'
      : 'Visit other courts by starpath, meet nobles and make pilgrimages.',
    view() {
      const { g, id, f, c, top, worlds } = header()
      const a = g.archive,
        v = f.visits
      const adults = a?.people.flatMap((q, k) => (q.realm === id && adult(g, k) ? [k] : [])) ?? []
      const k = adults.includes(traveler) ? traveler : adults[0]
      const target =
        worlds.find(w => w.key === destination) ??
        worlds.find(w => w.i === (games ? c?.[0] : d.system) && w.j === (games ? c?.[1] : d.planet)) ??
        worlds[0]
      const path = target && c ? route(g, c[0], target.i) : undefined
      const show = (k: number) =>
        html`<button @click=${() => visitPerson(k)}>${face(g, k, 30)} ${a!.people[k]!.name}</button>`
      const trip = games ? 1 : purpose
      return html`<section class="instrument" data-panel=${games ? 'tournaments' : 'travel'} style="--mark:#ffd899;--plate:#3b2239">${top}
 ${
   games
     ? html`<div class="card" style="background:linear-gradient(120deg,#36172d,#221e45);border-color:#ad8548"><h2>✦ Grand circuit · ${f.laurels ?? 0} wins</h2>
 <small>Host at home or travel to another court. Local nobles and visiting champions compete in three rounds. The winner earns 30 renown.</small></div>`
     : null
 }
 ${
   a && v
     ? html`<div class="card"><h2>${v.purpose === 1 ? contests[v.contest ?? 0] : purposes[v.purpose]} · ${g.systems[v.system]!.planets[v.planet]?.name}</h2>
 ${show(v.traveler)}<p>${v.returning ? 'Returning home' : 'Outbound'} · ${[v.at, ...v.legs].map(i => g.systems[i]!.name).join(' → ')}</p>
 <small>${v.guard} escorts · ${Math.max(1, v.legs.length)} months remaining on this leg</small></div>`
     : a && c && k !== undefined && target
       ? html`
 <div class="portrait-picker">${face(g, k, 58)}
 ${choose(
   games ? 'Champion' : 'Traveler',
   adults.map(i => a.people[i]!.name + ' · ' + a.people[i]!.health + ' HP'),
   adults.indexOf(k),
   n => {
     traveler = adults[n]!
     d.refresh()
   },
 )}</div>
 ${
   games
     ? choose('Contest', contests, contest, n => {
         contest = n
         d.refresh()
       })
     : choose('Purpose', purposes, purpose, n => {
         purpose = n
         if (n === 1) d.open?.('tournaments')
         d.refresh()
       })
 }
 ${trip === 1 ? html`<small>${favored[contest]}s have an advantage. Health and skill affect all three rounds. ${contest === 0 ? 'A fall may cost 5 health.' : ''}</small>` : html`<small>Meet a host and gain ${trip === 2 ? '20 lore' : '12 renown'} on arrival.</small>`}
 ${choose(
   'Host planet',
   worlds.map(w => w.label + ' · ' + g.factions[w.p.owner]!.name),
   worlds.indexOf(target),
   n => {
     destination = worlds[n]!.key
     d.refresh()
   },
 )}
 <div class="card"><b>${path ? [c[0], ...path].map(i => g.systems[i]!.name).join(' → ') : 'No connecting starpath'}</b>
 ${numberField('Escort', guard, 0, 8, 'Escort size', v => {
   guard = v
   d.refresh()
 })}
 <small>${Math.max(1, path?.length ?? 0)} months each way · ${stormRisk(f, guard)}% storm risk per crossing · ${(trip === 1 ? 40 : 10) + 3 * guard} mana</small>
 <button ?disabled=${!path} @click=${() => d.edit(g => embarkTour(g, id, k, target.i, target.j, trip, guard, contest))}>${games ? (target.p.owner === id ? 'Host tournament' : 'Enter tournament') : 'Depart'}</button></div>`
       : html`<p>A living adult and a capital are required.</p>`
 }
 ${
   games
     ? html`<h3>Hall of champions</h3>${
         f.games?.map(
           (
             result,
             i,
           ) => html`<details class="card" ?open=${!i}><summary>${date(result.turn)} · ${result.venue} · ${contests[result.contest]}</summary>
 ${result.standings.map((r, i) => html`<div class="row"><b>${i === 0 ? '♛' : i + 1}</b>${show(r.person)}<small>${r.points} pts</small></div>`)}</details>`,
         ) ?? html`<small>Advance time to resolve a scheduled contest.</small>`
       }`
     : null
 }
 <h3>Court acquaintances</h3><div class="row">${f.contacts?.map(show) ?? 'No meetings recorded'}</div>
 </section>`
    },
  })
  return [council, travel(false), travel(true)]
}
