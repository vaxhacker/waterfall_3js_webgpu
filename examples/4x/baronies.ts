import { html } from 'lit'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { token } from '@4xsimulator/sdk/board'
import { face } from '@4xsimulator/sdk/court'
import { dues, grantFief } from '@4xsimulator/sdk/fealty'
import { choose } from '@4xsimulator/sdk/leaders'
import { adult, ensureFamilies, type Title } from '@4xsimulator/sdk/lineage'
import type { Desk, Galaxy } from '@4xsimulator/sdk/model'
import { levy } from '@4xsimulator/sdk/muster'

export interface Charter {
  estate: string // Empty for the entire realm
  person: number // -1 rotates through the court, -2 retains eligible incumbents
  tax: number
  levy: number
}

const terms = [
  ['Revenue', 65, 15],
  ['Service', 15, 65],
  ['Relief', 20, 20],
  ['War footing', 95, 95],
] as const

function holdings(g: Galaxy, id: number) {
  return g.systems.flatMap((s, seat) =>
    s.planets.flatMap((p, world) =>
      p.owner === id ? [{ seat, world, key: seat + '/' + world, name: p.name + ' · ' + s.name }] : [],
    ),
  )
}

function court(g: Galaxy, id: number) {
  return g.archive?.people.flatMap((p, k) => (p.realm === id && adult(g, k) ? [k] : [])) ?? []
}

function musterable(g: Galaxy, seat: number, world: number) {
  const call = levy(g, seat, world)
  const p = g.systems[seat]!.planets[world]!
  const issue = call.issue || (p.troops[p.owner]! + call.force > 1e6 ? 'Garrison full' : '')
  return { soldiers: issue ? 0 : call.force, issue }
}

export function previewEstates(g: Galaxy, id: number, plan: Charter) {
  const a = g.archive
  const crown = a?.titles.find(t => t.realm === id && t.seat < 0)
  if (!a || !crown || !g.factions[id] || g.factions[id].extinct) throw Error('Choose a realm with a crown.')
  const adults = court(g, id)
  const nobles = adults.filter(k => k !== crown.holder)
  const eligible = new Set(adults)
  if (!adults.length || (plan.person !== -1 && plan.person !== -2 && !eligible.has(plan.person)))
    throw Error('Choose a living adult from this court.')
  if (![plan.tax, plan.levy].every(n => Number.isInteger(n) && n >= 0 && n <= 100))
    throw Error('Use tax and levy rates from 0 to 100.')
  const worlds = holdings(g, id).filter(p => plan.estate === '' || plan.estate === p.key)
  if (!worlds.length) throw Error('Choose land held by this realm.')

  // Both dues and the right to muster depend only on the local chain of fealty.
  // Include sibling worlds because the system lord rounds one combined share.
  const registers = new Map<number, Title[]>()
  for (const { seat } of worlds) if (!registers.has(seat)) registers.set(seat, [crown])
  for (const t of a.titles) if (t.realm === id) registers.get(t.seat)?.push(t)
  const local = (titles: Title[]): Galaxy => ({ ...g, archive: { ...a, titles } })
  const retained = (book: Galaxy) => book.archive!.titles.reduce((n, t) => n + dues(book, t), 0)
  let currentCost = 0
  for (const titles of registers.values()) currentCost += retained(local(titles))

  const drift = Math.round((80 - plan.tax - plan.levy) / 20)
  let rotation = 0
  const grants = worlds.map(({ seat, world, name }) => {
    const titles = registers.get(seat)!
    const book = local(titles)
    const lord = titles.find(t => t.seat === seat && t.world === -1) ?? crown
    const index = titles.findIndex(t => t.world === world)
    const old = titles[index]
    const previous = old ?? lord
    let holder = plan.person
    if (holder === -2 && old && eligible.has(old.holder)) holder = old.holder
    if (holder < 0) {
      // Skip the liege where possible, since self-held contracts are suspended.
      const pool = nobles.length ? nobles : adults
      holder = pool[rotation++ % pool.length]!
      if (holder === lord.holder && pool.length > 1) holder = pool[rotation++ % pool.length]!
    }
    const before = musterable(book, seat, world)
    const same = old?.holder === holder
    const loyalty = same ? (old?.oath?.loyalty ?? 70) : 70
    const changed = !same || old?.oath?.tax !== plan.tax || old?.oath?.levy !== plan.levy
    const oath = { tax: plan.tax, levy: plan.levy, loyalty, coffers: old?.oath?.coffers ?? 0 }
    titles[index < 0 ? titles.length : index] = { ...(old ?? crown), seat, world, holder, oath }
    const after = musterable(book, seat, world)
    const direct = lord.holder === holder
    const year = direct ? loyalty : Math.min(100, Math.max(0, loyalty + drift * 12))
    return { seat, world, name, holder, previous, before, after, changed, loyalty, year, direct }
  })
  let proposedCost = 0
  for (const titles of registers.values()) proposedCost += retained(local(titles))
  return {
    grants,
    changes: grants.filter(v => v.changed).length,
    currentCost,
    proposedCost,
    currentLevy: grants.reduce((n, v) => n + v.before.soldiers, 0),
    proposedLevy: grants.reduce((n, v) => n + v.after.soldiers, 0),
    refusals: grants.filter(v => !v.direct && v.year < 25).length,
  }
}

export function signEstates(g: Galaxy, id: number, plan: Charter) {
  const { grants } = previewEstates(g, id, plan)
  for (const v of grants) if (v.changed) grantFief(g, id, v.seat, v.world, v.holder, plan.tax, plan.levy)
}

export function panel(d: Desk, realm: () => number): () => unknown {
  const drafts = new Map<number, Charter>()
  let page = 0
  return () => {
    const g = d.game
    const id = realm()
    const a = g.archive
    if (!a)
      return html`<p>Found the ruling houses before granting estates.</p>
        <button @click=${() => d.edit(ensureFamilies, 'Founded the houses')}>Found houses</button>`
    if (!a.titles.some(t => t.realm === id && t.seat < 0))
      return html`<p>This realm needs a crown to grant estates.</p>`
    const places = holdings(g, id)
    if (!places.length) return html`<p>Settle a world before granting estates.</p>`
    const adults = court(g, id)
    if (!adults.length) return html`<p>No living adults can hold estates in this realm.</p>`
    const plan = drafts.get(id) ?? { estate: '', person: -2, tax: 40, levy: 40 }
    const update = (patch: Partial<Charter>) => {
      drafts.set(id, { ...plan, ...patch })
      page = 0
      d.refresh()
    }
    const place = places.findIndex(v => v.key === plan.estate)
    const choices = [-2, -1, ...adults]
    const person = choices.indexOf(plan.person)
    if ((plan.estate && place < 0) || person < 0)
      return html`<p>The land or recipient is no longer available.</p>
        <button @click=${() => update({ estate: '', person: -2 })}>Review current holdings</button>`
    const result = previewEstates(g, id, plan)
    const { grants, changes } = result
    const count = new Set(grants.map(v => v.holder)).size
    const first = grants[0]!
    const transfers = grants.filter(
      v => v.previous.world >= 0 && v.previous.holder >= 0 && v.previous.holder !== v.holder,
    ).length
    const start = Math.min(page, Math.floor((grants.length - 1) / 4) * 4)
    const move = (n: number) => {
      page = n
      d.refresh()
    }
    return html`
      <div class="portrait-picker">
        ${place < 0 ? token(undefined, -2, 44) : token(g.systems[first.seat]!.planets[first.world], first.world, 44)}
        ${choose('Estates', ['Whole realm · ' + places.length, ...places.map(v => v.name)], place + 1, n =>
          update({ estate: places[n - 1]?.key ?? '' }),
        )}
      </div>
      <div class="portrait-picker">
        ${face(g, first.holder, 44)}
        ${choose(
          'Grant to',
          [
            'Keep eligible lords',
            'Rotate among nobles',
            ...adults.map(k => {
              const p = a.people[k]!
              return p.name + ' · House ' + p.house
            }),
          ],
          person,
          n => update({ person: choices[n]! }),
        )}
      </div>
      ${plan.person === -2 ? html`<small>Divide unassigned estates among adult nobles.</small>` : null}
      <div class="card">
        <h3>Feudal obligations</h3>
        <div class="grid">
          ${numberField('Tax %', plan.tax, 0, 100, 'Share paid to the liege', tax => update({ tax }), true)}
          ${numberField('Levy %', plan.levy, 0, 100, 'Share of troops owed', levy => update({ levy }), true)}
        </div>
        <div class="row">
          ${terms.map(
            ([name, tax, levy]) => html`
            <button aria-pressed=${tax === plan.tax && levy === plan.levy}
              @click=${() => update({ tax, levy })}>${name}</button>`,
          )}
        </div>
      </div>
      <div class="card" style="background:linear-gradient(130deg,#361f38,#132440);border-color:#c496635c">
        <h3>Current → proposed</h3>
        <div class="grid" style="font-variant-numeric:tabular-nums">
          <div><small>Lords keep · cr/mo</small><div><strong>${result.currentCost} → ${result.proposedCost}</strong></div></div>
          <div><small>Troops ready</small><div><strong>${result.currentLevy} → ${result.proposedLevy}</strong></div></div>
        </div>
        <small>Credits cover all lords in affected systems. Troops count only selected worlds.</small>
        <b class=${result.refusals ? 'danger' : ''}>Refusals after a year · ${result.refusals} of ${grants.length}</b>
        <small>Assumes the same holders. Lords below 25 loyalty withhold taxes and troops.</small>
        ${transfers ? html`<small class="danger">Estates changing hands · ${transfers}</small>` : null}
        <button class="primary" ?disabled=${!changes}
          @click=${() => d.edit(next => signEstates(next, id, plan), 'Signed estate charters')}>
          ${changes ? 'Sign ' + changes + (changes === 1 ? ' charter' : ' charters') : 'Terms already signed'}
        </button>
      </div>
      <h3>Land register · ${count} ${count === 1 ? 'holder' : 'holders'}</h3>
      ${grants.slice(start, start + 4).map(v => {
        const from = v.previous
        const previous = a.people[from.holder]?.name ?? 'Vacant'
        return html`<div class="card">
          <b>${v.name}</b>
          <div class="portrait-picker">${face(g, v.holder, 40)}
            <div>
              <small>${previous}${from.oath ? ' · ' + from.oath.tax + '% tax · ' + from.oath.levy + '% levy' : ''}</small>
              <div>→ <strong>${a.people[v.holder]!.name}</strong> · ${v.after.soldiers} ready</div>
            </div>
          </div>
          ${
            v.direct
              ? html`<small>Direct rule suspends these terms.</small>`
              : html`
            <small class=${v.year < 25 ? 'danger' : ''}>Loyalty · ${v.loyalty} at signing → ${v.year} in a year</small>
            <div aria-hidden="true" style="height:5px;border-radius:4px;background:linear-gradient(to right,#ffae952f 25%,#9edaff25 25%);overflow:hidden">
              <div style="height:100%;width:${v.year}%;background:${v.year < 25 ? '#ffb9a7' : 'var(--mark)'}"></div>
            </div>`
          }
          ${v.after.issue ? html`<small>${v.after.issue}</small>` : null}
        </div>`
      })}
      ${
        grants.length > 4
          ? html`<div class="row">
        <button ?disabled=${start === 0} @click=${() => move(start - 4)}>Previous</button>
        <small>${start + 1}–${Math.min(start + 4, grants.length)} of ${grants.length}</small>
        <button ?disabled=${start + 4 >= grants.length} @click=${() => move(start + 4)}>Next</button>
      </div>`
          : null
      }
    `
  }
}
