import { stops, zoneLabels, zones, type Stop, type Zone } from '../sim/zones'
import { areas, measure, sources, type Area, type Source } from '../sim/eyedropper'
import { ProbeAim, pinOffset, placeProbe } from './probe-aim'
import './probe-loupe'
import type { ColorPick, ProbeTransfer } from './color-console'
import probeStyles from './styles/probe.css'
import { foundation } from './foundation'
import './color'
import './performance-pad'
import { mixKey, mixerBuses, type Bus } from '../sim/mixer'
import { LitElement, html, nothing } from 'lit'
import type { Reading } from '../gpu/probe'
import type { Settings } from '../sim/settings'
import { focusPatch } from '../sim/close-focus'
import { emit } from './fields'
import { icon } from './icons'

const sourceHelp = {
  Display: 'Final canvas after lens, film and display effects. HEX clips highlights at white.',
  Scene: 'Active scene before lens and film. HDR colors are scaled together to preserve their hue.',
}
const areaName = (n: Area) => n === 1 ? 'Point' : n + ' × ' + n
const areaHelp = 'Sample one pixel or average a square in linear light. Pixels beyond the image are left out.'

export class SceneProbe extends LitElement {
  static override properties = {
    reading: { attribute: false },
    pinned: { type: Boolean },
    sampling: { type: Boolean },
    dosing: { type: Boolean },
    compact: { type: Boolean },
    destination: {},
    source: { state: true },
    area: { state: true },
    mark: { state: true },
    zone: { state: true },
    stop: { state: true },
    settings: { attribute: false },
    listen: { attribute: false },
    playing: { type: Boolean },
    paused: { type: Boolean },
  }
  declare reading: Reading | undefined
  declare pinned: boolean
  declare sampling: boolean
  declare dosing: boolean
  declare compact: boolean
  declare destination: string
  declare source: Source
  declare area: Area
  declare private mark: number
  declare private zone: Zone | ''
  declare stop: Stop
  declare settings: Settings
  declare listen: (bus: Bus) => (() => void) | undefined
  declare playing: boolean
  declare paused: boolean
  static override styles = [...foundation, probeStyles]
  private readonly aim = new ProbeAim()
  private above = false
  private returning = false

  constructor() {
    super()
    this.source = 'Display'
    this.area = 1
    this.stop = 3
    this.mark = -1
    this.zone = ''
  }
  override connectedCallback() {
    super.connectedCallback()
    window.addEventListener('resize', this.place)
    this.place()
  }
  override disconnectedCallback() {
    window.removeEventListener('resize', this.place)
    super.disconnectedCallback()
  }
  protected override shouldUpdate(changed: Map<PropertyKey, unknown>) {
    // The main UI can publish live settings at 30 Hz. Hover only needs
    // the sampled pixels and choices, never the mixer and inspector.
    return this.pinned || ['pinned', 'reading', 'area', 'source', 'sampling', 'dosing', 'compact', 'destination'].some(k => changed.has(k))
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if (changed.has('pinned') && this.pinned && this.reading) {
      this.mark = -1
      this.zone = this.reading.from ? '' : this.reading.zone ?? 'Sheet'
    }
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    if (changed.has('compact') || changed.has('sampling') || changed.has('pinned')) this.place()
    if (this.returning && changed.has('reading') && this.reading) {
      this.removeAttribute('away')
      this.returning = false
    }
    if (changed.has('pinned') && this.pinned) {
      const focused = (this.getRootNode() as Document | ShadowRoot).activeElement
      if (focused instanceof HTMLCanvasElement || this.aim.keyboard) {
        this.renderRoot.querySelector<HTMLElement>('header button')?.focus({ preventScroll: true })
      }
    }
  }
  private place = () => {
    // GPU callbacks only update the values. Move the fixed-size box and
    // drag marks directly on input, without rerendering a Lit template.
    const p = this.aim.point
    if (this.pinned && this.reading) {
      this.style.setProperty('--pin-x', pinOffset(this.reading, innerWidth) + 'px')
    }
    const reserve = this.compact || this.sampling ? 82 : 0
    const height = Math.max(innerHeight - reserve, 1)
    const top = this.hasAttribute('lower') ? 0 : reserve
    const yInView = Math.min(1, Math.max(0, (p.y * innerHeight - top) / height))
    const box = placeProbe({ x: p.x, y: yInView }, { width: innerWidth, height }, this.above)
    this.above = box.above
    const x = p.x * innerWidth, y = p.y * innerHeight
    this.style.setProperty('--probe-x', box.left + 'px')
    this.style.setProperty('--probe-y', box.top + top + 'px')
    this.style.setProperty('--aim-x', x + 'px')
    this.style.setProperty('--aim-y', y + 'px')
    this.toggleAttribute('keys', this.aim.keyboard)
    this.toggleAttribute('line', !!p.from)
    if (p.from) {
      const ax = p.from.x * innerWidth, ay = p.from.y * innerHeight
      this.style.setProperty('--start-x', ax + 'px')
      this.style.setProperty('--start-y', ay + 'px')
      this.style.setProperty('--length', Math.hypot(x - ax, y - ay) + 'px')
      this.style.setProperty('--angle', Math.atan2(y - ay, x - ax) + 'rad')
    }
  }
  reset() {
    this.removeAttribute('away')
    this.returning = false
    const point = this.aim.reset()
    this.place()
    return point
  }
  pointer(e: PointerEvent) {
    if (this.pinned && !this.returning && e.type !== 'pointerdown') return
    const point = this.aim.pointer(e)
    if (point === undefined) return
    // Keep the loupe mounted across panels but wait for a fresh reading.
    // Never flash the previous pixel at the new cursor location.
    if (!point || this.pinned) this.setAttribute('away', '')
    this.returning = !!point && this.hasAttribute('away')
    if (point) this.place()
    emit(this, 'inspect-point', point ?? undefined)
  }
  private adjust(e: KeyboardEvent) {
    const key = e.key
    if (key === '=' || key === '+' || key === '-') {
      this.area = areas[Math.max(0, Math.min(areas.length - 1, areas.indexOf(this.area) + (key === '-' ? -1 : 1)))]!
    } else if (key.toLowerCase() === 'z') {
      if (!e.repeat) this.source = this.source === 'Display' ? 'Scene' : 'Display'
    } else return false
    return true
  }
  private pinKey(e: KeyboardEvent) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    // Leave typing, select menus and fine adjustments in the tint editor alone.
    if (!(e.composedPath()[0] instanceof HTMLButtonElement) || !this.adjust(e)) return
    e.preventDefault()
    e.stopPropagation()
  }
  key(e: KeyboardEvent, canvas: HTMLCanvasElement) {
    if (this.pinned || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return
    const key = e.key
    if (!this.adjust(e)) {
      if (key === 'Enter' && e.repeat) return
      const grid = this.reading?.image?.[this.source][0] ?? canvas
      const point = this.aim.key(key, e.shiftKey, grid)
      if (!point) return
      this.returning = this.hasAttribute('away')
      this.place()
      emit(this, 'inspect-point', point)
    }
    if (!this.returning && this.hasAttribute('away')) {
      this.aim.keyboard = true
      this.returning = true
      this.place()
      emit(this, 'inspect-point', this.aim.point)
    }
    e.preventDefault()
    e.stopPropagation()
  }
  private selection(p: Reading) {
    const tiles = p.image?.[this.source]
    const index = this.pinned && this.mark >= 0 ? this.mark : (tiles?.length ?? 1) - 1
    const tile = tiles?.[index]
    const measurements = tiles?.map((t) => measure(t, this.area))
    const sample = measurements?.[index]
    const ramp = measurements && measurements.length > 1 ? measurements.map((m) => m.hex) : undefined
    return { index, tile, sample, ramp, hex: sample?.hex ?? p.hex }
  }
  transfer(p: Reading, target: ColorPick): ProbeTransfer {
    const { hex, ramp } = this.selection(p)
    return { hex, target, ...(ramp ? { ramp } : {}) }
  }
  private monitor(id: NonNullable<Reading['audio']>) {
    const s = this.settings
    const channel = mixerBuses.find((strip) => strip.id === id)!
    const muted = s[mixKey(id, 'Mute')] >= 0.5
    const silent = !channel.sources.some((key) => s[key] > 0)
    const closed = s[mixKey(id, 'Room')] <= -60 && s[mixKey(id, 'Dry')] <= -60
    const hint =
      'Hear the ' +
      channel.name +
      ' channel, including its effects. Other channels fade back in when you release. The mixer keeps your mutes and solos.'
    const cause = muted ? 'muted' : silent ? 'sources at zero' : closed ? 'level and send closed' : ''
    return html`<div class="listen">
      ${
        cause
          ? html`<span>${channel.name} · ${cause}</span>`
          : this.paused
            ? html`<span>Resume to hear ${channel.name}</span>`
            : !this.playing
              ? html`<button type="button" aria-description="Enable the scene soundtrack so you can listen to ${channel.name} in isolation."
          @click=${() => emit(this, 'start-sound', null)}>${icon('sound', 15)} Enable sound</button>`
              : html`<performance-pad momentary .label=${'Hold to hear ' + channel.name} .hint=${hint} .preview=${() => this.listen(id)}></performance-pad>`
      }
      <button type="button" aria-label="Open ${channel.name} in Mixer" aria-description="Edit this channel in the Mixer."
        @click=${() => emit(this, 'open-mixer', silent ? channel.sources[0] : mixKey(id, muted ? 'Mute' : 'Dry'))}>Mixer</button>
    </div>`
  }
  private choices() {
    return html`<div class="choices" role="group" aria-label="Sample source and area">
      ${sources.map((name) => html`<button type="button" aria-pressed=${this.source === name}
          data-tip=${sourceHelp[name]} aria-description=${sourceHelp[name]}
          @click=${() => {
            this.source = name
            if (!this.pinned) emit(this, 'aim-focus', null)
          }}>${name}</button>`)}
      <select aria-label="Sample area" aria-description=${areaHelp} data-tip=${areaHelp}
        @change=${(e: Event) => {
          this.area = Number((e.currentTarget as HTMLSelectElement).value) as Area
          if (!this.pinned) emit(this, 'aim-focus', null)
        }}>
        ${areas.map((n) => html`<option value=${n} ?selected=${this.area === n}>${areaName(n)}</option>`)}
      </select>
    </div>`
  }
  private closeButton(onPin = false) {
    const label = this.dosing ? 'Cancel dye pick' : this.sampling ? 'Cancel color pick' : 'Close probe'
    const hint = this.dosing ? 'Keep the existing dye source and pigments.' : this.sampling ? 'Return to Color and keep the previous sample.' : 'Leave the probe and restore the workspace.'
    return html`<button type="button" aria-label=${label}
      aria-keyshortcuts=${onPin ? nothing : 'Escape'} aria-description=${hint} data-tip=${hint}
      @click=${() => emit(this, 'cancel-pick', null)}>${icon('close', 15)}${onPin ? nothing : this.compact ? 'Close' : 'Esc'}</button>`
  }
  private toolbar() {
    return html`<div class="glass tools">
      ${this.choices()}
      <button type="button" aria-label="Move sampling controls" data-tip="Move these controls to the opposite edge."
        @click=${() => {
          this.toggleAttribute('lower')
          this.place()
          emit(this, 'aim-focus', null)
        }}>${icon('up', 16)}${icon('down', 16)}</button>
      ${this.closeButton()}
      <small>${this.sampling ? this.destination : 'Tap to pin · Hold to inspect · Drag for a ramp'}</small>
    </div>`
  }
  private transfers(hex: string, ramp: string[] | undefined, index: number) {
    const send = (transfer: ProbeTransfer) => emit(this, 'send-color', transfer)
    const zone = this.zone
    const destination = zone ? zoneLabels[zone] + ' only' : 'the current palette sends'
    const replace = `Replace the palette with ${ramp ? 'five colors' : hex} and use it on ${destination}. ` +
      (zone ? 'This sets the other six palette sends to zero. ' : '') + 'Undo in Color.'
    return html`<div class="transfers">
      ${ramp ? html`<div class="ramp" role="group" aria-label="Sampled ramp" style=${this.gradient(ramp)}>
        ${ramp.map((color, i) => html`<button type="button" aria-pressed=${i === index}
          aria-label=${'Sample ' + (i + 1) + ' · ' + color}
          aria-description="Inspect this mark and use it for a tint, stop or EQ band. The surface reading stays at the release point."
          @click=${() => this.mark = i}><i style=${'background:' + color}></i>${i + 1}</button>`)}
      </div>` : nothing}
      <div class="row">
        <button type="button" aria-description="Center the selected Color EQ band on this sample. Gray samples open Neutrals."
          @click=${() => send({ hex, target: 'band' })}>Send to Color EQ</button>
        <select aria-label="Palette stop" aria-description="Choose one stop. Its existing position stays in place."
          @change=${(e: Event) => this.stop = Number((e.currentTarget as HTMLSelectElement).value) as Stop}>
          ${stops.map((id) => html`<option value=${id} ?selected=${id === this.stop}>Stop ${id}</option>`)}
        </select>
        <button type="button" aria-label=${'Set stop ' + this.stop} aria-description="Set the stop and restore it if omitted."
          @click=${() => send({ hex, target: 'stop', stop: this.stop })}>Set</button>
      </div>
      <div class="row">
        <select aria-label="Palette destination" aria-description="Choose the only material that will receive the new palette."
          @change=${(e: Event) => this.zone = (e.currentTarget as HTMLSelectElement).value as Zone | ''}>
          ${ramp ? html`<option value="" ?selected=${!zone}>Keep sends</option>` : nothing}
          ${zones.map((id) => html`<option value=${id} ?selected=${id === zone}>${zoneLabels[id]}</option>`)}
        </select>
        <button type="button" aria-description=${replace} data-tip=${replace}
          @click=${() => send({
            hex, target: zone ? 'zone' : 'stop', ...(zone ? { zone } : {}), ...(ramp ? { ramp } : {}),
          })}>${ramp ? 'Use ramp' : 'Tint zone'}</button>
      </div>
      <small>${zone ? 'Only this zone gets the new palette.' : 'Replaces palette and keeps sends.'} Undo in Color.</small>
    </div>`
  }
  private gradient(colors: readonly string[]) {
    return 'background:linear-gradient(90deg in srgb-linear,' + colors.join(',') + ')'
  }
  private materials(p: Reading) {
    const weights = p.materials ?? (p.zone ? [{ zone: p.zone, amount: 0 }] : [])
    if (!weights.length) return nothing
    return html`<div class="materials" role="group" aria-label="Effect coverage">
      ${weights.slice(0, 2).map(({ zone, amount }) => html`<button class="focus"
        type="button" data-tip=${p.materials ? 'Edit this material in Color. Coverage is measured before screen effects.' :
          'Edit the estimated surface in Color. Transparent layers may reveal the object behind them.'}
        @click=${() => emit(this, 'edit-zones', 'zone' + zone + 'Blend')}>
        ${icon('layers', 14)} ${p.materials ? zoneLabels[zone] + ' · ' + Math.round(amount * 100) + '%' : '≈ ' + zoneLabels[zone]}
      </button>`)}
    </div>`
  }
  protected override render() {
    const p = this.reading
    const toolbar = this.sampling || this.compact ? this.toolbar() : nothing
    const track = (current?: number, ramp?: readonly string[]) => html`<div class="track" aria-hidden="true">
      ${stops.map((_, i) => html`<i class=${current === i ? 'selected' : ''}
        style=${ramp ? 'background:' + ramp[i] : ''}></i>`)}
    </div>`
    if (!p) return html`${toolbar}${track()}`
    const { hex, tile, sample, ramp, index } = this.selection(p)
    const loupe = tile ? html`<probe-loupe .tile=${tile} .area=${this.area}></probe-loupe>` : nothing
    const pixel = tile ? `${tile.x}, ${tile.y} px` : p.position
    const hdr = sample && sample.peak > 1 ? ' · ' + +sample.peak.toFixed(2) + '× HDR' : ''
    const color = html`<div class="reading">
      <i style=${'background:' + hex}></i><b>${hex}</b>
      <span>${this.pinned && sample ? sample.count + ' px' : areaName(this.area)}</span>
    </div>`
    if (this.pinned && this.settings) {
      return html`${track(index, ramp)}<div class="marker" aria-hidden="true" style="left:${100 * p.x}%;top:${100 * p.y}%"></div>
        <section
          class=${'glass pinned' + (p.y > 0.5 ? ' upper' : '')}
          style="--room:${100 * Math.max(p.y, 1 - p.y)}dvh"
          aria-label="Pinned scene probe" @keydown=${this.pinKey}
        >
          <header>
            <h2>${icon('probe', 17)}<span>${ramp ? 'Sampled ramp' : p.label}</span></h2>
            <button type="button" aria-description="Return to the live probe. Press Escape again to close."
              @click=${() => emit(this, 'unpin', null)}>Unpin</button>
            ${this.closeButton(true)}
          </header>
          <article>
            ${this.choices()}
            <div class="sample" role="status">${loupe}
              <div>${color}
                <small>${pixel}${hdr}</small>
                ${sample ? html`<small data-tip="Linear RGB in multiples of reference white, before conversion to HEX.">
                  RGB · ${sample.rgb.map((v) => +v.toFixed(3)).join(' ')}
                </small>` : nothing}
              </div>
            </div>
            ${this.transfers(hex, ramp, index)}
            <div class="detail">
              ${ramp ? html`<strong>End · ${p.label}</strong> · ${p.detail}` : html`<strong>${p.detail}</strong>`}<br/>${p.position}
            </div>
            ${this.materials(p)}
            ${p.dye && !this.settings.dyeHold ? html`<button class="focus" type="button"
              aria-description="Move the source here and release a pulse. If dye is off, start in Manual. Adjust the feed in Fluid."
              @click=${() => emit(this, 'pick-dye', p.dye)}>Drop dye here</button>` : nothing}
            ${
              p.focalPlane === undefined
                ? nothing
                : html`<button
                    class="focus"
                    type="button"
                    aria-description="Set focus to the probed surface and stop the focus pull. Transparent layers use an estimate."
                    @click=${() => emit(this, 'tune', focusPatch(this.settings, p.focalPlane!))}
                  >
                    Focus here · ${p.focalPlane.toFixed(2)} m
                  </button>`
            }
            ${
              p.closeup
                ? html`<button class="focus" type="button"
              aria-description="Place a 100 mm lens at one eighth life size on the selected surface. Adjust Lens & bokeh to refine. Transparent surfaces use estimated depth."
              @click=${() => {
                emit(this, 'tune', p.closeup)
                emit(this, 'unpin', null)
              }}>Macro here · 1∶8</button>`
                : nothing
            }
            ${p.audio ? this.monitor(p.audio) : nothing}
            <color-studio .settings=${this.settings} .sample=${{ ...p, hex }} .ramp=${ramp}></color-studio>
          </article>
        </section>`
    }
    const action = this.sampling ? 'use' : 'pin'
    const hint = this.aim.keyboard ? 'Enter · ⇧ Enter ramp' :
      this.aim.touching ? 'Slide · Lift to ' + action : 'Click to ' + action + ' · Drag ramp'
    return html`${toolbar}${track()}<div class="marker aim" aria-hidden="true"></div>
    <section class="moving" aria-label="Scene probe" aria-live=${this.aim.keyboard ? 'polite' : 'off'}>
      ${loupe}
      <div class="values">
        ${color}
        <strong>${p.label}</strong>
        <span class="subject">${p.detail}</span>
        <small>${this.source} · ${pixel}${hdr}</small>
        ${ramp ? html`<div class="preview" style=${this.gradient(ramp)}></div>` :
          html`<span>${hint}</span>`}
      </div>
    </section>`
  }
}
customElements.define('scene-probe', SceneProbe)
