import type { SlideOptions } from '../sim/slides'
import { css, html, LitElement, nothing, unsafeCSS } from 'lit'
import { riverFlow } from '../sim/environment'
import { preset, presets } from '../sim/settings'
import { category, note } from '../sim/gallery'
import sheet from '../../renders/Gallery.webp'
import { emit } from './fields'
import { icon } from './icons'
import { shared } from './shared'

const all = 'All scenes'
const scenes = presets.map(({ name, description }, index) => {
  const options = preset(index)
  const { liquid, gravity, region, lightning, look, backdrop, demo, filter } = options
  const flow = Number(riverFlow(options).toFixed(2))
  const group = category(name)
  const terms = [name, description, region, group, liquid, look, backdrop, demo, filter, note(name)]
    .join(' ')
    .toLowerCase()
  return { index, name, description, group, liquid, gravity, flow, region, lightning, look, terms }
})
const rows = Math.ceil(scenes.length / 8)
const groups = [
  ...new Set([
    'Natural wonders',
    'World falls',
    'Headliners',
    'Briarfall',
    'Electronica',
    'Encore',
    'Nightfall',
    'Showpieces',
    'Field studies',
    'Demoscene',
    'Glitch lab',
    ...scenes.map((scene) => scene.group),
  ]),
].map((name) => ({
  name,
  items: scenes.filter((scene) => scene.group === name),
}))
type Scene = (typeof scenes)[number]
export type Preview = (canvas: HTMLCanvasElement, index: number, slides?: () => SlideOptions) => () => void

// The release contact sheet is in preset order with a two-pixel gutter around each tile.
function thumbnail(index: number) {
  const x = ((index % 8) * 324 + 2) / (2592 - 320)
  const y = (Math.floor(index / 8) * 184 + 2) / (rows * 184 - 180)
  return `background-position: ${x * 100}% ${y * 100}%`
}

export class PresetBrowser extends LitElement {
  static override properties = {
    preview: { attribute: false },
    index: { type: Number },
    group: { state: true },
    query: { state: true },
    inspected: { state: true },
  }
  declare index: number
  declare group: string
  declare query: string
  declare inspected: number
  declare preview?: Preview
  private pending = 0
  private stop: (() => void) | undefined
  private readonly wide = matchMedia('(min-width: 900px) and (min-height: 520px)')
  constructor() {
    super()
    this.index = 0
    this.inspected = -1
    this.group = all
    this.query = ''
  }
  static override styles = [
    shared,
    css`
      :host {
        position: fixed;
        inset: 76px 0 0;
        z-index: 6;
        display: flex;
        justify-content: center;
        align-items: start;
        --space: clamp(18px, 1.8vw, 34px);
      }
      .backdrop {
        position: absolute;
        inset: 0;
        z-index: -1;
        background: linear-gradient(transparent, #0005 15%, #0006);
      }
      section.glass {
        width: min(94vw, 1780px);
        height: min(calc(100% - 34px), 1050px);
        display: grid;
        grid-template-rows: auto minmax(0, 1fr);
        overflow: hidden;
        border-radius: calc(var(--radius) + 5px);
        background-color: hsl(var(--tint) 5% / 0.62);
        box-shadow:
          0 22px 85px #0009,
          inset 0 1px #fff1;
      }
      header,
      .heading,
      .tools,
      .search,
      .filter,
      h3,
      .status,
      footer {
        display: flex;
        align-items: center;
      }
      header {
        gap: 16px;
        padding: 18px var(--space);
        border-bottom: 1px solid #e4fbff1c;
      }
      .heading {
        gap: 12px;
        margin-right: auto;
      }
      h2 {
        font-size: 21px;
        letter-spacing: -0.035em;
      }
      .heading span {
        border-left: 1px solid #fff3;
        padding-left: 13px;
        color: #b1c8cc;
        font-size: 13px;
        white-space: nowrap;
      }
      .tools {
        gap: 10px;
      }
      .search,
      .filter {
        border-radius: 10px;
        background: #0003;
        border: 1px solid #ffffff24;
        gap: 10px;
        height: 39px;
        padding: 0 13px;
      }
      .search {
        color: #a7bcbe;
      }
      .search:focus-within,
      .filter:focus-within {
        border-color: var(--aqua);
      }
      input,
      select {
        color: #eefafa;
        min-width: 0;
        font: inherit;
        font-size: 13px;
      }
      input {
        color-scheme: dark;
        border: 0;
        background: none;
        padding: 0;
        width: clamp(130px, 16vw, 290px);
      }
      input::placeholder {
        color: #a8babc;
      }
      input:focus,
      select:focus {
        outline: 0;
      }
      .filter {
        position: relative;
        padding: 0;
        background: #ffffff09;
      }
      select {
        appearance: none;
        padding: 0 38px 0 14px;
        height: 100%;
        width: 100%;
      }
      .filter svg {
        position: absolute;
        right: 12px;
        pointer-events: none;
        color: var(--aqua);
      }
      option {
        color: white;
        background: hsl(var(--tint) 11%);
      }
      .close {
        border: 1px solid #fff2;
        border-radius: 50%;
      }
      .body {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 36%;
        min-height: 0;
      }
      article,
      aside {
        min-height: 0;
        overflow: auto;
        overscroll-behavior: contain;
        scrollbar-width: thin;
        scrollbar-color: #b9eded40 transparent;
        padding: var(--space);
        scroll-padding: 18px;
      }
      article {
        scrollbar-gutter: stable;
      }
      h3 {
        gap: 12px;
        font-size: 16px;
        font-weight: 600;
        margin: 0 0 14px;
        letter-spacing: -0.01em;
      }
      h3::after {
        content: '';
        flex: 1;
        height: 1px;
        background: linear-gradient(90deg, #c9e9eb33, #c9e9eb0a);
      }
      h3 small {
        font:
          500 11px ui-monospace,
          monospace;
        color: var(--aqua);
      }
      .collection + .collection {
        margin-top: 32px;
      }
      .grid {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 14px;
      }
      .tile {
        min-width: 0;
      }
      .actions {
        display: flex;
        gap: 4px;
        margin-top: 4px;
      }
      .actions button {
        min-width: 0;
        flex: 1;
        border-radius: 7px;
        padding: 6px 0;
        font-size: 12px;
        font-weight: 550;
        background: #ffffff0b;
        color: #d5e7e7;
      }
      .actions button:last-child {
        color: var(--aqua);
        background: color-mix(in srgb, var(--aqua) 7%, transparent);
      }
      .actions button:is(:hover, :focus-visible) {
        background: var(--aqua);
        color: #091e21;
      }
      .card {
        position: relative;
        isolation: isolate;
        display: block;
        overflow: hidden;
        text-align: left;
        border-radius: 12px;
        width: 100%;
        aspect-ratio: 1.56;
        color: #fff;
        background: #0c181a;
      }
      .picture {
        background-image: url('${unsafeCSS(sheet)}');
        background-size: 810% ${(rows * 184 * 100) / 180}%;
        display: block;
        position: absolute;
        top: 0;
        left: 50%;
        translate: -50% 0;
        aspect-ratio: 16/9;
        height: 100%;
        z-index: -2;
        transition: transform 0.35s ease;
      }
      .card::after,
      .card::before {
        content: '';
        position: absolute;
        inset: 0;
        pointer-events: none;
        border-radius: inherit;
      }
      .card::after {
        box-shadow: inset 0 0 0 1px #fff2;
      }
      .card::before {
        background: linear-gradient(
          0deg,
          hsl(var(--tint) 4% / 0.95) 0%,
          hsl(var(--tint) 4% / 0.61) 31%,
          transparent 75%
        );
        z-index: -1;
      }
      .card:is(:hover, :focus-visible)::after {
        box-shadow: inset 0 0 0 2px #edffffc4;
      }
      .card:is(:hover, :focus-visible) .picture {
        transform: scale(1.055);
      }
      .card[aria-pressed='true']::after {
        box-shadow: inset 0 0 0 2px var(--aqua);
      }
      .card strong,
      .card small {
        display: block;
        overflow-wrap: anywhere;
      }
      .caption {
        position: absolute;
        inset: auto 14px 12px;
        text-shadow: 0 1px 4px #0009;
      }
      .caption strong {
        font-size: clamp(14px, 1.1vw, 18px);
        font-weight: 600;
        line-height: 1.25;
      }
      .caption small {
        margin-top: 3px;
        color: #dde9e8;
        font-size: clamp(11.5px, 0.85vw, 13px);
        line-height: 1.3;
      }
      .mark,
      .warning,
      .live {
        position: absolute;
        top: 10px;
        display: flex;
        align-items: center;
        gap: 5px;
        font-size: 11px;
        font-weight: 600;
        border-radius: 7px;
        padding: 4px 8px;
      }
      .mark {
        right: 10px;
        background: var(--aqua);
        color: #072029;
        border-radius: 50%;
        padding: 4px;
      }
      .warning {
        left: 10px;
        color: #ffe0aa;
        background: #1b140ee0;
      }
      aside {
        border-left: 1px solid #deffff1a;
        background: #0610134d;
      }
      .status {
        justify-content: space-between;
        font-size: 11px;
        letter-spacing: 0.13em;
        text-transform: uppercase;
        color: var(--aqua);
        font-weight: 600;
        margin-bottom: 16px;
      }
      .status span {
        color: #aec5c7;
        letter-spacing: 0.05em;
        font:
          12px ui-monospace,
          monospace;
      }
      .frame {
        isolation: isolate;
        position: relative;
        overflow: hidden;
        border-radius: 14px;
        aspect-ratio: 16/9;
      }
      canvas {
        display: block;
        width: 100%;
        height: 100%;
        opacity: 0;
        transition: opacity 0s;
      }
      .live {
        left: 12px;
        background: #041719cc;
        letter-spacing: 0.08em;
      }
      .live::before {
        content: '';
        width: 6px;
        height: 6px;
        background: var(--aqua);
        border-radius: 50%;
      }
      canvas:not([data-time]) + .live {
        display: none;
      }
      canvas[data-time] {
        opacity: 1;
        transition: opacity 0.26s ease-in-out;
      }
      h4 {
        font-size: clamp(23px, 2vw, 34px);
        letter-spacing: -0.04em;
        line-height: 1.16;
        margin: 22px 0 10px;
      }
      p {
        line-height: 1.6;
        color: #c6d7d7;
        margin: 0;
        text-wrap: pretty;
      }
      dl {
        margin: 24px 0;
        display: grid;
        grid-template-columns: 1.3fr 1fr 1fr;
        padding: 17px 0;
        border-block: 1px solid #fff2;
        gap: 8px;
      }
      dt {
        font-size: 12px;
        color: #9eb4b7;
        margin-bottom: 6px;
      }
      dd {
        margin: 0;
        font-weight: 550;
        font-variant-numeric: tabular-nums;
      }
      footer {
        justify-content: space-between;
        gap: 10px;
        color: #bdd1d2;
        font-size: 13px;
      }
      .load,
      .reset {
        padding: 11px 17px;
        background: var(--aqua);
        color: #0b2426;
        font-weight: 600;
      }
      .load:hover,
      .reset:hover {
        filter: brightness(1.1);
      }
      .active {
        display: flex;
        align-items: center;
        gap: 6px;
        color: var(--aqua);
      }
      .empty {
        text-align: center;
        margin: 12% auto;
      }
      .empty h4 {
        font-size: 20px;
      }
      .reset {
        margin-top: 16px;
      }
      @media (min-width: 1620px) {
        .grid {
          grid-template-columns: repeat(4, minmax(0, 1fr));
        }
      }
      @media (max-width: 1130px) {
        .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
        .body {
          grid-template-columns: minmax(0, 1fr) 39%;
        }
      }
      @media (max-width: 899px), (max-height: 519px) {
        .body {
          grid-template-columns: 1fr;
        }
        .grid {
          grid-template-columns: repeat(3, minmax(0, 1fr));
        }
        aside {
          display: none;
        }
        .heading span {
          display: none;
        }
      }
      @media (max-width: 810px), (max-height: 550px) {
        :host {
          inset: 63px 0 0;
        }
        section.glass {
          height: calc(100% - 12px);
        }
      }
      @media (max-width: 690px) {
        :host {
          --space: 14px;
        }
        header {
          display: grid;
          grid-template-columns: 1fr auto;
          gap: 10px;
          padding-block: 12px;
        }
        h2 {
          font-size: 18px;
        }
        .heading span {
          display: block;
        }
        .tools {
          grid-row: 2;
          grid-column: 1/-1;
          display: grid;
          grid-template-columns: minmax(0, 1fr) auto;
        }
        .search input {
          width: 100%;
        }
        .grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 10px;
        }
        .caption {
          inset: auto 10px 10px;
        }
        .card {
          aspect-ratio: 1.24;
        }
        .caption small {
          font-size: 11px;
        }
        article {
          scrollbar-gutter: auto;
        }
        .collection + .collection {
          margin-top: 24px;
        }
      }
      @media (max-width: 360px) {
        .grid {
          grid-template-columns: 1fr;
        }
        .card {
          aspect-ratio: 2;
        }
        .card .picture {
          width: 100%;
          height: auto;
          top: 50%;
          translate: -50% -50%;
        }
      }
    `,
  ]
  override connectedCallback() {
    super.connectedCallback()
    this.wide.addEventListener('change', this.release)
  }
  override disconnectedCallback() {
    this.wide.removeEventListener('change', this.release)
    this.release()
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    const list = this.renderRoot.querySelector('article')!
    const card = list.querySelector<HTMLElement>('.card[aria-pressed="true"]')
    if (!card) return
    list.scrollTop = Math.max(
      0,
      card.getBoundingClientRect().top -
        list.getBoundingClientRect().top -
        (list.clientHeight - card.offsetHeight) * 0.43,
    )
  }
  protected override updated(changes: Map<PropertyKey, unknown>) {
    if (
      changes.has('preview') &&
      this.preview &&
      (this.inspected >= 0 || (this.group === all && !this.query)) &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      this.cue(this.inspected < 0 ? this.index : this.inspected)
  }
  private release = () => {
    clearTimeout(this.pending)
    this.stop?.()
    this.stop = undefined
    const canvas = this.renderRoot?.querySelector('canvas')
    if (canvas) delete canvas.dataset.time
  }
  private cue(i: number) {
    if (!this.wide.matches || (i === this.inspected && this.stop)) return
    this.release()
    this.inspected = i
    this.pending = window.setTimeout(() => {
      this.stop = this.preview?.(this.renderRoot.querySelector('canvas')!, i)
    }, 105)
  }
  private filter(group: string, query: string) {
    this.release()
    this.group = group
    this.query = query
    this.inspected = -1
    this.renderRoot.querySelector('article')?.scrollTo(0, 0)
  }
  private card(scene: Scene) {
    const i = scene.index
    return html`<div class="tile">
      <button
        class="card"
        aria-pressed=${i === this.index}
        @pointerenter=${() => this.cue(i)}
        @pointerleave=${this.release}
        @focus=${() => this.cue(i)}
        @blur=${this.release}
        @click=${() => emit(this, 'choose', i)}
      >
        <span class="picture" style=${thumbnail(i)}></span>
        ${i === this.index ? html`<span class="mark">${icon('check', 15)}</span>` : nothing}
        ${scene.lightning ? html`<span class="warning">Flashes</span>` : nothing}
        <span class="caption"><strong>${scene.name}</strong><small>${scene.description}</small></span>
      </button>
      <div class="actions">
        <button
          aria-label=${`Load ${scene.name}`}
          title="Switch to this scene immediately"
          @click=${() => emit(this, 'choose', i)}
        >
          Load
        </button>
        <button
          aria-label=${`Morph to ${scene.name}`}
          title="Blend into this scene using the slideshow timings"
          @click=${() => emit(this, 'morph', i)}
        >
          Morph to
        </button>
      </div>
    </div>`
  }
  protected override render() {
    const terms = this.query.trim().toLowerCase().split(/\s+/)
    const sections = groups
      .filter((group) => this.group === all || this.group === group.name)
      .map(({ name, items }) => ({
        name,
        items: items.filter((scene) => terms.every((word) => scene.terms.includes(word))),
      }))
      .filter((group) => group.items.length)
    const count = sections.reduce((n, g) => n + g.items.length, 0)
    const scene =
      scenes[this.inspected] ??
      sections.flatMap((g) => g.items).find((item) => item.index === this.index) ??
      sections[0]?.items[0]
    const dismiss = () => emit(this, 'dismiss', null)
    return html`<div class="backdrop" @click=${dismiss}></div>
      <section class="glass" aria-label="Scene library">
        <header>
          <div class="heading">
            <h2>${icon('gallery', 21)}Scene library</h2>
            <span role="status">${count} ${count === 1 ? 'preset' : 'presets'}</span>
          </div>
          <div class="tools">
            <label class="search"
              >${icon('search', 17)}<input
                type="search"
                aria-label="Search presets"
                placeholder="Search presets"
                .value=${this.query}
                @keydown=${(e: KeyboardEvent) => {
                  const first = this.renderRoot.querySelector<HTMLButtonElement>('.card')
                  if (e.key === 'Enter' && !e.isComposing) {
                    // Selection restores focus to the launcher, which would also receive Enter.
                    e.preventDefault()
                    first?.click()
                  }
                  if (e.key === 'ArrowDown' && first) {
                    e.preventDefault()
                    first.focus()
                  }
                }}
                @input=${(e: Event) => this.filter(this.group, (e.target as HTMLInputElement).value)}
            /></label>
            <label class="filter"
              ><select
                aria-label="Preset category"
                @change=${(e: Event) => this.filter((e.target as HTMLSelectElement).value, this.query)}
              >
                ${[all, ...groups.map((g) => g.name)].map((name) => html`<option ?selected=${this.group === name}>${name}</option>`)}</select
              >${icon('down', 15)}</label
            >
          </div>
          <button class="close square" aria-label="Close scene library" @click=${dismiss}>
            ${icon('close', 18)}
          </button>
        </header>
        <div class="body">
          <article>
            ${sections.map(
              ({ name, items }) =>
                html`<div class="collection">
                  <h3>${name}<small>${String(items.length).padStart(2, '0')}</small></h3>
                  <div class="grid">${items.map((item) => this.card(item))}</div>
                </div>`,
            )}
            ${
              !count
                ? html`<div class="empty">
                    <h4>No matching presets</h4>
                    <p>Try a different name or category.</p>
                    <button class="reset" @click=${() => this.filter(all, '')}>Show all scenes</button>
                  </div>`
                : nothing
            }
          </article>
          ${
            scene
              ? html`<aside aria-label="Scene details">
                  <div class="status">
                    ${scene.group}
                    <span>${String(scene.index + 1).padStart(2, '0')} / ${scenes.length}</span>
                  </div>
                  <div class="frame">
                    <span class="picture" style=${thumbnail(scene.index)}></span>
                    <canvas width="384" height="216" aria-label="Live preset preview"></canvas
                    ><span class="live">LIVE</span>
                  </div>
                  <h4>${scene.name}</h4>
                  <p>${note(scene.name)}</p>
                  <dl>
                    <div>
                      <dt>Liquid</dt>
                      <dd>${scene.liquid}</dd>
                    </div>
                    <div>
                      <dt>Flow</dt>
                      <dd>${scene.flow} m³/s</dd>
                    </div>
                    <div>
                      <dt>Gravity</dt>
                      <dd>${scene.gravity} m/s²</dd>
                    </div>
                  </dl>
                  <footer>
                    <button class="load" @click=${() => emit(this, 'morph', scene.index)}>Morph to</button>
                    ${
                      scene.index === this.index
                        ? html`<span class="active">${icon('check', 16)}Current scene</span>`
                        : html`<button class="load" @click=${() => emit(this, 'choose', scene.index)}>
                            Load scene ${icon('right', 16)}
                          </button>`
                    }
                  </footer>
                </aside>`
              : nothing
          }
        </div>
      </section>`
  }
}
customElements.define('preset-browser', PresetBrowser)
