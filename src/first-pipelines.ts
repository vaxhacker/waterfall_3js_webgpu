import { quickOpening } from '@waterfallsim/studio/scene/texture-budget'
import { loadingPipeline, startLandscapeDownload } from '@waterfallsim/studio/graphics/loading-pipeline'
import { loadingChoice } from '@waterfallsim/studio/scene/loading-policy'
import { startPipelines } from '@waterfallsim/studio/graphics/first-device'
import { commonEffects, openingEffects, startPlan } from '@waterfallsim/studio/graphics/pipelines'

// A link or a restored session can open any scene. Leave its effects to the app.
const plain = !location.hash && !location.search
startPipelines((device) => {
  const format = navigator.gpu.getPreferredCanvasFormat()
  const quick = quickOpening(location)
  if (quick) startLandscapeDownload()
  const choice = loadingChoice()
  if (choice === 'Light' || (!quick && choice === 'Auto')) void loadingPipeline(device, format)
  if (quick) return startPlan(device, format, ['realCurtain', 'realGlisten'], true, null, true)
  return startPlan(device, format, plain ? openingEffects : commonEffects)
})
