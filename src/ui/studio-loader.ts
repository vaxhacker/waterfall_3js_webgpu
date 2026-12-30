import { logger } from '@waterfallsim/studio/scene/event-log'

let ready = false
let loading: Promise<unknown> | undefined

export const studiosReady = () => ready
export function studiosArrived() {
  ready = true
}

/** Fetch the instrument editors once. A failed download may be tried again. */
export function loadStudios() {
  // Importing the reusable audio components on its own must never mark
  // a full desktop as ready to open its visual editors.
  loading ??= import('@waterfallsim/studio/ui/instrument-studios').then(module => {
    studiosArrived()
    return module
  }).catch((error: unknown) => {
    loading = undefined
    logger('App').error('The apps did not load', error)
    throw error
  })
  return loading
}
