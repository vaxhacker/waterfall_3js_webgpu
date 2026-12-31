import { html, LitElement } from 'lit'
import { scriptDialog } from '@waterfallsim/sdk/automation'
import { donutAutomation, openingScript } from '@waterfallsim/donut/automation'
import { claimed, editsText } from '@waterfallsim/sdk/input/focus'
import { toggleButton } from '@waterfallsim/sdk/controls'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { Desktop, appsButton, appsButtonStyles } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { StudioTabs } from '@waterfallsim/studio/ui/studio-tabs'
import { browsePresets } from '@waterfallsim/donut/gallery'
import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import { mixLayers } from '@waterfallsim/donut/morph'
import { DonutWorkspace } from '@waterfallsim/donut/workspace'
import { DonutApps } from '@waterfallsim/donut/apps'
import { DonutDocument, opening, sample, readPoint, sceneShape, transition, type Scene } from '@waterfallsim/donut/scene'
import { DonutRenderer } from '@waterfallsim/donut/renderer'
import { directionRGB, directionOf, PRESETS, SHAPES } from '@waterfallsim/donut/math'
import type { Setting } from '@waterfallsim/donut/settings'
import { bookStyles } from '@waterfallsim/donut/book-styles'
import { styles } from '@waterfallsim/donut/styles'

function preferredScene() {
  const s = opening()
  try { s.dark = localStorage.getItem('waterfallsim.donut.theme') !== 'light' } catch { /* optional preference */ }
  return s
}

export class DonutDesktop extends LitElement {
  static override styles = [...foundation, appsButtonStyles, styles, bookStyles]
  readonly desktop = new Desktop(this, () => this.find('.trigger').focus())
  readonly model = new DonutDocument(preferredScene())
  readonly automation = donutAutomation(this.model)
  private openScript?: () => void
  private readonly showScript = () => {
    this.find('#launcher').hidePopover()
    this.openScript ??= scriptDialog(this.automation, openingScript)
    this.openScript()
  }
  readonly tools = new DonutApps(this.model, () => this.requestUpdate(), field => void this.reveal(field),
    id => void this.launch(id), () => this.desktop.close(this.workspace.owner('mix')))
  readonly workspace: DonutWorkspace
  private surface: DonutRenderer | undefined
  private secondary: DonutRenderer | undefined
  private unsubscribe?: () => void
  private expanded = false
  private hiddenApps = false
  private search = ''
  private note = ''
  private visibleApp: string | undefined
  private get find() { return requiredElements(this.renderRoot) }

  constructor() {
    super()
    this.workspace = new DonutWorkspace(this.tools.apps, () => this.requestUpdate())
    this.desktop.install(...this.workspace.apps)
    this.addEventListener('keydown', this.shortcut)
  }

  // A control can disappear or disable itself after an edit, moving focus
  // to the page. Only the independent desktop owns shortcuts on the body.
  private readonly bodyShortcut = (e: KeyboardEvent) => {
    if (e.target === this.ownerDocument.body && this.hasAttribute('standalone')) this.shortcut(e)
  }

  private readonly shortcut = (e: KeyboardEvent) => {
    if (claimed(e) || this.find('#launcher').matches(':popover-open')) return
    const target = e.composedPath()[0]
    const typing = target instanceof HTMLElement && (target.matches('input,select,textarea') || target.isContentEditable)
    const browse = e.key.toLowerCase() === 'p'
    if ((browse || e.key === '/') && !e.ctrlKey && !e.metaKey && !e.altKey && !typing) {
      e.preventDefault()
      void this.launch(browse ? 'presets' : 'mix')
      return
    }
    if (e.key==='Escape' && this.tools.pins.mode!=='off') {
      e.preventDefault()
      this.tools.pins.arm('off')
      return
    }
    if (e.key === 'Escape' && !this.hiddenApps && this.desktop.active) {
      e.preventDefault()
      this.desktop.close(this.desktop.active)
      return
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.altKey && !editsText(e)) {
      e.preventDefault()
      this.tools.move(e.shiftKey)
    }
  }

  override connectedCallback() {
    super.connectedCallback()
    this.tools.gallery.connect()
    this.ownerDocument.addEventListener('keydown', this.bodyShortcut)
    let last = this.model.value.dark
    this.unsubscribe = this.model.subscribe(() => {
      if (this.model.value.dark !== last) {
        last = this.model.value.dark
        try { localStorage.setItem('waterfallsim.donut.theme', last ? 'dark' : 'light') } catch { /* optional preference */ }
      }
      this.requestUpdate()
    })
    this.requestUpdate()
  }

  override disconnectedCallback() {
    this.ownerDocument.removeEventListener('keydown', this.bodyShortcut)
    this.unsubscribe?.()
    this.tools.gallery.disconnect()
    this.tools.cameraControl.dispose()
    this.tools.stop()
    this.secondary?.dispose()
    this.secondary = undefined
    this.surface?.dispose()
    this.surface = undefined
    super.disconnectedCallback()
  }

  protected override firstUpdated() {
    void this.desktop.open(this.workspace.owner('numbers'))
  }

  async launch(id: string, query = '', saved = false) {
    const browse = id==='gallery' || id==='presets'
    if (browse) this.tools.gallery.open(query,saved ? 'saved' : 'all')
    this.find('#launcher').hidePopover()
    this.expanded = false
    this.hiddenApps = false
    this.requestUpdate()
    await this.desktop.open(this.workspace.select(browse ? 'presets' : id))
    if (browse) this.renderRoot.querySelector<StudioTabs<string>>('#desktop-gallery studio-tabs')?.toTop()
  }

  private async reveal(field: Setting) {
    await this.launch(field.owner)
    const owner = this.workspace.owner(field.owner)
    if (this.desktop.active !== owner) return
    const row = this.find('#desktop-' + owner).querySelector<HTMLElement>('[data-key="' + field.key + '"]')
    const section = row?.closest('details')
    if (section) section.open = true
    row?.scrollIntoView({ block: 'nearest' })
    row?.querySelector<HTMLElement>('input,select,button')?.focus({ preventScroll: true })
  }

  private get pinView() {
    return this.desktop.active===this.workspace.owner('pins') && this.workspace.selected('measurement')==='pins'
  }

  private readonly placePin = (x:number,y:number) => {
    const s = this.model.value
    const layers = s.mix && mixLayers(s.mix)
    const second = layers?.dual && layers.t>=.5 && layers.t<1
    const renderer = second ? this.secondary : this.surface
    const pins = this.tools.pins
    if (pins.mode==='off') return
    if (pins.mode==='drop') {
      const dots = this.find(second ? '#second-labels' : '#labels').querySelectorAll<HTMLElement>('[data-pin]')
      for (const el of dots) {
        if (el.style.visibility!=='visible' || el.style.opacity!=='1') continue
        const r = el.getBoundingClientRect()
        if (Math.hypot(x-r.left-r.width/2,y-r.top-r.height/2)<=r.width/2+2) {
          pins.choose(Number(el.dataset.pin))
          return
        }
      }
    }
    pins.place(sample(s,() => renderer?.engine.pick(x,y) ?? null))
  }

  protected override updated() {
    if (!this.pinView && this.tools.pins.mode!=='off') this.tools.pins.arm('off')
    if (this.visibleApp !== this.desktop.active) {
      this.visibleApp = this.desktop.active
      this.renderRoot.querySelector('.quick[data-active]')?.scrollIntoView({block:'nearest',inline:'nearest'})
    }
    const s = this.model.value
    this.toggleAttribute('light', !s.dark)
    if (!this.surface) {
      this.surface = new DonutRenderer(this.find('#stage'), this.find('#labels'))
      if (!this.surface.engine.ok) {
        this.note = '3D needs WebGL 2. The wave editors and readings still work.'
        this.requestUpdate()
      }
      this.surface.engine.onNote = text => { this.note = text ?? ''; this.requestUpdate() }
      this.surface.engine.onRange = range => this.tools.setRange(range)
      this.surface.engine.onFrame = source => {
        for (const canvas of this.renderRoot.querySelectorAll<HTMLCanvasElement>('canvas.preview,canvas[data-view=camera]')) {
          const ctx = canvas.getContext('2d')!
          const ratio = Math.min(canvas.width / source.width, canvas.height / source.height)
          const w = source.width * ratio, h = source.height * ratio
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(source, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
        }
      }
    }
    const layers = s.mix && mixLayers(s.mix)
    const selected = this.pinView ? this.tools.pins.current?.id : undefined
    const pane = this.find('#second')
    if (layers?.dual && layers.t > 0 && layers.t < 1) {
      this.secondary ??= new DonutRenderer(pane,this.find('#second-labels'))
      this.surface.draw({ ...s, ...layers.a, labels:s.labels && layers.t < .5 },layers.t<.5 ? selected : null)
      this.secondary.draw({ ...s, ...layers.b, labels:s.labels && layers.t >= .5 },layers.t>=.5 ? selected : null)
      pane.style.opacity = String(layers.opacity)
    } else {
      pane.style.opacity = '0'
      this.surface.draw(s,selected)
    }
    if (!layers?.dual && this.secondary) {
      this.secondary.dispose()
      this.secondary = undefined
    }
    if (!this.hiddenApps) {
      for (const canvas of this.renderRoot.querySelectorAll<HTMLCanvasElement>('.finder:not([data-view=camera])')) {
        drawMap(canvas, s, canvas.dataset.view as 'probe' | 'probe2' | 'pin')
      }
      if (this.renderRoot.querySelector('canvas.preview,canvas[data-view=camera]')) this.surface.engine.refresh()
    }
  }

  protected override render() {
    const s = this.model.value
    const morph = transition(s.mix)
    const term = this.expanded ? this.search.trim() : ''
    const apps = this.workspace.search(term)
    const presets: { name:string; group:string; open:() => Promise<void> }[] = term ? browsePresets({query:term}).flatMap(g => g.items.map(p => ({
      name:p.name, group:g.name, open:() => this.launch('presets','#'+p.id),
    }))) : []
    if (term) {
      const { matches } = searchQuery(term)
      for (const item of this.tools.gallery.saved) {
        if (matches(searchEntry(item.name,['Saved here']))) presets.unshift({
          name:item.name, group:'Saved here', open:() => this.launch('presets',item.name,true),
        })
      }
    }
    const script = !term || searchQuery(term).matches(searchEntry('WaterfallScript',['Script','Console']))
    const clear = this.hiddenApps || !this.desktop.active
    const showMenu = () => {
      const menu = this.find('#launcher')
      if (menu.togglePopover()) {
        this.expanded = true
        this.search = ''
        this.requestUpdate()
        this.find('input', menu).focus()
      }
    }
    const camera = this.tools.cameraControl
    const pins = this.tools.pins
    const placing = pins.mode!=='off'
    const setPan = (mode:boolean) => { camera.pan=mode; pins.arm('off') }
    const drop = async () => {
      if (placing) { pins.arm('off'); return }
      this.tools.stop()
      await this.launch('pins')
      pins.arm('drop')
    }
    return html`<main id="stage" class=${clear ? 'full' : ''} tabindex="0" aria-label="Surface view"
        aria-description="Drag to orbit, scroll or pinch to zoom. Middle drag or two fingers to pan. Home resets."
        @pointerdown=${(e:PointerEvent) => camera.down(e,placing ? this.placePin : undefined)} @pointermove=${camera.move} @pointerup=${camera.up}
        @pointercancel=${camera.up} @lostpointercapture=${camera.up} @wheel=${camera.wheel}
        @keydown=${camera.key} @keyup=${camera.commit} @blur=${camera.commit} @contextmenu=${(e:Event) => e.preventDefault()}
        @dblclick=${placing ? undefined : camera.reset} ?data-pan=${camera.pan} ?data-dropping=${placing}>
      <div id="labels"></div><div id="second"><div id="second-labels"></div></div>
      ${s.paintAll && !morph ? html`<div class="quad">${['Direction','X','Y','Length'].map(name => html`<b>${name}</b>`)}</div>` : ''}
      </main>
      <div class=${'camera-bar glass'+(clear?' full':'')} role="group" aria-label="Camera controls">
        <button aria-label="Camera settings" title="Camera settings" @click=${() => this.launch('camera')}>${icon('camera',17)} Camera</button>
        <button title="Drop pins on the surface" aria-label="Pin drops" aria-pressed=${placing} @click=${drop}>
          ${placing ? 'Done' : 'Pins'}</button>
        ${toggleButton({text:'Orbit',pressed:!placing && !camera.pan}, () => setPan(false))}
        ${toggleButton({text:'Pan',pressed:!placing && camera.pan}, () => setPan(true))}
        <button aria-label="Zoom out" title="Zoom out" @click=${() => camera.zoom(.8)}>−</button>
        <button aria-label="Zoom in" title="Zoom in" @click=${() => camera.zoom(1.25)}>+</button>
        <button title="Reset camera" @click=${camera.reset}>Home</button>
      </div>
      <nav class="glass" aria-label="Donut Simulator">
        ${appsButton(this.expanded, showMenu)}<b>Donut Simulator</b>
        <button class="menu" aria-label="Browse apps" title="Find any app or tool" @click=${showMenu}>Apps ${icon('down', 13)}</button>
        <div class="app-strip">${this.workspace.apps.map(app =>
          html`<button class="quick" data-app=${app.id} ?data-active=${this.desktop.active === app.id && !clear}
            title=${app.hint} aria-label=${app.title} @click=${() => this.launch(app.id)}>${icon(app.icon, 16)}${app.title}${
              app.id==='gallery'?html`<span class="gallery-count">${PRESETS.length}</span>`:''}</button>`)}</div>
        <button title=${this.hiddenApps ? 'Restore windows' : 'Show desktop'}
          aria-label=${this.hiddenApps ? 'Restore windows' : 'Show desktop'}
          ?disabled=${!this.desktop.active} @click=${() => {
            this.hiddenApps = !this.hiddenApps
            this.requestUpdate()
            if (!this.hiddenApps && this.desktop.active) void this.desktop.open(this.desktop.active)
          }}>${icon(this.hiddenApps ? 'layers' : 'eye', 19)}</button>
      </nav>
      <div id="launcher" class="glass" role="dialog" aria-label="Apps" popover="auto"
        @toggle=${(e: ToggleEvent) => { this.expanded = e.newState === 'open'; this.requestUpdate() }}>
        <input type="search" aria-label="Search apps" placeholder="Find an app, tool or preset" .value=${this.search}
          @input=${(e: Event) => { this.search = (e.target as HTMLInputElement).value; this.requestUpdate() }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key !== 'Enter' || e.isComposing) return
            if (apps[0]) void this.launch(apps[0].id)
            else if (presets[0]) void presets[0].open()
            else if (script) this.showScript()
          }}>
        <div class="menu-grid">${apps.map(app => html`<button class="entry" ?data-open=${this.desktop.isOpen(this.workspace.owner(app.id))}
          @click=${() => this.launch(app.id)}>
          <b>${icon(app.icon, 17)} ${app.title}${this.workspace.owner(app.id)!==app.id ?
            html`<span class="parent-app">${this.workspace.apps.find(a => a.id===this.workspace.owner(app.id))?.title}</span>` : ''}
          </b><small>${app.hint}</small></button>`)}</div>
        ${presets.length ? html`<h3>Presets · ${presets.length}</h3>
          <div class="menu-grid">${presets.map(row => html`<button class="entry" @click=${row.open}>
            <b>${icon('star',16)} ${row.name}</b><small>${row.group} · Browse</small></button>`)}</div>` : ''}
        ${script ? html`<button class="entry" @click=${this.showScript}>
          <b>WaterfallScript</b><small>Inspect the probe or sample the surface</small></button>` : ''}
        ${!apps.length && !presets.length && !script ? 'No matches.' : ''}
      </div>
      <footer class=${clear ? 'full' : ''}><b>${morph && s.mix ? SHAPES[s.mix.a.deck.shapeId].name+' → '+SHAPES[s.mix.b.deck.shapeId].name : SHAPES[s.shapeId].name}</b>
        <span>${s.mix ? 'A/B · '+Math.round(s.mix.position*100)+'% B · ' : ''}${morph ?
          morph.style.match+' · '+morph.style.front+' · '+morph.style.ease :
          s.terms.length+(s.terms.length===1?' wave':' waves')+' · '+s.spread+' · '+(s.paintAll?'four views':s.paint)}</span>
        ${this.note ? html`<small role="status">${this.note}</small>` : ''}</footer>
      ${this.desktop.windows(this.hiddenApps)}`
  }
}

/** A coordinate map trades depth ambiguity for an exact address on both faces. */
export function drawMap(canvas: HTMLCanvasElement, s: Scene, key: 'probe' | 'probe2' | 'pin') {
  const ctx = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  const sh = sceneShape(s)
  const { u, v } = sh
  for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) {
    const p = readPoint(s, {u:u.min + (x + 3) / w * (u.max - u.min),v:v.max - (y + 3) / h * (v.max - v.min)})
    const d = directionOf(p)
    ctx.fillStyle = d === null ? '#eee' : 'rgb(' + directionRGB(d).join(',') + ')'
    ctx.fillRect(x, y, 6, 6)
  }
  ctx.beginPath()
  ctx.arc((s[key].u - u.min) / (u.max - u.min) * w, (v.max - s[key].v) / (v.max - v.min) * h, 10, 0, 2 * Math.PI)
  ctx.fillStyle = 'white'
  ctx.strokeStyle = '#142136'
  ctx.lineWidth = 4
  ctx.fill()
  ctx.stroke()
}
