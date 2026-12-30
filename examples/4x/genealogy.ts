import { html, css } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { date, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import { ensureFamilies, living, setCourtship, spouse, years } from '@4xsimulator/sdk/lineage'
import { advance } from '@4xsimulator/sdk/campaign'
import { familyChart } from '@4xsimulator/sdk/family-chart'
import { familyStats } from '@4xsimulator/sdk/pedigree'
import { kinship } from '@4xsimulator/sdk/kinship'
import { familyEvents } from '@4xsimulator/sdk/chronicle'
import { successionInfo } from '@4xsimulator/sdk/title-claims'
import { shield } from '@4xsimulator/sdk/court-ui'
import { face } from '@4xsimulator/sdk/court'
import { choose } from '@4xsimulator/sdk/leaders'

const modes = ['off', 'rulers', 'realm', 'galaxy'] as const
const scopes = ['Off', 'Rulers only', 'Within realms', 'Across realms']
const durations = [1, 5, 25, 50]
const tabs = ['Tree', 'Generations', 'Kinship', 'Life & titles'] as const
type Tab = (typeof tabs)[number]
type Select = (id: number) => void

export const genealogyStyles = css`
 .genealogy{--plate:#13293a;--gold:#ffda99}
 .genealogy .house{display:flex;align-items:center;gap:10px}
 .genealogy .house>div{min-width:0;flex:1}
 .genealogy .house .browse{display:flex;gap:6px;flex:none}
 .genealogy .house button{white-space:nowrap}
 .genealogy .house h2{margin:0;color:var(--gold);font:600 22px/1.2 Georgia,serif}
 .genealogy .house button,.genealogy .sections button{padding:6px 9px}
 .genealogy .sections{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}
 .genealogy .sections button{min-width:0}
 .genealogy .branch{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,204px),1fr));gap:6px}
 .genealogy .kin{white-space:normal;line-height:1.3}
 .genealogy .kin small{font-size:12px;margin-top:2px}
 .genealogy .counts{display:flex;flex-wrap:wrap;justify-content:center;gap:5px 16px;color:var(--ui-muted);font-size:13px}
 .genealogy .counts b{color:var(--gold);font-size:15px;font-variant-numeric:tabular-nums}
 .genealogy .period{display:grid;grid-template-columns:minmax(0,1.65fr) minmax(0,1fr) auto;align-items:end;gap:8px}
 .genealogy .run{padding-top:11px;border-top:1px solid #98c9da42}
 .genealogy .run small{line-height:1.36}
 .genealogy .dated{display:grid;grid-template-columns:78px minmax(0,1fr);align-items:baseline;gap:10px;padding:7px 0;border-bottom:1px solid #bddbff1a;font-size:13px}
 .genealogy time{font:12px ui-monospace,monospace;color:var(--gold)}
 .genealogy .dated button{justify-content:start;text-align:left;padding:5px 8px;white-space:normal}
 .genealogy .path{display:grid;gap:4px;justify-items:stretch}
 .genealogy .path small{padding-left:15px}
 .genealogy .path button{justify-content:start;text-align:left;white-space:normal}
 .genealogy .result{font:600 20px/1.3 Georgia,serif;color:var(--gold)}
 @container(max-width:435px){
   .genealogy .sections{grid-template-columns:repeat(2,minmax(0,1fr))}
   .genealogy .house{gap:6px;flex-wrap:wrap}
   .genealogy .house .browse{flex:1 0 100%}
   .genealogy .house button{flex:1}
   .genealogy .period{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr)}
   .genealogy .period button{grid-column:1/-1}
   .genealogy .house h2{font-size:19px}
 }
`

function life(g: Galaxy, id: number, select: Select) {
  const a = g.archive!,
    p = a.people[id]!
  const claims = successionInfo(g, id)
  const events = familyEvents(g, id)
  return html`<p>${living(p) ? (p.ill ? 'Ill' : 'Living') : 'Deceased'} · ${years(g, p)} years · ${a.faiths[p.faith]!.name}
    ${p.adopted.length ? ' · Adopted into House ' + p.house : !p.legitimate ? ' · Born outside marriage' : ''}</p>
    ${
      claims.length
        ? html`<h3>Titles & succession</h3>${claims.map(c => {
            const t = a.titles[c.title]!,
              other = c.holder ? c.next : t.holder
            return html`<div class="stack"><b>${t.name} · ${g.factions[t.realm]!.name}</b>
        <small>${c.holder ? 'Current holder' : 'No. ' + c.rank + ' in line'} · ${c.rule}</small>
        ${other === null ? html`<small>No eligible successor</small>` : html`<button @click=${() => select(other)}>${c.holder ? 'Next' : 'Holder'} · ${a.people[other]!.name}</button>`}</div>`
          })}`
        : null
    }
    <h3>Life events</h3>
    <div>${events.map(
      e => html`<div class="dated"><time>${date(e.turn)}</time>
      ${e.other === undefined ? html`<span>${e.text}</span>` : html`<button @click=${() => select(e.other!)}>${e.text} →</button>`}</div>`,
    )}</div>`
}

function compare(g: Galaxy, id: number, other: number, select: Select, find: () => void, swap: () => void) {
  const a = g.archive!,
    p = a.people[other]
  if (!p) return html`<small>No other people on record.</small>`
  const result = kinship(a, id, other)
  return html`<div class="row"><button class="kin" @click=${find}>${face(g, other, 38)}
    <span>${p.name}<small>Change comparison · #${other}</small></span></button>
    <button @click=${swap}>Swap people</button></div>
    <div><small>${p.name} in relation to ${a.people[id]!.name}</small>
    <div class="result">${result.label}</div></div>
    ${
      result.common.length && !result.common.includes(id) && !result.common.includes(other)
        ? html`<small>Nearest shared ancestry · ${result.common.map(k => a.people[k]!.name).join(' and ')}</small>`
        : null
    }
    ${
      result.path.length
        ? html`<div class="path">${result.path.map(
            (k, i) => html`
      ${i ? html`<small>↓ ${result.steps[i - 1]}</small>` : null}
      <button @click=${() => select(k)}>${face(g, k, 28)} ${a.people[k]!.name} · #${k}</button>`,
          )}</div>`
        : html`<small>The archive has no family path between these people.</small>`
    }`
}

export function genealogyApp(d: Desk): DesktopApp {
  const trail: number[] = []
  let tab: Tab = 'Tree',
    comparison = -1,
    duration = 1,
    seed = -1,
    query = '',
    page = 0
  let finding: 'person' | 'comparison' | undefined
  return {
    id: 'genealogy',
    title: 'Genealogy',
    icon: 'layers',
    width: 610,
    description:
      'Trace family trees, compare relatives, follow heirs and simulate generations of court marriages.',
    view() {
      const g = d.game,
        a = g.archive
      if (!a)
        return html`<section class="instrument"><p>This galaxy predates family records.</p>
        <button @click=${() => d.edit(ensureFamilies, 'Founded the houses')}>Found houses</button></section>`
      if (seed !== g.seed) {
        seed = g.seed
        trail.length = 0
        comparison = -1
        finding = undefined
      }
      const realm = d.realm !== undefined && g.factions[d.realm] ? d.realm : g.player
      const ruler = a.titles.find(t => t.realm === realm && t.seat < 0)?.holder ?? -1
      const id =
        d.person !== undefined && a.people[d.person]
          ? d.person
          : ruler >= 0
            ? ruler
            : Math.max(
                0,
                a.people.findIndex(p => p.realm === realm),
              )
      const p = a.people[id]!,
        f = g.factions[p.realm]!
      const stats = familyStats(a, id)
      const other =
        [
          comparison,
          stats.levels[1]?.[0],
          stats.levels[0]?.[0],
          stats.siblings[0],
          spouse(a, id),
          p.parents[0],
          0,
          1,
        ].find(k => k !== undefined && k !== id && a.people[k]) ?? -1
      const previous = trail.findLastIndex(k => k !== id && !!a.people[k])
      const select = (k: number, next: Tab = 'Tree', back = false) => {
        if (back) trail.length = previous
        else if (k !== id) {
          trail.push(id)
          if (trail.length > 64) trail.shift()
        }
        d.person = k
        d.realm = a.people[k]!.realm
        d.titleIndex = 0
        tab = next
        finding = undefined
        d.refresh()
      }
      const find = (which: 'person' | 'comparison') => {
        finding = finding === which ? undefined : which
        query = ''
        page = 0
        d.refresh()
      }
      const card = (k: number, onClick: Select = select) => {
        const v = a.people[k]!
        return html`<button class="kin" @click=${() => onClick(k)}>${face(g, k, 34)}
          <span>${v.name} · #${k}<small>${g.factions[v.realm]!.name} · ${living(v) ? 'Age ' : 'Died at '}${years(g, v)}</small></span></button>`
      }
      const directory = () => {
        const term = query.trim().toLowerCase()
        const matches = a.people.flatMap((v, k) =>
          (finding !== 'comparison' || k !== id) &&
          (term.startsWith('#')
            ? '#' + k === term
            : [v.name, v.house, g.factions[v.realm]!.name].some(s => s.toLowerCase().includes(term)))
            ? [k]
            : [],
        )
        const start = Math.min(page, Math.max(0, Math.ceil(matches.length / 10) - 1)) * 10
        const pick = (k: number) => {
          if (finding === 'person') return select(k)
          comparison = k
          finding = undefined
          d.refresh()
        }
        return html`<label>${finding === 'person' ? 'Find a person' : 'Compare with'}
          <input type="search" placeholder="Name, house, realm or #ID" .value=${query} @input=${(
            e: Event,
          ) => {
            query = (e.currentTarget as HTMLInputElement).value
            page = 0
            d.refresh()
          }}></label>
          <div class="row"><small>${matches.length ? start + 1 + '–' + Math.min(start + 10, matches.length) + ' of ' + matches.length : 'No matches'}</small>
          ${
            matches.length > 10
              ? html`<button ?disabled=${!start} @click=${() => {
                  page = start / 10 - 1
                  d.refresh()
                }}>Previous</button>
            <button ?disabled=${start + 10 >= matches.length} @click=${() => {
              page = start / 10 + 1
              d.refresh()
            }}>Next</button>`
              : null
          }
          <button @click=${() => {
            finding = undefined
            d.refresh()
          }}>Cancel</button></div>
          <div class="branch">${matches.slice(start, start + 10).map(k => card(k, pick))}</div>`
      }
      const group = (label: string, ids: number[]) =>
        ids.length
          ? html`<h3>${label} · ${ids.length}</h3>
        <div class="branch">${ids.slice(0, 12).map(k => card(k))}</div>
        ${ids.length > 12 ? choose('More ' + label.toLowerCase(), ['Choose a person', ...ids.slice(12).map(k => a.people[k]!.name + ' · #' + k)], 0, n => n && select(ids[n + 11]!)) : null}`
          : null
      const content = () => {
        if (finding) return directory()
        switch (tab) {
          case 'Tree':
            return html`${familyChart(g, id, select)}
            <div class="counts"><span><b>${stats.ancestors.length}</b> ancestors</span><span><b>${stats.siblings.length}</b> siblings</span><span><b>${stats.descendants.length}</b> descendants</span></div>`
          case 'Generations':
            return html`<p>Birth and adoptive ties count once per person. The longest line extends ${stats.generations} ${stats.generations === 1 ? 'generation' : 'generations'} below ${p.name}.</p>
            ${stats.ancestorLevels.map((level, i) => group(['Parents', 'Grandparents', 'Great-grandparents'][i] ?? 'Generation −' + (i + 1), level))}
            ${group('Siblings', stats.siblings)}
            ${stats.levels.map((level, i) => group(['Children', 'Grandchildren', 'Great-grandchildren'][i] ?? 'Generation +' + (i + 1), level))}
            ${!stats.descendants.length ? html`<small>No recorded descendants.</small>` : null}`
          case 'Kinship':
            return compare(
              g,
              id,
              other,
              select,
              () => find('comparison'),
              () => {
                comparison = id
                select(other, 'Kinship')
              },
            )
          case 'Life & titles':
            return life(g, id, select)
        }
      }
      const mode = modes.indexOf(a.families ? (a.courtship ?? 'rulers') : 'off')
      const span = durations[duration]!
      const run = () => {
        d.speed = 0
        if (
          d.edit(
            draft => advance(draft, span * 12),
            'Advanced the galaxy by ' + span + (span === 1 ? ' year' : ' years'),
          )
        ) {
          // Retain this person even when a planet changes hands or their title passes on.
          d.person = id
          d.realm = p.realm
          d.refresh()
        }
      }
      const since = Math.max(0, g.turn - span * 12)
      return html`<section class="instrument genealogy" data-panel="genealogy">
        <div class="house">${shield(f, 37)}
          <div><h2>${p.name}</h2><small>House ${p.house} · ${f.name} · #${id}</small></div>
          <div class="browse">${previous >= 0 ? html`<button title=${'Back to ' + a.people[trail[previous]!]!.name} @click=${() => select(trail[previous]!, 'Tree', true)}>← Back</button>` : null}
          <button @click=${() => find('person')}>Find person</button></div>
        </div>
        <div class="sections">${tabs.map(
          t =>
            html`<button aria-pressed=${!finding && t === tab} @click=${() => {
              tab = t
              finding = undefined
              d.refresh()
            }}>${t}</button>`,
        )}</div>
        ${content()}
        ${
          finding
            ? null
            : html`<div class="stack run">
          <div class="period">
            ${choose('Automatic courtship', scopes, mode, i => d.edit(draft => setCourtship(draft, modes[i]!), 'Courtship · ' + scopes[i]))}
            ${choose(
              'Time span',
              durations.map(n => n + (n === 1 ? ' year' : ' years')),
              duration,
              i => {
                duration = i
                d.refresh()
              },
            )}
            <button class="primary" @click=${run}>Advance galaxy</button>
          </div>
          <small>${['Existing pregnancies continue. No new automatic matches.', 'Only hereditary rulers arrange their families.', 'Courtiers seek partners in their own realms.', 'Courtiers favor matches with other realms.'][mode]} All empires advance together.</small>
          ${g.turn ? html`<small>Since ${date(since)} · ${a.unions.filter(u => u.from > since).length} marriages · ${a.people.filter(v => v.born > since).length} births · ${a.people.filter(v => v.died !== null && v.died > since).length} deaths</small>` : null}
        </div>`
        }
      </section>`
    },
  }
}
