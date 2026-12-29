import { loadingPipeline } from '@waterfallsim/studio/graphics/loading-pipeline'
import { loadingChoice } from '@waterfallsim/studio/scene/loading-policy'
import { startPipelines } from '@waterfallsim/studio/graphics/first-device'
import { commonEffects, openingEffects, startPlan } from '@waterfallsim/studio/graphics/pipelines'

// A link or a restored session can open any scene. Leave its effects to the app.
const plain = !location.hash && !location.search
startPipelines((device) => {
  const format = navigator.gpu.getPreferredCanvasFormat()
  if (loadingChoice() !== 'Full only') void loadingPipeline(device, format)
  return startPlan(device, format, plain ? openingEffects : commonEffects)
})
