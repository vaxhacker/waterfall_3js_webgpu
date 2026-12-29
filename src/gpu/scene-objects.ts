import type { Vector3 } from 'three'
import type { Simulation } from '@waterfallsim/studio/scene/dynamics'
import { floodLevel } from '@waterfallsim/studio/scene/flood-memory'
import { hasIceCone } from '@waterfallsim/studio/scene/ice-cone'
import { hasIceFront } from '@waterfallsim/studio/scene/ice-front'
import { automated, coatReturns } from '@waterfallsim/studio/scene/moss-growth'
import { poolTide } from '@waterfallsim/studio/scene/orrery'
import { palmGrove } from '@waterfallsim/studio/scene/palms'
import { redwoodsGrow } from '@waterfallsim/studio/scene/redwoods'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import { BranchDraw } from '@waterfallsim/studio/graphics/branch-draw'
import { ChristmasTrees } from '@waterfallsim/studio/graphics/christmas/trees'
import { HorseHerd } from '@waterfallsim/studio/graphics/horse-herd'
import { DeerHerd } from '@waterfallsim/studio/graphics/deer-herd'
import { IceConeDraw } from '@waterfallsim/studio/graphics/ice-cone'
import { IceFrontDraw } from '@waterfallsim/studio/graphics/ice-front'
import type { Looks, ShowLook } from '@waterfallsim/studio/graphics/looks'
import { coatPlants, coatSupports, MossCoat, strandsGrow } from '@waterfallsim/studio/graphics/moss-coat'
import { PalmGrove } from '@waterfallsim/studio/graphics/palm-grove'
import { palmRoots } from '@waterfallsim/studio/graphics/palm-sites'
import { automaticRoots, mushroomLine, placePatches } from '@waterfallsim/studio/graphics/planting'
import { PoppyBed } from '@waterfallsim/studio/graphics/poppy-bed'
import { patience, RedwoodGrove } from '@waterfallsim/studio/graphics/redwoods/grove'
import type { RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import type { QualityLevel } from '@waterfallsim/studio/graphics/render-quality'
import { allocateTogether } from '@waterfallsim/studio/graphics/resources'
import { plantShadowRate } from '@waterfallsim/studio/graphics/shadows'
import { TreeRootDraw, treeRootPasses } from '@waterfallsim/studio/graphics/tree-root-draw'

interface GrowthFrame {
  s: Settings
  sim: Simulation
  /** Original land, the ground with the slide, then the surface with placed rocks. */
  land: Terrain
  ground: Terrain
  terrain: Terrain
  area: string
  quality: QualityLevel
  opening: boolean
  wait: boolean
  shaped: boolean | undefined
  shows: ShowLook
  sun: Vector3
  pictureTime: number
  weightTime: number
}

/** A scene keeps its own meshes while their pipelines compile. Return only
 * the meshes that all cameras and the sun can use on this frame. */
export class SceneObjects {
  private get p() {
    return this.assets.pipelines
  }
  private readonly automatic = new Float32Array(32 * 4)
  readonly rooted = new Float32Array(this.automatic.length)
  private roots = this.rooted
  private patchLayout: string | undefined
  private fungusLine = 0

  private treeRoots?: TreeRootDraw
  private iceCone?: IceConeDraw
  private iceFront?: IceFrontDraw
  private branches?: BranchDraw
  poppies?: PoppyBed
  grove?: PalmGrove
  moss?: MossCoat
  horses?: HorseHerd
  deer?: DeerHerd
  redwoods?: RedwoodGrove
  christmas?: ChristmasTrees

  constructor(
    private readonly device: GPUDevice,
    private readonly assets: RenderAssets,
    private readonly miniature: boolean,
    private readonly looks: Looks,
  ) {}

  get growing() {
    return !!(
      this.treeRoots?.growing ||
      this.moss?.growing ||
      this.horses?.building ||
      this.deer?.building ||
      this.redwoods?.growing ||
      (this.christmas?.any && this.christmas.growing)
    )
  }

  resetLand(s: Settings, terrain: Terrain) {
    this.fungusLine = automaticRoots(s, terrain, this.automatic)
    this.rooted.set(this.automatic)
    this.patchLayout = undefined
    this.resetPalms()
  }

  resetPalms() {
    this.roots = this.rooted
  }

  restartIce() {
    this.iceCone?.restart()
  }

  growAhead(s: Settings, ground: Terrain, area: string) {
    if (!s.xmasTrees) return
    this.christmas ??= new ChristmasTrees(this.device, this.p.xmasFrame)
    this.christmas.ahead(s, ground, area)
  }

  private positions(frame: GrowthFrame) {
    const { s, quality, wait } = frame
    // The flood controls change without rebuilding the banks. Leave the trees in place.
    if (
      (s.fungi || s.tendrils || s.spores) &&
      (this.fungusLine !== mushroomLine(s) || this.patchLayout !== s.mushroomPatches)
    ) {
      if (this.fungusLine !== mushroomLine(s))
        this.fungusLine = automaticRoots(s, frame.land, this.automatic, true)
      this.rooted.set(this.automatic.subarray(64), 64)
      placePatches(s, frame.land, this.rooted)
      this.patchLayout = s.mushroomPatches
    }
    const palms = 4 * Math.min(16, Math.floor(s.palms))
    if (palms && this.roots === this.rooted)
      this.roots = palmRoots(s, frame.ground.bare ? frame.ground : frame.terrain, this.rooted)
    if (treeRootPasses(s))
      this.treeRoots ??= new TreeRootDraw((data, usage) => this.assets.upload(data, usage))
    // They stay where they grow when someone places rocks, but stand on the rock of a slide.
    this.treeRoots?.update(s, frame.ground, frame.area, this.roots, quality && !this.miniature ? 1 : 0, wait)
    const treeRoots = this.treeRoots?.active ? this.treeRoots : undefined
    return { treeRoots, palms: this.roots.subarray(0, palms), trees: this.rooted.subarray(palms) }
  }

  private ice(frame: GrowthFrame) {
    const { device, p } = this
    const { s, sun, pictureTime, weightTime, shows } = frame
    const quality = this.miniature ? 0 : frame.quality
    if (hasIceCone(s)) this.iceCone ??= new IceConeDraw(device, p.poppyFrame)
    this.iceCone?.update(
      s,
      frame.terrain,
      poolTide(s, pictureTime) + floodLevel(s, pictureTime),
      quality,
      weightTime,
    )
    const iceCone = shows('ice column', !!this.iceCone?.active, `${s.shadows}`) ? this.iceCone : undefined
    if (hasIceFront(s)) this.iceFront ??= new IceFrontDraw(device, p.poppyFrame)
    this.iceFront?.update(s, [sun.x, sun.y, sun.z], pictureTime, quality)
    const iceFront = shows('ice front', !!this.iceFront?.active) ? this.iceFront : undefined
    return { iceCone, iceFront }
  }

  private plant(frame: GrowthFrame) {
    const { device, p } = this
    const { s, shows } = frame
    // Automation can cross zero often, so a mapped bed waits for its return.
    if (s.poppies > 0) this.poppies ??= new PoppyBed(device, p.poppyFrame)
    else if (this.poppies && !automated(s, 'poppies')) {
      this.poppies.destroy()
      delete this.poppies
    }
    // Rocks someone places leave the poppies where they grow.
    this.poppies?.plant(s, frame.land, frame.area)
    const poppies = shows('poppies', !!this.poppies?.stems.length, `${s.shadows}`) ? this.poppies : undefined
    // The plain palms stay up until the passes of the grove are compiled.
    const newPalms = shows('palms', palmGrove(s), `${s.shadows}`)
    if (newPalms) this.grove ??= new PalmGrove(device, p.poppyFrame)
    else if (this.grove && !palmGrove(s) && !automated(s, 'palms')) {
      this.grove.destroy()
      delete this.grove
    }
    if (newPalms) this.grove?.plant(s, frame.ground, frame.area, this.roots)
    const grove = newPalms ? this.grove : undefined
    return { poppies, grove }
  }

  private coat(cmd: GPUCommandEncoder, frame: GrowthFrame) {
    const { device, p } = this
    const { s, sim, wait, opening, quality: q, shows } = frame
    // Each plant has passes of its own, so each waits for them alone.
    const coats = coatPlants(s)
    const plants = (['lichen', 'moss'] as const).filter(plant =>
      shows(plant, coats.includes(plant), `${coatSupports(s)}`),
    )
    const strands = shows('moss strands', strandsGrow(s)),
      waits = coatReturns(s)
    const previous = this.moss
    const changed = !!previous && previous.quality !== q
    const update = (coat: MossCoat) =>
      coat.update(cmd, s, sim.mossGrowth.cover(s, sim.time), plants, changed || opening || wait)
    if (plants.length && (!previous || changed)) {
      // Keep the visible coat until all tiles and both camera writes succeed.
      this.moss = allocateTogether(resources => {
        const next = resources.add(new MossCoat(device, p.mossFrame, q))
        update(next)
        return next
      })
      previous?.destroy()
    } else if (changed || (!plants.length && !waits)) {
      previous?.destroy()
      delete this.moss
    } else if (previous) update(previous)
    const coated = this.moss?.plants ?? []
    return { coated, strands, waits }
  }

  private ranch(frame: GrowthFrame) {
    const { s, shows } = frame
    if (s.horses) {
      this.horses ??= new HorseHerd(this.device)
      this.horses.gather(s, frame.ground)
    } else if (this.horses) {
      this.horses.destroy()
      delete this.horses
    }
    return shows('horses', !!this.horses?.any, String(s.shadows)) ? this.horses : undefined
  }

  private herd(frame: GrowthFrame) {
    const { device, p } = this
    const { s, sim, wait, shows } = frame
    if (s.deer) this.deer ??= new DeerHerd(device, p.deerFrame)
    else if (this.deer) {
      this.deer.destroy()
      delete this.deer
    }
    this.deer?.gather(s, frame.ground, frame.area, wait)
    const deer = shows('deer', !!this.deer?.any, `${s.shadows}`) ? this.deer : undefined
    deer?.move(s, sim.time, undefined, (x, z) => sim.poolLevel(s, x, z))
    return deer
  }

  private groveFor(frame: GrowthFrame) {
    const { device, p } = this
    const { s, quality: q, shows, shaped, wait, opening } = frame
    // Another kind has other bark and leaves. The trees that stand stay until those can be drawn.
    const grown = redwoodsGrow(s),
      giant = s.redwoodKind === 'Giant sequoia',
      fineBark = q > 0 && !this.miniature
    // Keep the grove and its shadows on one compilation queue. A click on
    // Grow redwoods needn't wait for unrelated effects of the scene.
    const trees = () => {
      const done = p.warmRedwoods(giant, s.shadows, shaped)
      if (s.shadows) this.looks.prepare('redwood shadows', ` ${shaped}`, done)
      return done
    }
    const coast = shows('redwoods', grown && !giant, '', trees),
      sierra = shows('sequoias', grown && giant, '', trees)
    const wooded = coast || sierra || (grown && !!this.redwoods)
    const sequoia = sierra || (!coast && !!this.redwoods?.sequoia)
    const stood = !!this.redwoods
    if (this.redwoods && (this.redwoods.fine !== fineBark || this.redwoods.sequoia !== sequoia || !grown)) {
      this.redwoods.destroy()
      delete this.redwoods
    }
    const haste = wait
      ? patience.picture
      : opening || (stood && !this.redwoods)
        ? patience.opening
        : patience.running
    if (wooded) this.redwoods ??= new RedwoodGrove(device, p.redwoodLayouts, fineBark, sequoia)
    const redwoods =
      wooded && this.redwoods?.plant(s, frame.land, frame.area, haste) ? this.redwoods : undefined
    // Where shadows are turned on later, the trees stay as they are until theirs can be drawn.
    const shaded = shows('redwood shadows', wooded && s.shadows, '', () => p.warmRedwoodShadows())
    return { redwoods, shaded }
  }

  private firs(frame: GrowthFrame) {
    const { device, p } = this
    const { s, sim, wait, opening, shows } = frame
    if (s.xmasTrees) this.christmas ??= new ChristmasTrees(device, p.xmasFrame)
    else if (this.christmas) {
      this.christmas.destroy()
      delete this.christmas
    }
    this.christmas?.plant(s, frame.ground, frame.area)
    const christmas = shows('christmas trees', !!this.christmas?.any, `${s.shadows}`)
      ? this.christmas
      : undefined
    christmas?.update(s, sim.time, wait || opening)
    return christmas
  }

  update(cmd: GPUCommandEncoder, frame: GrowthFrame) {
    return {
      ...this.positions(frame),
      ...this.ice(frame),
      ...this.plant(frame),
      ...this.coat(cmd, frame),
      horses: this.ranch(frame),
      deer: this.herd(frame),
      ...this.groveFor(frame),
      christmas: this.firs(frame),
    }
  }

  updateBranches(s: Settings, sim: Simulation, terrain: Terrain, shows: ShowLook) {
    const { device, p } = this
    const planted = !!(s.foliage && terrain.vines)
    if (planted) this.branches ??= new BranchDraw(device, p.poppyFrame, this.miniature)
    else if (this.branches && !terrain.vines) {
      this.branches.destroy()
      delete this.branches
    }
    const branches = planted ? this.branches : undefined
    branches?.update(s, sim, plantShadowRate(s, this.miniature))
    const vines = shows('vines', planted, `${s.shadows}`) ? branches : undefined
    return { branches, vines }
  }

  destroy() {
    this.treeRoots?.destroy()
    this.iceCone?.destroy()
    this.iceFront?.destroy()
    this.poppies?.destroy()
    this.branches?.destroy()
    this.grove?.destroy()
    this.moss?.destroy()
    this.horses?.destroy()
    this.deer?.destroy()
    this.redwoods?.destroy()
    this.christmas?.destroy()
  }
}
