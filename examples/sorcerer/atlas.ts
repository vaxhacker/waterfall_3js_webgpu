import { LitElement, css, html, nothing, type PropertyValues } from 'lit'
import { fittings } from '@sorcerersimulator/sdk/finish'
import { defineInstruments, selector } from '@sorcerersimulator/sdk/instruments'
import type { Book } from '@sorcerersimulator/sdk/project'
import { at } from '@sorcerersimulator/sdk/rules'
import { glyphs, neighbor } from '@sorcerersimulator/sdk/world'

type Point = { z: number; p: number }
const scales = ['Plan', '2×', '3×', '4×']
const arrows = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']

// The rose sits behind the chart. Each discovered square covers its own patch of ink.
const rose = html`<svg aria-hidden="true" viewBox="0 0 200 200" fill="none" stroke="currentColor">
  <circle cx="100" cy="100" r="77"/><circle cx="100" cy="100" r="72" stroke-width="6" stroke-dasharray="1 3.71"/>
  <circle cx="100" cy="100" r="64"/><circle cx="100" cy="100" r="43"/>
  <path d="M100 8L112 69 146 54 131 88 192 100 131 112 146 146 112 131 100 192 88 131 54 146 69 112 8 100 69 88 54 54 88 69Z"/>
  <path fill="currentColor" d="M100 8V100L88 69ZM192 100H100L131 88ZM100 192V100L112 131ZM8 100H100L69 112Z"/>
</svg>`

function surveyTile({ world: w, run: r }: Book, z: number, i: number) {
  if (!r.seen[z]![i]) return { kind: 'fog', name: 'Unexplored', mark: '' }
  const kind = at(w, r, i, z).kind
  const here = z === r.z && i === r.p,
    post = r.outposts[z]![i],
    start = z === 0 && i === w.start
  const label = post ? 'Outpost ' + post : start ? 'Entrance' : kind[0]!.toUpperCase() + kind.slice(1)
  return {
    kind: here ? 'here' : kind,
    name: here ? 'Party · ' + label : label,
    mark: here ? '↑→↓←'[r.d] : post ? '⚑' : start ? 'S' : glyphs[kind],
  }
}

/** Read-only survey. The cursor, lens and single brass pin live only in this view. */
export class VaultAtlas extends LitElement {
  static override properties = {
    book: { attribute: false },
    cursor: { state: true },
    pin: { state: true },
    scale: { state: true },
  }
  declare book: Book | undefined
  declare private cursor: Point | undefined
  declare private pin: Point | undefined
  declare private scale: number
  constructor() {
    super()
    this.scale = 0
  }

  static override styles = css`
    ${fittings}
    :host{display:grid;gap:10px;grid-template-columns:minmax(0,1fr);min-width:0;container-type:inline-size;--knob:68px;color:#efe0c2;font:14px/1.4 system-ui;overflow-wrap:anywhere}
    *{box-sizing:border-box}
    strong{font:600 18px/1.3 Georgia,serif;color:#ffe2a6}
    .case{padding:6px;background:linear-gradient(132deg,#543011,#edc577 12%,#805126 23%,#43270f 62%,#bf8b48 88%,#5d3414);border-radius:5px;box-shadow:0 3px 7px #08050299,inset 0 0 0 1px #100903,inset 0 0 0 2px #e1bc7977,inset 0 0 0 5px #170d07aa}
    .lens{overflow:auto;max-height:min(46dvh,440px);background:#0d1715;scrollbar-color:#aa8049 #1c1710;scrollbar-width:thin}
    .chart{position:relative;isolation:isolate;container-type:inline-size;background:var(--grain,none),radial-gradient(ellipse,#24342e,#0b1613 84%)}
    svg{position:absolute;inset:5%;margin:auto;width:90%;height:90%;color:#edc68138;z-index:-1;pointer-events:none}
    .row{display:grid;grid-template-columns:repeat(var(--cols),minmax(0,1fr));aspect-ratio:var(--cols)}
    .tile{position:relative;display:grid;place-items:center;min-width:0;min-height:0;box-shadow:inset 0 0 0 .5px #bc9e633b;cursor:crosshair;user-select:none;color:#402713;background:var(--grain,none),linear-gradient(135deg,#f1d8a7,#ad8352);border:1px solid #291b0c88;font:700 min(23px,70cqw / var(--cols))/1 monospace}
    .fog{color:transparent;background:none;border-color:transparent}
    .wall{color:#594736;background:linear-gradient(140deg,#856f4e,#332d22);box-shadow:inset 1px 1px #f6d89155}
    .enemy,.trap{color:#ffce9f;background:#762f24}
    .event,.spring,.market{color:#bafbdd;background:#225c50}
    .relic,.cache,.key,.up,.down{color:#ffe295;background:#5a351e}
    .here{color:#1a120c;background:#ffda77;box-shadow:inset 0 0 0 1px #fff2b4,0 0 8px #ffdd795c;z-index:1}
    .tile[aria-selected=true],.tile:hover{outline:2px solid var(--jewel,#acf4cc);box-shadow:0 0 0 3px #06170f;z-index:2}
    .tile:focus-visible{outline:3px solid #fff;z-index:3}
    .tile[data-pin]:after{content:'';position:absolute;right:-6%;top:-6%;width:38%;aspect-ratio:1;border-radius:50%;background:radial-gradient(at 35% 25%,#fff,#f35b43 26%,#6f150e 70%);box-shadow:0 0 0 1px #ffe29a,1px 2px 3px #000a}
    output{display:flex;align-items:center;flex-wrap:wrap;gap:4px 12px;min-height:40px;padding:7px 10px;background:linear-gradient(#0b0d0a,#17201a);border:1px solid #725531;box-shadow:inset 0 2px 4px #000b,0 1px #e3b6654a}
    b{font:600 15px/1.3 ui-monospace,monospace;color:var(--jewel,#acf4cc);white-space:pre}
    .rack{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.8fr);align-items:center;gap:9px}
    .keys{display:grid;gap:6px}
    .keys:only-child{grid-column:1/-1;grid-auto-flow:column}
    button{padding:5px 6px;min-height:40px}
    small{color:#ead8b9;font-size:13px}
    p{margin:0;font:16px/1.35 Georgia,serif;color:#3e2210;padding:10px 13px;background:var(--grain,none),linear-gradient(110deg,#c19a5f,#f5ddaa 43%,#d0ac72);border:3px double #926435;box-shadow:inset 0 0 10px #66390f70,0 2px 4px #10070688}
    @container(max-width:300px){.rack{grid-template-columns:minmax(0,1fr) 99px}}
    @media(forced-colors:active){.tile[aria-selected=true]{outline:3px solid Highlight}}
  `

  protected override willUpdate(changes: PropertyValues) {
    if (!changes.has('book')) return
    const previous = changes.get('book') as Book | undefined
    if (!this.book || !previous || previous.world !== this.book.world) {
      this.pin = undefined
      this.cursor = undefined
      return
    }
    const { run } = this.book
    if (this.pin && !run.seen[this.pin.z]![this.pin.p]) this.pin = undefined
    if (previous.run.z !== run.z || previous.run.p !== run.p) this.cursor = undefined
    else if (this.cursor && this.cursor.p < 0) {
      const { z } = this.cursor
      this.cursor = { z, p: run.seen[z]!.indexOf(true) }
    }
  }

  protected override updated(changes: PropertyValues) {
    if (!changes.has('scale') && !changes.has('cursor') && !changes.has('book')) return
    const lens = this.renderRoot.querySelector<HTMLElement>('.lens')
    const tile = this.renderRoot.querySelector<HTMLElement>('[aria-selected=true]')
    if (!lens || !tile) return
    const chart = lens.getBoundingClientRect(),
      cell = tile.getBoundingClientRect()
    lens.scrollLeft += cell.x - chart.x + (cell.width - lens.clientWidth) / 2
    lens.scrollTop += cell.y - chart.y + (cell.height - lens.clientHeight) / 2
  }

  private step(e: KeyboardEvent, { z, p }: Point) {
    const d = arrows.indexOf(e.key)
    if (!this.book || e.altKey || e.metaKey) return
    const floor = this.book.world.floors[z]!
    let next: number
    if (e.key === 'Home') next = e.ctrlKey ? 0 : p - (p % floor.width)
    else if (e.key === 'End')
      next = e.ctrlKey ? floor.cells.length - 1 : p - (p % floor.width) + floor.width - 1
    else if (d >= 0 && !e.ctrlKey) next = neighbor(floor, p, d)
    else return
    e.preventDefault()
    if (next < 0 || next === p) return
    this.cursor = { z, p: next }
    this.renderRoot.querySelector<HTMLElement>(`[data-cell="${next}"]`)?.focus({ preventScroll: true })
  }

  // Roving focus and native touch scrolling keep inspection separate from brush gestures.
  private chart(book: Book, { z, p }: Point) {
    const floor = book.world.floors[z]!
    const xy = (i: number) => 'X ' + ((i % floor.width) + 1) + '  Y ' + (Math.floor(i / floor.width) + 1)
    const pinned = (i: number) => this.pin?.z === z && this.pin.p === i
    const square = (i: number) => {
      const tile = surveyTile(book, z, i)
      const label = xy(i) + ' · ' + tile.name + (pinned(i) ? ' · Pin' : '')
      return html`<div role="gridcell" class=${'tile ' + tile.kind}
        tabindex=${p === i ? 0 : -1} aria-selected=${p === i} data-cell=${i}
        ?data-pin=${pinned(i)} title=${label} aria-label=${label}
        @click=${() => {
          this.cursor = { z, p: i }
        }}
        @keydown=${(e: KeyboardEvent) => this.step(e, { z, p: i })}>${tile.mark}</div>`
    }
    const size = '--cols:' + floor.width + ';width:' + (this.scale + 1) * 100 + '%'
    return html`<div class="case"><div class="lens">
      <div class="chart" role="grid" aria-label="Survey map" aria-describedby="guide" style=${size}>
        ${rose}
        ${Array.from(
          { length: floor.height },
          (_, y) => html`<div class="row" role="row">
          ${Array.from({ length: floor.width }, (_, x) => square(y * floor.width + x))}
        </div>`,
        )}
      </div></div></div>
      <output><b>${xy(p)}</b>${surveyTile(book, z, p).name}${pinned(p) ? ' · Pinned' : ''}</output>`
  }

  protected override render() {
    if (!this.book) return nothing
    const { world: w, run: r } = this.book
    const { z, p } = this.cursor ?? r
    const marked = this.pin?.z === z && this.pin.p === p
    const floors = w.floors.map((f, i) => i + 1 + ' · ' + (r.seen[i]!.some(Boolean) ? f.name : 'Uncharted'))
    const floor = selector('Floor', floors, z, index => {
      this.cursor = index === r.z ? undefined : { z: index, p: r.seen[index]!.indexOf(true) }
    })
    const zoom = selector('Zoom', scales, this.scale, n => {
      this.scale = n
    })
    const pin = () => {
      if (marked) this.pin = undefined
      else if (this.pin) this.cursor = this.pin
      else if (r.seen[z]![p]) this.pin = { z, p }
    }
    const locate = () => {
      this.cursor = { z: r.z, p: r.p }
    }
    const charted = p >= 0 && r.seen[z]!.some(Boolean)
    return html`${floor}
      ${charted ? this.chart(this.book, { z, p }) : html`<p>The party has yet to chart this floor.</p>`}
      <div class="rack">
        ${charted ? zoom : nothing}
        <div class="keys">
          <button @click=${locate}>Find party</button>
          ${
            charted || this.pin
              ? html`<button @click=${pin} ?disabled=${!this.pin && !r.seen[z]![p]}
            aria-describedby="guide">${marked ? 'Clear pin' : this.pin ? 'Find pin' : 'Set pin'}</button>`
              : nothing
          }
        </div>
      </div>
      <small id="guide">Tap a tile or use arrow keys to inspect it. Set a temporary pin on explored ground.</small>
      <small>↑ Party　⚑ Outpost　${glyphs.event} Event　${glyphs.relic} Relic</small>
      <p>${w.quest}</p>`
  }
}

export function defineAtlas() {
  defineInstruments()
  if (!customElements.get('vault-atlas')) customElements.define('vault-atlas', VaultAtlas)
}
