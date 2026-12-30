import { colorUniforms } from '@waterfallsim/studio/scene/color'
import type { designerUniforms } from '@waterfallsim/studio/scene/designer'
import { lifeUniforms } from '@waterfallsim/studio/scene/life'
import { mixtureUniforms } from '@waterfallsim/studio/scene/liquid-mix'
import { inBlocks } from '@waterfallsim/studio/scene/long-clock'
import { moteUniforms } from '@waterfallsim/studio/scene/motes'
import { nightUniforms } from '@waterfallsim/studio/scene/night-effects'
import { oilUniforms } from '@waterfallsim/studio/scene/oil'
import { rippleUniforms } from '@waterfallsim/studio/scene/ripples'
import { sandUniforms } from '@waterfallsim/studio/scene/sand'
import { saverUniforms } from '@waterfallsim/studio/scene/saver'
import { sceneryUniforms } from '@waterfallsim/studio/scene/scenery'
import { skyUniforms } from '@waterfallsim/studio/scene/sky'
import type { SlideFrame } from '@waterfallsim/studio/scene/slides'
import { textureUniforms } from '@waterfallsim/studio/scene/textures'
import { type TransitionShape, transitionUniforms } from '@waterfallsim/studio/scene/transition'
import { veilUniforms } from '@waterfallsim/studio/scene/veil'
import { whirlUniforms } from '@waterfallsim/studio/scene/whirlpool'
import { sprayUniforms } from '@waterfallsim/studio/scene/whitewater'
import { type FrameScene, radians } from '@waterfallsim/studio/graphics/frame/scene'
import type { FrameWriter } from '@waterfallsim/studio/graphics/frame/writer'

interface Materials {
  mask: number
  mix: TransitionShape | undefined
  effect: SlideFrame | undefined
  fallback: number
  shape: ReturnType<typeof designerUniforms>
  optics: readonly number[]
  fans: boolean
  carried: readonly number[]
}

function transitionMode(effect?: SlideFrame) {
  switch (effect?.mode) {
    case 'Bitshift':
      return 1
    case 'Ring mod':
      return 2
    case 'Cut':
      return 3
    case 'Fade':
      return 4
    default:
      return 0
  }
}

export function writeMaterials(u: FrameWriter, scene: FrameScene, options: Materials) {
  const { s, sim, orbit, inked } = scene
  const { mask, mix, effect, fallback, shape, optics, fans, carried } = options
  const { transit } = scene.timing
  u.row('materials', mask, (mix?.feather ?? 0) / 100, (mix?.warp ?? 0) / 100, (mix?.swirl ?? 0) / 100)
  const foldAir = s.labSheet ?? 0
  u.row('finishDetail', s.relief, s.microDetail, s.penumbra, foldAir)
  u.row('masonry', s.courseHeight, s.ruinWear, s.monumentGold, s.terracePaint)
  u.row('skyGrade', s.skyContrast, s.skySaturation, s.skyBlur, fallback)
  u.row('julia', s.juliaBypass ? 0 : s.julia, s.juliaX, s.juliaY, s.juliaZoom)
  u.row('skipping', s.skipGlow, s.skipHue / 360, s.skipCycle, s.skipBands)
  u.row('streamBed', s.riverGrade, s.riverRiffles, s.riverShear, s.riverSilt)
  u.row('trunk', s.palmGirth, s.palmTaper, s.palmCurve, s.palmBark)
  u.row('crown', s.palmFronds, s.palmReach, s.palmWidth, s.palmDroop)
  u.row('frond', s.palmSplits, s.palmRibs, s.palmSway, s.palmTempo)
  u.row('leafColor', s.palmTint * radians, s.palmDry, s.palmLight, s.palmTwist * radians)
  u.row(
    'transition',
    transitionMode(effect),
    effect?.visibility ?? 1,
    effect?.progress ?? (mix?.prism ?? 0) / 100,
    effect?.mode === 'Fade' ? effect.shape.fadeBlur * (1 - effect.visibility) : (mix?.edgeLight ?? 0) / 100,
  )
  u.block('fallShape', shape)
  u.block('outline', textureUniforms(s))
  u.block('focusRays', optics)
  u.block('waterGrade', colorUniforms(s))
  u.block('caps', lifeUniforms(s))
  u.block('wakeSize', rippleUniforms(s))
  u.block('quench', sim.quench.uniforms(s))
  u.block('halo', skyUniforms(s))
  u.block('slick', oilUniforms(s))
  u.block('emberFlow', moteUniforms(s, sim))
  u.block('flight', saverUniforms(s))
  u.block('code', nightUniforms(s))
  u.row('crystal', s.iceGrain, s.iceFissure, s.iceScatter, s.iceGlaze)
  u.block('passage', transitionUniforms(mix ?? effect?.shape, effect?.mode))
  u.block('ranges', sceneryUniforms(s, fans))
  u.block('riverWakes', sim.riverWakes.data)
  u.block('whirl', whirlUniforms(s))
  u.block('sand', sandUniforms(s))
  u.block('ingredient', mixtureUniforms(inked))
  // Boiling redirects the water but uses the original phase clocks.
  u.block('cascadePhase', [inBlocks(transit[0])[0], inBlocks(transit[1])[0]], carried.slice(2))
  u.block('striae', sprayUniforms(s, shape))
  u.block('lunarDisc', veilUniforms(s, orbit))
}
