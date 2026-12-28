import { html, LitElement, nothing, render, type PropertyValues } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { focusedKey } from '../controls/focused-key'
import type { MeterId } from '../sim/mixer'
import { emit } from './events'
import { setup, toggle } from './meter-controls'
import { type MeterMonitor, type MonitorAudio, resumeMonitor } from './meter-monitor'
import { bars, chartGeometry, clamp, duration, fmt, snapshot, StereoTrace, surface, timeline, type Reading } from './meter-plots'
import { readouts } from './meter-readouts'
import { cleanSettings, factory, levelUnit, luUnit, MeterLibrary, panels, type MeterSettings, type Panel } from './meter-settings'
import { watchMeter } from './window-stack'
import focus from './styles/focus.css'
import meters from './styles/meter-suite.css'

// Share the same keyboard feedback with detached panels.
const styles = [...focus, ...meters]

const pages = ['Levels','Loudness','Scope','Colors','Presets'] as const
type Page = typeof pages[number]
type Drag = { key:'target' | 'limit' | 'overload' | 'seconds' | 'span' | 'luSpan' | 'top' | 'luTop', x:number, y:number, value:number }
const timelineHelp = 'Move or use arrow keys to inspect. Drag a colored value to adjust it, the left scale to zoom or the time axis to change duration. Double-click to restore the scale.'

export class MeterSuite extends LitElement {
  static override styles = styles
  static override properties = {
    audio:{ attribute:false }, source:{}, sources:{ attribute:false }, playing:{ type:Boolean }, audible:{ type:Boolean },
  }
  declare audio?: MonitorAudio
  declare source: MeterId
  declare sources: Map<MeterId,string>
  declare playing: boolean
  declare audible: boolean
  private readonly library = new MeterLibrary()
  private preset = this.library.start
  private config = this.library.get(this.preset) ?? factory
  private monitor!: MeterMonitor
  private attached = false
  private frozen: Reading | undefined
  private solo: Panel | undefined
  private page: Page | undefined
  private notice = ''
  private draft = ''
  private readonly trace = new StereoTrace()
  private readonly floats = new Map<Panel, Window>()
  private readonly probes = new Map<Panel,number>()
  private drag: Drag | undefined
  private shown = false
  private unwatch: (() => void) | undefined
  private timer = 0
  private lastDraw = -Infinity
  private displayed: Float32Array | undefined
  private lastStatus = ''
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly resize = new ResizeObserver(() => this.draw())
  private readonly stopPreview = () => {
    if (this.monitor?.listening) {
      this.monitor.stopPreview()
      this.requestUpdate()
    }
  }
  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this,visible => {
      this.shown = visible
      if (!visible) this.stopPreview()
      else this.draw()
    })
    this.resize.observe(this)
    window.addEventListener('blur',this.stopPreview)
    document.addEventListener('visibilitychange',this.stopPreview)
    this.timer = window.setInterval(this.tick,50)
    this.requestUpdate()
  }
  override disconnectedCallback() {
    window.clearInterval(this.timer)
    window.removeEventListener('blur',this.stopPreview)
    document.removeEventListener('visibilitychange',this.stopPreview)
    this.unwatch?.()
    this.resize.disconnect()
    if (this.attached) this.monitor.close()
    this.attached = false
    for (const win of this.floats.values()) win.close()
    this.floats.clear()
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues) {
    if (!this.attached || changed.has('audio')) {
      if (this.attached) this.monitor.close()
      this.monitor = resumeMonitor(this.audio,this.source,this.config)
      this.attached = true
      if (this.config !== this.monitor.config) this.preset = ''
      this.config = this.monitor.config
      this.source = this.monitor.source
      this.frozen = undefined
      this.trace.reset()
    }
    this.monitor.sync(this.playing,this.audible)
  }
  protected override updated() {
    for (const [panel, win] of this.floats) {
      if (win.closed) continue
      render(this.frame([panel],true),win.document.body)
    }
    this.draw()
  }
  private readonly tick = () => {
    if (!this.attached) return
    const listening = this.monitor.listening, tap = this.monitor.tap
    const session = this.monitor.session
    this.monitor.sync(this.playing,this.audible)
    if (session !== this.monitor.session) {
      this.trace.reset()
      this.frozen = undefined
      this.requestUpdate()
    }
    if (listening !== this.monitor.listening || tap !== this.monitor.tap) this.requestUpdate()
    for (const [id,win] of this.floats) if (win.closed) this.dock(id)
    if (!this.floats.size && this.lastStatus === this.monitor.state &&
        (this.frozen || this.displayed === this.monitor.session.scope)) return
    if (this.reduced.matches && performance.now()-this.lastDraw < 240) return
    if ((this.shown && !document.hidden) || this.floats.size) this.draw()
  }
  private draw() {
    if (!this.attached || !this.isConnected) return
    const data = this.frozen ?? snapshot(this.monitor.session)
    this.lastDraw = performance.now()
    this.displayed = data.scope
    this.lastStatus = this.monitor.state
    if (this.shown && !document.hidden) this.paint(this.renderRoot,data)
    for (const win of this.floats.values()) if (!win.closed && !win.document.hidden) this.paint(win.document,data)
  }
  private paint(root: ParentNode, data: Reading) {
    const c = this.config, mon = this.monitor
    const frame = data.levels.at(-1), lu = data.loud.at(-1)
    const status = root.querySelector<HTMLElement>('.status')
    if (status) {
      const rate = mon.tap?.context.sampleRate
      const state = this.frozen ? 'Frozen' : mon.state
      const next = [state,rate && rate/1000+' kHz',duration(frame?.time ?? 0)].filter(Boolean).join(' · ')
      if (status.textContent !== next) status.textContent = next
      status.dataset.state = state
    }
    for (const card of root.querySelectorAll<HTMLElement>('[data-panel]')) {
      const name = card.dataset.panel as Panel
      const canvas = card.querySelector('canvas')
      const display = canvas && surface(canvas,c)
      if (canvas && display) {
        if (name === 'Goniometer') this.trace.draw(display,data)
        else if (name === 'Levels' || name === 'Minimal') bars(display,data,name === 'Minimal')
        else {
          const msg = timeline(display,data,name === 'Loudness',this.probes.get(name))
          const info = card.querySelector('output')!
          const key = name === 'Loudness' ? 'Gated 3 s distribution · '+luUnit(c)+' · TP in dBTP' :
            'Distribution · '+c.average.toUpperCase()+' / peak · '+levelUnit(c)
          if (info.textContent !== (msg || key)) info.textContent = msg || key
          canvas.ariaValueText = msg || key
          canvas.ariaValueNow = String(Math.round((this.probes.get(name) ?? 1)*100))
        }
        if (name === 'Levels' || name === 'Minimal' || name === 'Goniometer') {
          canvas.ariaLabel = name+' · '+c.matrix+' · '+(frame?.ears.map(e => fmt(e.peak)+' dBFS').join(' / ') ?? 'No reading')+
            ' · correlation '+fmt(frame?.correlation,2)+' · balance '+fmt(frame?.balance,2)
        }
      }
      const numbers = card.querySelector<HTMLElement>('.numbers')
      if (numbers) render(readouts(name,c,data),numbers)
      const timer = card.querySelector<HTMLElement>('time')
      const seconds = duration(lu?.time ?? 0)
      if (timer && timer.textContent !== seconds) timer.textContent = seconds
    }
  }
  private reset() {
    this.monitor.reset()
    this.trace.reset()
    this.frozen = undefined
    this.probes.clear()
    this.requestUpdate()
  }
  private readonly change = (edits: Partial<MeterSettings>) => {
    const old = this.config, next = cleanSettings({ ...old,...edits })
    if (old.weight !== next.weight || old.integration !== next.integration || old.matrix !== next.matrix) this.reset()
    if (old.aes17 !== next.aes17 || old.peak !== next.peak || old.average !== next.average) {
      this.monitor.session.clearLevels()
      this.frozen = undefined
    }
    if (old.psr !== next.psr || old.gate !== next.gate || old.dialogue !== next.dialogue) {
      this.monitor.session.clearLoudness()
      this.monitor.marking = false
      this.frozen = undefined
    }
    if (old.resetOnPlay !== next.resetOnPlay) this.frozen = undefined
    this.config = this.monitor.config = next
    this.preset = ''
    this.notice = ''
    this.requestUpdate()
  }
  private setSource(id: MeterId) {
    this.source = this.monitor.source = id
    this.reset()
  }
  private freeze() {
    this.frozen = this.frozen ? undefined : snapshot(this.monitor.session,true)
    const reading = this.frozen?.loud.at(-1)
    if (this.source === 'Master' && reading && Number.isFinite(reading.integrated))
      emit(this, 'master-reading-frozen', Math.floor(reading.time))
    this.requestUpdate()
  }
  private togglePanel(name: Panel) {
    if (this.floats.has(name)) { this.dock(name); return }
    const list = this.config.visible
    this.solo = undefined
    const visible = list.includes(name) ? list.filter(x => x !== name) : [...list,name]
    if (visible.length) this.change({ visible })
  }
  private dock(name: Panel) {
    const win = this.floats.get(name)
    this.floats.delete(name)
    if (win && !win.closed) win.close()
    if (!this.config.visible.includes(name)) this.change({ visible:[...this.config.visible,name] })
    this.solo = undefined
    this.requestUpdate()
  }
  private float(name: Panel) {
    const win = window.open('','_blank','popup,width=540,height=490')
    if (!win) {
      this.notice = 'Window blocked. Allow pop-ups to float a panel.'
      this.requestUpdate()
      return
    }
    win.document.title = 'SPECTRASCOPE · '+name
    const style = win.document.createElement('style')
    style.textContent = 'body{margin:0;background:#07181b;container-type:inline-size}'+styles.map(s => s.cssText).join('')
    win.document.head.append(style)
    this.floats.set(name,win)
    this.solo = undefined
    this.requestUpdate()
  }
  private save() {
    this.notice = this.library.persist() ? 'Saved on this device.' : 'Storage unavailable. Changes last for this visit.'
    this.requestUpdate()
  }
  private loadPreset(name: string) {
    const c = this.library.get(name)
    if (!c) return
    this.change(c)
    this.preset = name
    this.solo = undefined
  }
  private presets() {
    const lib = this.library
    return html`<div class="tools">
      <label>Workspace name<input type="text" maxlength="48" .value=${this.draft} placeholder="Night mix"
        @input=${(e: Event) => { this.draft = (e.currentTarget as HTMLInputElement).value }}></label>
      <button @click=${() => {
        const name = this.draft.trim()
        if (!lib.available(name) || lib.saved.has(name)) {
          this.notice = 'Choose a new name.'
          this.requestUpdate()
          return
        }
        lib.saved.set(name,this.config)
        this.preset = name
        this.draft = ''
        this.save()
      }}>Save as</button>
      <button ?disabled=${!this.preset} @click=${() => { lib.start = this.preset; this.save() }}>Set default</button>
      <button ?disabled=${!lib.saved.has(this.preset)} @click=${() => {
        lib.saved.delete(this.preset)
        lib.favorites.delete(this.preset)
        if (lib.start === this.preset) lib.start = 'Studio'
        this.preset = ''
        this.save()
      }}>Delete preset</button>
      <button @click=${() => {
        const link = document.createElement('a')
        link.href = URL.createObjectURL(new Blob([JSON.stringify({ meterSuite:1, settings:this.config },null,2)],{ type:'application/json' }))
        link.download = 'Waterfall-meters.json'
        link.click()
        setTimeout(() => URL.revokeObjectURL(link.href),1000)
      }}>Export</button>
      <label class="file">Import<input type="file" accept=".json" @change=${async (e: Event) => {
        const input = e.currentTarget as HTMLInputElement, file = input.files?.[0]
        input.value = ''
        if (!file) return
        try {
          if (file.size > 64000) throw Error()
          const data = JSON.parse(await file.text())
          if (data.meterSuite !== 1 || !Array.isArray(data.settings.visible)) throw Error()
          if (!this.isConnected) return
          this.change({ ...cleanSettings(data.settings),keep:false })
          this.solo = undefined
          this.notice = 'Imported. Choose Save as to keep this workspace.'
        } catch { this.notice = 'Choose an exported Waterfall meters JSON file.' }
        this.requestUpdate()
      }}></label></div>
      <p>Default · ${lib.start}. Presets store panel order, colors and settings. Favorites appear first. Arrow keys browse the workspace list.</p>`
  }
  private gesture(e: PointerEvent, name: Panel) {
    const canvas = e.currentTarget as HTMLCanvasElement
    const box = canvas.getBoundingClientRect(), c = this.config, lu = name === 'Loudness'
    const g = chartGeometry(box.width,box.height,c,lu)
    const x = e.clientX-box.left, y = e.clientY-box.top
    if (e.type === 'pointerdown') {
      const marker = g.markers.find(m => x >= g.right-4 && Math.abs(y-m.y) <= 11)
      const key = marker?.key ?? (y > g.end ? 'seconds' : x < g.left ?
        (lu ? 'luSpan' : 'span') : e.shiftKey ? (lu ? 'luTop' : 'top') : undefined)
      if (key) this.drag = { key,x,y,value:c[key] }
      canvas.setPointerCapture(e.pointerId)
    }
    if (this.drag && canvas.hasPointerCapture(e.pointerId)) {
      const d = this.drag
      const delta = (y-d.y)/(g.end-g.start)
      if (d.key === 'seconds') this.change({ seconds:Math.round(d.value*2**((d.x-x)/100)) })
      else if (d.key === 'span' || d.key === 'luSpan') this.change({ [d.key]:Math.round(d.value*2**delta) })
      else if (d.key === 'top' || d.key === 'luTop') this.change({ [d.key]:Math.round(d.value+g.span*delta) })
      else this.change({ [d.key]:Math.round(10*Math.min(g.top,Math.max(g.top-g.span,d.value-g.span*delta)))/10 })
    } else this.probes.set(name,clamp((x-g.left)/(g.right-g.left)))
    this.draw()
  }
  private inspect(e: KeyboardEvent, name: Panel) {
    const step = e.shiftKey ? .1 : 1/(20*this.config.seconds)
    if (e.key === 'Escape') this.probes.delete(name)
    else if (e.key === 'Home' || e.key === 'End') this.probes.set(name,e.key === 'Home' ? 0 : 1)
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      this.probes.set(name,clamp((this.probes.get(name) ?? 1) + (e.key === 'ArrowLeft' ? -step : step)))
    } else return
    e.stopPropagation()
    e.preventDefault()
    this.draw()
  }
  private chart(name: Panel) {
    const lu = name === 'Loudness'
    return html`<canvas class="chart" tabindex="0" role="slider" aria-label=${name+' timeline'} aria-valuemin="0"
      aria-valuemax="100" aria-valuenow="100" title=${timelineHelp} aria-description=${timelineHelp}
      @keydown=${focusedKey(e => this.inspect(e,name))}
      @pointerdown=${(e: PointerEvent) => this.gesture(e,name)} @pointermove=${(e: PointerEvent) => this.gesture(e,name)}
      @lostpointercapture=${() => { this.drag = undefined }}
      @pointerleave=${() => { this.probes.delete(name); this.draw() }}
      @blur=${() => { this.probes.delete(name); this.draw() }}
      @dblclick=${() => this.change(lu ? { seconds:30,luTop:3,luSpan:54 } : { seconds:30,top:6,span:60 })}
      ></canvas><output></output>`
  }
  private frame(list: readonly Panel[], floating = false) {
    const c = this.config, mon = this.monitor
    const { select,option,number,deliveryMenu } = setup(c,this.change)
    const clearLevels = () => { mon.session.clearLevels(); this.frozen = undefined; this.requestUpdate() }
    const clearLU = () => { mon.session.clearLoudness(); this.frozen = undefined; this.requestUpdate() }
    return html`<div class="desk" style=${'--glass:'+c.glass+';--ink:'+c.ink+';--grid:'+c.grid+';--left:'+c.left+
      ';--right:'+c.right+';--warm:'+c.warm+';--hot:'+c.hot+';--avg:'+c.averageInk+';--scale:'+c.size/100}>
      ${floating ? html`<div class="tools detached">${this.sources.get(this.source)}<span class="status"></span>
        ${toggle('Freeze',!!this.frozen,() => this.freeze())}</div>` : nothing}
      <div class="cards" ?data-single=${list.length === 1}>
        ${list.map(name => keyed(name,html`<section data-panel=${name} aria-label=${name}>
          <header><strong>${name}</strong>
            ${name === 'Loudness' || name === 'LU values' ? html`<time></time>` : nothing}
            <span class="space"></span>
            ${floating ? html`<button @click=${() => this.dock(name)}>Dock</button>` : html`
              <button title="Show this panel alone or restore the layout" aria-label=${'Focus '+name} aria-pressed=${this.solo === name}
                @click=${() => { this.solo = this.solo === name ? undefined : name; this.requestUpdate() }}>${this.solo === name ? 'Restore' : 'Focus'}</button>
              <button title="Open in a separate window" aria-label=${'Float '+name} @click=${() => this.float(name)}>↗</button>`}
          </header>
          ${name === 'Goniometer' || name === 'Minimal' || name === 'Levels' ?
            html`<canvas role="img" class="meter" @dblclick=${() => { mon.session.clearPeaks(); this.trace.reset(); this.draw() }}></canvas>` : nothing}
          ${name === 'Loudness' || name === 'History' ? this.chart(name) : nothing}
          <div class="numbers"></div>
          ${name === 'Minimal' ? nothing : html`<footer>
            ${name === 'Levels' ? html`${select('dynamics','Bars')}${select('peak','Peak')}${option('latch','Latch')}
              <button @click=${() => { mon.session.clearPeaks(); this.draw() }}>Clear peaks</button>` : nothing}
            ${name === 'Goniometer' ? html`${select('plot','Axes')}${select('stroke','Trace')}${option('infinity','∞','Retain the trace')}
              <button @click=${() => { this.trace.reset(); this.draw() }}>Clear</button>` : nothing}
            ${name === 'History' ? html`${number('seconds','Time s')}${select('channels','Show')}${option('wave','Wave')}
              ${option('peaks','Peak')}${option('dynamic','Dynamics')}${option('combined','Combined')}
              <button @click=${clearLevels}>Reset levels</button>` : nothing}
            ${name === 'RMS values' ? html`${select('matrix','Channels')}${option('aes17','AES17')}${option('latch','Latch')}
              <button @click=${clearLevels}>Reset levels</button>` : nothing}
            ${name === 'Loudness' ? html`${number('seconds','Time s')}${deliveryMenu}
              ${option('m','M','Momentary')}${option('s','S','Short-term')}${option('i','I','Integrated')}
              ${option('tp','TP','True peak')}${option('d','D','PSR peak above short-term loudness')}` : nothing}
            ${name === 'Loudness' || name === 'LU values' ? html`
              ${option('relative','Relative LU')}
              ${toggle('Process',mon.process,() => { mon.process = !mon.process; this.requestUpdate() },'Pause or resume loudness accumulation')}
              ${c.dialogue === 'Mark' ? toggle('Speech',mon.marking,() => { mon.marking = !mon.marking; this.requestUpdate() }) : nothing}
              <button @click=${clearLU}>Reset LU</button>` : nothing}
          </footer>`}
        </section>`))}
      </div>
    </div>`
  }
  private editor() {
    const c = this.config, mon = this.monitor
    const ui = setup(c,this.change)
    const more = this.page === 'Levels' ? ui.levels : this.page === 'Loudness' ? ui.loudness :
      this.page === 'Scope' ? ui.scope : this.page === 'Colors' ? ui.palette : this.presets()
    return html`<div class="editor">
      <div class="tools">${pages.map(page => toggle(page,this.page === page,() => {
        this.stopPreview()
        this.page = page
        this.requestUpdate()
      }))}</div>
      ${more}
      ${this.page === 'Levels' ? html`<div class="tools">
        <button ?disabled=${c.weight === 'Flat' || this.source !== 'Master' || !mon.tap}
          aria-pressed=${mon.listening} @click=${() => {
            try { mon.listen() } catch { this.notice = 'Listening unavailable on this output.' }
            this.requestUpdate()
          }}>${mon.listening ? 'Stop listening' : 'Listen · Master'}</button>
        <small>Speakers only · −6 dB trim · stops on leaving setup or switching windows</small>
      </div>` : nothing}
      ${this.page === 'Presets' ? html`<div class="tools">${ui.option('keep','Measure after closing',
        'Keep this source running until sound turns off or you turn off this option and close the meter.')}</div>` : nothing}
    </div>`
  }
  protected override render() {
    const mon = this.monitor, c = this.config, library = this.library
    const list = (this.solo ? [this.solo] : c.visible).filter(p => !this.floats.has(p))
    const favorite = library.favorites.has(this.preset)
    return html`<main @keydown=${focusedKey(e => {
      if (e.key !== 'Escape') e.stopPropagation()
    })}>
      <div class="mast">
        <button class="back" @click=${() => this.dispatchEvent(new CustomEvent('spectrum',{ detail:this.source }))}>‹ Spectrum</button>
        <h2><i aria-hidden="true"></i> Meter suite</h2>
        <span class="status"></span>
      </div>
      <div class="toolbar tools">
        <label>Source<select @change=${(e: Event) => this.setSource((e.currentTarget as HTMLSelectElement).value as MeterId)}>
          ${Array.from(this.sources,([id,name]) => html`<option value=${id} .selected=${id === this.source}>${name}</option>`)}
        </select></label>
        <label>Workspace<select @change=${(e: Event) => this.loadPreset((e.currentTarget as HTMLSelectElement).value)}>
          <option value="" disabled .selected=${!this.preset}>Custom</option>
          ${library.list().map(name => html`<option value=${name} .selected=${name === this.preset}>${library.favorites.has(name) ? '★ ' : ''}${name}</option>`)}
        </select></label>
        <button title="Favorite preset" aria-label="Favorite preset" ?disabled=${!this.preset} aria-pressed=${favorite}
          @click=${() => { if (favorite) library.favorites.delete(this.preset); else library.favorites.add(this.preset); this.save() }}>★</button>
        <span class="space"></span>
        ${toggle('Freeze',!!this.frozen,() => this.freeze(),'Hold the display while measurement continues')}
        <button @click=${() => this.reset()}>Reset</button>
        ${toggle('Setup',!!this.page,() => { this.stopPreview(); this.page = this.page ? undefined : 'Levels'; this.requestUpdate() })}
      </div>
      <nav aria-label="Meter panels">${panels.map(name => toggle(this.floats.has(name) ? 'Dock '+name : name,
        list.includes(name),() => this.togglePanel(name),'Show or hide '+name))}</nav>
      ${this.page ? this.editor() : nothing}
      ${this.notice ? html`<p role="status">${this.notice}</p>` : nothing}
      ${mon.listening ? html`<button class="warning" @click=${this.stopPreview}>${c.weight} filter on speakers · Stop listening</button>` : nothing}
      ${mon.state === 'Meter unavailable' ? html`<p>AudioWorklet unavailable. Use a secure page or the standalone edition. Reset retries the meter.</p>` : nothing}
      ${this.frame(list)}
      <div class="foot">${c.matrix} · ${c.weight} · ${c.integration} ms · ${c.aes17 ? 'AES17' : 'dBFS'} ·
        Target ${fmt(c.target)} LUFS · Limit ${fmt(c.limit)} dBTP
        ${c.keep ? ' · Background on' : ''}${mon.process ? '' : ' · LU paused'}</div>
    </main>`
  }
}
customElements.define('meter-suite',MeterSuite)
