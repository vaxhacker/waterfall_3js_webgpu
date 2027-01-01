import { redwoodsGrow } from '@waterfallsim/studio/scene/redwoods'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { TreeMonitor } from '@waterfallsim/studio/graphics/christmas/monitor'
import { firPasses } from '@waterfallsim/studio/graphics/christmas/passes'
import type { DeerMonitor } from '@waterfallsim/studio/graphics/deer-monitor'
import type { Looks } from '@waterfallsim/studio/graphics/looks'
import { coatPlants, MossCoat, strandsGrow } from '@waterfallsim/studio/graphics/moss-coat'
import type { MossFrame, MossMonitor } from '@waterfallsim/studio/graphics/moss-monitor'
import type { PineMonitor } from '@waterfallsim/studio/graphics/pine-monitor'
import type { PalmMonitor } from '@waterfallsim/studio/graphics/palm-monitor'
import type { PoppyMonitor } from '@waterfallsim/studio/graphics/poppy-monitor'
import { mushroomProp, pineProp, seaProp, sporeProp } from '@waterfallsim/studio/graphics/props'
import type { RedwoodMonitor } from '@waterfallsim/studio/graphics/redwood-monitor'
import { RedwoodGrove } from '@waterfallsim/studio/graphics/redwoods/grove'
import type { RenderAssets } from '@waterfallsim/studio/graphics/render-assets'
import { type BindingContext, bindGroup } from '@waterfallsim/studio/graphics/scene-bindings'
import type { SceneObjects } from '@waterfallsim/studio/graphics/scene-objects'
import type { ShroomMonitor } from '@waterfallsim/studio/graphics/shroom-monitor'
import type { TankMonitor } from '@waterfallsim/studio/graphics/tank-monitor'
import type { WindowFrame } from '@waterfallsim/studio/graphics/window-stage'

/** The foot and the full tree take turns. Keep the flag on this frame
 * so a closed window never holds a previous scene's bind group. */
export interface SubmittedFrame extends WindowFrame {
  redwoodShown?: boolean
}

/** Independent cameras draw their own objects with the scene's last
 * submitted uniforms. The window keeps its picture during compilation. */
export class SceneWindows {
  constructor(
    private readonly context: Pick<BindingContext, 'device' | 'p' | 'shared'>,
    private readonly assets: RenderAssets,
    private readonly objects: SceneObjects,
    private readonly looks: Looks,
  ) {}

  pines(frame: WindowFrame, screen: PineMonitor, force: boolean) {
    const { device, p } = this.context
    screen.deferred = !this.looks.shows('pine window', true, '', false, () =>
      p.ready(() => p.warmProp(pineProp)),
    )
    if (!screen.deferred) screen.paint(device, frame, p.prop(pineProp), force)
  }

  /** A few palms of their own, for a window. */
  palms(frame: WindowFrame, screen: PalmMonitor, force: boolean) {
    const { device, p } = this.context
    screen.deferred = !this.looks.shows('palm window', true, '', false, () =>
      p.ready(() => {
        p.warm('grove')
        p.warm('groveShadow')
      }),
    )
    if (!screen.deferred)
      screen.paint(
        device,
        {
          ...frame,
          layout: p.poppyFrame,
          pipeline: p.grove,
          shadowPipeline: p.groveShadow,
          bindSun: camera =>
            bindGroup(device, p.sunFrame, [
              { buffer: camera },
              this.context.shared[0],
              this.context.shared[1],
            ]),
        },
        force,
      )
  }

  /** A stone of its own with the moss and lichen of the scene, for a window. */
  moss(frame: WindowFrame, screen: MossMonitor, force: boolean, contact: GPUBuffer) {
    const { device, p } = this.context
    const { s } = frame,
      coat = this.windowCoat(s, contact)
    const stone = this.looks.shows('stone window', true, '', false, () =>
      p.ready(() => p.warm('placedStone')),
    )
    // Never the stone without what grows on it. The last picture stays until then.
    screen.deferred = !stone || (coatPlants(s).length > 0 && !coat?.scene.complete(s))
    if (!screen.deferred)
      screen.paint(device, { ...frame, stone: p.placedStone, bank: this.assets.bankPass(), coat }, force)
  }

  /** What a window needs to grow moss and lichen on a stone of its own. Every
   * pass gets ready as the window opens, so that no kind has to wait for it. */
  private windowCoat(s: Settings, contact: GPUBuffer): MossFrame['coat'] {
    const { device, p, shared } = this.context
    const scene = this.objects.moss
    if (
      !this.looks.shows('moss window', true, '', false, () =>
        p.ready(() => {
          p.warmMossWork(true)
          for (const pass of ['mossScan', 'lichenScan', 'mossStrands'] as const) p.warm(pass)
        }),
      ) ||
      !scene
    )
      return
    const strands = strandsGrow(s)
    return {
      scene,
      make: () => new MossCoat(device, p.mossFrame, scene.quality, scene),
      stand: (cmd, coat, camera, stones) => {
        if (strands)
          coat.stand(
            cmd,
            p.strandSteps(),
            p.strandFrame,
            'window',
            () => stones.supports,
            [camera],
            shared[0],
            shared[1],
            contact,
          )
        else coat.fell()
      },
      draw: (pass, coat, stones) => {
        coat.bind(pass, 0)
        for (const plant of coat.plants) stones.draw(pass, p.coat(plant, 'Scan'))
        coat.drawStrands(pass, () => p.mossStrands, 0)
      },
    }
  }

  /** The deer once more, for a window. */
  deer(frame: WindowFrame, screen: DeerMonitor, force: boolean) {
    const { device, p } = this.context
    screen.deferred = !this.looks.shows('deer window', true, '', false, () =>
      p.ready(() => {
        for (const key of ['deer', 'deerHead', 'deerHair'] as const) p.warm(key)
      }),
    )
    // The skins are built while the passes compile.
    if (screen.deferred) screen.prepare(device, p.deerFrame)
    else
      screen.paint(
        device,
        { ...frame, layout: p.deerFrame, pipes: { body: p.deer, head: p.deerHead, hair: p.deerHair } },
        force,
      )
  }

  /** One Christmas tree of its own, for a window. */
  tree(frame: WindowFrame, screen: TreeMonitor, force: boolean) {
    const { device, p } = this.context
    const whole = this.looks.shows('christmas window', true, '', false, () =>
      p.ready(() => p.warmXmas(false, undefined, true)),
    )
    // The bare tree stands as soon as it can be drawn, and what hangs on it follows piece by piece.
    screen.deferred = !whole && !firPasses.every(p.xmasIfReady)
    if (!screen.deferred)
      screen.paint(device, { ...frame, layout: p.xmasFrame, pipeline: whole ? p.xmas : p.xmasIfReady }, force)
    // A paused scene has to come back for the rest.
    if (!whole) screen.deferred = true
  }

  /** The poppies once more, for a window. */
  poppies(frame: WindowFrame, screen: PoppyMonitor, force: boolean) {
    const { device, p } = this.context
    screen.deferred = !this.looks.shows('poppy window', true, '', false, () =>
      p.ready(() => p.warm('poppies')),
    )
    if (screen.deferred) return
    screen.paint(device, { ...frame, layout: p.poppyFrame, pipeline: p.poppies }, force)
  }

  /** A few mushrooms of their own, for a window. */
  shrooms(frame: WindowFrame, screen: ShroomMonitor, force: boolean) {
    const { device, p } = this.context
    screen.deferred = !this.looks.shows('mushroom window', true, '', false, () =>
      p.ready(() => {
        p.warmProp(mushroomProp)
        p.warmProp(sporeProp)
      }),
    )
    if (!screen.deferred)
      screen.paint(device, { ...frame, caps: p.prop(mushroomProp), spores: p.prop(sporeProp) }, force)
  }

  /** The animals of the pool in a tank of their own, for a window. */
  tank(frame: WindowFrame, screen: TankMonitor, force: boolean) {
    const { device, p } = this.context
    screen.deferred = !this.looks.shows('tank window', true, '', false, () =>
      p.ready(() => p.warmProp(seaProp)),
    )
    if (!screen.deferred) screen.paint(device, { ...frame, animals: p.prop(seaProp) }, force)
  }

  /** An example redwood for a window, in the same way. It has bark of its own kind, planted or not. */
  redwood(frame: SubmittedFrame, screen: RedwoodMonitor, force: boolean, fine: boolean) {
    const { device, p } = this.context
    const { s } = frame,
      sequoia = s.redwoodKind === 'Giant sequoia'
    const { redwoods } = this.objects
    const planting = redwoodsGrow(s) && (!redwoods || redwoods.sequoia !== sequoia || redwoods.growing)
    screen.planting(planting)
    screen.deferred = !this.looks.shows(sequoia ? 'sequoia window' : 'redwood window', true, '', false, () =>
      p.warmRedwoods(sequoia, false, undefined, true),
    )
    if (screen.deferred) return
    // The bark of the other kind gets ready behind the first picture, or choosing it would show the old tree for seconds.
    if (screen.drawn && !planting && !p.oneByOne)
      this.looks.shows(sequoia ? 'redwood window' : 'sequoia window', true, '', false, () =>
        p.warmRedwoods(!sequoia, false, undefined, true),
      )
    // The foot and the whole tree take turns, so that no frame has to grow both.
    screen.deferred = !force && !!frame.redwoodShown
    if (screen.deferred) return
    if (
      screen.paint(
        device,
        {
          ...frame,
          sequoia,
          fine,
          pipeline: p.redwood,
          clear: () => new RedwoodGrove(device, p.redwoodLayouts, fine, sequoia),
        },
        force,
      )
    )
      frame.redwoodShown = true
  }
}
