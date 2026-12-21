import { html, nothing } from 'lit'
import { bearings, type Body } from './sky-bodies'
import { sunRecipes,suns } from '../sim/suns'
import { planetarium, planetariumRecipes } from '../sim/planetarium'
import { revealSetting } from './reveal'
import { alignMoon, matchCurrentSky, type Orrery } from '../sim/orrery'
import { orreryPrograms } from '../sim/orrery-programs'
import { controls, type Parameter, type Settings } from '../sim/settings'
import { SettingsPanel, type Field } from './fields'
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

const manualDials = [
  ['sun', 'Sun bearing'], ['elevation', 'Sun height'], ['sunRadius', 'Sun radius'],
  ['sunlight', 'Sunlight'], ['sunHalo', 'Solar halo'], ['worldSunHeight','Sun latitude'],
  ['earthTilt', 'Earth tilt'], ['earthClouds','Clouds'],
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

  private knob(key: Parameter, label: string, rotary = false) {
    const mapped = this.settings.routes[key]
    const [name, , , , unit] = controls[key]
    const live = this.live?.[key] ?? this.settings[key]
    const value = Number(live.toFixed(4)) + unit
    return html`<div class=${rotary ? 'dial' : 'rail'}>
      ${this.slider(key, label, undefined, rotary)}
      ${mapped ? html`<output aria-live="off" data-tip=${name + ' · live ' + value}>→ ${value}</output>` : nothing}
    </div>`
  }
  private controlsFor(body:Body): readonly {title:string, fields: readonly Field[]}[] {
    const s=this.settings
    if (body==='planet') {
      const manual = !s.orreryEnabled || s.orreryPhaseLock
      return [
        {title:'Globe', fields:['rotation','planetLight','worldPower',...(manual?['planetPhase','worldSunHeight'] as const:[]),
          'worldFlattening','worldHue','worldTint','worldNight']},
        {title:'Earth',fields:['earthLongitude','earthTilt','earthClouds','earthLights']},
        {title:'Atmosphere',fields:['limbPower','limbHue','limbWidth','limbSunset','cloudCover','cloudHue','cloudSpeed','cloudScale']},
        {title:'Weather belts',fields:['zonalBands','stormEye','stormLongitude','stormLatitude']},
        {title:'Rings',fields:['rings','ringTilt','ringPitch','ringSpan','ringHue','ringShade']},
      ]
    }
    if (body==='moon') return [{title:'Moonlight',fields:[
      ...(!s.orreryEnabled||s.orreryPhaseLock?['moonPhase','worldSunHeight'] as const:[]),
      'craters','moonLight','moonClearance',
      ...(s.orreryEnabled?['orreryShadow','orreryTide'] as const:[]),
    ]}]
    if (body==='lunar') return [{title:'Lunar surface',fields:['lunarPower','lunarPhase','lunarHue','lunarRoll','lunarHalo','lunarRelief','lunarAsh','lunarSpill','lunarCloud']}]
    if (body==='sun') return [{title:'Sunlight',fields:['sunlight','sunHalo', ...(s.orreryEnabled ? ['orreryYear'] as const:[])]}]
    return [{title:'Starlight',fields:[`sun${body}Power`, `sun${body}Halo`, `sun${body}Spill`, `sun${body}Tint`, `sun${body}Hue`]}]
  }
  private place(body: Body) {
    const orbit=this.settings.orreryEnabled
    if (orbit && (body==='moon' || body==='planet')) {
      const title=body==='moon'?'Moon':'Planet'
      return html`<div class="pair">
        ${this.knob(`orrery${title}Radius`,title+' radius',true)}
        ${this.knob(`orrery${title}Mean`,title+' angle',true)}
      </div>
      ${this.knob(`orrery${title}Period`,'Period')}
      ${this.knob(`orrery${title}Ecc`,'Eccentricity')}
      ${this.knob(`orrery${title}Inclination`,'Inclination')}
      ${this.knob(`orrery${title}Node`,'Ascending node')}
      ${this.knob(`orrery${title}Peri`,'Periapsis')}
      ${body==='planet'?this.toggle('Solar orbit','orrerySolar',{text:true}):nothing}`
    }
    if (body==='sun' && orbit) return html`${this.knob('orrerySun','Sun radius',true)}`
    const [alt, radius, rate]=({
      sun:['elevation','sunRadius',null],planet:['latitude','planet','orbitSpeed'],moon:['moonY','moon','moonSpeed'],
      lunar:['lunarElevation','lunarRadius',orbit?'orreryLunarTrack':null],
      B:['sunBAlt','sunBSize',orbit?'sunBTrack':null], C:['sunCAlt','sunCSize',orbit?'sunCTrack':null],
    } as const)[body]
    return html`<div class="pair">
      ${this.slider(bearings[body],'Azimuth',undefined,true)}
      ${this.slider(alt,'Altitude',undefined,true)}
    </div>
    ${this.slider(radius,'Angular radius')}
    ${rate?this.slider(rate,orbit?'Tracking':'Drift'):nothing}`
  }

  async reveal(field:Field) {
    await this.updateComplete
    if(await revealSetting(this,field))return true
    const orbitField = field.startsWith('orrery') || field.endsWith('Track')
    if(orbitField || this.settings.orreryEnabled) {
      const equivalent:Record<string,Field> = {
        planet:'orreryPlanetRadius',moon:'orreryMoonRadius',sunRadius:'orrerySun',sun:'orreryBearing',
        elevation:'orreryHour',longitude:'orreryPlanetNode',latitude:'orreryPlanetMean',moonX:'orreryMoonNode',
        moonY:'orreryMoonMean',moonSpeed:'orreryMoonPeriod',orbitSpeed:'orreryPlanetPeriod',
        planetPhase:'orreryPhaseLock',moonPhase:'orreryPhaseLock',worldSunHeight:'orreryPhaseLock',
      }
      return revealSetting(this,this.settings.orreryEnabled ? equivalent[field]??'orreryEnabled':'orreryEnabled')
    }
    return false
  }

  private align(elongation: number) {
    const s = this.live ?? this.settings
    const patch = alignMoon(s, s.orreryEnabled ? (this.readTime?.() ?? 0) : 0, elongation)
    const same = (key: keyof typeof patch) => Math.abs(s[key] - patch[key]) < 1e-10
    if (same('orreryMoonMean') && same('orreryMoonNode')) return
    this.tune({...patch,orreryPhaseLock:false})
  }
  private alignButton(label: string, elongation: number, target: string, s: Orrery) {
    const help = 'Set the Moon’s angle and ascending node to ' + target + '. The clock keeps its speed.'
    return html`<button type="button" aria-description=${help} data-tip=${help}
      ?disabled=${!s.orreryMoonRadius} @click=${() => this.align(elongation)}>${label}</button>`
  }

  private changeMode(orbit: boolean) {
    if (orbit === this.settings.orreryEnabled) return
    this.tune(orbit ? matchCurrentSky(this.settings, this.readTime?.() ?? 0) : { orreryEnabled: false })
  }

  private motionSwitch(orbit: boolean) {
    return html`<div class="motion" role="radiogroup" aria-label="Motion">
      ${([false,true] as const).map((enabled) => html`<label>
        <input type="radio" name="motion" data-setting="orreryEnabled"
          aria-label=${enabled?'Orbit':'Manual'}
          aria-description=${enabled?'Match current positions and advance the sky with the orbital clock.':'Restore hand-placed positions, independent of the orbital clock.'}
          .checked=${enabled===orbit}
          @change=${() => this.changeMode(enabled)}>
        <span>${enabled ? 'Orbit' : 'Manual'}</span>
      </label>`)}
    </div>`
  }

  private panel(body: 'moon' | 'planet') {
    const moon = body === 'moon'
    const orbit = this.settings.orreryEnabled
    const title = moon ? 'Moon' : 'Planet'
    return html`<section class=${body} aria-label=${title}>
      <h3 class="heading">${title}</h3>
      ${this.control(moon ? 'moonType' : 'planetType')}
      ${this.place(body)}
      ${orbit ? moon ? this.knob('orreryTide','Pool tide') : nothing :
        moon ? html`${this.knob('moonPhase','Lunar phase')}${this.knob('moonLight','Moonlight')}
          ${this.knob('craters','Crater depth')}${this.knob('moonClearance','Moon clearance')}`
          : html`${this.knob('planetPhase','Planet phase')}${this.knob('planetLight','Planet light')}
          ${this.knob('rotation','Rotation')}${this.knob('worldPower','Surface light')}`}
    </section>`
  }

  private detail(title:string, fields: readonly Field[], name:string) {
    return fields.length ? html`<section class="detail" aria-label=${title} data-body=${name}>
      <h3 class="heading">${title}</h3>
      <div class="parameters">${fields.map(key => key in controls
        ? this.knob(key as Parameter, key === 'rotation' ? 'Globe rotation' : controls[key as Parameter][0])
        : this.control(key))}</div>
    </section>` : nothing
  }

  private details() {
    const s = this.settings
    const group = (body: Body, omit: readonly Field[]) => this.controlsFor(body).map(item=>
      this.detail(item.title, item.fields.filter(key=>!omit.includes(key)), body))
    return html`<div class="more">
      ${s.orreryEnabled ? html`<div class="switches">
        ${this.toggle('Manual phases','orreryPhaseLock',{text:true})}
        ${this.knob('orreryShadow','Host shadow')}
        ${this.knob('orreryYear','Year length')}
      </div>
      ${group('moon',['orreryShadow','orreryTide'])}
      ${this.detail('Solar light',['orrerySun','sunlight','sunHalo'],'sun')}` : nothing}
      <div class="inset">
        <preset-picker instant compact subject="Planetarium" .settings=${this.settings}
          .recipes=${planetariumRecipes} .base=${planetarium.defaults}></preset-picker>
      </div>
      ${group('planet', s.orreryEnabled ? ['worldSunHeight'] : ['planetPhase','planetLight','rotation','worldPower','worldSunHeight','earthTilt','earthClouds'])}
      <div class="inset">
        <preset-picker instant compact subject="Suns" .settings=${this.settings}
          .recipes=${sunRecipes} .base=${suns.defaults}></preset-picker>
      </div>
      ${(['B','C','lunar'] as const).map(body=>html`<section data-body=${body} class="companion">
        <h3 class="heading">${body==='B'?'Second sun':body==='C'?'Third sun':'Great moon'}</h3>
        <div class="coordinates">${this.place(body)}</div>
        <div class="parameters">${this.controlsFor(body).flatMap(part=>part.fields).map(key=>
          this.knob(key as Parameter, key === 'rotation' ? 'Globe rotation' : controls[key as Parameter][0]))}</div>
      </section>`)}
    </div>`
  }

  protected override render() {
    const s = this.live ?? this.settings
    const orbit = this.settings.orreryEnabled
    return html`<div class="instrument">
      <header>
        <div class="title"><small>Antikythera</small><strong>Orrery</strong></div>
        ${this.motionSwitch(orbit)}
        <div class="program">
          <preset-picker instant compact subject="Orbit" .settings=${this.settings} .recipes=${orreryPrograms}></preset-picker>
        </div>
      </header>
      <div class="work">
        ${this.panel('moon')}
        <main>
          <orrery-compass .settings=${s} bearingKey="sun" .readTime=${this.readTime} .running=${this.running}></orrery-compass>
          <div class="align">
            ${orbit ? html`<small>Moon phase</small>
            ${this.alignButton('New',0,'the Sun for a possible eclipse',s)}
            ${this.alignButton('Half',90,'first quarter',s)}
            ${this.alignButton('Full',180,'opposition for a possible lunar eclipse',s)}`
            : html`<small>Solar azimuth</small><b>${s.sun.toFixed(1)}°</b>`}
          </div>
        </main>
        ${this.panel('planet')}
      </div>
      <footer aria-label=${orbit ? 'Time and observer' : 'Sun and surface'}>
        ${(orbit ? clock : manualDials).map(([key,label])=>this.knob(key,label,true))}
      </footer>
      ${this.details()}
    </div>`
  }
}
customElements.define('orrery-studio', OrreryStudio)
