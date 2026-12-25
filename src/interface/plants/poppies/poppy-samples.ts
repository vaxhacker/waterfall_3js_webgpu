import { poppyKinds } from '../../../simulation/plants/poppies/poppies'
import { examples } from '../../picture/textures/mode-samples'
import frames from './poppies.webp'

/** One open flower of every kind, drawn by the scene's own renderer. */
export const poppySamples = examples(poppyKinds, frames)
