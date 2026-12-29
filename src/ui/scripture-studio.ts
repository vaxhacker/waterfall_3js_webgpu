import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { live } from 'lit/directives/live.js'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { phraseBars, phraseGap, phrasePan, startingPhrase, type ScriptureFrame } from '@waterfallsim/studio/scene/scripture'
import { composeLine } from '@waterfallsim/studio/scene/scripture-cadence'
import { inTime, scripture, scriptureCollections, scriptureNoteNames, scripturePool, timedEchoes } from '@waterfallsim/studio/scene/scripture-design'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { scriptureDelayIdle, scriptureRhythmIdle, scriptureTimingIdle } from '@waterfallsim/studio/ui/instrument-entry'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { initial, seal } from '@waterfallsim/studio/ui/scripture-illumination'
import type { ScriptureBars } from '@waterfallsim/studio/ui/scripture-bars'
import '@waterfallsim/studio/ui/scripture-bars'
import type { ScriptureMatrix } from '@waterfallsim/studio/ui/scripture-matrix'
import '@waterfallsim/studio/ui/scripture-matrix'
import { delayLength, overview, reading, reply, scope } from '@waterfallsim/studio/ui/scripture-traces'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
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
  static override properties = { base: { attribute: false }, word: { state: true } }
  declare base?: Settings
  /** The word chosen in the verse or the bars. */
  private declare word: number
  /** The reading it was chosen in. */
  private wordIn = -1
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly held = new HeldSettings(this, this.gestures)
  private frame: ScriptureFrame | undefined
  private display?: {
    status: HTMLElement; peak: HTMLElement; time: HTMLElement; head: HTMLElement; speaker: HTMLElement
    gate: HTMLElement; cursor: HTMLElement; canvas: HTMLCanvasElement; title: HTMLElement; credit: HTMLElement
    index: HTMLElement; matrix: ScriptureMatrix; bars: ScriptureBars
  }
  constructor() {
    super()
    this.word = -1
    new VisibleMeter(this, 55, () => this.running && !!this.settings.audioScripture, () => this.paint())
  }

  private get collection() { return Math.round(this.settings.audioScriptureCollection) }
  private get mode() { return Math.round(this.settings.audioScriptureMode) }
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
    return monitorStatus(s, this.running, 'Scripture', 'SCRIPTURE', this.outputs)
  }
  private get idle() {
    return scriptureDelayIdle(this.settings)
  }
  private get status() {
    const f = this.frame
    if (this.lock) return this.lock
    if (f?.status === 'retry') return `Unavailable · retry in ${Math.ceil(f.wait)} s`
    if (f?.status === 'gap') return `${reading(f.next).title} in ${Math.ceil(f.wait)} s`
    if (f?.status === 'delay') return `Starts in ${(Math.ceil(f.wait * 10) / 10).toFixed(1)} s`
    if (f?.status === 'waiting') return 'Waiting for cue'
    if (f?.status === 'done') return 'Reading complete'
    return f?.status === 'speaking' ? 'Reading' : 'Loading…'
  }
  private get current() {
    // While waiting, the engine can still be metering the previous reading's tail.
    return this.frame && this.frame.status !== 'waiting' ? this.frame.cut : this.selected
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    // On cue lets us select the *next* reading while the current one finishes.
    const keepReading = this.mode === 2 && (this.frame?.status === 'speaking' || this.frame?.status === 'waiting')
    if (!this.running || !this.settings.audioScripture ||
      (!keepReading && changed.has('settings') && changedSelection(this.settings,changed.get('settings'))))
      this.frame = undefined
    // A word is chosen in one reading. The next one may not even have that many.
    if (this.wordIn !== this.current) this.word = -1
  }
  protected override firstUpdated() {
    const find = requiredElements(this.renderRoot)
    this.display = {
      status: find('.status'), peak: find('.peak'), time: find('.time'), head: find('.head'),
      speaker: find('.speaker'), gate: find('.gate'), cursor: find('.cursor'),
      canvas: find<HTMLCanvasElement>('canvas'), title: find('.title'), credit: find('.credit'),
      index: find('.index'), matrix: find<ScriptureMatrix>('scripture-matrix'),
      bars: find<ScriptureBars>('scripture-bars'),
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
    if (previous !== this.current) { this.word = -1; this.requestUpdate() }
    else this.refresh()
  }
  private drawn: ScriptureFrame | undefined
  private refresh() {
    const d = this.display
    if (!d) return
    const f = this.frame
    const index = this.current
    const cut = reading(index)
    const speaking = f?.status === 'speaking'
    const moving = !this.reduced.matches
    const rate = f?.rate ?? 2 ** (this.settings.audioScripturePitch / 12)
    const length = f?.cut === index ? f.duration : cut.seconds
    d.matrix.follow(index, speaking && moving ? f.position : undefined)
    d.bars.follow(index, f?.score && (moving ? f.score : { ...f.score, now: -Infinity }))
    write(d.title, cut.title)
    write(d.credit, reference(index) + ' · ' + cut.reader)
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
    const position = speaking ? (f.position / rate).toFixed(1) + ' / ' : ''
    write(d.time, position + (length / rate).toFixed(2) + ' s')
    const end = delayLength(timedEchoes(this.settings))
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
      <div class="choices">
        ${this.indexed('audioScriptureCollection', 'Collection')}
        ${this.indexed('audioScriptureMode', 'Playback')}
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
            ${overview(i,true)}<span class="duration" data-tip="Duration at the recorded pitch">${cut.seconds.toFixed(2)} s</span>
          </label>`
        }))}
      </div>
      <div class="transport">
        <button class="play" ?disabled=${!!this.lock} data-tip=${this.lock || 'Play ' + reading(chosen).title}
          @click=${() => { if (!this.lock) this.playNote(this.selected) }}>
          <svg width="10" height="12" viewBox="0 0 10 12" aria-hidden="true"><path fill="currentColor" d="M0 0L10 6L0 12Z"/></svg>
          Play selected
        </button>
        <span>${!this.lock && this.outputs.destination === 'stream' ? 'Stream only' : `${rows.length} readings`}</span>
      </div>
    </section>`
  }
  private slide(key: 'audioScripturePan' | 'audioScriptureWidth', event: Event) {
    const next = (event.target as HTMLInputElement).valueAsNumber
    this.held.move(key, next)
    this.tune({ [key]: next })
  }
  private field() {
    const s = this.settings
    const at = this.held.value('audioScripturePan', this.own.audioScripturePan)
    const width = this.held.value('audioScriptureWidth', this.own.audioScriptureWidth)
    const positionText = pan(at) + (at === s.audioScripturePan ? '' : ' · Live ' + pan(s.audioScripturePan))
    const widthText = width + '%' + (width === s.audioScriptureWidth ? '' : ' · Live ' + s.audioScriptureWidth + '%')
    const range = this.mode ? 0 : 1
    const a = phrasePan(s,-range), b = phrasePan(s,range)
    const spread = 'left:' + ((a + 1) * 50) + '%;right:' + ((1 - b) * 50) + '%'
    return html`<div class="field">
      <scripture-matrix @pick-word=${this.pick}></scripture-matrix>
      <scripture-bars .settings=${this.settings} .word=${this.word} ?idle=${!!this.untimed} @pick-word=${this.pick}></scripture-bars>
      <div class="position" data-tip=${scripture.advice.audioScripturePan}>
        <div class="scale"><span>L</span><span>Voice · ${pan(at)}</span><span>R</span></div>
        <div class="rail">
          <i class="span" style=${spread}></i>
          <i class="speaker" role="img" hidden></i>
          <input type="range" min="-100" max="100" step="1" .value=${String(at)}
            aria-label="Voice position" aria-valuetext=${positionText}
            aria-description=${scripture.advice.audioScripturePan}
            @pointerdown=${(e:PointerEvent) => this.held.press(e,'audioScripturePan',at)} @keydown=${inputDispatcher.focused((e:KeyboardEvent) => this.held.key(e,'audioScripturePan',at))}
            @input=${(e:Event) => this.slide('audioScripturePan',e)}>
        </div>
      </div>
      <div class="width" data-tip=${this.idle ?? scripture.advice.audioScriptureWidth}>
        <div class="rail">
          <i class="span" style=${'width:' + (s.audioScriptureWidth / 1.6) + '%'}></i>
          ${['left','right'].map(side => html`<input type="range" class=${side}
            ?disabled=${!!this.idle} min="0" max="160" step="1" .value=${String(width)}
            aria-label=${'Echo width · ' + side} aria-valuetext=${widthText}
            aria-description=${this.idle ?? scripture.advice.audioScriptureWidth}
            @pointerdown=${(e:PointerEvent) => this.held.press(e,'audioScriptureWidth',width)} @keydown=${inputDispatcher.focused((e:KeyboardEvent) => this.held.key(e,'audioScriptureWidth',width))}
            @input=${(e:Event) => this.slide('audioScriptureWidth',e)}>`)}
        </div>
        <div class="scale"><span>160</span><span>Echo width · ${width}%</span><span>160</span></div>
      </div>
    </div>`
  }

  private readonly pick = (e: CustomEvent<number>) => {
    this.word = e.detail
    this.wordIn = this.current
    this.display?.matrix.light(e.detail)
  }
  private get untimed() { return this.still('audioScriptureCadence') }
  private still(key: Parameter) { return scriptureRhythmIdle(key, this.settings)?.hint }

  private player() {
    const s = timedEchoes(this.settings)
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
        <span class="time" data-tip="Playback time at the current pitch"></span>
        <div class="output" data-tip="Voice and echoes after Level, before the SCRIPTURE strip">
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

  private timing() {
    const s = this.settings
    if (this.mode) {
      const duration = inTime(s) ? this.length : reading(this.selected).seconds / 2 ** (s.audioScripturePitch / 12)
      const length = duration + (s.audioScriptureWet ? delayLength(timedEchoes(s)) : 0)
      const cue = this.mode === 2
      const hint = 'Selected reading at the current pitch plus its echo envelope.' +
        (cue ? '' : ' Includes Start delay. A live cue skips that wait.')
      return html`<span data-tip=${hint}>${cue ? 'Cue length' : 'Finish'} · ${(cue ? length : length + s.audioScriptureLead).toFixed(2)} s</span>`
    }
    if (inTime(s)) {
      const least = phraseBars(s,-1), most = phraseBars(s,1)
      return html`<span>Pause · ${least === most ? least : least + '–' + most} ${most === 1 ? 'bar' : 'bars'}</span>`
    }
    const min = phraseGap(s,-1).toFixed(1), max = phraseGap(s,1).toFixed(1)
    return html`<span>Pause · ${min === max ? min : min + '–' + max} s</span>`
  }

  private get length() {
    const s = this.settings
    const { start, end } = composeLine(this.selected, startingPhrase(this.selected,0).seed, s)
    return (end - start) * 15 / s.audioTempo
  }

  private rhythm() {
    const s = this.settings, idle = this.untimed
    const times = timedEchoes(s)
    const list = (key: Parameter, label: string, rest = idle) => this.indexed(key,label,rest)
    const knob = (key: Parameter, label: string, rest = idle) => this.slider(key,label,undefined,true,rest)
    return html`<div class="bank rhythm">
      <h4>Rhythm <span>${idle ? 'Free' : `${Math.round(s.audioTempo * 10) / 10} BPM`}</span></h4>
      <div class="steps">
        <div class="lists">
          ${this.indexed('audioScriptureTiming', 'Timing')}
          ${list('audioScriptureCadence','Cadence')}
          ${list('audioScriptureLand','Landing word')}
          <div class="note-times">
            ${this.beatDial('audioScriptureLeftNote', 'Left echo', scriptureNoteNames,
              idle ? undefined : times.audioScriptureLeft, s, idle ?? this.idle)}
            ${this.beatDial('audioScriptureRightNote', 'Right echo', scriptureNoteNames,
              idle ? undefined : times.audioScriptureRight, s, idle ?? this.idle)}
          </div>
        </div>
        ${knob('audioScripturePull','Cadence amount')}
        ${knob('audioScriptureTurns','Word changes')}
        ${knob('audioScriptureBars','Pause in bars',idle ?? scriptureTimingIdle('audioScriptureBars',s))}
      </div>
    </div>`
  }

  protected override render() {
    const s = this.settings
    const repeat = scriptureTimingIdle('audioScriptureGap', s)
    const lead = scriptureTimingIdle('audioScriptureLead', s)
    const echo = (key: 'Left'|'Right'|'Feedback'|'Duck'|'Attack'|'Release'|'Width', label: string) =>
      this.slider(`audioScripture${key}`,label,undefined,true,this.idle ?? this.still(`audioScripture${key}`))
    const echoes = timedEchoes(s), bars = this.still('audioScriptureGap')
    return html`<article aria-label=${appTitles.scripture} ?data-dry=${!!this.idle} ?data-single=${!!repeat} ?data-cued=${!!lead}
      ?data-free=${!!this.untimed} ?data-barred=${!!bars} ?data-left=${!!this.still('audioScriptureLeft')} ?data-right=${!!this.still('audioScriptureRight')}>
      <header>
        <h3 aria-label=${appTitles.scripture}>${appTitles.scripture.startsWith('S') ? html`${initial}${appTitles.scripture.slice(1)}` : appTitles.scripture}</h3>
        <div class="gilt">${seal}</div>
        <preset-picker .scene=${this.scene} instant compact subject=${appTitles.scripture} .settings=${this.base ?? s} .bank=${appBanks.scripture}></preset-picker>
      </header>
      <div class="folio">${this.library()}${this.player()}</div>
      <div class="bank voice">
        <h4>Voice ${this.timing()}</h4>
        <div class="knobs">
          ${this.dial('audioScripture','Level')}
          ${this.dial('audioScripturePitch','Pitch')}
          ${this.dial('audioScripturePan','Position')}
          ${this.slider('audioScriptureSpread','Scatter',undefined,true,repeat)}
          ${this.slider('audioScriptureGap','Pause',undefined,true,repeat ?? bars)}
          ${this.slider('audioScriptureJitter','Variation',undefined,true,repeat)}
          ${this.slider('audioScriptureLead','Start delay',undefined,true,lead)}
          ${this.dial('audioScriptureCue','Cue ↑ 50%')}
        </div>
      </div>
      ${this.rhythm()}
      <div class="bank delay">
        <h4>Delay <span>${!s.audioScriptureWet ? 'Echoes off' :
          !s.audioScriptureWidth || echoes.audioScriptureLeft === echoes.audioScriptureRight ? 'Mono' : 'Stereo'}</span></h4>
        <div class="knobs">
          ${this.dial('audioScriptureWet','Echo level')}
          ${echo('Width','Echo width')}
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
