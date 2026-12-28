import { startPipelines } from '@waterfallsim/studio/graphics/first-device'
import { commonEffects, openingEffects, startPlan } from '@waterfallsim/studio/graphics/pipelines'

// A link or a restored session can open any scene. Leave its effects to the app.
const plain = !location.hash && !location.search
startPipelines((device) =>
  startPlan(device, navigator.gpu.getPreferredCanvasFormat(), plain ? openingEffects : commonEffects))
