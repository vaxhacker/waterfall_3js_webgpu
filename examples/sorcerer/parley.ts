import { LitElement, css, html, nothing, svg } from 'lit'
import { fittings } from '@sorcerersimulator/sdk/finish'
import type { Choice, EventCard } from '@sorcerersimulator/sdk/world'

/** The same speaker keeps the same miniature across lines, saves and encounters. */
function miniature(speaker: string) {
  let seed = 0
  for (const letter of speaker) seed = (Math.imul(seed, 31) + letter.codePointAt(0)!) >>> 0
  const cloth = ['#44958c', '#6376ba', '#b3534d', '#945c9a', '#63864c'][seed % 5]!
  const hair = ['#be6938', '#695051', '#c8b69a', '#523452', '#c28d4d'][(seed >>> 5) % 5]!
  const skin = ['#f1ba82', '#ce8355', '#a05b45', '#e69b6f'][(seed >>> 9) % 4]!
  return html`<svg class="miniature" viewBox="0 0 100 100" aria-hidden="true">
    <defs>
      <linearGradient id="mantle" x2=".85" y2=".45">
        <stop stop-color=${cloth}/><stop offset="1" stop-color="#141422"/>
      </linearGradient>
      <linearGradient id="cheek" x1=".25" x2="1" y2=".45">
        <stop stop-color=${skin}/><stop offset="1" stop-color="#692e2c"/>
      </linearGradient>
      <linearGradient id="tress" x2=".7" y2="1">
        <stop stop-color=${hair}/><stop offset="1" stop-color="#241621"/>
      </linearGradient>
    </defs>
    <circle cx="50" cy="49" r="42" fill="#cb8e41" stroke="#fee5a2"/>
    <circle cx="50" cy="49" r="39" fill="#f3c972" stroke="#743827" stroke-width="2" stroke-dasharray="1 4"/>
    <g transform=${seed & 4 ? 'translate(100 0) scale(-1 1)' : nothing}>
      <path fill="url(#mantle)" stroke="#24121b" stroke-width="2"
        d="M0 91Q19 76 18 65C16 28 21 18 50 6C83 16 81 31 85 66Q86 77 100 85V100H0Z"/>
      <path fill="#271522" stroke="#e7b860" stroke-width="2"
        d="M20 78C30 49 16 33 49 14C83 34 67 57 83 69L48 91Z"/>
      <path fill="url(#tress)" d="M28 69Q20 22 49 20T74 69L54 87Z"/>
      <path fill="url(#cheek)" stroke="#301422"
        d="M39 57L37 73L50 86L61 72L59 46ZM30 40Q33 28 46 25Q68 29 67 46Q65 57 50 66Q43 68 34 56L31 52Z"/>
      <path fill="#602624" opacity=".4" d="M47 31L47 45L43 52L51 52L55 48L65 46L63 37Z"/>
      <path fill="url(#tress)" d=${
        seed & 8
          ? 'M27 51Q26 26 49 19Q75 29 70 68L64 58L63 42L52 30Q42 40 29 39Z'
          : 'M27 48Q26 26 49 19Q75 29 70 63Q63 39 42 32L47 38L34 36Z'
      }/>
      <path fill="#281425" d="M30 42Q36 37 44 42L42 43Q36 41 30 42M50 42Q55 37 64 40L52 44Z"/>
      <path fill="#ffedc1" stroke="#321521" d="M33 45Q37 43 41 46Q37 49 33 45M52 46Q57 42 61 44Q56 50 52 46"/>
      <path stroke="#181321" stroke-width="3" d="M37 44V47M56 44V47"/>
      <path fill="none" stroke="#69202b" stroke-linecap="round" stroke-width="1.5" d="M45 48L43 52L47 53M41 57Q47 59 52 56"/>
      <path d="M43 60H48M35 50L39 51" stroke="#ffe1a4"/>
      <path d="M25 53L29 61L25 67L21 61ZM69 52L73 60L69 66L65 60Z" fill="#f5cb75"/>
      ${seed & 2 ? svg`<path fill="#6bdccc" stroke="#fff4ab" stroke-width="2" d="M49 13L54 21L49 28L44 21Z"/>` : nothing}
      <path fill="url(#mantle)" stroke="#191420" stroke-width="2" d="M0 81L26 63L50 80L78 61L100 85V100H0Z"/>
      <path fill="none" stroke="#f4cf80" stroke-width="2" d="M14 72Q36 82 50 82T87 70M13 76Q51 94 89 74"/>
      <path fill="#2ba89e" stroke="#ffdb83" stroke-width="3" d="M50 75L58 83L50 93L42 83Z"/>
      <path fill="#fffde0" d="M50 78L45 83H50Z"/>
    </g>
  </svg>`
}

const engraving: Record<Choice['reward'], string> = {
  key: 'M3 20a5 5 0 1 0 10 0a5 5 0 1 0-10 0M12 16L25 3M20 8l4 4M23 5l4 4',
  gold: 'M5 14a9 9 0 1 0 18 0a9 9 0 1 0-18 0M14 7l4 7-4 7-4-7Z',
  truce: 'M6 24V4Q10 1 15 5T24 5V16Q20 19 15 15T6 15',
  lore: 'M14 8Q9 5 3 6V20Q9 19 14 22Q19 19 25 20V6Q19 5 14 8V22M6 10L10 11M18 11L22 10',
  harm: 'M5 4l5 1 11 11-5 5L5 10ZM13 23l10-10M19 19l6 6',
  heal: 'M11 4h6v7h7v6h-7v7h-6v-7H4v-6h7Z',
}

function effect({ reward, amount }: Choice) {
  switch (reward) {
    case 'key':
      return 'Brass key'
    case 'gold':
      return '+' + amount + ' gold'
    case 'lore':
      return '+' + amount + ' lore'
    case 'truce':
      return 'Reduce threat by up to ' + amount
    case 'heal':
      return 'Heal up to ' + amount + ' HP each'
    case 'harm':
      return amount + ' base damage to active hero'
  }
}

export class DiscussionCard extends LitElement {
  static override properties = { card: { attribute: false }, gold: { type: Number } }
  declare card: EventCard | undefined
  declare gold: number
  static override styles = [
    fittings,
    css`
      :host{display:grid;container-type:inline-size;min-width:0;grid-template-columns:minmax(0,1fr);gap:10px;overflow-wrap:anywhere}
      header{
        display:flow-root;padding:13px;color:#38180d;text-shadow:0 1px #fff4b96b;
        border:3px double #855125;border-radius:4px;
        background:var(--grain,none),linear-gradient(110deg,#d6a968,#ffe6b3 42%,#e9c186);
        box-shadow:inset 0 0 12px #72360d99,inset 0 0 0 2px #fee4a8,0 3px 6px #0c0505ad
      }
      .miniature{
        float:left;width:clamp(68px,26cqi,94px);border-radius:50%;margin:5px 16px 7px 4px;
        background:#481722;box-shadow:0 0 0 1px #36190a,0 0 0 3px #f3c873,0 0 0 5px #77441e,0 4px 6px 4px #40150480
      }
      strong{font:bold 20px/1.1 Georgia,serif;color:#791f21}
      p{margin:5px 0 0;font:17px/1.35 Georgia,serif;text-wrap:pretty}
      button.answer{
        display:grid;grid-template-columns:38px minmax(0,1fr);align-items:center;text-align:left;
        min-height:62px;padding:10px 13px;gap:4px 13px;font-size:17px;line-height:1.2;letter-spacing:normal;
        background:var(--grain,none),linear-gradient(#ffffff17,transparent 14%,#04000225 85%,#ffc7680e),
          linear-gradient(105deg,#5c3328,#301d1b 38%,#211412)
      }
      .seal{
        grid-row:span 2;width:100%;display:grid;place-items:center;position:relative;aspect-ratio:1;
        border-radius:50%;background:conic-gradient(#7e4118,#ffd983,#79471c,#f9cf77,#633614,#ffe79a,#7e4118);
        box-shadow:0 0 0 1px #1a0b06,0 3px 4px #050201eb,inset 0 1px #ffedac
      }
      .seal:before{content:'';position:absolute;inset:1px;border-radius:50%;background:repeating-conic-gradient(#32120488 0deg 3deg,transparent 3deg 12deg)}
      .seal svg{
        position:relative;width:22px;padding:3px;border-radius:50%;color:#ffe6a4;
        background:radial-gradient(at 38% 17%,#ffffff44,transparent 33%),linear-gradient(var(--glaze,#90702d),#24100a);
        box-shadow:inset 0 1px 3px #0008,0 0 0 1px #31190a,0 0 0 2px #ffdc85
      }
      [data-effect=lore]{--glaze:#3b699a}
      [data-effect=heal],[data-effect=truce]{--glaze:#328470}
      [data-effect=harm]{--glaze:#b92f30}
      .terms{display:flex;flex-wrap:wrap;gap:3px 10px;align-items:baseline;color:#ffd77e;font:600 13px/1.35 system-ui;font-variant-numeric:tabular-nums}
      .effect{color:#ace6cd;font-weight:500}
      .branch{font-weight:400;color:#edd3ae}
      [data-effect=harm] .effect,.short{color:#ffac95}
      button.answer:disabled{opacity:1;color:#d3c1ad;background:#241b19;border-color:#775335;cursor:default}
      :disabled .seal{filter:grayscale(.9) brightness(.72)}
      button.answer:is(:enabled:hover,:focus-visible){border-color:#f3d490;background:linear-gradient(105deg,#70352d,#341918)}
      button.answer:enabled:active{box-shadow:inset 0 2px 8px #100602}
      @media(prefers-reduced-motion:no-preference){
        button.answer:enabled:active{transform:translateY(1px)}
        .seal:before{transition:transform .2s ease-out}
        button:is(:enabled:hover,:focus-visible) .seal:before{transform:rotate(27deg)}
      }
      @container(max-width:300px){
        header{padding:10px}strong{font-size:18px}p{font-size:16px}
        button.answer{padding:10px;gap:4px 10px;font-size:16px}
      }
    `,
  ]

  private answer(choice: Choice, index: number) {
    const shortfall = choice.cost - (this.gold ?? 0)
    return html`<button type="button" class="answer" data-effect=${choice.reward} ?disabled=${shortfall > 0}
      @click=${() => this.dispatchEvent(new CustomEvent('choose-answer', { detail: index, bubbles: true, composed: true }))}>
      <span class="seal" aria-hidden="true">
        <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
          <path d=${engraving[choice.reward]}/>
        </svg>
      </span>
      <span>${choice.label}</span>
      <span class="terms">
        <span>${choice.cost ? 'Pay ' + choice.cost + ' gold' : 'Free'}</span>
        <span class="effect">${effect(choice)}</span>
        ${choice.next >= 0 ? html`<span class="branch">Talk continues</span>` : nothing}
        ${shortfall > 0 ? html`<span class="short">Need ${shortfall} more gold</span>` : nothing}
      </span>
    </button>`
  }

  protected override render() {
    const card = this.card
    if (!card) return nothing
    return html`<header aria-live="polite" aria-atomic="true">
      ${miniature(card.speaker)}<strong>${card.speaker}</strong><p>${card.line}</p>
    </header>
    ${card.choices.map((choice, index) => this.answer(choice, index))}`
  }
}
