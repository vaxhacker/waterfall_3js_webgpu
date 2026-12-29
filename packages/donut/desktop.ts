import { html, LitElement } from 'lit'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { Desktop, appsButton, appsButtonStyles } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { mixLayers } from '@waterfallsim/donut/morph'
import { DonutApps } from '@waterfallsim/donut/apps'
import { DonutDocument, opening, sample, type Scene } from '@waterfallsim/donut/scene'
import { DonutRenderer } from '@waterfallsim/donut/renderer'
import { directionRGB, directionOf, SHAPES, storedPair } from '@waterfallsim/donut/math'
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
  readonly tools = new DonutApps(this.model, () => this.requestUpdate(), field => void this.reveal(field),
    id => void this.launch(id), () => this.desktop.close('mix'))
  private surface: DonutRenderer | undefined
  private secondary: DonutRenderer | undefined
  private unsubscribe?: () => void
  private expanded = false
  private hiddenApps = false
  private search = ''
  private note = ''
  private get find() { return requiredElements(this.renderRoot) }

  constructor() {
    super()
    this.desktop.install(...this.tools.apps)
    this.addEventListener('keydown', this.shortcut)
  }

  // A control can disappear or disable itself after an edit, moving focus
  // to the page. Only the independent desktop owns shortcuts on the body.
  private readonly bodyShortcut = (e: KeyboardEvent) => {
    if (e.target === this.ownerDocument.body && this.hasAttribute('standalone')) this.shortcut(e)
  }

  private readonly shortcut = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.isComposing || this.find('#launcher').matches(':popover-open')) return
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !(e.composedPath()[0] instanceof HTMLInputElement)) {
      e.preventDefault()
      void this.launch('mix')
      return
    }
    if (e.key === 'Escape' && !this.hiddenApps && this.desktop.active) {
      e.preventDefault()
      this.desktop.close(this.desktop.active)
      return
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.altKey &&
      !(e.composedPath()[0] instanceof HTMLInputElement)) {
      e.preventDefault()
      this.tools.move(e.shiftKey)
    }
  }

  override connectedCallback() {
    super.connectedCallback()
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
    this.tools.stop()
    this.secondary?.dispose()
    this.secondary = undefined
    this.surface?.dispose()
    this.surface = undefined
    super.disconnectedCallback()
  }

  protected override firstUpdated() {
    void this.desktop.open('numbers')
  }

  private async launch(id: string) {
    this.find('#launcher').hidePopover()
    this.expanded = false
    this.hiddenApps = false
    this.requestUpdate()
    await this.desktop.open(id)
  }

  private async reveal(field: Setting) {
    await this.launch(field.owner)
    if (this.desktop.active !== field.owner) return
    const row = this.find('#desktop-' + field.owner).querySelector<HTMLElement>('[data-key="' + field.key + '"]')
    const section = row?.closest('details')
    if (section) section.open = true
    row?.scrollIntoView({ block: 'nearest' })
    row?.querySelector<HTMLElement>('input,select,button')?.focus({ preventScroll: true })
  }

  protected override updated() {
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
    const pane = this.find('#second')
    if (layers?.dual && layers.t > 0 && layers.t < 1) {
      this.secondary ??= new DonutRenderer(pane,this.find('#second-labels'))
      this.surface.draw({ ...s, ...layers.a, labels:s.labels && layers.t < .5 })
      this.secondary.draw({ ...s, ...layers.b, labels:s.labels && layers.t >= .5 })
      pane.style.opacity = String(layers.opacity)
    } else {
      pane.style.opacity = '0'
      this.surface.draw(s)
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
    const needle = this.search.toLowerCase().trim()
    const apps = this.tools.apps.filter(app => (app.title + ' ' + app.hint).toLowerCase().includes(needle))
      .sort((a,b) => Number(b.title.toLowerCase() === needle) - Number(a.title.toLowerCase() === needle))
    const clear = this.hiddenApps || !this.desktop.active
    const showMenu = () => {
      const menu = this.find('#launcher')
      if (menu.togglePopover()) {
        this.search = ''
        this.requestUpdate()
        this.find('input', menu).focus()
      }
    }
    return html`<main id="stage" class=${clear ? 'full' : ''} inert>
      <div id="labels"></div><div id="second"><div id="second-labels"></div></div>
      ${s.paintAll ? html`<div class="quad">${['Direction','X','Y','Length'].map(name => html`<b>${name}</b>`)}</div>` : ''}
      </main>
      <nav class="glass" aria-label="Donut Simulator">
        ${appsButton(this.expanded, showMenu)}<b>Donut Simulator</b>
        <button class="menu" aria-label="Browse apps" @click=${showMenu}>Apps ${icon('down', 13)}</button>
        ${this.tools.apps.filter(app => ['numbers','mix','shape','ruler','inspector','calculator','encyclopedia','explorer'].includes(app.id)).map(app =>
          html`<button class="quick" ?data-active=${this.desktop.active === app.id && !clear}
            @click=${() => this.launch(app.id)}>${icon(app.icon, 16)}${app.title}</button>`)}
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
        <input type="search" aria-label="Search apps" placeholder="Search apps" .value=${this.search}
          @input=${(e: Event) => { this.search = (e.target as HTMLInputElement).value; this.requestUpdate() }}
          @keydown=${(e: KeyboardEvent) => {
            if (e.key === 'Enter' && apps[0]) void this.launch(apps[0].id)
          }}>
        <div class="menu-grid">${apps.map(app => html`<button class="entry" ?data-open=${this.desktop.isOpen(app.id)}
          @click=${() => this.launch(app.id)}>
          <b>${icon(app.icon, 17)} ${app.title}</b><small>${app.hint}</small></button>`)}</div>
        ${apps.length === 0 ? 'No apps match.' : ''}
      </div>
      <footer class=${clear ? 'full' : ''}><b>${SHAPES[s.shapeId].name}</b>
        <span>${s.mix ? 'A/B · '+Math.round(s.mix.position*100)+'% B · ' : ''}${s.terms.length} ${s.terms.length === 1 ? 'wave' : 'waves'} · ${s.spread} · ${s.paintAll ? 'four views' : s.paint}</span>
        ${this.note ? html`<small role="status">${this.note}</small>` : ''}</footer>
      ${this.desktop.windows(this.hiddenApps)}`
  }
}

/** A coordinate map trades depth ambiguity for an exact address on both faces. */
export function drawMap(canvas: HTMLCanvasElement, s: Scene, key: 'probe' | 'probe2' | 'pin') {
  const ctx = canvas.getContext('2d')!
  const { width: w, height: h } = canvas
  const sh = SHAPES[s.shapeId]
  const { u, v } = sh
  sample(s, () => {
    for (let y = 0; y < h; y += 6) for (let x = 0; x < w; x += 6) {
      const p = storedPair(sh, s.terms, u.min + (x + 3) / w * (u.max - u.min), v.max - (y + 3) / h * (v.max - v.min))
      const d = directionOf(p)
      ctx.fillStyle = d === null ? '#eee' : 'rgb(' + directionRGB(d).join(',') + ')'
      ctx.fillRect(x, y, 6, 6)
    }
  })
  ctx.beginPath()
  ctx.arc((s[key].u - u.min) / (u.max - u.min) * w, (v.max - s[key].v) / (v.max - v.min) * h, 10, 0, 2 * Math.PI)
  ctx.fillStyle = 'white'
  ctx.strokeStyle = '#142136'
  ctx.lineWidth = 4
  ctx.fill()
  ctx.stroke()
}
