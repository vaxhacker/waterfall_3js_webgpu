import { LitElement, css, html, nothing } from 'lit'
import { fittings } from '@sorcerersimulator/sdk/finish'
import { Renderer } from '@sorcerersimulator/sdk/renderer'
import { monster } from '@sorcerersimulator/sdk/art'
import { at, level, target, distance } from '@sorcerersimulator/sdk/rules'
import { glyphs, type Enemy, type EventCard } from '@sorcerersimulator/sdk/world'
import type { Book } from '@sorcerersimulator/sdk/project'

function send(target: HTMLElement, type: string, detail: number) {
  target.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }))
}
const common = css`
:host{display:block;min-width:0;color:inherit;font:inherit}
button{font:inherit;color:inherit;background:#182533;border:1px solid #afbdd338;cursor:pointer;border-radius:5px;padding:8px}
button:enabled:hover,button[aria-pressed=true]{border-color:var(--gold,#e5c186);color:var(--gold,#e5c186)}
button:disabled{opacity:.6;cursor:default}
button:focus-visible{outline:2px solid #ffda84}
`

export class SorcererView extends LitElement {
  static override properties = { book: { attribute: false }, paused: { type: Boolean } }
  declare book: Book | undefined
  declare paused: boolean
  static override styles =
    css`:host{display:block;position:relative;overflow:hidden;background:#0a1321} canvas{position:absolute;inset:0;width:100%;height:100%;image-rendering:pixelated}`
  private renderer: Renderer | undefined
  private raf = 0
  private drawn = 0
  private reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private observer = new ResizeObserver(() => this.requestUpdate())
  mode = 'Starting'
  private base = document.createElement('canvas')
  private overlay = document.createElement('canvas')
  override connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
    this.requestUpdate()
    this.reduced.addEventListener('change', this.wake)
    this.addEventListener('renderer-ready', this.wake)
  }
  private wake = () => this.requestUpdate()
  override disconnectedCallback() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.observer.disconnect()
    this.reduced.removeEventListener('change', this.wake)
    this.removeEventListener('renderer-ready', this.wake)
    this.renderer?.destroy()
    this.renderer = undefined
    this.base = document.createElement('canvas')
    this.overlay = document.createElement('canvas')
    super.disconnectedCallback()
  }
  private frame = (time: number) => {
    this.raf = 0
    if (!this.isConnected || !this.book || !this.renderer) return
    const stop = this.reduced.matches || this.paused
    if (time - this.drawn >= (this.mode === 'WebGPU' ? 32 : 49) || !this.drawn) {
      this.renderer.draw(this.book, time, stop)
      this.drawn = time
    }
    if (!stop) this.raf = requestAnimationFrame(this.frame)
  }
  protected override updated() {
    if (!this.isConnected) return
    this.renderer ??= new Renderer(this.base, this.overlay, (mode, detail) => {
      this.mode = mode
      this.dispatchEvent(
        new CustomEvent('renderer-ready', { detail: { mode, detail }, bubbles: true, composed: true }),
      )
    })
    this.drawn = 0
    if (!this.raf) this.raf = requestAnimationFrame(this.frame)
  }
  protected override render() {
    return html`${this.base}${this.overlay}`
  }
}
export class CreaturePortrait extends LitElement {
  static override properties = { creature: { attribute: false } }
  declare creature: Enemy | undefined
  static override styles = [
    common,
    css`:host{background:radial-gradient(ellipse at center,#405061,#100f16);border:2px ridge #ac824d;border-radius:45% 45% 4px 4px;overflow:hidden;box-shadow:0 0 0 1px #181107,0 2px 4px #080708} canvas{display:block;width:100%;image-rendering:pixelated}`,
  ]
  protected override render() {
    if (!this.creature) return nothing
    const image = monster(this.creature)
    image.setAttribute('aria-label', this.creature.name)
    return html`${image}`
  }
}

export class DungeonGrid extends LitElement {
  static override properties = {
    book: { attribute: false },
    floor: { type: Number },
    fog: { type: Boolean },
    editable: { type: Boolean, reflect: true },
  }
  declare book: Book | undefined
  declare floor: number | undefined
  declare fog: boolean
  declare editable: boolean
  static override styles = [
    common,
    css`
  :host{container-type:inline-size}
  section{display:grid;gap:1px;background:#1a140c;padding:5px;border:3px double #b18d53;box-shadow:0 2px 8px #060604a8}
  button{font:600 min(4.6cqw,17px)/1 monospace;padding:0;aspect-ratio:1;min-width:0;min-height:0;border-radius:1px;border:0;color:#e0c594;background:#555044}
  button:disabled{opacity:1}button:hover:enabled,button:focus-visible{outline:2px solid #fff;z-index:1}
  :host([editable]) section{touch-action:none;user-select:none}button[data-ink]{background:#ffbf5f;color:#112235}
  .wall{background:linear-gradient(135deg,#362b1e,#161711);color:#29241c;box-shadow:inset 1px 1px #ffffff13}.enemy,.trap{color:#ffb1a0;background:#61352b}.event,.spring{color:#6ff5d1}
  .relic,.key,.cache,.market,.lock,.up,.down{color:#ffda7e}.here{color:#162233;background:#ffd684}
  .hidden{background:#100f0b;color:transparent}
  `,
  ]
  private stroke: { id: number; cells: Set<number>; origin: Book } | undefined
  private point(e: PointerEvent) {
    const holder = e.currentTarget as HTMLElement
    const gesture = this.stroke
    if (!gesture || e.pointerId !== gesture.id || !this.book) return
    const f = this.book.world.floors[this.floor ?? this.book.run.z]
    if (!f) return
    const rect = holder.getBoundingClientRect()
    const x = Math.floor(((e.clientX - rect.left - 4) * f.width) / (rect.width - 8))
    const y = Math.floor(((e.clientY - rect.top - 4) * f.height) / (rect.height - 8))
    if (x < 0 || x >= f.width || y < 0 || y >= f.height) return
    const i = y * f.width + x
    if (!gesture.cells.has(i)) {
      gesture.cells.add(i)
      holder.children[i]?.setAttribute('data-ink', '')
    }
  }
  private finish(e: PointerEvent) {
    const gesture = this.stroke
    if (!gesture || gesture.id !== e.pointerId) return
    this.stroke = undefined
    for (const el of (e.currentTarget as HTMLElement).querySelectorAll('[data-ink]'))
      el.removeAttribute('data-ink')
    if (e.type !== 'pointerup' || this.book !== gesture.origin) return
    const cells = Array.from(gesture.cells)
    if (cells.length === 1) send(this, 'cell-pick', cells[0]!)
    else if (cells.length)
      this.dispatchEvent(new CustomEvent('cell-stroke', { detail: cells, bubbles: true, composed: true }))
  }
  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book,
      z = this.floor ?? r.z,
      f = w.floors[z]
    if (!f) return nothing
    return html`<section @pointerdown=${(e: PointerEvent) => {
      if (!this.editable || !this.book || !e.isPrimary || e.button !== 0) return
      this.stroke = { id: e.pointerId, cells: new Set<number>(), origin: this.book }
      ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
      this.point(e)
    }} @pointermove=${this.point} @pointerup=${this.finish} @lostpointercapture=${this.finish}
      style=${'grid-template-columns:repeat(' + f.width + ',1fr)'}>${f.cells.map((tile, i) => {
        const k = this.fog ? at(w, r, i, z).kind : tile.kind,
          here = z === r.z && i === r.p,
          hidden = this.fog && !r.seen[z]![i]
        const label =
          (i % f.width) + 1 + ', ' + (Math.floor(i / f.width) + 1) + ' ' + (hidden ? 'Unexplored' : k)
        return html`<button ?disabled=${!this.editable} title=${label} aria-label=${label} class=${hidden ? 'hidden' : here ? 'here' : k}
        @click=${(e: MouseEvent) => {
          if (!e.detail) send(this, 'cell-pick', i)
        }}>${hidden ? '' : here ? '↑→↓←'[r.d] : r.outposts[z]![i] ? '⚑' : i === w.start && z === 0 ? 'S' : glyphs[k]}</button>`
      })}</section>`
  }
}
export class PartyRoster extends LitElement {
  static override properties = { book: { attribute: false } }
  declare book: Book | undefined
  static override styles = [
    common,
    css`
    ${fittings}
    :host{display:grid;gap:9px}
    button{display:grid;text-align:left;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:3px 10px;padding:10px 14px}
    strong{font:600 19px Georgia,serif;color:#ffe1a5}small{color:#e2d4c0;font:12px/1.3 system-ui;font-variant-numeric:tabular-nums}
    meter{width:100%;height:10px;background:#150e0a;box-shadow:0 0 0 1px #745230,inset 0 2px 2px #060300;border-radius:12px;overflow:hidden;--vial:linear-gradient(#fed7b8,#ce5141 44%,#701f20)}
    meter+small+meter{--vial:linear-gradient(#d4f8ff,#59b2ef 44%,#20407e)}
    meter::-webkit-meter-bar{background:#110e0a;height:10px;border:0}meter::-webkit-meter-optimum-value{background:var(--vial)}
    meter::-moz-meter-bar{background:var(--vial)}
    button[aria-pressed=true]{border-left:3px solid #ffd197}
  `,
  ]
  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book
    return html`${w.heroes.map((h, i) => {
      const m = r.party[i]!
      return html`<button ?disabled=${!m.hp} aria-pressed=${r.active === i} @click=${() => send(this, 'hero-pick', i)}>
      <strong>${h.name}</strong><small>${m.rear ? 'Rear' : 'Front'} · Lv ${level(m)}</small><span>${h.role}</span><small>${m.xp} XP</small>
      <meter min="0" max=${h.hp} value=${m.hp}></meter><small>${m.hp} / ${h.hp} HP</small>
      <meter min="0" max=${h.mana || 1} value=${m.mana}></meter><small>${m.mana} / ${h.mana} MP</small></button>`
    })}`
  }
}
export class DiscussionCard extends LitElement {
  static override properties = { card: { attribute: false }, gold: { type: Number } }
  declare card: EventCard | undefined
  declare gold: number
  static override styles = [
    common,
    css`
    ${fittings}
    :host{display:grid;gap:10px}strong{color:#ffdc8f;font:24px Georgia,serif;text-align:center}
    p{font:18px/1.5 Georgia,serif;margin:4px 0 10px;background:var(--grain,none),linear-gradient(120deg,#cba268,#ffe7b6 48%,#c7995d);color:#361908;box-shadow:inset 0 0 14px #6b3c1a8f,0 2px 4px #0007;padding:18px 20px;border:3px double #85502a;text-wrap:pretty}button{display:flex;justify-content:space-between;gap:8px;padding:14px;text-align:left}
    small{color:#ffdb88;text-align:right;font:13px/1.35 system-ui}
  `,
  ]
  protected override render() {
    const e = this.card
    if (!e) return nothing
    return html`<strong>${e.speaker}</strong><p>${e.line}</p>${e.choices.map((c, i) => html`<button ?disabled=${c.cost > this.gold} @click=${() => send(this, 'choose-answer', i)}>${c.label}<small>${c.cost ? c.cost + ' gold' : 'Free'} · ${c.reward} ${c.amount}</small></button>`)}`
  }
}
export class TurnLedger extends LitElement {
  static override properties = { lines: { attribute: false } }
  declare lines: readonly string[] | undefined
  static override styles = [
    common,
    css`ol{padding:7px 14px 7px 37px;margin:0;color:#efd8b6;font:16px/1.5 Georgia,serif;background:#2014087d;border:1px solid #86663d}li{padding:8px 0;border-bottom:1px solid #e7c18326}li::marker{color:#bb925c;font-size:13px}li:first-child{color:#ffe19b}`,
  ]
  protected override render() {
    return html`<ol reversed>${this.lines?.map(line => html`<li>${line}</li>`)}</ol>`
  }
}
export class BattleGrid extends LitElement {
  static override properties = { book: { attribute: false } }
  declare book: Book | undefined
  static override styles = [
    common,
    css`.field{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:2px;padding:5px;border:3px double #bd965c;background:#1a0e09;box-shadow:0 3px 7px #100904}
.field button{aspect-ratio:1;padding:0;min-height:0;font-size:12px;background:var(--grain,none),linear-gradient(135deg,#533021,#33221b);border:1px solid #251506;box-shadow:inset 1px 1px #ffe5b922}
.field button:nth-child(odd){background:var(--grain,none),linear-gradient(135deg,#81593f,#5d402d)}
.field button:disabled{opacity:1;color:#c7a680}
.field button[aria-pressed=true]{background:radial-gradient(#426454,#15372f);z-index:1}
.field button:enabled:not(:has(span)){background:radial-gradient(#a07941,#53371d);color:#fff3b6}
.field button:has(span) span{width:90%;border-radius:50%;box-shadow:0 0 0 1px #dfbc7e,inset 0 0 5px #000a,0 1px 4px #0008;background:linear-gradient(#29443e,#121a17);padding-block:2px;color:#ffe7a3;font:600 12px/1.2 Georgia,serif}

   creature-portrait{width:100%}
   button{display:grid;place-items:center;border-radius:3px}
   button:enabled{color:#ffda92;border-color:#bf955f}
   button[aria-pressed=true]{outline:2px solid #ebbb67}
   button[disabled] span{color:#928f92}
   `,
  ]
  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book,
      b = r.battle,
      foe = target(w, r)
    if (!b || !foe) return nothing
    return html`<div class="field">${Array.from({ length: 42 }, (_, i) => {
      const j = b.positions.indexOf(i),
        p = w.heroes[j],
        near = distance(b.positions[r.active]!, i) === 1
      return html`<button aria-label=${p?.name ?? (i === b.foe ? foe.enemy.name : 'Square ' + i)}
          ?disabled=${j >= 0 ? b.used[j] || !r.party[j]!.hp : !near || i === b.foe}
          aria-pressed=${j === r.active} @click=${() => (j >= 0 ? send(this, 'hero-pick', j) : send(this, 'battle-step', i))}>
          ${i === b.foe ? html`<creature-portrait .creature=${foe.enemy}></creature-portrait>` : p ? html`<span>${p.name.slice(0, 3)}<br>${r.party[j]!.hp}</span>` : near ? '＋' : '·'}</button>`
    })}</div>`
  }
}
export function defineElements() {
  for (const [name, ctor] of Object.entries({
    'turn-ledger': TurnLedger,
    'battle-grid': BattleGrid,
    'sorcerer-view': SorcererView,
    'creature-portrait': CreaturePortrait,
    'dungeon-grid': DungeonGrid,
    'party-roster': PartyRoster,
    'discussion-card': DiscussionCard,
  })) {
    if (!customElements.get(name)) customElements.define(name, ctor)
  }
}
