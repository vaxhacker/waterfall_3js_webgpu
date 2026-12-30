import { LitElement, css, html, nothing, svg } from 'lit'
import { fittings } from '@sorcerersimulator/sdk/finish'
import { defineIcons } from '@sorcerersimulator/sdk/icons'
import type { Book } from '@sorcerersimulator/sdk/project'
import { alive, target } from '@sorcerersimulator/sdk/rules'

const inscription = {
  blast: 'Strike through armor up to four spaces ahead.',
  drain: 'Strike up to four spaces ahead. Heal yourself for half the damage dealt.',
  mend: 'Restore health to the whole company, including fallen heroes.',
}

const graduations = Array.from(
  { length: 24 },
  (_, i) =>
    svg`<path transform="rotate(${i * 15} 50 50)" d=${i % 3 === 0 ? 'M50 6l2 4-2 4-2-4Z' : 'M50 7v4'}
      stroke="#edc17a" fill="#ab6737" stroke-width=".9"/>`,
)

/** The ring measures affordable casts at current mana versus full mana. */
function reserve(mana: number, max: number, cost: number) {
  const casts = cost ? Math.floor(mana / cost) : Infinity
  const fraction = cost ? casts / Math.max(1, Math.floor(max / cost)) : 1
  const unit = casts === 1 ? 'cast' : 'casts'
  return html`<div class="seal" role="img" aria-label=${cost ? casts + ' ' + unit + ' left' : 'No mana cost'}>
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="#2c1d17" stroke="#28170c" stroke-width="2"/>
      ${graduations}
      <circle cx="50" cy="50" r="36" stroke="#0b0606" stroke-width="7" fill="#201327"/>
      <circle class="arc" cx="50" cy="50" r="36" pathLength="1" transform="rotate(-90 50 50)"
        stroke-width="4" stroke-dasharray=${fraction + ' 1'} fill="none"/>
      <path d="M23 50Q50 -10 77 50Q50 110 23 50ZM18 50Q50 12 82 50Q50 88 18 50Z"
        stroke="#ffd085" opacity=".19" fill="none"/>
    </svg>
    <span aria-hidden="true">${cost ? casts : '∞'}<small>${cost ? unit : 'free'}</small></span>
  </div>`
}

export class RuneGrimoire extends LitElement {
  static override properties = { book: { attribute: false } }
  declare book: Book | undefined

  static override styles = css`
    ${fittings}
    :host{display:block;container-type:inline-size;min-width:0;color:#ffedcc;font:15px/1.32 Georgia,serif;overflow-wrap:anywhere}
    *{box-sizing:border-box}
    .spell-list{display:grid;gap:6px;max-height:clamp(146px,35dvh,310px);overflow:auto;padding:5px;
      scrollbar-width:thin;scrollbar-color:#d2a465 #1d1015;scroll-padding:5px}
    button.entry{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:9px;
      min-height:58px;padding:7px 10px;text-align:left}
    .entry .miniature{display:grid;place-items:center;width:40px;height:40px;--icon-size:32px;
      border:1px solid #b2864c;border-radius:8px 2px;
      background:radial-gradient(ellipse at 50% 80%,color-mix(in srgb,var(--rune) 32%,#160e17),#120a12 84%);
      box-shadow:inset 0 2px 4px #040101,0 1px #ffe6a04d}
    .entry[aria-pressed=true] .miniature{border-color:var(--rune);box-shadow:0 0 8px color-mix(in srgb,var(--rune) 43%,transparent)}
    .name{font:600 17px/1.18 Georgia,serif}
    .name small{display:block;margin-top:3px;color:#f1d8b3;letter-spacing:0;font:12px/1.3 system-ui,sans-serif;user-select:none}
    .state{font-variant:small-caps;letter-spacing:.04em;font-size:14px}
    .entry[aria-pressed=true] .state{color:#2e1720;text-shadow:0 1px #fff5bc;font-weight:bold;
      background:linear-gradient(115deg,#c18e4b,#ffe8a8 45%,#cc9346);
      padding:4px 6px 4px 11px;clip-path:polygon(0 0,100% 0,100% 100%,0 100%,6px 50%)}
    .leaf{position:relative;display:grid;grid-template-columns:min(34%,94px) minmax(0,1fr);align-items:center;
      gap:12px;margin:8px 5px 14px;padding:13px 15px 13px 22px;color:#3c2412;
      border-radius:3px 6px 6px 2px;border:1px solid #6d3a18;
      background:linear-gradient(90deg,#451a22 4px,#bd8c48 5px,#55260a70 6px,transparent 18px),
        var(--grain,none),radial-gradient(ellipse at 55% 40%,#ffedbc,#e7c487 66%,#b47c41);
      box-shadow:inset 0 0 9px #5d291462,0 1px #fbd596,0 2px #78512f,0 3px #e4b777,0 6px 7px #0c0409}
    .leaf:before{content:'';position:absolute;inset:6px 6px 6px 11px;border:3px double #8d4d277d;border-radius:5px;pointer-events:none}
    .leaf:after{content:'';position:absolute;inset:0 auto 0 -4px;width:16px;
      background:repeating-linear-gradient(transparent 0 9px,#612f13 9px,#fff2a3 11px,#b57033 12px,#47240f 14px,transparent 15px 25px)}
    .seal{display:grid;place-items:center;position:relative;width:100%;aspect-ratio:1;border-radius:50%;
      background:linear-gradient(145deg,#672d1a,#ffe59e 22%,#bc772e 43%,#663919 70%,#f3c068 87%,#683911);
      box-shadow:0 0 0 1px #6b371d,1px 3px 5px #49210a94}
    .seal svg{position:absolute;width:100%;height:100%}
    .arc{stroke:color-mix(in srgb,var(--rune) 55%,white)}
    .seal span{position:relative;font:bold clamp(17px,7cqi,24px)/1 Georgia,serif;color:#fff0c4;text-align:center;font-variant-numeric:tabular-nums}
    .seal small{display:block;margin-top:2px;font:600 10px/1 Georgia,serif;letter-spacing:.07em;text-transform:uppercase;color:#e2bb7b}
    p{margin:4px 0 0}
    strong{display:block;font:600 17px/1.13 Georgia,serif;color:#79271b}
    button.cast-key{display:flex;width:calc(100% - 10px);margin:0 5px;min-height:46px;align-items:center;justify-content:center;
      gap:10px;padding:7px 10px;color:#ffe7b6;font:bold 17px Georgia,serif;
      background:linear-gradient(#ffffff25,transparent 36%,#05020766),linear-gradient(90deg,#25131c,var(--enamel,#663369),#25131c)}
    .cast-key:before,.cast-key:after{content:'';flex:none;width:10px;height:10px;transform:rotate(45deg);
      background:radial-gradient(at 30% 40%,white 3%,var(--rune) 39%,#100912);box-shadow:0 0 0 1px #130709,0 0 0 2px #d7ad65}
    @media(prefers-reduced-motion:no-preference){.arc{transition:stroke-dasharray .24s ease-out}}
    @container(max-width:310px){
      button.entry{padding:7px;gap:6px}
      .entry .miniature{width:34px;height:34px;--icon-size:28px}
      .state{font-size:13px}
      .leaf{font-size:14px;gap:9px;padding-left:19px}
      strong,button.cast-key{font-size:16px}
    }
  `

  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book
    const member = r.party[r.active]!
    const prepared = w.spells[member.spell]!
    const mend = prepared.effect === 'mend'
    const foe = mend ? undefined : target(w, r, 4)
    let blocked = ''
    if (r.won || !alive(r)) blocked = 'Expedition ended'
    else if (r.battle) blocked = 'Hall casting pauses during battle'
    else if (r.discussion >= 0) blocked = 'Finish the conversation first'
    else if (prepared.cost > member.mana) blocked = `Need ${prepared.cost - member.mana} more MP`
    else if (!mend && !foe) blocked = 'No enemy in the next four spaces'

    const aim = foe
      ? `${foe.enemy.name} · ${foe.distance} ${foe.distance === 1 ? 'space' : 'spaces'}`
      : 'Whole company'
    return html`<div class="spell-list" role="group" aria-label="Prepare a spell">
      ${w.spells.map(
        (s, i) => html`<button type="button" class="entry" style=${'--rune:' + s.color}
        aria-pressed=${i === member.spell}
        @click=${() => this.dispatchEvent(new CustomEvent('prepare-spell', { detail: i, bubbles: true, composed: true }))}>
        <span class="miniature"><relic-icon kind=${s.effect} .pixels=${s.pixels}></relic-icon></span>
        <span class="name">${s.name}<small>${s.effect} · power ${s.power} · ${s.cost} MP</small></span>
        <span class="state">${i === member.spell ? 'Ready' : 'Prepare'}</span>
      </button>`,
      )}
    </div>
    <div style=${'--rune:' + prepared.color}>
      <div class="leaf" id="reading" role="status">
        ${reserve(member.mana, w.heroes[r.active]!.mana, prepared.cost)}
        <div><strong>${blocked || aim}</strong><p>${inscription[prepared.effect]}</p></div>
      </div>
      <button type="button" class="cast-key" aria-describedby="reading" ?disabled=${!!blocked}
        @click=${() => this.dispatchEvent(new CustomEvent('cast-spell', { bubbles: true, composed: true }))}>Cast prepared spell</button>
    </div>`
  }
}

export function defineGrimoire() {
  defineIcons()
  if (!customElements.get('rune-grimoire')) customElements.define('rune-grimoire', RuneGrimoire)
}
