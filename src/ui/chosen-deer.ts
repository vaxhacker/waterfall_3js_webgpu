import type { ReactiveControllerHost } from 'lit'
import { choice, Chosen } from '@waterfallsim/studio/ui/chosen'

const deer = choice()
/** The deer that has the ring on the map. */
export class ChosenDeer extends Chosen {
  constructor(host: ReactiveControllerHost) { super(host, deer) }
}
