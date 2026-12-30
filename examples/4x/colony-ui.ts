import { html, svg } from 'lit'
import type { Desk } from '@4xsimulator/sdk/model'
import { line, hereditary, years } from '@4xsimulator/sdk/lineage'
import { face } from '@4xsimulator/sdk/court'
import { capital, moveCapital } from '@4xsimulator/sdk/domains'
import { levy } from '@4xsimulator/sdk/muster'
import { followWorld } from '@4xsimulator/sdk/realm'
import { liveable, improve, facilities } from '@4xsimulator/sdk/works'
import { geology, cost, spots, enqueue, manage, settlePod } from '@4xsimulator/sdk/colonies'
import { settlementCost } from '@4xsimulator/sdk/economy'
import { shield } from '@4xsimulator/sdk/court-ui'

export function podPanel(d: Desk) {
  const { game: g, system: i, planet: j } = d,
    p = g.systems[i]!.planets[j]!,
    f = g.factions[g.player]!
  const c = settlementCost(f),
    sealed = !liveable(p, f)
  const landing = (id?: number) => d.edit(g => settlePod(g, i, j, g.player, id, sealed))
  return html`<div class="card"><h3>${geology(p).name} · Unclaimed</h3>
 <p>${f.name} · 12 settlers · ${sealed ? 'Sealed habitat required (+60 credits, 40 ore)' : 'Compatible climate'}</p>
 ${g.fleets.filter(v => v.owner === g.player && v.at === i && v.pods).map(v => html`<button @click=${() => landing(v.id)}>Land pod · ${v.name} (${v.pods})</button>`)}
 <button ?disabled=${f.extinct} @click=${() => landing()}>Buy & land ${sealed ? 'sealed ' : ''}pod · ${c.credits + (sealed ? 60 : 0)} credits · ${c.ore + (sealed ? 40 : 0)} ore</button>
 <button @click=${() => d.open?.('starships')}>Transport pods</button></div>`
}
export function governor(d: Desk) {
  const { game: g, system: i, planet: j } = d,
    p = g.systems[i]!.planets[j]!,
    a = g.archive
  if (p.owner < 0) return podPanel(d)
  const { t, ruler } = levy(g, i, j),
    f = g.factions[p.owner]!,
    c = capital(g, p.owner)
  const heir = a?.inheritance && hereditary(f.government) && t ? line(a, t)[0] : undefined
  const link = (app: string, text: string, k?: number) =>
    html`<button @click=${() => {
      followWorld(d)
      if (k !== undefined) d.person = k
      d.open?.(app)
    }}>${text}</button>`
  return html`<div class="card" style=${'border-left:3px solid ' + f.color}>
 <div class="portrait-picker">${ruler && t ? face(g, t.holder, 64) : shield(f)}<div><strong>${t?.name ?? f.name}</strong>
 <p>${ruler ? ruler.name + ' · House ' + ruler.house : 'No incumbent'}</p>
 <small>${ruler ? years(g, ruler) + ' years · ' + ruler.health + ' health · ' : ''}${t?.law ?? f.government}</small></div>${shield(f, 30)}</div>
 <div class="row">${link('family', 'Family Tree')}${link('dynasty', 'Succession')}${heir !== undefined ? link('family', 'Heir · ' + a!.people[heir]!.name, heir) : null}</div>
 <div class="row">${c?.[0] === i && c[1] === j ? html`<b>♛ Capital of ${f.name}</b>` : html`<button @click=${() => d.edit(g => moveCapital(g, i, j))}>Make capital</button>`}${link('tournaments', 'Tournaments')}</div>
 </div>`
}

export function colonyPanel(d: Desk) {
  const { game: g, system: i, planet: j } = d,
    p = g.systems[i]!.planets[j]!
  const terrain = geology(p),
    q = p.construction ?? [],
    owner = p.owner
  const tiles = terrain.cells.map(({ name, index, blocked }) => {
    const theta = ((index - 1) * Math.PI) / 3
    const x = 190 + (index ? Math.cos(theta) * 116 : 0),
      y = 177 + (index ? Math.sin(theta) * 116 : 0)
    const kind = 'Clear ' + index
    const queued = q.some(v => v.kind === kind),
      can = owner >= 0 && blocked && !queued
    const clear = () => can && d.edit(g => enqueue(g, i, j, kind))
    const c = blocked ? cost(kind) : undefined
    return svg`<g transform=${'translate(' + x + ' ' + y + ')'} style=${'cursor:' + (can ? 'pointer' : 'default')} role=${can ? 'button' : 'img'} tabindex=${can ? 0 : -1} aria-label=${can ? 'Clear ' + name : name} @click=${clear} @keydown=${(
      e: KeyboardEvent,
    ) => {
      if (e.key === 'Enter') clear()
    }}>
 <polygon points="0,-64 55,-32 55,32 0,64 -55,32 -55,-32" fill=${blocked ? '#562e40' : index % 2 ? '#1b4456' : '#184847'} stroke=${blocked ? '#e9897f' : '#72b5b2'} />
 <text text-anchor="middle" fill="#fff"><tspan x="0" y="-18" font-size="21">${blocked ? '⚠' : index ? '⌁' : '♜'}</tspan>
 <tspan x="0" y="4" font-size="13">${name}</tspan><tspan x="0" y="25" font-size="11" fill="#ffd891">${queued ? 'Queued' : can ? 'Clear · ' + c!.months + ' mo' : blocked ? 'Blocked' : index ? '' : 'Settlement'}</tspan></text></g>`
  })
  return html`<div class="card"><h2>${terrain.name} · ${p.climate}</h2>
 <svg aria-label="Surface sectors" viewBox="0 0 380 352" style="display:block;width:100%;max-width:372px;margin:auto">${tiles}</svg>
 ${owner < 0 ? html`<p>Settle the planet to open the construction queue.</p>` : html`<small>${spots(p)} building sites · Clear a blocker for a site and 10 housing. Clearance costs 18 credits and 8 ore for 2 months, or 26 credits and 14 ore for 3 months.</small>`}</div>
 ${
   owner < 0
     ? null
     : html`<div class="card"><h3>Construction queue · ${p.name}</h3>
 ${
   q.length
     ? q.map(
         ({ kind, remaining }, n) => html`<strong>${n + 1}. ${kind} · ${remaining} mo</strong>
 <progress style="width:100%" max=${cost(kind).months} value=${cost(kind).months - remaining}></progress>
 <div class="row">${(['First', 'Finish', 'Cancel'] as const).map(action => html`<button ?disabled=${!n && action === 'First'} @click=${() => d.edit(g => manage(g, i, j, n, action))}>${action}</button>`)}</div>`,
       )
     : html`<small>Idle · Projects are paid up front. Finish completes immediately. Cancel refunds remaining work.</small>`
 }
 </div>
 ${facilities
   .filter(v => !v.system)
   .map(item => {
     const k = item.kind,
       built = p.works?.some(w => w.kind === k),
       c = cost(k)
     const effect = item.defence
       ? '+' + item.defence + ' defence'
       : item.science
         ? '+' + item.science + ' science'
         : item.ore
           ? '+' + item.ore + ' ore'
           : item.credits
             ? '+' + item.credits + ' credits'
             : 'Life support'
     return html`<div class="card"><div class="row"><strong>${k}</strong><button ?disabled=${q.some(v => v.kind === k)} @click=${() => d.edit(g => (built ? improve(g, i, j, k, true, owner) : enqueue(g, i, j, k)))}>${built ? 'Remove' : 'Queue ' + k}</button></div>
 <small>${built ? 'Installed' : c.months + ' mo · ' + c.credits + ' credits · ' + c.ore + ' ore'} · ${effect} · −${item.cost} credits / month</small></div>`
   })}`
 }`
}
