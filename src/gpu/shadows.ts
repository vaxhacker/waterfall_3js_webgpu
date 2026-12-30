import type { Matrix4 } from 'three'
import { lipDraft } from '@waterfallsim/studio/scene/channel'
import { sheetWind } from '@waterfallsim/studio/scene/decompression'
import type { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { palmsMove } from '@waterfallsim/studio/scene/palms'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { landingShape } from '@waterfallsim/studio/scene/whitewater'
import { drawBankVertices, drawBankRanges } from '@waterfallsim/studio/graphics/bank-draw'
import { fixedBanks } from '@waterfallsim/studio/graphics/bank-visibility'
import { globalOffset as offset } from '@waterfallsim/studio/graphics/frame/globals'
import type { RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import { type BindingContext, bindGroup } from '@waterfallsim/studio/graphics/scene-bindings'
import type { Scenery } from '@waterfallsim/studio/graphics/scenery-draw'
import type { GroundMeshes } from '@waterfallsim/studio/graphics/terrain-draw'

/** All cameras see the same scene from the sun. Use the casters actually
 * ready to draw this frame, including while optional pipelines warm up. */
interface ShadowFrame extends Scenery, GroundMeshes {
  s: Settings
  time: number
  advancing: boolean
  skiffFrame: Float32Array | undefined
  miniature: boolean
  wait: boolean
  azimuth: number
  altitude: number
  light: Matrix4
  grain: number
  shaded: boolean

  detailed: boolean | undefined
  displacement: number | undefined
  reliefLayers: number
  cityService: readonly number[]
  shortRun: number
  discharge: number
  shape: ReturnType<typeof designerUniforms>
  single: boolean

  fans: GPUTextureView | undefined
  branches: boolean
}

export const plantShadowRate = (s: Settings, miniature: boolean) =>
  miniature ? 2 : s.quality === 'Low' ? 8 : 20

function shadowFrame(s: Settings, time: number, miniature: boolean) {
  if (s.space !== 'Gorge' || s.pattern !== 'None') return time
  const plants = (s.foliage || s.poppies) && (s.sway || (s.fanPower && s.fanPulse && s.fanHz))
  const moving = palmsMove(s) || s.skiff || (s.tideWheel && s.tideDrive)
  if (!plants && !moving && !(s.poppies && s.poppyNod) && !s.deer) return 0
  return Math.floor(time * plantShadowRate(s, miniature))
}

// A still clock can have a moving waterline. Use the actual inputs of
// isleWater, including the tide, flood, whirlpool and long wave phases.
function skiffWater(g: Float32Array) {
  return [
    g[offset.orrery + 3],
    g[offset.flood],
    g[offset.whirl + 3] ? g.subarray(offset.whirl, offset.funnel + 1).join() : '',
    g[offset.waves],
    g[offset.ice],
    g[offset.crystal + 3],
    g[offset.fluid + 1],
    g[offset.surface + 2],
    g[offset.shore + 3],
    g.subarray(offset.math, offset.math + 4).join(),
    g.subarray(offset.swellTurns, offset.swellTurns + 4).join(),
    g[offset.eye + 3],
  ].join()
}

/** Only dependencies of light-space geometry. Keep camera movement out of
 * this key. Wind is checked against the last draw, independently of time. */
function casterKey(frame: ShadowFrame) {
  const {
    s,
    time,
    miniature,
    azimuth,
    altitude,
    detailed,
    displacement,
    reliefLayers,
    cityService,
    fans,
    branches,
    vines,
    treeRoots,
    poppies,
    grove,
    iceCone,
    horses,
    deer,
    redwoods,
    shaded,
    christmas,
    slide,
    lipStones,
    shortRun,
    discharge,
    shape,
    single,
  } = frame
  return [
    detailed,
    displacement,
    !!fans,
    reliefLayers,
    s.cityBasin ? cityService.join() : '',
    s.foliageFilter,
    s.plantVariation,
    s.fanPower
      ? [
          s.fanPower,
          s.fanX,
          s.fanY,
          s.fanZ,
          s.fanYaw,
          s.fanTilt,
          s.fanLength,
          s.fanRadius,
          s.fanSpread,
          s.fanPulse,
          s.fanHz,
        ].join()
      : '',
    s.plantAge,
    s.growSeconds,
    s.growStart,
    s.growFront,
    s.growWave,
    s.growCycle,
    s.growSeconds ? Math.floor(time * 20) : 0,
    s.vineDensity,
    s.vineDrop,
    s.vineWall,
    s.vineRock,
    s.vineReach,
    s.vineSize,
    s.vineWind,
    s.vineFruit,
    vines?.revision,
    treeRoots?.revision,
    poppies?.revision,
    s.palmShade > 0 ? grove?.revision : undefined,
    iceCone?.revision,
    horses?.revision,
    deer?.revision,
    redwoods && [redwoods.revision, s.redwoodFlare, s.redwoodBark, shaded].join(),
    christmas?.revision,
    slide?.revision,
    branches ? s.gravity : undefined,
    s.ruinWear,
    s.riverGrade,
    s.riverRiffles,
    lipStones?.revision,
    s.riverEnabled,
    s.riverLength,
    s.riverWidth,
    s.riverDepth,
    s.riverEnabled ? lipDraft(s) : 0,
    s.meander,
    s.lip,
    // Cracks in the rim for the side streams, see rimStone in channel.wgsl.
    shortRun &&
      [
        Math.min(25, Math.round(s.sideJets * 100)),
        Math.round(s.fallGather),
        Math.round(s.freeze),
        Math.min(10, Math.round(discharge * 100)),
      ].join(),
    s.waterfallShape,
    s.fallStrength,
    single,
    azimuth,
    altitude,
    s.space,
    s.foliage,
    s.warp,
    s.tideWheel ? s.tideDrive : 0,
    frame.skiffFrame && skiffWater(frame.skiffFrame),
    shadowFrame(s, time, miniature),
    s.shrubs,
    s.grass,
    s.hemp,
    s.hempHeight,
    s.hempLeaf,
    s.hempForm,
    s.hempWidth,
    s.hempFlower,
    s.pattern,
    s.foreground,
    s.breeze,
    s.bearing,
    // Plants shrink away from falling water, as clearOfFalls in scene.wgsl.
    s.foliage ? [discharge, s.freeze, s.sideJets > 0.05, ...landingShape(s, shape)].join() : '',
    s.sway,
    s.gust,
    s.gustPeriod,
    s.flutter,
    s.windScale,
    s.grassFlex,
    s.hempFlex,
    s.fernFlex,
    s.pi,
    s.amplitude,
    s.rate,
    s.frequency,
    s.folds,
  ].join('/')
}

// The shared copy is a 1024² depth image on Low. Wait for the same light
// to survive two animated refreshes before retaining fixed stone.
function stoneKey({ s, miniature, architecture, azimuth, altitude, displacement }: ShadowFrame) {
  if (miniature || s.space !== 'Gorge' || s.pattern !== 'None') return ''
  if (!s.foliage || !s.sway || architecture.start < 400000) return ''
  return [azimuth, altitude, displacement ?? 0].join('/')
}

/** Owns the shadow pass and the single optional fixed-depth reservation.
 * The main depth target belongs to the scene and is also sampled by other passes. */
export class ShadowPass {
  private key = ''
  private stoneLight = ''
  private time = -Infinity
  private fanView: GPUTextureView | undefined
  private wind = 0
  private drift = 0
  private fixed?: { texture: GPUTexture; spans: number[] }
  private sunGroup?: GPUBindGroup
  private fanSun?: { view: GPUTextureView; group: GPUBindGroup }
  private plainSun?: GPUBindGroup

  constructor(
    private readonly assets: RenderAssets,
    private readonly context: BindingContext,
  ) {}

  private get plantSun() {
    const { device, p, uniforms, shared } = this.context
    this.plainSun ??= bindGroup(device, p.sunFrame, [{ buffer: uniforms[0] }, shared[0], shared[1]])
    return this.plainSun
  }

  releaseFixed() {
    if (this.fixed) this.assets.releaseDepth()
    delete this.fixed
    this.stoneLight = ''
  }

  invalidate() {
    this.key = ''
    this.releaseFixed()
  }

  private begin(cmd: GPUCommandEncoder, image: GPUTexture, stone: GPUBuffer, depthLoadOp: GPULoadOp) {
    const { device, p, uniforms, view } = this.context
    this.sunGroup ??= bindGroup(device, p.shadow.getBindGroupLayout(0), [{ buffer: uniforms[0] }])
    const pass = cmd.beginRenderPass({
      label: 'Sun shadow',
      colorAttachments: [],
      depthStencilAttachment: {
        view: view(image),
        depthClearValue: 1,
        depthLoadOp,
        depthStoreOp: 'store',
      },
    })
    pass.setPipeline(p.shadow)
    pass.setBindGroup(0, this.sunGroup)
    pass.setVertexBuffer(0, stone)
    return pass
  }

  private captureStone(cmd: GPUCommandEncoder, width: number, scan: GPUBindGroup, frame: ShadowFrame) {
    const texture = this.assets.reserveDepth(width)
    if (!texture) return
    const { architecture, stone, field, stones } = frame
    const { p } = this.context
    const spans = fixedBanks(architecture.bounds)
    const pass = this.begin(cmd, texture, stone, 'clear')
    drawBankRanges(pass, spans, 'spans')
    pass.setBindGroup(0, scan)
    field.draw(pass, p.scanShadow, false)
    stones?.draw(pass, p.scanShadow)
    pass.end()
    this.fixed = { texture, spans }
  }

  private drawBanks(pass: GPURenderPassEncoder, frame: ShadowFrame) {
    const { device, p, uniforms, shared } = this.context
    const { slide, stone, hemp, fans, count, density } = frame
    const fixed = this.fixed
    if (slide) {
      slide.drawStone(pass, p.shadow)
      pass.setVertexBuffer(0, stone)
    }
    let start = drawBankRanges(pass, fixed?.spans, 'gaps')
    // Keep all the rocks on the depth-only pipeline. Switch only at the
    // first fan. Any vines or shoots after the fans remain opaque.
    const firstFan = hemp[0]?.first
    if (fans && firstFan !== undefined && firstFan < count) {
      if (start < firstFan) pass.draw(firstFan - start, 1, start)
      start = firstFan
      if (this.fanSun?.view !== fans)
        this.fanSun = {
          view: fans,
          group: device.createBindGroup({
            layout: p.hempShadow.getBindGroupLayout(0),
            entries: [
              { binding: 0, resource: { buffer: uniforms[0] } },
              { binding: 2, resource: shared[1] },
              { binding: 7, resource: fans },
            ],
          }),
        }
      pass.setPipeline(p.hempShadow)
      pass.setBindGroup(0, this.fanSun.group)
    }
    drawBankVertices(pass, hemp, count, density, start)
  }

  private drawCasters(pass: GPURenderPassEncoder, frame: ShadowFrame) {
    const { p } = this.context
    const {
      s,
      treeRoots,
      poppies,
      grove,
      vines,
      iceCone,
      horses,
      deer,
      wait,
      redwoods,
      shaded,
      light,
      grain,
      christmas,
    } = frame
    treeRoots?.drawShadow(pass, this.context)
    if (poppies) {
      pass.setPipeline(p.poppyShadow)
      pass.setBindGroup(0, this.plantSun)
      poppies.draw(pass, 'all', false, 1)
    }
    if (grove && s.palmShade > 0) {
      pass.setPipeline(p.groveShadow)
      pass.setBindGroup(0, this.plantSun)
      grove.draw(pass, 'all')
    }
    if (vines) {
      pass.setPipeline(p.vineShadow)
      pass.setBindGroup(0, this.plantSun)
      vines.draw(pass, 'all')
    }
    if (iceCone) {
      pass.setBindGroup(0, this.plantSun)
      iceCone.draw(
        pass,
        () => p.icicleShadow,
        () => p.iceGroundShadow,
        () => p.iceShellShadow,
      )
    }
    if (horses) {
      pass.setBindGroup(0, this.plantSun)
      horses.draw(pass, p.horseShadow)
    }
    if (deer) {
      pass.setBindGroup(0, this.plantSun)
      deer.draw(pass, { body: p.deerShadow, head: p.deerHeadShadow }, wait, () => 2)
    }
    if (redwoods && shaded) {
      pass.setBindGroup(0, this.plantSun)
      redwoods.shine(light, grain)
      redwoods.draw(pass, 'sun', (key, { sun }) => (sun ? p.redwoodSun(key) : undefined))
    }
    if (christmas) {
      pass.setBindGroup(0, this.plantSun)
      christmas.all('sun', grain)
      christmas.draw(pass, 'sun', (key, { sun }) => (sun ? p.xmasSun(key) : undefined))
    }
  }

  private refresh(cmd: GPUCommandEncoder, shadow: GPUTexture, scan: GPUBindGroup, frame: ShadowFrame) {
    const { s, time, miniature, advancing, field, stone, stones, lipStones, poppies, fans } = frame
    // Compare wind against the last depth pass. Small changes can follow the
    // plant shadow clock, but must never accumulate unchecked.
    const wind = s.foliage || poppies ? s.wind : 0
    const drift = s.foliage ? sheetWind(s) : 0
    const windChanged = wind !== this.wind || drift !== this.drift
    const gentleGust =
      windChanged &&
      s.foliage &&
      s.sway &&
      s.routes.wind &&
      !miniature &&
      advancing &&
      time > this.time &&
      Math.abs(wind - this.wind) < 0.025 &&
      Math.abs(drift - this.drift) < 0.025
    const key = casterKey(frame)
    const fixedLight = stoneKey(frame)
    if (this.stoneLight !== fixedLight) this.releaseFixed()
    if (this.key === key && (!windChanged || gentleGust) && this.fanView === fans) return

    field.shadows(s)
    if (fixedLight && this.stoneLight === fixedLight && time > this.time && !this.fixed)
      this.captureStone(cmd, shadow.width, scan, frame)
    const { fixed } = this
    if (fixed)
      cmd.copyTextureToTexture({ texture: fixed.texture }, { texture: shadow }, [shadow.width, shadow.height])
    const pass = this.begin(cmd, shadow, stone, fixed ? 'load' : 'clear')
    this.drawBanks(pass, frame)
    this.drawCasters(pass, frame)
    const { p } = this.context
    pass.setBindGroup(0, scan)
    field.draw(pass, p.scanShadow, s.foliage, undefined, fixed ? 'leaves' : 'all')
    if (!fixed) stones?.draw(pass, p.scanShadow)
    lipStones?.draw(pass, p.scanShadow)
    pass.end()
    this.key = key
    this.stoneLight = fixedLight
    this.time = time
    this.fanView = fans
    this.wind = wind
    this.drift = drift
  }

  encode(cmd: GPUCommandEncoder, shadow: GPUTexture, scan: GPUBindGroup, frame: ShadowFrame) {
    this.refresh(cmd, shadow, scan, frame)
    // The grove's distant cascade can move even when the near depth map stays valid.
    frame.redwoods?.castFar(cmd, this.plantSun, frame.shaded ? this.context.p.redwoodFar : undefined)
  }
}
