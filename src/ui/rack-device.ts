import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, LitElement, nothing, type PropertyValues } from 'lit'
import type { MeterId, MeterReader, MeterStage } from '@waterfallsim/studio/scene/mixer'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { Action } from '@waterfallsim/studio/ui/action-menu'
import { emit } from '@waterfallsim/studio/ui/events'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'
import type { NameRequest, ProgramBar } from '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/stereo-meter'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { RouteView } from '@waterfallsim/studio/ui/used-routes'
import routeStyles from './styles/used-routes.css'
import styles from './styles/rack-device.css'
import titlebarStyles from './styles/rack-titlebar.css'

/** What the titlebar says about the presets of its device. */
export interface DeviceProgram {
  readonly name: string
  /** The settings have moved away from this preset. */
  readonly edited: boolean
  /** Finds it in the list. Without one the name does. An `undefined` id is in no list. */
  readonly id?: string | undefined
  /** A message in place of the name. */
  readonly notice?: string | undefined
}
/** One row in the list behind the name. */
export interface DeviceProgramChoice {
  readonly id: string
  readonly name: string
  /** The heading it is listed under. */
  readonly bank?: string | undefined
  /** An optional section within a large bank. */
  readonly family?: string
  /** For patterns, a preview of the attacks and accents in step order. */
  readonly velocities?: readonly number[]
}

function patternPreview(velocities: readonly number[]) {
  const bars = velocities.map((v, i) => v ? `M${i * 4 + 2} 20v-${Math.ceil(v * 19 / 127)}` : '').join('')
  return html`<svg class="levels" aria-hidden="true" viewBox=${'0 0 ' + velocities.length * 4 + ' 21'} width="96" height="21">
    <path d=${'M0 20h' + velocities.length * 4} stroke="currentColor" opacity=".35"/>
    <path d=${bars} stroke="currentColor" stroke-width="3"/>
  </svg>`
}

// The owner builds these on every render. Only a real change draws again.
const plain = { attribute: false, hasChanged: (next: unknown, last: unknown) => JSON.stringify(next) !== JSON.stringify(last) }

/** An instrument stays mounted when folded. Only its owner remembers
 * the view state, independently from power, presets and the signal graph.
 *
 * With `windowed` the bar works like the one of a window. It adds `power-device`,
 * `step-program`, `choose-program`, `program-action` and `break-out` to the
 * events, minimizes with − and removes with ×. */
export class RackDevice extends LitElement {
  static override properties = {
    offset: { type: Number },
    length: { type: Number },
    moveGroup: { attribute: false },
    canMoveTo: { attribute: false },
    heading: {}, track: {}, stage: {}, reader: { attribute: false },
    number: { type: Number },
    folded: { type: Boolean, reflect: true },
    windowed: { type: Boolean, reflect: true },
    brokenOut: { type: Boolean, reflect: true, attribute: 'broken-out' },
    power: { attribute: false },
    removable: { attribute: false },
    program: plain,
    programs: { attribute: false },
    programActions: plain,
  }
  static override styles = [...foundation, styles, routeStyles, titlebarStyles]
  private readonly routeView = new RouteView(this)
  declare offset?: number
  declare length?: number
  /** Offsets restart in each group, even when the rows share a parent. */
  declare moveGroup?: string
  /** A rack can contain fixed items and several kinds of movable devices. */
  declare canMoveTo?: (to: number) => boolean
  declare heading: string
  declare track?: MeterId
  declare stage?: MeterStage
  declare reader?: MeterReader
  declare windowed?: boolean
  /** The device is open in its own window. The same button then brings that to the front.
   * No button without a value. */
  declare brokenOut?: boolean | undefined
  /** No button without a value. */
  declare power?: boolean | undefined
  /** `false` leaves out the ×, for a device that has to stay. */
  declare removable?: boolean | undefined
  /** No preset controls without a value. */
  declare program?: DeviceProgram | undefined
  declare programs?: readonly DeviceProgramChoice[] | undefined
  /** Rows for the menu beside the preset, such as Save and Rename. */
  declare programActions?: readonly Action[] | undefined
  private choices: readonly FaceChoice[] = []

  private drag?: {
    pointer: number; origin: number; y: number
    /** Set when they stand in more than one column. */
    across?: { origin: number; x: number }
    pane: Element | undefined; target?: RackDevice | undefined; frame?: number
    stopKeys: () => void
  }

  /** The devices it can trade places with. A list can hold more than one kind,
   * told apart by `data-group` and `moveGroup`. */
  private rows() {
    return Array.from(this.parentElement!.querySelectorAll<RackDevice>(':scope > rack-device'))
      .filter(row => row.dataset.group === this.dataset.group && row.moveGroup === this.moveGroup)
  }
  /** What scrolls when the pointer nears its edge. */
  private pane() {
    let pane: Element | undefined = this.assignedSlot ?? this.parentElement ?? undefined
    while (pane && (pane.scrollHeight <= pane.clientHeight || !/auto|scroll/.test(getComputedStyle(pane).overflowY))) {
      const root = pane.getRootNode()
      pane = pane.assignedSlot ?? pane.parentElement ?? (root instanceof ShadowRoot ? root.host : undefined)
    }
    return pane
  }
  private moveSlot(start: number, step: 1 | -1) {
    for (let i = start; i >= 0 && i < (this.length ?? 0); i += step) {
      if (i === this.offset || this.canMoveTo?.(i) !== false) return i
    }
    return this.offset ?? 0
  }
  private shift(to: number) {
    if (this.offset === undefined || to === this.offset || to < 0 || to >= (this.length ?? 0)) return
    if (this.canMoveTo?.(to) === false) return
    const focus = this.renderRoot.querySelector<HTMLElement>(':focus')
    emit(this, 'move-device', to)
    // Keyed Lit rows may have been detached and reconnected by the move.
    requestAnimationFrame(() => {
      if (!this.isConnected) return
      focus?.focus({ preventScroll: true })
      this.renderRoot.querySelector('header')?.scrollIntoView({ block: 'nearest' })
    })
  }
  private begin(e: PointerEvent) {
    if (this.drag || !e.isPrimary || e.button !== 0 || this.offset === undefined || (this.length ?? 0) < 2) return
    const target = e.target as Element
    if (target.closest('button, .program') || (e.pointerType === 'touch' && !target.closest('.grip'))) return
    const pane = this.pane()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const stopKeys = inputDispatcher.register('drag', this.escape)
    this.drag = { pointer: e.pointerId, origin: e.clientY, y: e.clientY, pane, stopKeys }
    const left = (row: HTMLElement) => Math.round(row.getBoundingClientRect().left)
    if (this.rows().some(row => left(row) !== left(this)))
      this.drag.across = { origin: e.clientX, x: e.clientX }
    window.addEventListener('blur', this.cancel)
  }
  private over(e: PointerEvent, final = false) {
    const drag = this.drag
    if (!drag || drag.pointer !== e.pointerId) return
    drag.y = e.clientY
    const { across } = drag
    if (across) across.x = e.clientX
    if (!this.hasAttribute('data-dragging') && Math.abs(drag.y - drag.origin) < 4 &&
      (!across || Math.abs(across.x - across.origin) < 4)) return
    this.setAttribute('data-dragging', '')
    if (final) this.targetAt(drag)
    else if (!drag.frame) this.place()
  }
  private readonly place = () => {
    const drag = this.drag
    if (!drag) return
    delete drag.frame
    this.targetAt(drag)
    const pane = drag.pane
    if (!pane) return
    const { top, bottom } = pane.getBoundingClientRect()
    const step = Math.min(0, drag.y - top - 38) || Math.max(0, drag.y - bottom + 38)
    if (!step) return
    const previous = pane.scrollTop
    pane.scrollTop += Math.sign(step) * Math.min(16, Math.ceil(Math.abs(step) / 2))
    if (pane.scrollTop !== previous) drag.frame = requestAnimationFrame(this.place)
  }
  private targetAt(drag: NonNullable<RackDevice['drag']>) {
    // Snap through the gaps too. A long unfolded unit need only be
    // entered, never traversed to its midpoint.
    let distance = Infinity, next: RackDevice | undefined
    for (const row of this.rows()) {
      if (row.offset === undefined || (row !== this && this.canMoveTo?.(row.offset) === false)) continue
      const { top, bottom, left, right } = row.getBoundingClientRect()
      const x = drag.across?.x ?? left
      const d = Math.hypot(Math.max(left - x, x - right, 0), Math.max(top - drag.y, drag.y - bottom, 0))
      if (d < distance) {
        distance = d
        next = row
      }
    }
    if (next !== drag.target) {
      drag.target?.removeAttribute('data-placement')
      drag.target = next
      if (next && next !== this && this.offset !== undefined)
        next.setAttribute('data-placement', next.offset! < this.offset ? 'before' : 'after')
      // Another column scrolls by itself.
      if (next && drag.across) drag.pane = next.pane()
    }
  }
  private readonly escape = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return
    e.preventDefault()
    e.stopPropagation()
    this.cancel()
  }
  private readonly cancel = () => {
    if (!this.drag) return
    const { target, frame, pointer, stopKeys } = this.drag
    delete this.drag
    if (frame) cancelAnimationFrame(frame)
    target?.removeAttribute('data-placement')
    this.removeAttribute('data-dragging')
    const header = this.renderRoot.querySelector('header')
    if (header?.hasPointerCapture(pointer)) header.releasePointerCapture(pointer)
    stopKeys()
    window.removeEventListener('blur', this.cancel)
  }
  private end(e: PointerEvent) {
    if (!this.drag || e.pointerId !== this.drag.pointer) return
    // A scroll frame may still be queued, or the browser may have
    // coalesced the final pointer move into the release itself.
    if (e.type === 'pointerup') this.over(e, true)
    const { target } = this.drag
    this.cancel()
    // Another editor can move or remove a row while the pointer is down.
    if (e.type === 'pointerup' && target?.offset !== undefined && this.rows().includes(target))
      this.shift(target.offset)
  }
  override disconnectedCallback() {
    this.cancel()
    super.disconnectedCallback()
  }
  private step(direction: 'up' | 'down') {
    const by = direction === 'up' ? -1 : 1
    const to = this.moveSlot((this.offset ?? 0) + by, by)
    const name = `Move ${this.heading} ${direction}`
    return html`<button class="step" type="button" title=${name} aria-label=${name}
      aria-disabled=${to === this.offset} @click=${() => this.shift(to)}>${icon(direction, 17)}</button>`
  }
  declare number: number
  declare folded: boolean

  reveal(block: ScrollLogicalPosition = 'nearest') {
    this.scrollIntoView({ block, inline: 'nearest', behavior: 'instant' })
    this.renderRoot.querySelector<HTMLButtonElement>('[aria-controls=face]')?.focus({ preventScroll: true })
  }

  /** Asks for a preset name in the bar. Resolves to nothing if it is given up. */
  async askProgram(request: NameRequest) {
    await this.updateComplete
    return this.renderRoot.querySelector<ProgramBar>('program-bar')?.ask(request)
  }

  private toggle() {
    emit(this, 'fold-device', !this.folded)
  }
  // The second press of a double-click must not undo the first, nor reach the device that slid into its place.
  private readonly foldOnce = (event: MouseEvent) => {
    if (event.detail <= 1) this.toggle()
  }
  private readonly foldBar = (event: MouseEvent) => {
    if (!(event.target as Element).closest('button, .program')) this.toggle()
  }
  private readonly nudge = (e: KeyboardEvent) => {
    const i = this.offset ?? 0
    let to: number
    switch (e.key) {
      case 'ArrowUp': to = this.moveSlot(i - 1, -1); break
      case 'ArrowDown': to = this.moveSlot(i + 1, 1); break
      case 'Home': to = this.moveSlot(0, 1); break
      case 'End': to = this.moveSlot((this.length ?? 1) - 1, -1); break
      default: return
    }
    e.preventDefault()
    e.stopPropagation()
    this.shift(to)
  }

  protected override willUpdate(changed: PropertyValues<this>) {
    if (!changed.has('programs') && (this.programs || !changed.has('program'))) return
    const programs: readonly DeviceProgramChoice[] = this.programs ??
      (this.program ? [{ id: this.program.name, name: this.program.name }] : [])
    const sections = programs.some(p => p.family)
    this.choices = programs.map(({ id, name, bank, family, velocities }, i) => {
      const group = family ?? bank
      const previous = programs[i - 1]
      const jump = sections && group && group !== (previous?.family ?? previous?.bank)
      const prefix = family && family + ' · '
      return {
        id, label: name, ...(group && { group }), ...(jump && { jump: group }),
        ...(prefix && name.startsWith(prefix) && { shortLabel: name.slice(prefix.length) }),
        ...(velocities && { sample: patternPreview(velocities) }),
      }
    })
  }

  private presets(program: DeviceProgram) {
    const { name, edited, notice } = program
    // These come from inside. Outside, only the names of this element count.
    const pass = (event: Event, as: string) => {
      event.stopPropagation()
      emit(this, as, (event as CustomEvent<string>).detail)
    }
    const value = 'id' in program ? program.id : this.choices.find(({ label }) => label === name)?.id
    return html`<program-bar class="program" relative .label=${'Preset of ' + this.heading}
      .value=${value} .placeholder=${name} .options=${this.choices} .note=${edited ? 'edited' : undefined}
      .notice=${notice} .actions=${this.programActions}
      @step-program=${(event: Event) => pass(event, 'step-program')}
      @choose=${(event: Event) => pass(event, 'choose-program')}
      @act=${(event: Event) => pass(event, 'program-action')}></program-bar>`
  }

  private titlebar() {
    const { heading, power, program, brokenOut } = this
    const movable = this.offset !== undefined && (this.length ?? 0) > 1
    return html`<header class="bar" ?data-movable=${movable} ?data-off=${power === false} ?data-program=${!!program}
      @pointerdown=${this.begin} @pointermove=${this.over} @pointerup=${this.end} @pointercancel=${this.end}
      @lostpointercapture=${this.end} @dblclick=${this.foldBar}>
      <div class="lead">
        ${movable ? html`<span class="grip" tabindex="0" role="slider" aria-label=${'Position of ' + heading}
          aria-valuenow=${this.offset! + 1} aria-valuemin=${this.moveSlot(0, 1) + 1} aria-valuemax=${this.length} aria-orientation="vertical"
          aria-description="Drag to reorder, or use the up and down keys."
          @keydown=${inputDispatcher.focused(this.nudge)}>⠿</span>` : nothing}
        ${power === undefined ? nothing : html`<button type="button" class="power" aria-pressed=${power}
          aria-label=${heading + ' power'}
          aria-description=${power ? 'Bypass this device. Keeps its settings.' : 'Turn this device back on.'}
          @click=${() => emit(this, 'power-device', !power)}>${icon('power', 16)}</button>`}
        ${this.number === undefined ? nothing : html`<span class="number">${String(this.number).padStart(2, '0')}</span>`}
      </div>
      <h3>${heading}</h3>
      <div class="tools">
        ${this.track === undefined ? html`<slot name="status"></slot>` : html`<stereo-meter compact .bus=${this.track}
          .stage=${this.stage} .reader=${this.reader} .label=${heading + ' output'}
          title=${heading + ' output · L/R peak in dBFS'}></stereo-meter>${this.routeView.button(heading)}`}
        ${program ? this.presets(program) : nothing}
      </div>
      <div class="window">
        ${brokenOut === undefined ? nothing : html`<button type="button" class="out" aria-label=${brokenOut ? `Show the ${heading} window` : `Open ${heading} in its own window`}
          @click=${() => emit(this, 'break-out', undefined)}>${icon('open', 16)}</button>`}
        <button type="button" aria-controls="face" aria-expanded=${!this.folded}
          aria-label=${(this.folded ? 'Expand ' : 'Fold ') + heading}
          aria-description=${this.folded ? 'Show the controls again.' : 'Hide the controls and keep the device running.'}
          @click=${this.foldOnce}>${icon(this.folded ? 'down' : 'minus', 17)}</button>
        ${this.removable === false ? nothing : html`<button type="button" aria-label=${'Remove ' + heading}
          aria-description="Take this device off the track."
          @click=${(event: MouseEvent) => { if (event.detail <= 1) emit(this, 'remove-device', heading) }}>${icon('close', 16)}</button>`}
      </div>
    </header>`
  }

  protected override render() {
    if (this.windowed) return html`${this.titlebar()}<div id="face" ?hidden=${this.folded}><slot></slot></div>`
    const point = `${this.heading} output${this.track === 'Master' ? '' : ' before fader'}`
    return html`<header ?data-fixed=${this.offset === undefined} ?data-movable=${(this.length ?? 0) > 1} @pointerdown=${this.begin} @pointermove=${this.over}
      @pointerup=${this.end} @pointercancel=${this.end} @lostpointercapture=${this.end} @dblclick=${this.foldBar}>
      <button type="button" aria-controls="face" aria-expanded=${!this.folded}
        aria-label=${(this.folded ? 'Expand ' : 'Fold ') + this.heading}
        @click=${this.foldOnce}>
        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
          <path d="m3 5 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7"/>
        </svg>
      </button>
      <span>${String(this.number).padStart(2, '0')}</span>
      <div class="heading">
        <h3>${this.heading}</h3><small class="role">${this.offset === undefined ? 'Fixed' : 'Insert'}</small>
        ${this.track===undefined ?html`<slot name="status"></slot>`:html`<stereo-meter compact .bus=${this.track} .stage=${this.stage} .reader=${this.reader}
          .label=${point} title=${`${point} · L/R peak in dBFS`}></stereo-meter>`}
      </div>
      <div class="tools">${this.track===undefined?nothing:this.routeView.button(this.heading)}${
        this.offset === undefined
          ? nothing
          : html`
        ${
          (this.length ?? 0) > 1
            ? html`${this.step('up')}${this.step('down')}
        <span class="grip" tabindex="0" role="slider"
          aria-label=${'Position of ' + this.heading} aria-valuenow=${this.offset + 1} aria-valuemin=${this.moveSlot(0, 1) + 1}
          aria-valuemax=${this.length} aria-orientation="vertical"
          title="Drag to reorder, or use the up and down keys."
          @keydown=${inputDispatcher.focused(this.nudge)}>⠿</span>`
            : nothing
        }
        <button class="remove" type="button" aria-label=${'Remove ' + this.heading}
          title=${'Remove ' + this.heading + ' from the chain. Keeps its settings.'}
          @click=${() => emit(this, 'remove-device', this.heading)}>−</button>`
      }</div>
    </header>
    <div id="face" ?hidden=${this.folded}><slot></slot></div>`
  }
}
customElements.define('rack-device', RackDevice)
