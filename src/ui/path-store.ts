import { validTrack, type Track } from '../sim/pathfinder'

// One object per scene. A single IndexedDB put replaces the old path atomically,
// with room for full frame precision without using the desktop settings quota.
export function scenePath(scene: string, save?: Track) {
  return new Promise<Track | undefined>((resolve, reject) => {
    if (save && !validTrack(save)) return reject(Error('Invalid recording'))
    const open = indexedDB.open('waterfall:pathfinder', 1)
    open.onupgradeneeded = () => open.result.createObjectStore('paths')
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      try {
        const tx = db.transaction('paths', save ? 'readwrite' : 'readonly')
        const paths = tx.objectStore('paths')
        const request = save ? paths.put(save, scene) : paths.get(scene)
        tx.onabort = () => reject(tx.error)
        tx.oncomplete = () => {
          const value = save ?? request.result
          if (value === undefined || validTrack(value)) resolve(value)
          else reject(Error('Unreadable path'))
        }
      } catch (error) { reject(error) }
      finally { db.close() }
    }
  })
}
