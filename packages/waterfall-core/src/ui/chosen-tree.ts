import type { ReactiveControllerHost } from 'lit'
import { choice, Chosen } from '@waterfallsim/studio/ui/chosen'

const tree = choice()
/** The Christmas tree that has the ring on the map. */
export class ChosenTree extends Chosen {
  constructor(host: ReactiveControllerHost) { super(host, tree) }
}
