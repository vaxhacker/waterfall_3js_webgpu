import { html, nothing } from 'lit'
import { bodyIds, bodyStates, bearings, bodyFor, leadBody, type Body } from './sky-bodies'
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

export class OrreryStudio extends SettingsPanel {
  static override properties = {
    selected: { state:true }, group:{state:true}, running: { type: Boolean },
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
  declare private selected?:Body
  declare private group?:string

  private get target() {
    return this.selected ?? leadBody(this.settings)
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
    this.selected=bodyFor(field)??this.target
    const groups=this.controlsFor(this.selected)
    this.group=groups.find(row=>row.fields.includes(field))?.title??groups[0]?.title??''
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

  protected override render() {
    const s=this.live??this.settings
    const body=this.target
    const states=bodyStates(s)
    const groups=this.controlsFor(body)
    const current=groups.find(g=>g.title===this.group)??groups[0]!
    const active=s.orreryEnabled
    return html`<div class="instrument">
      <header>
        <div class="title"><small>Antikythera</small><strong>Orrery</strong></div>
        <label class="motion">Motion
          <select aria-label="Motion" data-setting="orreryEnabled" title="Orbit starts from the current sky. Manual restores the hand-placed positions."
            @change=${(event:Event)=>{
              const on=(event.currentTarget as HTMLSelectElement).value==='Orbit'
              this.tune(on?matchCurrentSky(s,this.readTime?.()??0):{orreryEnabled:false})
            }}>
            <option .selected=${!active}>Manual</option><option .selected=${active}>Orbit</option>
          </select>
        </label>
        <div class="program">
          <preset-picker instant compact subject="Orbit" .settings=${this.settings} .recipes=${orreryPrograms}></preset-picker>
        </div>
      </header>
      <div class="work">
        <section class="moon" aria-label="Body position">
          <label class="motion">Body
            <select aria-label="Body" @change=${(event:Event)=>{
              this.selected=bodyIds[(event.currentTarget as HTMLSelectElement).selectedIndex]??'sun'
              this.group=''
            }}>
              ${bodyIds.map(id=>html`<option value=${id} .selected=${body===id}>${states[id].name}${states[id].visible?'':' · off'}</option>`)}
            </select>
          </label>
          ${body==='planet'||body==='moon'?this.control(body==='planet'?'planetType':'moonType'):nothing}
          ${this.place(body)}
        </section>
        <main>
          <orrery-compass .settings=${s} .bearingKey=${bearings[body]} .readTime=${this.readTime} .running=${this.running}></orrery-compass>
          ${active && s.orreryMoonRadius>0 ? html`<div class="align">
            <small>Moon phase</small>
            ${this.alignButton('New',0,'the Sun for a possible eclipse',s)}
            ${this.alignButton('Half',90,'first quarter',s)}
            ${this.alignButton('Full',180,'opposition for a possible lunar eclipse',s)}
          </div>`:nothing}
        </main>
        <section class="planet" aria-label="Light and appearance">
          ${groups.length>1?html`<select aria-label="Surface controls" @change=${(e:Event)=>this.group=(e.currentTarget as HTMLSelectElement).value}>
            ${groups.map(item=>html`<option .selected=${item===current}>${item.title}</option>`)}
          </select>`:html`<h3>${current.title}</h3>`}
          ${body==='planet'?html`<preset-picker instant compact subject="Planetarium" .settings=${this.settings}
            .recipes=${planetariumRecipes} .base=${planetarium.defaults}></preset-picker>`:nothing}
          ${body==='B'||body==='C'||body==='sun'?html`<preset-picker instant compact subject="Suns" .settings=${this.settings}
            .recipes=${sunRecipes} .base=${suns.defaults}></preset-picker>`:nothing}
          ${active && (body==='planet'||body==='moon')?this.toggle('Manual phases','orreryPhaseLock',{text:true}):nothing}
          ${current.fields.map(key => key in controls ? this.knob(key as Parameter,controls[key as Parameter][0]) : this.control(key))}
        </section>
      </div>
      ${active?html`<footer aria-label="Time and observer">
        ${clock.map(([key,label])=>this.knob(key,label,true))}
      </footer>`:nothing}
    </div>`
  }
}
customElements.define('orrery-studio',OrreryStudio)
