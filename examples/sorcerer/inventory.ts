import { fittings } from '@sorcerersimulator/sdk/finish'
import { defineInstruments, meter } from '@sorcerersimulator/sdk/instruments'
import { LitElement, html, css, nothing } from 'lit'
import type { Book } from '@sorcerersimulator/sdk/project'
import { at, loadout, type Transfer } from '@sorcerersimulator/sdk/rules'
import { defineIcons } from '@sorcerersimulator/sdk/icons'

export class InventoryPanel extends LitElement {
  static override properties = {
    book: { attribute: false },
    index: { state: true },
    outside: { state: true },
  }
  declare book: Book | undefined
  declare index: number
  declare outside: boolean
  private drag: { index: number; from: string } | undefined
  constructor() {
    super()
    this.index = 0
    this.outside = false
  }
  static override styles = css`
    ${fittings}
    :host{display:grid;gap:12px;color:#e3dbbf;container-type:inline-size;font:14px/1.35 system-ui}
    footer,.bar{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
    b{color:#ffd596;font:600 19px Georgia,serif}
    main{display:grid;grid-template-columns:145px 1fr;gap:12px}
    aside,section{min-width:0;display:grid;gap:7px;align-content:start}
    h3{margin:0;padding:4px 9px;font-size:11px;text-transform:uppercase;letter-spacing:2px;background:linear-gradient(100deg,#653e1b,#241810);color:#ffdb90;border-top:1px solid #87704b}
    .items{display:grid;grid-template-columns:repeat(auto-fill,minmax(75px,1fr));gap:4px;background:repeating-linear-gradient(0deg,#e5b67c05 0 1px,transparent 1px 5px),#130d09;box-shadow:inset 1px 2px 4px #0009;padding:6px;min-height:72px}
    button{font:inherit;font-size:13px;color:inherit;border:1px solid #54617a;border-bottom-color:#10182a;border-right-color:#141423;background:#283243;padding:7px;display:flex;gap:5px;align-items:center;justify-content:center;cursor:pointer;min-height:36px;overflow-wrap:anywhere}
    button[aria-pressed=true],button:enabled:hover{background:#3a3735;border:1px solid #ffca69}
    button:disabled{opacity:.6;cursor:default}
    button.cell{display:grid;justify-items:center;font-size:12px}
    button.slot{min-height:63px;justify-content:flex-start;text-align:left}
    .items span{align-self:center;color:#9aa9bd;grid-column:1/-1;padding:5px;font-size:13px}
    small{display:block;color:#bbbbcd}.bar{background:#1a1009;border-block:1px solid #a98046;padding:10px}.bar div{flex:1}footer button{flex:1}
    .gauge{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;justify-self:center;width:min(100%,380px)}
    .items button.cell{font:13px/1.15 Georgia,serif;color:#fae0af;padding:7px 3px;--icon-size:36px;align-content:start;gap:7px}
    button.slot{font:15px Georgia,serif;--icon-size:37px}
    button.slot small{font:11px/1.5 system-ui;color:#e3bf89;letter-spacing:.08em;text-transform:uppercase}
    .bar small,.items span,small{color:#dfceb5}
    @container(max-width:400px){main{grid-template-columns:1fr}aside{grid-template-columns:repeat(3,minmax(0,1fr))}aside h3{grid-column:1/-1}button.slot{flex-direction:column;text-align:center}.items{grid-template-columns:repeat(auto-fill,minmax(62px,1fr))}}
  `
  private send(op: Transfer, i = this.index) {
    this.dispatchEvent(new CustomEvent('transfer', { detail: { op, i }, bubbles: true, composed: true }))
  }
  private begin(index: number, from: string) {
    this.drag = { index, from }
  }
  private drop(event: DragEvent, to: string) {
    event.preventDefault()
    if (!this.drag || !this.book) return
    const { index: i, from } = this.drag
    this.drag = undefined
    const t = this.book.world.items[i]
    if (!t) return
    if (to === 'bag' && from !== 'bag') this.send(from === 'floor' ? 'take' : (from as Transfer), i)
    if (from === 'bag') {
      if (to === 'floor') this.send('drop', i)
      if (to === 'belt') this.send('belt', i)
      if ((to === 'weapon' && t.effect === 'blade') || (to === 'suit' && t.effect === 'armor'))
        this.send('use', i)
    }
  }
  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book,
      h = w.heroes[r.active]!,
      m = r.party[r.active]!,
      bag = loadout(w, r),
      shop = at(w, r).kind === 'market'
    const floor = w.items.map((_, i) =>
      shop ? 1 : r.ground.filter(v => v.p === r.p && v.z === r.z && v.item === i).length,
    )
    const i = w.items[this.index] ? this.index : 0,
      t = w.items[i]!,
      stock = (this.outside ? floor : r.bag)[i]!
    const grid = (
      counts: number[],
      outside: boolean,
    ) => html`<div class="items" @dragover=${(e: Event) => e.preventDefault()} @drop=${(e: DragEvent) => this.drop(e, outside ? 'floor' : 'bag')}>
      ${
        counts.some(Boolean)
          ? counts.map((n, j) =>
              !n
                ? nothing
                : html`<button class="cell" draggable="true"
      @dragstart=${() => this.begin(j, outside ? 'floor' : 'bag')} @dragend=${() => {
        this.drag = undefined
      }}
      aria-pressed=${i === j && this.outside === outside}
      @click=${() => {
        this.index = j
        this.outside = outside
      }} @contextmenu=${(e: Event) => {
        e.preventDefault()
        this.index = j
        this.outside = outside
      }}>
      <relic-icon kind=${w.items[j]!.effect} .pixels=${w.items[j]!.pixels}></relic-icon>${w.items[j]!.name} ${shop && outside ? w.items[j]!.price + 'g' : n > 1 ? '×' + n : ''}</button>`,
            )
          : html`<span>${outside ? 'Drop gear here.' : 'Empty pack'}</span>`
      }</div>`
    return html`<div class="gauge">${meter('Weight', bag.weight, bag.maxWeight, 'kg')}${meter('Bulk', bag.bulk, bag.maxBulk)}</div>
      <main><aside><h3>${h.name} · Gear</h3>${(['weapon', 'suit', 'belt'] as const).map((slot, j) => {
        const gear = w.items[m[slot]]
        return html`<button class="slot" draggable=${gear ? 'true' : 'false'} @dragstart=${() => this.begin(m[slot], slot === 'belt' ? 'unbelt' : slot)}
          @dragend=${() => {
            this.drag = undefined
          }} @dragover=${(e: Event) => e.preventDefault()} @drop=${(e: DragEvent) => this.drop(e, slot)}
          @click=${() => {
            if (gear) this.send(slot === 'belt' ? 'unbelt' : slot)
            else if (
              !this.outside &&
              stock &&
              (slot === 'belt' || t.effect === (slot === 'weapon' ? 'blade' : 'armor'))
            )
              this.send(slot === 'belt' ? 'belt' : 'use', i)
          }}>
          ${gear ? html`<relic-icon kind=${gear.effect} .pixels=${gear.pixels}></relic-icon>` : nothing}<span><small>${['Hand', 'Body', 'Belt'][j]}</small>${gear?.name ?? 'Empty'}</span></button>`
      })}${m.belt >= 0 ? html`<button @click=${() => this.send('quaff')}>Drink from belt</button>` : nothing}</aside>
      <section><h3>Company pack</h3>${grid(r.bag, false)}<h3>${shop ? 'Merchant stock' : 'On the ground'}</h3>${grid(floor, true)}</section></main>
      <div class="bar"><relic-icon kind=${t.effect} .pixels=${t.pixels}></relic-icon><div><b>${t.name}</b><small>${t.effect} +${t.power} · ${t.weight} kg · ${t.bulk} bulk · ${t.price} gold</small></div></div>
      <footer>${
        this.outside
          ? html`<button ?disabled=${!stock} @click=${() => this.send('take', i)}>${shop ? 'Buy · ' + t.price + 'g' : 'Pick up'}</button>`
          : html`<button ?disabled=${!stock} @click=${() => this.send('use', i)}>${['armor', 'blade'].includes(t.effect) ? 'Equip' : 'Use'}</button>
        ${['ether', 'tonic'].includes(t.effect) ? html`<button ?disabled=${!stock} @click=${() => this.send('belt', i)}>Belt</button>` : nothing}
        <button ?disabled=${!stock} @click=${() => this.send('drop', i)}>${shop ? 'Sell · ' + Math.floor(t.price / 2) + 'g' : 'Drop'}</button>`
      }</footer>
      <small>Drag items between compartments or tap an item and choose an action. Tap equipped gear to pack it.</small>`
  }
}
export function defineInventory() {
  defineIcons()
  defineInstruments()
  if (!customElements.get('inventory-panel')) customElements.define('inventory-panel', InventoryPanel)
}
