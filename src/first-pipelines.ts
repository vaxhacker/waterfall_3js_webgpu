import { startPipelines } from './renderer/shell/first-device'
import { commonEffects, openingEffects, startPlan } from './renderer/core/pipelines'

// A link or a restored session can open any scene. Leave its effects to the app.
const plain = !location.hash && !location.search
startPipelines((device) =>
  startPlan(device, navigator.gpu.getPreferredCanvasFormat(), plain ? openingEffects : commonEffects))
