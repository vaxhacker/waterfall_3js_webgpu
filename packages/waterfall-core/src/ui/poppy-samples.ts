import { poppyKinds } from '@waterfallsim/studio/scene/poppies'
import { examples } from '@waterfallsim/studio/ui/mode-samples'
import frames from './samples/poppies.webp'

/** One open flower of every kind, drawn by the scene's own renderer. */
export const poppySamples = examples(poppyKinds, frames)
