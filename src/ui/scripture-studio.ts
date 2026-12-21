import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { live } from 'lit/directives/live.js'
import { monitorStatus } from './monitor-status'
import { phraseGap, phrasePan, type ScriptureFrame } from '../sim/scripture'
import { scripture, scriptureCollections, scripturePool, scripturePresets } from '../sim/scripture-design'
import type { Settings } from '../sim/settings'
import { scriptureDelayIdle } from './instrument-catalog'
import { InstrumentPanel } from './instrument-panel'
import { requiredElements } from './required-element'
import { initial, seal } from './scripture-illumination'
import type { ScriptureMatrix } from './scripture-matrix'
import './scripture-matrix'
import { delayLength, overview, reading, reply, scope } from './scripture-traces'
import { VisibleMeter } from './visible-meter'
import styles from './styles/scripture.css'

const reference = (i: number) => {
  const cut = reading(i)
  return cut.book + ' ' + cut.verse
}
const pan = (n: number) => n ? Math.round(Math.abs(n)) + '% ' + (n < 0 ? 'L' : 'R') : 'Centre'
const write = (el: HTMLElement, value: string) => {
  if (el.textContent !== value) el.textContent = value
}
const changedSelection = (s: Settings, before?: Settings) => !before ||
  Math.round(s.audioScriptureCut) !== Math.round(before.audioScriptureCut) ||
  Math.round(s.audioScriptureCollection) !== Math.round(before.audioScriptureCollection)

export class ScriptureStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { base: { attribute: false } }
  declare base?: Settings
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private frame: ScriptureFrame | undefined
  private display?: {
    status: HTMLElement; peak: HTMLElement; time: HTMLElement; head: HTMLElement; speaker: HTMLElement
    gate: HTMLElement; cursor: HTMLElement; canvas: HTMLCanvasElement; title: HTMLElement; credit: HTMLElement
    index: HTMLElement; matrix: ScriptureMatrix
  }
  constructor() {
    super()
    new VisibleMeter(this, 55, () => this.running && !!this.settings.audioScripture, () => this.paint())
  }

  private get collection() { return Math.round(this.settings.audioScriptureCollection) }
  private get pool() {
    // Single repeats one selection but still offers the whole library.
    return scripturePool(this.collection === scriptureCollections.indexOf('Single') ? 0 : this.collection)
  }
  private get selected() {
    const i = Math.round(this.settings.audioScriptureCut)
    return this.pool.includes(i) ? i : this.pool[0] ?? 0
  }
  private get lock() {
    const s = this.settings
    if (!s.audioScripture) return 'Raise Level to hear'
    return monitorStatus(s, this.running, 'Field', 'Recording')
  }
  private get idle() {
    return scriptureDelayIdle(this.settings)
  }
  private get status() {
    const f = this.frame
    if (this.lock) return this.lock
    if (f?.status === 'retry') return `Unavailable · retry in ${Math.ceil(f.wait)} s`
    if (f?.status === 'gap') return `${reading(f.next).title} in ${Math.ceil(f.wait)} s`
    return f?.status === 'speaking' ? 'Reading' : 'Loading…'
  }
  private get current() { return this.frame?.cut ?? this.selected }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!this.running || !this.settings.audioScripture ||
      (changed.has('settings') && changedSelection(this.settings,changed.get('settings')))) this.frame = undefined
  }
  protected override firstUpdated() {
    const find = requiredElements(this.renderRoot)
    this.display = {
      status: find('.status'), peak: find('.peak'), time: find('.time'), head: find('.head'),
      speaker: find('.speaker'), gate: find('.gate'), cursor: find('.cursor'),
      canvas: find<HTMLCanvasElement>('canvas'), title: find('.title'), credit: find('.credit'),
      index: find('.index'), matrix: find<ScriptureMatrix>('scripture-matrix'),
    }
  }
  protected override updated(changed: PropertyValues<this>) {
    this.refresh()
    if (changed.has('settings') && changedSelection(this.settings,changed.get('settings'))) {
      const list = this.display?.index
      if (!list) return
      const row = list.querySelector<HTMLElement>('.chosen')
      if (row && !list.contains(this.shadowRoot?.activeElement ?? null)) {
        if (row.offsetTop < list.scrollTop || row.offsetTop + row.offsetHeight > list.scrollTop + list.clientHeight)
          list.scrollTop = row.offsetTop
      }
    }
  }
  private paint() {
    const previous = this.current
    const frame = this.readVoice?.() as ScriptureFrame | undefined
    this.frame = frame?.cut === undefined ? undefined : frame
    // Only a new phrase needs a different source overview.
    if (previous !== this.current) this.requestUpdate()
    else this.refresh()
  }
  private drawn: ScriptureFrame | undefined
  private refresh() {
    const d = this.display
    if (!d) return
    const f = this.frame
    const cut = reading(this.current)
    const speaking = f?.status === 'speaking'
    const moving = !this.reduced.matches
    const rate = f?.rate ?? 2 ** (this.settings.audioScripturePitch / 12)
    const length = f?.duration ?? cut.seconds
    d.matrix.follow(this.current, speaking && moving ? f.position : undefined)
    write(d.title, cut.title)
    write(d.credit, reference(this.current) + ' · ' + cut.reader)
    write(d.status, this.status)
    d.status.classList.toggle('on', speaking && !this.lock)
    d.speaker.hidden = !speaking
    if (speaking) {
      d.speaker.style.left = (f.pan + 1) * 50 + '%'
      const description = 'Speaking from ' + pan(100 * f.pan)
      if (d.speaker.ariaLabel !== description) d.speaker.ariaLabel = description
    }
    d.head.hidden = !(speaking && moving)
    if (speaking && moving) d.head.style.left = 100 * f.position / length + '%'
    const position = f ? (f.position / rate).toFixed(1) + ' / ' : ''
    write(d.time, position + (length / rate).toFixed(2) + ' s')
    const end = delayLength(this.settings)
    const elapsed = f?.elapsed
    const tail = moving && this.settings.audioScriptureWet && elapsed !== undefined && elapsed >= 0 && elapsed < end
    d.cursor.hidden = !tail
    if (tail) d.cursor.style.left = 100 * elapsed / end + '%'
    write(d.gate, f && this.settings.audioScriptureWet ? Math.round(100 * f.bloom) + '%' : '—')
    const db = f?.peak ? Math.round(20 * Math.log10(f.peak)) : -Infinity
    write(d.peak, (db > -100 ? db : '−∞') + ' dBFS')
    const trace = moving && db > -100 ? f : undefined
    if (trace !== this.drawn) scope(d.canvas, trace?.samples, trace?.peak)
    this.drawn = trace
  }

  private library() {
    const chosen = this.selected
    const rows = this.pool
    return html`<section class="library" aria-label="Readings">
      <div class="choice">
        <label data-tip=${scripture.advice.audioScriptureCollection}>
          <select data-setting="audioScriptureCollection" aria-label="Collection"
            aria-description=${scripture.advice.audioScriptureCollection}
            @change=${(e: Event) => this.tune({audioScriptureCollection: (e.target as HTMLSelectElement).selectedIndex})}>
            ${scriptureCollections.map((name,i) => html`<option value=${i} .selected=${this.collection === i}>
              ${i === 0 ? 'All books' : name}</option>`)}
          </select>
        </label>
        ${this.routing('audioScriptureCollection','Collection')}
      </div>
      <div class="choice">
        <span data-tip=${scripture.advice.audioScriptureCut}>Starting phrase</span>
        ${this.routing('audioScriptureCut','Starting phrase')}
      </div>
      <div class="index" role="radiogroup" aria-label="Starting phrase">
        ${guard([chosen,rows], () => rows.map(i => {
          const cut = reading(i)
          return html`<label class=${i === chosen ? 'cut chosen' : 'cut'} data-tip=${cut.reader + ' · ' + reference(i)}>
            <input type="radio" name="phrase" value=${i}
              data-setting=${i === chosen ? 'audioScriptureCut' : nothing}
              aria-description=${scripture.advice.audioScriptureCut}
              aria-label=${cut.title + ' · ' + reference(i)}
              .checked=${live(i === chosen)} @change=${() => this.tune({audioScriptureCut:i})}>
            <span><strong>${cut.title}</strong><small>${reference(i)}</small></span>
            ${overview(i,true)}<span class="duration">${cut.seconds.toFixed(2)} s</span>
          </label>`
        }))}
      </div>
      <div class="transport">
        <button class="play" ?disabled=${!!this.lock} data-tip=${this.lock || 'Play ' + reading(chosen).title}
          @click=${() => { if (!this.lock) this.playNote(this.selected) }}>
          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path fill="currentColor" d="M0 0L10 6L0 12Z"/></svg>
          Play selected
        </button>
        <span>${rows.length} readings</span>
      </div>
    </section>`
  }
  private field() {
    const s = this.settings
    const width = s.audioScriptureWidth
    const a = phrasePan(s,-1), b = phrasePan(s,1)
    const spread = 'left:' + ((a + 1) * 50) + '%;right:' + ((1 - b) * 50) + '%'
    return html`<div class="field">
      <scripture-matrix></scripture-matrix>
      <div class="position" data-tip=${scripture.advice.audioScripturePan}>
        <div class="scale"><span>L</span><span>Voice · ${pan(s.audioScripturePan)}</span><span>R</span></div>
        <div class="rail">
          <i class="span" style=${spread}></i>
          <i class="speaker" role="img" hidden></i>
          <input type="range" min="-100" max="100" step="1" .value=${String(s.audioScripturePan)}
            aria-label="Voice position" aria-valuetext=${pan(s.audioScripturePan)}
            aria-description=${scripture.advice.audioScripturePan}
            @input=${(e:Event) => this.tune({audioScripturePan:(e.target as HTMLInputElement).valueAsNumber})}>
        </div>
      </div>
      <div class="width" data-tip=${this.idle ?? scripture.advice.audioScriptureWidth}>
        <div class="rail">
          <i class="span" style=${'width:' + (width / 1.6) + '%'}></i>
          ${['left','right'].map(side => html`<input type="range" class=${side}
            ?disabled=${!!this.idle} min="0" max="160" step="1" .value=${String(width)}
            aria-label=${'Echo width · ' + side} aria-valuetext=${width + '%'}
            aria-description=${this.idle ?? scripture.advice.audioScriptureWidth}
            @input=${(e:Event) => this.tune({audioScriptureWidth:(e.target as HTMLInputElement).valueAsNumber})}>`)}
        </div>
        <div class="scale"><span>160</span><span>Echo width · ${width}%</span><span>160</span></div>
      </div>
    </div>`
  }

  private player() {
    const s = this.settings
    return html`<section class="player" aria-label="Voice and echoes">
      <div class="record">
        <div><strong class="title"></strong><div class="credit"></div></div>
        <div class="status"></div>
      </div>
      ${this.field()}
      <div class="signal">
        <div class="source" data-tip="Recording and playhead">
          ${guard([this.current], () => overview(this.current))}<i class="head" hidden></i>
        </div>
        <span class="time"></span>
        <div class="output" data-tip="Voice and echoes after Level, before the Recording strip">
          <canvas width="244" height="54" aria-hidden="true"></canvas><span class="peak"></span>
        </div>
      </div>
      <div class="reply">
        <div class="envelope">
          ${guard([s.audioScriptureWet,s.audioScriptureLeft,s.audioScriptureRight,s.audioScriptureDuck,
            s.audioScriptureFeedback,s.audioScriptureAttack,s.audioScriptureRelease], () => reply(s))}
          <i class="cursor" hidden></i>
        </div>
        <div class="gate-meter" data-tip="Echo level after the envelope, before feedback compensation">
          Envelope <span class="gate"></span>
        </div>
      </div>
    </section>`
  }

  protected override render() {
    const s = this.settings
    const min = phraseGap(s,-1).toFixed(1), max = phraseGap(s,1).toFixed(1)
    const echo = (key: 'Left'|'Right'|'Feedback'|'Duck'|'Attack'|'Release'|'Width', label: string) =>
      this.slider(`audioScripture${key}`,label,undefined,true,this.idle)
    return html`<article aria-label="SCRIPTURE" ?data-dry=${!!this.idle}>
      <header>
        <h3 aria-label="SCRIPTURE">${initial}CRIPTURE</h3>
        <div class="gilt">${seal}</div>
        <preset-picker instant compact subject="SCRIPTURE" .settings=${this.base ?? s} .recipes=${scripturePresets}></preset-picker>
      </header>
      <div class="folio">${this.library()}${this.player()}</div>
      <div class="bank">
        <h4>Voice <span>Pause · ${min === max ? min : min + '–' + max} s</span></h4>
        <div class="knobs">
          ${this.dial('audioScripture','Level')}
          ${this.dial('audioScripturePitch','Pitch')}
          ${this.dial('audioScriptureGap','Pause')}
          ${this.dial('audioScriptureJitter','Variation')}
          ${this.dial('audioScripturePan','Position')}
          ${this.dial('audioScriptureSpread','Scatter')}
          ${echo('Width','Echo width')}
        </div>
      </div>
      <div class="bank delay">
        <h4>Delay <span>${!s.audioScriptureWet ? 'Echoes off' :
          !s.audioScriptureWidth || s.audioScriptureLeft === s.audioScriptureRight ? 'Mono' : 'Stereo'}</span></h4>
        <div class="knobs">
          ${this.dial('audioScriptureWet','Echo level')}
          ${echo('Left','Left')}
          ${echo('Right','Right')}
          ${echo('Feedback','Feedback')}
          ${echo('Duck','Duck')}
          ${echo('Attack','Bloom')}
          ${echo('Release','Tail')}
        </div>
      </div>
    </article>`
  }
}
customElements.define('scripture-studio', ScriptureStudio)
