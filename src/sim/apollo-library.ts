import { apolloTapes } from '@waterfallsim/studio/scene/apollo-design'
import { recordingShelf } from '@waterfallsim/studio/scene/recording-shelf'

export function apolloShelf() {
  return recordingShelf('apollo', apolloTapes, 16000)
}
