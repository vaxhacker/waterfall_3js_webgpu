import type { ReactiveControllerHost } from 'lit'
import { choice, Chosen } from './chosen'

const deer = choice()
/** The deer that has the ring, on the map and in the scene. */
export class ChosenDeer extends Chosen {
  constructor(host: ReactiveControllerHost) { super(host, deer) }
}
