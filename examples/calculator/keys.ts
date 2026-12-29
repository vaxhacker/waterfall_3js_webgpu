import { css, html, LitElement } from 'lit'
import { icon } from '@calculatorsimulator/sdk/icons'

const graphKeys = ['Y=', 'window', 'zoom', 'trace', 'graph'] as const
const shifted: Record<string, string> = {
  'Y=': 'stat plot',
  window: 'tblset',
  zoom: 'format',
  trace: 'calc',
  graph: 'table',
  mode: 'quit',
  del: 'ins',
  X: 'A',
  stat: 'matrix',
  math: 'draw',
  prgm: 'script',
  vars: 'store',
  clear: 'home',
  'x⁻¹': 'x³',
  sin: 'sin⁻¹',
  cos: 'cos⁻¹',
  tan: 'tan⁻¹',
  '^': 'π',
  'x²': '√',
  ',': 'EE',
  '(': '{',
  ')': '}',
  '÷': 'e',
  log: '10ˣ',
  '7': 'abs',
  '8': 'min',
  '9': 'max',
  '×': 'nCr',
  ln: 'eˣ',
  '4': 'int',
  '5': 'round',
  '6': 'mod',
  '−': 'nPr',
  'sto→': 'recall',
  '1': '!',
  '2': '°',
  '3': 'iPart',
  '+': 'fPart',
  on: 'off',
  '0': 'ans',
  '.': 'e',
  '(−)': 'ans',
  enter: 'entry',
}
const editing = ['2nd', 'mode', 'del', 'alpha', 'X', 'stat'] as const
const body = [
  'math',
  'prgm',
  'vars',
  'clear',
  'home',
  'x⁻¹',
  'sin',
  'cos',
  'tan',
  '^',
  'x²',
  ',',
  '(',
  ')',
  '÷',
  'log',
  '7',
  '8',
  '9',
  '×',
  'ln',
  '4',
  '5',
  '6',
  '−',
  'sto→',
  '1',
  '2',
  '3',
  '+',
  'on',
  '0',
  '.',
  '(−)',
  'enter',
] as const
const directions = ['left', 'up', 'right', 'down'] as const
export const calculatorKeys = [...graphKeys, ...editing, ...body, ...directions] as const
export type CalculatorKey = (typeof calculatorKeys)[number]
const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
export class CalculatorKeys extends LitElement {
  static override properties = { second: { type: Boolean }, alpha: { type: Boolean }, variable: {}, view: {} }
  declare second: boolean
  declare alpha: boolean
  declare variable: string
  declare view: string
  constructor() {
    super()
    this.second = false
    this.alpha = false
    this.variable = 'X'
    this.view = 'graph'
  }
  private resolveKey(id: CalculatorKey) {
    const letter = letters[body.findIndex(key => key === id)]
    return this.alpha && letter ? letter : this.second && shifted[id] ? shifted[id]! : id
  }
  press(id: CalculatorKey) {
    if (!calculatorKeys.includes(id)) throw RangeError('Unknown calculator key.')
    const key = this.resolveKey(id)
    if (key === '2nd') {
      this.second = !this.second
      this.alpha = false
      return
    }
    if (key === 'alpha') {
      this.alpha = !this.alpha
      this.second = false
      return
    }
    this.second = false
    this.alpha = false
    this.dispatchEvent(new CustomEvent('calculator-key', { detail: key, bubbles: true, composed: true }))
  }
  private key(id: CalculatorKey) {
    const alt = shifted[id]
    const value = this.resolveKey(id)
    const number = /^[0-9.]$/.test(id) || id === '(−)'
    const op = ['+', '−', '×', '÷', '^'].includes(id)
    const type =
      id === 'enter' || id === '2nd'
        ? 'orange'
        : graphKeys.some(k => k === id)
          ? 'dark'
          : number
            ? 'ivory'
            : op
              ? 'op'
              : 'stone'
    const active = (id === '2nd' && this.second) || (id === 'alpha' && this.alpha)
    const text = value === 'X' ? this.variable : value
    return html`<button class=${type + (active ? ' active' : '') + (number || op ? ' big' : '')}
      data-key=${id} title=${alt ? id + ' · 2nd ' + alt : id} aria-label=${text}
      @pointerdown=${(e: PointerEvent) => e.preventDefault()} @click=${() => this.press(id)}>
        ${graphKeys.some(k => k === id) ? html`<span>${this.second ? id : alt}</span>` : ''}
        ${id === this.view ? html`<i></i>` : ''}${text}
    </button>`
  }
  override render() {
    return html`<div class="graph">${graphKeys.map(key => this.key(key))}</div>
      <div class="edit">${editing.map(key => this.key(key))}
        <div class="pad">
        ${directions.map(
          id => html`<button class=${id}
          aria-label=${'Move ' + id} @pointerdown=${(e: PointerEvent) => e.preventDefault()}
          @click=${() => this.press(id)}>${icon(id)}</button>`,
        )}
        </div>
      </div>
      <div class="body">${body.map(key => this.key(key))}</div>`
  }
  static override styles = css`
    :host { display:grid; grid-template-rows:minmax(0,1.12fr) minmax(0,2.05fr) minmax(0,7.6fr); min-width:0; min-height:0;
      gap:var(--space); --gap:clamp(7px, .85cqw, 14px); --space:clamp(13px,1.6cqw,24px); }
    .edit,.body,.graph{ display:grid; grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--gap) }
    .graph{padding-top:15px}
    .edit{grid-template-rows:repeat(2,minmax(0,1fr))}
    .body{grid-template-rows:repeat(7,minmax(0,1fr))}
    button{scroll-margin-top:calc(var(--screen, 0px) + 6px)}
    button { position:relative;cursor:pointer; font:650 clamp(12px,1.13cqw,17px) Arial,sans-serif;
      min-height:35px;color:#212725; background:linear-gradient(#d3d3cd,#bfc0bb);
      border-radius:clamp(7px,.78cqw,12px); border:1px solid #888983; padding:0;
      box-shadow:inset 0 1px #ffffffb0,inset 0 -3px 1px #0002,0 1px 0 1px #83837f,0 3px 0 1px #5c5e59,0 5px 6px #2224,0 0 0 3px #b8b9b2;
      touch-action:manipulation;user-select:none; }
    button:hover{ filter:brightness(1.06) }
    button:focus-visible{outline:3px solid #198691;outline-offset:3px}
    button:active,button.active{transform:translateY(2px);box-shadow:0 1px 1px 1px #555, inset 0 2px 3px #0004}
    button.active{ outline:2px solid #398281 }
    .ivory{background:linear-gradient(#fffef9,#f6f5ef)}
    .dark,.op {background:linear-gradient(#454b4b,#343a3a);color:#fcfbf7;border-color:#292c2b;
      box-shadow:inset 0 1px #ffffff45,inset 0 -3px 1px #0002,0 3px 0 1px #181d1d,0 6px 6px #20221e40,0 0 0 3px #b1b1a9}
    .op{background:linear-gradient(#676b6a,#575c5b)}
    .dark{ text-transform:uppercase; font-size:clamp(10px,.88cqw,14px);letter-spacing:-.015em }
    .orange{ background:linear-gradient(#ff7c42,#f5622b); color:#251d14;border-color:#b64a20;
      box-shadow:inset 0 1px #fff6,inset 0 -3px 1px #0001,0 3px 0 1px #963d1c,0 5px 6px #542b1940,0 0 0 3px #beb8ab}
    .big{font-size:clamp(19px,1.92cqw,30px);font-weight:500}
    [data-key="(−)"]{font-size:clamp(15px,1.45cqw,22px)}
    [data-key="enter"],[data-key="on"],[data-key="home"],[data-key="clear"]{font-size:clamp(11px,.96cqw,15px);text-transform:uppercase}
    [data-key="alpha"]{color:#166558}
    i { position:absolute;top:4px;left:calc(50% - 7px);width:14px;height:2px;background:#bbff81;box-shadow:0 0 5px #b7ff54 }
    span {position:absolute;left:-5%;width:110%;top:-19px;text-transform:uppercase;letter-spacing:.04em;font:700 clamp(9px,.74cqw,12px) Arial;color:#9b411a}
    .pad {grid-area:1/4/3/6;display:grid;grid-template:repeat(3,1fr)/repeat(3,1fr);position:relative;
      justify-self:center;min-height:0;min-width:0;aspect-ratio:1;height:100%;max-width:100%;border-radius:50%;
      background:radial-gradient(circle,#414645 0 24%,#2e3333 25% 28%,#555b59 29% 60%,#434846);
      box-shadow:inset 0 2px 2px #ffffff82,0 3px 1px 1px #212522,0 5px 7px #10110e77,0 0 0 4px #bcbeb6; }
    .pad button {display:grid;place-items:center;min-height:0;border:0;box-shadow:none;background:none;color:white;border-radius:50%}
    .pad button:hover{background:#fff2}
    .pad svg{width:52%;stroke-width:2.6}
    .up{grid-area:1/2}.down{grid-area:3/2}.left{grid-area:2/1}.right{grid-area:2/3}
    @container (max-width:880px){
      :host{--space:15px;--gap:9px}
      button{min-height:40px;font-size:14px}
      .big{font-size:23px}
      .dark{font-size:11px}
    }
    @container (max-width:365px){.dark{font-size:9px}button{font-size:12px}.big{font-size:20px}}
  `
}
export function defineKeys() {
  if (!customElements.get('calculator-keys')) customElements.define('calculator-keys', CalculatorKeys)
}

declare global {
  interface HTMLElementTagNameMap {
    'calculator-keys': CalculatorKeys
  }
}
