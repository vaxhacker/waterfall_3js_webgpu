import { html, nothing } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { desktopFor } from '@waterfallsim/studio/scene/desktops'
import { palette, type Settings } from '@waterfallsim/studio/scene/settings'
import { advice } from '@waterfallsim/studio/ui/advice'
import { SettingsPanel } from '@waterfallsim/studio/ui/fields'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/studio-window'
import '@waterfallsim/studio/ui/tip'
import '@waterfallsim/studio/ui/toolbar-layouts'
import fields from './styles/select.css'
import styles from './styles/interface-studio.css'

export class InterfaceStudio extends SettingsPanel {
  static override styles = [...super.styles, fields, styles]
  static override properties = { base: { attribute: false } }
  declare base?: Settings

  protected override get writtenDials() { return this.base ?? this.settings }

  constructor() {
    super()
    this.compactSliders = true
  }

  // The sample is a real window over the display backdrop. Only its contents
  // are illustrative. Never remount a working control to replay the reveal.
  private monitor() {
    const s = this.settings
    return html`<div class="monitor" inert aria-hidden="true">
      <div class="screen">
        ${keyed(s.theme + ' ' + (this.base ?? s).desktopOpen, html`
          <studio-window heading="Sample">
            <div class="sample">
              <div class="input">
                <input readonly value="Aa Bb 123" aria-label="Sample text">
                ${icon('down',16)}
              </div>
              <button class="command" type="button">OK</button>
            </div>
          </studio-window>`)}
        <tip-surface .heading=${'Text size'} .message=${advice.tipSize}
          style=${`--tip-width:${s.tipWidth}px;--tip-opacity:${s.tipOpacity/100};--tip-size:${s.tipSize}px`}
        ></tip-surface>
      </div>
      <span class="lamp"></span>
    </div>`
  }

  protected override render() {
    const s = this.settings
    const desktop = desktopFor(s.theme)
    // A moving LFO changes the live color but does not edit the stored palette.
    const base = this.base ?? s
    const original = palette(base.theme)
    const keys = Object.keys(original) as (keyof typeof original)[]
    const custom = keys.some(key => original[key] !== base[key])
    const moving = keys.some(key => s[key] !== base[key])
    const tip = moving && !custom
      ? 'Automation is changing the preview. The saved palette already matches ' + base.theme + '.'
      : 'Restore the eight saved window settings for ' + base.theme + '. Keep mappings, text, effects and tooltips.'
    return html`<div class="layout">
      <toolbar-layouts></toolbar-layouts>
      <section class="display" aria-labelledby="display">
        <div class="heading">
          <h3 id="display">${desktop?.group === 'Windows' ? 'Display properties' : 'Display'}</h3>
          <span data-tip=${moving ? tip : nothing}>
            ${custom ? 'Custom' : desktop?.group ?? 'Glass'}${moving ? ' · Live' : ''}
          </span>
        </div>
        ${this.monitor()}
        ${this.control('theme')}${this.control('lettering')}
      </section>
      <div class="controls">
        <section aria-labelledby="windows">
          <div class="heading">
            <h3 id="windows">Appearance</h3>
            <button type="button" class="command" ?disabled=${!custom}
              data-tip=${tip} aria-description=${tip}
              @click=${() => this.tune(original)}>${icon('reset',14)} Restore palette</button>
          </div>
          <div class="pair colors" style=${'--hue:' + s.glassTint}>
            ${this.sliders('glassTint','accentHue','glassSaturation','glassOpacity',
              'glassShine','glassBorder','glassBlur','roundness')}
          </div>
        </section>
        <section class="tips" aria-labelledby="tips">
          <h3 id="tips">Tooltips</h3>
          <div class="pair">
            ${this.slider('tipDelay','Delay')}${this.slider('tipSize','Text size')}
            ${this.slider('tipOpacity','Opacity')}${this.slider('tipWidth','Width')}
          </div>
        </section>
      </div>
      ${desktop ? html`<section class="effects" aria-labelledby="effects">
        <h3 id="effects">Desktop effects</h3>
        <div class="pair">
          ${this.slider('desktopShade','Contrast')}${this.slider('desktopRelief','Bevel')}
          ${this.slider('desktopOpen','Open time')}
          ${desktop.stripes ? this.slider('desktopStripe','Line pitch') : nothing}
        </div>
      </section>` : nothing}
    </div>`
  }
}
customElements.define('interface-studio', InterfaceStudio)
