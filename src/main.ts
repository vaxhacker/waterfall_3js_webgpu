import './ui/probe'
import './ui/objects'
import { retune } from './sim/modulation'
import type { Reading } from './gpu/probe'
import { readShare } from './sim/share'
import { resumeAfterReload } from './ui/release'
import { TourPlayer, parseTour, sceneIndex, cueSettings, type Tour } from './sim/tours'
import { defaultSlides, SlideTrack, type SlideOptions } from './sim/slides'
import { present } from './ui/slides'
import { LitElement, html, nothing } from 'lit'
import { Lab } from './lab'
import {
  palette,
  type Parameter,
  preset,
  presets,
  tools,
  withLiquid,
  type Settings,
  type Tool,
} from './sim/settings'
import { icon, logo } from './ui/icons'
import { action, shared } from './ui/shared'
import { style } from './ui/style'
import './ui/pour'
import './ui/tip'
import './ui/inspector'
import './ui/math'
import './ui/browser'
import { randomScene, type Shuffle } from './sim/config'
import './ui/studio'
import type { SceneStudio, StudioMode } from './ui/studio'

const hints: Record<Tool, string> = {
  Orbit: 'Drag to orbit · Scroll to zoom · Shift + drag to pan',
  Pour: 'Hold and drag over the pool to pour',
  Splash: 'Click or flick to toss water · B freezes and orbits the spray',
  Skip: 'Click to aim or drag across the pool to skip a stone',
  Float: 'Drop or flick a ball · Choose its material in Fluid → Stones & balls',
  Stick: 'Click the pool to toss a stick · Drag to place it',
}
const help = [
  ['Orbit, zoom, pan', 'Drag · Scroll · Shift + drag'],
  ['Orbit with any tool', 'Alt + drag'],
  ['Select tool', '1 – 6'],
  ['Fly · Lift · Boost', 'WASD · Q/E · Shift'],
  ['Turn upside down', 'I'],
  ['Randomize · Scene JSON', 'X · J'],
  ['Pause or resume', 'Space'],
  ['Step 1/120 second', '.'],
  ['Freeze and orbit droplets', 'B'],
  ['Reset camera', 'R'],
  ['Previous or next scene', '[  ]'],
  ['Show equations', 'M'],
  ['Probe pixel and surface', 'P'],
  ['Capture PNG', 'C'],
  ['Hide or show controls', 'H'],
  ['Keyboard shortcuts', '?'],
]
const small = () => matchMedia('(max-width:810px), (max-height:550px)').matches
type Popup = 'slides' | 'presets' | 'rates' | 'pour' | 'objects' | 'help' | null

export class CascadeLab extends LitElement {
  static override styles = [shared, style]
  private readonly lab = new Lab()
  private get index() {
    return this.lab.index
  }
  private get studio() {
    return this.renderRoot.querySelector<SceneStudio>('scene-studio')!
  }
  private open(mode: StudioMode) {
    this.popup = null
    this.lab.keys.clear()
    void this.studio.open(mode, mode === 'json' ? this.lab.json() : '', (text) => {
      this.resetTrack()
      this.lab.applyScene(text)
      this.requestUpdate()
    })
    this.requestUpdate()
  }
  private shuffle(e: CustomEvent<Shuffle>) {
    this.resetTrack()
    const { index, settings } = randomScene(this.lab.settings, e.detail)
    this.lab.index = index
    this.lab.settings = settings
    this.lab.clear()
    this.requestUpdate()
  }
  private flip() {
    this.resetTrack()
    this.lab.settings = { ...this.lab.settings, inverted: !this.lab.settings.inverted }
    this.popup = null
    this.updateLayout()
  }
  private stick(action: 'Fire' | 'Pool' | 'Lift') {
    const { hearth } = this.lab.sim
    if (action === 'Lift') hearth.lift()
    else hearth.toss(this.lab.live, action)
    this.lab.invalidate()
    this.requestUpdate()
  }
  private release = (event: KeyboardEvent) => this.lab.keys.delete(event.key.toLowerCase())
  private clearKeys = () => this.lab.keys.clear()
  private popup: Popup = null
  private panel = !small()
  private math = false
  private probing = false
  private reading: Reading | undefined
  private toggleProbe = () => {
    this.probing = !this.probing
    if (this.probing) this.lab.tool = 'Orbit'
    this.lab.probe = this.probing ? { x: 0.5, y: 0.5 } : undefined
    this.reading = undefined
    this.popup = null
    this.updateLayout()
  }
  private pointProbe = (e: PointerEvent) => {
    if (!this.probing || this.hiddenUI) return
    const rect = this.canvas.getBoundingClientRect()
    const p = { x: (e.clientX - rect.x) / rect.width, y: (e.clientY - rect.y) / rect.height }
    this.lab.probe = p
    const box = this.renderRoot.querySelector<HTMLElement & { reading: Reading }>('scene-probe')
    if (box && this.reading) box.reading = { ...this.reading, ...p }
  }
  private hiddenUI = false
  private error = ''
  private message = ''
  private timer = 0
  private slideshow = false
  private options: SlideOptions = matchMedia('(prefers-reduced-motion: reduce)').matches
    ? { ...defaultSlides, mode: 'Cut' }
    : defaultSlides
  private readonly track = new SlideTrack()
  private tour: TourPlayer | null = null
  private finalHold = 0
  private playTour(tour: Tour) {
    this.resetTrack()
    const player = (this.tour = new TourPlayer(tour))
    this.lab.index = sceneIndex(player.current.scene)
    this.lab.settings = cueSettings(player.current, this.lab.settings)
    this.lab.clear()
    this.lab.sim.paused = false
    this.slideshow = true
    this.finalHold = 0
    this.menu(null)
    this.hint(tour.name)
  }
  private destination: number | null = null
  private morphTo(index: number) {
    this.resetTrack()
    this.destination = index
    this.lab.sim.paused = false
    this.menu(null)
    this.lab.invalidate()
    this.requestUpdate()
  }
  private resetTrack() {
    if (this.tour) {
      this.tour = null
      this.slideshow = false
    }
    this.destination = null
    if (this.track.active) {
      this.lab.stage.cancel()
      present(this.canvas)
    }
    this.track.reset()
  }
  private toggleSlides() {
    const enable = !this.slideshow
    this.resetTrack()
    this.slideshow = enable
    if (this.slideshow) this.lab.sim.paused = false
    this.menu(null)
  }
  private advanceSlides = (dt: number) => {
    if (
      (!this.slideshow && this.destination === null) ||
      this.popup ||
      this.lab.sim.paused ||
      document.hidden ||
      this.studio.shadowRoot?.querySelector('dialog[open]')
    )
      return
    const manual = this.destination !== null
    const next = this.tour?.next
    if (this.tour && !next) {
      this.finalHold += dt
      if (this.finalHold >= this.tour.current.hold) {
        this.resetTrack()
        this.requestUpdate()
      }
      return
    }
    const options: SlideOptions = manual
      ? {
          ...this.options,
          hold: 0,
          mode: this.options.mode === 'Soft morph' ? 'Soft morph' : 'Cascade morph',
        }
      : (this.tour?.current ?? this.options)
    if (manual && options.out + options.in === 0) {
      options.in = options.out = 0.75
    }
    const frame = this.track.advance(
      Math.min(dt, 0.2),
      this.index,
      this.lab.settings,
      options,
      this.destination ?? (next ? sceneIndex(next.scene) : undefined),
      next && !this.track.active ? cueSettings(next, this.lab.settings) : undefined,
    )
    if (!frame) return
    this.lab.index = frame.index
    this.lab.settings = frame.settings
    this.lab.stage.transition(frame)
    if (frame.complete) {
      this.destination = null
      this.tour?.advance()
    }
    if (frame.swap) this.lab.invalidate()
    present(this.canvas, frame)
    this.requestUpdate()
  }
  private configure = (e: CustomEvent<SlideOptions>) => {
    this.options = e.detail
    this.resetTrack()
    this.requestUpdate()
  }
  private canvas!: HTMLCanvasElement
  private readonly updateLayout = () => {
    this.lab.offset = this.panel && !this.hiddenUI && !small()
    this.lab.invalidate()
    this.requestUpdate()
  }
  private readLink = async () => {
    const hash = location.hash
    if (!hash.startsWith('#scene=')) return
    try {
      const json = await readShare(hash)
      if (location.hash !== hash || !this.isConnected) return
      this.resetTrack()
      this.lab.applyScene(json)
      this.hint('Shared scene loaded')
    } catch {
      this.hint('This scene link is invalid or out of date.')
    }
  }
  protected override firstUpdated() {
    this.canvas = this.renderRoot.querySelector('canvas')!
    let resumed = false
    try {
      const snapshot = resumeAfterReload()
      if (snapshot) {
        const state = JSON.parse(snapshot)
        this.lab.applyScene(state.scene)
        if (state.tour) {
          const player = new TourPlayer(parseTour(JSON.stringify(state.tour)))
          for (let i = 0; i < player.tour.cues.length && i < state.position; i++) player.advance()
          this.tour = player
        }
        this.slideshow = !!state.slides
        if (state.options) this.options = state.options
        resumed = true
        this.hint('Updated · Scene restored')
      }
    } catch {
      this.hint('Updated · Unable to restore the previous scene')
    }
    this.lab.obscured = () => this.popup === 'presets' || this.popup === 'slides'
    this.lab.beforeRender = this.advanceSlides
    this.lab.onReading = (r) => {
      this.reading = r
      const box = this.renderRoot.querySelector<HTMLElement & { reading: Reading }>('scene-probe')
      if (box) box.reading = { ...r, ...this.lab.probe }
    }
    this.lab.onStats = () => this.requestUpdate()
    this.lab.needsLiveReadout = () =>
      this.math ||
      this.renderRoot.querySelector<import('./ui/inspector').FlowInspector>('flow-inspector')?.tab === 'LFO'
    this.lab.onNotice = (message) => this.hint(message)
    this.lab.onError = (message) => {
      console.error(message)
      this.error = message
      this.requestUpdate()
    }
    this.updateLayout()
    window.addEventListener('hashchange', this.readLink)
    const startup = async () => {
      if (!resumed) await this.readLink()
      if (this.isConnected) await this.lab.start(this.canvas)
    }
    void startup().catch((error) => this.lab.onError(String(error)))
    window.addEventListener('keydown', this.key)
    window.addEventListener('keyup', this.release)
    window.addEventListener('blur', this.clearKeys)
    window.addEventListener('resize', this.updateLayout)
    document.addEventListener('fullscreenchange', this.updateLayout)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    this.resetTrack()
    window.removeEventListener('hashchange', this.readLink)
    this.lab.dispose()
    clearTimeout(this.timer)
    window.removeEventListener('keydown', this.key)
    window.removeEventListener('keyup', this.release)
    window.removeEventListener('blur', this.clearKeys)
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
  private menu(name: Popup, e?: MouseEvent) {
    if (this.popup === 'slides')
      this.renderRoot.querySelector<HTMLButtonElement>('.slide-options')?.focus({ preventScroll: true })
    if (this.popup === 'presets')
      this.renderRoot.querySelector<HTMLButtonElement>('.scene')?.focus({ preventScroll: true })
    this.popup = this.popup === name ? null : name
    if (this.popup === 'presets' || this.popup === 'slides') this.lab.keys.clear()
    this.requestUpdate()
    if (e?.detail === 0 && this.popup && (name === 'presets' || name === 'slides')) {
      const host = name === 'presets' ? 'preset-browser' : 'slide-settings'
      void this.updateComplete.then(() => {
        this.renderRoot
          .querySelector(host)
          ?.shadowRoot?.querySelector<HTMLInputElement>('input')
          ?.focus({ preventScroll: true })
      })
    }
  }
  private hide() {
    if (this.probing) this.toggleProbe()
    this.hiddenUI = !this.hiddenUI
    this.popup = null
    this.updateLayout()
  }
  private togglePanel() {
    this.panel = !this.panel
    if (this.panel && small()) this.math = false
    this.updateLayout()
  }
  private async showMath(e?: MouseEvent) {
    this.math = !this.math
    if (this.math && small()) this.panel = false
    this.updateLayout()
    if (e?.detail) return
    await this.updateComplete
    const button = this.math
      ? this.renderRoot
          .querySelector('live-math')
          ?.shadowRoot?.querySelector<HTMLButtonElement>('[aria-selected=true]')
      : this.renderRoot.querySelector<HTMLButtonElement>('.math-button')
    button?.focus({ preventScroll: true })
  }
  private mapLFO = (event: CustomEvent<{ key: Parameter; bit: number }>) => {
    this.resetTrack()
    const { key, bit } = event.detail
    const routes = { ...this.lab.settings.routes }
    const mask = (routes[key] ?? 0) ^ bit
    if (mask) routes[key] = mask
    else delete routes[key]
    this.lab.settings = retune(this.lab.settings, { ...this.lab.settings, routes }, this.lab.sim.signalTime)
    this.lab.invalidate()
    this.requestUpdate()
  }
  private change = (e: CustomEvent<Partial<Settings>>) => {
    this.resetTrack()
    const patch = e.detail
    if (patch.hdr && !this.lab.hdrAvailable) {
      this.hint('HDR needs an HDR display and a browser with extended WebGPU output. Using SDR.')
      return
    }
    if (patch.intro !== undefined || patch.settle !== undefined) this.lab.camera.arrival = 0
    this.lab.settings = retune(
      this.lab.settings,
      {
        ...this.lab.settings,
        ...patch,
        ...(patch.theme ? palette(patch.theme) : {}),
        ...(patch.liquid
          ? {
              temperature: patch.liquid === 'Methane' ? -170 : 18,
              boilingPoint: patch.liquid === 'Methane' ? -161.5 : 100,
            }
          : {}),
        ...(patch.liquid ? withLiquid(patch.liquid) : {}),
      },
      this.lab.sim.signalTime,
    )
    if (patch.path) this.lab.camera.clock = 0
    if (
      patch.region ||
      patch.path === 'Upstream' ||
      (patch.riverEnabled !== undefined && this.lab.settings.path === 'Upstream')
    )
      this.lab.camera.frame(this.lab.settings)
    this.lab.invalidate()
    this.requestUpdate()
  }
  private load(index: number) {
    this.resetTrack()
    this.lab.index = (index + presets.length) % presets.length
    this.lab.settings = preset(this.index, this.lab.settings)
    this.lab.clear()
    this.menu(null)
    this.requestUpdate()
  }
  private tool(tool: Tool) {
    if (this.probing) this.toggleProbe()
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
    this.resetTrack()
    this.lab.settings = { ...this.lab.settings, path: 'Manual', roll: 0, inverted: false }
    this.lab.camera.frame(this.lab.settings)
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
    if ((this.popup === 'presets' || this.popup === 'slides') && e.key === 'Escape') {
      e.preventDefault()
      this.menu(null)
      return
    }
    if (this.popup === 'presets' || this.popup === 'slides') return
    if (
      e.composedPath().includes(this.studio) ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      (target instanceof HTMLInputElement && e.key.startsWith('Arrow'))
    )
      return
    if (e.key === 'Escape') {
      if (this.probing) this.toggleProbe()
      else if (this.hiddenUI) this.hide()
      else if (!this.popup && this.math) void this.showMath()
      else this.menu(null)
      return
    }
    if (this.popup === 'help' && e.key !== '?') return
    const tool = tools[Number(e.key) - 1]
    if (tool) {
      this.tool(tool)
      return
    }
    const key = e.key.toLowerCase()
    if (key === 'p' && !e.repeat) {
      this.toggleProbe()
      return
    }
    if (['w', 'a', 's', 'd', 'q', 'e'].includes(key)) {
      this.lab.keys.add(key)
      if (e.shiftKey) this.lab.keys.add('shift')
      e.preventDefault()
      return
    }
    switch (key) {
      case 'i':
        if (!e.repeat) this.flip()
        break
      case 'x':
        this.open('shuffle')
        break
      case 'j':
        this.open('json')
        break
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
  private sceneButtons() {
    return html`${action('shuffle', 'Randomize (X)', () => this.open('shuffle'))}
    ${action('json', 'View / copy scene JSON (J)', () => this.open('json'))}
    ${action('flip', 'Turn world upside down (I)', () => this.flip())}`
  }
  private top() {
    const full = !!document.fullscreenElement
    const enabled = this.lab.audio.enabled
    return html`<header class="top">
      <a
        class="brand"
        href="https://github.com/vaxhacker/waterfall_3js_webgpu"
        target="_blank"
        rel="noopener noreferrer"
        title="View source on GitHub"
        >${logo}Cascɐdè</a
      >
      <button class="mobile-help" aria-label="Open controls" @click=${() => this.menu('help')}>
        ${logo}
      </button>
      <div class="preset">
        <div class="glass chooser">
          ${action('left', 'Previous preset', () => this.load(this.index - 1), 17)}
          <button
            class="scene"
            aria-expanded=${this.popup === 'presets'}
            @click=${(e: MouseEvent) => this.menu('presets', e)}
          >
            ${icon('gallery', 16)} <span>${presets[this.index]!.name}</span
            ><small>${String(this.index + 1).padStart(2, '0')} / ${presets.length}</small
            >${icon(this.popup === 'presets' ? 'up' : 'down', 15)}
          </button>
          ${action('right', 'Next preset', () => this.load(this.index + 1), 17)}
          <button
            class="square slides"
            title=${this.tour ? `Stop tour · ${this.tour.tour.name}` : `Slideshow · ${this.options.hold} seconds per scene`}
            aria-label="Slideshow"
            aria-pressed=${!!this.slideshow}
            @click=${this.toggleSlides}
          >
            ${icon('slideshow', 17)}
          </button>
          <button
            class="square slide-options"
            aria-label="Slideshow settings"
            title="Slideshow settings"
            aria-expanded=${this.popup === 'slides'}
            @click=${(e: MouseEvent) => this.menu('slides', e)}
          >
            ${icon(this.popup === 'slides' ? 'up' : 'down', 15)}
          </button>
        </div>
      </div>
      <div class="glass utilities">
        <div class="studio-actions">${this.sceneButtons()}<span class="line"></span></div>
        ${action(enabled ? 'sound' : 'mute', enabled ? 'Mute waterfall' : 'Enable waterfall audio', this.sound)}
        ${action('camera', 'Save PNG (C)', () => this.lab.snapshot())}
        ${action(full ? 'collapse' : 'expand', full ? 'Exit fullscreen' : 'Fullscreen', () => void this.fullscreen())}
      </div>
    </header>`
  }
  private dock(live: Settings) {
    const { sim, tool } = this.lab
    const text =
      this.message ||
      (sim.paused
        ? 'Time frozen · Drag to orbit · B for cinematic orbit'
        : tool === 'Skip' && sim.skips
          ? `${sim.skips} skips`
          : '')
    return html`<div class="glass dock" role="toolbar" aria-label="Interaction tools">
      ${
        tool === 'Stick'
          ? html`<div class="hint wood">
              <span
                >${sim.paused ? 'Paused' : sim.hearth.state} · ${Math.round(100 * sim.hearth.heat)}%</span
              >
              ${this.lab.settings.fire ? html`<button @click=${() => this.stick('Fire')}>Toss into fire</button>` : nothing}
              <button @click=${() => this.stick('Lift')}>
                ${sim.hearth.state === 'Heating' ? 'Pull out' : 'Pick up'}
              </button>
              <button @click=${() => this.stick('Pool')}>
                ${sim.hearth.heat > 0 ? 'Quench' : 'Toss into pool'}
              </button>
            </div>`
          : live.pourLocked && this.popup !== 'pour' && !this.message
            ? html`<div class="hint wood">
                <span>${live.nozzle} flowing</span
                ><button
                  @click=${() => this.change(new CustomEvent('tune', { detail: { pourLocked: false } }))}
                >
                  Stop pour
                </button>
              </div>`
            : text
              ? html`<div class="hint" role="status">${text}</div>`
              : nothing
      }
      ${tools.map(
        (t, i) =>
          html`<button
              class="tool"
              title=${hints[t] + ' (' + (i + 1) + ')'}
              aria-pressed=${tool === t}
              @click=${() => this.tool(t)}
            >
              ${icon(t, 22)}${t}</button
            >${
              t === 'Pour'
                ? html`<button
                    class="nozzle"
                    aria-label="Pour settings"
                    aria-expanded=${this.popup === 'pour'}
                    title="Pour settings"
                    @click=${() => {
                      if (this.probing) this.toggleProbe()
                      this.lab.tool = 'Pour'
                      if (small() && this.panel) this.togglePanel()
                      this.menu('pour')
                    }}
                  >
                    ${icon(this.popup === 'pour' ? 'down' : 'up', 13)}
                  </button>`
                : t === 'Float'
                  ? html`<button
                      class="nozzle"
                      aria-label="Object settings"
                      aria-expanded=${this.popup === 'objects'}
                      title="Choose a floating object"
                      @click=${() => {
                        if (this.probing) this.toggleProbe()
                        this.lab.tool = 'Float'
                        if (small() && this.panel) this.togglePanel()
                        this.menu('objects')
                      }}
                    >
                      ${icon(this.popup === 'objects' ? 'down' : 'up', 13)}
                    </button>`
                  : nothing
            }`,
      )}
      ${this.popup === 'objects' ? html`<object-controls .settings=${live} @tune=${this.change} @map-lfo=${this.mapLFO} @dismiss=${() => this.menu(null)}></object-controls>` : nothing}
      ${this.popup === 'pour' ? html`<pour-controls .settings=${live} @tune=${this.change} @map-lfo=${this.mapLFO} @dismiss=${() => this.menu(null)}></pour-controls>` : nothing}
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
            ${live.timeScale.toFixed(2)}× ${icon('down', 15)}
          </button>
          ${
            this.popup === 'rates'
              ? html`<div class="glass rates">
                  <flow-slider
                    param="timeScale"
                    .mask=${live.routes.timeScale ?? 0}
                    .value=${live.timeScale}
                    @tune=${this.change}
                    @map-lfo=${this.mapLFO}
                  ></flow-slider>
                  <div class="steps">
                    ${[0.05, 0.1, 0.25, 0.5, 1, 2].map(
                      (speed) =>
                        html` <button
                          aria-pressed=${speed === this.lab.settings.timeScale}
                          @click=${() => {
                            this.resetTrack()
                            this.lab.settings = { ...this.lab.settings, timeScale: speed }
                            this.lab.invalidate()
                            this.menu(null)
                          }}
                        >
                          ${speed}×
                        </button>`,
                    )}
                  </div>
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
        <a
          class="source"
          target="_blank"
          rel="noopener noreferrer"
          href="https://github.com/vaxhacker/waterfall_3js_webgpu"
          >Source on GitHub <span aria-hidden="true">↗</span></a
        >
        <div class="mobile-options">
          ${this.sceneButtons()}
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
    const live = lab.live
    const face = live.lettering === 'Match texture' ? live.look : live.lettering
    const vars = {
      display:
        face === 'PlayStation'
          ? '"Courier New",monospace'
          : face === 'Elden Ring'
            ? 'Georgia,"Times New Roman",serif'
            : 'inherit',
      caps: face === 'Elden Ring' ? 'small-caps' : 'normal',
      'title-shadow':
        face === 'PlayStation'
          ? '1px 2px 0 #12116d'
          : face === 'Elden Ring'
            ? '0 1px 3px #170d01,0 0 10px #ffca6c66'
            : 'inherit',
      aqua: `hsl(${live.accentHue} 83% 68%)`,
      tint: `${live.glassTint} ${live.glassSaturation}%`,
      opacity: live.glassOpacity / 100,
      sheen: live.glassShine / 100,
      rim: live.glassBorder / 100,
      blur: live.glassBlur + 'px',
      radius: live.roundness + 'px',
    }
    for (const [key, value] of Object.entries(vars)) this.style.setProperty('--' + key, String(value))
    return html`
      <control-tip></control-tip>
      <scene-studio @shuffle=${this.shuffle}></scene-studio>
      <canvas
        tabindex="0"
        aria-label="Interactive waterfall. Press question mark for controls."
        class=${this.probing ? 'probing' : lab.tool === 'Orbit' ? 'orbit' : ''}
        @pointerdown=${(e: PointerEvent) => {
          this.menu(null)
          if (this.probing) {
            this.pointProbe(e)
            return
          }
          if (e.shiftKey && live.bubbleRadius > 0) {
            const rect = this.canvas.getBoundingClientRect()
            this.change(
              new CustomEvent('tune', {
                detail: {
                  bubbleX: (100 * (e.clientX - rect.left)) / rect.width,
                  bubbleY: (100 * (e.clientY - rect.top)) / rect.height,
                },
              }),
            )
            return
          }
          lab.down(e)
        }}
        @pointermove=${this.probing ? this.pointProbe : lab.move}
        @pointerleave=${() => {
          if (this.probing) {
            this.lab.probe = undefined
            this.reading = undefined
            this.requestUpdate()
          }
        }}
        @pointerup=${lab.up}
        @pointercancel=${lab.up}
        @wheel=${lab.wheel}
        @contextmenu=${(e: Event) => e.preventDefault()}
      ></canvas>
      ${this.probing ? html`<scene-probe .reading=${this.reading}></scene-probe>` : nothing}
      <release-notice
        .snapshot=${() => JSON.stringify({ scene: lab.json(), tour: this.tour?.tour, position: this.tour?.position, slides: this.slideshow, options: this.options })}
        .busy=${() => !lab.ready || !!this.popup || !!this.studio?.shadowRoot?.querySelector('dialog[open]')}
      ></release-notice>
      ${
        this.error || !lab.ready
          ? html`<div class="loading">
              ${!this.error && !matchMedia('(prefers-reduced-motion: reduce)').matches ? html`<video aria-hidden="true" playsinline loop autoplay .muted=${true} poster="preview.webp" src="intro.webm"></video>` : nothing}
              <p role="status">${icon('droplet', 18)}${this.error || 'Preview · Preparing WebGPU…'}</p>
            </div>`
          : nothing
      }
      ${
        this.hiddenUI
          ? html`<button class="glass show-ui square" aria-label="Show controls" @click=${this.hide}>
              ${icon('eye')}
            </button>`
          : html`
              <div class="veil"></div>
              ${this.top()}
              ${this.popup === 'slides' ? html`<slide-settings .settings=${lab.settings} @play-tour=${(e: CustomEvent<Tour>) => this.playTour(e.detail)} .index=${this.index} .options=${this.options} .preview=${lab.ready ? lab.preview : undefined} @configure=${this.configure} @dismiss=${() => this.menu(null)}></slide-settings>` : nothing}
              ${
                this.popup === 'presets'
                  ? html`<preset-browser
                      .preview=${lab.ready ? lab.preview : undefined}
                      @dismiss=${() => this.menu(null)}
                      .index=${this.index}
                      @choose=${(e: CustomEvent<number>) => this.load(e.detail)}
                      @morph=${(e: CustomEvent<number>) => this.morphTo(e.detail)}
                    ></preset-browser>`
                  : nothing
              }
              ${
                this.panel
                  ? html`<flow-inspector
                      .time=${sim.signalTime}
                      .settings=${live}
                      @map-lfo=${this.mapLFO}
                      @tune=${this.change}
                      @upstream=${() => {
                        this.resetTrack()
                        this.lab.settings = {
                          ...this.lab.settings,
                          path: 'Upstream',
                          roll: 0,
                          inverted: false,
                        }
                        this.lab.camera.frame(this.lab.settings)
                        this.lab.camera.arrival = this.lab.settings.settle
                        this.updateLayout()
                      }}
                      @replay=${() => {
                        this.lab.camera.arrival = 0
                        this.lab.invalidate()
                      }}
                      @minimize=${this.togglePanel}
                      @reset-all=${() => this.load(this.index)}
                    ></flow-inspector>`
                  : html`<button class="glass reopen" @click=${this.togglePanel}>
                      ${icon('sliders', 17)}Simulation
                    </button>`
              }
              <aside class="info">
                ${this.math ? html`<live-math .signalTime=${sim.signalTime} .paused=${sim.paused} .base=${this.track.active ? undefined : lab.settings} @tune=${this.change} .settings=${live} @map-lfo=${this.mapLFO} .time=${sim.time} .particles=${sim.bodies.length} .skips=${sim.skips}></live-math>` : nothing}
                <div class="readouts">
                  <button class="glass math-button" aria-expanded=${this.math} @click=${this.showMath}>
                    ${icon('math')} Live math ${icon(this.math ? 'down' : 'up', 14)}
                  </button>
                  <button
                    class="glass square"
                    title="Probe · Follow the pointer (P). Surface labels are estimates."
                    aria-label="Probe"
                    aria-pressed=${this.probing}
                    @click=${this.toggleProbe}
                  >
                    ${icon('probe', 17)}
                  </button>
                </div>
                <div class="stats">
                  <i></i><span>${this.error ? 'Preview' : lab.ready ? 'WebGPU' : 'Starting'}</span>
                  ${lab.ready ? html`<span>${sim.paused && !lab.camera.auto ? 'Paused' : lab.fps + ' FPS'}</span><span>${this.canvas.width} × ${this.canvas.height}</span>` : nothing}
                </div>
              </aside>
              ${this.dock(live)}
              <div class="glass corner">
                <button
                  class="square"
                  title="Extended dynamic range"
                  aria-pressed=${lab.hdrActive}
                  aria-label="Toggle HDR"
                  @click=${() => this.change(new CustomEvent('tune', { detail: { hdr: !lab.hdrActive } }))}
                >
                  HDR
                </button>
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
