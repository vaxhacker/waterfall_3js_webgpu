import { css, html, LitElement, nothing } from 'lit'
import { fittings } from '@sorcerersimulator/sdk/finish'
import { defineInstruments, dial, meter } from '@sorcerersimulator/sdk/instruments'
import type { Book } from '@sorcerersimulator/sdk/project'
import { alive, at, policies, season } from '@sorcerersimulator/sdk/rules'
import { directions, type Floor } from '@sorcerersimulator/sdk/world'

type Policy = (typeof policies)[number]
interface Order {
  title: string
  cost: number
  unit: 'gold' | 'lore'
  blocked?: string
  effect: string
}

const turns = (n: number) => n + (n === 1 ? ' turn' : ' turns')
const ranks = (n: number) => n + (n === 1 ? ' rank' : ' ranks')
const site = (f: Floor, p: number) => `${f.name} (${(p % f.width) + 1}, ${Math.floor(p / f.width) + 1})`

/** Apply the actual tribute and raid rules to a private copy. The dial never spends a turn. */
function forecast({ world, run }: Book, seasons: number) {
  const future = structuredClone(run)
  let raids = 0,
    lostGold = 0
  for (let i = 0; i < seasons; i++) {
    const { threat, gold } = future
    season(world, future)
    if (future.threat < threat) raids++
    lostGold += Math.max(0, gold - future.gold)
  }
  return { future, raids, lostGold }
}

export class RealmCouncil extends LitElement {
  static override properties = { book: { attribute: false }, horizon: { state: true } }
  declare book: Book | undefined
  declare horizon: number
  constructor() {
    super()
    this.horizon = 1
  }

  static override styles = css`
    ${fittings}
    :host{display:grid;min-width:0;grid-template-columns:minmax(0,1fr);gap:10px;container-type:inline-size;
      font:13px/1.38 system-ui;color:#f4e4c6;overflow-wrap:anywhere;font-variant-numeric:tabular-nums}
    *{box-sizing:border-box}
    p,h3{margin:0}
    h3{font:600 17px/1.2 Georgia,serif}
    .row{display:flex;gap:4px 8px;align-items:center;justify-content:space-between;flex-wrap:wrap}
    .treasury{color:#ffe1a4;display:grid;gap:6px}
    .coin{font:600 14px/1.45 ui-monospace,monospace;padding:1px 7px;background:#120e09;border:1px solid #876536;
      box-shadow:inset 0 2px 3px black,0 1px #ecd69047;color:var(--jewel,#abf6c1);border-radius:3px}
    .clock{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;flex:1;min-width:84px;
      padding:4px;border:1px solid #9b784b;background:#160e08;box-shadow:inset 0 2px 4px #000}
    .clock i{height:9px;background:linear-gradient(#62442d,#281d15);border:1px solid #946a36;border-radius:2px}
    .clock .lit{background:linear-gradient(#ebffcc,#65d399 36%,#146f51);box-shadow:0 0 5px #72f3ad9c}
    .console{background:var(--grain,none),linear-gradient(145deg,#1a130e,#34271c 54%,#17110d);
      padding:10px;border:1px solid #cf975a;border-radius:5px;box-shadow:inset 0 0 0 2px #0c0704,inset 0 0 0 3px #96713a88,0 3px 5px #0006}
    .instruments{display:grid;align-items:center;grid-template-columns:minmax(0,1fr) min(29%,94px) minmax(0,1fr);
      gap:7px;--knob:76px}
    .rival{text-align:center;margin:6px 0 8px;color:#f7d299}
    .readout{text-align:center;border-block:1px solid #9d7445;background:linear-gradient(110deg,#080b09,#122b21,#090d0c);
      padding:6px;box-shadow:inset 0 2px 5px black;color:#ebd9bb}
    .readout b{display:block;color:var(--jewel,#abf6c1);font:600 16px/1.45 Georgia,serif}
    .danger{color:#ffc69c;background:#541810}
    .orders{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px 9px}
    button{display:block;width:100%;min-height:60px;padding:6px 7px;line-height:1.26}
    button span{color:#ffda8f;white-space:nowrap}
    button:not(.swatch):disabled{opacity:1;color:#d6c8b3;border-color:#80705b;cursor:default;
      background:#211b16;box-shadow:inset 0 2px 5px #0c0804}
    button:disabled span{color:#c8b594}
    .orders p{padding:6px 2px 0;color:#e8dac2}
    .need{color:#ffcf91;font-weight:600}
    .closed{padding:6px 9px;border-left:3px solid #eca755;background:#501e19}
    .ledger{background:var(--grain,none),linear-gradient(100deg,#c0995e,#ecd09a 9%,#edd7a9 60%,#d7af71);
      border:1px solid #9c692d;box-shadow:inset 0 1px 7px #49251088,0 3px 7px #07060677;
      padding:10px;color:#392111;font:15px/1.3 Georgia,serif}
    .ledger h3{color:#642915}
    .ledger header{border-bottom:3px double #835325;padding-bottom:4px}
    .ledger p{padding-top:6px}
    table{width:100%;border-collapse:collapse;font-size:14px;text-align:left}
    td,th{padding:5px 2px;border-bottom:1px solid #77451361}
    :is(td,th):nth-child(2){text-align:center;width:3em}
    :is(td,th):last-child{text-align:right;width:5.4em}
    tr.here{background:#28563422;font-weight:bold;color:#153421}
    .seal{color:#882515;font-weight:bold}
    @container(max-width:310px){
      .instruments{grid-template-columns:repeat(2,minmax(0,1fr))}
      brass-dial{grid-row:2;grid-column:1/-1;justify-self:center;width:min(100%,190px);--knob:62px}
      button{padding-inline:4px;min-height:74px}
    }
    @container(max-width:232px){.orders{grid-template-columns:1fr}button{min-height:44px}}
  `

  private pick(policy: Policy) {
    this.dispatchEvent(new CustomEvent('policy-pick', { detail: policy, bubbles: true, composed: true }))
  }

  private orders({ world: w, run: r }: Book, pressure: number) {
    const closed =
      r.won || !alive(r)
        ? 'The expedition has ended.'
        : r.battle || r.discussion >= 0
          ? 'Finish the encounter before issuing orders.'
          : ''
    const level = r.outposts[r.z]![r.p]!
    const choices: Record<Policy, Order> = {
      settle: {
        title: 'Found or upgrade outpost',
        cost: 10,
        unit: 'gold',
        blocked:
          level === 3 ? 'Rank 3 reached here.' : at(w, r).kind !== 'floor' ? 'Stand on clear ground.' : '',
        effect: `Rank ${level + 1} here · 5 × 5 survey. +${w.income} gold and +1 lore per season.`,
      },
      study: {
        title: 'Research arms',
        cost: 5,
        unit: 'lore',
        blocked: r.tech === 10 ? 'Research complete.' : '',
        effect: '+1 attack and spell power.' + (pressure ? ' Rival gains 1 less threat per season.' : ''),
      },
      negotiate: {
        title: 'Buy truce',
        cost: 5,
        unit: 'gold',
        blocked: r.threat ? '' : 'No threat to reduce.',
        effect: `Threat falls from ${r.threat}% to ${Math.max(0, r.threat - 25)}%.`,
      },
      recall: {
        title: 'Recall to entrance',
        cost: 4,
        unit: 'gold',
        effect:
          (r.z === 0 && r.p === w.start ? 'Already here. ' : site(w.floors[0]!, w.start) + '. ') +
          'Face ' +
          directions[w.facing]!.toLowerCase() +
          '.',
      },
    }
    return html`${closed ? html`<p class="closed" role="status">${closed}</p>` : nothing}
      <div class="orders">${policies.map(policy => {
        const { title, cost, unit, blocked, effect } = choices[policy]
        const shortage = cost - r[unit]
        const reason = blocked || (shortage > 0 ? `Need ${shortage} more ${unit}. ` : '')
        return html`<div><button data-policy=${policy} aria-describedby=${policy}
          ?disabled=${!!(closed || reason)} @click=${() => this.pick(policy)}>
          ${title} · <span>${cost} ${unit}</span></button>
          <p id=${policy}>${reason ? html`<span class="need">${reason}</span>` : nothing}${blocked ? nothing : effect}</p>
        </div>`
      })}</div>`
  }

  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book
    const posts = r.outposts.flatMap((row, z) => row.flatMap((rank, p) => (rank ? [{ rank, z, p }] : [])))
    const total = posts.reduce((sum, post) => sum + post.rank, 0)
    const elapsed = r.turn % 8,
      pressure = Math.max(0, w.pressure - r.tech)
    const raidIn = pressure ? 8 * Math.ceil((100 - r.threat) / pressure) - elapsed : 0
    const { future, raids, lostGold } = forecast(this.book, this.horizon)
    const lostRanks = Math.min(raids, total)
    const losses = [lostRanks && ranks(lostRanks), lostGold && lostGold + ' gold'].filter(Boolean)
    const raidReport = raids
      ? `${raids} ${raids === 1 ? 'raid' : 'raids'} · ${losses.length ? losses.join(' and ') + ' lost' : 'treasury empty'}`
      : `Next raid in ${turns(raidIn)} · ${total ? '1 rank' : 'up to 10 gold'} at risk`
    return html`
      <header class="treasury">
        <div class="row"><h3>${w.faction}</h3><span class="coin">${r.gold} gold · ${r.lore} lore</span></div>
        <div class="row"><div class="clock" aria-hidden="true">${Array.from(
          { length: 8 },
          (_, i) => html`<i class=${i < 8 - elapsed ? 'lit' : ''}></i>`,
        )}</div>
          <p>+${total * w.income} gold · +${total} lore in ${turns(8 - elapsed)}</p></div>
      </header>
      <div class="console">
        <div class="instruments">${meter('Raid risk', r.threat, 100, '%')}
          ${dial(
            'Seasons ahead',
            this.horizon,
            value => {
              this.horizon = value
            },
            1,
            24,
            true,
          )}
          ${meter('Research', r.tech, 10)}
        </div>
        <p class="rival">${w.rival} · +${pressure} threat per season · raids at 100%</p>
        <div class="readout" role="status" aria-atomic="true">
          Tribute forecast · ${turns(8 * this.horizon - elapsed)} ahead
          <b>${future.gold} gold · ${future.lore} lore · ${future.threat}% threat</b>
          ${
            !pressure
              ? 'No raids at current research.'
              : html`<span class=${raids ? 'danger' : ''}>${raidReport}</span>`
          }
        </div>
      </div>
      ${this.orders(this.book, pressure)}
      <section class="ledger selectable">
        <header class="row"><h3>Outpost ledger</h3><strong>${ranks(total)}</strong></header>
        ${
          posts.length
            ? html`<table>
          <thead><tr><th>Site</th><th>Rank</th><th>Per season</th></tr></thead>
          <tbody>${posts.map(({ z, p, rank }, i) => {
            const here = z === r.z && p === r.p
            const remaining = future.outposts[z]![p]!
            return html`<tr class=${here ? 'here' : ''}>
              <td>${z + 1} · ${site(w.floors[z]!, p)}${here ? ' · Here' : ''}
                ${!i && pressure ? html`<span class="seal"> · Raid in ${turns(raidIn)}</span>` : nothing}
                ${remaining < rank ? html`<div class="seal">${remaining ? 'Forecast rank ' + remaining : 'Outpost lost in forecast'}</div>` : nothing}</td>
              <td>${rank}/3</td><td>${rank * w.income} gold<br>${rank} lore</td>
            </tr>`
          })}</tbody></table>`
            : html`<p>Settle on clear ground to earn ${w.income} gold and 1 lore every eight turns. Each site holds three ranks.</p>`
        }
      </section>
    `
  }
}

export function defineDominion() {
  defineInstruments()
  if (!customElements.get('realm-council')) customElements.define('realm-council', RealmCouncil)
}
