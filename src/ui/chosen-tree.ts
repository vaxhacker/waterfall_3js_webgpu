import type { ReactiveControllerHost } from 'lit'
import { choice, Chosen } from './chosen'

const tree = choice()
/** The Christmas tree that has the ring, on the map and in the scene. */
export class ChosenTree extends Chosen {
  constructor(host: ReactiveControllerHost) { super(host, tree) }
}
