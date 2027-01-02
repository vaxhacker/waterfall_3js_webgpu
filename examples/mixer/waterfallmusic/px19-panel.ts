import { css, html, LitElement, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { repeat } from 'lit/directives/repeat.js'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import '@waterfallmusic/sdk/dropdown'
import {
  px19Divisions,
  px19MappingLimit,
  px19Position,
  px19Steps,
  type Px19Mapping,
  type Px19Program,
} from '@waterfallmusic/sdk/px19'
import { px19Targets, type Px19Target } from '@waterfallmusic/sdk/px19-targets'
import { bindTransportDisplay } from '@waterfallmusic/sdk/monitor'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import { logarithmicDial } from '@waterfallsim/sdk/parameters/dials'
import { valueAt } from '@waterfallsim/studio/scene/px24'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import { valueScale } from '@waterfallsim/studio/scene/value-scale'
import type { TargetMapping } from '@waterfallsim/studio/ui/click-mapping'
import { emit } from '@waterfallsim/studio/ui/events'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { display, targetLabel } from '@waterfallsim/studio/ui/input-routing'
import { numberField } from '@waterfallsim/studio/ui/number-field'
import { plateStyle } from '@waterfallsim/studio/ui/px24-studio'
import '@waterfallsim/studio/ui/search-field'
import '@waterfallsim/studio/ui/step-values'
import type { StepEdit, StepValues } from '@waterfallsim/studio/ui/step-values'

const rates = px19Divisions.map(division => ({
  id: String(division),
  label: division === 1 ? '1 step per beat' : division + ' steps per beat',
}))
type Browse = { query: string; replace?: string }
type LiveMapping = { key: Parameter; division: number; length: number; playing: boolean }

const styles = [
  ...foundation,
  css`
    :host {
      display: block;
      container: px19-window / inline-size;
      color: #eaf7fc;
      font: 13px Arial, sans-serif;
      --mint: #86f7dc;
      --amber: #ffbe86;
      --panel: #0b1e2bf0;
    }
    article {
      display: grid;
      gap: 12px;
      padding: 16px;
      border: 1px solid #517889;
      border-radius: 6px;
      background:
        linear-gradient(90deg, #041024ab, #05152644 52%, #03112474),
        linear-gradient(#07142738 0%, #06132946 65%, #021324b0),
        var(--landscape) center / cover no-repeat #08192b;
      box-shadow: inset 0 1px #c6f5ff50, inset 0 -2px #020b16;
    }
    article *, article *::before, article *::after { box-sizing: border-box; min-width: 0; }
    header, .actions, .editor-heading, .browse-tools {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .actions { justify-content: flex-start; }
    h2, h3, p { margin: 0; }
    h2 {
      font: italic 1000 clamp(32px, 5cqi, 48px)/1 Arial, sans-serif;
      letter-spacing: -.06em;
      text-shadow: 0 2px 3px #041125;
    }
    h2::after {
      content: '';
      display: inline-block;
      width: .48em;
      height: .65em;
      margin-left: .24em;
      transform: skewX(-13deg);
      background: linear-gradient(90deg, #79efdc 25%, transparent 25% 37%, #59b4bc 37% 62%, transparent 62% 74%, #ffbc83 74%);
    }
    .title span, small, label { color: #c7dde6; }
    .title span { display: block; margin-block-start: 4px; font-size: 12px; }
    .body { display: grid; grid-template-columns: minmax(180px, 23%) minmax(0, 1fr); gap: 8px; }
    .mappings, .editor, .browse {
      min-width: 0;
      border: 1px solid #597c8b85;
      border-radius: 5px;
      background: var(--panel);
      padding: 8px;
    }
    .mappings h3 { font-size: 12px; margin: 0 0 6px 2px; color: #c7dde6; }
    .list {
      display: grid;
      gap: 4px;
      align-content: start;
      max-block-size: 360px;
      overflow-y: auto;
    }
    button, input, music-dropdown {
      min-height: 31px;
      border: 1px solid #536673;
      border-radius: 4px;
      padding: 4px 8px;
      color: #eef7fa;
      background: #182c3a;
      font: inherit;
      color-scheme: dark;
    }
    button { cursor: pointer; }
    button:disabled { opacity: .6; cursor: default; }
    button:enabled:hover, button:focus-visible, input:focus-visible { outline: 2px solid var(--mint); outline-offset: -2px; }
    .actions button[aria-pressed=true] {
      color: #0a222b;
      background: var(--mint);
    }
    .list button, .results button {
      display: grid;
      gap: 4px;
      text-align: left;
      overflow-wrap: anywhere;
    }
    .list button[aria-pressed=true] {
      border-color: var(--mint);
      box-shadow: inset 3px 0 var(--mint);
      background: #244656;
    }
    .list strong { font-size: 12px; }
    .editor {
      display: grid;
      gap: 10px;
      container: px19-editor / inline-size;
    }
    .editor-heading { align-items: flex-start; }
    .destination { display: grid; gap: 5px; }
    .destination h3 { font-size: 15px; overflow-wrap: anywhere; }
    output { font: 600 13px var(--mono, monospace); color: var(--amber); white-space: nowrap; }
    .fields, .step-readout {
      display: grid;
      gap: 6px;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      align-items: end;
    }
    .fields label, .step-readout label { display: grid; gap: 4px; font-size: 11px; }
    .fields input, .step-readout input { width: 100%; }
    step-values {
      --step-columns: 12;
      height: 184px;
      --step-field: #162d3c;
      --step-band: #1f3b4b;
    }
    .step-readout {
      grid-template-columns: minmax(0, 1fr) minmax(92px, 130px);
      align-items: center;
    }
    .step-detail { display: grid; gap: 4px; }
    .browse-tools search-field { flex: 1 1 180px; }
    .results {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(190px, 100%), 1fr));
      gap: 4px;
      margin-top: 8px;
      max-block-size: 250px;
      overflow-y: auto;
    }
    .message { background: var(--panel); border-radius: 4px; padding: 8px; color: var(--amber); }
    @container px19-window (width < 700px) {
      .body { grid-template-columns: minmax(0, 1fr); }
      .list { grid-template-columns: repeat(auto-fit, minmax(min(140px, 100%), 1fr)); max-block-size: 165px; }
    }
    @container px19-window (width < 440px) {
      article { padding: 8px; }
    }
    @container px19-editor (width < 650px) {
      step-values { --step-columns: 8; height: 270px; }
    }
    @container px19-editor (width < 440px) {
      step-values { --step-columns: 4; height: 444px; }
      .fields { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (pointer: coarse) {
      button, input, music-dropdown { min-height: 44px; }
      input { font-size: 16px; }
    }
  `,
]

function mappingDetail(mapping: Px19Mapping) {
  const rate = mapping.division === 1 ? '1 step per beat' : mapping.division + ' steps per beat'
  return mapping.length + (mapping.length === 1 ? ' step' : ' steps') + ' · ' + rate
}

export class MusicPx19 extends LitElement {
  static override styles = styles
  static override properties = {
    project: { attribute: false },
    transport: { attribute: false },
    selected: { state: true },
    step: { state: true },
    browse: { state: true },
    warning: { state: true },
    cancelMapping: { state: true },
  }
  declare project: MusicProject
  declare transport: MusicTransport
  declare private selected: string
  declare private step: number
  declare private browse?: Browse | undefined
  declare private warning: string
  declare private cancelMapping?: (() => void) | undefined
  private visit?: object
  private visitNumber = 0
  private liveMapping?: LiveMapping | undefined
  private cachedTargets?: { owner: MusicProject; version: number; labels: string; rows: Px19Target[] }

  private destinations() {
    const { project } = this
    const labels = JSON.stringify([
      project.tracks.midi.map(id => project.sequence.channelName(id)),
      project.tracks.audio.map(id => project.audioLabel(id)),
      project.returns.map(id => project.returnLabel(id)),
    ])
    const cached = this.cachedTargets
    if (cached?.owner === project && cached.version === project.revision && cached.labels === labels)
      return cached.rows
    const rows = px19Targets(project)
    this.cachedTargets = { owner: project, version: project.revision, labels, rows }
    return rows
  }

  private setProgram(program: Px19Program) {
    const { project, cachedTargets } = this
    const before = project.revision
    project.sequence.setPx19(program)
    // Painting steps leaves the target list and authored dial values alone.
    if (
      cachedTargets?.owner === project &&
      cachedTargets.version === before &&
      project.revision === before + 1
    )
      cachedTargets.version = project.revision
  }

  private focusSelection() {
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector<HTMLButtonElement>('.list button[aria-pressed=true], .add')?.focus(),
    )
  }

  constructor() {
    super()
    this.selected = ''
    this.step = 0
    this.warning = ''
    bindTransportDisplay(this, () => this.paint())
  }

  override disconnectedCallback() {
    this.cancelMapping?.()
    super.disconnectedCallback()
  }

  private get program() {
    return this.project.sequence.px19()
  }

  private edit(action: () => void) {
    this.warning = ''
    try {
      action()
    } catch (cause) {
      this.warning = cause instanceof Error ? cause.message : String(cause)
    }
  }

  private setMapping(key: string, patch: Partial<Px19Mapping>) {
    const program = this.program
    if (!program.mappings.some(mapping => mapping.key === key)) return
    this.edit(() =>
      this.setProgram({
        ...program,
        mappings: program.mappings.map(mapping => (mapping.key === key ? { ...mapping, ...patch } : mapping)),
      }),
    )
  }

  private select(key: string) {
    if (this.selected === key) return
    this.cancelMapping?.()
    this.browse = undefined
    this.selected = key
    this.step = 0
  }

  private assign(key: string, replace?: string) {
    this.edit(() => {
      const destination = px19Targets(this.project).find(destination => destination.key === key)
      if (!destination) throw RangeError('The destination is unavailable.')
      const { value, min, max, step } = destination
      const program = this.program
      if (replace === key) {
        this.browse = undefined
        return
      }
      if (program.mappings.some(mapping => mapping.key === key))
        throw RangeError('This dial already has a PX19 mapping.')
      if (replace) {
        if (!program.mappings.some(mapping => mapping.key === replace))
          throw RangeError('The mapping was removed.')
        this.setProgram({
          ...program,
          mappings: program.mappings.map(mapping =>
            mapping.key === replace ? { ...mapping, key, low: min, high: max } : mapping,
          ),
        })
      } else {
        // Keep the whole dial range and start each step at its saved value.
        const percent = 100 * valueScale(min, max, step, logarithmicDial(key) ? 'log' : 'linear').to(value)
        this.setProgram({
          ...program,
          mappings: [
            ...program.mappings,
            {
              key,
              low: min,
              high: max,
              length: 16,
              division: 4,
              muted: false,
              glide: 0,
              values: new Array<number>(px19Steps).fill(percent),
            },
          ],
        })
      }
      this.browse = undefined
      this.select(key)
      this.focusSelection()
    })
  }

  private async showBrowse(replace?: string) {
    this.warning = ''
    this.cancelMapping?.()
    this.browse = replace === undefined ? { query: '' } : { query: '', replace }
    await this.updateComplete
    this.renderRoot.querySelector<HTMLElement>('search-field')?.focus()
  }

  private learn(button: HTMLButtonElement) {
    if (this.cancelMapping) return this.cancelMapping()
    const replace = this.browse?.replace
    this.browse = undefined
    this.warning = ''
    const { project } = this
    const { scene } = project
    emit<TargetMapping>(this, 'map-target', {
      name: 'PX19',
      button,
      valid: () =>
        this.isConnected &&
        this.project === project &&
        project.scene === scene &&
        (!replace || this.program.mappings.some(mapping => mapping.key === replace)),
      blocked: key => {
        if (replace && key !== replace && this.program.mappings.some(mapping => mapping.key === key))
          return 'This dial already has a PX19 mapping.'
        if (!this.destinations().some(destination => destination.key === key))
          return 'Choose a supported dial on this song.'
      },
      connect: key => {
        if (!replace && this.program.mappings.some(mapping => mapping.key === key)) {
          this.select(key)
          this.focusSelection()
        } else this.assign(key, replace)
      },
      feedback: cancel => {
        this.cancelMapping = cancel
      },
    })
    if (!this.cancelMapping) void this.showBrowse(replace)
  }

  private removeMapping(key: string) {
    this.edit(() => {
      const program = this.program
      const index = program.mappings.findIndex(mapping => mapping.key === key)
      if (index < 0) return
      const mappings = program.mappings.filter(mapping => mapping.key !== key)
      this.setProgram({ ...program, mappings })
      const next = mappings[Math.min(index, mappings.length - 1)]
      this.select(next?.key ?? '')
      void this.updateComplete.then(() => {
        const next = this.renderRoot.querySelector<HTMLButtonElement>('.list button[aria-pressed=true]')
        const add = this.renderRoot.querySelector<HTMLButtonElement>('.add')
        if (next) next.focus()
        else add?.focus()
      })
    })
  }

  private paint() {
    const out = this.renderRoot.querySelector<HTMLOutputElement>('#parameter-output')
    const bars = this.renderRoot.querySelector<StepValues>('step-values')
    const mapping = this.liveMapping
    if (!out || !bars || !mapping || !this.transport) return
    const { project, transport } = this
    const quarters = (transport.position * project.sequence.tempo) / 60
    bars.playhead =
      mapping.playing && transport.playing
        ? Math.floor(px19Position(mapping.division, quarters)) % mapping.length
        : -1
    const value = transport.playing ? project.readLive(mapping.key) : project.settings[mapping.key]
    const shown = display(mapping.key, value)
    if (out.textContent !== shown) out.textContent = shown
  }

  private destinationList(browse: Browse, program: Px19Program, targets: readonly Px19Target[]) {
    const words = browse.query.toLowerCase().trim().split(/\s+/).filter(Boolean)
    const used = new Set(program.mappings.map(mapping => mapping.key))
    const matches = targets.filter(destination => {
      if (used.has(destination.key) && destination.key !== browse.replace) return false
      const label = (destination.label + ' ' + destination.key).toLowerCase()
      return words.every(word => label.includes(word))
    })

    return html`<section class="browse" aria-label="PX19 destinations">
      <div class="browse-tools">
        <search-field label="Search destinations" .value=${browse.query}
          @search-change=${(event: CustomEvent<string>) => {
            this.browse = { ...browse, query: event.detail }
          }}></search-field>
        <button type="button" @click=${() => {
          this.browse = undefined
          this.focusSelection()
        }}>Cancel</button>
      </div>
      <div class="results">${
        matches.length
          ? repeat(
              matches,
              destination => destination.key,
              destination =>
                html`<button type="button" @click=${() => this.assign(destination.key, browse.replace)}>${destination.label}</button>`,
            )
          : html`<p>No available destinations match.</p>`
      }</div>
    </section>`
  }

  private editor(program: Px19Program, mapping: Px19Mapping, destination?: Px19Target) {
    const { key, length, division, muted } = mapping
    const param = key as Parameter
    const [, min, max, , unit] = controls[param]
    const step = Math.max(0, Math.min(px19Steps - 1, this.step))
    const patch = (changes: Partial<Px19Mapping>) => this.setMapping(key, changes)
    const amounts = { ...mapping, key: param, glide: 0, length: px19Steps }
    const label = destination?.label ?? targetLabel(this.project.settings, param)
    const values = mapping.values
    const native = values.map((_, i) => display(param, valueAt(amounts, i)))
    const value = this.project.settings[param]
    this.liveMapping = destination
      ? { key: param, division, length, playing: program.on && !muted }
      : undefined
    return keyed(
      this.visitNumber + '/' + key,
      html`<section class="editor" aria-label="Selected parameter sequence">
      <div class="editor-heading">
        <div class="destination">
          <h3>${label}</h3>
          <div>${
            destination
              ? html`Output <output id="parameter-output" aria-live="off" aria-label="Parameter output" .textContent=${display(param, value)}></output>`
              : html`<small>Destination unavailable. Choose a new destination to reuse these steps.</small>`
          }</div>
        </div>
      </div>
      <step-values wrap label=${label} .length=${length} .values=${values} .captions=${native} .selected=${step}
        @step-select=${(event: CustomEvent<number>) => {
          this.step = event.detail
        }}
        @step-edit=${(event: CustomEvent<StepEdit>) => {
          this.step = event.detail.index
          patch({ values: [...event.detail.values] })
        }}></step-values>
      <div class="step-readout">
        <div class="step-detail"><small>Step ${step + 1}</small><output aria-label="Selected step">${native[step]}</output></div>
        ${numberField('Step amount %', values[step]!, 0, 100, 'Percentage of this mapping’s range.', value =>
          patch({ values: mapping.values.map((amount, i) => (i === step ? value : amount)) }),
        )}
      </div>
      <div class="fields">
        <label>Clock ${rowMenu(html, { label: 'Clock division' }, rates, String(division), rate => patch({ division: Number(rate) }))}</label>
        ${numberField('Length', length, 1, px19Steps, 'Steps in this mapping before it repeats.', value => patch({ length: value }), true)}
        ${numberField('Glide %', mapping.glide, 0, 100, 'How much of the step it takes to reach the next value.', value => patch({ glide: value }))}
        ${numberField('Low' + (unit ? ' (' + unit.trim() + ')' : ''), mapping.low, min, max, 'Destination value at 0%.', value => patch({ low: value }))}
        ${numberField('High' + (unit ? ' (' + unit.trim() + ')' : ''), mapping.high, min, max, 'Destination value at 100%.', value => patch({ high: value }))}
      </div>
        <div class="actions">
          <button type="button" aria-pressed=${muted} @click=${() => patch({ muted: !muted })}>Mute mapping</button>
          <button type="button" @click=${() => void this.showBrowse(key)}>Change destination</button>
          <button type="button" @click=${() => this.removeMapping(key)}>Remove mapping</button>
        </div>
    </section>`,
    )
  }

  protected override render() {
    if (!this.project) return nothing
    if (this.visit !== this.project.scene) {
      this.visit = this.project.scene
      this.visitNumber++
      this.cancelMapping?.()
      this.selected = ''
      this.step = 0
      this.browse = undefined
      this.warning = ''
    }
    const program = this.program
    const { mappings } = program
    const targetList = this.browse || mappings.length ? this.destinations() : []
    const targets = new Map(targetList.map(destination => [destination.key, destination]))
    const selected = mappings.find(mapping => mapping.key === this.selected) ?? mappings[0]
    const full = mappings.length >= px19MappingLimit
    if (!selected) this.liveMapping = undefined
    return html`<article style=${plateStyle} aria-label="PX19 parameter sequencer">
      <header>
        <div class="title"><h2>PX19</h2><span>Parameter sequencer</span></div>
        <div class="actions">
          <button type="button" aria-pressed=${!program.on} @click=${() =>
            this.edit(() => this.setProgram({ ...this.program, on: !program.on }))}>Bypass PX19</button>
          <button type="button" ?disabled=${full && !this.browse?.replace && !this.cancelMapping} aria-pressed=${!!this.cancelMapping} @click=${(
            event: MouseEvent,
          ) =>
            this.learn(
              event.currentTarget as HTMLButtonElement,
            )}>${this.cancelMapping ? 'Cancel mapping' : 'Map'}</button>
          <button class="add" type="button" ?disabled=${full} @click=${() => void this.showBrowse()}>Browse destinations</button>
        </div>
      </header>
      ${this.warning ? html`<p class="message" role="alert">${this.warning}</p>` : nothing}
      ${this.cancelMapping ? html`<p class="message" role="status">Click the dial you want PX19 to control.</p>` : nothing}
      ${this.browse ? this.destinationList(this.browse, program, targetList) : nothing}
      ${
        selected
          ? html`<div class="body">
          <section class="mappings" aria-label="Parameter mappings">
            <h3>Mappings</h3>
            <div class="list">${repeat(
              mappings,
              mapping => mapping.key,
              mapping => {
                const target = targets.get(mapping.key)
                const label = target?.label ?? targetLabel(this.project.settings, mapping.key as Parameter)
                return html`<button type="button" aria-pressed=${selected === mapping} @click=${() => this.select(mapping.key)}>
                <strong>${label}</strong>
                <small>${target ? (mapping.muted ? 'Muted · ' + mappingDetail(mapping) : mappingDetail(mapping)) : 'Destination unavailable'}</small>
              </button>`
              },
            )}</div>
          </section>
          ${this.editor(program, selected, targets.get(selected.key))}
        </div>`
          : this.browse || this.cancelMapping
            ? nothing
            : html`<p class="message">Choose a destination to start a parameter sequence.</p>`
      }
    </article>`
  }
}

customElements.define('music-px19', MusicPx19)
