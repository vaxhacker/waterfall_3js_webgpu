import { html, nothing, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { face } from '@4xsimulator/sdk/court'
import { opinion } from '@4xsimulator/sdk/diet'
import { buttons, figures, signed, track } from '@4xsimulator/sdk/finance-ui'
import { speedLabel } from '@4xsimulator/sdk/fleet'
import { choose, text } from '@4xsimulator/sdk/leaders'
import { adult, marriageTie, years } from '@4xsimulator/sdk/lineage'
import { date, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import { sovereign } from '@4xsimulator/sdk/privileges'
import { empire } from '@4xsimulator/sdk/society-ui'
import {
  answers,
  audience,
  buildPacket,
  decide,
  depart,
  envoys,
  journey,
  port,
  recall,
  type Airship,
} from '@4xsimulator/sdk/airships'

const months = (n: number) => n + (n === 1 ? ' month' : ' months')
const crossings = [1, 3, 6, 12]

function engraving(livery: string) {
  return html`<svg viewBox="0 0 460 172" width="100%" role="img" aria-label="An interstellar packet with a ribbed silk envelope, a gilt sun crest and a suspended galleon">
    <defs>
      <radialGradient id="packet-sky" cx="34%" cy="22%" r="74%">
        <stop stop-color="#275566"/><stop offset="1" stop-color="#081525"/>
      </radialGradient>
      <linearGradient id="packet-silk" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#a76539"/><stop offset=".17" stop-color="#fff1bc"/>
        <stop offset=".48" stop-color="#daa958"/><stop offset=".77" stop-color="#965432"/>
        <stop offset="1" stop-color="#421f28"/>
      </linearGradient>
      <pattern id="packet-hatch" width="4" height="4" patternUnits="userSpaceOnUse">
        <path d="M0 4 4 0" stroke="#4e2524" stroke-width=".8"/>
      </pattern>
    </defs>
    <rect width="460" height="172" rx="9" fill="url(#packet-sky)"/>
    <g fill="none" stroke="#debc79" stroke-width=".8">
      <path d="M20 6H440Q440 20 454 20V152Q440 152 440 166H20Q20 152 6 152V20Q20 20 20 6Z"/>
      <path d="M10 29V10H29M431 10H450V29M10 143V162H29M431 162H450V143"/>
      <g opacity=".34">
        <circle cx="234" cy="80" r="72"/><circle cx="234" cy="80" r="77" stroke-dasharray="1 4"/>
        <path d="M15 133Q246 -41 445 52M28 45Q207 192 443 102" stroke-dasharray="5 3"/>
      </g>
    </g>
    ${Array.from({ length: 75 }, (_, i) => svg`<circle fill="#fff3cd" cx=${16 + ((i * 103) % 428)} cy=${13 + ((i * i * 31) % 143)} r=${i % 4 === 1 ? 1 : 0.5}/>`)}
    ${[
      [54, 49],
      [342, 24],
      [118, 137],
      [292, 144],
      [423, 133],
    ].map(
      ([x, y]) => svg`
      <path transform="translate(${x} ${y})" fill="#f8e5ab" d="M0 -8 1.5 -1.5 6 0 1.5 1.5 0 8 -1.5 1.5 -6 0 -1.5 -1.5Z"/>`,
    )}
    <g transform="translate(396 53) rotate(-23)" stroke="#a9dfd6">
      <circle r="18" fill="#16465c"/>
      <path d="M-6 -17Q27 -2 -3 18A18 18 0 0 0 -6 -17Z" fill="#98c8ba"/>
      <ellipse rx="36" ry="5" fill="none"/><path d="M-34 2Q0 14 34 2" fill="none"/>
    </g>
    <g transform="rotate(-3 230 86)" stroke-linejoin="round">
      <g stroke="#e3bd75" fill=${livery}>
        <path d="M143 72Q113 44 78 30L94 67 65 77 95 80 78 110Q113 109 143 72Z"/>
        <path d="M70 76H125L84 37M126 77 84 106M94 67 133 75 95 80" fill="none"/>
        <path d="M130 85 189 132 180 98 216 133 236 99 266 133 303 96 272 137M155 97 168 127M333 90 298 129" fill="none"/>
        <path d="M352 74H390L379 71V77L390 74" stroke-width="2"/>
      </g>
      <path d="M103 74C125 16 314 3 361 61L374 74 361 87C314 140 125 125 103 74Z" fill="url(#packet-silk)" stroke="#ffdf97" stroke-width="2"/>
      <path d="M104 74Q235 126 373 74C333 140 128 126 104 74Z" fill="url(#packet-hatch)"/>
      <g fill="none" stroke="#603425" stroke-width="1">
        <path d="M104 74C150 32 327 31 373 74M104 74C175 51 331 51 373 74M104 74C186 115 330 113 373 74M104 74C160 131 329 131 373 74"/>
        ${[148, 177, 207, 237, 267, 297, 327].map(x => {
          const y = 29 + (237 - x) ** 2 / 540
          const offset = (x - 237) * 0.29
          return svg`<path d="M${x} ${y}q${offset} ${74 - y} 0 ${(74 - y) * 2}"/>`
        })}
      </g>
      <g stroke="#ffdd8d" stroke-width="1.5" fill="#153649">
        <path d="M104 74Q230 58 374 74Q230 95 104 74Z"/>
        <path d="M163 39Q131 74 163 108L175 111Q143 74 175 36ZM305 34Q335 74 305 112L318 108Q348 74 318 39Z"/>
        <circle cx="238" cy="74" r="25"/>
        ${Array.from({ length: 16 }, (_, i) => svg`<path transform="translate(238 74) rotate(${22.5 * i})" fill="#f6cf77" stroke="none" d="M-3 -9 0 ${i % 2 ? -20 : -24} 3 -9Z"/>`)}
        <circle cx="238" cy="74" r="11" fill=${livery}/>
        <path d="M238 65 241 74 238 83 235 74Z" fill="#fff4c6"/>
        <path d="M162 124H187V132H280L299 124 293 139Q259 158 183 145Z"/>
        <path d="M157 125 175 117 192 125ZM185 141H278M278 131 309 122" fill=${livery}/>
        ${Array.from({ length: 11 }, (_, i) => svg`<circle cx=${193 + i * 8} cy="137" r="1.7" fill="#ffe8a6"/>`)}
      </g>
      <path d="M171 119V102M137 134H173" stroke="#e4c471"/>
      <path d="M170 102Q159 99 143 106L153 109 144 115Q163 108 170 112Z" fill=${livery} stroke="#ffe9a7"/>
      <ellipse cx="145" cy="134" rx="3" ry="12" transform="rotate(22 145 134)" fill="none" stroke="#91e5de" stroke-width="2"/>
    </g>
  </svg>`
}

function miniature(g: Galaxy, person: number, title: string) {
  const p = g.archive!.people[person]
  if (!p) return html`<small>${title}</small>`
  const f = g.factions[p.realm]!
  const role = f.leaders.find(l => l.person === person)?.role
  return html`<div class="kin">
    <div style="padding:3px;border:1px solid #d7b87599;border-radius:36px 36px 10px 10px;background:linear-gradient(#d7b87533,#241324);overflow:hidden">
      <div style="border-radius:30px 30px 7px 7px;overflow:hidden">${face(g, person, 58)}</div>
    </div>
    <span><small>${title}</small><b>${p.name}</b>
      <small>${person === sovereign(g, p.realm) ? 'Sovereign' : (role ?? p.house)} · Age ${years(g, p)}</small>
    </span>
  </div>`
}

function foreignCourts(g: Galaxy) {
  return g.factions.flatMap((f, i) => (i === g.player || f.extinct || port(g, i) < 0 ? [] : [i]))
}

function courtPicker(d: Desk, courts: number[], selected: number, select: (id: number) => void) {
  const g = d.game
  return choose(
    'Foreign court',
    courts.map(i => g.factions[i]!.name + ' · ' + g.treaties[g.player]![i]),
    courts.indexOf(selected),
    n => {
      select(courts[n]!)
      d.refresh()
    },
  )
}

function passage(g: Galaxy, ship: Airship, showEnvoy: boolean) {
  const next = ship.path[0]
  const remaining = ship.path.length * ship.months - ship.elapsed
  const destination = ship.path.at(-1)
  return html`<div class="card">
    <div class="ticker"><h3>${ship.stage} · ${g.systems[ship.at]!.name}</h3><small>${date(g.turn)}</small></div>
    ${
      ship.passenger < 0
        ? html`<p>The crew sails home in mourning.</p>`
        : showEnvoy
          ? miniature(g, ship.passenger, 'Envoy to ' + g.factions[ship.host]!.name)
          : html`<b>${ship.name}</b>`
    }
    ${
      ship.stage === 'Audience'
        ? html`<p>The court awaits your reply in Diplomatic Audiences. The airship will stay until you answer or recall it.</p>`
        : next === undefined || destination === undefined
          ? html`<p>Passage is closed. The crew checks for a new route each month.</p>`
          : html`
          <div class="ticker"><b>Next · ${g.systems[next]!.name}</b><small>${ship.elapsed} of ${months(ship.months)}</small></div>
          <div style="color:var(--mark)">${track(ship.elapsed, ship.months)}</div>
          <strong>${months(remaining)} to ${g.systems[destination]!.name} · ${date(g.turn + remaining)}</strong>
          ${
            ship.path.length > 1
              ? html`<details><summary>${ship.path.length} lanes left</summary>
            <p>${ship.path.map(s => g.systems[s]!.name).join(' → ')}</p></details>`
              : nothing
          }`
    }
  </div>`
}

function outfitting(d: Desk, name: string, rename: (value: string) => void) {
  const g = d.game,
    i = g.player,
    f = g.factions[i]!
  const yard = port(g, i)
  const reason =
    yard < 0
      ? 'Claim a planet to establish a home port.'
      : f.credits < 50 || f.ore < 20
        ? 'The shipyard needs 50 mana and 20 ore to begin work.'
        : ''
  return html`<div class="card">
    <div class="ticker"><h3>Royal shipyard</h3><small>${g.systems[yard]?.name ?? 'No port'}</small></div>
    <p>Commission one interstellar airship to carry your sovereign or a free officer to a foreign court.</p>
    ${text('Airship name', name, rename)}
    <small>Available · ${f.credits} mana · ${f.ore} ore</small>
    <button class="primary" ?disabled=${!!reason} @click=${() => d.edit(v => buildPacket(v, i, name))}>Build airship · 50 mana + 20 ore</button>
    ${reason ? html`<p class="danger">${reason}</p>` : nothing}
  </div>`
}

function voyageApp(d: Desk): DesktopApp {
  let name = 'The Gilded Meridian',
    destination = -1,
    passenger = -1
  function sail(ship: Airship) {
    const g = d.game,
      i = g.player,
      f = g.factions[i]!
    const courts = foreignCourts(g),
      people = envoys(g, i)
    const host = courts.includes(destination) ? destination : courts[0]
    const envoy = people.includes(passenger) ? passenger : people[0]
    if (host === undefined) return html`<p>A foreign realm needs a port to receive your embassy.</p>`
    if (envoy === undefined)
      return html`<p>No envoy is free. An adult ruler or officer must be free of fleet command.</p>`
    const { path, fare, eta, months: duration, dest } = journey(g, i, host)
    const ruler = sovereign(g, i) === envoy
    const waived = ruler && g.archive!.people[envoy]!.virtues?.includes(5)
    const reason = !path
      ? 'No open lanes connect these ports.'
      : f.credits < fare
        ? 'Your treasury cannot cover provisions.'
        : ''
    return html`<div class="card">
      <div class="ticker"><h3>Docked · ${g.systems[ship.at]!.name}</h3><small>${f.credits} mana</small></div>
      ${courtPicker(d, courts, host, id => {
        destination = id
      })}
      ${choose(
        'Envoy',
        people.map(k => g.archive!.people[k]!.name),
        people.indexOf(envoy),
        n => {
          passenger = people[n]!
          d.refresh()
        },
      )}
      ${miniature(g, envoy, 'Embassy to ' + g.systems[dest]!.name)}
      ${waived ? html`<strong>Silver Tongue waives the treaty gift.</strong>` : nothing}
      <p>While abroad, the envoy grants no leadership, ministry or court bonuses.</p>
      ${
        path
          ? html`<div class="ticker"><strong>${eta ? months(eta) + ' outward' : 'Already at port'}</strong><small>Arrival · ${date(g.turn + eta)}</small></div>
        ${path.length ? html`<small>${path.length} × ${months(duration)} · ${path.map(k => g.systems[k]!.name).join(' → ')}</small>` : nothing}
        <button class="primary" ?disabled=${!!reason}
          @click=${() => d.edit(v => depart(v, i, host, envoy))}>Launch embassy · ${fare} mana</button>`
          : nothing
      }
      ${reason ? html`<p class="danger">${reason}</p>` : nothing}
    </div>`
  }
  return {
    id: 'voyages',
    title: 'Aether Voyages',
    icon: 'onward',
    width: 486,
    description: 'Build an airship, dispatch an envoy, recall a mission and set fleet crossing times.',
    view: () => {
      const g = d.game,
        i = g.player,
        f = g.factions[i]!,
        ship = f.airship
      return html`<section class="instrument finance" data-panel="voyages" style="--plate:#173941;--mark:#ffda93">
        ${empire(d)}
        <div class="stack">
          ${guard([f.color], () => engraving(f.color))}
          <div class="ticker"><h2 style="font-family:Georgia,serif;margin:0">${ship?.name ?? 'The aether packet'}</h2><small>${f.name}</small></div>
        </div>
        ${
          f.extinct
            ? html`<p>Restore the realm to fit out a fleet.</p>`
            : html`
          ${
            !g.archive
              ? html`<p>This campaign has no court archive to supply envoys.</p>`
              : !ship
                ? outfitting(d, name, value => {
                    name = value
                    d.refresh()
                  })
                : ship.stage === 'Docked'
                  ? sail(ship)
                  : html`${passage(g, ship, true)}${ship.stage !== 'Returning' ? html`<button @click=${() => d.edit(v => recall(v, i))}>Recall embassy to ${g.systems[ship.home]!.name}</button>` : nothing}`
          }
          <div class="card">
            <div class="ticker"><h3>Fleet crossing</h3><small>${speedLabel(f)}</small></div>
            <p>Set the base months per lane. Faster drives shorten the crossing. At one month fleets use their full jump range.</p>
            ${buttons(
              d,
              'Fleet crossing in months',
              crossings.map(n => n + ' mo'),
              crossings.indexOf(f.crossing ?? 1),
              n =>
                d.edit(v => {
                  v.factions[i]!.crossing = crossings[n]!
                }, 'Set fleet crossing to ' + months(crossings[n]!)),
            )}
            <small>Fleets change pace immediately. New airship voyages take ${months(journey(g, i, i).months)} per lane${f.charters?.includes(5) ? ' with the Royal Packet charter' : ''}.</small>
          </div>
        `
        }
      </section>`
    },
  }
}

function charts(g: Galaxy, host: number) {
  let receive = 0,
    give = 0
  for (const s of g.systems) {
    const ours = s.surveyed.includes(g.player),
      theirs = s.surveyed.includes(host)
    if (ours && !theirs) give++
    if (theirs && !ours) receive++
  }
  return receive || give
    ? `Receive ${receive} new ${receive === 1 ? 'survey' : 'surveys'} and give ${give}.`
    : 'The courts hold identical charts.'
}

function reception(g: Galaxy, host: number, envoy: number, title = 'Envoy') {
  const ruler = sovereign(g, host)
  const meeting = ruler >= 0 && envoy >= 0 ? opinion(g, ruler, envoy) : undefined
  const recent = g.archive!.people[ruler]?.memories?.filter(
    m => answers.some(answer => answer === m.reason) && g.archive!.people[m.of]?.realm === g.player,
  )
  return html`<div class="card" style="border-top:2px solid ${g.factions[host]!.color}">
    <div class="ticker"><h3>${g.factions[host]!.name}</h3><small>${g.treaties[g.player]![host]}${marriageTie(g, g.player, host) ? ' · Marriage tie' : ''}</small></div>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,175px),1fr));gap:8px">
      ${miniature(g, ruler, ruler < 0 ? 'The regent' : 'Host')}
      ${miniature(g, envoy, envoy < 0 ? 'No envoy available' : title)}
    </div>
    ${
      meeting
        ? html`<details>
      <summary>Host’s opinion · ${signed(meeting.value)} · ${meeting.bond}</summary>
      <p>${meeting.parts.map(([label, n]) => label + ' ' + signed(n)).join(' · ') || 'No ties yet.'}</p>
    </details>`
        : nothing
    }
    ${
      recent?.length
        ? html`<details><summary>Past audiences · ${recent.length}</summary>
      ${recent.map(m => html`<p>${date(m.turn)} · ${g.archive!.people[m.of]!.name} · ${m.reason} · ${signed(m.change)}</p>`)}
    </details>`
        : nothing
    }
  </div>`
}

function hearing(d: Desk, ship: Airship) {
  const g = d.game,
    i = g.player,
    f = g.factions[i]!
  if (!adult(g, ship.passenger) || g.factions[ship.host]!.extinct)
    return html`<p>The audience has been cancelled. The crew will set out for home next month.</p>`
  const { speaker, guest, host, price, war, kin } = audience(g, i)
  const limit =
    f.credits < price
      ? 'The treasury needs ' + (price - f.credits) + ' more mana.'
      : host.credits + price > 1e9
        ? 'The receiving treasury is full.'
        : ''
  const treaty = war
    ? 'End the war and sign for peace.'
    : g.treaties[i]![ship.host] === 'Trade'
      ? 'Renew the trade pact.'
      : 'Sign a trade pact.'
  const waived = sovereign(g, i) === ship.passenger && guest.virtues?.includes(5)
  const terms = waived ? 'Silver Tongue waives the tribute.' : kin ? 'Marriage ties lower the tribute.' : ''
  const hasRuler = sovereign(g, ship.host) >= 0
  const options = [
    [treaty + ' ' + terms, limit, '+18'],
    [charts(g, ship.host), war ? 'End the war before exchanging charts.' : '', '+12'],
    ['Leave relations unchanged and take your leave.', '', '−15'],
  ] as const
  return html`
    <div class="ticker"><h3>Audience · ${g.systems[ship.at]!.name}</h3><small>${date(g.turn)}</small></div>
    ${reception(g, ship.host, ship.passenger)}
    <div class="card">
      <b style="font:italic 18px/1.3 Georgia,serif">${speaker} receives ${guest.name}.</b>
      <p>${
        war
          ? 'The chart room is under guard. Shall we sign for peace?'
          : kin
            ? 'Our houses are joined. What pledge will you bring before our kin?'
            : 'The guilds ask for trade. The astronomers ask for charts. What is your answer?'
      }</p>
      <div class="ticker"><strong>${f.credits} mana available</strong><small>Each reply sends the embassy home.</small></div>
      ${answers.map((answer, n) => {
        const [effect, blocked, change] = options[n]!
        return html`<div class="stack statement">
          <div class="ticker"><p>${effect}</p>
            ${hasRuler ? html`<small>Opinion · Host ${change} · Envoy ${n === 2 ? '−10' : '+10'}</small>` : nothing}
          </div>
          <button class=${n === 0 ? 'primary' : ''} ?disabled=${!!blocked}
            @click=${() => d.edit(v => decide(v, i, n), answer + ' · ' + host.name)}>${answer}${n === 0 ? ' · ' + price + ' mana' : ''}</button>
          ${blocked ? html`<p class="danger">${blocked}</p>` : nothing}
        </div>`
      })}
    </div>`
}

function audienceApp(d: Desk): DesktopApp {
  let selected = -1,
    guest = -1
  function preview(g: Galaxy) {
    const i = g.player,
      courts = foreignCourts(g),
      people = envoys(g, i)
    const host = courts.includes(selected) ? selected : courts[0]
    const envoy = people.includes(guest) ? guest : (people[0] ?? -1)
    if (host === undefined) return html`<p>No foreign court has a port to receive an embassy.</p>`
    const trip = journey(g, i, host)
    const war = g.treaties[i]![host] === 'War'
    return html`
      <div class="card">
        <h3>Letters of introduction</h3>
        <p>Compare the welcome awaiting each envoy. Aether Voyages handles commissioning and departure. The host will ask for your reply here on arrival.</p>
        ${courtPicker(d, courts, host, id => {
          selected = id
        })}
        ${
          people.length
            ? choose(
                'Potential envoy',
                people.map(k => g.archive!.people[k]!.name),
                people.indexOf(envoy),
                n => {
                  guest = people[n]!
                  d.refresh()
                },
              )
            : nothing
        }
      </div>
      ${reception(g, host, envoy, 'Candidate')}
      ${trip.path ? figures(['Months outward', trip.eta], ['Fare in mana', trip.fare]) : html`<p>No open passage to this court.</p>`}
      <div class="card"><h3>Terms of audience</h3>
        <p>${war ? 'Tribute buys peace. War prevents an exchange of charts.' : 'Tribute secures trade. You can also exchange charts.'}</p>
        <p>${charts(g, host)}</p>
        <small>Kinship and the host’s opinion affect tribute. A sovereign with Silver Tongue can travel in person to waive it.</small>
      </div>`
  }
  return {
    id: 'audiences',
    title: 'Diplomatic Audiences',
    icon: 'swap',
    width: 486,
    description: 'Compare foreign courts, negotiate peace or trade, share star charts or decline a pact.',
    view: () => {
      const g = d.game,
        f = g.factions[g.player]!,
        ship = f.airship
      return html`<section class="instrument finance" data-panel="audiences" style="--plate:#44233b;--mark:#ffda93">
        ${empire(d)}
        ${
          f.extinct
            ? html`<p>Restore this realm to petition a foreign court.</p>`
            : !g.archive
              ? html`<p>This campaign has no diplomatic court archive.</p>`
              : !ship || ship.stage === 'Docked'
                ? preview(g)
                : ship.stage === 'Audience'
                  ? hearing(d, ship)
                  : html`${passage(g, ship, false)}
            ${ship.passenger >= 0 ? reception(g, ship.host, ship.passenger) : nothing}
            <p>${ship.stage === 'Returning' ? 'The embassy is on its way home.' : 'The host will hear your petition on arrival.'}</p>`
        }
      </section>`
    },
  }
}

export function embassyApps(d: Desk): DesktopApp[] {
  return [voyageApp(d), audienceApp(d)]
}
