import { accentTitle } from '@waterfallsim/studio/ui/accent-title'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, nothing, type PropertyValues } from 'lit'
import { hasMixture } from '@waterfallsim/studio/scene/liquid-mix'
import { controls, liquids, type Settings } from '@waterfallsim/studio/scene/settings'
import { tensionKeys } from '@waterfallsim/studio/scene/tension'
import { DrawingDrag } from '@waterfallsim/studio/ui/drawing-drag'
import { emit } from '@waterfallsim/studio/ui/events'
import { HeldSettings } from '@waterfallsim/studio/ui/held-value'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { liquidGate } from '@waterfallsim/studio/ui/liquid-programs'
import { snap } from '@waterfallsim/studio/ui/press-drag'
import '@waterfallsim/studio/ui/tension-glass'
import type { TensionGlass } from '@waterfallsim/studio/ui/tension-glass'
import { tensionSample } from '@waterfallsim/studio/ui/tension-model'
import styles from './styles/tension.css'

const panelTitle = accentTitle(appTitles.tension, /(O)/, () =>
  html`<svg aria-hidden="true" viewBox="0 0 32 38"><path d="M16 0C13 8 1 15 1 23a15 15 0 0 0 30 0C31 15 19 8 16 0ZM9 22a7 7 0 1 0 14 0 7 7 0 1 0-14 0Z" fill-rule="evenodd"/></svg>`,
)

const inputs = [
  ...tensionKeys, 'liquid', 'liquidB', 'liquidC', 'liquidD', 'liquidMix', 'mixDoseC', 'mixDoseD',
  'mixBias', 'mixDrag', 'mixSurface', 'metalTension', 'magmaViscosity', 'ior', 'absorption',
  'density', 'gravity', 'viscosity', 'fluidity', 'hardFloor', 'freeze', 'ripple', 'rippleSize',
] as const
const references = [
  ['Low', liquids.Oil.tension], ['Water', liquids.Water.tension], ['High', 200], ['Metal', liquids['Liquid metal'].tension],
] as const
const mm = (m: number) => `${(m * 1000).toFixed(2)} mm`

/** Pull the drop by its size. Radius at release varies with the cube root
 * of the edited tension. Pressing without dragging tests the sample only. */
export class TensionStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  static override properties = { live: { attribute: false }, scene: { attribute: false }, overhead: { state: true } }
  declare live?: Settings
  declare scene?: object
  declare overhead: boolean
  private readonly drag = new DrawingDrag()
  private readonly hand = new HeldSettings(this)
  private get glass() { return this.renderRoot.querySelector<TensionGlass>('tension-glass') }

  constructor() {
    super()
    this.compactSliders = true
    this.overhead = false
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    const previous = changes.get('live'), { live } = this
    if (changes.size !== 1 || !previous || !live) return super.shouldUpdate(changes)
    return inputs.some(key => previous[key] !== live[key])
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    super.willUpdate(changes)
    if (changes.has('scene') || changes.has('overhead')) {
      this.drag.drop()
      this.hand.end('tension')
      this.glass?.reset()
    }
  }
  override disconnectedCallback() {
    this.drag.drop()
    super.disconnectedCallback()
  }
  private disturb(e: MouseEvent) {
    if (!e.detail || (e.target as Element).closest('.release')) return this.glass?.release()
    const area = (e.currentTarget as HTMLElement).getBoundingClientRect()
    this.glass?.release((e.clientX - area.left) / area.width, (e.clientY - area.top) / area.height)
  }
  private take(event: PointerEvent) {
    if (!event.isPrimary || event.button || event.ctrlKey) return
    const start = this.settings.tension, idle = liquidGate('tension', this.settings)
    const [, min, max, step] = controls.tension
    this.drag.start(event, {
      axis: 'y',
      press: () => this.glass?.release(),
      begin: () => {
        if (idle) return
        this.hand.press(event, 'tension', start)
        this.glass?.reset()
      },
      move: (_, down) => {
        if (idle) return
        const value = snap((Math.cbrt(start) + down * .029) ** 3, min, max, step)
        this.hand.move('tension', value)
        this.editOwn({ tension: value })
      },
      undo: () => { if (!idle) this.editOwn({ tension: start }) },
      end: () => this.hand.end('tension'),
    })
  }
  protected override render() {
    const s = this.settings, now = this.live ?? s, sample = tensionSample(now)
    const mixed = hasMixture(now), idle = liquidGate('tension', s)?.hint
    const pool = now.hardFloor ? 'The pool has a hard floor.' : !sample.water ? 'Add water to the blend to see the effect in the pool.'
      : now.freeze >= 94 ? 'Thaw the pool to see its edge and ripples.'
        : !now.ripple || !now.rippleSize ? 'Turn up pool ripples to see fine waves.' : ''
    const level = { live: this.live, inPlace: true }
    return html`<article aria-label="Surface tension">
      <section class="sample" aria-label=${this.overhead ? 'Ripple tray' : 'Hanging drop'} ?data-ripples=${this.overhead}>
        <tension-glass .source=${now} .sample=${sample} .overhead=${this.overhead}></tension-glass>
        <div class="reading">
          <span class="liquid" title=${sample.name}>${mixed ? 'Blend · ' : ''}${sample.name}</span>
          <output aria-label="Effective surface tension" aria-live="off">${+sample.tension.toFixed(1)} <small>mN/m</small></output>
        </div>
        ${this.overhead ? html`<div class="wave-reading">
          <b>${mm(2 * Math.PI * sample.length)}</b> spacing<br>${sample.speed.toFixed(3)} m/s
        </div>
        <button class="disturb" @click=${this.disturb} aria-label="Send ripples">
          <span class="release">Send ripples</span></button>` : html`
        <button class="drop" aria-label="Release drop" aria-describedby="directions" ?data-idle=${!!idle}
          @pointerdown=${this.take} @pointermove=${this.drag.move} @pointerup=${this.drag.end}
          @lostpointercapture=${this.drag.cancel} @pointercancel=${this.drag.cancel}
          @click=${(e: MouseEvent) => { if (!e.detail) this.glass?.release() }}>
          ${idle ? nothing : html`<span class="pull" aria-hidden="true">
            <svg viewBox="0 0 24 44"><path d="M5 10l7-7 7 7M12 3v38M5 34l7 7 7-7"/></svg>Drag</span>`}
          <span class="release">Release drop</span>
        </button>`}
        <button class="change-view" aria-label=${this.overhead ? 'Show hanging drop' : 'Show ripples from above'}
          @click=${() => { this.overhead = !this.overhead }}>
          ${this.overhead ? html`<svg viewBox="0 0 24 24"><path d="M12 2C12 7 5 10 5 15a7 7 0 0 0 14 0C19 10 12 7 12 2ZM8 15q0 3 3 3"/></svg> Drop`
            : html`<svg viewBox="0 0 24 24"><ellipse cx="12" cy="13" rx="10" ry="5"/><ellipse cx="12" cy="13" rx="5" ry="2.5"/></svg> Ripples`}
        </button>
      </section>
      <div class="panel">
        <header>
          <h2 aria-label=${appTitles.tension}>${panelTitle}</h2>
          <button class="mix" data-tip="Edit the inlets in Liquid Love" @click=${() => emit(this, 'open-instrument', 'liquid')}>Liquid Love ↗</button>
        </header>
        <section class="adjust">
          ${this.liveLevel('tension', { ...level, name: mixed ? 'Surface tension · A' : 'Surface tension', idle })}
          <div class="references" role="group" aria-label="Set tension only, in millinewtons per metre">
            ${references.map(([name, value]) => html`<button ?disabled=${!!idle} aria-pressed=${s.tension === value}
              data-tip=${`Set surface tension to ${value} mN/m. Keep the other liquid properties.`}
              @click=${() => this.editOwn({ tension: value })}>${name} <b>${value}</b></button>`)}
          </div>
          <p id="directions">${idle || (mixed ? `Adjust ${s.liquid} on inlet A. The sample shows the blend.`
            : this.overhead ? 'Tap the tray to make ripples. Compare the rings 140 ms after impact.'
              : 'Drag the drop down to raise tension, up to lower it. Tap to release.')}</p>
        </section>
        <section class="effects">
          ${this.liveLevel('contactAngle', level)}
          <p>${now.contactAngle < 90 ? 'Water climbs the wall.' : now.contactAngle > 90 ? 'Water dips at the wall.' : 'Water meets the wall flat.'}</p>
          ${this.liveLevel('capillaryWaves', level)}
          <p>${pool || (!now.capillaryWaves ? 'Raise this to see the fine waves.' : this.overhead
            ? 'Tension sets the spacing and speed.' : 'Release a drop to see the fine waves.')}</p>
        </section>
        <dl>
          <div data-tip="The length scale where gravity and surface tension balance."><dt>Capillary length</dt><dd>${mm(sample.length)}</dd></div>
          <div data-tip="Height at a vertical wall relative to the level surface. A negative height means a dip."><dt>Wall rise</dt><dd>${sample.rise > 0 ? '+' : ''}${mm(sample.rise)}</dd></div>
          <div data-tip="Release volume for a tube of radius 0.75 mm. A real drop leaves some liquid behind."><dt>Ideal drop</dt><dd>${+(sample.volume * 1e9).toPrecision(3)} µL</dd></div>
        </dl>
        <button class="splash" data-tip="Send a splash into the scene’s pool" @click=${() => emit(this, 'test-splash', null)}>
          <svg aria-hidden="true" viewBox="0 0 26 20"><path d="M2 11q3-3 6 0t6 0 6 0 5 0M2 16q3-3 6 0t6 0 6 0 5 0M12 6V1m-4 6L5 4m11 3 3-3"/></svg>
          Test splash
        </button>
      </div>
    </article>`
  }
}
customElements.define('tension-studio', TensionStudio)
