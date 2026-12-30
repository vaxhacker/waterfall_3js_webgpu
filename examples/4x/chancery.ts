import { html, nothing } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { face } from '@4xsimulator/sdk/court'
import { ballotRule } from '@4xsimulator/sdk/diet'
import { choose } from '@4xsimulator/sdk/leaders'
import { adult, ensureFamilies, governments, hereditary, line, rule, years } from '@4xsimulator/sdk/lineage'
import { note, type Desk, type Faction, type Galaxy } from '@4xsimulator/sdk/model'
import {
  charters,
  civicCost,
  enact,
  parent,
  seat,
  sovereign,
  validTree,
  virtues,
} from '@4xsimulator/sdk/privileges'
import { empire } from '@4xsimulator/sdk/society-ui'

function fork(active: boolean) {
  return html`<svg width="100%" height="22" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true"
    style="display:block;color:${active ? 'var(--mark)' : '#7589a3'}">
    <path d="M50 0V10M24.5 22V14Q24.5 10 26 10H74Q75.5 10 75.5 14V22" fill="none"
      stroke="currentColor" stroke-width="1.5" stroke-dasharray=${active ? 'none' : '3 3'} vector-effect="non-scaling-stroke"/>
    <path fill="currentColor" d="M50 4L51.6 10 50 16 48.4 10Z"/>
  </svg>`
}

function office(g: Galaxy) {
  const i = g.player,
    f = g.factions[i]!,
    title = seat(g, i),
    k = sovereign(g, i)
  const ruler = g.archive!.people[k]
  const status = !ruler
    ? 'Vacant'
    : !adult(g, k)
      ? 'Regency'
      : f.airship?.passenger === k
        ? 'Aboard ' + f.airship.name
        : 'At court'
  return html`<div class="portrait-picker">
    ${ruler ? face(g, k, 62) : html`<strong style="font-size:34px">${f.emblem}</strong>`}
    <div><h3>${title?.name ?? 'Seat of power'} · ${status}</h3>
      <b style="font:600 20px Georgia,serif">${ruler?.name ?? 'No ruler'}</b>
      <p>${f.government}${ruler ? ' · Age ' + years(g, ruler) : ''}</p>
    </div>
  </div>`
}

function toll(f: Faction, amount: number) {
  const system = f.finance?.society.rules.system
  return system === 'Machine' || system === 'Hive'
    ? 'Pooled households pay no toll.'
    : 'Household tolls rise by ' + amount + ' mana per 100 working-age residents.'
}

function settlement(g: Galaxy, form: string) {
  const i = g.player,
    f = g.factions[i]!,
    archive = g.archive!,
    title = seat(g, i)
  const ballot = ballotRule({ ...f, government: form })
  const crown = hereditary(form)
  const law = form === f.government && title ? title.law : crown ? 'Eldest branch' : 'Appointment'
  const dynastic = crown && archive.inheritance && law !== 'Appointment'
  const heir = title && dynastic && !ballot ? line(archive, { ...title, law })[0] : undefined
  const succession = () => {
    if (ballot === 'Popular') return 'The people vote every four years and when the seat falls vacant.'
    if (ballot === 'Electors') return 'Up to seven electors choose the next ruler at succession.'
    if (dynastic)
      return heir === undefined ? 'No living heir in line.' : 'First in line · ' + archive.people[heir]!.name
    if (form === 'Council of Syndics') return 'Governors take precedence over other active leaders.'
    if (form === 'Arcane Despotate' || form === 'Chancery of Engines')
      return 'Scientists take precedence over other active leaders.'
    if (form === 'Theocracy') return 'An adult of the state faith takes precedence over active leaders.'
    return 'The first eligible active leader succeeds.'
  }
  const effect = (() => {
    switch (form) {
      case 'Council of Syndics':
        return 'Each colony gains 4 commerce. ' + toll(f, 35)
      case 'Chancery of Engines':
        return 'The analytical engine can run four extra turns per month.'
      case 'Arcane Despotate':
        return (
          'Each colony gains 1 science plus 1 per spell, up to 5. Bonus per colony · ' +
          Math.min(5, 1 + (f.codex?.magic.length ?? 0))
        )
      case 'Theocracy':
        return 'Colonies of the state faith suffer one point less hardship.'
      case 'Temple council':
        return 'A temple council satisfies the spiritualists.'
      case 'Imperial Diet':
        return 'A royal treasury supports the court. Electors fill the throne even when landed titles pass to heirs.'
      case 'Democracy':
        return 'Popular elections satisfy the egalitarians.'
      default:
        return crown ? 'A hereditary throne satisfies the hierarchists.' : ''
    }
  })()
  return html`<div>
    <div class="card" style="text-align:center;border-color:var(--mark)">
      <h3>${form === f.government ? 'In force' : 'Proposed'}</h3>
      <b style="font:600 20px Georgia,serif">${form}</b>
      ${effect ? html`<p>${effect}</p>` : nothing}
    </div>
    ${fork(true)}
    <div class="grid">
      <div class="card" style="align-content:start">
        <h3>Succession</h3>
        <b>${ballot || (dynastic ? law : 'Appointment')}</b>
        <p>${succession()}</p>
        ${crown && !archive.inheritance ? html`<small>Inheritance is suspended across the galaxy.</small>` : nothing}
      </div>
      <div class="card" style="align-content:start">
        <h3>Revenue</h3>
        <b>${crown ? 'Crown share' : 'Civil rule'}</b>
        <p>${crown ? 'The crown receives one fifth of gross surplus, rounded up, before other claims.' : 'No share of the commercial surplus goes to the crown.'}</p>
      </div>
    </div>
  </div>`
}

function government(d: Desk): DesktopApp {
  let proposal: { realm: number; current: string; form: string } | undefined
  return {
    id: 'government',
    title: 'Government',
    description: 'Compare forms of rule, succession and the crown’s share of colony income.',
    width: 454,
    icon: 'layers',
    closed() {
      proposal = undefined
    },
    view: () => {
      const g = d.game,
        i = g.player,
        f = g.factions[i]!
      const options = [...new Set([f.government, ...governments])]
      const form = proposal?.realm === i && proposal.current === f.government ? proposal.form : f.government
      const change = form !== f.government
      return html`<section class="instrument finance" data-panel="government" style="--mark:#ffdb92;--plate:#402b36">
        ${empire(d)}
        ${
          unavailable(d) ??
          html`
          ${office(g)}
          ${choose('Government', options, options.indexOf(form), n => {
            proposal = { realm: i, current: f.government, form: options[n]! }
            d.refresh()
          })}
          ${settlement(g, form)}
          ${
            change
              ? html`<div class="card">
            <p>Current holders keep their seats. Every title in this realm resets to <strong>${hereditary(form) ? 'Eldest branch' : 'Appointment'}</strong>.</p>
            <div class="row">
              <button @click=${() => {
                proposal = undefined
                d.refresh()
              }}>Cancel</button>
              <button class="primary" @click=${() => {
                const message = f.name + ' adopted ' + form + '.'
                if (
                  d.edit(v => {
                    rule(v, i, form)
                    note(v, message)
                  }, message)
                )
                  proposal = undefined
              }}>Adopt ${form}</button>
            </div>
          </div>`
              : html`<small>Choose a form of government to preview its effects. Realm charters survive a change of government. Personal seals stay with each ruler.</small>`
          }
        `
        }
      </section>`
    },
  }
}

function unavailable(d: Desk) {
  const g = d.game
  if (g.factions[g.player]!.extinct) return html`<p>Select a living empire to govern.</p>`
  if (!g.archive)
    return html`<div class="card">
    <p>This campaign predates the court registers. Found the ruling houses for all empires to record their titles.</p>
    <button @click=${() => d.edit(ensureFamilies, 'Founded the ruling houses')}>Found houses</button>
  </div>`
}

function seal(founding: boolean, held: boolean) {
  return html`<svg aria-hidden="true" viewBox="0 0 40 40" width="33" height="33"
    style="color:${held ? 'var(--mark)' : '#a1b5d0'}">
    <g stroke="currentColor" fill="none">
      <circle cx="20" cy="20" r="17" stroke-width="2" stroke-dasharray="1 2.05"/>
      <circle cx="20" cy="20" r="14.5" fill="currentColor" fill-opacity=${held ? 0.2 : 0.04}/>
      <path d="M20 1v6M20 33v6M1 20h6M33 20h6"/>
    </g>
    <path fill="currentColor" d=${
      founding
        ? 'M20 7L23 16 30 11 25 18 33 20 25 22 30 29 23 24 20 33 17 24 10 29 15 22 7 20 15 18 10 11 17 16Z'
        : 'M23 10A10.5 10.5 0 1 0 30 23 9 9 0 0 1 23 10M26 11L27 15 31 16 27 17 26 21 25 17 21 16 25 15Z'
    }/>
  </svg>`
}

function tree(d: Desk, personal: boolean) {
  const g = d.game,
    i = g.player,
    f = g.factions[i]!,
    k = sovereign(g, i)
  const ruler = g.archive!.people[k]
  const choices = personal ? virtues : charters
  const held = (personal ? ruler?.virtues : f.charters) ?? []
  const away = personal && k >= 0 && f.airship?.passenger === k
  const suspension = !personal
    ? ''
    : !ruler
      ? 'The seat is vacant. Only a seated ruler can hold personal seals.'
      : !adult(g, k)
        ? 'Personal seals and their effects are suspended until the ruler turns 18.'
        : away
          ? 'Court benefits and changes to personal seals pause until the ruler returns. Silver Tongue works abroad.'
          : ''

  function node(n: number) {
    const [name, effect] = choices[n]!,
      foundation = parent(n)
    const owned = held.includes(n),
      cost = civicCost(n)
    const requires = foundation >= 0 && !held.includes(foundation)
    let reason = ''
    if (!suspension) {
      if (owned && !validTree(held.filter(x => x !== n))) reason = 'Relinquish its branches first.'
      else if (requires) reason = 'Requires ' + choices[foundation]![0] + '.'
      else if (!owned && !validTree([...held, n])) reason = 'Relinquish a seal first.'
      else if (!owned && f.credits < cost) reason = 'Need ' + (cost - f.credits) + ' more mana.'
    }
    const paused = suspension && !(away && n === 5)
    const label = owned ? (paused ? 'Paused' : 'Held') : requires ? 'Locked' : ''
    const action = owned ? 'Relinquish' : 'Adopt'
    return html`<div class="card" data-civic=${n}
      style="text-align:center;grid-template-rows:auto auto 1fr auto;gap:5px;padding:8px;border-color:${owned ? 'var(--mark)' : '#98bbe32d'}">
      <div style="display:flex;align-items:center;justify-content:center;gap:5px;flex-wrap:wrap">
        ${seal(foundation < 0, owned)}
        ${foundation < 0 ? html`<small>Founding seal</small>` : nothing}
        ${label ? html`<strong>${label}</strong>` : nothing}
      </div>
      <b style="font:600 16px/1.16 Georgia,serif">${name}</b>
      <p>${!personal && n === 2 ? 'Guilds add 4 commerce per colony. ' + toll(f, 25) : effect.replace('commercial credit', 'commerce')}</p>
      <div class="stack">
        ${reason ? html`<small>${reason}</small>` : nothing}
        <button style="padding-inline:4px;white-space:normal;overflow-wrap:anywhere" class=${owned || reason || suspension ? '' : 'primary'}
          aria-label=${action + ' ' + name + (owned ? '' : ' for ' + cost + ' mana')}
          ?disabled=${!!(suspension || reason)}
          @click=${() => d.edit(v => enact(v, i, personal, n), (owned ? 'Relinquished ' : 'Adopted ') + name)}>
          ${action}${owned ? '' : ' · ' + cost + ' mana'}
        </button>
      </div>
    </div>`
  }

  return html`
    ${personal ? office(g) : html`<div class="ticker"><h3>${f.name}</h3><small>${f.government}</small></div>`}
    <div class="card">
      <div class="ticker">
        <strong>${held.length} / 3 ${personal ? 'personal' : 'realm'} seals</strong>
        <b>${f.credits.toLocaleString('en-US')} mana</b>
      </div>
      <p>${
        personal
          ? 'Personal seals stay with the ruler at succession. Travel pauses benefits at home.'
          : 'Charters stay in force through succession, regency and the ruler’s absence.'
      }</p>
      <p>Adopt a founding seal to unlock its two branches. Relinquishing a seal gives no refund.</p>
      ${suspension ? html`<strong class="loss">${suspension}</strong>` : nothing}
    </div>
    ${choices.map((choice, root) =>
      parent(root) < 0
        ? html`
      <div role="group" aria-label=${choice[0] + ' branch'}>
        ${node(root)}
        ${fork(held.includes(root))}
        <div class="grid">${choices.map((_, n) => (parent(n) === root ? node(n) : nothing))}</div>
      </div>`
        : nothing,
    )}
  `
}

function civics(d: Desk, personal: boolean): DesktopApp {
  const id = personal ? 'ruler-civics' : 'realm-civics'
  return {
    id,
    title: personal ? 'Ruler Civics' : 'Realm Civics',
    description: personal
      ? 'Choose personal seals for the reigning sovereign and see which benefits travel.'
      : 'Adopt lasting charters for commerce, estates, science and diplomacy.',
    icon: personal ? 'star' : 'link',
    width: 466,
    view: () => html`<section class="instrument finance" data-panel=${id}
      style=${personal ? '--mark:#ffd18d;--plate:#472734' : '--mark:#a5e5ff;--plate:#26375a'}>
      ${empire(d)}
      ${unavailable(d) ?? tree(d, personal)}
    </section>`,
  }
}

export function chanceryApps(d: Desk): DesktopApp[] {
  return [government(d), civics(d, false), civics(d, true)]
}
