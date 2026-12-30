import { hasGorge } from '@waterfallsim/studio/scene/basalt-gorge'
import { reliefMask } from '@waterfallsim/studio/scene/reliefs'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { needsCliffMap, streamedMaps } from '@waterfallsim/studio/graphics/materials'
import type { RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import type { BindingContext } from '@waterfallsim/studio/graphics/scene-bindings'
import { GalaxyArrival } from '@waterfallsim/studio/graphics/static-sky'

interface MapOptions {
  cinematic: boolean
  live: boolean
}

/** A material stream is shared across views. Each camera keeps its own
 * transition into a newly arrived sky. Sample once before binding a frame
 * so the light, probes and uniforms all see the same set of layers. */
export class SceneMaps {
  private readonly arrival = new GalaxyArrival()

  constructor(
    private readonly maps: GPUTexture,
    private readonly assets: RenderAssets,
    private readonly view: BindingContext['view'],
  ) {}

  prefetch(s: Settings) {
    streamedMaps(this.maps)?.request(s)
  }

  sample(s: Settings, options: MapOptions) {
    const stream = streamedMaps(this.maps)
    const surface = options.cinematic && s.rockScan > 0 ? stream?.surfaceView : undefined
    stream?.request(s)
    const atlas = stream?.view ?? this.view(this.maps)
    const galaxy = stream?.galaxyView ?? this.view(this.assets.noise)
    const fallback = stream
      ? this.arrival.fallback(s.backdrop, !!stream.galaxyView, options.live, performance.now())
      : 0
    const fans = s.foliage && s.hemp > 0 && s.hempForm !== 'Classic fans' ? stream?.hempView : undefined
    const mineral = stream?.mineralView(s.bed)
    // An explicit cinematic scan takes priority over either landscape.
    const shore = hasGorge(s) ? stream?.gorgeView : needsCliffMap(s) ? stream?.cliffView : undefined
    const bankSurface = surface ?? shore ?? this.view(this.assets.noise)
    this.assets.bindBanks(stream?.reliefView ?? atlas, bankSurface, stream?.hempView, mineral ?? atlas)

    // Mineral arrival invalidates paused probes. Its extra bit cannot go
    // into the 24-bit layer mask that the shader reads as a float.
    const layers = stream?.mask
    const probeBits = (mineral ? 1 << 24 : 0) | (shore && !surface ? 1 << 25 : 0)
    return {
      atlas,
      galaxy,
      fallback,
      fans,
      mask: layers ?? 0xffffff,
      probeMask: probeBits ? (layers ?? 0) | probeBits : layers,
      reliefLayers: reliefMask(s) & (stream?.reliefReady ?? 0),
      detailed: stream?.detailed,
      bankSurface,
      surface: !!surface,
      surfaceMean: surface && stream ? stream.surfaceMean : shore ? -1 : 0,
    }
  }
}
