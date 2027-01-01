import { html } from 'lit'
import { indexedSelect, toggleButton } from '@waterfallsim/sdk/controls'
import { AutoFit } from '@waterfallsim/studio/scene/auto-fit'
import {
  deviceProfiles,
  profileNames,
  maxEdges,
  renderScales,
  frameCaps,
  type DeviceLimits,
  type DeviceProfile,
} from '@waterfallsim/studio/scene/device-budget'
import { handheldScreen, softwareAdapter } from '@waterfallsim/studio/graphics/first-device'
import { appleMobile } from '@waterfallsim/studio/graphics/mobile-start'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'

type Limits = Pick<DeviceLimits, 'quality' | 'edge' | 'fps' | 'renderScale'>
type Profile = DeviceProfile | 'Auto fit' | 'Custom'
const levels = ['Low', 'High', 'Ultra'] as const
const key = '4XSimulator.graphics.1'
const caps = frameCaps.map(f => (f ? f + ' FPS' : 'Display rate'))
const edges = maxEdges.map(n => (n ? n + ' px' : 'Native'))
const scales = renderScales.map(n => n + '%')

export function resolution(w: number, h: number, dpr: number, l: Limits) {
  const native = Math.min(dpr || 1, (l.edge || 8192) / Math.max(w, h))
  const ratio = Math.min((native * l.renderScale) / 100, Math.sqrt(16_000_000 / (w * h)))
  return { width: Math.max(1, Math.round(w * ratio)), height: Math.max(1, Math.round(h * ratio)) }
}

export class Graphics {
  private fit = new AutoFit(false)
  private profile: Profile = 'Auto fit'
  private custom: Limits = deviceProfiles.Balanced
  private software = false
  private label = ''
  private generation = 0
  private frames = 0
  private start = 0
  private last = 0
  private pixels = ''
  private rate = 0
  private saved = true
  private motion: boolean | undefined
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  adapter = 'Detecting graphics adapter…'
  detecting = false
  glow = true

  constructor(private readonly changed: (event?: string) => void) {
    try {
      const p = JSON.parse(localStorage.getItem(key) ?? 'null')
      if (p) {
        if (profileNames.includes(p.profile)) this.profile = p.profile
        if (
          p.profile === 'Custom' &&
          p.custom &&
          levels.includes(p.custom.quality) &&
          frameCaps.includes(p.custom.fps) &&
          renderScales.includes(p.custom.renderScale) &&
          maxEdges.includes(p.custom.edge)
        ) {
          this.profile = 'Custom'
          this.custom = p.custom
        }
        if (typeof p.motion === 'boolean') this.motion = p.motion
        this.glow = p.glow !== false
      }
    } catch {
      /* Local files may have storage disabled. */
    }
  }
  get limits(): Limits {
    return this.profile === 'Auto fit'
      ? this.fit.limits
      : this.profile === 'Custom'
        ? this.custom
        : deviceProfiles[this.profile]
  }
  get animated() {
    return this.motion ?? !this.reduced.matches
  }
  get globeSize() {
    return { Low: 216, High: 352, Ultra: 512 }[this.limits.quality]
  }
  get skySize() {
    return { Low: 600, High: 900, Ultra: 1260 }[this.limits.quality]
  }
  get interval() {
    return this.limits.fps ? 1000 / this.limits.fps : 0
  }
  private restart() {
    this.fit = new AutoFit(this.software, undefined, handheldScreen(), this.label, appleMobile())
    this.start = this.frames = this.last = this.rate = 0
  }
  async detect() {
    const run = ++this.generation
    this.detecting = true
    this.changed()
    let adapter: GPUAdapter | null | undefined
    try {
      // Only ask for the adapter. These views use Canvas 2D and don't need
      // a second GPU device or any of the waterfall rendering pipelines.
      const ask = () =>
        navigator.gpu?.requestAdapter(appleMobile() ? {} : { powerPreference: 'high-performance' })
      adapter = (await ask()) ?? (await ask())
    } catch {
      /* A denied or unavailable adapter still permits Canvas rendering. */
    }
    if (run !== this.generation) return
    const info = adapter?.info
    this.label = info?.description || [info?.vendor, info?.architecture].filter(Boolean).join(' ')
    this.software = !!adapter && softwareAdapter(adapter)
    this.adapter = adapter
      ? [this.software ? 'Software adapter' : 'WebGPU', this.label || 'Adapter detected'].join(' · ')
      : 'WebGPU unavailable'
    this.detecting = false
    this.restart()
    this.changed(this.adapter)
  }
  disconnect() {
    this.generation++
    this.detecting = false
    this.fit.suspend()
  }
  sample(now: number, canvas: HTMLCanvasElement) {
    if (now - this.last > 650 || !this.start) {
      this.start = now
      this.frames = 0
      this.fit.suspend()
    }
    this.last = now
    const pixels = canvas.width + ' × ' + canvas.height
    let update = pixels !== this.pixels
    this.pixels = pixels
    this.frames++
    if (now - this.start >= 900) {
      this.rate = Math.round((1000 * (this.frames - 1)) / (now - this.start))
      this.start = now
      this.frames = 1
      update = true
    }
    if (this.profile === 'Auto fit' && this.animated && this.fit.sample(now) === 'resize') {
      this.changed('Auto fit · ' + this.limits.quality + ' · ' + (this.limits.edge || 'Native'))
    } else if (update) this.changed()
  }
  private store(message: string) {
    const { edge, fps, quality, renderScale } = this.custom
    try {
      localStorage.setItem(
        key,
        JSON.stringify({
          profile: this.profile,
          custom: { edge, fps, quality, renderScale },
          motion: this.motion,
          glow: this.glow,
        }),
      )
      this.saved = true
    } catch {
      this.saved = false
    }
    this.changed(message)
  }
  private choose(profile: Profile) {
    this.profile = profile
    this.restart()
    this.store('Graphics profile · ' + profile)
  }
  private edit(change: Partial<Limits>) {
    this.custom = { ...this.limits, ...change }
    this.choose('Custom')
  }
  app(): DesktopApp {
    return {
      id: 'graphics',
      title: 'Graphics',
      icon: 'slideshow',
      width: 440,
      description: 'Detect the GPU and set detail, resolution, animation and frame rate.',
      view: () => {
        const l = this.limits
        const manual = (label: string, labels: string[], i: number, fn: (n: number) => void) =>
          html`<label>${label}${indexedSelect({ label }, labels, i, fn)}</label>`
        return html`<section class="instrument" data-panel="graphics" style="--mark:#9ce5ff;--plate:#162f46">
          <div class="card">
            <h3>Graphics adapter</h3>
            <strong>${this.adapter}</strong>
            <div class="row mono">
              <span>${this.pixels} px</span>
              <span>${!this.animated || performance.now() - this.last > 750 ? 'On demand' : this.rate ? this.rate + ' FPS' : 'Measuring…'}</span>
            </div>
            <small>Canvas 2D · ${this.profile} · ${l.quality} detail${this.profile === 'Auto fit' && this.animated ? ' · ' + this.fit.phase : ''}</small>
            <button ?disabled=${this.detecting} @click=${() => this.detect()}>${this.detecting ? 'Checking…' : 'Detect GPU again'}</button>
          </div>
          <h3>Device profile</h3>
          <button aria-pressed=${this.profile === 'Auto fit'} @click=${() => this.choose('Auto fit')}>Auto fit</button>
          <div class="grid">${profileNames.map(p => toggleButton({ text: p, pressed: p === this.profile }, () => this.choose(p)))}</div>
          <small>Auto fit uses Waterfall’s adapter check and measured frame times. Profiles change the picture while the simulation clock keeps its own speed.</small>
          <h3>Detail</h3>
          <div class="row">${levels.map(quality => toggleButton({ text: quality, pressed: l.quality === quality }, () => this.edit({ quality })))}</div>
          <small>Sky texture · ${this.skySize * 2} px wide. Planet surface · ${this.globeSize} px across.</small>
          <div class="grid">
            ${manual('Longest edge', edges, maxEdges.indexOf(l.edge), i => this.edit({ edge: maxEdges[i]! }))}
            ${manual('Render scale', scales, renderScales.indexOf(l.renderScale), i => this.edit({ renderScale: renderScales[i]! }))}
            ${manual('Frame cap', caps, frameCaps.indexOf(l.fps), i => this.edit({ fps: frameCaps[i]! }))}
            <label>Effects${toggleButton({ text: 'Star glow', pressed: this.glow }, () => {
              this.glow = !this.glow
              this.store('Star glow ' + (this.glow ? 'on' : 'off'))
            })}</label>
          </div>
          ${toggleButton({ text: 'Animate map', pressed: this.animated }, () => {
            this.motion = !this.animated
            this.restart()
            this.store('Map animation ' + (this.animated ? 'on' : 'off'))
          })}
          <small>${this.saved ? 'Preferences stay on this device.' : 'Browser storage unavailable. Changes apply for this session.'} Windows and text controls stay at screen resolution.</small>
          <button @click=${() => {
            this.motion = undefined
            this.glow = true
            this.choose('Auto fit')
          }}>Reset graphics</button>
        </section>`
      },
    }
  }
}
