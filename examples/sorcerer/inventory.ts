import { fittings } from '@sorcerersimulator/sdk/finish'
import { defineInstruments, meter } from '@sorcerersimulator/sdk/instruments'
import { LitElement, html, css, nothing } from 'lit'
import type { Book } from '@sorcerersimulator/sdk/project'
import { alive, at, loadout, type Member, type Transfer } from '@sorcerersimulator/sdk/rules'
import type { Item } from '@sorcerersimulator/sdk/world'
import { defineIcons } from '@sorcerersimulator/sdk/icons'

const slots = [
  ['weapon', 'Hand', 'blade'],
  ['suit', 'Body', 'armor'],
  ['belt', 'Belt', 'tonic'],
] as const
function slotFor(t: Item) {
  switch (t.effect) {
    case 'blade':
      return 'weapon'
    case 'armor':
      return 'suit'
    case 'ether':
    case 'tonic':
      return 'belt'
    default:
      return undefined
  }
}

// The figure is an inlay on the rack. The slots beside it show the actual painted relics.
function figure(m: Member, vial: Item | undefined) {
  return html`<svg class="figure" viewBox="0 0 108 176" aria-hidden="true" stroke-linejoin="round">
    <defs>
      <linearGradient id="gilt" x2="1" y2=".65">
        <stop stop-color="#8c4c22"/><stop offset=".36" stop-color="#ffebac"/><stop offset=".67" stop-color="#bb7931"/><stop offset="1" stop-color="#fcd882"/>
      </linearGradient>
      <linearGradient id="plate" x2=".82" y2=".65">
        <stop stop-color="#3f5470"/><stop offset=".39" stop-color="#e1f2fc"/><stop offset=".55" stop-color="#8798ad"/><stop offset="1" stop-color="#293a50"/>
      </linearGradient>
      <linearGradient id="silk">
        <stop stop-color="#132125"/><stop offset=".38" stop-color="#41817a"/><stop offset=".7" stop-color="#1c4849"/><stop offset="1" stop-color="#102029"/>
      </linearGradient>
    </defs>
    <g fill="none" stroke="url(#gilt)">
      <path d="M3 170V64Q3 25 54 4Q105 25 105 64V170ZM7 165V65Q7 28 54 9Q101 28 101 65V165Z"/>
      <circle cx="54" cy="49" r="31" stroke-dasharray="1.4 3.47" stroke-width="6"/>
      <circle cx="54" cy="49" r="27"/>
      <path d="M17 57H91M54 15V85M13 117H95M8 145H100" opacity=".45"/>
    </g>
    <path fill="#ebc879" d="M54 3L58 11L54 19L50 11ZM14 36L16 43L20 44L16 45L14 52L12 45L8 44L12 43ZM93 37L95 44L99 45L95 46L93 53L91 46L87 45L91 44Z"/>
    <ellipse cx="54" cy="158" rx="44" ry="7" fill="#06090b" stroke="#77532d"/>
    <path fill="#112326" stroke="#b98847" d="M36 52L26 68Q27 114 10 150L37 143L53 151L84 144L98 150Q84 120 83 64L66 49Z"/>
    <path fill="#39251e" stroke="#b48758" d="M37 111L33 145L22 154V159H43L45 146L54 115L62 146L65 159H86V154L75 145L71 111Z"/>
    <path fill="url(#silk)" stroke="url(#gilt)" stroke-width="1.6" d="M38 51L21 63L17 91L29 96L34 71L38 87L29 123L42 120L54 130L67 120L79 123L70 87L74 71L79 96L91 91L87 63L70 51Z"/>
    <path fill="#122123" stroke="#aa8047" d="M43 91L39 116L54 129L69 116L65 91Z"/>
    <path fill="none" stroke="#bd9958" d="M54 64V121M44 103L54 113L64 103M34 134L48 130M74 134L60 130"/>
    <g display=${m.suit >= 0 ? 'inline' : 'none'} fill="url(#plate)" stroke="#edc474" stroke-width="1.5">
      <path d="M31 60L54 64L77 60L70 85L54 91L38 85Z"/>
      <path d="M40 51Q19 51 15 69L30 73ZM68 51Q89 51 93 69L78 73Z"/>
      <path fill="none" d="M21 63L33 67M87 63L75 67M35 72L54 80L73 72M37 78L54 86L71 78"/>
    </g>
    <path fill="#43241a" stroke="url(#gilt)" stroke-width="1.5" d="M36 85Q54 91 72 85L74 93Q54 99 34 93ZM48 88H60V97H48Z"/>
    <g display=${vial ? 'inline' : 'none'} stroke="#ffe4a2">
      <path fill=${vial?.effect === 'ether' ? '#478ef9' : '#ce3435'} d="M67 92H73V98A7 7 0 1 1 67 98Z"/>
      <path d="M65 94H75M66 102V105" stroke-width="2"/>
    </g>
    <g display=${m.weapon >= 0 ? 'inline' : 'none'} transform="rotate(7 21 96)">
      <path fill="url(#plate)" stroke="#fffad4" d="M16 101H26L25 145L21 157L17 145Z"/>
      <path fill="#384f67" d="M21 105L25 107L21 151Z"/>
      <path fill="url(#gilt)" stroke="#42230c" d="M21 77L26 82L23 87V98L35 96L32 102L21 106L10 102L7 96L19 98V87L16 82Z"/>
    </g>
    <path fill="#573420" stroke="url(#gilt)" stroke-width="1.5" d="M16 87L29 90L27 99L15 97ZM92 87L79 90L81 99L93 97Z"/>
    <path fill="url(#silk)" stroke="url(#gilt)" stroke-width="1.8" d="M54 21Q37 25 36 45L29 54L54 66L79 54L72 45Q71 25 54 21Z"/>
    <path fill="#071114" stroke="url(#gilt)" d="M54 32Q40 38 40 50L54 58L68 50Q68 38 54 32Z"/>
    <path fill="#a4fff1" d="M44 43L51 45V47H47ZM64 43L57 45V47H61Z"/>
    <path fill="#4bc7bc" stroke="url(#gilt)" stroke-width="2" d="M54 57L60 64L54 72L48 64Z"/>
  </svg>`
}

export class InventoryPanel extends LitElement {
  static override properties = {
    book: { attribute: false },
    index: { state: true },
    outside: { state: true },
    drag: { state: true },
  }
  declare book: Book | undefined
  declare index: number
  declare outside: boolean
  declare private drag: { index: number; from: 'bag' | 'floor' | 'unbelt' | 'weapon' | 'suit' } | undefined
  constructor() {
    super()
    this.index = 0
    this.outside = false
  }
  static override styles = css`
    ${fittings}
    :host{display:grid;gap:10px;min-width:0;container-type:inline-size;color:#f1e0c1;font:14px/1.35 system-ui;overflow-wrap:anywhere}
    *{box-sizing:border-box;min-width:0}
    .gauge{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;justify-self:center;width:min(100%,340px)}
    main{display:grid;grid-template-columns:minmax(210px,41%) 1fr;gap:10px;align-items:start}
    aside,section,.rack,.items{display:grid;gap:6px;align-content:start}
    h3{margin:0;display:flex;align-items:center;justify-content:center;gap:8px;text-align:center;padding:5px;
      color:#ffdfa3;font:600 12px/1.2 Georgia,serif;text-shadow:0 1px #100703;text-transform:uppercase;letter-spacing:.1em;
      background:linear-gradient(90deg,#21150d,#74431e 45%,#241810);border-block:1px solid #b18549;box-shadow:0 1px 2px #100900}
    h3:before,h3:after{content:"";width:5px;height:5px;flex:none;background:linear-gradient(105deg,#ffe7a5,#ab763f);transform:rotate(45deg)}
    .rack,.items,.bar{padding:6px;background:var(--grain,none),linear-gradient(120deg,#271d17,#140e09);
      border:1px solid #8e6737;border-radius:5px;box-shadow:inset 0 2px 6px #000d,0 1px #ebc58144}
    .rack{grid-template-columns:minmax(0,44%) 1fr;grid-template-rows:repeat(3,minmax(52px,auto));background:radial-gradient(ellipse at 24% 28%,#265350,#132023 45%,#13100e)}
    .figure{width:100%;max-height:185px;align-self:center;grid-row:1/4}
    .items{grid-template-columns:repeat(auto-fill,minmax(min(66px,100%),1fr));min-height:55px;align-content:center}
    .items>span{grid-column:1/-1;text-align:center;color:#e6c999;font:italic 15px Georgia,serif}
    button{display:flex;justify-content:center;gap:6px;align-items:center;padding:6px;min-height:42px}
    button.cell{position:relative;flex-direction:column;justify-content:flex-start;padding:7px 2px 6px;--icon-size:34px;font:14px/1.1 Georgia,serif}
    .cell relic-icon,.slot relic-icon{box-sizing:content-box;border-radius:3px;background:radial-gradient(#453325,#130d08);box-shadow:inset 0 2px 3px #0e0604,0 1px #ac844d;padding:2px}
    .cell[aria-pressed=true]{--enamel:#236159;--jewel:#dbfff1}
    .cell[aria-pressed=true]:before{content:"";position:absolute;top:5px;left:5px;width:6px;height:6px;background:#b5fff0;transform:rotate(45deg);box-shadow:0 0 5px #83ead2}
    .count,.price{font:600 12px/1.4 system-ui;padding:0 3px;background:#1b0e06ed;color:#ffdc90;border:1px solid #986e37;border-radius:3px}
    .count{position:absolute;top:2px;right:2px}
    .price{margin-top:auto}
    button.slot{justify-content:flex-start;text-align:left;--icon-size:28px;padding:5px;gap:5px;font:14px/1.12 Georgia,serif}
    .slot small{display:block;color:#e0ba80;font:600 11px/1.4 system-ui;letter-spacing:.07em;text-transform:uppercase;user-select:none}
    .slot[draggable=false] relic-icon{filter:sepia(1);opacity:.38}
    .slot[aria-disabled=true]{cursor:default}
    button.slot.match,.items[accepts]{border-color:#8cead1;box-shadow:0 0 7px #65ccba55,inset 0 0 10px #328077}
    .slot.match small{color:#a0f9db}
    .bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:9px;--icon-size:40px}
    .bar>div{display:flex;align-items:center;gap:8px;flex:2 1 248px}
    .bar b{color:#ffe7b0;font:600 18px Georgia,serif}
    .bar strong{display:block;color:#a4f2da;font:600 14px/1.4 system-ui;font-variant-numeric:tabular-nums}
    .bar strong.loss,.blocked{color:#ffad8b}
    small{display:block;font:13px/1.4 system-ui;color:#e2cfb5}
    footer{display:flex;flex:1 1 170px;gap:6px}
    footer button{flex:1}
    footer button:first-child:enabled{background:linear-gradient(#40746a,#173a36);border-color:#dbbb70}
    @container(max-width:460px){main{grid-template-columns:1fr}.rack{grid-template-columns:minmax(0,40%) 1fr;grid-template-rows:repeat(3,minmax(48px,auto))}.figure{max-height:158px}button.slot{--icon-size:32px}}
    @container(max-width:300px){.items{grid-template-columns:repeat(auto-fill,minmax(min(57px,100%),1fr));gap:4px}button.cell{font-size:13px;--icon-size:30px}.bar{--icon-size:32px}}
  `
  private send(op: Transfer, i: number) {
    this.dispatchEvent(new CustomEvent('transfer', { detail: { op, i }, bubbles: true, composed: true }))
  }
  private select(index: number, outside: boolean) {
    this.index = index
    this.outside = outside
  }
  private endDrag() {
    this.drag = undefined
  }
  private operation(to: string): Transfer | undefined {
    if (!this.drag || !this.book) return
    const { index: i, from } = this.drag
    const t = this.book.world.items[i]
    if (!t) return
    if (to === 'bag' && from !== 'bag') return from === 'floor' ? 'take' : from
    if (from === 'bag') {
      if (to === 'floor') return 'drop'
      if (to === slotFor(t)) return to === 'belt' ? 'belt' : 'use'
    }
    return undefined
  }
  private drop(event: DragEvent, to: string) {
    event.preventDefault()
    const op = this.operation(to)
    if (op && this.drag) this.send(op, this.drag.index)
    this.endDrag()
  }
  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book,
      h = w.heroes[r.active]!,
      m = r.party[r.active]!,
      vial = w.items[m.belt],
      ended = r.won || !alive(r),
      bag = loadout(w, r),
      shop = at(w, r).kind === 'market'
    const floor = w.items.map((_, i) =>
      shop ? 1 : r.ground.filter(v => v.p === r.p && v.z === r.z && v.item === i).length,
    )
    const i = w.items[this.index] ? this.index : 0,
      t = w.items[i]!,
      stock = (this.outside ? floor : r.bag)[i]!,
      target = slotFor(t)
    const full = (item: Item) => {
      if (item.effect === 'tonic' && m.hp >= h.hp) return 'Health full'
      if (item.effect === 'ether' && m.mana >= h.mana) return 'Mana full'
      return ''
    }
    const takeLimit = () => {
      if (shop && r.gold < t.price) return 'Need ' + (t.price - r.gold) + ' more gold'
      if (bag.weight + t.weight > bag.maxWeight) return 'Too heavy for the pack'
      if (bag.bulk + t.bulk > bag.maxBulk) return 'Too bulky for the pack'
      return ''
    }
    const blocked = this.outside ? takeLimit() : full(t),
      beltLimit = vial && full(vial)
    const preview = () => {
      if (t.effect === 'armor' || t.effect === 'blade') {
        const current = m[t.effect]
        return html`<strong class=${t.power < current ? 'loss' : ''}>${t.effect === 'blade' ? 'Blade bonus' : 'Armor'} ${current} → ${t.power}</strong>`
      }
      if (t.effect === 'gold') return html`<strong>+ ${t.power} gold</strong>`
      const hp = t.effect === 'tonic',
        from = hp ? m.hp : m.mana,
        max = hp ? h.hp : h.mana
      return html`<strong>${hp ? 'Health' : 'Mana'} +${t.power} · ${from} → ${Math.min(max, from + t.power)} / ${max}</strong>`
    }
    const actions = () => {
      if (ended) return 'Expedition ended'
      if (!stock) return nothing
      if (this.outside)
        return html`<footer>
          <button ?disabled=${!!blocked} @click=${() => this.send('take', i)}>${shop ? 'Buy · ' + t.price + 'g' : 'Pick up'}</button>
        </footer>`
      return html`<footer>
        <button ?disabled=${!!blocked} @click=${() => this.send('use', i)}>${target === 'weapon' || target === 'suit' ? 'Equip' : 'Use'}</button>
        ${target === 'belt' ? html`<button @click=${() => this.send('belt', i)}>Belt</button>` : nothing}
        <button @click=${() => this.send('drop', i)}>${shop ? 'Sell · ' + Math.floor(t.price / 2) + 'g' : 'Drop'}</button>
      </footer>`
    }
    const grid = (counts: number[], outside: boolean) => {
      const compartment = outside ? 'floor' : 'bag',
        accepts = !!this.operation(compartment)
      return html`<div class="items" ?accepts=${accepts}
        @dragover=${(e: Event) => accepts && e.preventDefault()} @drop=${(e: DragEvent) => this.drop(e, compartment)}>
      ${
        counts.some(Boolean)
          ? counts.map((n, j) => {
              if (!n) return nothing
              const item = w.items[j]!,
                badge = shop && outside ? item.price + 'g' : n > 1 ? '×' + n : ''
              return html`<button class="cell" draggable=${ended ? 'false' : 'true'}
                @dragstart=${() => {
                  this.drag = { index: j, from: compartment }
                }} @dragend=${this.endDrag}
                aria-pressed=${i === j && this.outside === outside}
                @click=${() => this.select(j, outside)} @contextmenu=${(e: Event) => {
                  e.preventDefault()
                  this.select(j, outside)
                }}>
                <relic-icon kind=${item.effect} .pixels=${item.pixels}></relic-icon>
                ${item.name} ${badge ? html`<span class=${(shop && outside) || n > 99 ? 'price' : 'count'}>${badge}</span>` : nothing}
              </button>`
            })
          : html`<span>${outside ? 'Drop gear here.' : 'Empty pack'}</span>`
      }</div>`
    }
    return html`<div class="gauge">${meter('Weight', bag.weight, bag.maxWeight, 'kg')}${meter('Bulk', bag.bulk, bag.maxBulk)}</div>
      <main>
        <aside>
          <h3>${h.name} · Gear</h3>
          <div class="rack">${figure(m, vial)}
          ${slots.map(([slot, label, kind]) => {
            const gear = w.items[m[slot]],
              from = slot === 'belt' ? 'unbelt' : slot,
              match = this.drag
                ? !!this.operation(slot)
                : !gear && !ended && !this.outside && stock > 0 && slot === target
            return html`<button class=${match ? 'slot match' : 'slot'}
              title=${gear ? 'Return ' + gear.name + ' to the pack' : match ? 'Equip ' + t.name : 'Select ' + (slot === 'belt' ? 'a vial' : slot === 'suit' ? 'armor' : 'a blade')}
              aria-disabled=${ended || (!gear && !match)} draggable=${gear && !ended ? 'true' : 'false'}
              @dragstart=${() => {
                this.drag = { index: m[slot], from }
              }} @dragend=${this.endDrag} @dragover=${(e: Event) => match && e.preventDefault()} @drop=${(e: DragEvent) => this.drop(e, slot)}
              @click=${() => {
                if (ended) return
                if (gear) this.send(from, m[slot])
                else if (match) this.send(slot === 'belt' ? 'belt' : 'use', i)
              }}>
              <relic-icon kind=${gear?.effect ?? kind} .pixels=${gear?.pixels}></relic-icon>
              <span><small>${label}</small>${gear?.name ?? 'Empty'}</span>
            </button>`
          })}</div>
          ${vial && !ended ? html`<button ?disabled=${!!beltLimit} @click=${() => this.send('quaff', m.belt)}>Drink from belt${beltLimit ? ' · ' + beltLimit : ''}</button>` : nothing}
        </aside>
        <section><h3>Company pack</h3>${grid(r.bag, false)}<h3>${shop ? 'Merchant stock' : 'On the ground'}</h3>${grid(floor, true)}</section>
      </main>
      <div class="bar">
        <div role="status">
          ${
            stock
              ? html`<relic-icon kind=${t.effect} .pixels=${t.pixels}></relic-icon>
            <span><b>${t.name}</b>${preview()}
              <small>${t.weight} kg · ${t.bulk} bulk · ${t.price} gold</small>
              ${blocked && !ended ? html`<small class="blocked">${blocked}</small>` : nothing}
            </span>`
              : 'Select an item to inspect it.'
          }
        </div>
        ${actions()}
      </div>
      <small>Drag between compartments or select an item and choose an action. Tap equipped gear to pack it.</small>`
  }
}
export function defineInventory() {
  defineIcons()
  defineInstruments()
  if (!customElements.get('inventory-panel')) customElements.define('inventory-panel', InventoryPanel)
}
