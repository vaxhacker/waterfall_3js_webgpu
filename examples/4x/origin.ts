import { html } from 'lit'
import { shield } from '@4xsimulator/sdk/court-ui'
import { monthlyIncome, settlementCost } from '@4xsimulator/sdk/economy'
import { signed } from '@4xsimulator/sdk/finance-ui'
import { firepower } from '@4xsimulator/sdk/fleet'
import { isName } from '@4xsimulator/sdk/institutions'
import { choose } from '@4xsimulator/sdk/leaders'
import { governments, hereditary, line, rule } from '@4xsimulator/sdk/lineage'
import { note, policies, type Desk, type Faction, type Galaxy } from '@4xsimulator/sdk/model'

const keys = ['name', 'species', 'emblem', 'color', 'government', 'policy'] as const
type Charter = Pick<Faction, (typeof keys)[number]>
const houses: Charter[] = [
  {
    name: 'Ashseed League',
    species: 'Orri',
    emblem: '✳',
    color: '#80dfaf',
    government: 'Republic',
    policy: 'Pioneer',
  },
  {
    name: 'Sable Choir',
    species: 'Velith',
    emblem: '☾',
    color: '#aa92ff',
    government: 'Temple council',
    policy: 'Scholar',
  },
  {
    name: 'Red Vigil',
    species: 'Tarn',
    emblem: '♜',
    color: '#f47175',
    government: 'Hereditary marshalate',
    policy: 'Warlord',
  },
  {
    name: 'Brass Quays',
    species: 'Naceri',
    emblem: '⚓',
    color: '#ffc266',
    government: 'Merchant principality',
    policy: 'Merchant',
  },
]
const vows = {
  Pioneer: 'Carry a coal from the old hearth to every new sun.',
  Scholar: 'For each star gone dark, keep a book alight.',
  Warlord: 'Our watch ends when the last ship comes home.',
  Merchant: 'May a stranger’s coin buy bread in every port.',
}

// Each roll keeps the people's name and both governing choices intact.
const arms = [
  ['Glass', '◈', '#77ddff'],
  ['Frost', '❄', '#adccff'],
  ['Amber', '☀', '#ffc74f'],
  ['Rose', '✿', '#ff90ad'],
  ['Ivory', '♞', '#f7eac6'],
  ['Ash', '♜', '#aabacf'],
  ['Coral', '✶', '#fd927c'],
  ['Briar', '♧', '#9ad977'],
  ['Copper', '⚒', '#e99c6b'],
  ['Pearl', '☾', '#d9c4ff'],
  ['Tide', '⚓', '#47e5df'],
  ['Flint', '▲', '#97a2ff'],
  ['Jade', '❖', '#61d8a8'],
  ['Ember', '☄', '#ff7361'],
  ['Thistle', '✷', '#d793ff'],
  ['Dawn', '✦', '#fff575'],
] as const

function reroll(g: Galaxy, draft: Charter) {
  const suffix = { Pioneer: 'Pilgrims', Scholar: 'Scribes', Warlord: 'Guard', Merchant: 'Guild' }[
    draft.policy
  ]
  const available = arms.filter(
    ([, emblem, color]) =>
      draft.emblem !== emblem &&
      draft.color.toLowerCase() !== color &&
      !g.factions.some(f => f.color.toLowerCase() === color),
  )
  // The sixteen marks outnumber all twelve realms and the current draft.
  const [word, emblem, color] = available[Math.floor(Math.random() * available.length)]!
  const name = [word, ...arms.map(([stem]) => stem)]
    .map(stem => stem + ' ' + suffix)
    .find(n => n !== draft.name && !g.factions.some(f => f.name === n))!
  return { name, emblem, color }
}

function same(a: Charter, b: Charter) {
  return keys.every(k => a[k] === b[k])
}

function enact(g: Galaxy, id: number, charter: Charter) {
  const f = g.factions[id]!
  if (f.government !== charter.government) rule(g, id, charter.government)
  f.name = charter.name
  f.species = charter.species
  f.color = charter.color
  f.emblem = charter.emblem
  f.policy = charter.policy
}

function preview(g: Galaxy, id: number, draft: Charter) {
  const f = g.factions[id]!
  const reform = f.government !== draft.government
  const forecast = { ...g, factions: [...g.factions] }
  // rule edits the treasury policy and succession laws. Isolate both before forecasting.
  forecast.factions[id] = reform ? structuredClone(f) : { ...f }
  if (reform && g.archive) forecast.archive = { ...g.archive, titles: g.archive.titles.map(t => ({ ...t })) }
  enact(forecast, id, draft)

  const before = monthlyIncome(g, id)
  const after = reform || draft.policy !== f.policy ? monthlyIncome(forecast, id) : before
  const next = forecast.factions[id]!
  const a = forecast.archive
  const seat = a?.titles.find(t => t.realm === id && t.seat < 0)
  const ruler = a?.people[seat?.holder ?? -1]
  const affected = g.archive?.titles.filter(t => t.realm === id && t.law !== seat?.law).length ?? 0
  const dynastic = hereditary(draft.government)
  const inherits = dynastic && a?.inheritance && seat && seat.law !== 'Appointment'
  const heir = inherits && a && seat ? a.people[line(a, seat)[0] ?? -1] : undefined
  const price = (realm: Faction) => {
    const cost = settlementCost(realm)
    return cost.credits + ' / ' + cost.ore
  }
  const row = (label: string, now: string, then: string) =>
    html`<tr>
      <th scope="row"><small>${label}</small></th>
      <td>${now}</td><td>${then === now ? then : html`<strong>${then}</strong>`}</td>
    </tr>`
  return html`<div class="card">
    <table style="width:100%;table-layout:fixed;text-align:left;font-size:13px;font-variant-numeric:tabular-nums">
      <thead><tr><th scope="col" style="width:40%"><h3>Forecast</h3></th>
      <th scope="col">Current</th><th scope="col">Draft</th></tr></thead>
      <tbody>
        ${row('Credits / mo', signed(before.credits), signed(after.credits))}
        ${before.crown || after.crown ? row('Crown / mo', signed(before.crown), signed(after.crown)) : null}
        ${row('Science / mo', signed(before.science), signed(after.science))}
        ${row('Firepower', firepower(f) + '%', firepower(next) + '%')}
        ${row('Settle · cr / ore', price(f), price(next))}
      </tbody>
    </table>
    ${
      seat
        ? html`<p><b>${seat.name} · ${ruler?.name ?? 'Vacant'}</b><br>
      ${inherits ? seat.law + ' · ' + (heir ? 'Heir ' + heir.name : 'No living heir') : 'Successor by appointment'}</p>`
        : null
    }
    ${reform && seat && affected ? html`<small class="danger">${affected} ${affected === 1 ? 'title' : 'titles'} will switch to ${seat.law}.</small>` : null}
    ${dynastic && a && !a.inheritance ? html`<small>Inheritance is off across the galaxy.</small>` : null}
  </div>`
}

export function panel(d: Desk, realm: () => number): () => unknown {
  const drafts = new Map<number, { source: string; charter: Charter }>()
  return () => {
    const g = d.game
    const id = realm()
    const f = g.factions[id]!
    const source = JSON.stringify([g.seed, g.columns, g.rows, ...keys.map(k => f[k])])
    const saved = drafts.get(id)
    const { name, species, emblem, color, government, policy } = f
    const draft =
      saved?.source === source ? saved.charter : { name, species, emblem, color, government, policy }
    const update = (patch: Partial<Charter>) => {
      drafts.set(id, { source, charter: { ...draft, ...patch } })
      d.refresh()
    }
    const discard = () => {
      drafts.delete(id)
      d.refresh()
    }
    const text = (label: string, key: 'name' | 'species' | 'emblem') =>
      html`<label>${label}<input type="text" required maxlength=${key === 'emblem' ? 4 : 48}
        .value=${draft[key]} @input=${(e: Event) => update({ [key]: (e.currentTarget as HTMLInputElement).value })}></label>`
    const options = [...new Set([government, ...governments])]
    const charter = {
      ...draft,
      name: draft.name === name ? name : draft.name.trim(),
      species: draft.species === species ? species : draft.species.trim(),
      emblem: draft.emblem === emblem ? emblem : draft.emblem.trim(),
    }
    const valid = [charter.name, charter.species, charter.emblem].every(isName)
    const changed = !same(f, charter)
    const duplicate = g.factions.find(
      (other, k) => k !== id && !other.extinct && other.color.toLowerCase() === charter.color.toLowerCase(),
    )
    const apply = () => {
      if (!valid || !changed) return
      if (
        d.edit(game => {
          const target = game.factions[id]
          if (realm() !== id || !target || target.extinct || !same(target, f))
            throw Error('The realm changed. Review its charter again.')
          enact(game, id, charter)
          note(game, charter.name + ' sealed a charter · ' + charter.government + ' · ' + charter.policy)
        }, 'Sealed the charter of ' + charter.name)
      )
        discard()
    }
    return html`
      <small>Start with a house or edit this realm. Seal the charter to apply all changes.</small>
      <div class="grid">
        ${houses.map(
          h => html`<button class="portrait-picker" style="padding:6px" aria-pressed=${same(h, charter)}
          @click=${() => update(h)}>${shield({ ...f, ...h }, 28)}
          <span>${h.name}<small style="display:block">${h.policy}</small></span></button>`,
        )}
      </div>
      <div class="card" style="background:linear-gradient(112deg,color-mix(in srgb,${draft.color} 20%,#061528),#081324)">
        <div class="portrait-picker">${shield({ ...f, ...charter }, 49)}
          <div><b>${charter.name}</b> <small>· ${draft.government}</small><p><i>“${vows[draft.policy]}”</i></p></div>
        </div>
        <div class="grid">${text('Empire name', 'name')}${text('Species', 'species')}</div>
        <div class="row">
          <label style="flex:1 1 62px">Banner<input type="color" style="padding:3px" .value=${draft.color}
            @change=${(e: Event) => update({ color: (e.currentTarget as HTMLInputElement).value })}></label>
          <div style="flex:1 1 62px">${text('Emblem', 'emblem')}</div>
          <button style="align-self:end" @click=${() => update(reroll(g, draft))}>Reroll name & arms</button>
        </div>
        ${duplicate ? html`<small class="danger">${duplicate.name} shares this color. Map imports will merge the two realms.</small>` : null}
      </div>
      <div class="grid" style="grid-template-columns:3fr 2fr">
        ${choose('Government', options, options.indexOf(draft.government), n => update({ government: options[n]! }))}
        ${choose('Ethos', policies, policies.indexOf(draft.policy), n => update({ policy: policies[n]! }))}
      </div>
      ${preview(g, id, charter)}
      ${!valid ? html`<small class="danger">Enter a name, species and emblem.</small>` : null}
      <div class="row">
        <button class="primary" ?disabled=${!valid || !changed} @click=${apply}>Seal charter</button>
        <button ?disabled=${same(f, draft)} @click=${discard}>Discard draft</button>
      </div>`
  }
}
