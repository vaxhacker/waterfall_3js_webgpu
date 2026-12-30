import { LitElement, css, html, nothing, svg, type SVGTemplateResult } from 'lit'
import { fittings } from '@sorcerersimulator/sdk/finish'
import type { Book } from '@sorcerersimulator/sdk/project'
import { level } from '@sorcerersimulator/sdk/rules'

function paired(half: SVGTemplateResult) {
  return svg`${half}<g transform="translate(72 0) scale(-1 1)">${half}</g>`
}

function miniature(aura: string, figure: SVGTemplateResult) {
  return html`<svg viewBox="0 0 72 82" aria-hidden="true" style=${'--aura:' + aura}>
    <circle cx="36" cy="37" r="31" stroke="#ffe3a3" opacity=".6" fill="none"/>
    <circle cx="36" cy="37" r="28" stroke="#ffd78a" stroke-width="3" stroke-dasharray="1 4" opacity=".55" fill="none"/>
    ${figure}
  </svg>`
}

// One miniature per place in the company, independent of editable names and classes.
const portraits = [
  // Copper hair and a sea-glass diadem.
  miniature(
    '#df7828',
    svg`
    <path fill="#481b20" d="M5 69Q16 58 11 35Q10 7 37 6Q60 4 61 35L68 68Z"/>
    <path fill="#b54322" d="M6 53Q14 44 13 25Q20 2 44 7L54 13Q39 11 20 37L11 62ZM41 11Q62 11 61 40L54 31L62 57Q43 47 41 11"/>
    <path fill="#ffab50" d="M15 31Q18 8 40 9Q25 12 15 31M14 38Q23 20 34 17Q23 25 14 38"/>
    <path fill="#9e4a33" d="M20 29L38 16L53 29L49 47L38 57H32L22 46Z"/>
    <path fill="#ffc489" d="M20 29L38 16L48 30L42 41L45 46L38 50L36 55L31 53L23 44Z"/>
    <path fill="#c76a46" d="M22 39L30 42L24 43ZM37 35L39 44L34 45Z"/>
    ${paired(svg`
      <path fill="#401b18" d="M22 30L33 33L34 36L23 33ZM22 35L32 37L32 40L26 39Z"/>
      <path fill="#adfff0" d="M26 37L30 38L28 39Z"/>
      <path fill="#f7c263" d="M7 21L26 29L17 43L17 32L10 29L15 29Z"/>
      <path fill="#fff3bb" d="M7 21L26 29L15 27Z"/>
    `)}
    <path fill="#943634" d="M30 48L36 47L42 48L36 50Z"/>
    <path fill="#872f1c" d="M18 38Q27 18 41 17L51 33L50 23L39 10L24 19Z"/>
    <path fill="#38dabd" stroke="#ffdb7e" stroke-width="2" d="M36 19L40 25L36 31L32 25Z"/>
    <path fill="#192434" d="M0 82L3 64L21 54L20 47L36 59L52 47L51 54L69 64L72 82Z"/>
    ${paired(svg`
      <path fill="#7696a5" d="M0 80L4 63L18 56L28 69L13 65L27 80L9 71Z"/>
      <path fill="#d2ffff" d="M4 63L18 56L13 62Z"/>
      <path fill="#e9ad56" d="M19 48L36 61V68L23 59L36 74V82L19 63L26 65Z"/>
    `)}
    <path fill="#27a59c" stroke="#ffeeac" d="M36 62L41 69L36 78L31 69Z"/>
  `,
  ),
  // A cantor in ivory and turquoise.
  miniature(
    '#448f91',
    svg`
    <path fill="#93b2b6" d="M5 72L14 25Q17 6 36 6Q55 6 58 25L67 72Z"/>
    <path fill="#f9eacf" d="M8 69L16 23Q25 1 48 11L28 34L18 55L18 38Z"/>
    <path fill="#4e251f" d="M15 35L27 18L44 17L57 34L49 50L39 59L31 58L22 49Z"/>
    <path fill="#a75b38" d="M18 34L34 21L50 31L39 35L42 43L38 47L41 51L36 56L30 54L22 44Z"/>
    ${paired(svg`
      <path fill="#d6814a" d="M17 31L6 26L18 43Z"/>
      <path fill="#ffcf68" d="M14 38L17 42L14 54L11 42Z"/>
      <path fill="#56fcdf" d="M14 40L15 43L14 47L13 43Z"/>
      <path fill="#26151a" d="M19 34L30 32L34 35L29 34ZM20 36L32 38L28 41L23 40Z"/>
      <path fill="#fff1c4" d="M23 37L31 38L28 39Z"/>
      <path fill="#ffcd71" d="M23 41L27 43L26 48Z"/>
    `)}
    <path fill="#f89e60" d="M36 36L37 44L33 45Z"/>
    <path fill="#32151f" d="M31 49L36 48L41 49L37 52L34 52Z"/>
    <path fill="#fff8d9" d="M15 31Q20 9 50 12L35 17L48 18Q30 19 15 31"/>
    <path fill="#b27b2f" stroke="#ffe996" stroke-width="1.4" d="M14 27L31 23L36 13L41 23L58 27L41 28L36 35L31 28Z"/>
    <path fill="#004448" d="M36 19L39 25L36 31L33 25Z"/>
    <path fill="#8efffd" d="M36 19L39 25L36 26L33 25Z"/>
    <path fill="#103537" d="M0 82L4 62L21 53L36 62L51 53L68 62L72 82Z"/>
    ${paired(svg`
      <path fill="#247e75" d="M0 81L5 62L20 53L36 67V82L16 63Z"/>
      <path fill="#fbe59a" d="M11 56L36 66L21 57L22 51L36 62V76L10 60Z"/>
      <path fill="none" stroke="#efb64a" stroke-width="2" d="M2 59L29 82"/>
    `)}
    <circle cx="36" cy="70" r="6" fill="#0b383a" stroke="#df9d46" stroke-width="2"/>
    <circle cx="35" cy="69" r="3" fill="#96ffec"/>
  `,
  ),
  // A revenant under a split crown.
  miniature(
    '#9568c7',
    svg`
    <path fill="#22192f" d="M0 82L3 57L11 44L16 18L36 5L56 18L61 44L69 57L72 82Z"/>
    <path fill="#070811" d="M13 48L20 28L36 19L52 28L59 48L36 68Z"/>
    ${paired(svg`
      <path fill="#624481" d="M1 64L12 45L16 18L36 4L24 19L31 17L19 31L9 59L24 50Z"/>
      <path fill="#b39cd5" d="M14 31L16 18L36 4L20 20Z"/>
      <path fill="#bb8749" d="M20 34L7 13L19 22L17 7L27 21L36 17V26Z"/>
      <path fill="#ffe7a9" d="M20 30L7 13L21 27L36 18V21Z"/>
      <path fill="#8298ae" d="M20 34L35 27L32 36L19 36L22 44L31 43L35 47L28 48L25 55L18 44Z"/>
      <path fill="#d5e3dd" d="M20 34L35 27L29 34ZM19 41L22 44L30 43L23 48Z"/>
      <path fill="#9a58e9" d="M20 36L34 38L33 43L24 42Z"/>
      <path fill="#fff6ff" d="M22 37L33 39L30 41L26 40Z"/>
      <path fill="#a192ae" d="M27 51L35 49L31 60L30 54L27 58Z"/>
      <path fill="#654581" d="M0 82L3 64L10 58L36 73V82L11 65L17 79L6 69Z"/>
      <path fill="#db9e58" d="M8 53L36 68V71L15 61L24 71L9 63Z"/>
    `)}
    <path fill="#ce8fff" stroke="#ffdc92" d="M36 10L41 20L36 30L31 20Z"/>
    <path fill="#ecd7ff" d="M36 37L39 47L36 45L33 47ZM36 58L40 69L36 80L32 69Z"/>
  `,
  ),
  // A winged helm.
  miniature(
    '#c83f39',
    svg`
    <path fill="#151e2c" d="M0 82V69L20 55L12 26Q36-8 60 26L52 55L72 69V82Z"/>
    ${paired(svg`
      <path fill="#a4bcc1" d="M12 28Q16 12 36 9V36ZM14 38L31 45L35 63L18 53Z"/>
      <path fill="#466179" d="M24 28L36 10V36ZM14 38L31 45L35 63L22 52Z"/>
      <path fill="#ffd57a" d="M36 38L12 31L7 16L21 29L17 16L29 30L36 32Z"/>
      <path fill="#f1ffff" d="M12 28L24 14L18 28ZM17 39L31 45L29 48Z"/>
      <path stroke="#142034" stroke-width="2" d="M23 45L24 51M27 47L28 54"/>
      <path fill="#a72c20" stroke="#f7be65" d="M1 80L5 65L18 57L36 72V82L13 67Z"/>
    `)}
    <path fill="#ffde72" d="M36 4L41 29L36 56L31 29Z"/>
  `,
  ),
  // A mask carved from living wood.
  miniature(
    '#7eaf64',
    svg`
    <path fill="#122f2a" d="M0 82V55L13 41L12 19L36 7L60 19L59 41L72 55V82Z"/>
    ${paired(svg`
      <path fill="#599662" d="M1 73L7 42L17 56L11 34L30 61L36 82L15 60Z"/>
      <path fill="#996336" d="M36 67L17 50L11 21L31 29L36 17Z"/>
      <path fill="#f2c886" d="M36 59L27 44L11 38L15 31L6 11L20 26L24 10L29 28L36 36V44L18 33L31 43Z"/>
      <path fill="#15332d" d="M16 35L32 43L23 45Z"/>
      <path fill="#d7ff80" d="M20 38L30 43L24 43ZM8 54L24 73L12 66Z"/>
    `)}
    <path fill="#d5ff90" d="M36 10L41 22L36 31L31 22Z"/>
  `,
  ),
  // A veiled outrider.
  miniature(
    '#4d849d',
    svg`
    <path fill="#3c1423" d="M0 82L10 60L9 34Q15 1 41 7Q59 10 65 40L60 60L72 82Z"/>
    <path fill="#b13642" d="M12 46Q8 12 39 8L56 17Q36 12 20 38L38 28Z"/>
    <path fill="#da8e58" d="M14 35L45 25L55 34L43 46L22 44Z"/>
    <path fill="#4c201f" d="M17 35L33 36L31 40L23 39ZM39 35L53 30L49 36L40 39Z"/>
    <path stroke="#ffef9f" stroke-width="2" d="M23 37L29 38M42 36L47 34"/>
    <path fill="#c5464d" d="M15 38L57 46L35 57ZM3 62L56 43L48 56L20 71Z"/>
    <path fill="#772233" d="M0 82L10 59L59 40L31 63L62 54L71 82Z"/>
    <path fill="#fbb45e" d="M10 35L54 16L61 21ZM8 59L58 40L49 46ZM21 69L62 53L35 67L44 79Z"/>
    <circle cx="49" cy="21" r="5" fill="#5eecf2" stroke="#fff5af" stroke-width="2"/>
  `,
  ),
]

function vial(unit: 'HP' | 'MP', value: number, capacity: number) {
  return html`<span class=${unit}>
    <meter aria-hidden="true" min="0" max=${capacity || 1} value=${value}></meter>
  </span><small>${value} / ${capacity} ${unit}</small>`
}

export class PartyRoster extends LitElement {
  static override properties = { book: { attribute: false } }
  declare book: Book | undefined

  static override styles = [
    fittings,
    css`
      :host{display:grid;container-type:inline-size;min-width:0;grid-template-columns:minmax(0,1fr);gap:9px}
      button{
        display:grid;grid-template-columns:clamp(52px,22cqw,72px) minmax(0,1fr);gap:4px 13px;
        text-align:left;align-items:center;line-height:1.15;padding:10px 13px;
      }
      .cameo{
        grid-area:1/1/3/2;display:block;position:relative;padding:3px 3px 0;border-radius:50% 50% 4px 4px / 38% 38% 4px 4px;
        background:linear-gradient(130deg,#68401d,#fff1a6 23%,#bd7d37 40%,#583217 53%,#e3b767 86%,#533014);
        box-shadow:0 0 0 1px #100a08,0 2px 4px #060303,inset 0 1px #ffe9a7;
      }
      svg{
        display:block;width:100%;border-radius:50% 50% 0 0 / 45% 45% 0 0;
        box-shadow:0 0 0 1px #251107,inset 0 3px 7px #110904cc;
        background:radial-gradient(ellipse,var(--aura) 14%,#080c17 95%);
      }
      .rank{
        display:block;position:relative;margin:-3px -6px 0;text-align:center;
        background:linear-gradient(100deg,#966328,#ffe2a0 34%,#d8a75c 70%,#aa6a2e);
        color:#301800;border:1px solid #311909;border-radius:3px;
        box-shadow:inset 0 1px #fff0a3,inset 0 -1px #693e1a,0 1px 2px #0c0906;
        font:bold 11px/1.65 Georgia,serif;letter-spacing:.075em;text-transform:uppercase;text-shadow:0 1px #fff8ae7a;
      }
      .line,.stats{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:1px 6px}
      .line+.line{margin-top:1px;color:#f5e5cb}
      strong{color:#ffe3a5;font:600 20px/1.1 Georgia,serif}
      button[aria-pressed] *{-webkit-user-select:none;user-select:none}
      small{font:12px/1.25 system-ui;font-variant-numeric:tabular-nums;color:#e5d4bb;letter-spacing:normal}
      .level{color:#ffdc91;font-weight:600}
      .level::before{
        content:'';display:inline-block;width:8px;height:8px;margin:0 8px 1px 3px;transform:rotate(45deg);
        background:linear-gradient(120deg,#695b48,#160f0c 62%);box-shadow:0 0 0 1px #ba8c4f,0 0 0 2px #0b0603;
      }
      [aria-pressed=true] .level::before{
        background:radial-gradient(at 25% 30%,#fff 10%,var(--jewel,#a8f5cb) 40%,var(--enamel,#235e53));
        box-shadow:0 0 0 1px #ffe398,0 0 8px 1px var(--jewel,#a8f5cb);
      }
      .stats{
        padding-top:3px;margin-top:4px;border-top:1px solid #e8bf733d;
        color:#e9cf9d;justify-content:flex-start;column-gap:12px;
      }
      .stats b{color:#fff2d8}
      .stats .state{margin-left:auto;color:var(--jewel,#b8e6ff)}
      button:disabled{opacity:1;cursor:default}
      button:disabled .cameo{filter:grayscale(1)}
      button:disabled .state{color:#ffb6a3}
      .vitals{
        display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:2px 9px;
        text-align:right;
      }
      .vitals small{color:#ffe4d4}
      .vitals small:last-child{color:#d2ebff}
      .HP,.MP{
        position:relative;border-radius:9px;
        box-shadow:0 0 0 1px #130a04,0 1px 0 1px #ad854b,0 -1px 0 1px #090603;
      }
      .HP{--liquid:linear-gradient(#9e3723,#ffb281 22%,#e1543a 46%,#831521)}
      .MP{--liquid:linear-gradient(#135487,#ceffff 22%,#54aeec 46%,#1d3a85)}
      .HP::after,.MP::after{
        content:'';position:absolute;inset:0;border-radius:inherit;
        background:repeating-linear-gradient(to right,transparent 0 calc(25% - 1px),#180d0a77 calc(25% - 1px) 25%);
        box-shadow:inset 0 1px 2px #090503b3;
      }
      meter{display:block;appearance:none;overflow:hidden;width:100%;height:10px;border:none;border-radius:inherit;background:#110c0a}
      meter::-webkit-meter-bar{height:10px;border:none;background:transparent}
      meter::-webkit-meter-optimum-value{background:var(--liquid)}
      meter::-moz-meter-bar{background:var(--liquid)}
      @container(max-width:285px){button{column-gap:10px;padding-inline:10px}}
      @container(max-width:224px){.cameo{grid-row:1}.vitals{grid-column:1/-1}}
    `,
  ]

  private pick(index: number) {
    this.dispatchEvent(new CustomEvent('hero-pick', { detail: index, bubbles: true, composed: true }))
  }

  protected override render() {
    if (!this.book) return nothing
    const { world, run } = this.book
    return world.heroes.map((hero, i) => {
      const member = run.party[i]!
      const state = !member.hp ? 'Down' : run.battle?.used[i] ? 'Acted' : ''
      return html`<button type="button" ?disabled=${!member.hp} aria-pressed=${run.active === i} @click=${() => this.pick(i)}>
        <span>
          <span class="line"><strong>${hero.name}</strong><small class="level">Lv ${level(member)}</small></span>
          <span class="line"><span>${hero.role}</span><small>${member.xp} XP</small></span>
          <small class="stats">
            <span>Might <b>${hero.might}</b></span><span>Focus <b>${hero.focus}</b></span>
            ${state ? html`<b class="state">${state}</b>` : nothing}
          </small>
        </span>
        <span class="cameo">${portraits[i]}<span class="rank">${member.rear ? 'Rear' : 'Front'}</span></span>
        <span class="vitals">${vial('HP', member.hp, hero.hp)}${vial('MP', member.mana, hero.mana)}</span>
      </button>`
    })
  }
}
