import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, svg } from 'lit'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { rackActive, rackModules, rackPerformance, rackVoices, rackWires } from '@waterfallsim/studio/scene/video-rack'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { caseBadge, enamel, silk } from '@waterfallsim/studio/ui/video-badges'
import '@waterfallsim/studio/ui/device-power'
import '@waterfallsim/studio/ui/video-patch-bay'
import styles from './styles/video-rack.css'

// A stack of deflected sweeps, printed behind the controls on the RIFT panel.
const contour = svg`<svg class="contour" viewBox="0 0 220 145" preserveAspectRatio="none" aria-hidden="true">
  ${Array.from({length: 24}, (_, i) => {
    const y = i * 5 + 22
    return svg`<path d=${`M0 ${y} Q58 ${y - 34 + i} 80 ${y - 3} T115 ${y - 8 - 18 * Math.sin(i * .23)} T160 ${y - 14} T220 ${y - 15 + i}`}/>`
  })}
</svg>`

export class VideoRack extends InstrumentPanel {
  static override properties = {
    watchVideo: { attribute: false },
    live: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare watchVideo?: VideoFeed
  declare live?: Settings
  private feed: VideoFeed | undefined
  private stop: (() => void) | undefined

  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.stop?.()
    this.stop = this.feed = undefined
    super.disconnectedCallback()
  }
  protected override updated() {
    if (!this.isConnected || this.feed === this.watchVideo) return
    this.stop?.()
    this.stop = this.feed = undefined
    const canvas = this.renderRoot.querySelector('canvas')
    if (this.watchVideo && canvas) {
      this.feed = this.watchVideo
      this.stop = this.feed(canvas)
    }
  }
  private choose(i: number) {
    this.tune(rackPerformance(i, this.settings))
  }
  private knob(key: Parameter) {
    const [label, min, max] = controls[key]
    const live = this.live?.[key] ?? this.settings[key]
    const angle = 270 * (live - min) / (max - min)
    return html`<div class="dial" style=${'--live-turn:' + angle + 'deg'}>
      ${this.slider(key, label, undefined, true, undefined, undefined, live)}
    </div>`
  }
  private presets(voice: number) {
    return html`<section class="plate presets" aria-label="${appTitles.videorack} presets">
      ${caseBadge}
      <div class="program">
        <button type="button" aria-label="Previous performance" @click=${() => this.choose((voice + rackVoices.length - 1) % rackVoices.length)}>◀</button>
        <select aria-label="Rack performance" aria-description="Choose one preset to set the knobs and patch the cables." data-setting="rackVoice"
          @change=${(e: Event) => this.choose((e.target as HTMLSelectElement).selectedIndex)}>
          ${rackVoices.map(([name], i) => html`<option .selected=${i === voice} value=${i}>${String(i + 1).padStart(2, '0')} · ${name}</option>`)}
        </select>
        <button type="button" aria-label="Next performance" @click=${() => this.choose((voice + 1) % rackVoices.length)}>▶</button>
      </div>
      <div class="actions">
        <button type="button" data-tip="Restore the preset’s knobs and cables. Keep the mix, seed and modulation."
          @click=${() => this.choose(voice)}>Recall</button>
        <button type="button" data-tip="Shift the interference and carrier phase. Keep the patch."
          @click=${() => this.tune({ rackSeed: (this.settings.rackSeed + 137) % 1000 })}>Vary</button>
      </div>
    </section>`
  }
  private rift() {
    const s = this.settings
    return html`<section class="plate rift" aria-label="RIFT scan processor" ?data-muted=${s.rackRiftOff}>
      ${contour}
      <div class="strip">
        <b>RIFT</b>
        <button type="button" role="switch" aria-label="RIFT power" data-setting="rackRiftOff"
          aria-checked=${!s.rackRiftOff} aria-description="Bend the scan lines with the brightness of the live picture."
          @click=${() => this.tune(s.rackRiftOff
            ? { rackRiftOff: false, rackBypass: false, rackMix: s.rackMix || 80, rackLift: s.rackLift || 74 }
            : { rackRiftOff: true })}>
          <i></i>${s.rackRiftOff ? 'Off' : 'On'}
        </button>
        ${this.pin('rackRiftOff', 'Bypass RIFT')}
      </div>
      <div class="pair">${this.knob('rackLift')}${this.knob('rackLines')}</div>
    </section>`
  }
  private hold() {
    const s = this.settings
    return html`<button class="hold" type="button" aria-pressed=${s.rackFreeze} data-setting="rackFreeze"
      aria-label="Hold feedback frame" aria-description="Freeze the return. Turn Return twist to move the held frame above the live picture."
      @click=${() => this.tune(s.rackFreeze ? { rackFreeze: false } : {
        rackFreeze: true, rackBypass: false, rackLoopOff: false, rackMix: s.rackMix || 80, rackReturn: Math.max(65, s.rackReturn),
      })}>Hold</button>`
  }
  protected override render() {
    const s = this.settings, live = this.live ?? s
    const voice = Math.round(live.rackVoice), wire = Math.round(live.rackWire)
    const on = rackActive(live)
    return html`<div class="case" ?data-on=${on}>
      <div class="master">
        <div class="plate monitor">
          <div class="scope"><canvas role="img" aria-label="Stage video output"></canvas></div>
          <div class="tv">${enamel}<small><i></i>${s.rackBypass ? 'Bypass' : on ? 'On air' : 'Dry'}</small></div>
        </div>
        ${this.presets(voice)}
        <section class="plate mixer" aria-label="Master">
          <div class="strip">
            <b>Mix</b>
            <device-power console field="rackBypass" label="Rack" accessible="${appTitles.videorack} power"
              .enabled=${!s.rackBypass} .hint=${'Bypass the complete rack and keep the patch.'}
              @power-change=${(e: CustomEvent<boolean>) => this.tune({ rackBypass: !e.detail })}></device-power>
            ${this.pin('rackBypass', 'Bypass VideoRack')}
          </div>
          <div class="pair">${this.knob('rackMix')}${this.knob('rackSeed')}</div>
        </section>
        ${this.rift()}
      </div>
      <div class="rail">
        ${rackModules.map(
          ([name, a, b, mute], i) => html`<section class="plate p${i}" aria-label=${name} ?data-muted=${s[mute]}>
          <div class="mark">${silk(i)}<b>${name}</b></div>
          ${this.knob(a)}${this.knob(b)}
          <div class="cut">
            <button type="button" role="switch" data-setting=${mute} aria-checked=${!s[mute]}
              aria-label=${name + ' power'} aria-description=${'Switch ' + name + ' in or out without changing either knob.'} @click=${() => this.tune({ [mute]: !s[mute] })}>
              <i></i>${s[mute] ? 'OUT' : 'IN'}
            </button>${mute === 'rackLoopOff' ? this.hold() : nothing}${this.pin(mute, 'Bypass ' + name)}
          </div>
        </section>`
        )}
        <video-patch-bay .wire=${wire}></video-patch-bay>
      </div>
      <footer>${enamel}<strong>${(rackWires[wire] ?? rackWires[0])[0]}</strong>
        <span>${s.rackBypass ? 'Choose a preset or switch the rack on.' : !live.rackMix ? 'Raise Rack wet/dry.' : !on ? 'Switch in a circuit and turn up its level.' : 'Tap a jack or drag the gold plug.'}</span>
        <output>${s.rackBypass ? 'Bypass' : live.rackMix.toFixed(0) + '% wet'}</output>
      </footer>
    </div>`
  }
}
customElements.define('video-rack', VideoRack)
