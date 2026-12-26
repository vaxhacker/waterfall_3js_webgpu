import type { Settings } from '../../simulation/settings/settings'
import { stormCover } from '../../simulation/air/weather/weather-input'

// Only camera-independent panoramas in scene.wgsl:skyRadiance. Treat
// new backdrops as animated until their shader inputs have been checked.
const panoramas = new Set<Settings['backdrop']>([
  'Alpine valley',
  'Sunset clouds',
  'Snowy park',
  'Rogland night',
  'Open fields',
  'Spruit sunrise',
  'Deep space',
  'Milky Way',
  'Red eclipse',
  'Blood firmament',
  'Violet dusk',
])

// Capture and filtering share a lifetime with the bindings. Replacing
// the radiance texture, atlas view or galactic panorama starts fresh.
// The ready mask can change in place as individual maps finish loading.
export function staticSkyKey(s: Settings, height: number, mask: number, flash: number) {
  if (
    !panoramas.has(s.backdrop) ||
    stormCover(s) ||
    s.orreryEnabled ||
    s.skyDrift ||
    s.neonRidge ||
    s.neonSun ||
    flash ||
    s.planet ||
    s.moon ||
    s.aerialHaze ||
    s.lunarRadius ||
    s.veilDensity ||
    s.sunBPower ||
    s.sunCPower ||
    s.cityClouds ||
    s.cityTowers ||
    s.cityWorks ||
    s.citySigns ||
    s.look === 'SGI VRML' ||
    s.look === '80s CGI'
  )
    return ''
  return [
    mask,
    height, // angular footprint of a star
    s.backdrop,
    s.skyYaw,
    s.skyRise,
    s.skyPower,
    s.skyContrast,
    s.skySaturation,
    s.skyBlur,
    s.tintSkyHue,
    s.tintSkySaturation,
    s.tintSkyLightness,
    s.tintSkyAmount,
    s.sky,
    s.sun,
    s.elevation,
    s.sunlight,
    s.sunRadius,
    s.sunHalo,
    s.sundogs,
    s.halo,
    s.haloRadius,
    s.haloWidth,
    s.dispersion,
    s.parhelion,
    s.pillar,
    s.outerArc,
    s.stars,
    s.galaxyGain,
    s.galaxyTilt,
    s.nebula,
    s.eclipse,
  ].join('/')
}

/** Only a view that actually showed procedural stars needs to dissolve
 * them into the completed panorama. A frozen photo must not vary by tile. */
export class GalaxyArrival {
  private start: number | 'waiting' | undefined

  fallback(backdrop: Settings['backdrop'], ready: boolean, live: boolean, now: number) {
    if (!live || (backdrop !== 'Milky Way' && backdrop !== 'Red eclipse' && backdrop !== 'Blood firmament')) {
      this.start = undefined
      return 0
    }
    if (!ready) {
      this.start = 'waiting'
      return 0
    }
    if (this.start === undefined) return 0
    if (this.start === 'waiting') this.start = now
    const t = Math.min(1, Math.max(0, (now - this.start) / 800))
    if (t === 1) this.start = undefined
    return 1 - t * t * (3 - 2 * t)
  }
}
