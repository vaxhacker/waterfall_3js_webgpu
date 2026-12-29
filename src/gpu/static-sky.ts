import type { Settings } from '@waterfallsim/studio/scene/settings'
import { stormCover } from '@waterfallsim/studio/scene/weather-input'
import type { Variant } from '@waterfallsim/studio/graphics/coverage'
import type { ScenePipelines } from '@waterfallsim/studio/graphics/pipelines'
import type { SceneBindings } from '@waterfallsim/studio/graphics/scene-bindings'
import type { SkyFrame } from '@waterfallsim/studio/graphics/sky-monitor'
import type { RenderTimer } from '@waterfallsim/studio/graphics/timer'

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

interface SkySample {
  s: Settings
  time: number
  height: number
  mask: number
  flash: number
  fallback: number
  azimuth: number
  altitude: number
  p: Pick<ScenePipelines, 'captureSky' | 'filterSky'>
  variant: Variant
  timer: RenderTimer | undefined
}

/** Project the panorama once, then filter each preceding level. The return
 * value tells the timer whether this was the first pass of the frame. */
export function encodeSky(
  cmd: GPUCommandEncoder,
  sky: SceneBindings['sky'],
  frame: SkyFrame,
  sample: SkySample,
) {
  const { s, height, mask, flash, fallback, p, timer, variant } = sample
  const key = fallback ? '' : staticSkyKey(s, height, mask, flash)
  if (key && key === sky.key) return false
  for (const [level, { view, inputs }] of sky.levels.entries()) {
    const pass = cmd.beginRenderPass({
      label: level ? 'Filter sky' : 'Capture sky',
      ...(level === 0 && timer?.start()),
      colorAttachments: [{ view, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }],
    })
    pass.setBindGroup(0, inputs)
    pass.setBindGroup(1, sky.panorama)
    pass.setPipeline(level === 0 ? variant(p.captureSky) : p.filterSky)
    pass.draw(3)
    pass.end()
  }
  sky.key = key
  frame.revision++
  frame.azimuth = sample.azimuth
  frame.elevation = sample.altitude
  frame.rotation = s.skyYaw + s.skyDrift * sample.time
  return true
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
