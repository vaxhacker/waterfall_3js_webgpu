import { html } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { date, type Desk, type War } from '@4xsimulator/sdk/model'
import { shield } from '@4xsimulator/sdk/court-ui'
import { choose } from '@4xsimulator/sdk/leaders'
import {
  acceptable,
  causes,
  declare,
  peace,
  rewards,
  terms,
  truce,
  warBetween,
  warScore,
} from '@4xsimulator/sdk/fealty'
import { feudalApp } from '@4xsimulator/sdk/fiefs'

export function feudalApps(d: Desk): DesktopApp[] {
  let page: 'active' | 'new' | 'history' | undefined
  let attacker = -1,
    defender = -1,
    cause = 0,
    objective = ''
  let selected = '',
    term = 0,
    months = 24
  const key = (w: War) => [w.attacker, w.defender, w.start].join('/')
  const inspect = (w: War, choice = 0) => {
    selected = key(w)
    term = choice
    page = 'active'
    d.refresh()
  }
  const updateDeclaration = () => {
    page = 'new'
    d.refresh()
  }
  const countdown = (until: number) => {
    const n = until - d.game.turn
    return 'Truce until ' + date(until) + ' · ' + n + (n === 1 ? ' month left' : ' months left')
  }
  const locate = (i: number, j: number) => {
    const s = d.game.systems[i],
      p = s?.planets[j]
    return s && p
      ? html`<button @click=${() => d.select(i, j)}>Locate ${p.name} · ${s.name}</button>`
      : html`<small>No planetary objective remains.</small>`
  }
  const declaration = () => {
    const g = d.game
    const ids = g.factions.flatMap((f, i) => (f.extinct ? [] : [i]))
    if (ids.length < 2) return html`<p>War requires two active realms.</p>`
    const a = [attacker, d.realm ?? -1, g.player].find(i => ids.includes(i)) ?? ids[0]!
    const rivals = ids.filter(i => i !== a)
    const b = rivals.includes(defender) ? defender : rivals[0]!
    const worlds = g.systems.flatMap((s, i) =>
      s.planets.flatMap((p, j) =>
        p.owner === b ? [{ i, j, id: i + '/' + j, name: p.name + ' · ' + s.name }] : [],
      ),
    )
    const target =
      worlds.find(p => p.id === objective) ??
      worlds.find(p => p.i === d.system && p.j === d.planet) ??
      worlds[0]
    const existing = warBetween(g, a, b),
      remaining = truce(g, a, b)
    const blocked = existing
      ? 'These realms are already at war.'
      : remaining
        ? countdown(g.turn + remaining)
        : !target
          ? 'The defender needs a colony to serve as the objective.'
          : cause === 2 && g.factions[a]!.liege === b
            ? 'Win independence before trying to make your liege a vassal.'
            : cause === 3 && g.factions[a]!.liege !== b
              ? 'To win independence, choose your liege as the defender.'
              : cause === 4 && g.archive?.states[a] === g.archive?.states[b]
                ? 'Holy war requires different state faiths.'
                : ''
    const party = (label: string, options: number[], id: number) => html`
      <div class="portrait-picker">${shield(g.factions[id]!, 36)}
        ${choose(
          label,
          options.map(i => g.factions[i]!.name),
          options.indexOf(id),
          n => {
            if (id === a) {
              attacker = options[n]!
              defender = attacker === b ? a : b
            } else defender = options[n]!
            objective = ''
            updateDeclaration()
          },
        )}
      </div>`
    const start = () => {
      if (!target || blocked) return
      if (d.edit(game => declare(game, a, b, cause, target.i, target.j), 'War declared')) {
        const w = warBetween(d.game, a, b)
        if (w) inspect(w)
      }
    }
    return html`
      <div class="card">
        <h3>Declaration of war · ${date(g.turn)}</h3>
        ${party('Attacker', ids, a)}
        ${party('Defender', rivals, b)}
        <small>Current treaty · ${g.treaties[a]![b]}</small>
      </div>
      <div class="card">
        ${choose('Cause for war', causes, cause, n => {
          cause = n
          updateDeclaration()
        })}
        <strong>${rewards[cause]}</strong>
        ${
          target
            ? html`
          ${choose(
            'Objective planet',
            worlds.map(p => p.name),
            worlds.indexOf(target),
            n => {
              objective = worlds[n]!.id
              updateDeclaration()
            },
          )}
          ${locate(target.i, target.j)}
          <small>Holding the objective adds 60 points to the attacker’s war score.</small>`
            : null
        }
      </div>
      ${blocked ? html`<p class="danger">${blocked}</p>` : null}
      ${
        existing
          ? html`<button @click=${() => inspect(existing)}>Review conflict</button>`
          : html`<button class="primary" ?disabled=${!!blocked} @click=${start}>Declare war</button>`
      }
    `
  }
  const campaign = (active: War[]) => {
    const g = d.game
    const w = active.find(item => key(item) === selected) ?? active[0]
    if (!w) return html`<p>The realms are at peace. Choose New war to declare a conflict.</p>`
    const a = g.factions[w.attacker]!,
      b = g.factions[w.defender]!
    const p = g.systems[w.system]?.planets[w.planet]
    const { held, score, fatigue } = warScore(g, w)
    const offer = selected === key(w) ? term : 0
    const accepted = acceptable(g, w, offer)
    const lost = offer === 1 && (w.cause === 0 || w.cause === 4) && !held && p?.owner !== w.defender
    const consequence = [
      held ? 'Return ' + p!.name + ' to ' + b.name + '.' : 'End the war without payments or transfers.',
      a.name + ' · ' + rewards[w.cause],
      a.name + ' pays 60 credits to ' + b.name + '.',
      'Each realm keeps the worlds it currently holds.',
    ][offer]
    const settle = (force: boolean) => {
      if (d.edit(game => peace(game, w.attacker, w.defender, offer, months, force), 'Peace signed')) {
        page = 'history'
        selected = ''
        term = 0
        d.refresh()
      }
    }
    return html`
      ${choose(
        'Active conflict',
        active.map(
          v => g.factions[v.attacker]!.name + ' → ' + g.factions[v.defender]!.name + ' · ' + causes[v.cause],
        ),
        active.indexOf(w),
        n => inspect(active[n]!),
      )}
      <div class="card" style="background:linear-gradient(120deg,#361e32,#152544);border-color:#ac804c80">
        <h3>${causes[w.cause]} · Since ${date(w.start)}</h3>
        <div class="grid">
          <div class="portrait-picker">${shield(a)}<div><small>Attacker</small><div>${a.name}</div></div></div>
          <div class="portrait-picker">${shield(b)}<div><small>Defender</small><div>${b.name}</div></div></div>
        </div>
        <div class="row">
          <strong>War score ${score > 0 ? '+' : ''}${score}</strong>
          <small style="text-align:right">Fatigue ${fatigue}%</small>
        </div>
        <div aria-hidden="true" style="display:flex;height:7px;gap:2px;border-radius:4px;overflow:hidden">
          <i style="background:${a.color};flex:${100 + score}"></i>
          <i style="background:${b.color};flex:${100 - score}"></i>
        </div>
        <small>Positive scores favor the attacker. ${p ? 'Holding the objective adds 60 points.' : ''}</small>
        <strong>${rewards[w.cause]}</strong>
        ${p ? html`<p>Objective held by ${g.factions[p.owner]?.name ?? 'no realm'}</p>` : null}
        ${locate(w.system, w.planet)}
      </div>
      <div class="card">
        <h3>Peace negotiations</h3>
        ${choose('Peace terms', terms, offer, n => inspect(w, n))}
        <p>${consequence}</p>
        ${numberField(
          'Truce (months)',
          months,
          0,
          240,
          'Choose 0 to 240 months.',
          n => {
            months = n
            inspect(w, offer)
          },
          true,
        )}
        <small>${
          months
            ? 'A treaty signed now protects both realms until ' + date(g.turn + months) + '.'
            : 'Either realm may declare war again immediately.'
        }</small>
        ${
          lost
            ? html`<p class="danger">One of the warring realms must control the objective to enforce this demand.</p>`
            : accepted
              ? html`<strong>Both realms will sign.</strong>`
              : html`<p class="danger">Offer refused. Change the terms or impose the settlement without consent.</p>`
        }
        <div class="row">
          <button class="primary" ?disabled=${lost || !accepted} @click=${() => settle(false)}>Offer peace</button>
          <button ?disabled=${lost} @click=${() => settle(true)}>Enforce terms</button>
        </div>
      </div>
    `
  }
  const history = (ended: War[]) => {
    const g = d.game
    if (!ended.length) return html`<p>No peace agreements have been signed.</p>`
    return ended
      .sort((a, b) => b.end - a.end)
      .map(
        w => html`
      <div class="card">
        <h3>${terms[w.settlement]} · ${date(w.end)}</h3>
        <b>${g.factions[w.attacker]!.name} → ${g.factions[w.defender]!.name}</b>
        <small>${causes[w.cause]} · Began ${date(w.start)}</small>
        ${
          w.truce > g.turn
            ? html`<strong>${countdown(w.truce)}</strong>`
            : html`<small>${w.truce === w.end ? 'No truce' : 'Truce expired ' + date(w.truce)}</small>`
        }
        ${locate(w.system, w.planet)}
      </div>`,
      )
  }
  const warsApp: DesktopApp = {
    id: 'wars',
    title: 'Wars',
    icon: 'onward',
    width: 466,
    description: 'Declare war, track planetary objectives and negotiate peace or impose terms.',
    view() {
      const wars = d.game.wars ?? []
      const active = wars.filter(w => w.end < 0),
        ended = wars.filter(w => w.end >= 0)
      const current = page ?? (active.length ? 'active' : 'new')
      const tabs = [
        ['active', 'Wars · ' + active.length],
        ['new', 'New war'],
        ['history', 'History · ' + ended.length],
      ] as const
      return html`<section class="instrument" data-panel="wars" style="--mark:#ffce93;--plate:#3b2034">
        <div class="row" role="group" aria-label="War records">
          ${tabs.map(
            ([id, label]) => html`<button aria-pressed=${current === id}
            @click=${() => {
              page = id
              d.refresh()
            }}>${label}</button>`,
          )}
        </div>
        ${current === 'new' ? declaration() : current === 'active' ? campaign(active) : history(ended)}
      </section>`
    },
  }
  return [warsApp, feudalApp(d)]
}
