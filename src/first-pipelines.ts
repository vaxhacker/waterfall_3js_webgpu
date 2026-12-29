import { loadingPipeline } from './gpu/loading-pipeline'
import { loadingChoice } from './sim/loading-policy'
import { startPipelines } from './gpu/first-device'
import { commonEffects, openingEffects, startPlan } from './gpu/pipelines'

// A link or a restored session can open any scene. Leave its effects to the app.
const plain = !location.hash && !location.search
startPipelines((device) => {
  const format = navigator.gpu.getPreferredCanvasFormat()
  if (loadingChoice() !== 'Full only') void loadingPipeline(device, format)
  return startPlan(device, format, plain ? openingEffects : commonEffects)
})
