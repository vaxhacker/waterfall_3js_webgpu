import { LitElement, html, svg, nothing } from 'lit'
import { manualSky, orreryAt, type OrreryFrame } from '@waterfallsim/studio/scene/orrery'
import { companionAt, parhelionAzimuth } from '@waterfallsim/studio/scene/suns'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { plate, starfield, sun, shafts, corona, gorge, valley } from '@waterfallsim/studio/ui/suno-plate'
import styles from './styles/suno-sky.css'

const rad = Math.PI / 180
const scale = 3.15
const sat = (x: number) => Math.min(1, Math.max(0, x))
const degree = (n: number) => n.toFixed(1) + '°'
const spectrum = [
  [-.0053, -.004, '#ff5d4e'], [0, 0, '#fffba6'], [.0079, .006, '#6be8ff'],
] as const

// Center the chart on the primary sun. If only a companion lights the
// crystals, follow that star instead and make its identity explicit.
function source(s: Settings, frame?: OrreryFrame) {
  const star = frame?.star ?? manualSky(s, 0).star
  const main = { name: 'Sun', star, light: frame?.sunlight ?? s.sunlight, halo: s.sunHalo }
  if (main.light || frame?.hidden) return main
  let chosen = main
  for (const id of ['B', 'C'] as const) {
    const output = s[`sun${id}Power`] * s[`sun${id}Spill`]
    if (!output) continue
    const disc = companionAt(s, id, frame)
    const light = output * disc.daylight
    if (light > chosen.light) chosen = { name: 'Sun ' + id, star: disc, light, halo: s[`sun${id}Halo`] }
  }
  return chosen
}

// An angular cross section with an enlarged disc. Use the scene's prism
// calculation per wavelength. Sundogs stay on the altitude of their source.
function ice(s: Settings, { altitude, radius }: ReturnType<typeof source>['star']) {
  const width = scale * Math.hypot(s.haloWidth, .6 * radius)
  const rings = (angle: number, intensity: number, outer = false) => !intensity ? nothing :
    svg`<g class=${outer ? 'outer' : 'halo'} fill="none" opacity=${sat(.2 + .4 * intensity)}>
      <circle r=${angle * scale} stroke="#fff1bd" stroke-width=${width * 3} opacity=".18"/>
      ${spectrum.map(([shift, , color]) => svg`<circle
        r=${scale * (angle + shift / rad * s.dispersion * (outer ? 2.8 : 1))}
        stroke=${color} stroke-width=${width * (outer ? 1.25 : 1)} opacity=".65"/>`)}
    </g>`
  const dogs = !s.sundogs ? nothing : spectrum.map(([, shift, color]) => {
    const bearing = parhelionAzimuth(altitude, s.haloRadius, shift * s.dispersion)
    if (bearing === undefined) return nothing
    const dx = scale * bearing * Math.cos(altitude * rad)
    const h = scale * Math.hypot(s.parhelion, .65 * radius)
    return svg`<g class="sundogs" opacity=${sat(s.sundogs * .68) * sat((120 - bearing) / 43)}>
      ${[-dx, dx].map(x => svg`<ellipse cx=${x} rx=${2 * width} ry=${2 * h} fill="url(#flame)"/>
        <ellipse cx=${x} rx=${width * .47} ry=${h} fill=${color} opacity=".6"/>`)}
    </g>`
  })
  return svg`<g class="optics">
    ${rings(s.haloRadius, s.halo)}${rings(46, s.outerArc, true)}
    ${!s.pillar ? nothing : svg`<g class="pillar" opacity=${sat(s.pillar * .76)}>
      <ellipse rx="18" ry="162" fill="url(#flame)"/><ellipse rx="4" ry="133" fill="url(#flame)"/>
    </g>`}
    ${dogs}
  </g>`
}

class SunoSky extends LitElement {
  static override properties = {
    settings: { attribute: false }, running: { type: Boolean }, readTime: { attribute: false },
  }
  static override styles = [...foundation, styles]
  declare settings: Settings
  declare running?: boolean
  declare readTime?: () => number

  constructor() {
    super()
    new VisibleMeter(this, 100, () => !!this.running && this.settings.orreryEnabled && !!this.settings.orreryRate)
  }

  protected override render() {
    const s = this.settings
    const frame = s.orreryEnabled ? orreryAt(s, this.readTime?.() ?? 0) : undefined
    const { name, star, light, halo } = source(s, frame)
    const { altitude, azimuth, radius } = star
    const strength = 1 - Math.exp(-1.4 * light)
    const ambient = sat(.15 + .46 * s.ambient + .45 * s.starlight)
    const y = 171 - .78 * Math.max(0, altitude)
    const r = Math.min(1.32, .67 + .32 * Math.sqrt(radius))
    const offset = s.sundogs && light ? parhelionAzimuth(altitude, s.haloRadius) : undefined
    const status = !light ? frame?.hidden === 1 ? 'Total eclipse' : altitude < 0 ? 'Below horizon' : 'Light off'
      : s.sundogs ? offset === undefined ? 'No refraction' : 'Sundogs ±' + degree(offset)
      : frame?.hidden ? 'Eclipse ' + (frame.hidden * 100).toFixed(1) + '%'
      : 'Direct ' + light.toFixed(2) + '×'
    const columns = name === 'Sun' && altitude > 0 ? sat(s.sunColumns * strength / 180) : 0
    const tilt = -Math.atan2(Math.sin(azimuth * rad) * Math.cos(altitude * rad), Math.sin(altitude * rad)) / rad
    const summary = name + ' · ' + degree(azimuth) + ' bearing · ' + degree(altitude) + ' altitude · ' + status
    return html`<figure data-sky=${s.sky} data-tip="Enlarged disc and ice optics above the falls. Position the sun in Orrery.">
      <svg viewBox="0 0 360 350" role="img" aria-label=${summary}>
        ${plate}
        <rect width="360" height="350" fill="#091723"/>
        <rect width="360" height="273" fill="url(#air)" opacity=${sat(.17 + ambient * .55 + strength * .72)}/>
        <g opacity=${sat(s.starlight * 3 + .08)}>${starfield}</g>
        <g transform=${`translate(180 ${y})`}>
          <g opacity=${strength}>
            <circle r=${92 + 38 * halo} fill="url(#radiance)" opacity=${sat(.32 + halo * .47)}/>
            <g opacity=${s.shafts / 160}>${shafts}</g>
          </g>
          ${light ? svg`<g opacity=${sat(1.65 * strength)}>${ice(s, star)}</g>` : nothing}
          <g transform=${`scale(${r})`}>
            ${light ? svg`<g opacity=${sat(halo * strength)}>${corona}</g>` : nothing}
            <g opacity=${sat(strength * 1.52)}>${sun}</g>
            ${frame?.hidden ? svg`<circle class="eclipse" r=${35 * Math.sqrt(frame.hidden)} fill="#0d1b2a"/>` : nothing}
          </g>
        </g>
        <g opacity=${sat(.19 + .45 * ambient + .82 * strength)}>${valley}</g>
        ${columns ? svg`<g transform="translate(180 244) skewX(${tilt})" opacity=${columns} fill="url(#flame)">
          <ellipse cx="-57" rx="19" ry="104"/><ellipse cx="-44" rx="5" ry="96"/>
          <ellipse cx="6" rx="30" ry="117"/><ellipse cx="15" rx="4" ry="112"/>
          <ellipse cx="48" rx="9" ry="90"/>
        </g>` : nothing}
        <g opacity=${s.shadows ? 1 - .45 * s.shadowFloor : .51}>${gorge}</g>
        <rect width="360" height="350" fill="url(#vignette)"/>
        <path d="M10 20V10H20M340 10H350V20M350 330V340H340M10 330V340H20" fill="none" stroke="#fff4cd" opacity=".6"/>
      </svg>
      <div class="halos">
        <span>${name} halo <b>${halo.toFixed(2)}×</b></span>
        <span>Ice halo <b>${s.halo.toFixed(2)}×</b></span>
      </div>
      <figcaption aria-live="off">
        <span>${name} ${degree(altitude)}</span>
        <span>${status}</span>
      </figcaption>
    </figure>`
  }
}
customElements.define('suno-sky', SunoSky)
