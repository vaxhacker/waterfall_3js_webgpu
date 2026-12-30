import { html, nothing, svg } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { date, type Desk, type Galaxy } from '@4xsimulator/sdk/model'
import { choose } from '@4xsimulator/sdk/leaders'
import { cards, commission, decks, type Machine } from '@4xsimulator/sdk/privileges'
import { supplyPlans, type Plan } from '@4xsimulator/sdk/society'
import { empire } from '@4xsimulator/sdk/society-ui'
import { figures } from '@4xsimulator/sdk/finance-ui'

type Mill = Plan['mill']

function wheel(x: number, y: number, radius: number, angle: number) {
  return svg`<g transform="translate(${x} ${y}) rotate(${angle}) scale(${radius / 30})">
    <circle r="27" stroke="#ae7131" stroke-width="7" stroke-dasharray="4.6 4.825" fill="none"/>
    <circle r="25" stroke="url(#mill-brass)" stroke-width="4" fill="#101b24"/>
    ${[0, 60, 120, 180, 240, 300].map(
      a => svg`
      <path transform="rotate(${a})" d="M-4 0 -1.5 -18 -4 -24H4L1.5 -18 4 0Z" fill="url(#mill-brass)"/>`,
    )}
    <circle r="22" fill="none" stroke="#f5d397"/>
    <circle r="8" fill="url(#mill-brass)" stroke="#93562e"/>
    <circle r="4" fill="#26303a" stroke="#ffe9a6"/>
    <path d="M-2 2 2 -2" stroke="#c3af8f"/>
  </g>`
}

function instrument(mill: Mill) {
  const value = mill.trace.at(-1)
  const digits = value === undefined ? '––––' : String(value).padStart(4, '0')
  const angle = (270 * mill.turns) / mill.capacity
  return html`<svg viewBox="0 0 388 116" style="display:block;width:100%" role="img"
    aria-label=${`Register ${value ?? 'unfitted'}. ${mill.turns} of ${mill.capacity} turns.`}>
    <defs>
      <linearGradient id="mill-brass" x2="0" y2="1">
        <stop stop-color="#ffeab2"/><stop offset=".32" stop-color="#c38641"/>
        <stop offset=".53" stop-color="#fff0b8"/><stop offset="1" stop-color="#9c5b2c"/>
      </linearGradient>
      <linearGradient id="mill-drum" x2="0" y2="1">
        <stop stop-color="#613d28"/><stop offset=".23" stop-color="#d9a46b"/>
        <stop offset=".45" stop-color="#fff1bc"/><stop offset=".7" stop-color="#ecc080"/>
        <stop offset="1" stop-color="#593220"/>
      </linearGradient>
    </defs>
    <rect x="1" y="1" width="386" height="114" rx="12" fill="#101621" stroke="url(#mill-brass)" stroke-width="2"/>
    <path d="M6 18Q18 18 18 6H370Q370 18 382 18V98Q370 98 370 110H18Q18 98 6 98Z"
      fill="#182b32" stroke="#94683d"/>
    ${['10 10', '378 10', '10 106', '378 106'].map(
      xy => svg`<g transform="translate(${xy})">
      <circle r="4" fill="url(#mill-brass)" stroke="#573315"/>
      <path d="M-2 2 2 -2" stroke="#573315" stroke-width="1.4"/>
    </g>`,
    )}
    <path fill="#ffdd92" d="M182 9 184 15 191 17 184 18 182 23 180 18 173 17 180 15Z
      M346 9 348 15 355 17 348 18 346 23 344 18 337 17 344 15Z"/>
    <path d="M77 27H363V90H77" fill="#09121a" stroke="#a5743e" stroke-width="3"/>
    ${wheel(120, 46, 32, 10 - angle)}
    ${wheel(144, 83, 17, angle)}
    <g transform="translate(61 58)">
      <circle r="50" fill="#111923" stroke="url(#mill-brass)" stroke-width="3"/>
      ${Array.from(
        { length: mill.capacity + 1 },
        (_, i) => svg`
        <path transform="rotate(${(270 * i) / mill.capacity - 135})" d="M0 -45V-38"
          stroke=${i <= mill.turns ? '#94ffe1' : '#b79366'} stroke-width="3"/>`,
      )}
      ${wheel(0, 0, 35, angle)}
      <path transform="rotate(${angle - 135})" d="M0 -42 -4 -7H4Z" fill="#92f8da" stroke="#162e2e"/>
      <text y="45" text-anchor="middle" fill="#fff2bf" font-family="serif" font-size="15">${mill.turns}/${mill.capacity}</text>
    </g>
    <g text-anchor="middle" font-family="Georgia,serif">
      <text x="264" y="22" font-size="14" letter-spacing="3" fill="#ffdb94">REGISTER</text>
      <path fill="url(#mill-brass)" d="M163 24H367V31H163ZM163 86H367V93H163ZM166 31H174V86H166ZM356 31H364V86H356Z"/>
      ${[...digits].map(
        (digit, i) => svg`<g transform="translate(${179 + 44 * i} 32)">
        <rect width="40" height="53" rx="4" fill="url(#mill-drum)" stroke="#6c472e"/>
        <text x="20" y="39" fill="#382116" font-size="38" font-weight="bold">${digit}</text>
      </g>`,
      )}
      <path d="M196 103H252Q259 103 265 97Q271 103 278 103H334" stroke="#d19b58" fill="none"/>
      <path d="M265 98 270 103 265 108 260 103Z" fill="#ffda8c"/>
    </g>
  </svg>`
}

function punch(op: number) {
  return html`<svg width="56" height="26" viewBox="0 0 56 26" aria-hidden="true">
    <path d="M1 1H48L55 8V25H1Z" fill="#edd3a2" stroke="#ba853f"/>
    ${cards.map(
      (_, i) => svg`<g transform="translate(${6 + i * 8} 0)">
      <circle cx="2" cy="5" r="1" fill="#715133"/>
      <rect y="9" width="4" height="11" fill=${i === op ? '#0d1921' : '#cfaf7f'}/>
    </g>`,
    )}
  </svg>`
}

function program(d: Desk, engine: Machine, mill: Mill, preview: boolean) {
  const yields = [mill.science + ' science', mill.commerce + ' commerce', mill.ore + ' ore', 'No output']
  return html`<div class="card">
    <div class="ticker">
      ${
        preview
          ? html`<h3>${decks[engine.deck]}</h3>`
          : choose('Output deck', decks, engine.deck, deck =>
              d.edit(
                g => {
                  g.factions[g.player]!.engine!.deck = deck
                },
                'Fitted ' + decks[deck] + ' deck',
              ),
            )
      }
      <div><small>${preview ? 'Projected output' : 'Monthly output'}</small><br/><strong>${yields[engine.deck]}</strong></div>
    </div>
    <div class="ticker statement"><h3>Punched cards</h3><small>${mill.clerks} clerks · ${mill.scholars} scholars</small></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(min(100%,155px),1fr))">
      ${engine.cards.map(
        (op, i) => html`<div class="stack" style="border-top:1px solid #b98c5345;padding-top:5px">
        ${
          preview
            ? html`<small>${i + 1} · ${cards[op]}</small>`
            : choose('Card ' + (i + 1), cards, op, next =>
                d.edit(
                  g => {
                    g.factions[g.player]!.engine!.cards[i] = next
                  },
                  'Card ' + (i + 1) + ' · ' + cards[next],
                ),
              )
        }
        <div class="ticker" style="align-items:center;gap:4px">
          ${punch(op)}
          <span class="amount">${mill.trace[i - 1] ?? 0} → <strong>${mill.trace[i]}</strong></span>
        </div>
      </div>`,
      )}
    </div>
    <p>Each month the register starts at zero. Cards run in order, rounding halves down and keeping each result between 0 and 9,999.</p>
  </div>`
}

// Commissioning spends ore that foundries could otherwise turn into repair stock.
// Price that effect in the estimate without writing to the realm or its ledger.
function estimate(g: Galaxy) {
  const draft = { ...g, factions: [...g.factions], log: [...g.log] }
  draft.factions[g.player] = structuredClone(g.factions[g.player]!)
  commission(draft, g.player)
  return draft
}

function limits(mill: Mill, cells: number, alloys: number) {
  if (!mill.turns) return nothing
  const reasons = []
  if (mill.turns === mill.capacity) reasons.push('mill capacity')
  if (mill.turns === mill.trace.at(-1)) reasons.push('final register')
  if (mill.turns === Math.floor(cells / 2)) reasons.push('mana cells')
  if (mill.turns === 4 * alloys) reasons.push('repair alloys')
  return html`<small>Turn limit · ${reasons.join(' + ')}</small>`
}

function workshop(d: Desk) {
  const g = d.game
  const f = g.factions[g.player]!
  if (f.extinct) return html`<p>Choose a living realm to commission or run an engine.</p>`
  const affordable = f.credits >= 65 && f.ore >= 28
  const preview = !f.engine && affordable
  const realm = preview ? estimate(g) : g
  const engine = realm.factions[g.player]!.engine
  const { mill, closing, court } = supplyPlans(realm)[g.player]!
  const cells = closing.Energy + mill.energy
  const alloys = closing.Alloys + mill.alloys
  return html`
    <div class="ticker"><h3>${preview ? 'Commission estimate' : engine ? 'The mill' : 'Mill design'}</h3>
      <small>${date(g.turn + 1)}</small></div>
    ${instrument(mill)}
    ${
      f.engine
        ? nothing
        : html`<div class="card">
      <p>One engine per realm. Punch four cards to set the monthly turns. Choose a deck to produce science, commerce or ore.</p>
      <button class="primary" ?disabled=${!affordable}
        @click=${() => d.edit(v => commission(v, v.player), 'Commissioned an analytical engine')}>
        Commission engine · 65 mana + 28 ore
      </button>
      <small class=${affordable ? '' : 'loss'}>Available · ${f.credits} mana · ${f.ore} ore</small>
    </div>`
    }
    <div role="status">
      <div class="ticker">
        <strong class=${mill.turns ? 'gain' : ''}>${preview && mill.turns ? 'Ready to run' : mill.issue}</strong>
        <b>${mill.turns} / ${mill.capacity} turns</b>
      </div>
      ${limits(mill, cells, alloys)}
    </div>
    ${engine ? program(d, engine, mill, preview) : figures(['Clerks', mill.clerks], ['Scholars', mill.scholars])}
    <div class="card">
      <h3>Monthly requirements</h3>
      <p>Staff Planning and Laboratories with at least one clerk and one scholar. Each turn uses two mana cells. One alloy covers up to four turns.</p>
      ${figures(['Cells used', mill.energy + ' / ' + cells], ['Alloys used', mill.alloys + ' / ' + alloys])}
      <p>The mill draws on supplies left after homes, foundries and ships take their share.</p>
      <details>
        <summary>Output decks and capacity</summary>
        <p>Each turn adds 1 science with the Almanac, 2 commerce with the Customs roll or 1 ore with Assay tables, before colony modifiers. Idle saves supplies and retains the cards.</p>
        <p>Capacity · 4 base + ${court.turns} bonus. Patent of the Mill and a reigning Keeper of the Tables at court each add 2 turns. A Chancery of Engines adds 4.</p>
        ${g.archive ? nothing : html`<p>This save predates house records. Ruler bonuses need a recorded sovereign.</p>`}
      </details>
    </div>`
}

export function millApp(d: Desk): DesktopApp {
  return {
    id: 'mill',
    title: 'Analytical Engine',
    description: 'Commission a brass mill, punch four instruction cards and trace the monthly register.',
    icon: 'calculator',
    width: 454,
    view: () => html`<section class="instrument finance" data-panel="mill" style="--plate:#433024;--mark:#ffda91">
      ${empire(d)}
      ${workshop(d)}
    </section>`,
  }
}
