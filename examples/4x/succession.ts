import { html, type TemplateResult } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { face } from '@4xsimulator/sdk/court'
import { ballotRule, doctrine, election, elements, ministries } from '@4xsimulator/sdk/diet'
import { signed, track } from '@4xsimulator/sdk/finance-ui'
import { choose } from '@4xsimulator/sdk/leaders'
import {
  ensureFamilies,
  governments,
  hereditary,
  laws,
  legal,
  line,
  living,
  rule,
  spouse,
  succession,
  years,
  type Title,
} from '@4xsimulator/sdk/lineage'
import { date, note, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import { empire } from '@4xsimulator/sdk/society-ui'

function government(d: Desk) {
  const f = d.game.factions[d.game.player]!
  const choices = [...new Set([...governments, f.government])]
  return html`<div class="card">
    ${choose('Government', choices, choices.indexOf(f.government), k => {
      const next = choices[k]!
      if (next !== f.government)
        d.edit(g => {
          rule(g, g.player, next)
          note(g, f.name + ' adopted ' + next)
        }, 'Adopt ' + next)
    })}
    <small>Changing government resets the succession laws of all titles in this empire.</small>
  </div>`
}

function diet(d: Desk, t: Title) {
  const g = d.game,
    a = g.archive!,
    f = g.factions[g.player]!
  const mode = ballotRule(f)
  const { ballots, totals, winner, popular } = election(g, t, mode === 'Popular')
  const votes = totals.reduce((sum, v) => sum + v.votes, 0)
  const share = votes ? Math.round((100 * totals[0]!.votes) / votes) : 0
  const candidates = totals.map(v => v.id).sort((x, y) => x - y)
  const name = (id: number) => a.people[id]!.name
  const next = g.turn + 48 - (g.turn % 48)
  const endorsed = candidates.indexOf(f.nominee ?? -1)
  function endorse(index: number) {
    const id = candidates[index - 1]
    d.edit(draft => {
      const realm = draft.factions[draft.player]!
      if (id === undefined) delete realm.nominee
      else realm.nominee = id
      note(
        draft,
        realm.name + (id === undefined ? ' withdrew its endorsement.' : ' endorsed ' + name(id) + '.'),
      )
    }, 'Change endorsement')
  }
  return html`
    <div class="card">
      <div class="ticker"><h3>${popular ? 'Popular vote' : mode ? 'Imperial electors' : 'Elector preview'}</h3>
        <small>${votes} votes</small></div>
      ${
        popular
          ? html`<p>Next election <strong>${date(next)}</strong> · ${next - g.turn} ${next - g.turn === 1 ? 'month' : 'months'}. The incumbent can stand every four years. A vacancy triggers a separate vote.</p>`
          : mode
            ? html`<p>Each elector casts one vote when the seat falls vacant. The departing ruler cannot stand.</p>`
            : html`<p>${f.government} holds no ballot. These are the projected votes under Imperial Diet or Elective monarchy. Democracy gives the vote to the people.</p>`
      }
      ${
        winner >= 0
          ? html`<div class="kin">
        <div style="display:grid;place-items:center;width:68px;height:68px;border-radius:50%;
          background:radial-gradient(circle closest-side,#101929 82%,transparent 84%),
          conic-gradient(var(--mark) ${share}%,#bba27538 0)">
          ${face(g, winner, 36)}
        </div>
        <span><small>Projected winner · ${totals[0]!.votes} of ${votes} (${share}%)</small>
        <strong>${name(winner)}</strong>
        <small>${elements[doctrine(g, winner)]![2]} · House ${a.people[winner]!.house}</small></span>
      </div>`
          : html`<p>No votes for an eligible candidate.</p>`
      }
      ${
        candidates.length
          ? choose(
              'Endorse nominee',
              [
                'No endorsement',
                ...candidates.map(
                  id =>
                    name(id) +
                    ' · ' +
                    elements[doctrine(g, id)]![1] +
                    (id === t.holder ? ' · incumbent' : ''),
                ),
              ],
              endorsed + 1,
              endorse,
            )
          : null
      }
      ${
        f.nominee !== undefined && endorsed < 0
          ? html`
        <p>${a.people[f.nominee]?.name ?? 'Your nominee'} cannot stand in this vote.</p>
        <button @click=${() => endorse(0)}>Withdraw endorsement</button>`
          : null
      }
      <small>Endorsement adds 12 points per voter. Each voter backs their highest scoring candidate. The candidate with the most votes wins. Ties favour the earlier registry entry.</small>
    </div>
    <div class="card">
      <h3>Candidate tally</h3>
      ${totals.map(({ id, votes: count }) => {
        const [, metal, , , ink] = elements[doctrine(g, id)]!
        return html`<div class="stack" style="gap:4px">
          <div class="ticker"><span>${name(id)} ${id === f.nominee ? html`<strong>✦ Endorsed</strong>` : null}</span>
            <small style="color:${ink}">${metal} · ${count} votes</small></div>
          <div style="color:${ink}">${track(count, votes)}</div>
        </div>`
      })}
      ${totals.length ? null : html`<p>No eligible adults in the court.</p>`}
    </div>
    <div class="card">
      <h3>${popular ? 'Votes by faction' : 'Roll of electors'}</h3>
      <p>${popular ? 'Each faction votes as a bloc. Its approval affects the incumbent’s score.' : 'Up to seven electors vote. Opinion measures how each regards their candidate.'}
        Matching elements give 32 points. Opposites cost 24. Merit gives two points per skill level and six for a ministry.</p>
      ${ballots.map(({ k, element, weight, top }) => {
        const [symbol, metal, faction, , ink] = elements[element]!
        const office = popular ? undefined : ministries[f.ministers?.indexOf(k) ?? -1]?.[0]
        return html`<div class="kin statement">
          ${popular ? html`<b style="width:34px;text-align:center;color:${ink};font:22px Georgia,serif">${symbol}</b>` : face(g, k, 34)}
          <span><b>${popular ? faction : name(k)}</b>
            <small style="color:${ink}">${metal} · ${popular ? weight + ' votes' : (office ?? faction)}</small>
            ${
              top && weight
                ? html`→ ${name(top.candidate.id)}
              <small>Affinity ${signed(top.affinity)} · ${popular ? 'Approval' : 'Opinion'} ${signed(top.trust)}
              · Merit ${signed(top.merit)} · Endorsement ${signed(top.support)} · <strong>Score ${top.score}</strong></small>`
                : html`<small>${weight ? 'No candidate' : 'No voters'}</small>`
            }
          </span>
        </div>`
      })}
      ${ballots.length ? null : html`<p>No eligible electors.</p>`}
    </div>`
}

type HouseChoice = { realm: number; holder: number; house: string }

function houseTree(
  g: Galaxy,
  t: Title,
  order: number[],
  selected: HouseChoice | undefined,
  select: (h: HouseChoice) => void,
) {
  const a = g.archive!
  const rank = new Map(order.map((id, i) => [id, i + 1]))
  const rulers = new Set(t.reigns.map(r => r.person))
  const members = a.people.flatMap((p, id) =>
    p.realm === t.realm || rulers.has(id) || rank.has(id) ? [id] : [],
  )
  const houses = [...new Set(members.map(id => a.people[id]!.house))].sort()
  const current = a.people[t.holder]?.house
  const choice = selected?.realm === t.realm && selected.holder === t.holder ? selected.house : undefined
  const house = choice && houses.includes(choice) ? choice : (current ?? houses[0])
  if (!house) return html`<p>No recorded houses.</p>`
  const family = members
    .filter(id => a.people[id]!.house === house)
    .sort((x, y) => a.people[x]!.born - a.people[y]!.born || x - y)
  const ids = new Set(family)
  // Hang each person from one legal parent so a marriage within a house never duplicates a branch.
  const branches = new Map<number, number[]>()
  for (const id of family) {
    const parent = legal(a.people[id]!).find(k => ids.has(k)) ?? -1
    const children = branches.get(parent) ?? []
    children.push(id)
    branches.set(parent, children)
  }
  function branch(id: number, depth: number, last: boolean): TemplateResult {
    const p = a.people[id]!,
      partner = a.people[spouse(a, id)]
    const role = id === t.holder ? 'Reigning' : rulers.has(id) ? 'Former ruler' : ''
    const children = branches.get(id)
    const indent = depth > 0 && depth < 6 ? 16 : 0
    return html`<div style="position:relative;padding-left:${indent}px">
      ${
        indent
          ? html`<span aria-hidden="true" style="position:absolute;left:5px;top:0;bottom:0;width:11px;
        background:linear-gradient(#dec08e80,#dec08e80) left top/1px ${last ? '26px' : '100%'} no-repeat,
        linear-gradient(#dec08e80,#dec08e80) left 25px/100% 1px no-repeat"></span>`
          : null
      }
      <div class="kin" style="padding:6px 0 6px 8px;border-left:2px solid ${id === t.holder ? 'var(--mark)' : '#dec08e66'}">
        ${face(g, id, id === t.holder ? 40 : 30)}
        <span><small>Generation ${depth + 1} ${role ? ' · ' + role : ''}
          ${rank.has(id) ? html` · <strong>Heir ${rank.get(id)}</strong>` : null}</small>
          <b>${p.name}</b>
          <small>${living(p) ? 'Age ' : 'Died at '}${years(g, p)}${p.adopted.length ? ' · Adopted' : p.legitimate ? '' : ' · Born outside marriage'}
            ${partner ? ' · Married to ' + partner.name : ''}</small>
        </span>
      </div>
      ${children?.map((child, i) => branch(child, depth + 1, i + 1 === children.length))}
    </div>`
  }
  return html`<div class="card">
    <div class="ticker"><h3>House ${house}</h3><small>${family.length} members</small></div>
    ${choose('House', houses, houses.indexOf(house), k => select({ realm: t.realm, holder: t.holder, house: houses[k]! }))}
    <small>Branches follow legal descent within this house. Adoption transfers a child to the new line.</small>
    ${branches.get(-1)?.map(id => branch(id, 0, true))}
  </div>`
}

const lawNames = laws.map(l => (l === 'Eldest branch' ? 'Primogeniture' : l))
const lawNotes = {
  'Eldest branch': 'The eldest branch comes first, starting with the eldest child and their descendants.',
  'Youngest branch': 'The youngest child and their descendants come first.',
  'House seniority': 'The oldest eligible member of this house in the realm inherits.',
  Appointment: 'An active adult officer succeeds the ruler.',
}

function dynasty(d: Desk, t: Title, selected: HouseChoice | undefined, select: (h: HouseChoice) => void) {
  const g = d.game,
    a = g.archive!,
    f = g.factions[g.player]!
  const holder = a.people[t.holder],
    index = a.titles.indexOf(t)
  const ballot = ballotRule(f)
  const dynastic = !ballot && hereditary(f.government)
  const inherited = dynastic && a.inheritance && t.law !== 'Appointment'
  const order = inherited ? line(a, t) : []
  const next = ballot ? election(g, t).winner : order[0]
  return html`
    <div class="card">
      <h3>${t.name}</h3>
      ${
        holder
          ? html`<div class="kin">${face(g, t.holder, 44)}
        <span><strong>${holder.name}</strong><small>House ${holder.house} · ${years(g, holder) < 18 ? 'Regency' : 'Reigning'} since ${date(t.reigns.at(-1)!.turn)}</small></span>
      </div>`
          : html`<p>Title vacant</p>`
      }
      ${
        dynastic
          ? html`
        ${choose('Inheritance law', lawNames, laws.indexOf(t.law), k =>
          d.edit(draft => {
            draft.archive!.titles[index]!.law = laws[k]!
            note(draft, t.name + ' · ' + lawNames[k])
          }, 'Set inheritance law'),
        )}
        <p>${a.inheritance ? lawNotes[t.law] : 'Inheritance is suspended across the galaxy. Succession is by appointment.'}</p>`
          : html`<p>${ballot === 'Electors' ? 'Electors choose the next ruler.' : ballot ? 'A popular vote chooses the next ruler.' : 'Succession is by appointment.'} A hereditary government allows inheritance laws.</p>`
      }
      ${
        !holder
          ? null
          : next !== undefined
            ? html`<p>On abdication · <strong>${a.people[next]?.name ?? 'Vacant'}</strong></p>`
            : inherited
              ? html`<p>No eligible heir. Abdication will leave the title vacant.</p>`
              : null
      }
      <button class="danger" ?disabled=${!holder} @click=${() =>
        d.edit(
          draft => succession(draft, draft.archive!.titles[index]!),
          'Test abdication',
        )}>Test abdication</button>
      <small>${holder ? 'Abdication takes effect now. Undo restores the previous reign.' : 'A ruler must hold the title to abdicate.'}</small>
    </div>
    ${houseTree(g, t, order, selected, select)}
    ${
      inherited
        ? html`<div class="card"><h3>Line of succession</h3>
      ${order.map((id, i) => {
        const heir = a.people[id]!
        return html`<div class="kin"><strong>${i + 1}</strong>
          <span>${heir.name}<small>House ${heir.house} · Age ${years(g, heir)}${years(g, heir) < 18 ? ' · Requires regency' : ''}</small></span></div>`
      })}
      ${order.length ? null : html`<p>No eligible heir.</p>`}
    </div>`
        : null
    }
    <div class="card"><h3>Reigns · ${t.name}</h3>
      ${t.reigns
        .map(({ person, turn }, i) => {
          const end = t.reigns[i + 1]
          return html`<div class="ticker"><b>${a.people[person]?.name ?? 'Vacant'}</b>
          <small>${date(turn)} — ${end ? date(end.turn) : 'Present'}</small></div>`
        })
        .reverse()}
    </div>`
}

export function successionApps(d: Desk): DesktopApp[] {
  let selected: HouseChoice | undefined
  function view(id: 'diet' | 'dynasty-tree') {
    const g = d.game
    const title = g.archive?.titles.find(t => t.realm === g.player && t.seat === -1)
    return html`<section class="instrument finance" data-panel=${id} style="--plate:${id === 'diet' ? '#35284b' : '#373044'};--mark:#ffdb93">
      ${empire(d)}
      ${
        !g.archive
          ? html`<p>This save predates family records.</p>
        <button @click=${() => d.edit(ensureFamilies, 'Founded the houses')}>Found houses</button>`
          : !title
            ? html`<p>No sovereign title recorded.</p>`
            : g.factions[g.player]!.extinct
              ? html`<p>Restore the empire to resume succession.</p>`
              : html`${government(d)}${
                  id === 'diet'
                    ? diet(d, title)
                    : dynasty(d, title, selected, h => {
                        selected = h
                        d.refresh()
                      })
                }`
      }
    </section>`
  }
  return [
    {
      id: 'diet',
      title: 'Imperial Diet',
      icon: 'list',
      width: 468,
      description: 'Endorse a nominee and inspect the votes of electors or popular factions.',
      view: () => view('diet'),
    },
    {
      id: 'dynasty-tree',
      title: 'Dynasty Tree',
      icon: 'layers',
      width: 468,
      description: 'Trace ruling houses, set inheritance law and test abdication.',
      view: () => view('dynasty-tree'),
    },
  ]
}
