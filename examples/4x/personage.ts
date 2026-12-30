import { html, nothing, type TemplateResult } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { face } from '@4xsimulator/sdk/court'
import {
  appoint,
  doctrine,
  elements,
  feast,
  ministries,
  ministry,
  opinion,
  ruler,
} from '@4xsimulator/sdk/diet'
import { buttons, signed } from '@4xsimulator/sdk/finance-ui'
import { choose } from '@4xsimulator/sdk/leaders'
import { adult, children, ensureFamilies, living, spouse, years } from '@4xsimulator/sdk/lineage'
import { date, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import { virtues } from '@4xsimulator/sdk/privileges'
import { empire } from '@4xsimulator/sdk/society-ui'

function nameOf(g: Galaxy, id: number) {
  return g.archive!.people[id]!.name
}

function picker(d: Desk, label: string, ids: number[], active: number, set: (id: number) => void) {
  const g = d.game
  return choose(
    label,
    ids.map(id => {
      const p = g.archive!.people[id]!
      return [p.name, living(p) ? years(g, p) : '†', elements[doctrine(g, id)]![1]].join(' · ')
    }),
    ids.indexOf(active),
    index => {
      set(ids[index]!)
      d.refresh()
    },
  )
}

function seal(index: number) {
  const [symbol, name, , , color] = elements[index]!
  return html`<svg width="56" height="56" viewBox="0 0 60 60" role="img" aria-label=${name} style="color:${color}">
    <g stroke="currentColor" fill="none">
      <circle cx="30" cy="30" r="25" stroke-dasharray="1 3" stroke-width="3"/>
      <circle cx="30" cy="30" r="21" fill="currentColor" fill-opacity=".08"/>
      <path d="M30 1l3 6-3 5-3-5ZM30 48l3 5-3 6-3-6ZM1 30l6-3 5 3-5 3ZM48 30l5-3 6 3-6 3Z" fill="currentColor"/>
    </g>
    <text x="30" y="37" fill="currentColor" text-anchor="middle" font-size="21" font-family="serif">${symbol}</text>
  </svg>`
}

function bond(g: Galaxy, who: number, of: number) {
  const { value, bond: tie, parts } = opinion(g, who, of)
  const color = value < 0 ? '#ffb399' : '#8df3ce'
  const reasons = new Map<string, number>()
  for (const [why, points] of parts) reasons.set(why, (reasons.get(why) ?? 0) + points)
  return html`<div class="stack statement">
    <div class="ticker">
      <b>${nameOf(g, who)} → ${nameOf(g, of)}</b>
      <b style="color:${color}">${tie} · ${signed(value)}</b>
    </div>
    <span class="track" aria-hidden="true" style="background:linear-gradient(90deg,#a3c6f21c 49.5%,#c3d3e3 49.5% 50.5%,#a3c6f21c 50.5%)">
      <i style="margin-left:${50 + Math.min(0, value) / 2}%;width:${Math.abs(value) / 2}%;color:${color}"></i>
    </span>
    <small>${[...reasons].map(([why, change]) => why + ' ' + signed(change)).join(' · ')}</small>
  </div>`
}

function characterSheet(d: Desk) {
  let subject = -1,
    peer = -1
  return (g: Galaxy, locals: number[], lord: number) => {
    const a = g.archive!
    const people = locals.slice().sort((i, j) => Number(living(a.people[j]!)) - Number(living(a.people[i]!)))
    // A title can pass to a member of a foreign house.
    if (lord >= 0 && !people.includes(lord)) people.unshift(lord)
    const id = people.includes(subject) ? subject : lord >= 0 ? lord : people[0]!
    const p = a.people[id]!
    const f = g.factions[p.realm]!
    const leader = f.leaders.find(l => l.person === id)
    const post = ministries[f.ministers?.indexOf(id) ?? -1]
    const offices = [
      ...a.titles.filter(t => t.holder === id).map(t => t.name),
      ...a.faiths.filter(c => c.head === id).map(c => c.office),
      post?.[0],
      leader?.role,
    ].filter(Boolean)
    const element = doctrine(g, id)
    const [, metal, creed, aim, color] = elements[element]!
    const partner = spouse(a, id)
    const kin = [
      ['Spouse', partner < 0 ? [] : [partner]],
      ['Parents', p.parents],
      ['Adoptive parents', p.adopted],
      ['Children', children(a, id)],
    ] as const
    const memories = p.memories ?? []
    const peers = [
      ...new Set([lord, ...memories.map(m => m.of), ...kin.flatMap(([, ids]) => ids), ...people]),
    ].filter(k => k >= 0 && k !== id)
    const other = peers.includes(peer) ? peer : peers[0]

    return html`
      ${picker(d, 'Character', people, id, k => {
        subject = k
        peer = -1
      })}
      <div class="card" style="border-color:${color}66;background:radial-gradient(ellipse at 0% 15%,${color}24,#080f2077 80%)">
        <div class="portrait-picker">
          ${face(g, id, 76)}
          <div class="stack" style="min-width:0">
            <h3>House ${p.house}${p.realm !== g.player ? ' · ' + f.name : ''}</h3>
            <h2 style="font-family:Georgia,serif;margin:0">${p.name}</h2>
            <b>${offices.join(' · ') || 'Courtier'}</b>
            <small>Age ${years(g, p)} · ${p.died !== null ? 'Died ' + date(p.died) : (p.ill ? 'Ill · ' : '') + p.health + ' health'}${f.airship?.passenger === id ? ' · Away by airship' : ''}</small>
          </div>
        </div>
        <p>${a.faiths[p.faith]!.name}${leader ? ' · ' + leader.trait + ' · Skill ' + leader.skill : ''}</p>
        ${p.virtues?.length ? html`<p>${p.virtues.map(k => virtues[k]![0]).join(' · ')}</p>` : nothing}
        ${kin.map(([label, ids]) => (ids.length ? html`<p><strong>${label}</strong> · ${ids.map(k => nameOf(g, k)).join(', ')}</p>` : nothing))}
      </div>
      <div class="card">
        <div class="portrait-picker">
          ${seal(element)}
          ${choose(
            'Personal element',
            elements.map(([symbol, name, belief]) => symbol + ' · ' + name + ' · ' + belief),
            element,
            k => {
              d.edit(
                v => {
                  v.archive!.people[id]!.element = k
                },
                p.name + ' chose ' + elements[k]![1],
              )
            },
          )}
        </div>
        <p><b style="color:${color}">${creed}</b> · ${aim}</p>
        <small>Another follower of ${metal} earns +16 opinion. Its opposite, ${elements[element ^ 1]![1]}, brings −18.</small>
      </div>
      ${
        other === undefined
          ? nothing
          : html`<div class="card">
        <h3>Relationships</h3>
        <div class="portrait-picker">
          ${face(g, other)}
          ${picker(d, 'Opinion of', peers, other, k => {
            peer = k
          })}
        </div>
        ${bond(g, id, other)}
        ${bond(g, other, id)}
        <small>Opinion runs from −100 to +100. Each person keeps the last 16 memories.</small>
      </div>`
      }
      <div class="card">
        <h3>Memories · ${memories.length}</h3>
        ${
          memories.length
            ? memories.map(
                m => html`<div class="ticker statement">
          <div><b>${m.reason}</b><br/><small>${date(m.turn)} · ${a.people[m.of]!.name}</small></div>
          <b class=${m.change < 0 ? 'loss' : 'gain'}>${signed(m.change)}</b>
        </div>`,
              )
            : html`<p>No appointments or feasts remembered.</p>`
        }
      </div>`
  }
}

// A quill, sword, armillary sphere and pair of dividers mark the vacant offices.
function officeSeal(index: number) {
  const emblem = [
    'M8 33 28 11M12 29Q10 10 34 6L30 16 24 17 27 19Q23 26 12 29ZM18 33H33',
    'M12 27 14 20 32 6 29 15 16 28ZM7 20 21 34M14 27 7 34M5 32 9 36',
    'M21 33V26M14 35H28M11 30 31 7M5 24Q3 19 19 15T37 14Q39 18 23 23T5 24ZM11 18a10 10 0 1 0 20 0 10 10 0 1 0-20 0',
    'M9 34 19 12H23L33 34 21 18ZM5 22Q21 35 37 22M18 9a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
  ]
  return html`<svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
    <g stroke="#e8c884" fill="none" stroke-linejoin="round" stroke-linecap="round">
      <circle cx="21" cy="21" r="20" stroke-opacity=".5" fill="#e8c884" fill-opacity=".07"/>
      <path d=${emblem[index]} stroke-width="1.5"/>
    </g>
  </svg>`
}

function ministryRoll(d: Desk) {
  let post = 0,
    selection = -1
  return (g: Galaxy, locals: number[], lord: number) => {
    const i = g.player,
      f = g.factions[i]!
    if (f.extinct) return html`<p>Restore this empire to appoint ministers.</p>`
    const current = f.ministers?.[post] ?? -1
    const [office] = ministries[post]!
    const eligible = locals.filter(id => adult(g, id) && !f.ministers?.includes(id))
    const candidate = eligible.includes(selection)
      ? selection
      : (eligible.find(id => id !== lord) ?? eligible[0])
    const install = (id: number) =>
      d.edit(
        v => appoint(v, i, post, id),
        id < 0 ? office + ' dismissed' : nameOf(g, id) + ' appointed ' + office,
      )
    return html`
      <div class="ticker">
        <h3>Council of state</h3>
        <small>${ministries.filter((_, k) => ministry(f, k)).length} of ${ministries.length} serving</small>
      </div>
      <div class="grid" role="group" aria-label="Ministry">
        ${ministries.map(([name, effect], k) => {
          const id = f.ministers?.[k] ?? -1
          return html`<button aria-pressed=${post === k} @click=${() => {
            post = k
            d.refresh()
          }} style="display:grid;grid-template-columns:minmax(0,1fr);justify-items:center;white-space:normal">
            ${id >= 0 ? face(g, id, 35) : officeSeal(k)}
            <b>${name}</b>
            <small>${effect}</small>
            <small>${id >= 0 ? nameOf(g, id) + (ministry(f, k) ? '' : ' · Away') : 'Vacant'}</small>
          </button>`
        })}
      </div>
      <div class="card">
        <h3>${office}</h3>
        ${
          current < 0
            ? html`<p>The office is vacant. Its benefit starts when the minister is at court.</p>`
            : html`
          <div class="portrait-picker">
            ${face(g, current, 48)}
            <div>
              <b>${nameOf(g, current)}</b>
              <p>${elements[doctrine(g, current)]![1]} · ${ministry(f, post) ? 'Serving at court' : 'On an airship · benefit suspended'}</p>
            </div>
          </div>
          ${
            lord >= 0 && lord !== current
              ? html`
            ${bond(g, current, lord)}
            <p>Dismissal or replacement leaves a −24 memory of the ruler.</p>`
              : nothing
          }
          <button class="danger" @click=${() => install(-1)}>Dismiss ${office}</button>`
        }
      </div>
      <div class="card">
        <h3>Letters of appointment</h3>
        ${
          candidate === undefined
            ? html`<p>No free adults remain. A minister must leave one office before taking another.</p>`
            : html`
          <div class="portrait-picker">
            ${face(g, candidate, 48)}
            ${picker(d, 'Candidate', eligible, candidate, k => {
              selection = k
            })}
          </div>
          ${
            lord >= 0 && lord !== candidate
              ? html`
            ${bond(g, candidate, lord)}
            <p>Granting the office leaves a +20 memory of the ruler.</p>`
              : nothing
          }
          ${candidate === f.airship?.passenger ? html`<p class="danger">The benefit waits until this passenger returns.</p>` : nothing}
          <button class="primary" @click=${() => install(candidate)}>
            ${current >= 0 ? 'Replace' : 'Appoint'} ${office}
          </button>`
        }
        <small>One post per adult. Each element represented on the council gains 10 approval.</small>
      </div>`
  }
}

function banquet(d: Desk) {
  let invite = -1,
    action = 0
  return (g: Galaxy, locals: number[], lord: number) => {
    const i = g.player,
      f = g.factions[i]!
    if (f.extinct) return html`<p>Restore this empire to hold court.</p>`
    if (!adult(g, lord)) return html`<p>An adult ruler must preside over the high table.</p>`
    if (lord === f.airship?.passenger)
      return html`<p>${nameOf(g, lord)} must return by airship before hosting a feast.</p>`
    const guests = locals.filter(id => id !== lord && id !== f.airship?.passenger && adult(g, id))
    const guest = guests.includes(invite) ? invite : guests[0]
    if (guest === undefined)
      return html`<p>The ruler needs another adult present at court to hold a feast.</p>`
    const other = f.ministers?.find(k => k >= 0 && k !== guest && k !== lord)
    const guestName = nameOf(g, guest)
    const hostName = nameOf(g, lord)
    const next = (f.lastFeast ?? -3) + 3
    const ready = g.turn >= next && f.credits >= 12
    const memory = (who: string, of: string, change: number) => html`
      <div class="ticker">
        <span>${who}’s opinion of ${of}</span>
        <b class=${change > 0 ? 'gain' : 'loss'}>${signed(change)}</b>
      </div>`
    return html`
      <div class="ticker"><h3>${date(g.turn)} · The high table</h3><strong>${f.credits.toLocaleString('en-US')} mana</strong></div>
      ${picker(d, 'Guest', guests, guest, id => {
        invite = id
      })}
      <div class="card" style="background:radial-gradient(ellipse at center,#643a4459,#0a1225 86%);border-color:#e5ba7240">
        <div style="display:grid;grid-template-columns:minmax(0,1fr) 50px minmax(0,1fr);align-items:center;text-align:center">
          <div class="stack" style="justify-items:center">${face(g, lord, 54)}<b>${hostName}</b><small>Host</small></div>
          <svg width="50" height="70" viewBox="0 0 50 70" aria-hidden="true">
            <g stroke="#ffcf7a" fill="none">
              <path d="M9 21h32Q39 41 25 42Q11 41 9 21Z" fill="#923853"/>
              <path d="M10 26h30M25 42v15M15 59l10-4 10 4Z" stroke-width="2"/>
              <ellipse cx="25" cy="31" rx="24" ry="5" transform="rotate(-21 25 31)"/>
              <path d="M25 2l2 7 6 2-6 2-2 6-2-6-6-2 6-2Z" fill="#ffdb94"/>
            </g>
          </svg>
          <div class="stack" style="justify-items:center">${face(g, guest, 54)}<b>${guestName}</b><small>Guest</small></div>
        </div>
        ${bond(g, guest, lord)}
        ${bond(g, lord, guest)}
      </div>
      <div class="card">
        <h3>Order of ceremony</h3>
        ${buttons(d, 'Ceremony', ['Seat of honour', 'Share the table', 'Public humiliation'], action, k => {
          action = k
        })}
        <small>Memories this feast will leave</small>
        ${memory(guestName, hostName, action === 0 ? 24 : action === 1 ? 10 : -28)}
        ${
          action === 1
            ? memory(hostName, guestName, 10)
            : other === undefined
              ? nothing
              : memory(nameOf(g, other), hostName, action === 0 ? -8 : 10)
        }
        <button class="primary" ?disabled=${!ready}
          @click=${() => d.edit(v => feast(v, i, guest, action), 'Held a feast with ' + guestName)}>Hold feast · 12 mana</button>
        <small>Allow three months between banquets.${f.lastFeast === undefined ? '' : ' Last feast · ' + date(f.lastFeast)}</small>
        ${next > g.turn ? html`<strong>Next feast · ${date(next)}</strong>` : nothing}
        ${f.credits < 12 ? html`<p class="danger">The treasury needs ${12 - f.credits} more mana.</p>` : nothing}
      </div>`
  }
}

export function personalApps(d: Desk): DesktopApp[] {
  function app(
    id: string,
    title: string,
    icon: DesktopApp['icon'],
    description: string,
    plate: string,
    body: (g: Galaxy, locals: number[], lord: number) => TemplateResult,
  ): DesktopApp {
    return {
      id,
      title,
      icon,
      description,
      width: 462,
      view() {
        const g = d.game
        const locals = g.archive?.people.flatMap((p, k) => (p.realm === g.player ? [k] : []))
        return html`<section class="instrument finance" data-panel=${id} style="--plate:${plate};--mark:#ffda94">
          ${empire(d)}
          ${
            !locals
              ? html`<p>This galaxy predates family records.</p>
            <button @click=${() => d.edit(ensureFamilies, 'Founded the houses')}>Found houses</button>`
              : !locals.length
                ? html`<p>No courtiers are recorded for this empire.</p>`
                : body(g, locals, ruler(g, g.player))
          }
        </section>`
      },
    }
  }
  return [
    app(
      'character',
      'Character',
      'star',
      'Inspect family, opinions and memories. Choose a personal element.',
      '#302344',
      characterSheet(d),
    ),
    app(
      'ministries',
      'Ministries',
      'layers',
      'Appoint and dismiss ministers of state.',
      '#243743',
      ministryRoll(d),
    ),
    app(
      'feasts',
      'Court Feasts',
      'clock',
      'Invite a guest to the high table and shape court friendships and rivalries.',
      '#492638',
      banquet(d),
    ),
  ]
}
