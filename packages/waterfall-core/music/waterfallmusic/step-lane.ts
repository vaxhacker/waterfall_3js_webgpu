import { css, html, LitElement, nothing, type PropertyValues } from 'lit'

function different(a: readonly number[], b?: readonly number[]) {
  return !b || a.length !== b.length || a.some((v, i) => v !== b[i])
}

type LaneEdit = { values: readonly number[]; commit: (values: number[]) => void }

/** One stroke edits a row of quantized values. The owner supplies a new
 * snapshot after commit. Playback moves independently of the selected step. */
export class StepLane extends LitElement {
  static override properties = {
    label: {},
    matrix: { type: Boolean, reflect: true },
    values: { attribute: false, hasChanged: different },
    waveform: { attribute: false },
    marker: { attribute: false },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    position: { type: Number },
    format: { attribute: false },
    beginEdit: { attribute: false, hasChanged: () => false },
    commit: { attribute: false, hasChanged: () => false },
    owner: { attribute: false },
    rolling: { type: Boolean },
    selected: { state: true },
  }
  declare label: string
  declare matrix: boolean
  declare values: readonly number[]
  declare waveform: Float32Array | undefined
  /** An optional 16 by 16 glyph on the active cell, including its spoken label. */
  declare marker:
    | ((value: number, column: number) => { label: string; path: string; color: string })
    | undefined
  declare min: number
  declare max: number
  declare step: number
  declare position: number
  declare format: (value: number) => string
  /** A key or stroke may start before the host has redrawn the previous edit. */
  declare beginEdit?: () => LaneEdit
  declare commit: LaneEdit['commit']
  /** Changing the owner ends a stroke even when two patterns look alike. */
  declare owner: unknown
  declare rolling: boolean
  declare private selected: number
  private stroke: { id: number; last: number; row: number[]; edit: LaneEdit } | undefined

  constructor() {
    super()
    this.matrix = false
    this.values = []
    this.label = ''
    this.min = this.selected = 0
    this.step = 1
    this.max = 100
    this.position = -1
    this.format = String
  }

  protected override willUpdate(changes: PropertyValues) {
    // Ignore a moving playhead and fresh copies of the same row.
    // In a rolling lane the owner includes the saved row. An automatic
    // redraw can arrive mid-stroke without changing the user's edit.
    const replaced =
      changes.has('values') && (!this.rolling || this.stroke?.row.length !== this.values.length)
    if (replaced || ['label', 'min', 'max', 'step', 'owner', 'rolling'].some(key => changes.has(key))) {
      this.stroke = undefined
      if (this.selected >= this.values.length) this.selected = 0
    }
  }

  override disconnectedCallback() {
    this.stroke = undefined
    super.disconnectedCallback()
  }

  private snap(value: number) {
    const whole = Math.round((value - this.min) / this.step)
    return Math.min(this.max, Math.max(this.min, Number((this.min + whole * this.step).toPrecision(12))))
  }

  private setValue(edit: LaneEdit, value: number) {
    const row = [...edit.values]
    const next = this.snap(value)
    if (!this.isConnected || this.stroke || next === row[this.selected]) return
    row[this.selected] = next
    edit.commit(row)
  }

  private adjust(delta: number) {
    const edit = this.beginEdit?.() ?? this
    const value = edit.values[this.selected]
    if (value !== undefined) this.setValue(edit, value + delta)
  }

  private select(by: number, focus = false) {
    if (this.stroke) return
    const count = this.values.length
    this.selected = (this.selected + by + count) % count
    if (focus) this.renderRoot.querySelectorAll<HTMLElement>('[role=slider]')[this.selected]?.focus()
  }

  private key(e: KeyboardEvent) {
    if (e.defaultPrevented || e.isComposing || e.altKey || e.metaKey || e.ctrlKey) return
    const jump = (e.shiftKey || e.key.startsWith('Page') ? 10 : 1) * this.step
    const edit = this.beginEdit?.() ?? this
    const value = edit.values[this.selected]
    if (value === undefined) return
    if (e.key === 'ArrowLeft') this.select(-1, true)
    else if (e.key === 'ArrowRight') this.select(1, true)
    else if (e.key === 'ArrowUp' || e.key === 'PageUp') this.setValue(edit, value + jump)
    else if (e.key === 'ArrowDown' || e.key === 'PageDown') this.setValue(edit, value - jump)
    else if (e.key === 'Home') this.setValue(edit, this.min)
    else if (e.key === 'End') this.setValue(edit, this.max)
    else if (e.key === 'Escape' && this.stroke) {
      this.stroke = undefined
      this.requestUpdate()
    } else return
    e.preventDefault()
    e.stopPropagation()
  }

  private paint(e: PointerEvent) {
    const start = e.type === 'pointerdown'
    if (start ? this.stroke || e.button !== 0 || !e.isPrimary : this.stroke?.id !== e.pointerId) return
    const grid = e.currentTarget as HTMLElement
    const { left, bottom, width, height } = grid.getBoundingClientRect()
    const count = this.values.length
    if (!width || !height || !count) return
    const index = Math.min(count - 1, Math.max(0, Math.floor(((e.clientX - left) * count) / width)))
    if (start) {
      const edit = this.beginEdit?.() ?? { values: this.values, commit: this.commit }
      if (edit.values.length !== count) return
      e.preventDefault()
      grid.setPointerCapture(e.pointerId)
      this.stroke = { id: e.pointerId, last: index, row: [...edit.values], edit }
    }
    const stroke = this.stroke
    if (!stroke) return
    const { last, row } = stroke
    // One equal-height target per choice, including the first and last.
    const y = (bottom - e.clientY) / height
    const value = this.snap(this.min + Math.floor(y * ((this.max - this.min) / this.step + 1)) * this.step)
    // A quick sweep can cross several columns between pointer samples.
    const previous = row[last] ?? value
    const distance = Math.abs(index - last)
    for (let n = 1; n < distance; n++) {
      row[last + n * Math.sign(index - last)] = this.snap(previous + ((value - previous) * n) / distance)
    }
    row[index] = value
    stroke.last = this.selected = index
    if (start || last !== index) (grid.children[index] as HTMLElement).focus({ preventScroll: true })
    this.requestUpdate()
    if (e.type === 'pointerup') {
      this.stroke = undefined
      if (this.isConnected && different(row, stroke.edit.values)) stroke.edit.commit(row)
    }
  }

  private cancel(e: PointerEvent) {
    if (this.stroke?.id !== e.pointerId) return
    this.stroke = undefined
    this.requestUpdate()
  }

  private renderWaveform() {
    const peaks = this.waveform
    if (!peaks?.length) return nothing
    let path = ''
    for (let i = 0; i < peaks.length; i++) {
      const height = Math.round(49 * Math.min(1, Math.abs(peaks[i]!)))
      if (height) path += `M${4 * i + 2} ${50 - height}v${2 * height}`
    }
    return html`<svg class="waveform" aria-hidden="true" viewBox=${'0 0 ' + peaks.length * 4 + ' 100'}
      preserveAspectRatio="none"><path d=${path} stroke="currentColor" stroke-width="3" /></svg>`
  }

  protected override render() {
    const row = this.stroke?.row ?? this.values
    const { label, min, max, step, selected, format } = this
    const value = row[selected]
    if (value === undefined) return nothing
    const levels = (max - min) / step + 1
    const height = (v: number) => ((v - min) / step + 0.5) / levels
    const origin = min < 0 && max > 0 ? height(0) : 0
    return html`<div class="grid" role="group" aria-label=${label} ?data-marked=${!!this.marker}
      style=${`--rows:${levels <= 32 ? levels : 8}`}
      @pointerdown=${this.paint} @pointermove=${this.paint} @pointerup=${this.paint}
      @pointercancel=${this.cancel} @lostpointercapture=${this.cancel} @keydown=${this.key}>
      ${row.map((v, i) => {
        const level = height(v)
        const text = format(v)
        const mark = this.marker?.(v, i)
        const description = mark && mark.label !== text ? `${text} · ${mark.label}` : text
        return html`<div role="slider" tabindex=${i === selected ? 0 : -1} aria-orientation="vertical"
          aria-label=${`${label} step ${i + 1}`} aria-valuetext=${description} aria-valuemin=${min}
          aria-valuemax=${max} aria-valuenow=${v} title=${`${i + 1} · ${description}`}
          ?data-selected=${i === selected} ?data-head=${i === this.position}
          @focus=${() => {
            this.selected = i
          }}>
          <i style=${`bottom:${100 * Math.min(level, origin)}%;height:${100 * Math.abs(level - origin)}%`}></i>
          <b style=${`bottom:${100 * level}%;--cell:${mark?.color ?? 'var(--ink)'}`}>
            ${
              mark
                ? html`<svg class="marker" viewBox="0 0 16 16" preserveAspectRatio="none" aria-hidden="true">
              <path fill="currentColor" d=${mark.path}/></svg>`
                : nothing
            }
          </b>
          <span ?data-long=${text.length > 4} ?data-low=${level < 0.3}>${text}</span>
        </div>`
      })}
      ${this.renderWaveform()}
    </div>
    <div class="readout">
      <button type="button" aria-label="Previous step" @click=${() => this.select(-1)}>‹</button>
      <span>Step ${selected + 1}</span>
      <button type="button" aria-label="Next step" @click=${() => this.select(1)}>›</button>
      <button type="button" aria-label="Decrease value" ?disabled=${value <= min}
        @click=${() => this.adjust(-step)}>−</button>
      <strong>${format(value)}</strong>
      <button type="button" aria-label="Increase value" ?disabled=${value >= max}
        @click=${() => this.adjust(step)}>+</button>
    </div>`
  }

  static override styles = css`
    :host {
      --ink: var(--light, #65e6d2);
      display: block;
      min-width: 0;
      color: #d8edee;
      background: #07171b;
      border: 1px solid #456069;
      border-radius: 6px;
      font: 600 12px/1.2 system-ui, sans-serif;
      font-variant-numeric: tabular-nums;
      container-type: inline-size;
    }
    .grid {
      position: relative;
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(0, 1fr);
      height: clamp(110px, 23cqi, 156px);
      border-radius: 5px 5px 0 0;
      background: linear-gradient(#d9faff1c 1px, transparent 1px) 0 0 / 100% calc(100% / var(--rows));
      touch-action: none;
      user-select: none;
      cursor: crosshair;
      overflow: hidden;
    }
    .waveform {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      color: #cce6ff73;
    }
    [role='slider'] {
      position: relative;
      container-type: inline-size;
      box-shadow: inset 1px 0 #d9faff16;
    }
    [role='slider']:nth-child(4n + 1) { box-shadow: inset 1px 0 #d9faff44; }
    [role='slider']:hover { background: #ffffff0b; }
    [role='slider'][data-selected] { background: #65e6d219; }
    [role='slider']:focus-visible, button:focus-visible {
      outline: 2px solid #ffdb83;
      outline-offset: -2px;
      z-index: 1;
    }
    i, b {
      position: absolute;
      inset-inline: clamp(1px, 7cqi, 5px);
      background: var(--ink);
      pointer-events: none;
    }
    i { opacity: .32; }
    b { height: 4px; border-radius: 2px; transform: translateY(50%); }
    [data-selected] i { opacity: .58; }
    [data-selected] b { background: white; }
    [data-head]::after {
      content: '';
      position: absolute;
      inset: 0;
      border-bottom: 5px solid #ffcb75;
      background: #ffcb751e;
    }
    [role='slider'] span {
      position: absolute;
      inset: auto 0 7px;
      text-align: center;
      white-space: nowrap;
      overflow: hidden;
      color: white;
      text-shadow: 0 1px 3px black, 0 0 4px black;
      pointer-events: none;
    }
    [role='slider'] [data-low] { inset-block: 7px auto; }
    @container (width < 64px) {
      [role='slider'] [data-long] { display: none; }
    }
    @container (width < 32px) {
      [role='slider'] span { display: none; }
    }
    :host([matrix]) .grid { height:var(--lane-height,185px); background:#08151c; gap:2px }
    :host([matrix]) .grid[data-marked] { min-height:calc(var(--rows) * 8px) }
    :host([matrix]) [role='slider'] {
      box-shadow:none;
      background:linear-gradient(to bottom, #1c3540 calc(100% - 2px),transparent 0) 0 0/100% calc(100% / var(--rows));
    }
    :host([matrix]) [role='slider']:nth-child(even){filter:brightness(.87)}
    :host([matrix]) [role='slider']:hover{filter:brightness(1.4)}
    :host([matrix]) [role='slider'] :is(i,span){display:none}
    :host([matrix]) [role='slider'] b {
      inset-inline:0; height:calc(100% / var(--rows) - 2px);background:var(--cell);transform:translateY(50%);
      box-shadow:inset 0 1px #fff7,0 0 10px color-mix(in srgb,var(--ink) 36%,transparent);
    }
    .marker {
      position:absolute;
      inset:0;
      margin:auto;
      width:min(92%,18px);
      height:min(100%,14px);
      color:#071e26;
    }
    .grid[data-marked] .waveform { opacity:.68 }
    :host([matrix]) [role='slider'][data-head] b{background:#fff}
    :host([matrix]) .grid[data-marked] [data-head] b{background:var(--cell);outline:2px solid white;outline-offset:-1px}
    :host([matrix]) .grid[data-marked] [data-head]::after{border:0}
    :host([matrix]) [role='slider'][data-head]::after{border-color:var(--hot,#ffd58e);background:#fff2}
    :host([matrix]) .readout button { width:100%;height:32px }
    :host([matrix]) .readout { grid-template-columns:36px 1fr 36px 36px 1.2fr 36px }
    .readout {
      display: grid;
      grid-template-columns: auto 1fr auto auto 1.2fr auto;
      align-items: center;
      text-align: center;
      border-top: 1px solid #344f55;
      background: #14282e;
      border-radius: 0 0 5px 5px;
      overflow-wrap: anywhere;
    }
    strong { color: var(--ink); }
    button {
      border: 0;
      padding: 0;
      width: clamp(30px, 14cqi, 44px);
      height: 44px;
      color: var(--ink);
      font: 20px system-ui;
      background: transparent;
      cursor: pointer;
      touch-action: manipulation;
    }
    button:enabled:hover { background: #ffffff12; }
    button:disabled { opacity: .35; cursor: default; }
    @media (forced-colors: active) {
      b { background: ButtonText; }
      [data-selected] b { background: Highlight; }
      [data-head]::after { border-color: Highlight; }
    }
  `
}

export function registerStepLane() {
  if (!customElements.get('music-step-lane')) customElements.define('music-step-lane', StepLane)
}
