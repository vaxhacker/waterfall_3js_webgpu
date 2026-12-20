import { html, nothing } from 'lit'
import { alignMoon, orrery, type Orrery } from '../sim/orrery'
import { orreryPrograms } from '../sim/orrery-programs'
import type { Settings } from '../sim/settings'
import { emit, SettingsPanel, type Field } from './fields'
import './orrery-compass'
import './preset-picker'
import styles from './styles/orrery.css'

const clock = [
  ['orreryDay', 'Day offset'],
  ['orreryRate', 'Clock rate'],
  ['orreryHour', 'Meridian'],
  ['orrerySpin', 'Spin'],
  ['orreryLatitude', 'Latitude'],
  ['orreryBearing', 'North'],
  ['orreryTilt', 'Axial tilt'],
  ['orrerySeason', 'Season'],
] as const

export class OrreryStudio extends SettingsPanel {
  static override properties = {
    running: { type: Boolean },
    readTime: { attribute: false },
    live: { attribute: false },
  }
  static override styles = [...super.styles, styles]
  declare running?: boolean
  declare readTime?: () => number
  declare live?: Settings

  private link(field: Field, label: string, title: string) {
    const help = 'Open ' + title + ' in Simulation and focus the control. Keeps the sky and clock unchanged.'
    return html`<button type="button" class="jump" aria-label=${'Open ' + title}
      data-tip=${help} aria-description=${help}
      @click=${() => emit(this, 'open-section', field)}>${label} ↗</button>`
  }
  private knob(key: keyof typeof orrery.controls, label: string, rotary = false) {
    const mapped = this.settings.routes[key]
    const [name, , , , unit] = orrery.controls[key]
    const live = this.live?.[key] ?? this.settings[key]
    const value = Number(live.toFixed(4)) + unit
    return html`<div class=${rotary ? 'dial' : 'rail'}>
      ${this.slider(key, label, undefined, rotary)}
      ${mapped ? html`<output aria-live="off" data-tip=${name + ' · live ' + value}>→ ${value}</output>` : nothing}
    </div>`
  }
  private bank(body: 'Moon' | 'Planet') {
    const moon = body === 'Moon'
    const s = this.settings
    const field = moon ? 'moonType' : 'planetType'
    return html`<section class=${moon ? 'moon' : 'planet'} aria-label=${body + ' orbit'}>
      <div class="heading">
        <h3>${body}</h3>
        ${this.link(field, s[field], body + ' style')}
      </div>
      <div class="pair">
        ${this.knob(`orrery${body}Radius`, body + ' radius', true)}
        ${this.knob(`orrery${body}Mean`, body + ' angle', true)}
      </div>
      ${this.knob(`orrery${body}Period`, 'Period')}
      ${this.knob(`orrery${body}Ecc`, 'Eccentricity')}
      ${this.knob(`orrery${body}Inclination`, 'Inclination')}
      ${this.knob(`orrery${body}Node`, 'Ascending node')}
      ${this.knob(`orrery${body}Peri`, 'Periapsis')}
      ${
        moon
          ? html`
        ${this.knob('orreryShadow', 'Host shadow')}
        ${this.knob('orreryTide', 'Pool tide')}
        <div class="note">${s.hardFloor ? 'Hard floor holds its own level.' : (this.live ?? s).orreryTide ? 'Open pool · gravity unchanged' : 'Raise tide to move the pool.'}</div>
      `
          : html`
        ${this.knob('orrerySun', 'Solar radius')}
        ${this.knob('orreryYear', 'Year length')}
        ${this.toggle('Solar orbit', 'orrerySolar', { text: true })}
      `
      }
    </section>`
  }

  private align(elongation: number) {
    const s = this.live ?? this.settings
    const patch = alignMoon(s, s.orreryEnabled ? (this.readTime?.() ?? 0) : 0, elongation)
    const same = (key: keyof typeof patch) => Math.abs(s[key] - patch[key]) < 1e-10
    if (same('orreryMoonMean') && same('orreryMoonNode')) return
    this.tune(patch)
  }
  private alignButton(label: string, elongation: number, target: string, s: Orrery) {
    const help = 'Set the Moon’s angle and ascending node to ' + target + '. The clock keeps its speed.'
    return html`<button type="button" aria-description=${help} data-tip=${help}
      ?disabled=${!s.orreryMoonRadius} @click=${() => this.align(elongation)}>${label}</button>`
  }

  protected override render() {
    const s = this.live ?? this.settings
    const idle = !s.orreryEnabled
    return html`<div class="instrument">
      <header>
        <div class="title"><small>Antikythera</small><strong>Orrery</strong></div>
        <div class="power">
          ${this.toggle('Orrery', 'orreryEnabled', { text: true })}
          <small>${idle ? 'Preview · manual sky' : 'Drives sky & light'}</small>
        </div>
        <div class="program">
          <preset-picker instant compact subject="Orbit" .settings=${this.settings} .recipes=${orreryPrograms}></preset-picker>
          <small>Turns on orbits. Keeps styles.</small>
        </div>
        <div class="links">
          ${this.link('sunlight', 'Sunlight', 'Sky & sunlight')}
          ${this.link('worldPower', 'Surface', 'Planetarium')}
          ${this.link('moonLight', 'Bounce', 'Celestial light')}
        </div>
      </header>
      <div class="work">
        ${this.bank('Moon')}
        <main>
          <orrery-compass .settings=${s} .readTime=${this.readTime} .running=${this.running}></orrery-compass>
          <div class="align">
            <small>${!s.orreryMoonRadius ? 'Raise Moon radius to align' : s.routes.orreryMoonMean || s.routes.orreryMoonNode ? 'Sets base before mapping' : 'Set Moon angle & node'}</small>
            ${this.alignButton('New', 0, 'the Sun for a possible eclipse', s)}
            ${this.alignButton('Half', 90, 'first quarter', s)}
            ${this.alignButton('Full', 180, 'opposition for a possible lunar eclipse', s)}
          </div>
        </main>
        ${this.bank('Planet')}
      </div>
      <footer aria-label="Time and observer">
        ${clock.map(([key, label]) => this.knob(key, label, true))}
      </footer>
    </div>`
  }
}
customElements.define('orrery-studio', OrreryStudio)
