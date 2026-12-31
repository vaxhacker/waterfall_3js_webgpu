import { scriptDialog } from '@waterfallsim/sdk/automation'
import { pictureCommands } from '@phosphor/sdk/automation'
import { DisplayControl } from '@waterfallsim/studio/scene/display-control'
import '@waterfallsim/studio/ui/action'
import '@waterfallsim/studio/ui/performance'
import type { StudioPerformance } from '@waterfallsim/studio/ui/performance'
import { VideoInput, Output } from '@phosphor/sdk/live'
import { html, svg, LitElement, nothing } from 'lit'
import { Desktop } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { claimed, editsText } from '@waterfallsim/sdk/input/focus'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { Editor } from '@phosphor/sdk/editor'
import { Light } from '@phosphor/sdk/light'
import { Picture, type Key } from '@phosphor/sdk/model'
import { bands, triggers, silence, respond } from '@phosphor/sdk/music'
import { Player, maxBoost } from '@phosphor/sdk/player'
import styles from './studio.css'

const stamp = (s: number) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0')
const mark = svg`<svg aria-hidden="true" width="38" height="38" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.4">
  ${Array.from({ length: 9 }, (_, i) => svg`<ellipse cx="20" cy="20" rx="9" ry="18" transform=${'rotate(' + i * 20 + ' 20 20)'}/>`)}
</svg>`

export class Phosphor extends LitElement {
  static override styles = [...foundation, styles]
  private get find() {
    return requiredElements(this.renderRoot)
  }
  private desk = new Desktop(this, () => this.find('#sculpt').focus())
  private picture = new Picture(() => this.requestUpdate())
  private player = new Player(() => this.requestUpdate())
  private input = new VideoInput(() => this.requestUpdate())
  private output = new Output(
    this.player,
    () => this.find<HTMLCanvasElement>('#stage'),
    () => this.requestUpdate(),
  )
  readonly automation = pictureCommands(this.picture)
  private editor = new Editor(
    this.picture,
    this.input,
    this.output,
    key => void this.reveal(key),
    scriptDialog(this.automation, 'look({name: "Split geode"})\nresponse({model: "Ricochet", strength: 92})'),
    () => this.requestUpdate(),
  )
  private light!: Light
  private display = new DisplayControl(() => {
    this.dirty = true
  }, 'phosphor.display.v1')
  private get performancePanel() {
    return this.find<StudioPerformance>('studio-performance')
  }
  private reduce = matchMedia('(prefers-reduced-motion: reduce)')
  private held = false
  private showVolume = false
  private heldLevels = silence()
  private performing = false
  private native = false
  private previous = 0
  private frame = 0
  private dirty = true
  private resize = new ResizeObserver(() => {
    this.dirty = true
  })
  private scope = new AbortController()

  constructor() {
    super()
    this.desk.install(
      {
        id: 'sculpt',
        title: 'Light sculptor',
        icon: 'sliders',
        width: 368,
        view: () => this.editor.view(),
        closed: () => this.editor.finish(),
      },
      {
        id: 'sensors',
        title: 'Sens0R',
        icon: 'sound',
        width: 368,
        view: () => this.sensors(),
      },
      {
        id: 'explorer',
        title: 'Explorer',
        icon: 'explorer',
        width: 386,
        view: () => this.editor.view(true),
        closed: () => this.editor.finish(),
      },
    )
    this.addEventListener('keydown', this.shortcut)
  }
  private shortcut = (e: KeyboardEvent) => {
    if (claimed(e) || this.performancePanel.active) return
    if (e.key === 'Escape') {
      if (this.picture.dragging) this.editor.finish()
      else if (this.showVolume) {
        this.showVolume = false
        this.requestUpdate()
        this.find('#volume-menu').focus()
      } else if (this.performing) void this.perform()
      else if (this.desk.active) this.desk.close(this.desk.active)
      return
    }
    if (e.altKey || editsText(e)) return
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault()
      this.travel(e.shiftKey)
    }
  }
  override connectedCallback() {
    super.connectedCallback()
    this.scope = new AbortController()
    const { signal } = this.scope
    document.addEventListener(
      'visibilitychange',
      () => {
        this.display.suspend()
        this.dirty = true
      },
      { signal },
    )
    // A click on the picture leaves the focus on the page itself.
    document.addEventListener(
      'keydown',
      e => {
        if (e.target === document.body) this.shortcut(e)
      },
      { signal },
    )
    window.addEventListener('blur', () => this.editor.finish(), { signal })
    window.addEventListener(
      'pagehide',
      e => {
        this.editor.finish()
        this.output.stop()
        this.input.stop()
        if (this.player.picking || this.player.listening) this.player.unshare()
        if (!e.persisted) this.player.close()
        else if (this.player.playing || this.player.starting) void this.player.toggle()
      },
      { signal },
    )
    document.addEventListener(
      'fullscreenchange',
      () => {
        if (this.native && !document.fullscreenElement) this.restore()
      },
      { signal },
    )
    this.reduce.addEventListener('change', () => this.requestUpdate(), { signal })
    if (this.hasUpdated) this.attach()
  }
  override disconnectedCallback() {
    this.scope.abort()
    cancelAnimationFrame(this.frame)
    this.editor.close()
    this.resize.disconnect()
    this.output.stop()
    this.input.stop()
    this.player.close()
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.attach()
    void this.desk.open('sculpt')
  }
  private attach() {
    const canvas = this.find<HTMLCanvasElement>('#stage')
    this.light = new Light(canvas, this.display)
    this.resize.observe(canvas)
    if (window !== window.top) {
      // Folding the host window must release devices, including grants
      // still in flight. Switching to another tab is not a fold.
      const folded = new IntersectionObserver(entries => {
        if (entries.at(-1)?.isIntersecting !== false) return
        if (this.output.active) this.output.stop()
        if (this.input.feed?.stream || this.input.pending) this.input.stop()
        if (this.player.picking || this.player.listening) this.player.unshare()
      })
      folded.observe(this)
      this.scope.signal.addEventListener('abort', () => folded.disconnect(), { once: true })
    }
    if (!this.player.duration) void this.player.load()
    this.frame = requestAnimationFrame(this.tick)
  }
  protected override updated() {
    this.dirty = true
  }
  private tick = (now: number) => {
    this.frame = requestAnimationFrame(this.tick)
    const reduced = this.reduce.matches
    const span = now - this.previous
    const idle =
      !this.player.playing &&
      !this.player.listening &&
      !this.input.feed &&
      (reduced || this.held || !this.picture.value.drift)
    if (idle || this.held) this.display.suspend()
    if (!this.dirty && (idle || (reduced && span < 125) || !this.display.allow(now))) return
    const start = performance.now()
    this.previous = now
    const dt = Math.min(0.1, span / 1000)
    const model = this.picture.response
    const levels = this.player.read(
      !this.held && this.picture.value.strength > 0 && model.moves.some(move => move[1] === 'trace'),
    )
    if (!this.performing)
      for (const key of [...bands, ...triggers]) {
        for (const meter of this.renderRoot.querySelectorAll<HTMLElement>('[data-meter="' + key + '"]'))
          meter.style.transform = 'scaleX(' + levels[key] + ')'
      }
    if (!this.performing && this.player.listening) {
      const db = this.player.inputDb
      const value = this.find('#input-db')
      const text = db < -90 ? 'Silent' : Math.round(db) + ' dBFS'
      if (value.textContent !== text) value.textContent = text
      this.find('#tab-response').style.transform =
        'scaleX(' + Math.max(levels.bass, levels.mid, levels.high) + ')'
      const hint = this.find('#tab-hint')
      const message = this.held
        ? 'Release Hold to move the picture.'
        : !this.picture.value.strength
          ? 'Raise Strength in Light sculptor.'
          : db < -90
            ? 'Play sound in the shared tab.'
            : 'Boost changes visuals only.'
      if (hint.textContent !== message) hint.textContent = message
    }
    if (!this.held || this.dirty) {
      if (!this.held) this.heldLevels = levels
      const scene = this.picture.value
      const motion = respond(model, this.heldLevels, scene.strength * (reduced ? 0.2 : 1))
      if (idle && !this.held) this.light.rest()
      this.light.draw(scene, motion, this.held ? 0 : dt, reduced, this.input, this.heldLevels.trace)
      this.output.draw()
      if (!this.held && !idle)
        this.display.submit(now, start, this.find<HTMLCanvasElement>('#stage'), !reduced)
      const pad = this.renderRoot.querySelector<HTMLCanvasElement>('#lens canvas')
      if (!this.performing && pad?.getClientRects().length) {
        const ctx = pad.getContext('2d')!
        const src = this.find<HTMLCanvasElement>('#stage')
        const scale = Math.min(pad.width / src.width, pad.height / src.height)
        const w = src.width * scale,
          h = src.height * scale
        ctx.clearRect(0, 0, pad.width, pad.height)
        ctx.drawImage(src, (pad.width - w) / 2, (pad.height - h) / 2, w, h)
      }
    }
    if (!this.performing && !this.player.listening) {
      const at = this.player.position
      const seek = this.find<HTMLInputElement>('#wave input')
      seek.value = String(at)
      this.find('#wave').style.setProperty('--elapsed', (100 * at) / (this.player.duration || 1) + '%')
      const clock = this.find('#clock')
      if (clock.textContent !== stamp(at)) {
        clock.textContent = stamp(at)
        seek.setAttribute('aria-valuetext', stamp(at))
      }
    }
    this.dirty = false
  }
  private travel(redo: boolean) {
    this.editor.finish()
    this.picture.travel(redo)
  }
  private launch(id: string) {
    this.editor.finish()
    void this.desk.open(id)
  }
  private async reveal(key: Key) {
    this.editor.locate(key)
    await this.desk.open('sculpt', async current => {
      await this.updateComplete
      if (!current()) return
      const row = this.renderRoot.querySelector<HTMLElement>('.sculpt [data-key="' + key + '"]')
      if (!row || this.desk.active !== 'sculpt') return
      const control = row.querySelector<HTMLElement>('[aria-pressed=true], input, select')
      control?.focus({ preventScroll: true })
      row.scrollIntoView({ block: 'nearest' })
    })
  }
  private restore() {
    this.native = this.performing = false
    this.requestUpdate()
    void this.updateComplete.then(() => this.find('#perform').focus())
  }
  private async perform() {
    this.editor.finish()
    if (this.performing) {
      if (this.native && document.fullscreenElement) await document.exitFullscreen()
      this.restore()
      return
    }
    this.showVolume = false
    this.performing = true
    this.requestUpdate()
    // The same view works in an embedded browser without fullscreen permission.
    try {
      await document.documentElement.requestFullscreen()
      this.native = true
    } catch {
      this.native = false
    }
    this.find('#leave').focus({ preventScroll: true })
  }
  private toolbar() {
    const history = this.picture.history
    return html`<nav aria-label="Workspace" ?hidden=${this.performing}>
      <div class="brand">${mark}<b>PHOSPHOR</b><span>WaterfallSim</span></div>
      <div class="actions">
        ${this.desk.apps.map(
          app => html`<button id=${app.id} aria-pressed=${this.desk.isOpen(app.id)}
          title=${app.title} aria-label=${app.title} @click=${() => this.launch(app.id)}>
          ${icon(app.icon, 18)}<span>${app.title}</span></button>`,
        )}
        <i class="line"></i>
        <button title="Undo picture edit" aria-label="Undo" ?disabled=${!history.canUndo} @click=${() => this.travel(false)}>${icon('undo', 17)}</button>
        <button title="Redo picture edit" aria-label="Redo" ?disabled=${!history.canRedo} @click=${() => this.travel(true)}>${icon('redo', 17)}</button>
        <i class="line"></i>
        <flow-action symbol="meter" variant="glass" label="Performance"
          title="Performance" hint="Device limits, timing and benchmark"
          @click=${() => {
            this.editor.finish()
            this.performancePanel.open()
          }}></flow-action>
        <button aria-pressed=${this.held} title="Hold picture · Music keeps playing" aria-label="Hold picture"
          @click=${() => {
            this.held = !this.held
            this.requestUpdate()
          }}>${icon(this.held ? 'play' : 'pause', 16)}<span>Hold</span></button>
        <button id="perform" title="Full screen" aria-label="Full screen" @click=${this.perform}>${icon('expand', 18)}<span>Full screen</span></button>
      </div>
    </nav>`
  }
  private boost(panel = false) {
    const p = this.player
    return html`<div class="boost">
        <label>Boost
          ${rangeInput({
            label: panel ? 'Sens0R boost' : 'Visual boost',
            tip: 'Boost Sens0R without changing speaker or stream volume.',
            min: 0,
            max: maxBoost,
            step: 1,
            unit: 'dB',
            value: p.boost,
            change: n => {
              p.boost = n
            },
          })}
          <output>${p.boost ? '+' : ''}${p.boost} dB</output>
        </label>
        <button title="Reset visual boost to 0 dB" aria-label=${panel ? 'Reset Sens0R boost' : 'Reset visual boost'} ?disabled=${!p.boost} @click=${() => {
          p.boost = 0
        }}>${icon('reset', 16)}</button>
      </div>`
  }
  private sensors() {
    const p = this.player
    return html`<div class="panel sensors">
      <div class="source-buttons">
        <strong>${p.listening ? 'Tab audio' : p.name}</strong>
        <button ?disabled=${p.busy || p.picking} @click=${() => p.share()}>
          ${p.listening ? 'Disconnect tab' : p.picking ? 'Choose tab…' : 'Share tab audio'}
        </button>
      </div>
      <p class="help">${p.listening ? 'Boost changes the picture only. Leave your speakers at a comfortable volume.' : 'For Spotify Web Player or YouTube, choose the playing browser tab and enable Share tab audio. Use Video FX for pictures.'}</p>
      ${p.listening ? this.boost(true) : nothing}
      <div class="levels">
        <span></span><b>Level</b><b>Hit</b>
        ${bands.map(
          (key, i) => html`<span>${['Bass', 'Mid', 'High'][i]}</span>
          <span class="bar"><i data-meter=${key}></i></span>
          <span class="bar"><i data-meter=${triggers[i]}></i></span>`,
        )}
      </div>
      <p class="help">Level follows held notes. Hit shows new attacks. If the bars stay full, lower Boost.</p>
      <strong class="response">${this.picture.response.name} · ${this.picture.value.strength}%</strong>
      <p class="help">${this.held ? 'Release Hold to move the picture.' : !this.picture.value.strength ? 'Raise Strength to reconnect the music.' : this.picture.response.tip}</p>
    </div>`
  }
  private transport() {
    const p = this.player
    if (p.listening)
      return html`<footer class="shared" aria-label="Player" ?hidden=${this.performing}>
      <div class="tab-signal">
        <div><b>Tab audio</b><span id="input-db" title="Input peak before boost"></span></div>
        <div class="tab-meter" title="Sens0R response after boost"><i id="tab-response"></i></div>
        <small id="tab-hint" role="status"></small>
      </div>
      ${this.boost()}
      <button id="stop-tab" @click=${() => p.unshare()}>Stop listening</button>
    </footer>`
    const play = p.playing || p.starting ? 'Pause' : 'Play'
    const file = (e: Event) => {
      const input = e.currentTarget as HTMLInputElement
      const chosen = input.files?.[0]
      if (chosen) void p.load(chosen)
      input.value = ''
    }
    const status = p.busy
      ? 'Reading audio…'
      : p.starting
        ? 'Starting…'
        : p.playing
          ? !p.volume
            ? 'Volume at zero'
            : 'Playing'
          : p.position
            ? 'Paused'
            : p.demo
              ? 'Demo track'
              : 'Local file'
    return html`<footer aria-label="Player" ?hidden=${this.performing}>
      <button id="play" aria-label=${play} title=${play} ?disabled=${!p.duration || p.picking} @click=${() => p.toggle()}>
        ${icon(play === 'Play' ? 'play' : 'pause', 22)}</button>
      <div class="track"><b title=${p.name}>${p.name}</b><small role="status">${status}</small></div>
      <div class="timeline">
        <time id="clock"></time>
        <div id="wave">
          ${[false, true].map(
            played => svg`<svg class=${played ? 'played' : 'remaining'} aria-hidden="true" viewBox="0 0 720 40" preserveAspectRatio="none">
            <path d=${p.path} fill="none" stroke="currentColor" stroke-width="1.8"/></svg>`,
          )}
          <input type="range" aria-label="Seek" min="0" step=".01" max=${p.duration} ?disabled=${!p.duration}
            @input=${(e: Event) => p.seek((e.currentTarget as HTMLInputElement).valueAsNumber)}>
        </div>
        <time>${stamp(p.duration)}</time>
      </div>
      <button title="Loop" aria-label="Loop" aria-pressed=${p.repeat} @click=${() => p.loop()}>${icon('repeat', 18)}</button>
      <button id="volume-menu" title="Volume" aria-label="Volume" aria-expanded=${this.showVolume}
        @click=${() => {
          this.showVolume = !this.showVolume
          this.requestUpdate()
        }}>${icon(p.volume ? 'sound' : 'mute', 17)}</button>
      <div class="volume" ?data-open=${this.showVolume}>${icon(p.volume ? 'sound' : 'mute', 17)}
        ${rangeInput({ label: 'Playback volume', tip: 'Output volume', min: 0, max: 100, step: 1, unit: '%', value: p.volume, change: n => p.level(n) })}
      </div>
      <input type="file" id="recording" hidden accept="audio/*" @change=${file}>
      <button id="listen" aria-label="Listen to tab" title="For Spotify Web Player, YouTube or any shareable source, choose its browser tab and enable Share tab audio."
        ?disabled=${p.busy || p.picking} @click=${() => {
          this.showVolume = false
          void p.share()
        }}>
        ${icon('video', 18)}<span>${p.picking ? 'Choose tab…' : 'Listen to tab'}</span></button>
      <button id="load" ?disabled=${p.picking} title="Load local audio" aria-label="Load audio" @click=${() => this.find('#recording').click()}>
        ${icon('folder', 18)}<span>Load audio</span></button>
      ${!p.demo ? html`<button id="demo" title="Restore demo track" aria-label="Restore demo track" @click=${() => p.load()}>${icon('reset', 18)}</button>` : nothing}
      ${p.error ? html`<span role="alert">${p.error}</span>` : nothing}
    </footer>`
  }
  protected override render() {
    return html`
      <canvas id="stage" aria-label="Live light sculpture" role="img" inert
        ?data-docked=${!!this.desk.active && !this.performing} ?data-full=${this.performing}></canvas>
      ${this.toolbar()}
      <studio-performance .display=${this.display} renderer="Canvas 2D"></studio-performance>
      ${this.desk.windows(this.performing)}
      ${this.transport()}
      <div class="live-status">
        ${this.input.feed?.stream || this.input.pending ? html`<button @click=${() => this.input.stop()}>Disconnect video</button>` : nothing}
        ${this.output.active ? html`<button @click=${() => this.output.stop()}>${this.output.connected ? 'Stop stream' : 'Cancel stream'}</button>` : nothing}
      </div>
      <button id="leave" aria-label="Exit full screen" ?hidden=${!this.performing} @click=${this.perform}>
        ${icon('collapse', 20)}</button>`
  }
}
