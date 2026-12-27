import { saverScenes as programs } from './saver'

// The renderer uses the screensaver definitions for its uniforms. Curate
// the public shelf independently so old programs still work in saved files.
export const saverScenes = programs.filter(scene => scene.name !== 'Fish in the Monitor')
