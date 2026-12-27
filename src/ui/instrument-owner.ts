import type { InstrumentId } from './instrument-catalog'
import { sceneToken, type SceneOwner } from './loaded-scenes'

// A new load of the same preset must still cancel an active gesture.
// Sensor edits scene metadata directly and needs its original owner.
export function instrumentOwner(id: InstrumentId, owner: SceneOwner) {
  return id === 'sensor' ? owner : sceneToken(owner)
}
