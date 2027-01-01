import { playSite } from '@waterfallsim/studio/scene/share'
import { SharingError } from '@waterfallsim/studio/scene/shared-document'

/** Links made from the offline page point to the hosted one. */
export const shareBase = () => (location.protocol === 'file:' ? playSite : location.href)

/** Errors meant for people pass through. Anything else gets the plain line. */
export const problemText = (error: unknown, otherwise: string) =>
  error instanceof SharingError ? error.message : otherwise

export const counted = (count: number, noun: string) => `${count} ${noun}${count === 1 ? '' : 's'}`
