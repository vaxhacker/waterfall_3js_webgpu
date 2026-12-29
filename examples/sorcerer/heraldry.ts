import { LitElement, css, html } from 'lit'

/** Engraved paths in a 40-unit square. Every window has its own die. */
const dies: Record<string, string> = {
  party:
    'M8 30v-4Q8 21 14 21L20 29L26 21Q32 21 32 26V30Z M15 13a5 6 0 1 0 10 0a5 6 0 1 0-10 0M10 12Q4 14 9 19M30 12Q36 14 31 19',
  inventory:
    'M12 12V9Q20 3 28 9V12M8 12L5 30Q20 35 35 30L32 12ZM8 13L16 21H24L32 13M17 19V26H23V19Z M10 26V29 M30 26V29',
  spellbook:
    'M20 15Q13 10 5 12V30Q13 28 20 33Q27 28 35 30V12Q27 10 20 15V33M9 18L15 19M9 23L15 24M25 19L31 18M25 24L31 23M20 5V10M17 7H23',
  tactics:
    'M7 6L13 8L29 26L27 29L8 12ZM22 31L32 21M29 28L34 33M21 15L28 8L34 6L32 12L25 19M15 21L11 26L14 29L19 24M8 21L18 31M12 28L6 34',
  map: 'M20 3L24 16L37 20L24 24L20 37L16 24L3 20L16 16ZM20 3V20H37M3 20H20V37M10 12A13 13 0 0 1 15 8M25 8Q29 10 31 13M31 27Q29 30 25 32M15 32Q11 30 9 27',
  plan: 'M5 34V6H35V34H17V20H23V27H28V13H12V34M6 19H11M19 6V13M35 20H29',
  archive:
    'M10 7H30Q35 7 35 14H29M11 7Q6 7 6 14V28Q6 34 12 34H29M29 7V26M12 34Q17 34 17 26H34Q34 34 29 34M11 14H23M11 19H23',
  realm: 'M5 12L14 19L20 7L26 19L35 12L31 27H9ZM9 31H31M20 19L23 22L20 25L17 22Z',
  discussion:
    'M5 10Q20 4 35 10V25Q31 28 18 28L10 34L11 27L5 25ZM12 17L13 18L12 19L11 18ZM20 17L21 18L20 19L19 18ZM28 17L29 18L28 19L27 18Z',
  journal: 'M5 35L33 7M8 32L10 21Q13 6 35 5Q33 16 28 20L21 21L24 24L8 32M12 24V19M19 18V13',
  world:
    'M35 20A15 15 0 1 1 5 20A15 15 0 1 1 35 20ZM20 5Q5 20 20 35Q35 20 20 5M5 20H35M9 11Q20 18 31 11M9 29Q20 22 31 29',
  light: 'M14 8H26L32 14L28 31H12L8 14ZM16 8Q20 -1 24 8M9 14H31M10 34H30M20 17Q12 27 20 28Q28 27 20 17Z',
  heroes: 'M11 31V21L7 18V14Q8 5 20 5Q32 5 33 14V18L29 21V31L23 34V19L31 15L20 16L9 15L17 19V34ZM20 5V11',
  forge: 'M4 13H36Q33 20 25 20V24L30 30H10L15 24V21Q7 20 4 13ZM7 9H27M23 4L25 8L29 4',
  magic:
    'M20 3L25 14L37 20L25 25L20 37L15 25L3 20L15 14ZM20 13L25 20L20 27L15 20ZM8 6V12M5 9H11M32 28V34M29 31H35',
  icons: 'M8 32L15 19L30 5L35 10L20 25ZM15 19L20 25M10 27Q4 29 5 35Q17 35 16 29M27 9L31 13',
  events: 'M20 34V22L8 16V7M4 11L8 7L12 11M20 22L32 16V7L28 11M32 7L36 11M20 12L23 15L20 18L17 15Z',
  signs: 'M9 34V12Q20 -1 31 12V34ZM14 27L20 21L15 15L24 10V27M20 21L26 17',
  bestiary:
    'M4 20Q20 -2 36 20Q20 42 4 20ZM13 20A7 7 0 1 0 27 20A7 7 0 1 0 13 20M20 17V23M8 11L6 7M32 11L34 7',
  creature:
    'M11 15Q4 12 6 4L15 11Q20 9 25 11L34 4Q36 12 29 15L32 23L24 34H16L8 23ZM13 20L18 22L15 24ZM27 20L22 22L25 24ZM17 28H23L20 31Z',
  script: 'M14 10L5 20L14 30M26 10L35 20L26 30M23 5L17 35',
  guide: 'M6 8H28Q33 8 33 13V31H10Q6 31 6 27ZM11 8V31M16 18Q16 11 22 13Q29 15 23 20L21 22M21 25V26',
}

export class GuildPlate extends LitElement {
  static override properties = { device: {}, left: {}, right: {}, reading: {}, result: {} }
  declare device: string
  declare left: string
  declare right: string
  declare reading: string
  declare result: string
  static override styles = css`
    :host{display:grid;grid-template-columns:minmax(0,1fr) 62px minmax(0,1fr);gap:6px;align-items:center;position:relative;isolation:isolate;padding:3px 10px;color:#ffe3a8;font:17px/1.16 Georgia,serif;text-align:center;background:linear-gradient(90deg,#0505056e,transparent 28% 72%,#0505056e),linear-gradient(#ffffff11,#03010044);border-block:1px solid #caa36177;box-shadow:0 1px 1px #050301,inset 0 1px #120804}
    :host:before,:host:after{content:'';position:absolute;top:calc(50% - 4px);left:1px;width:8px;height:8px;border-radius:50%;background:linear-gradient(130deg,transparent 39%,#251407 43% 58%,transparent 61%),radial-gradient(ellipse at 40% 20%,#ffe5a4,#9b6632 53%,#331300);box-shadow:0 0 0 1px #160b03,0 1px 1px #af8d53}
    :host:after{left:auto;right:1px;transform:rotate(65deg)}
    .badge{align-self:center;position:relative;display:grid;place-items:center;height:54px}
    svg{width:68px;position:absolute;filter:drop-shadow(0 2px 2px #000a)}
    text{color:#ffd491}
    .measure{min-width:0;text-shadow:0 2px 2px #000;overflow-wrap:anywhere;padding:0 2px}
    small{display:block;color:#ddbd85;letter-spacing:.16em;font:bold 10px/1.6 Georgia,serif;text-transform:uppercase}
    b{font:inherit;font-variant-numeric:tabular-nums;color:var(--jewel,#a9e3d3);font-weight:600}
  `
  protected override render() {
    const mark = Object.hasOwn(dies, this.device) ? dies[this.device] : dies.creature
    return html`<div class="measure"><small>${this.left}</small><b>${this.reading}</b></div>
    <div class="badge"><svg viewBox="0 0 68 68" aria-hidden="true">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#875022"/><stop offset=".29" stop-color="#fff3b2"/><stop offset=".55" stop-color="#bd893e"/><stop offset=".75" stop-color="#704020"/><stop offset="1" stop-color="#efc578"/></linearGradient>
      <radialGradient id="glass" cx=".36" cy=".21" r=".85"><stop stop-color="var(--enamel,#357567)"/><stop offset="1" stop-color="#0c0807"/></radialGradient>
    </defs>
    <path fill="#21130e" stroke="url(#g)" stroke-width="2" d="M34 1L40 7 59 10 57 39Q55 52 34 66Q13 52 11 39L9 10 28 7Z"/>
    <path fill="url(#glass)" stroke="url(#g)" d="M34 6L40 11 55 13 53 38Q51 50 34 61Q17 50 15 38L13 13 28 11Z"/>
    <path d=${mark} transform="translate(14 11)" stroke="#1a0b06" stroke-width="3.8" fill="none" stroke-linejoin="round"/>
    <path d=${mark} transform="translate(14 10)" stroke="#ffe7a0" stroke-width="2.1" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M34 49L37 53L34 57L31 53Z" fill="var(--jewel,#b9ffed)"/>
    </svg></div>
    <div class="measure"><small>${this.right}</small><b>${this.result}</b></div>`
  }
}
export function defineHeraldry() {
  if (!customElements.get('guild-plate')) customElements.define('guild-plate', GuildPlate)
}
export function plate(
  device: string,
  left: string,
  reading: string | number,
  right: string,
  result: string | number,
) {
  return html`<guild-plate .device=${device} .left=${left} .reading=${String(reading)} .right=${right} .result=${String(result)}></guild-plate>`
}
