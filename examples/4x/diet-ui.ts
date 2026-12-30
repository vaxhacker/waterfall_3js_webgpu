import { html, nothing, svg } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { face } from '@4xsimulator/sdk/court'
import {
  ballotRule,
  doctrine,
  elements,
  factions,
  ministries,
  opinion,
  ruler,
  validBlend,
} from '@4xsimulator/sdk/diet'
import { buttons, figures, signed, track } from '@4xsimulator/sdk/finance-ui'
import { policy } from '@4xsimulator/sdk/institutions'
import { choose } from '@4xsimulator/sdk/leaders'
import { ensureFamilies, living, years } from '@4xsimulator/sdk/lineage'
import { type Desk, type Faction, note } from '@4xsimulator/sdk/model'
import { privileges } from '@4xsimulator/sdk/privileges'
import { empire } from '@4xsimulator/sdk/society-ui'

const atomic = [26, 50, 47, 80, 79, 29, 15, 51]
const effects = [
  '+5% fleet firepower',
  '−1 hardship',
  '−1 hardship',
  '+1 science per colony',
  '+1 commerce per colony',
  '+1 class move per world',
  '+1 commerce per colony',
  '+1 ore per colony',
]
const points = (f: Faction): number[] => f.blend ?? elements.map(() => 0)

function seal(k: number, level: number) {
  const [symbol, , , , color] = elements[k]!
  return html`<svg viewBox="0 0 126 50" aria-hidden="true" style="width:100%;height:50px;color:${color}">
    <g stroke="currentColor" fill="none">
      <path opacity=".45" d="M1 15V1H35M91 49H125V35M4 15V4H23M103 46H122V35"/>
      <path d="M107 4l1.8 6.2 6.2 1.8-6.2 1.8L107 20l-1.8-6.2-6.2-1.8 6.2-1.8Z" fill="currentColor"/>
      <ellipse cx="63" cy="25" rx="38" ry="13" transform="rotate(-21 63 25)" opacity=".43"/>
      <circle cx="63" cy="25" r="23" opacity=".33"/>
      <circle cx="30" cy="39" r="2.7" fill="currentColor"/>
      ${[0, 1].map(i => svg`<circle cx=${102 + i * 11} cy="35" r="3.5" fill=${i < level ? 'currentColor' : 'none'}/>`)}
    </g>
    <g fill="currentColor" font-family="Georgia,serif">
      <text x="11" y="20" font-size="15">${atomic[k]}</text>
      <text x="63" y="35" font-size="31" text-anchor="middle" font-weight="bold">${symbol}</text>
    </g>
  </svg>`
}

function elementalTile(d: Desk, k: number) {
  const f = d.game.factions[d.game.player]!
  const blend = points(f)
  const level = blend[k]!
  const [, name, group, , color] = elements[k]!
  const reason =
    level === 2
      ? 'At maximum'
      : blend[k ^ 1]
        ? 'Remove ' + elements[k ^ 1]![1] + ' first'
        : !validBlend(blend.with(k, level + 1))
          ? 'All points spent'
          : ''
  const adjust = (step: number) =>
    d.edit(g => {
      const realm = g.factions[g.player]!
      const current = points(realm)
      const next = current.with(k, current[k]! + step)
      if (realm.extinct || !validBlend(next))
        throw Error('Choose up to three points, at most two per element and only one side of a pair.')
      realm.blend = next
      note(g, realm.name + ' · ' + name + ' ' + next[k] + '/2 · ' + group)
    })
  return html`<div class="card" role="group" aria-label=${name + ' · ' + group}
    style="--mark:${color};padding:8px;gap:4px;text-align:center;grid-template-rows:auto auto 1fr auto auto;
      background:linear-gradient(135deg,${color}${level ? '38' : '14'},#061121 75%);
      border-color:${color}${level ? 'c0' : '45'}">
    ${seal(k, level)}
    <div><strong>${name}</strong><br><b style="font-size:13px">${group}</b></div>
    <small>${k === 5 && policy(f).caste === 'Hereditary' ? 'Class moves blocked by hereditary caste' : effects[k]}</small>
    <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:4px;align-items:center">
      <button aria-label=${'Remove ' + name} ?disabled=${!level} @click=${() => adjust(-1)}>−</button>
      <b style="font-size:13px">${level}/2</b>
      <button aria-label=${'Add ' + name} ?disabled=${!!reason} @click=${() => adjust(1)}>+</button>
    </div>
    <small>${reason || (level ? 'Can add 1 more' : 'Can add 1 point')}</small>
  </div>`
}

function ethos(d: Desk): DesktopApp {
  return {
    id: 'elements',
    title: 'Elemental Ethos',
    icon: 'atom',
    width: 458,
    description: 'Balance four pairs of opposing elements to shape the realm and its factions.',
    view() {
      const g = d.game,
        f = g.factions[g.player]!
      const blend = points(f)
      const spent = blend.reduce((a, b) => a + b, 0)
      const court = privileges(g, g.player)
      return html`<section class="instrument finance" data-panel="elements" style="--plate:#31263b;--mark:#ffdc94">
        ${empire(d)}
        ${
          f.extinct
            ? html`<p>This realm has fallen. Choose a living empire to set its ethos.</p>`
            : html`
        <div class="card">
          <div class="ticker" aria-live="polite">
            <h3>${3 - spent} of 3 points left</h3>
            <strong class=${court.unrest ? 'loss' : ''}>${court.consent}% consent</strong>
          </div>
          ${spent ? html`<div class="row" aria-live="polite">${blend.map((n, k) => (n ? html`<b style="color:${elements[k]![4]}">${elements[k]![1]} × ${n}</b>` : nothing))}</div>` : nothing}
          <p>Spend up to two points on an element. Opposites share a row and cannot mix. Remove points to spend them elsewhere.</p>
          <p>Each point grants the effect shown, attracts members and raises approval by 15 points. The opposing faction loses 15.</p>
          ${court.unrest ? html`<p class="loss">Consent below 35% adds 1 hardship.</p>` : nothing}
        </div>
        ${[0, 2, 4, 6].map(
          k => html`<div class="grid" role="group" aria-label=${elements[k]![1] + ' or ' + elements[k + 1]![1]}>
          ${elementalTile(d, k)}${elementalTile(d, k + 1)}
        </div>`,
        )}
        `
        }
      </section>`
    },
  }
}

function personalities(
  d: Desk,
  filter: number,
  offset: number,
  select: (filter: number, offset: number) => void,
) {
  const g = d.game,
    a = g.archive,
    f = g.factions[g.player]!
  if (!a)
    return html`<p>This save predates family records. Found houses for every empire to record personal allegiances.</p>
    <button @click=${() => d.edit(ensureFamilies, 'Founded the houses')}>Found houses</button>`
  const lord = ruler(g, g.player)
  const counts = elements.map(() => 0)
  const all = a.people.flatMap((p, id) => {
    if (p.realm !== g.player || !living(p)) return []
    counts[doctrine(g, id)]!++
    return [id]
  })
  const people = filter ? all.filter(id => doctrine(g, id) === filter - 1) : all
  const size = 8
  const start = offset < people.length ? offset : 0
  return html`
    ${choose('Court allegiance', ['All courtiers · ' + all.length, ...elements.map(([, , group], k) => group + ' · ' + counts[k])], filter, n => select(n, 0))}
    <p>A faction with one or more ministers gains 10 approval points. Courtiers judge the ruler individually. Sharing an element adds 16 to opinion and opposing elements subtract 18.</p>
    ${!people.length ? html`<small>No courtiers match this allegiance.</small>` : nothing}
    ${
      people.length > size
        ? html`<div class="ticker">
      <button ?disabled=${!start} @click=${() => select(filter, start - size)}>Previous</button>
      <small>${start + 1}–${Math.min(start + size, people.length)} of ${people.length}</small>
      <button ?disabled=${start + size >= people.length} @click=${() => select(filter, start + size)}>Next</button>
    </div>`
        : nothing
    }
    ${people.slice(start, start + size).map(id => {
      const person = a.people[id]!
      const leader = f.leaders.find(l => l.person === id)
      const post = ministries[f.ministers?.indexOf(id) ?? -1]
      const [, name, group, , color] = elements[doctrine(g, id)]!
      const trust = lord >= 0 && id !== lord ? opinion(g, id, lord) : undefined
      return html`<div class="card" style="--mark:${color};border-left:3px solid var(--mark)">
        <div class="portrait-picker">
          ${face(g, id, 54)}
          <div style="min-width:0">
            <b style="font:600 18px Georgia,serif">${person.name}</b>
            <p>${[years(g, person) + ' years', id === lord && 'Ruler', post?.[0], leader?.role, leader?.trait].filter(Boolean).join(' · ')}</p>
            <strong>${name} · ${group}</strong>
          </div>
        </div>
        ${
          trust
            ? html`<div class="statement">
          <div class="ticker"><small>Opinion of ${a.people[lord]!.name}</small><b>${signed(trust.value)} · ${trust.bond}</b></div>
          <small>${trust.parts.map(([label, n]) => label + ' ' + signed(n)).join(' · ')}</small>
        </div>`
            : nothing
        }
      </div>`
    })}
  `
}

function parties(d: Desk): DesktopApp {
  let view = 0,
    filter = 0,
    offset = 0
  return {
    id: 'parties',
    title: 'Court Factions',
    icon: 'layers',
    width: 464,
    description: 'Compare faction membership, demands and consent with personal allegiances at court.',
    view() {
      const g = d.game,
        f = g.factions[g.player]!
      const groups = factions(g, g.player)
      const total = groups.reduce((n, b) => n + b.people, 0)
      const unmet = groups.filter(b => !b.met).length
      const court = privileges(g, g.player)
      const ballot = ballotRule(f)
      return html`<section class="instrument finance" data-panel="parties" style="--mark:#f6ce87;--plate:#272642">
        ${empire(d)}
        ${
          f.extinct
            ? html`<p>This realm has fallen. Choose a living empire to inspect its court.</p>`
            : html`
        <div class="card">
          <h3>${f.government}</h3>
          ${figures(['Members', total], ['Consent', court.consent + '%'], ['Unmet demands', unmet])}
          <div aria-hidden="true" style="display:flex;height:10px;border-radius:5px;overflow:hidden;background:#ffffff12">
            ${groups.map((b, k) => html`<span style="flex:${b.people};background:${elements[k]![4]}"></span>`)}
          </div>
          <p class=${court.unrest ? 'loss' : ''}>Consent is approval weighted by membership.
            ${court.unrest ? 'Unrest adds 1 hardship.' : 'Below 35%, unrest adds 1 hardship.'}</p>
          <p>${
            ballot === 'Popular'
              ? 'Each faction casts one vote per member. Approval affects support for the incumbent.'
              : ballot === 'Electors'
                ? 'Electors weigh personal allegiance and opinion when choosing a ruler.'
                : 'Factions influence hardship even without a vote for the ruler.'
          }</p>
          <details>
            <summary>How membership and approval work</summary>
            <div class="stack">
              <p>Each world divides its workforce among the eight factions. Class, garrison size and the realm’s ethos shape the split. Each point of an element adds 60% to its faction’s weight before the split.</p>
              <p>Meeting a demand raises base approval from 35% to 65%. Each point of the faction’s element adds 15 points and each opposing point subtracts 15. Ministry representation adds 10. Approval stops at 100%.</p>
            </div>
          </details>
        </div>
        ${buttons(d, 'Court view', ['All factions', 'Unmet demands', 'Personalities'], view, n => {
          view = n
        })}
        ${
          view === 2
            ? personalities(d, filter, offset, (n, start) => {
                filter = n
                offset = start
                d.refresh()
              })
            : html`
          ${view === 1 && !unmet ? html`<p>Every faction’s demand is met.</p>` : nothing}
          ${groups.map((b, k) => {
            if (view === 1 && b.met) return nothing
            const [symbol, name, group, demand, color] = elements[k]!
            const rival = groups[k ^ 1]!.intensity
            return html`<div class="card" style="--mark:${color};border-left:3px solid var(--mark)">
              <div class="ticker"><strong>${symbol} · ${group}</strong>
              <small>${b.people.toLocaleString('en-US')} ${b.people === 1 ? 'member' : 'members'} · ${total ? Math.round((100 * b.people) / total) : 0}%</small></div>
              <div class="ticker">
                <span style="color:var(--mark);flex:1 1 72px;align-self:center">${track(b.approval, 100)}</span>
                <b>${b.approval}% approval</b>
              </div>
              <p><b class=${b.met ? 'gain' : 'loss'}>${b.met ? 'Met' : 'Unmet'}</b> · ${demand}</p>
              <small>${[b.met ? '65 base' : '35 base', b.intensity && name + ' +' + 15 * b.intensity, rival && elements[k ^ 1]![1] + ' −' + 15 * rival, b.minister && 'Minister +10'].filter(Boolean).join(' · ')}</small>
            </div>`
          })}
        `
        }
        `
        }
      </section>`
    },
  }
}

export function dietApps(d: Desk): DesktopApp[] {
  return [ethos(d), parties(d)]
}
