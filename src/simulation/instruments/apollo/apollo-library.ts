import { apolloTapes } from './apollo-design'
import { recordingShelf } from '../recording-shelf'

export function apolloShelf() {
  return recordingShelf('apollo', apolloTapes, 16000)
}
