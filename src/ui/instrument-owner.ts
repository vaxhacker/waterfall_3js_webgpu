import { definitionOf } from './apps'
import { instruments, type InstrumentId, type InstrumentSpec } from './instrument-catalog'
import { sceneToken, type SceneOwner } from './loaded-scenes'

// A scene token survives ordinary edits. A new load of the same preset
// must still cancel a gesture, even when the recording has not changed.
export function instrumentOwner(id: InstrumentId, owner: SceneOwner) {
  if (id === 'sensor') return owner
  if (instruments[id].group === 'Sound' || (instruments[id] as InstrumentSpec).bus || id === 'stacks' || id === 'pelt' || id === 'spheres'
    || definitionOf(id)?.needs.includes('scene')) return sceneToken(owner)
}
