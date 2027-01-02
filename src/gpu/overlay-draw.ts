import type { Settings } from '@waterfallsim/studio/scene/settings'
import { precipitationCount } from '@waterfallsim/studio/scene/weather-input'
import type { Variant } from '@waterfallsim/studio/graphics/coverage'
import type { prepareHeat } from '@waterfallsim/studio/graphics/heat-draw'
import { type FireMap, nearFire } from '@waterfallsim/studio/graphics/lava-fire'
import type { prepareParticles } from '@waterfallsim/studio/graphics/particle-draw'
import type { RainContacts } from '@waterfallsim/studio/graphics/rain-contacts'
import type { RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import type { QualityLevel } from '@waterfallsim/studio/graphics/render-quality'
import type { SceneBindings } from '@waterfallsim/studio/graphics/scene-bindings'
import type { SpherePass } from '@waterfallsim/studio/graphics/suspended'

interface Overlays {
  s: Settings
  quality: QualityLevel
  assets: RenderAssets
  bindings: SceneBindings
  frame: GPUBindGroup
  primary: Variant
  spheres: SpherePass | undefined
  fire: FireMap | undefined
  strands: boolean
  combustion: ReturnType<typeof prepareHeat>
  particles: ReturnType<typeof prepareParticles>
  rain: RainContacts
  contacts: number
  overPool: boolean
  vents: boolean
  drops: number
  solidCount: number
}

/** Transparent draws stay in scene order. Only the middle layer reads
 * the depth it is tested against. Skip it entirely on a clear day. */
export function encodeOverlays(cmd: GPUCommandEncoder, layers: Overlays) {
  const {
    s,
    quality,
    assets,
    bindings,
    frame,
    primary,
    spheres,
    fire,
    strands,
    combustion,
    particles,
    rain,
    contacts,
    overPool,
    vents,
    drops,
    solidCount,
  } = layers
  const { pipelines: p } = assets
  const { attachments } = bindings
  const { flames, drawHeat } = combustion
  const leaves = s.foliage && s.leafFall > 0
  const precipitation = precipitationCount(s)

  function overlay(depth: GPURenderPassDepthStencilAttachment) {
    const pass = cmd.beginRenderPass({ colorAttachments: attachments.pool, depthStencilAttachment: depth })
    pass.setBindGroup(0, frame)
    return pass
  }

  fire?.draw(cmd, frame)
  let pass: GPURenderPassEncoder | undefined
  if (spheres || flames) {
    pass = overlay(attachments.loadDepth)
    spheres?.draw(pass, p, primary)
    if (flames) drawHeat(pass, primary)
  }

  // The refraction source has already been overwritten at the waterline.
  // Draw the air in front of it using the depth of the completed scene.
  const air = fire || contacts || overPool || particles.active
  if (air) {
    pass?.end()
    pass = overlay(attachments.readDepth)
    if (fire) {
      if (strands) {
        pass.setPipeline(primary(p.lavaStrands))
        pass.draw(nearFire.strandVertices, nearFire.streams * nearFire.layers)
      }
      pass.setPipeline(primary(p.lavaBlaze))
      pass.setBindGroup(1, fire.inputs(attachments.readDepth.view))
      pass.draw(nearFire.boxVertices, nearFire.boxes)
    }
    if (overPool) {
      pass.setPipeline(primary(p.crown))
      pass.draw(96 * 6, 8)
    }
    if (contacts) {
      pass.setPipeline(primary(p.rainContacts))
      rain.draw(pass, contacts, quality > 0)
    }
    particles.drawSpray(pass, primary, false)
    particles.drawMotes(pass, primary, false)
  }

  if (vents || drops) {
    // With no intervening particles, reuse the first writable pass.
    if (air) {
      pass?.end()
      pass = undefined
    }
    pass ??= overlay(attachments.loadDepth)
    if (vents) {
      pass.setPipeline(primary(p.bubble))
      pass.draw(quality === 0 ? 12 * 6 * 6 : 24 * 10 * 6, s.ventCount)
      pass.setPipeline(primary(p.vapor))
      pass.draw(6, s.ventCount * 10)
    }
    if (drops) {
      pass.setPipeline(primary(p.glass))
      pass.setBindGroup(1, bindings.lens)
      pass.draw(6, drops, 0, solidCount)
    }
  }
  if (leaves || precipitation) {
    pass ??= overlay(attachments.readDepth)
    pass.setPipeline(primary(p.plain && (s.weather === 'Clear' || !s.rain) ? p.leafWeather : p.weather))
    if (leaves) pass.draw(6, 860)
    if (precipitation) {
      pass.setIndexBuffer(assets.sprite, 'uint16')
      pass.drawIndexed(6, precipitation, 0, 0, 860)
    }
  }
  pass?.end()
}
