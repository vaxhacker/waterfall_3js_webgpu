import { LitElement, html, nothing } from 'lit'
import { Lab } from './lab'
import { preset, presets, tools, withLiquid, type Settings, type Tool } from './sim/settings'
import { icon, logo } from './ui/icons'
import { action, shared } from './ui/shared'
import { style } from './ui/style'
import './ui/inspector'
import './ui/math'

const hints: Record<Tool, string> = {
  Orbit: 'Drag to orbit · Scroll to zoom · Shift + drag to pan',
  Pour: 'Hold and drag over the pool to pour',
  Splash: 'Click or flick to toss water · B freezes and orbits the spray',
  Skip: 'Click to aim or drag across the pool to skip a stone',
  Float: 'Click the water to drop a buoyant ball',
}
const help = [
  ['Orbit, zoom, pan', 'Drag · Scroll · Shift + drag'],
  ['Orbit with any tool', 'Alt + drag'],
  ['Select tool', '1 – 5'],
  ['Pause or resume', 'Space'],
  ['Step 1/120 second', '.'],
  ['Freeze and orbit droplets', 'B'],
  ['Reset camera', 'R'],
  ['Previous or next scene', '[  ]'],
  ['Show equations', 'M'],
  ['Capture PNG', 'C'],
  ['Hide or show controls', 'H'],
  ['Keyboard shortcuts', '?'],
]
const small = () => matchMedia('(max-width:810px), (max-height:550px)').matches
type Popup = 'presets' | 'rates' | 'help' | null

export class CascadeLab extends LitElement {
  static override styles = [shared, style]
  private readonly lab = new Lab()
  private index = 0
  private popup: Popup = null
  private panel = !small()
  private math = false
  private hiddenUI = false
  private error = ''
  private message = ''
  private timer = 0
  private canvas!: HTMLCanvasElement
  private readonly updateLayout = () => {
    this.lab.offset = this.panel && !small()
    this.lab.invalidate()
    this.requestUpdate()
  }
  protected override firstUpdated() {
    this.canvas = this.renderRoot.querySelector('canvas')!
    this.lab.onStats = () => this.requestUpdate()
    this.lab.onError = (message) => {
      this.error = message
      this.requestUpdate()
    }
    this.updateLayout()
    void this.lab.start(this.canvas).catch((error) => this.lab.onError(String(error)))
    window.addEventListener('keydown', this.key)
    window.addEventListener('resize', this.updateLayout)
    document.addEventListener('fullscreenchange', this.updateLayout)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.lab.dispose()
    clearTimeout(this.timer)
    window.removeEventListener('keydown', this.key)
    window.removeEventListener('resize', this.updateLayout)
    document.removeEventListener('fullscreenchange', this.updateLayout)
  }
  private hint(message: string) {
    this.message = message
    clearTimeout(this.timer)
    this.timer = window.setTimeout(() => {
      this.message = ''
      this.requestUpdate()
    }, 3200)
    this.requestUpdate()
  }
  private menu(name: Popup) {
    this.popup = this.popup === name ? null : name
    this.requestUpdate()
  }
  private hide() {
    this.hiddenUI = !this.hiddenUI
    this.popup = null
    this.updateLayout()
  }
  private togglePanel() {
    this.panel = !this.panel
    if (this.panel && small()) this.math = false
    this.updateLayout()
  }
  private showMath() {
    this.math = !this.math
    if (this.math && small()) this.panel = false
    this.updateLayout()
  }
  private change = (e: CustomEvent<Partial<Settings>>) => {
    const patch = e.detail
    this.lab.settings = {
      ...this.lab.settings,
      ...patch,
      ...(patch.liquid ? withLiquid(patch.liquid) : {}),
    }
    this.lab.invalidate()
    this.requestUpdate()
  }
  private load(index: number) {
    this.index = (index + presets.length) % presets.length
    this.lab.settings = preset(this.index, this.lab.settings)
    this.lab.clear()
    this.popup = null
    this.requestUpdate()
  }
  private tool(tool: Tool) {
    this.lab.tool = tool
    if (small() && this.panel) this.togglePanel()
    this.popup = null
    this.hint(hints[tool])
  }
  private pause() {
    const sim = this.lab.sim
    sim.paused = !sim.paused
    this.lab.camera.auto = false
    this.requestUpdate()
  }
  private bullet() {
    this.lab.bullet()
    this.hint(
      this.lab.camera.auto ? 'Frozen orbit · B to stop · R to recenter' : 'Orbit stopped · Space to resume',
    )
  }
  private home() {
    this.lab.camera.reset()
    this.updateLayout()
  }
  private async fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await this.requestFullscreen()
    } catch {
      this.hint('Fullscreen is unavailable in this browser.')
    }
  }
  private sound = async () => {
    try {
      await this.lab.audio.toggle()
      this.requestUpdate()
    } catch {
      this.hint('Audio is unavailable in this browser.')
    }
  }
  private key = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const target = e.composedPath()[0]
    if (
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLInputElement && e.key.startsWith('Arrow'))
    )
      return
    if (e.key === 'Escape') {
      if (this.hiddenUI) this.hide()
      else this.menu(null)
      return
    }
    if (this.popup === 'help' && e.key !== '?') return
    const tool = tools[Number(e.key) - 1]
    if (tool) {
      this.tool(tool)
      return
    }
    switch (e.key.toLowerCase()) {
      case ' ':
        if (target instanceof HTMLButtonElement && target.matches(':focus-visible')) return
        if (!e.repeat) this.pause()
        break
      case 'b':
        this.bullet()
        break
      case 'r':
        this.home()
        break
      case 'h':
        this.hide()
        break
      case 'm':
        this.showMath()
        break
      case 'c':
        this.lab.snapshot()
        break
      case '.':
        this.lab.step()
        this.requestUpdate()
        break
      case '[':
        this.load(this.index - 1)
        break
      case ']':
        this.load(this.index + 1)
        break
      case '?':
        this.menu('help')
        break
      default:
        return
    }
    e.preventDefault()
  }
  private top() {
    const full = !!document.fullscreenElement
    const enabled = this.lab.audio.enabled
    return html`<header class="top">
      <div class="brand">${logo}Cascade</div>
      <button class="mobile-help" aria-label="Open controls" @click=${() => this.menu('help')}>
        ${logo}
      </button>
      <div class="preset">
        <div class="glass chooser">
          ${action('left', 'Previous preset', () => this.load(this.index - 1), 17)}
          <button
            class="scene"
            aria-expanded=${this.popup === 'presets'}
            @click=${() => this.menu('presets')}
          >
            ${icon('scene', 18)} ${presets[this.index]!.name} ${icon('down', 15)}
          </button>
          ${action('right', 'Next preset', () => this.load(this.index + 1), 17)}
        </div>
        ${
          this.popup === 'presets'
            ? html`<div class="glass choices">
                ${presets.map(
                  (item, i) =>
                    html` <button aria-pressed=${this.index === i} @click=${() => this.load(i)}>
                      <span>${item.name}<small>${item.description}</small></span
                      >${this.index === i ? icon('check', 16) : ''}
                    </button>`,
                )}
              </div>`
            : nothing
        }
      </div>
      <div class="glass utilities">
        ${action(enabled ? 'sound' : 'mute', enabled ? 'Mute waterfall' : 'Enable waterfall audio', this.sound)}
        ${action('camera', 'Save PNG (C)', () => this.lab.snapshot())}
        ${action(full ? 'collapse' : 'expand', full ? 'Exit fullscreen' : 'Fullscreen', () => void this.fullscreen())}
      </div>
    </header>`
  }
  private dock() {
    const { sim, tool } = this.lab
    const text =
      this.message ||
      (sim.paused
        ? 'Time frozen · Drag to orbit · B for cinematic orbit'
        : tool === 'Skip' && sim.skips
          ? `${sim.skips} skips`
          : '')
    return html`<div class="glass dock" role="toolbar" aria-label="Interaction tools">
      ${text ? html`<div class="hint" role="status">${text}</div>` : nothing}
      ${tools.map((t, i) => html`<button class="tool" title=${hints[t] + ' (' + (i + 1) + ')'} aria-pressed=${tool === t} @click=${() => this.tool(t)}>${icon(t, 22)}${t}</button>`)}
      <div class="line"></div>
      <div class="transport">
        <button
          class="pause"
          aria-label=${sim.paused ? 'Resume' : 'Pause'}
          title="Play / pause (Space)"
          @click=${this.pause}
        >
          ${icon(sim.paused ? 'play' : 'pause', 21)}
        </button>
        ${sim.paused ? action('step', 'Advance one step (.)', () => this.lab.step(), 17) : nothing}
        <div class="speed">
          <button
            title="Time scale"
            aria-expanded=${this.popup === 'rates'}
            @click=${() => this.menu('rates')}
          >
            ${sim.speed}× ${icon('down', 15)}
          </button>
          ${
            this.popup === 'rates'
              ? html`<div class="glass rates">
                  ${[0.05, 0.1, 0.25, 0.5, 1, 2].map(
                    (speed) =>
                      html` <button
                        aria-pressed=${speed === sim.speed}
                        @click=${() => {
                          sim.speed = speed
                          this.menu(null)
                        }}
                      >
                        ${speed}×
                      </button>`,
                  )}
                </div>`
              : nothing
          }
        </div>
      </div>
    </div>`
  }
  private shortcuts() {
    return html`<div class="scrim" @click=${() => this.menu(null)}>
      <section
        class="glass help"
        role="dialog"
        aria-modal="true"
        aria-label="Controls"
        @click=${(e: Event) => e.stopPropagation()}
      >
        <header>
          <h2>${icon('keys')}Controls</h2>
          ${action('close', 'Close', () => this.menu(null))}
        </header>
        <p>
          Select Splash, flick across the pool, then press B mid-flight. Zoom through the suspended droplets
          or advance time one step at a time.
        </p>
        ${help.map(([label, key]) => html`<div>${label}<kbd>${key}</kbd></div>`)}
        <footer>
          <button
            @click=${() => {
              this.home()
              this.menu(null)
            }}
          >
            ${icon('focus', 17)} Recenter
          </button>
          <button
            @click=${() => {
              this.bullet()
              this.menu(null)
            }}
          >
            ${icon('atom', 17)} Frozen orbit
          </button>
        </footer>
        <div class="mobile-options">
          ${action(this.lab.audio.enabled ? 'sound' : 'mute', 'Toggle audio', this.sound)}
          ${action('expand', 'Toggle fullscreen', () => void this.fullscreen())}
          ${action('hide', 'Hide controls', () => this.hide())}
        </div>
      </section>
    </div>`
  }
  protected override render() {
    const { lab } = this
    const sim = lab.sim
    return html`
      <canvas
        tabindex="0"
        aria-label="Interactive waterfall. Press question mark for controls."
        class=${lab.tool === 'Orbit' ? 'orbit' : ''}
        @pointerdown=${(e: PointerEvent) => {
          this.menu(null)
          lab.down(e)
        }}
        @pointermove=${lab.move}
        @pointerup=${lab.up}
        @pointercancel=${lab.up}
        @wheel=${lab.wheel}
        @contextmenu=${(e: Event) => e.preventDefault()}
      ></canvas>
      ${this.error || !lab.ready ? html`<div class="loading"><p role="status">${icon('droplet', 18)}${this.error || 'Preparing the falls…'}</p></div>` : nothing}
      ${
        this.hiddenUI
          ? html`<button class="glass show-ui square" aria-label="Show controls" @click=${this.hide}>
              ${icon('eye')}
            </button>`
          : html`
              <div class="veil"></div>
              ${this.top()}
              ${
                this.panel
                  ? html`<flow-inspector
                      .settings=${lab.settings}
                      @tune=${this.change}
                      @minimize=${this.togglePanel}
                      @reset-all=${() => this.load(this.index)}
                    ></flow-inspector>`
                  : html`<button class="glass reopen" @click=${this.togglePanel}>
                      ${icon('sliders', 17)}Simulation
                    </button>`
              }
              <aside class="info">
                ${this.math ? html`<live-math .settings=${lab.settings} .time=${sim.time} .particles=${sim.bodies.length} .skips=${sim.skips}></live-math>` : nothing}
                <button class="glass math-button" aria-expanded=${this.math} @click=${this.showMath}>
                  ${icon('math')} Live math ${icon(this.math ? 'down' : 'up', 14)}
                </button>
                <div class="stats">
                  <i></i
                  ><span>${this.error ? 'Preview' : lab.ready ? 'WebGPU' : 'Starting'}</span>
                  ${lab.ready ? html`<span>${sim.paused && !lab.camera.auto ? 'Paused' : lab.fps + ' FPS'}</span><span>${this.canvas.width} × ${this.canvas.height}</span>` : nothing}
                </div>
              </aside>
              ${this.dock()}
              <div class="glass corner">
                ${action('focus', 'Reset camera (R)', () => this.home())}
                ${action('keys', 'Keyboard shortcuts (?)', () => this.menu('help'))}
                ${action('hide', 'Hide interface (H)', () => this.hide())}
              </div>
              ${this.popup === 'help' ? this.shortcuts() : nothing}
            `
      }
    `
  }
}
customElements.define('cascade-lab', CascadeLab)
