import { html, nothing } from 'lit'
import { setRelation } from '@4xsimulator/sdk/council'
import { shield } from '@4xsimulator/sdk/court-ui'
import { capital } from '@4xsimulator/sdk/domains'
import { monthlyIncome } from '@4xsimulator/sdk/economy'
import { truce } from '@4xsimulator/sdk/fealty'
import { route } from '@4xsimulator/sdk/fleet'
import { choose } from '@4xsimulator/sdk/leaders'
import { marriageTie } from '@4xsimulator/sdk/lineage'
import { relations, type Desk, type Galaxy } from '@4xsimulator/sdk/model'

type Status = (typeof relations)[number]
type Change = { other: number; status: Status }
const ink = { Peace: '#e0d8ff', Trade: '#86f8de', War: '#ffac90' }

/** Apply only this court's agreements, including the normal war and peace records. */
export function setNeighbors(g: Galaxy, id: number, changes: readonly Change[]) {
  const active = (i: number) => Number.isInteger(i) && g.factions[i]?.extinct === false
  if (!active(id)) throw Error('Choose an active realm.')
  const seen = new Set([id])
  for (const { other, status } of changes) {
    if (!active(other) || seen.has(other) || !relations.includes(status))
      throw Error('Choose one treaty per active neighbor.')
    seen.add(other)
  }
  for (const { other, status } of changes) setRelation(g, id, other, status)
}

/** The income forecast reads trade from the treaty matrix. Keep sieges and war records untouched. */
export function pactIncome(g: Galaxy, id: number, changes: readonly Change[]) {
  const income = (state: Galaxy) =>
    state.treaties[id]!.includes('Trade') ? monthlyIncome(state, id).trade : 0
  const before = income(g)
  if (!changes.some(c => c.status === 'Trade' || g.treaties[id]![c.other] === 'Trade'))
    return { before, after: before }
  const treaties = g.treaties.map(row => row.slice())
  for (const { other, status } of changes) treaties[id]![other] = treaties[other]![id] = status
  return { before, after: income({ ...g, treaties }) }
}

function neighbors(g: Galaxy, id: number) {
  const home = capital(g, id)
  return g.factions
    .flatMap((f, other) => {
      if (other === id || f.extinct) return []
      const seat = capital(g, other)
      const jumps = home && seat ? route(g, home[0], seat[0])?.length : undefined
      return [{ other, jumps, settled: !!home && !!seat, current: g.treaties[id]![other]! }]
    })
    .sort((a, b) => (a.jumps ?? Infinity) - (b.jumps ?? Infinity) || a.other - b.other)
}

export function panel(d: Desk, realm: () => number): () => unknown {
  let draft: { key: string; changes: Change[] } | undefined
  return () => {
    const g = d.game
    const id = realm()
    const peers = neighbors(g, id)
    if (!peers.length) return html`<p>There are no other active realms to negotiate with.</p>`

    // A draft survives clock ticks and only applies to the same court, partners and agreements.
    const key = JSON.stringify([g.seed, id, g.treaties[id], g.factions.map(f => [f.name, f.extinct])])
    const changes = draft?.key === key ? draft.changes : []
    const rows = peers.map(p => ({
      ...p,
      status: changes.find(c => c.other === p.other)?.status ?? p.current,
    }))
    const stage = (plan: (other: number, status: Status) => Status) => {
      const next = rows.flatMap(({ other, current, status }) => {
        const choice = plan(other, status)
        return choice === current ? [] : [{ other, status: choice }]
      })
      draft = next.length ? { key, changes: next } : undefined
      d.refresh()
    }
    const reset = () => {
      draft = undefined
      d.refresh()
    }
    const nearest = peers.find(p => p.jumps !== undefined)
    const starts = rows.filter(r => r.status === 'War' && r.current !== 'War')
    const ends = rows.filter(r => r.status !== 'War' && r.current === 'War')
    const { before, after } = pactIncome(g, id, changes)
    const apply = () => {
      if (d.edit(game => setNeighbors(game, id, changes), g.factions[id]!.name + ' · Treaties revised'))
        reset()
    }

    return html`<h3>Draft treaties</h3>
      <div class="row">
        <button @click=${() => stage(() => 'Peace')}>All peace</button>
        <button @click=${() => stage(() => 'Trade')}>All trade</button>
        <button ?disabled=${!nearest}
          @click=${() => stage(other => (other === nearest?.other ? 'War' : 'Trade'))}>Border feud</button>
      </div>
      <small>${
        nearest
          ? 'Border feud means war with ' +
            g.factions[nearest.other]!.name +
            ', the nearest court.' +
            (peers.length > 1 ? ' Everyone else trades with you.' : '')
          : 'Border feud needs a route between capitals.'
      } Adjust each pact before applying.</small>
      <div class="card">
        ${rows.map(({ other, current, status, jumps, settled }) => {
          const f = g.factions[other]!
          const distance = !settled
            ? 'No capital'
            : jumps === undefined
              ? 'No route'
              : jumps === 1
                ? '1 jump'
                : jumps + ' jumps'
          const months = truce(g, id, other)
          const tie = marriageTie(g, id, other)
          return html`<div class="portrait-picker" style=${'border-left:3px solid ' + ink[status] + ';padding-left:6px'}>
            ${shield(f, 26)}
            <div class="grid" style="align-items:center;grid-template-columns:minmax(92px,1.3fr) minmax(0,1fr)">
              ${choose(f.name, relations, relations.indexOf(status), n =>
                stage((k, value) => (k === other ? relations[n]! : value)),
              )}
              <div style="text-align:right;font-size:12px">
                <b style=${'color:' + ink[status]}>${current === status ? status : current + ' → ' + status}</b>
                <small style="display:block">${distance}${tie ? ' · Marriage' : ''}</small>
                ${months && current !== 'War' ? html`<small>Truce · ${months} mo</small>` : nothing}
              </div>
            </div>
          </div>`
        })}
      </div>
      <div class="card" aria-live="polite">
        <div class="row">${relations.map(
          status => html`<b style=${'color:' + ink[status]}>
          ${rows.filter(r => r.status === status).length} ${status}</b>`,
        )}</div>
        <div>Pact income · <strong>${before} → ${after}</strong> credits/month</div>
        ${
          rows.some(r => r.status === 'Trade' && !r.settled)
            ? html`<small>A pact earns income only while both realms hold colonies.</small>`
            : nothing
        }
        ${starts.length ? html`<p class="danger">Starts war with ${starts.map(r => g.factions[r.other]!.name).join(', ')}. War overrides any truces.</p>` : nothing}
        ${ends.length ? html`<p class="danger">Ends war with ${ends.map(r => g.factions[r.other]!.name).join(', ')}. Sieges lift, occupations remain and a 12-month truce begins.</p>` : nothing}
      </div>
      <div class="row">
        <button ?disabled=${!changes.length} @click=${reset}>Reset draft</button>
        <button class="primary" ?disabled=${!changes.length} @click=${apply}>
          ${starts.length || ends.length ? 'Apply treaties and wars' : 'Apply treaties'}
        </button>
      </div>`
  }
}
