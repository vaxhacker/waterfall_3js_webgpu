import { html } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import type { Desk } from '@4xsimulator/sdk/model'
import { adult, ensureFamilies, type Title } from '@4xsimulator/sdk/lineage'
import { face } from '@4xsimulator/sdk/court'
import { shield } from '@4xsimulator/sdk/court-ui'
import { choose } from '@4xsimulator/sdk/leaders'
import { lordship, territorialTitle } from '@4xsimulator/sdk/domains'
import { appease, dues, grantFief, superior } from '@4xsimulator/sdk/fealty'
import { levy, muster } from '@4xsimulator/sdk/muster'
import { figures, signed, track } from '@4xsimulator/sdk/finance-ui'

export function feudalApp(d: Desk): DesktopApp {
  let planetary = false
  let draft: { key: string; person: number; tax: number; service: number } | undefined

  return {
    id: 'feudal',
    title: 'Feudalism',
    icon: 'layers',
    width: 478,
    description: 'Trace fealty from the crown to each colony, grant fiefs and call up levies.',
    view() {
      const g = d.game,
        a = g.archive
      if (!a)
        return html`<section class="instrument" data-panel="feudal">
        <p>Found the ruling houses to grant titles and negotiate contracts.</p>
        <button @click=${() => d.edit(ensureFamilies, 'Founded the houses')}>Found houses</button>
      </section>`

      const id = d.realm !== undefined && g.factions[d.realm] ? d.realm : g.player
      const f = g.factions[id]!
      const titles = a.titles.filter(t => t.realm === id)
      const crown = titles.find(t => t.seat < 0)
      const seats = g.systems.flatMap((s, i) => {
        const worlds = s.planets.flatMap((p, j) => (p.owner === id ? [{ p, j }] : []))
        return worlds.length ? [{ s, i, worlds }] : []
      })
      const header = html`<div class="portrait-picker">${shield(f, 44)}
        ${choose(
          'Realm',
          g.factions.map(v => v.name),
          id,
          n => {
            d.realm = n
            d.person = -1
            d.titleIndex = 0
            draft = undefined
            d.refresh()
          },
        )}
      </div>`
      if (!crown)
        return html`<section class="instrument" data-panel="feudal">${header}
        <p>This realm has no crown in the title register.</p>
      </section>`
      const seat = seats.find(v => v.i === d.system) ?? seats[0]
      if (!seat)
        return html`<section class="instrument" data-panel="feudal">${header}
        <p>${f.name} must settle a world before granting a fief.</p>
        <button @click=${() => d.open?.('council')}>Council</button>
      </section>`

      const { i, s, worlds } = seat
      const colony = worlds.find(v => i === d.system && v.j === d.planet) ?? worlds[0]!
      const { p, j } = colony
      const system = lordship(g, i, id)
      const planet = titles.find(t => t.seat === i && t.world === j)
      const title = planetary ? planet : system
      const world = planetary ? j : -1
      const liege = title ? superior(g, title) : planetary ? (system ?? crown) : crown
      const oath = title?.oath
      const personName = (k: number) => a.people[k]?.name ?? 'Vacant'
      const openTitle = (t: Title, app: 'family' | 'dynasty') => {
        d.select(i, j)
        d.realm = app === 'family' ? (a.people[t.holder]?.realm ?? id) : id
        d.titleIndex = d.realm === id ? titles.indexOf(t) : 0
        d.person = t.holder
        d.open?.(app)
      }
      const rank = (depth: number, label: string, t: Title | undefined, place: string) => {
        const owner = t && a.people[t.holder]
        return html`<div style=${'margin-left:' + depth * 14 + 'px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:5px'}>
          <button class="kin" aria-pressed=${depth > 0 && planetary === (depth === 2)}
            @click=${() => {
              if (depth === 0) return openTitle(crown, 'dynasty')
              planetary = depth === 2
              d.refresh()
            }}>
            ${owner && t ? face(g, t.holder, 39) : shield(f, 32)}
            <span><small>${label} · ${t?.name ?? place}</small>
              ${owner?.name ?? (t ? 'Vacant' : 'Grant a new title')}
              ${t?.oath ? html`<small class=${t.oath.loyalty < 25 ? 'danger' : ''}>${t.oath.loyalty} loyalty · ${t.oath.tax}% tax · ${t.oath.levy}% levy</small>` : null}
            </span>
          </button>
          ${
            t
              ? html`<div class="stack">
            ${owner ? html`<button aria-label=${'Genealogy of ' + owner.name} @click=${() => openTitle(t, 'family')}>Family</button>` : null}
            <button aria-label=${'Title · ' + t.name} @click=${() => openTitle(t, 'dynasty')}>Title</button>
          </div>`
              : null
          }
        </div>`
      }

      const adults = a.people.flatMap((q, k) => (q.realm === id && adult(g, k) ? [k] : []))
      const key = [g.seed, id, i, world, title?.holder, liege?.holder, oath?.tax, oath?.levy].join('/')
      if (draft?.key !== key || !adults.includes(draft.person)) {
        const incumbent = title?.holder ?? -1
        const person =
          adults.includes(incumbent) && incumbent !== liege?.holder
            ? incumbent
            : (adults.find(k => k !== liege?.holder && k !== crown.holder) ??
              adults.find(k => k !== liege?.holder) ??
              adults[0] ??
              -1)
        draft = { key, person, tax: oath?.tax ?? 40, service: oath?.levy ?? 40 }
      }
      const terms = draft
      const { person, tax, service } = terms
      const loyalty = title?.holder === person ? (oath?.loyalty ?? 70) : 70
      const monthly = Math.round((80 - tax - service) / 20)
      const direct = person === liege?.holder
      const unchanged = title?.holder === person && oath?.tax === tax && oath?.levy === service
      // Use the same rounded shares as the monthly ledger, including refusals.
      const offer = { tax, levy: service, loyalty, coffers: oath?.coffers ?? 0 }
      const proposal = { ...(title ?? crown), holder: person, seat: i, world, oath: offer }
      const retained = dues(g, proposal)
      const remitted = dues(g, { ...proposal, oath: { ...offer, tax: 0 } }) - retained
      const call = levy(g, i, j)
      const grant = () => {
        if (
          d.edit(next => grantFief(next, id, i, world, person, tax, service), 'Signed the feudal contract')
        ) {
          draft = undefined
          d.refresh()
        }
      }

      return html`<section class="instrument finance" data-panel="feudal" style="--mark:#ffda96;--plate:#39213c">
        ${header}
        <div class="grid">
          ${choose(
            'System',
            seats.map(v => v.s.name),
            seats.indexOf(seat),
            n => {
              const next = seats[n]!
              d.select(next.i, next.worlds[0]!.j)
            },
          )}
          ${choose(
            'Planet',
            worlds.map(v => v.p.name),
            worlds.indexOf(colony),
            n => {
              planetary = true
              d.select(i, worlds[n]!.j)
            },
          )}
        </div>
        <div class="card" style="background:linear-gradient(130deg,#381d33,#161e3a);border-color:#ab8255">
          <div class="ticker"><h3>Chain of fealty</h3><small>Treasury · ${f.credits} mana</small></div>
          ${rank(0, 'Crown', crown, f.name)}
          ${rank(1, 'System lord', system, territorialTitle(g, i, id))}
          ${rank(2, 'Planetary lord', planet, p.name)}
        </div>

        ${
          oath && title
            ? html`<div class="card">
          <h3>${title.name} · Signed terms</h3>
          ${figures(['Loyalty', oath.loyalty + ' / 100'], ['Lord keeps', dues(g, title) + ' mana / mo'], ['Coffers', oath.coffers])}
          <div class=${oath.loyalty < 25 ? 'loss' : 'gain'}>${track(oath.loyalty, 100)}</div>
          ${
            title.holder === liege?.holder || title.holder < 0
              ? html`<small>Contract suspended until a separate lord holds this title.</small>`
              : html`<small class=${oath.loyalty < 25 ? 'danger' : ''}>${
                  oath.loyalty < 25
                    ? 'This lord refuses taxes and levies until loyalty reaches 25.'
                    : 'Below 25 loyalty, the lord withholds taxes and troops.'
                }</small>`
          }
          <button ?disabled=${oath.loyalty >= 100 || title.holder < 0 || title.holder === liege?.holder}
            @click=${() => d.edit(next => appease(next, next.archive!.titles[a.titles.indexOf(title)]!), 'Sent a gift')}>
            Send gift · 40 mana · +${Math.min(20, 100 - oath.loyalty)} loyalty
          </button>
        </div>`
            : null
        }

        <div class="card">
          <h3>${planetary ? p.name : s.name} · ${planetary ? 'Planetary' : 'System'} contract</h3>
          <p>Granted by ${personName(liege?.holder ?? -1)} · ${liege?.name}</p>
          ${
            person < 0
              ? html`<p>No living adults are eligible in this realm.</p>`
              : html`
            <div class="portrait-picker">${face(g, person, 46)}
              ${choose(
                'Grant to',
                adults.map(k => personName(k) + ' · House ' + a.people[k]!.house),
                adults.indexOf(person),
                n => {
                  terms.person = adults[n]!
                  d.refresh()
                },
              )}
            </div>
            <div class="grid">
              ${numberField(
                'Tax %',
                tax,
                0,
                100,
                'Tax owed to the liege',
                n => {
                  terms.tax = n
                  d.refresh()
                },
                true,
              )}
              ${numberField(
                'Levy %',
                service,
                0,
                100,
                'Share of soldiers owed',
                n => {
                  terms.service = n
                  d.refresh()
                },
                true,
              )}
            </div>
            ${
              direct
                ? html`<small>Direct rule suspends the contract. The ruler keeps full levy rights.</small>`
                : html`<div class="ticker">
                <small>${unchanged ? 'Current' : 'Proposed'} monthly shares</small>
                <b>${remitted} mana tax · ${retained} mana retained</b>
              </div>
              <small>Loyalty · ${loyalty} on signing · ${signed(monthly)} per month (0–100)</small>`
            }
            <div class="row">
              <button ?disabled=${!tax && !service} @click=${() => {
                terms.tax = Math.max(0, tax - 10)
                terms.service = Math.max(0, service - 10)
                d.refresh()
              }}>Relief · −10 points each</button>
              <button class="primary" ?disabled=${unchanged} @click=${grant}>
                ${title?.holder === person && oath ? 'Revise contract' : 'Grant fief'}
              </button>
            </div>
          `
          }
        </div>
        <div class="card">
          <h3>Levy · ${p.name}</h3>
          <p>${call.t?.name} · ${call.ruler?.name ?? 'Vacant'} · ${p.troops[id]} stationed</p>
          ${!planetary && planet ? html`<small>The planetary lord sets this colony’s levy.</small>` : null}
          ${call.issue ? html`<small>${call.issue}</small>` : null}
          <button ?disabled=${!!call.issue} @click=${() => d.edit(next => muster(next, i, j), 'Raised the levy')}>
            Raise levy · ${call.force} soldiers
          </button>
        </div>
        <div class="row">
          <button @click=${() => d.open?.('council')}>Council</button>
          <button @click=${() => {
            d.select(i, j)
            d.open?.('landing')
          }}>Armies & landings</button>
          <button @click=${() => d.open?.('wars')}>Wars</button>
        </div>
      </section>`
    },
  }
}
