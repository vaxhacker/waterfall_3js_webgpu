import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { composeLine, scoreBars, type Part, type Score } from '@waterfallsim/studio/scene/scripture-cadence'
import { scriptureLandings } from '@waterfallsim/studio/scene/scripture-design'
import { startingPhrase } from '@waterfallsim/studio/scene/scripture-phrase'
import type { ScriptureScore } from '@waterfallsim/studio/scene/scripture-timing'
import { markWords, scriptureLine, wordMarks, wordStates } from '@waterfallsim/studio/scene/scripture-words'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './styles/scripture-bars.css'

type Printed = { word: number; row: number; x: number; end: number; left: number; room: number; kind: Part['kind']; beat: boolean; quiet: boolean }
/** Every setting that moves a word. */
const shaping = ['audioTempo', 'audioSwing', 'audioScripturePitch', 'audioScriptureLand', 'audioScriptureCadence', 'audioScripturePull',
  'audioScriptureTurns', 'scriptureWords'] as const
const stateHints = ['Say this word once.', 'Say this word again straight after itself.', 'Leave this word out and keep its place.']
const picked = scriptureLandings.indexOf('Picked word')
const bare = (word: string) => word.replace(/[^\p{L}’'-]+$/u, '')
const lines = (width: number) => width < 420 ? 6 : 5
// The bars keep clear of the frame.
const margin = 9
let pen: CanvasRenderingContext2D | null | undefined

/** The words of one reading set under the scene's bars, a bar or two to a
 * row like the lines of a printed verse. A word stands where it is felt, and
 * the rule below it lasts as long as it sounds. */
export class ScriptureBars extends LitElement {
  static override styles = styles
  static override properties = { settings: { attribute: false }, idle: { type: Boolean }, word: { attribute: false }, width: { state: true } }
  declare settings: Settings
  /** Shows how the line would fall while Timing is Free. */
  declare idle: boolean
  /** The word the buttons below change. */
  declare word: number
  private declare width: number
  private index = 0
  private heard: Score | undefined
  private preview: Score | undefined
  private playhead: HTMLElement | null = null
  private now: number | undefined

  constructor() {
    super()
    // The beat count already excludes the margins. Its height stays fixed
    // when a new width changes the number of rows on the sheet.
    observeSize(this, ([entry]) => { this.width = Math.round(entry?.contentRect.width ?? 0) }, '.count')
    this.idle = false
    this.word = -1
    this.width = 530
  }

  /** The reading on show, and the score it is being played from. */
  follow(index: number, score?: ScriptureScore) {
    if (index !== this.index || score?.parts !== this.heard?.parts) {
      if (index !== this.index) this.preview = undefined
      const before = this.heard
      this.index = index
      this.heard = score
      this.requestUpdate('heard', before ?? null)
    }
    this.now = score?.now
    this.move()
  }
  private get score() {
    if (this.heard) return this.heard
    this.preview ??= composeLine(this.index, startingPhrase(this.index, 0).seed, this.settings)
    return this.preview
  }
  private get plan() {
    const [from, to] = scoreBars(this.score)
    const rows = lines(this.width)
    let bars = 1
    while (to - from > bars * rows) bars *= 2
    return { from, bars, rows }
  }
  private move() {
    const head = this.playhead
    if (!head) return
    const { from, bars, rows } = this.plan
    const at = this.now === undefined ? -1 : (this.now / 16 - from) / bars
    const row = Math.floor(at)
    head.hidden = !(at >= 0 && row < rows)
    if (!head.hidden) {
      head.style.top = 100 * row / rows + '%'
      head.style.left = 100 * (at - row) + '%'
    }
  }

  protected override shouldUpdate(changed: PropertyValues<this>) {
    const old = changed.get('settings')
    if (!old || shaping.some(key => old[key] !== this.settings[key])) {
      this.preview = undefined
      return true
    }
    return changed.size !== 1
  }
  protected override updated() {
    this.playhead = this.renderRoot.querySelector('.playhead')
    this.move()
  }

  private print(): Printed[] {
    const { words, beats, ends } = scriptureLine(this.index)
    const { from, bars } = this.plan
    const s = this.settings
    const span = 15 / s.audioTempo * 2 ** (s.audioScripturePitch / 12)
    const printed: Printed[] = []
    for (const part of this.score.parts) {
      for (let word = part.word; word <= part.last; word++) {
        const at = (part.at + (beats[word]! - part.beat) / span) / 16 - from
        const end = (part.at + (Math.min(ends[word]!, part.end) - part.beat) / span) / 16 - from
        // Rounding a downbeat must not drop it to the row above.
        const row = Math.floor(at / bars + 1e-6)
        printed.push({ word, row, x: at / bars - row, end: Math.min(1, end / bars - row), left: 0, room: 0, kind: part.kind,
          beat: beats[word] === part.beat, quiet: part.level < 1 })
      }
    }
    // The word after a crowded one keeps its place. Set the earlier one back.
    pen ??= document.createElement('canvas').getContext('2d')
    if (pen) pen.font = '14px Georgia, serif'
    let row = -1, edge = 0
    for (const item of printed.toReversed()) {
      if (item.row !== row) {
        row = item.row
        edge = this.width
      }
      const wide = item.kind === 'stutter' ? 0 : (pen?.measureText(bare(words[item.word]!)).width ?? 40) + 5
      item.left = Math.max(0, Math.min(item.x * this.width, edge - wide))
      item.room = edge - item.left
      edge = item.left
    }
    return printed
  }

  private choose(word: number) {
    emit(this, 'pick-word', word)
  }
  private set(state: number) {
    const { word, settings: { scriptureWords } } = this
    if (word < 0) return
    const { land, states } = wordMarks(scriptureWords, this.index)
    const next = scriptureLine(this.index).words.map((_, i) => i === word ? state : states[i] ?? 0)
    emit(this, 'tune', { scriptureWords: markWords(scriptureWords, this.index, { land, states: next }) })
  }
  private land(on: boolean) {
    const { word, settings: { scriptureWords } } = this
    const { states } = wordMarks(scriptureWords, this.index)
    emit(this, 'tune', { scriptureWords: markWords(scriptureWords, this.index, { land: on ? word : undefined, states }),
      ...(on && { audioScriptureLand: picked }) })
  }
  private readonly wake = () => emit(this, 'tune', { audioScriptureTiming: 1 })
  private readonly clear = () =>
    emit(this, 'tune', { scriptureWords: markWords(this.settings.scriptureWords, this.index, { states: [] }) })
  private readonly point = (event: MouseEvent) => {
    const at = (event.target as Element).closest<HTMLElement>('[data-word]')
    if (!at || this.idle) return
    const word = Number(at.dataset.word)
    if (word === this.word) this.set(((wordMarks(this.settings.scriptureWords, this.index).states[word] ?? 0) + 1) % wordStates.length)
    else this.choose(word)
  }
  private readonly key = (event: KeyboardEvent) => {
    const last = scriptureLine(this.index).words.length - 1
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1, Home: -last, End: last }[event.key]
    if (!step) return
    event.preventDefault()
    event.stopPropagation()
    const next = Math.max(0, Math.min(last, Math.max(0, this.word) + step))
    this.choose(next)
    this.renderRoot.querySelector<HTMLElement>(`button[data-word="${next}"]`)?.focus()
  }

  private editor(landing: number) {
    const { word, index, settings: { scriptureWords } } = this
    if (this.idle) return html`<button data-tip="Set Timing to In time" aria-description="Set Timing to In time" @click=${this.wake}>Read in time</button>
      <p>Puts these words on the scene’s beats.</p>`
    const marks = wordMarks(scriptureWords, index)
    const reset = marks.land !== undefined || marks.states.some(Boolean)
      ? html`<button class="reset" data-tip="Set every word of this reading back to Play" @click=${this.clear}>Reset words</button>` : nothing
    if (word < 0) return html`<p>Choose a word to repeat it, rest it or land it on the bar.</p>${reset}`
    const state = marks.states[word] ?? 0
    // Landing word can put it there by itself. Then there is nothing to undo here.
    const fixed = landing === word && !(marks.land === word && Math.round(this.settings.audioScriptureLand) === picked)
    return html`<strong>${bare(scriptureLine(index).words[word]!)}</strong>
      <span class="states" role="group" aria-label="This word">${wordStates.map((name, i) =>
        html`<button aria-pressed=${state === i} data-tip=${stateHints[i]!} @click=${() => this.set(i)}>${name}</button>`)}</span>
      <button aria-pressed=${landing === word} ?disabled=${fixed}
        data-tip=${fixed ? 'Landing word already puts it on the first beat of a bar' : 'Put this word on the first beat of a bar'}
        @click=${() => this.land(landing !== word)}>Land on the bar</button>${reset}`
  }

  protected override render() {
    const { words } = scriptureLine(this.index)
    const { score, word, idle } = this
    const { bars, rows } = this.plan
    const marks = wordMarks(this.settings.scriptureWords, this.index)
    const landing = score.parts.find(part => part.at === 0 && part.kind === 'word')
    const { beats } = scriptureLine(this.index)
    const landed = landing ? beats.indexOf(landing.beat) : -1
    const seen = new Set<number>()
    const hint = idle ? 'Choose In time to use this.'
      : 'Words over the scene’s bars. A word stands where it is felt. Choose one, then choose it again to repeat it or rest it.'
    return html`<div class="bars" ?data-idle=${idle} style=${`--rows:${rows};--beats:${bars * 4};--margin:${margin}px`}>
      <div class="count" aria-hidden="true">${Array.from({ length: bars * 4 }, (_, i) => html`<span>${i % 4 + 1}</span>`)}</div>
      <div class="sheet" role="group" aria-label="Words over the bars" data-tip=${hint}
        @click=${this.point} @keydown=${inputDispatcher.focused(this.key)}>
        ${this.print().map(({ word: i, row, x, end, left, room, kind, beat, quiet }) => {
          const place = `top:${100 * row / rows}%;`
          const rule = kind === 'rest' ? nothing : html`<i class=${beat ? 'rule on' : 'rule'} ?data-quiet=${quiet}
            style=${`${place}left:${(100 * x).toFixed(2)}%;width:${(100 * Math.max(.004, end - x)).toFixed(2)}%`}></i>`
          if (kind === 'stutter') return rule
          const first = !seen.has(i)
          seen.add(i)
          const text = bare(words[i]!)
          // The folio switches columns before ResizeObserver measures the
          // new sheet. Keep word positions inside it during that frame too.
          const width = Math.max(1, this.width)
          const at = `${place}left:${100 * left / width}%;max-width:${100 * room / width}%`
          const look = `word${i === landed ? ' landing' : ''}${kind === 'rest' ? ' rest' : ''}${quiet ? ' quiet' : ''}${i === word ? ' chosen' : ''}`
          return first ? html`${rule}<button class=${look} data-word=${i} style=${at} ?disabled=${idle}
              tabindex=${i === Math.max(0, word) ? 0 : -1} data-setting=${i === Math.max(0, word) ? 'scriptureWords' : nothing}
              aria-pressed=${i === word} aria-description=${hint} aria-label=${`${text}, ${wordStates[marks.states[i] ?? 0]}${i === landed ? ', on the first beat' : ''}`}>${text}</button>`
            : html`${rule}<span class=${look} data-word=${i} style=${at} aria-hidden="true">${text}</span>`
        })}
        <i class="playhead" hidden></i>
      </div>
      <div class="edit">${this.editor(landed)}</div>
    </div>`
  }
}
customElements.define('scripture-bars', ScriptureBars)
