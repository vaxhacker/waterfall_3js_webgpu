import type { Subject } from '../../encyclopedia/entry'
import type { IconName } from '../reference/pixel-icon'

export const subjectIcons = {
  falls: 'falls', water: 'water', rock: 'rock', life: 'life', people: 'people', set: 'scene',
} as const satisfies Record<Subject, IconName>
