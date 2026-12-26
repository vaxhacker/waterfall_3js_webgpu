import { logger } from '../../simulation/events/event-log'

let ready = false
let loading: Promise<unknown> | undefined

export const studiosReady = () => ready
export function studiosArrived() {
  ready = true
}

/** Fetch the instrument editors once. A failed download may be tried again. */
export function loadStudios() {
  loading ??= import('./instrument-studios').catch((error: unknown) => {
    loading = undefined
    logger('App').error('The apps did not load', error)
    throw error
  })
  return loading
}
