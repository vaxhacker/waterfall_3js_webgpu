import { stops, zoneLabels } from '../sim/zones'
import { areas, measure, sources, type Area, type Source } from '../sim/eyedropper'
import { ProbeAim, pinOffset, placeProbe } from './probe-aim'
import './probe-loupe'
import type { ColorPick, ProbeTransfer } from './color-console'
import probeStyles from './styles/probe.css'
import { foundation } from './foundation'
import {beginCopy} from './clipboard'
import './material-edit'
import './performance-pad'
import { mixKey, mixerBuses, type Bus } from '../sim/mixer'
import { LitElement, html, nothing } from 'lit'
import type { Reading } from '../gpu/probe'
import type { Settings } from '../sim/settings'
import { emit } from './fields'
import { WindowMotion } from './window-motion'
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
    base: { attribute: false },
    endpoint: {},
    pinned: { type: Boolean },
    folded: { type:Boolean,reflect:true },
    sampling: { type: Boolean },
    dosing: { type: Boolean },
    focusing: {type:Boolean},
    compact: { type: Boolean },
    destination: {},
    source: { state: true },
    area: { state: true },
    mark: { state: true },
    copied: { state: true },
    settings: { attribute: false },
    listen: { attribute: false },
    playing: { type: Boolean },
    paused: { type: Boolean },
  }
  declare reading: Reading | undefined
  declare pinned: boolean
  declare folded: boolean
  private readonly motion = new WindowMotion(this,'.pinned')
  declare base?: Settings
  declare endpoint?: string
  private original?: Settings
  declare sampling: boolean
  declare dosing: boolean
  declare focusing: boolean
  declare compact: boolean
  declare destination: string
  declare source: Source
  declare area: Area
  declare private mark: number
  declare private copied: string
  declare settings: Settings
  declare listen: (bus: Bus) => (() => void) | undefined
  declare playing: boolean
  declare paused: boolean
  static override styles = [...foundation,WindowMotion.styles,probeStyles]
  private readonly aim = new ProbeAim()
  private above = false
  private returning = false

  constructor() {
    super()
    this.source = 'Display'
    this.area = 1
    this.folded=false
    this.mark = -1
    this.copied = ''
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
    return this.pinned || ['pinned', 'reading', 'area', 'source', 'sampling', 'dosing', 'focusing', 'compact', 'destination'].some(k => changed.has(k))
  }
  protected override willUpdate(changed: Map<PropertyKey, unknown>) {
    if(changed.has('pinned')) this.folded=false
    if ((changed.has('pinned') || changed.has('reading') || changed.has('endpoint')) && this.pinned && this.reading) {
      this.original=this.base??this.settings
      this.mark = -1
      this.copied = ''
    }
  }
  protected override updated(changed: Map<PropertyKey, unknown>) {
    if (changed.has('compact') || changed.has('sampling') || changed.has('pinned')) this.place()
    if (this.returning && changed.has('reading') && this.reading) {
      this.removeAttribute('away')
      this.returning = false
    }
    if (this.pinned && this.reading && ['pinned', 'area', 'source', 'mark', 'reading'].some(key => changed.has(key))) {
      this.copied = ''
      const {hex,ramp} = this.selection(this.reading)
      // Keep a sample for an explicit later use in Color. This is a read,
      // never a scene edit or a command to open another window.
      emit(this,'sample-ready',{hex,ramp})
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
    // A lens pick uses just the endpoint, even when a finger slides to refine it.
    if (this.focusing && point?.from) delete point.from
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
    if (this.focusing || !this.adjust(e)) {
      if (key === 'Enter' && e.repeat) return
      const grid = this.reading?.image?.[this.focusing ? 'Scene' : this.source][0] ?? canvas
      const point = this.aim.key(key, e.shiftKey && !(this.focusing && key === 'Enter'), grid)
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
    // Listening is momentary. Starting audio or changing routing belongs in Mixer.
    if(!this.playing||this.paused||!this.listen)return nothing
    const s = this.settings
    const channel = mixerBuses.find((strip) => strip.id === id)!
    const muted = s[mixKey(id, 'Mute')] >= 0.5
    const silent = !channel.sources.some((key) => s[key] > 0)
    const closed = Math.max(s[mixKey(id, 'TapeA')], s[mixKey(id, 'TapeB')]) <= -60 && s[mixKey(id, 'Dry')] <= -60
    const hint =
      'Hear the ' +
      channel.name +
      ' channel, including its effects. Other channels fade back in when you release. The mixer keeps your mutes and solos.'
    if (muted || silent || closed) return nothing
    return html`<performance-pad momentary .label=${'Hold to hear ' + channel.name} .hint=${hint} .preview=${() => this.listen(id)}></performance-pad>`
  }
  private choices() {
    return html`<div class="choices" role="group" aria-label="Sample source and area">
      <select aria-label="Sample source" data-tip=${sourceHelp[this.source]} aria-description=${sourceHelp[this.source]}
        @change=${(e:Event)=>{
          this.source = (e.currentTarget as HTMLSelectElement).value as Source
          if (!this.pinned) emit(this,'aim-focus',null)
        }}>
        ${sources.map(name=>html`<option .selected=${this.source===name}>${name}</option>`)}
      </select>
      <select aria-label="Sample area" aria-description=${areaHelp} data-tip=${areaHelp}
        @change=${(e: Event) => {
          this.area = Number((e.currentTarget as HTMLSelectElement).value) as Area
          if (!this.pinned) emit(this, 'aim-focus', null)
        }}>
        ${areas.map((n) => html`<option value=${n} .selected=${this.area === n}>${areaName(n)}</option>`)}
      </select>
    </div>`
  }
  private closeButton(onPin = false) {
    const label = this.focusing ? 'Cancel lens pick' : this.dosing ? 'Cancel dye pick' : this.sampling ? 'Cancel color pick' : 'Close probe'
    const hint = this.focusing ? 'Return to LENS without changing the shot.' : this.dosing ? 'Keep the existing dye source and pigments.' : this.sampling ? 'Return to Color and keep the previous sample.' : 'Leave the probe and restore the workspace.'
    return html`<button type="button" aria-label=${label}
      aria-keyshortcuts=${onPin ? nothing : 'Escape'} aria-description=${hint} data-tip=${hint}
      @click=${() => emit(this, 'cancel-pick', null)}>${icon('close', 15)}${onPin ? nothing : this.compact ? 'Close' : 'Esc'}</button>`
  }
  private toolbar() {
    return html`<div class="glass tools">
      ${this.focusing ? html`<strong class="choices">${this.destination}</strong>` : this.choices()}
      <button type="button" aria-label="Move sampling controls" data-tip="Move these controls to the opposite edge."
        @click=${() => {
          this.toggleAttribute('lower')
          this.place()
          emit(this, 'aim-focus', null)
        }}>${icon('up', 16)}${icon('down', 16)}</button>
      ${this.closeButton()}
      ${this.focusing ? nothing : html`<small>${this.sampling ? this.destination : 'Tap to pin · Hold to inspect · Drag for a ramp'}</small>`}
    </div>`
  }
  private async copy(value:string, text:string){
    try {
      beginCopy()
      await navigator.clipboard.writeText(value)
      this.copied = text
    } catch {
      this.copied = value
    }
  }
  private sampleTools(hex:string,ramp:string[]|undefined,index:number) {
    return html`<div class="sample-tools">
      <button type="button" aria-description="Copy the sampled color without changing any material."
        @click=${()=>this.copy(hex,'HEX copied')}>Copy HEX</button>
      ${ramp?html`<button type="button" aria-description="Copy five colors and their positions for the Palette editor."
        @click=${()=>this.copy(ramp.map((color,i)=>color+' '+i*25+'%').join(', '),'Ramp copied')}>Copy ramp</button>`:nothing}
      <output>${this.copied}</output>
    </div>
    ${ramp?html`<div class="ramp" role="group" aria-label="Sampled ramp" style=${this.gradient(ramp)}>
        ${ramp.map((color, i) => html`<button type="button" aria-pressed=${i === index}
          aria-label=${'Sample ' + (i + 1) + ' · ' + color}
          aria-description="Read this swatch. The surface stays at the end of the sample."
          @click=${() => this.mark = i}><i style=${'background:' + color}></i>${i + 1}</button>`)}
      </div>`:nothing}`
  }
  private gradient(colors: readonly string[]) {
    return 'background:linear-gradient(90deg in srgb-linear,' + colors.join(',') + ')'
  }
  private materials(p:Reading){
    const weights=p.materials
    if(!weights?.length) return nothing
    return html`<div class="materials" data-tip="Material coverage at the pinned pixel, measured before screen effects.">
      ${weights.slice(0,2).map(({zone,amount})=>zoneLabels[zone]+' '+Math.round(amount*100)+'%').join(' · ')}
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
    if (this.focusing) {
      const tile = p.image?.Scene[0]
      const m = p.focalPlane
      const distance = m === undefined ? 'No surface' : m < 1 ? `${(1000 * m).toFixed(1)} mm` : `${m.toFixed(3)} m`
      const hint = this.aim.keyboard ? 'Arrows aim · Enter picks' : this.aim.touching ? 'Slide · Lift to pick' : 'Click to pick'
      return html`${toolbar}<div class="marker aim" aria-hidden="true"></div>
        <section class="moving" aria-label="Focus probe" aria-live=${this.aim.keyboard ? 'polite' : 'off'}>
          ${tile ? html`<probe-loupe .tile=${tile} .area=${1}></probe-loupe>` : nothing}
          <div class="values">
            <div class="reading"><b>${distance}</b></div>
            <strong>${p.label}</strong>
            <small>${tile ? `${tile.x}, ${tile.y} px` : p.position}</small>
            <span>${m === undefined ? 'Aim at a nearer surface' : hint}</span>
          </div>
        </section>`
    }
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
          <header @dblclick=${this.motion.toggle}>
            <h2>${this.motion.handle('Probe',html`<span class="subject">${ramp ? 'Sampled ramp' : p.label}</span><i class="compact-swatch" style="background:${hex}"></i>`)}</h2>
            <button type="button" aria-keyshortcuts="Escape"
              @click=${() => emit(this, 'unpin', null)}>Unpin</button>
            ${this.motion.foldControl('Probe','probe-detail')}
            ${this.closeButton(true)}
          </header>
          <article id="probe-detail" ?hidden=${this.folded}>
            <div class="sample" role="status">${loupe}
              <div>${color}
                <small>Original · ${pixel}${hdr}</small>
                ${sample ? html`<small data-tip="Linear RGB in multiples of reference white, before conversion to HEX.">
                  RGB · ${sample.rgb.map((v) => +v.toFixed(3)).join(' ')}
                </small>` : nothing}
              </div>
            </div>
            ${p.zone?html`<material-edit .zone=${p.zone} .settings=${this.settings} .endpoint=${this.endpoint}
              .base=${this.base} .original=${this.original} .coverage=${p.materials?.[0]?.amount} .height=${['Stone','Plants','Props'].includes(p.zone) && (!p.materials?.length || p.materials[0]!.amount>=.95) ? p.world?.[1] : undefined}></material-edit>`:nothing}
            ${this.choices()}
            ${this.sampleTools(hex,ramp,index)}
            <div class="detail">
              ${ramp ? html`<strong>End · ${p.label}</strong> · ${p.detail}` : html`<strong>${p.detail}</strong>`}<br/>${p.position}
            </div>
            ${this.materials(p)}
            ${p.audio ? this.monitor(p.audio) : nothing}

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
