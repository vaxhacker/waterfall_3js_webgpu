import { html, nothing } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { date, type Desk } from '@4xsimulator/sdk/model'
import { monthLabel } from '@4xsimulator/sdk/chronometer'
import { answer, assessment, petition } from '@4xsimulator/sdk/decade'
import { sovereign } from '@4xsimulator/sdk/privileges'

const seal = html`<svg aria-hidden="true" width="68" height="74" viewBox="0 0 72 80" fill="none" stroke="#ebbe70" stroke-linejoin="round">
  <path d="M10 2h52v51L36 77 10 53Z" fill="#672840"/>
  <path d="M14 5h44v46L36 71 14 51Z" fill="#291e38"/>
  <path d="M5 2h62" stroke-width="3" stroke-linecap="round"/>
  <circle cx="36" cy="34" r="20" stroke-dasharray="1 3" stroke-width="2"/>
  <ellipse cx="36" cy="34" rx="32" ry="10" transform="rotate(-24 36 34)" stroke="#f6d6a1"/>
  <circle cx="64" cy="22" r="3" fill="#93ede3"/>
  <path d="M22 27l9 5 5-12 5 12 9-5-4 14H26Z" fill="#f3ca81"/>
  <path d="M26 44h20" stroke-width="2"/>
  <path d="M36 30l3 5-3 4-3-4Z" fill="#702943"/>
  <path d="M36 53l1.5 4.5L42 59l-4.5 1.5L36 65l-1.5-4.5L30 59l4.5-1.5Z" fill="#ffe7ad"/>
</svg>`

function heading(kicker: string, title: string, answered?: number) {
  return html`<header style="display:grid;grid-template-columns:auto minmax(0,1fr);gap:12px;align-items:center">
    ${seal}
    <div class="stack"><h3>${kicker}</h3>
      <h2 style="font:600 23px/1.14 Georgia,serif;margin:0">${title}</h2>
      ${
        answered === undefined
          ? nothing
          : html`<div role="progressbar" aria-label="Petitions answered"
        aria-valuenow=${answered} aria-valuemax="10" style="display:flex;gap:4px">
        ${Array.from({ length: 10 }, (_, i) => html`<span style="flex:1;height:3px;background:${i < answered ? 'var(--mark)' : '#ffda963b'}"></span>`)}
      </div>`
      }
    </div>
  </header>`
}

export function decadeApp(d: Desk, start: () => void, next: (months: number) => void): DesktopApp {
  let query = ''
  function search(value: string) {
    query = value
    d.refresh()
  }
  function chronicle(entries: string[]) {
    const term = query.trim().toLowerCase()
    const lines = entries.filter(line => !term || line.toLowerCase().includes(term)).reverse()
    return html`<section class="stack">
      <div class="row">
        <h3>Royal chronicle</h3>
        <small aria-live="polite" style="text-align:right">${term ? lines.length + ' of ' : ''}${entries.length} ${entries.length === 1 ? 'entry' : 'entries'}</small>
      </div>
      <div class="row">
        <input type="search" aria-label="Search chronicle" placeholder="Search names, years or rulings"
          style="flex:1 1 140px;font-size:16px" .value=${query}
          @input=${(e: Event) => search((e.currentTarget as HTMLInputElement).value)}>
        ${query ? html`<button style="flex:none" @click=${() => search('')}>Clear</button>` : nothing}
      </div>
      ${
        lines.length
          ? html`<ol class="stack" style="list-style:none;padding:0;margin:0">
            ${lines.map(line => {
              const stamp = /^\d+ · \d{2} · /.exec(line)?.[0] ?? ''
              return html`<li style="border-left:2px solid #eaca873d;padding:3px 0 3px 10px;font-size:13px;line-height:1.45">
                <strong>${stamp}</strong>${line.slice(stamp.length)}
              </li>`
            })}
          </ol>`
          : html`<p>${term ? 'No entries match your search.' : 'Your first ruling will open the chronicle.'}</p>`
      }
    </section>`
  }
  return {
    id: 'decade',
    title: 'First Decade',
    icon: 'star',
    width: 452,
    description: 'Inherit a troubled realm, rule on ten annual petitions and search the royal chronicle.',
    closed() {
      query = ''
    },
    view() {
      const g = d.game
      const reign = g.decade
      const plate = '--mark:#ffda96;--plate:#33263f;font-variant-numeric:tabular-nums'
      if (!reign)
        return html`<section class="instrument" data-panel="decade" style=${plate}>
          ${heading('Anno Domini 1600', 'A contested crown')}
          <div class="card">
            <span>You inherit a debt of <strong>600 mana</strong>. The court disputes your adopted heir. The Duke of the Crossing controls the silk road, and your analytical engine needs imported bearings.</span>
            <p>Rule on one petition each year. Can you pay the bonds, win the court over and keep the gold convoys flying?</p>
          </div>
          <button class="primary" @click=${() => {
            query = ''
            start()
          }}>Begin First Decade</button>
          <small>Starts a new galaxy in 1600. Your current history stays on its own branch.</small>
        </section>`

      const realm = g.factions[reign.realm]!
      const ruler = g.archive?.people[sovereign(g, reign.realm)]
      const decided = reign.answers.length
      const current = petition(g)
      const due = reign.start + decided * 12
      const finished = realm.extinct || (decided === 10 && g.turn >= due)
      return html`<section class="instrument" data-panel="decade" style=${plate}>
        ${heading(date(g.turn) + (ruler ? ' · ' + realm.name : ''), ruler?.name ?? realm.name, decided)}
        <div class="row">
          <span>Mana <strong>${realm.credits.toLocaleString('en-US')}</strong></span>
          <span>Debt <strong>${(realm.finance?.debt ?? 0).toLocaleString('en-US')}</strong></span>
          <span>Gold <strong>${(realm.vault?.[0] ?? 0).toLocaleString('en-US')}</strong></span>
        </div>
        ${
          current
            ? html`<section class="stack" aria-live="polite">
              <h3>Petition ${decided + 1} of 10 · ${date(due)}</h3>
              <h2 style="margin:0">${current.title}</h2>
              <div>${current.body}</div>
              <small>Choose one ruling. It takes effect immediately.</small>
              ${current.choices.map(
                (choice, i) => html`<button
                style="display:grid;grid-template-columns:minmax(0,1fr);text-align:left;white-space:normal;gap:2px;padding:10px 12px"
                aria-label=${choice.label} aria-describedby="decade-effect-${i}"
                @click=${() => {
                  d.speed = 0
                  d.edit(draft => answer(draft, i), choice.label)
                }}>
                  <strong>${choice.label}</strong><small id="decade-effect-${i}">${choice.effect}</small>
              </button>`,
              )}
            </section>`
            : finished
              ? nothing
              : html`<div class="card" role="status">
                <h3>${decided === 10 ? 'End of the decade' : 'Next petition'} · ${date(due)}</h3>
                <div>${monthLabel(due - g.turn)} remaining</div>
                <button class="primary" @click=${() => {
                  if (d.speed) d.speed = 0
                  else next(due - g.turn)
                }}>${d.speed ? 'Pause time' : decided === 10 ? 'Advance to verdict' : 'Advance to next petition'}</button>
                <small>Visit other apps to issue orders before the next hearing.</small>
              </div>`
        }
        <div class="card">
          <h3>${realm.extinct ? 'The crown has fallen' : finished ? 'Close of the decade · ' + date(due) : 'State of the realm'}</h3>
          <span>${assessment(g)}</span>
          <small>${g.treaties[reign.realm]![reign.rival]} with ${g.factions[reign.rival]!.name} · ${decided} of 10 petitions answered</small>
        </div>
        ${chronicle(reign.chronicle)}
      </section>`
    },
  }
}
