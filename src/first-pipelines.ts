import { quickOpening } from '@waterfallsim/studio/scene/texture-budget'
import { loadingPipeline, startLandscapeDownload } from '@waterfallsim/studio/graphics/loading-pipeline'
import { loadingChoice } from '@waterfallsim/studio/scene/loading-policy'
import { startPipelines } from '@waterfallsim/studio/graphics/first-device'
import { commonEffects, openingEffects, startPlan } from '@waterfallsim/studio/graphics/pipelines'

// Detail 30 opens the ordinary scene with a lower frame budget. A scene
// hash or any other option still leaves the choice of effects to the app.
const plain = !location.hash && (!location.search || location.search === '?lite=detail')
startPipelines((device) => {
  const format = navigator.gpu.getPreferredCanvasFormat()
  const quick = quickOpening(location)
  if (quick) startLandscapeDownload()
  const choice = loadingChoice()
  // A fresh root visit keeps the cover until the first editor frame.
  // A restored or replacement scene can still compile in LoadingView.start.
  const preview = !quick && !!(location.hash || location.search)
  if (choice === 'Light' || (choice === 'Auto' && preview)) void loadingPipeline(device, format)
  if (quick) return startPlan(device, format, ['realCurtain', 'realGlisten'], true, null, true)
  return startPlan(device, format, plain ? openingEffects : commonEffects)
})
