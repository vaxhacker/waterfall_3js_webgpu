import { defineDials } from './dials'
import { poppies, poppyChoices } from './poppies'
import { realFalls } from './real-falls'
import { treeRoots } from './tree-roots'

export const rockSpray = defineDials({
  rockSpray: [0, 'Rock spray', 0, 2, .01, '×',
    'Break the main falls where they strike rock. Water bursts on the stone, runs down over it and throws up mist. At zero the falls pass by the rocks unbroken.'],
})

/** Settings added after scenes were already being shared. Links, files and
 * tours leave one out only when it is off, whatever their scene uses today. */
export const laterDefaults = { ...rockSpray.defaults, ...treeRoots.defaults, ...realFalls.defaults, ...poppies.defaults, ...poppyChoices }
