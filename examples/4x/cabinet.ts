import { html } from 'lit'
import { shield } from '@4xsimulator/sdk/court-ui'
import { appointMinister, bonus, minister, ministries, seats, vocations } from '@4xsimulator/sdk/domains'
import { choose, portrait } from '@4xsimulator/sdk/leaders'
import { ensureFamilies } from '@4xsimulator/sdk/lineage'
import type { Desk, Faction, Galaxy } from '@4xsimulator/sdk/model'

export const priorities = ['Balanced', 'Credits', 'Science', 'Levies', 'Fleet power', 'Youngest'] as const
type Priority = (typeof priorities)[number]
const units = [' credits / colony', ' science / colony', ' troops / base levy', '% fleet power']
const colors = ['#ffda91', '#91e5ff', '#ffab95', '#c8b3ff']

// A legacy save gets the same person IDs during preview and the eventual edit.
function court(g: Galaxy) {
  if (g.archive) return g
  const copy = structuredClone(g)
  ensureFamilies(copy)
  return copy
}

function candidates(g: Galaxy, id: number) {
  return g.factions[id]!.leaders.flatMap(l => {
    const person = l.person
    if (person === undefined) return []
    const p = g.archive?.people[person]
    return p?.realm === id && p.died === null ? [{ ...l, person, house: p.house }] : []
  })
}

interface Plan {
  ids: number[]
  rank: number[]
}

function outranks(a: number[], b: number[]) {
  for (const [i, value] of a.entries()) if (value !== b[i]) return value > b[i]!
  return false
}

/** Keep one best assignment for each of the 16 possible sets of filled seats.
 * Descending masks keep a candidate from taking a second seat in the same pass. */
export function draftCouncil(game: Galaxy, id: number, priority: Priority = 'Balanced', house = '') {
  const g = court(game)
  const f = g.factions[id]
  if (!f || f.extinct) throw Error('Choose an active realm.')
  const roster = candidates(g, id)
  if (house && !roster.some(l => l.house === house))
    throw Error('Choose a house with a leader in this realm.')
  const current = seats(f)
  const plans = new Array<Plan | undefined>(1 << ministries.length)
  let best: Plan = { ids: ministries.map(() => -1), rank: [0, 0, 0, 0, 0, 0] }
  plans[0] = best
  for (const l of roster) {
    const ranks = ministries.map((_, i) => {
      const ids = current.slice()
      ids[i] = l.person
      const points = bonus({ ...f, ministers: ids }, i)
      const focus = priority === 'Youngest' ? 201 - l.age : priority === priorities[i + 1] ? points : 0
      return [
        Number(!!house && l.house === house),
        focus,
        points,
        Number(l.role === vocations[i]),
        Number(current[i] === l.person),
        l.skill,
      ]
    })
    for (let mask = plans.length - 1; mask >= 0; mask--) {
      const previous = plans[mask]
      if (!previous) continue
      for (const [i, values] of ranks.entries()) {
        const next = mask | (1 << i)
        if (next === mask) continue
        const rank = values.map((v, k) => previous.rank[k]! + v)
        if (plans[next] && !outranks(rank, plans[next]!.rank)) continue
        const ids = previous.ids.slice()
        ids[i] = l.person
        plans[next] = { ids, rank }
        if (outranks(rank, best.rank)) best = plans[next]!
      }
    }
  }
  return best.ids
}

export function changeSeat(ids: readonly number[], seat: number, person: number) {
  const next = ids.slice()
  const old = ids.indexOf(person)
  if (person !== -1 && old >= 0) next[old] = ids[seat]!
  next[seat] = person
  return next
}

export function seatCouncil(g: Galaxy, id: number, ids: readonly number[]) {
  const f = g.factions[id]
  if (!f || f.extinct) throw Error('Choose an active realm.')
  const available = new Set(candidates(court(g), id).map(l => l.person))
  if (
    ids.length !== ministries.length ||
    ministries.some((_, i) => ids[i] !== -1 && !available.delete(ids[i]!))
  )
    throw Error('Choose a different leader from this realm for each seat.')
  if (!g.archive) ensureFamilies(g)
  const current = seats(f)
  ids.forEach((person, i) => {
    if (person !== current[i]) appointMinister(g, id, i, person)
  })
}

function effect(f: Faction, seat: number) {
  return '+' + bonus(f, seat) * (seat === 3 ? 3 : 1)
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let suggest = true
  let draft: { key: string; ids: number[]; priority: Priority; house: string } | undefined
  return () => {
    const id = realm()
    const g = court(d.game)
    const a = g.archive!
    const f = g.factions[id]!
    const all = candidates(g, id)
    if (!all.length) return html`<p>This realm needs a leader before it can form a council.</p>`
    const ruler = a.titles.find(t => t.realm === id && t.seat < 0)?.holder
    const ruling = a.people[ruler ?? -1]?.house
    const houses = [...new Set(all.map(l => l.house))]
    const current = seats(f)
    const key = JSON.stringify([g.seed, id, current, all.map(l => [l.person, l.house])])
    const active = draft?.key === key ? draft : undefined
    const priority = active?.priority ?? 'Balanced'
    const house = active?.house ?? ''
    const proposal = draftCouncil(g, id, priority, house)
    const ids = active?.ids ?? (suggest ? proposal : current)
    const canDraft = proposal.some((person, i) => person !== ids[i])
    const preview = { ...f, ministers: ids }
    const changes = ids.filter((person, i) => person !== current[i]).length
    const stage = (priority: Priority, house: string, ids = draftCouncil(g, id, priority, house)) => {
      suggest = false
      draft = { key, priority, house, ids }
      d.refresh()
    }
    const reset = () => {
      suggest = false
      draft = undefined
      d.refresh()
    }
    const apply = () => {
      if (d.edit(game => seatCouncil(game, id, ids), f.name + ' · Seated the council')) reset()
    }

    return html`
      <div class="grid">
        ${choose('Draft priority', priorities, priorities.indexOf(priority), n => stage(priorities[n]!, house))}
        ${choose(
          'Favor a house',
          ['No preference', ...houses.map(h => h + (h === ruling ? ' · Ruling' : ''))],
          1 + houses.indexOf(house),
          n => stage(priority, houses[n - 1] ?? ''),
        )}
      </div>
      <small>Changing a preference drafts all four seats. The favored house gets first choice.
        Specialists earn higher rates. Pick a sitting minister to swap seats.</small>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(218px,1fr))">
        ${ministries.map((office, i) => {
          const now = minister(f, i)
          const l = minister(preview, i)
          const family = a.people[ids[i]!]?.house
          const before = effect(f, i)
          const after = effect(preview, i)
          const tint = colors[i]!
          return html`<div class="card" style=${'border-top:2px solid ' + tint + ';background:linear-gradient(145deg,' + tint + '18,#071629)'}>
            <div class="portrait-picker">
              ${l ? portrait(l, f.color, 44) : shield(f, 44)}
              <div>
                <h3 style=${'color:' + tint}>${office}</h3>
                <b>${family ? 'House ' + family : 'Vacant'}</b>
                <p>${l ? l.role + ' ' + l.skill + ' · Age ' + l.age : 'Seeks ' + vocations[i]}</p>
              </div>
            </div>
            ${choose(
              'Specialty · ' + vocations[i],
              ['Vacant', ...all.map(v => v.name + ' · ' + v.role + ' ' + v.skill)],
              1 + all.findIndex(v => v.person === ids[i]),
              n => stage(priority, house, changeSeat(ids, i, all[n - 1]?.person ?? -1)),
            )}
            <div>
              <small><strong>${before === after ? after : before + ' → ' + after}</strong>${units[i]}</small>
              <p>In office now · ${now?.name ?? 'Vacant'}</p>
            </div>
          </div>`
        })}
      </div>
      <small aria-live="polite">${changes ? changes + (changes === 1 ? ' proposed change' : ' proposed changes') : 'Council unchanged'} ·
        ${ids.filter(n => n >= 0).length} of 4 seats filled.
        ${!d.game.archive ? 'Applying will also found houses for every realm.' : ''}</small>
      <div class="row">
        ${canDraft ? html`<button @click=${() => stage(priority, house, proposal)}>Draft council</button>` : null}
        <button ?disabled=${!active && !changes} @click=${reset}>Reset</button>
        <button class="primary" ?disabled=${!changes} @click=${apply}>Seat council</button>
      </div>
    `
  }
}
