import { css, html, LitElement, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { emit } from '@waterfallsim/studio/ui/events'
import type { TargetMapping } from '@waterfallsim/studio/ui/click-mapping'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/panel-dial'
import { choiceMenu, rowMenu } from '@waterfallmusic/sdk/choice'
import {
  assignedElsewhere,
  assignMaq,
  channels,
  emptyRow,
  maqGlides,
  maqRange,
  maqStep,
  mappedValue,
  modes,
  type MaqRow,
} from '@waterfallmusic/sdk/maq16'
import { maqTargets } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import '@waterfallmusic/sdk/dropdown'

const muted = (row: MaqRow, index: number) => !!(row.mutes & (1 << index))

/** The dial bank is independent of the song, transport and destination.
 * A lamp toggles mute. The number under a dial edits the same exact value. */
class ModulationRow extends LitElement {
  static override properties = {
    row: { attribute: false },
    letter: {},
    head: { type: Number },
    edit: { attribute: false },
  }
  declare row: MaqRow
  declare letter: string
  declare head: number
  declare edit: (patch: Partial<MaqRow>) => void

  private value(index: number, value: number) {
    const values = this.row.values.slice()
    values[index] = value
    this.edit({ values })
  }
  protected override render() {
    const { row, letter, head } = this
    return html`<div class="bank" role="group" aria-label=${'Row ' + letter}>
      ${row.values.map((value, i) => {
        const name = 'Row ' + letter + ' step ' + (i + 1)
        const silent = muted(row, i)
        return html`<div class="cell" ?data-outside=${i + 1 < row.first || i + 1 > row.last}
          ?data-lit=${head === i && !row.muted && !silent} ?data-muted=${silent}>
          <button type="button" class="lamp" aria-pressed=${silent} aria-label=${'Mute ' + name}
            title=${(silent ? 'Unmute' : 'Mute') + ' step ' + (i + 1)}
            @click=${() => this.edit({ mutes: this.row.mutes ^ (1 << i) })}>
            <span>${i + 1}</span>
          </button>
          <div class="rotary">
            <panel-dial .label=${name} .value=${value} .min=${0} .max=${127} .step=${1}
              title=${name + ' · Drag up or down'}
              @dial-input=${(e: CustomEvent<number>) => this.value(i, e.detail)}></panel-dial>
          </div>
          ${numberInput({
            name: name + ' value',
            value,
            min: 0,
            max: 127,
            tip: 'Enter a value from 0 to 127',
            change: n => this.value(i, n),
            integer: true,
          })}
        </div>`
      })}
    </div>`
  }
  static override styles = css`
    :host { display:block; min-width:0; container-type:inline-size }
    .bank { display:grid; grid-template-columns:repeat(16,minmax(0,1fr)); row-gap:8px }
    .cell { display:grid; justify-items:center; align-items:center; min-width:0; position:relative }
    .cell:nth-child(4n+1):not(:first-child)::before { content:''; position:absolute; left:-1px; inset-block:7% 4%;
      width:1px; background:#38444c47; box-shadow:1px 0 #ffffffbd }
    [data-outside]:not([data-lit]) { opacity:.46 }
    .rotary { position:relative; width:min(5.7cqi,64px); aspect-ratio:1; display:grid; place-items:center }
    .rotary::before { content:''; position:absolute; inset:2%; border-radius:50%;
      background:repeating-conic-gradient(from -140.9deg,#242b33 0 2deg,transparent 2deg 28deg);
      mask:radial-gradient(circle,transparent 56%,black 57%),conic-gradient(black 0 142deg,transparent 142deg 218deg,black 218deg);
      mask-composite:intersect }
    .rotary::after { content:''; position:absolute; inset:2%; pointer-events:none;
      background:linear-gradient(#222830 0 0) top center / 2px 10% no-repeat }
    panel-dial { --dial-size:100%; --dial-touch:none; color:#262b30 }
    panel-dial::part(scale) { display:none }
    panel-dial::part(knob) { width:73%;
      background:linear-gradient(105deg,#fff9,#47525d14 45%,#1e2732a6 100%),
        repeating-conic-gradient(#50565d 0deg,#858e97 4deg,#a9b2be 8deg,#636b74 12deg);
      box-shadow:0 0 0 1px #3139449e, 0 2px 0 #343a43, 1px 4px 4px #18213180, 3px 5px 6px #1016184d }
    panel-dial::part(knob)::before { inset:1% 7% 11% 5%;
      background:linear-gradient(135deg,#c0c7cd,#939ca6 66%,#858f99);
      box-shadow:inset 1px 1px 1px #ffffffbd,inset -1px -1px #323e4955,0 1px 2px #131c258c }
    panel-dial::part(knob)::after { inset:1% 7% 11% 5%;
      background:linear-gradient(#0d1117,#1d2227) center top / 13% 43% no-repeat }
    panel-dial:focus-within { background:transparent; outline:2px solid #11668e; outline-offset:1px }
    .lamp { display:flex; gap:5px; align-items:center; justify-content:center; height:25px; color:#242a30; cursor:pointer;
      width:94%; padding:0; border:0; background:none; font:750 11px Arial,sans-serif; font-variant-numeric:tabular-nums }
    .lamp::before { content:''; width:13px; height:6px; border-radius:1px; border:1px solid #40292b;
      background:linear-gradient(#491a20,#873335 52%,#592423);
      box-shadow:0 1px 0 #fff,inset 0 1px 1px #0009,inset 0 -1px 0 #facac82e }
    .lamp:hover { background:#ffffff65; border-radius:4px }
    [data-lit] .lamp::before { background:linear-gradient(#ff534c,#ff1005 55%,#fd210e);
      border-color:#b6130b; box-shadow:0 0 5px #ff1c00,0 0 12px #ff3210b0,inset 0 1px #ffd5bb }
    [data-muted] .lamp::before { background:linear-gradient(145deg,#282c2f 42%,#fff 44% 55%,#282c2f 58%) }
    [data-muted] .lamp span { text-decoration:line-through 2px }
    [data-muted] .rotary { opacity:.45 }
    input { margin:4px 0 1px; box-sizing:border-box; width:min(41px,88%); min-width:0; height:21px; text-align:center;
      font:600 12px ui-monospace,monospace; color:#1b2127; background:#f9fcff54; border:1px solid #49586750;
      appearance:textfield; border-radius:3px; box-shadow:0 1px #ffffff88 }
    input:hover,input:focus { background:#fff }
    input::-webkit-inner-spin-button { appearance:none }
    :focus-visible { outline:2px solid #01567c; outline-offset:1px }
    @container (max-width:755px) {
      .bank { grid-template-columns:repeat(8,minmax(0,1fr)) }
      .rotary { width:min(11cqi,61px) }
      .cell:nth-child(9)::before { display:none }
    }
    @container (max-width:405px) {
      .bank { grid-template-columns:repeat(4,minmax(0,1fr)) }
      .rotary { width:58px }
      .cell:nth-child(4n+1)::before { display:none }
      .lamp,input { height:28px }
    }
  `
}
if (!customElements.get('music-modulation-row')) customElements.define('music-modulation-row', ModulationRow)

const divisions = [3, 6, 12, 24, 48, 96]
const rates = ['1/32', '1/16', '1/8', '1/4', '1/2', 'Whole']
const pairStart = (index: number) => index - (index % 2)
const holdSteps = ['Follow song', ...Array.from({ length: 16 }, (_, i) => 'Hold step ' + (i + 1))]

export class MaqPanel extends LitElement {
  static override properties = {
    project: { attribute: false },
    transport: { attribute: false },
    active: { state: true },
    expanded: { state: true },
    showPatterns: { state: true },
    saved: { state: true },
    memorySlot: { state: true },
  }
  declare project: MusicProject
  declare transport: MusicTransport
  declare private active: number
  declare private expanded: number
  declare private showPatterns: boolean
  declare private saved: string
  declare private memorySlot: number
  private scope?: AbortController
  private targets: ReturnType<typeof maqTargets> | undefined
  private learning: { index: number; cancel: () => void } | undefined
  private snapshot?: {
    sequence: MusicProject['sequence']
    version: number
    pattern: MusicProject['sequence']['maq16']
  }
  // Reuse one read-only copy until an edit. Cloning all 30 memories for
  // every lamp update can cost more than drawing the two visible rows.
  private get displayPattern() {
    const { sequence } = this.project
    if (this.snapshot?.sequence !== sequence || this.snapshot.version !== sequence.version)
      this.snapshot = { sequence, version: sequence.version, pattern: sequence.maq16 }
    return this.snapshot.pattern
  }
  private displayed = ''
  private clipboard?: number[]
  private readonly refresh = () => this.requestUpdate()
  private readonly updateTargets = () => {
    this.targets = undefined
    this.requestUpdate()
  }

  constructor() {
    super()
    this.active = 0
    this.expanded = -1
    this.showPatterns = false
    this.saved = ''
    this.memorySlot = 1
    new VisibleMeter(
      this,
      40,
      () => !!this.transport?.playing && !!this.project && this.displayPattern.enabled,
      () => {
        const { sequence } = this.project
        const tick = sequence.maqTick(this.transport.position)
        const key = this.displayKey(this.visible(this.displayPattern.rows), tick)
        if (key !== this.displayed) this.requestUpdate()
      },
    )
  }
  private visible(rows: MaqRow[]) {
    const first = pairStart(Math.min(this.active, rows.length - 1))
    return rows.slice(first, first + 2)
  }
  private displayKey(rows: MaqRow[], tick: number) {
    return rows.map(row => maqStep(row, tick) + '/' + mappedValue(row, tick)?.toFixed(2)).join(':')
  }
  override connectedCallback() {
    super.connectedCallback()
    this.listen()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.learning?.cancel()
    this.scope?.abort()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('project') || changed.has('transport')) this.listen()
    if (this.project) {
      const count = this.displayPattern.rows.length
      if (this.learning && this.learning.index >= count) this.learning.cancel()
      this.active = Math.min(this.active, count - 1)
    }
  }
  private listen() {
    this.scope?.abort()
    if (!this.isConnected || !this.project || !this.transport) return
    this.scope = new AbortController()
    const { signal } = this.scope
    this.targets = undefined
    this.project.addEventListener('change', this.updateTargets, { signal })
    this.transport.addEventListener('change', this.refresh, { signal })
    this.project.sequence.addEventListener('channel-name', this.updateTargets, { signal })
  }
  private edit(index: number, patch: Partial<MaqRow>) {
    const { sequence } = this.project
    const p = sequence.maq16
    if (!p.rows[index]) return
    p.rows[index] = { ...p.rows[index]!, ...patch }
    sequence.setMaq16(p)
  }
  private resize(delta: -1 | 1) {
    const { sequence } = this.project
    const p = sequence.maq16
    const count = p.rows.length + delta
    if (count < 1 || count > channels.length) return
    this.learning?.cancel()
    if (delta === 1) p.rows.push(emptyRow())
    else p.rows.pop()
    sequence.setMaq16(p)
    this.active = count - 1
    this.expanded = -1
    this.saved = ''
  }
  private select(index: number) {
    if (this.learning && this.learning.index !== index) this.learning.cancel()
    if (pairStart(index) !== pairStart(this.active)) this.expanded = -1
    this.active = index
  }
  private map(index: number, target: string) {
    this.learning?.cancel()
    this.select(index)
    const { sequence } = this.project
    const pattern = sequence.maq16
    const row = pattern.rows[index]
    if (!row || row.target === target || assignedElsewhere(pattern.rows, index, target)) return
    if (target && !pattern.rows.some(r => r.target)) pattern.enabled = true
    pattern.rows[index] = assignMaq(row, target)
    sequence.setMaq16(pattern)
  }
  private learn(index: number, button: HTMLButtonElement) {
    if (this.learning?.index === index) return this.learning.cancel()
    this.select(index)
    const scene = this.project.scene
    emit<TargetMapping>(this, 'map-target', {
      button,
      name: 'MAQ16 · Row ' + channels[index],
      valid: () =>
        this.isConnected && this.project.scene === scene && !!this.project.sequence.maq16.rows[index],
      blocked: key => this.blocked(index, key),
      connect: key => this.map(index, key),
      device: key => {
        const reason = this.blocked(index, key)
        if (!reason) this.map(index, key)
        return reason
      },
      feedback: cancel => {
        this.learning = cancel ? { index, cancel } : undefined
        this.requestUpdate()
      },
    })
  }

  private blocked(index: number, key: string) {
    if (!maqTargets(this.project).some(t => t.key === key)) return 'Choose an installed parameter.'
    if (assignedElsewhere(this.project.sequence.maq16.rows, index, key))
      return 'Already mapped to another row.'
  }

  private transforms(row: MaqRow, index: number) {
    const { values, first, last } = row
    const active = values.slice(first - 1, last)
    const write = (next: number[]) =>
      this.edit(index, {
        values: [...values.slice(0, first - 1), ...next, ...values.slice(last)],
      })
    const shift = (amount: number) =>
      write(active.map((_, i) => active[(i + amount + active.length) % active.length]!))
    return html`<div class="tools" role="group" aria-label="Row editing">
      <button aria-label="Rotate left" title="Rotate left" @click=${() => shift(1)}>← Rotate</button>
      <button aria-label="Rotate right" title="Rotate right" @click=${() => shift(-1)}>Rotate →</button>
      <button @click=${() => write(active.reverse())}>Reverse</button>
      <button @click=${() => write(active.map(n => 127 - n))}>Invert</button>
      <button class="randomize" @click=${() => write(active.map(() => Math.floor(Math.random() * 128)))}>Randomize</button>
      <button @click=${() => {
        this.clipboard = values
        this.requestUpdate()
      }}>Copy</button>
      <button ?disabled=${!this.clipboard} @click=${() => this.clipboard && this.edit(index, { values: this.clipboard })}>Paste</button>
    </div>`
  }

  private patterns() {
    const { sequence } = this.project
    const p = this.displayPattern
    const stored = p.presets[this.memorySlot]
    const choices = Array.from({ length: 30 }, (_, i) => {
      const count = p.presets[i + 1]?.length
      return (
        'Pattern ' + (i + 1) + ' · ' + (count ? count + (count === 1 ? ' channel' : ' channels') : 'Empty')
      )
    })
    return html`<div class="patterns tray" role="group" aria-label="Saved patterns">
      ${choiceMenu(html, { label: 'Pattern slot', choices, min: 1 }, this.memorySlot, n => {
        this.memorySlot = n
        this.saved = ''
      })}
      <button ?disabled=${!stored} @click=${() => {
        if (!stored) return
        this.learning?.cancel()
        sequence.setMaq16({ ...p, rows: stored })
        this.active = 0
        this.expanded = -1
        this.saved = 'Loaded pattern ' + this.memorySlot
      }}>Load</button>
      <button @click=${() => {
        sequence.setMaq16({ ...p, presets: { ...p.presets, [this.memorySlot]: p.rows } })
        this.saved = 'Saved pattern ' + this.memorySlot
      }}>${stored ? 'Replace pattern' : 'Save pattern'}</button>
      <span role="status">${this.saved || 'Patterns store every channel in this song.'}</span>
    </div>`
  }

  private details(row: MaqRow, index: number) {
    const letter = channels[index]!
    const edit = (patch: Partial<MaqRow>) => this.edit(index, patch)
    const range = maqRange(row.target)
    const number = (
      label: string,
      value: number,
      min: number,
      max: number,
      change: (n: number) => void,
      step = 1,
    ) =>
      html`<label>${label}${numberInput({
        name: 'Row ' + letter + ' ' + label,
        value,
        min,
        max,
        tip: label,
        change,
        integer: step === 1,
      })}</label>`
    return html`<div class="details tray" role="group" aria-label=${'More controls for ' + letter}>
      <div class="settings">
        ${
          range
            ? html`${number('From', row.low, range.min, range.max, low => edit({ low }), range.step)}
          ${number('To', row.high, range.min, range.max, high => edit({ high }), range.step)}`
            : null
        }
        ${maqGlides(row.target) ? number('Glide %', row.glide, 0, 100, glide => edit({ glide })) : null}
        ${number('Pulses per step', row.divider, 1, 96, divider => edit({ divider }))}
        <div class="field">Playback
          ${choiceMenu(html, { label: 'Row ' + letter + ' playback', choices: holdSteps }, row.scan, scan =>
            edit({ scan }),
          )}</div>
      </div>
      ${this.transforms(row, index)}
    </div>`
  }

  private bank(row: MaqRow, index: number, tick: number, targets: ReturnType<typeof maqTargets>) {
    const p = this.displayPattern
    const letter = channels[index]!
    const name = 'Row ' + letter + ' '
    const edit = (patch: Partial<MaqRow>) => this.edit(index, patch)
    const learning = this.learning?.index === index
    const range = targets.some(target => target.key === row.target) ? maqRange(row.target) : undefined
    const live = p.enabled && !row.muted && range ? mappedValue(row, tick) : undefined
    const details = this.expanded === index
    return html`<section aria-label=${'Channel ' + letter} ?data-muted=${row.muted}>
      <div class="strip">
        <strong class="letter">${letter}</strong>
        <div class="field target">Parameter
          ${rowMenu(
            html,
            { label: name + 'parameter', placeholder: 'Unavailable', grouped: true },
            [
              { id: '', label: 'Choose a parameter…' },
              ...targets.map(t => ({
                id: t.key,
                label: t.label,
                group: t.group,
                ...(assignedElsewhere(p.rows, index, t.key) && { blocked: 'Already mapped' }),
              })),
            ],
            row.target,
            key => this.map(index, key),
          )}
        </div>
        <button type="button" class="map" aria-pressed=${learning} aria-label=${'Map row ' + letter}
          title="Click Map, then click a parameter in another window"
          @click=${(e: MouseEvent) => this.learn(index, e.currentTarget as HTMLButtonElement)}>
          ${learning ? 'Cancel' : 'Map'}</button>
        <div class="field direction">Direction
          ${choiceMenu(html, { label: name + 'direction', choices: modes }, row.mode, mode => edit({ mode }))}
        </div>
        <div class="field rate">Rate
          ${choiceMenu(
            html,
            { label: name + 'rate', choices: [...rates, 'Custom…'], placeholder: row.divider + ' pulses' },
            divisions.indexOf(row.divider),
            n => {
              if (n < divisions.length) edit({ divider: divisions[n]! })
              else {
                this.expanded = index
                void this.updateComplete.then(() => {
                  const input = this.renderRoot.querySelector<HTMLInputElement>(
                    '.details input[aria-label$="Pulses per step"]',
                  )
                  input?.focus()
                  input?.select()
                })
              }
            },
          )}
        </div>
        <div class="field loop">Steps
          <div class="bounds">
            ${numberInput({
              name: name + 'first step',
              value: row.first,
              min: 1,
              max: row.last,
              tip: 'First step',
              change: first => edit({ first }),
              integer: true,
            })}
            <span>–</span>
            ${numberInput({
              name: name + 'last step',
              value: row.last,
              min: row.first,
              max: 16,
              tip: 'Last step',
              change: last => edit({ last }),
              integer: true,
            })}
          </div>
        </div>
        <div class="field output">Output
          <output aria-label=${name + 'output'}>${live === undefined ? '—' : Number(live.toFixed(2)) + (range?.unit ?? '')}</output>
        </div>
        <button class="mute" aria-label=${'Mute row ' + letter} aria-pressed=${row.muted}
          @click=${() => edit({ muted: !row.muted })}>${row.muted ? 'Muted' : 'Mute'}</button>
        <button class="more" aria-label=${'More for row ' + letter} aria-expanded=${details}
          @click=${() => {
            this.expanded = details ? -1 : index
          }}>${details ? 'Less' : 'More'}</button>
      </div>
      <music-modulation-row .row=${row} .letter=${letter} .head=${p.enabled ? maqStep(row, tick) : -1}
        .edit=${edit}></music-modulation-row>
      ${details ? this.details(row, index) : null}
      ${
        row.scan && !details
          ? html`<button class="resume" @click=${() => edit({ scan: 0 })}>
        Holding step ${row.scan} · Follow song</button>`
          : null
      }
    </section>`
  }

  protected override render() {
    if (!this.project || !this.transport) return html``
    const { sequence } = this.project
    const p = this.displayPattern
    const tick = sequence.maqTick(this.transport.position)
    const visible = this.visible(p.rows)
    const first = pairStart(this.active)
    this.displayed = this.displayKey(visible, tick)
    this.targets ??= maqTargets(this.project)
    const targets = this.targets
    const mapped = p.rows.some(row => row.target)
    const hint = this.learning
      ? 'Click a supported Studio or MIDI effect control. Choose rack dials in Parameter. Esc cancels.'
      : !targets.length
        ? 'Add an instrument or MIDI effect to the song, then choose its parameter here.'
        : !mapped
          ? 'Choose a parameter and use the song transport below.'
          : !p.enabled
            ? 'Modulation is off. Switch it on to hear the pattern.'
            : 'Drag dials up or down, or type a value below. Click a light to mute that step.'
    return html`<header>
      <div class="brand"><strong>MAQ16</strong><span>Step modulator</span></div>
      <button class="power" aria-label="Enable MAQ16" aria-pressed=${p.enabled}
        @click=${() => sequence.setMaq16({ ...p, enabled: !p.enabled })}>
        <i></i>Modulation ${p.enabled ? 'on' : 'off'}</button>
      <div class="channels" role="group" aria-label="Modulation channels">
        <span>Channels</span>
        <button aria-label="Remove last channel" ?disabled=${p.rows.length === 1}
          title=${'Remove channel ' + channels[p.rows.length - 1]} @click=${() => this.resize(-1)}>−</button>
        ${
          p.rows.length <= 2
            ? html`<strong>${p.rows.length}</strong>`
            : p.rows.map((_, i) => {
                if (i % 2) return null
                const pair = p.rows.slice(i, i + 2)
                const letters = channels.slice(i, i + pair.length).split('')
                const names = pair.map(
                  (r, j) =>
                    letters[j] + ' · ' + (targets.find(t => t.key === r.target)?.label ?? 'Unassigned'),
                )
                return html`<button class="pair" aria-label=${'Show ' + letters.join(' and ')} aria-pressed=${first === i}
            title=${names.join('\n')} @click=${() => this.select(i)}>${letters.join('–')}</button>`
              })
        }
        <button aria-label="Add channel" title="Add channel" ?disabled=${p.rows.length === channels.length}
          @click=${() => this.resize(1)}>+</button>
      </div>
      <button class="store" aria-expanded=${this.showPatterns} @click=${() => {
        this.showPatterns = !this.showPatterns
        this.saved = ''
      }}>Patterns</button>
    </header>
    ${this.showPatterns ? this.patterns() : null}
    <main>${visible.map((r, offset) => keyed(first + offset, this.bank(r, first + offset, tick, targets)))}</main>
    <footer><span role="status">${hint}</span>
      <span class="maker" title="Wholly owned by Waterfall International · A subsidiary of The Waterfall Co.">Waterfall Elektronik GmbH</span>
    </footer>`
  }

  static override styles = css`
    :host {
      --ink:#1e252a; --stroke:#4a5156; --light:#fff;
      --drop-ink:#1b2227; --drop-line:#687177; --drop-field:linear-gradient(#f7f8f7,#d2d6d8);
      --drop-field-over:#fff; --drop-lit:#88e6df; --drop-focus:#006896;
      display:grid; gap:10px; padding:12px 21px 10px; container-type:inline-size;
      position:relative; isolation:isolate; color:var(--ink);
      font:600 12px/1.25 "Helvetica Neue",Arial,sans-serif;
      background:
        linear-gradient(98deg,#42525d40,transparent 8%,#ffffff65 23%,transparent 39%,#38495917 60%,#ffffff6b 80%,transparent 93%,#39485638),
        linear-gradient(#c8cdd0,#e1e4e5 35%,#ced2d4 55%,#e1e4e5 80%,#c1c7cb);
      box-shadow:inset 0 1px white,inset 0 -2px #677078,inset 1px 0 #fff9,inset -1px 0 #5558
    }
    :host::before { content:''; position:absolute; inset:0; z-index:-1; pointer-events:none; mix-blend-mode:multiply;
      background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='320' height='150'%3E%3Cfilter id='a' x='0' y='0' width='100%25' height='100%25'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.019 .86' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix type='saturate' values='0'/%3E%3C/filter%3E%3Cpath d='M0 0h320v150H0z' filter='url(%23a)'/%3E%3C/svg%3E"),
        repeating-linear-gradient(0deg,#34404c13 0 1px,transparent 1px 3px,#1927330a 3px 4px,transparent 4px 7px);
      opacity:.53 }
    * { box-sizing:border-box }
    header,footer,.channels,.tools,.patterns,.settings { display:flex; align-items:center; flex-wrap:wrap; gap:7px }
    header,footer { position:relative; padding-inline:7px }
    header { gap:10px 17px }
    header::before,header::after,footer::before,footer::after { content:''; position:absolute; top:50%; left:-15px;
      width:10px; height:10px; transform:translateY(-50%); border:1px solid #525c65; border-radius:50%;
      background:linear-gradient(138deg,transparent 42%,#4d565b 43% 54%,#fff 58%,transparent 63%),
        radial-gradient(circle at 36% 24%,#fff,#a4a9ad 50%,#727b81);
      box-shadow:0 1px 1px white,0 -1px 1px #0005,inset 0 0 0 1px #ffffff66 }
    header::after,footer::after { left:auto; right:-15px; transform:translateY(-50%) rotate(72deg) }
    .brand { display:flex; align-items:center; gap:9px }
    .brand strong { font:italic 1000 29px/.94 Arial,sans-serif; letter-spacing:-1.8px; color:#1e252a; text-shadow:0 1px #fff9 }
    .brand span { text-transform:uppercase; max-width:86px; font:800 10px/1.15 Arial,sans-serif; letter-spacing:1.15px }
    .channels { gap:3px; margin-left:auto }
    .channels span { margin-right:4px }
    main { display:grid; gap:12px; min-width:0 }
    section { position:relative; min-width:0; border-radius:8px; padding:10px 12px 8px;
      border:1px solid var(--stroke); box-shadow:inset 0 1px 1px #fffe,0 1px 0 #fffe,inset 0 -1px #ffffff90;
      background:linear-gradient(100deg,#ffffff21,#fff0 40%,#ffffff15) }
    .strip { display:grid; align-items:end; gap:7px;
      grid-template-columns:32px minmax(0,1fr) 58px 132px 82px 96px 78px 58px 66px }
    .letter { font:900 24px/31px Arial,sans-serif; text-align:center; align-self:end; text-shadow:0 1px #fffb }
    .field,.settings label { display:grid; gap:4px; min-width:0; font:750 11px/1.1 Arial,sans-serif; letter-spacing:.25px;
      text-shadow:0 1px #fff9 }
    .target { --drop-field:linear-gradient(#182025,#344046); --drop-ink:#fff; --drop-line:#172229; --drop-field-over:#304854 }
    .bounds { display:grid; align-items:center; grid-template-columns:minmax(0,1fr) 9px minmax(0,1fr); gap:3px }
    music-modulation-row { margin-top:6px; border-top:1px solid #4c566349; box-shadow:inset 0 1px #ffffffbd; padding-top:2px }
    section[data-muted] music-modulation-row { opacity:.52 }
    button,music-dropdown,input,output { margin:0; min-width:0; height:31px; border-radius:4px; text-shadow:none;
      color:inherit; font:600 12px/1.2 Arial,sans-serif; letter-spacing:normal }
    button { display:inline-flex; align-items:center; justify-content:center; gap:6px; background:linear-gradient(#f8f9fa,#c0c6ca);
      border:1px solid #606b72; padding:0 9px; box-shadow:inset 0 1px 0 white,0 1px 1px #0004,0 2px 0 #ffffff8c;
      cursor:pointer; white-space:nowrap }
    button:hover:not(:disabled) { filter:brightness(1.08); border-color:#141b21 }
    button:disabled { opacity:.45; cursor:default }
    button:active:not(:disabled),button[aria-pressed=true],button[aria-expanded=true] {
      color:white; background:linear-gradient(#1f272d,#414b53); box-shadow:inset 0 2px 3px #0006,0 1px #fffc; border-color:#232c33 }
    button.mute[aria-pressed=true],button.map[aria-pressed=true] { background:#8c2016; border-color:#60150a }
    .power i { width:8px; height:8px; border-radius:50%; background:#5c6266; box-shadow:inset 0 1px 2px #000b }
    .power[aria-pressed=true] i { background:#ff3929; box-shadow:0 0 6px #ff270bcc,inset 0 1px 2px #ffc7bc }
    .channels button { width:28px; padding:0 }
    .channels strong { min-width:21px; font-size:15px; text-align:center }
    .channels .pair { width:39px }
    .channels button:first-of-type,.channels button:last-of-type { font-size:18px }
    input,music-dropdown { width:100% }
    music-dropdown { background:var(--drop-field); color:var(--drop-ink); border:1px solid var(--drop-line);
      box-shadow:inset 0 1px #ffffff4a,0 1px #ffffffa1 }
    music-dropdown:hover { background:var(--drop-field-over) }
    music-dropdown::part(field) { border-radius:4px; padding-inline:7px }
    .more::after,.store::after { content:''; border:4px solid transparent; border-bottom:0; border-top-color:currentColor }
    [aria-expanded=true]::after { transform:rotate(180deg) }
    input { border:1px solid #667179; appearance:textfield; text-align:center; padding:0 3px;
      background:linear-gradient(#d8dcde,#f7f8f9); box-shadow:inset 0 1px 2px #0002,0 1px #fff9 }
    input:hover,input:focus { background:white }
    input::-webkit-inner-spin-button { appearance:none }
    output { display:grid; place-items:center; font:700 13px ui-monospace,monospace; background:#241e20; color:#ff9786;
      border:1px solid #222; box-shadow:inset 1px 2px 4px #000a,0 1px #fff; overflow:hidden }
    .tray { padding:9px; border-radius:5px; border:1px solid #49545e69; background:#f8fbfc44; box-shadow:inset 0 1px 2px #33424a17 }
    .patterns music-dropdown { width:190px }
    .details { margin-top:7px; display:flex; flex-wrap:wrap; align-items:end; gap:9px 15px }
    .settings label { width:68px }
    .settings label:last-of-type { width:92px }
    .settings .field { width:113px }
    .tools { gap:4px }
    .tools button { padding-inline:7px }
    .resume { margin-top:6px }
    :focus-visible { outline:2px solid #005a84; outline-offset:2px }
    footer { justify-content:space-between; font-size:12px; text-shadow:0 1px #fff8 }
    .maker { font:bold 11px Arial,sans-serif; letter-spacing:.65px }
    @container (max-width:905px) {
      .strip { grid-template-columns:30px minmax(0,1fr) 64px 85px 65px 70px }
      .direction { grid-row:2; grid-column:1/3 }
      .rate { grid-row:2; grid-column:3/5 }
      .loop { grid-row:2; grid-column:5/7 }
      .channels { margin-left:0 }
    }
    @container (max-width:640px) {
      .strip { grid-template-columns:26px minmax(0,1fr) 70px 78px }
      .target { grid-column:2/4 }
      .direction { grid-column:1/3 }
      .rate { grid-column:3 }
      .loop { grid-column:4 }
      .output { grid-column:1/3; grid-template-columns:auto 1fr; align-items:center }
      .bounds { gap:0; grid-template-columns:minmax(0,1fr) 7px minmax(0,1fr) }
      section { padding:8px; display:flex; flex-direction:column }
      music-modulation-row { order:2 }
      .brand span,.maker { display:none }
      header { gap:8px }
      .brand strong { font-size:24px }
      .channels { order:3 }
      .store { margin-left:auto }
      .channels:has(.pair) span { display:none }
      .channels button { width:25px }
      .channels .pair { width:38px }
      button,music-dropdown,input,output { height:34px }
      .tools button { flex-grow:1 }
    }
    @container (max-width:340px) {
      .strip { grid-template-columns:24px minmax(0,1fr) 60px 62px; gap:4px }
      .direction { grid-column:1/4 }
      .rate { grid-column:4 }
      .loop { grid-row:3; grid-column:1/3 }
      .output { grid-row:3; grid-column:3/5; grid-template-columns:1fr; align-items:end }
      .mute { grid-column:1/3 }
      .more { grid-column:3/5 }
    }
  `
}
if (!customElements.get('music-maq16')) customElements.define('music-maq16', MaqPanel)
