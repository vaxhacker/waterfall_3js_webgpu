import { isFall, type Entry, type Fall } from './entry'
import { africa } from './falls/africa'
import { asia } from './falls/asia'
import { europe } from './falls/europe'
import { iceAndSea } from './falls/ice-and-sea'
import { northAmerica } from './falls/north-america'
import { oceania } from './falls/oceania'
import { southAmerica } from './falls/south-america'
import { life } from './life'
import { people } from './people'
import { rock } from './rock'
import { set } from './set'
import { water } from './water'

const letters = new Intl.Collator('en', { ignorePunctuation: true })
/** Every article, in the order of the alphabet. */
export const entries: readonly Entry[] = [
  ...northAmerica, ...southAmerica, ...europe, ...africa, ...asia, ...oceania, ...iceAndSea,
  ...water, ...rock, ...life, ...people, ...set,
].sort((a, b) => letters.compare(a.title, b.title))
const byId = new Map(entries.map((entry) => [entry.id, entry]))
export const entryOf = (id: string) => byId.get(id)
export const falls: readonly Fall[] = entries.filter(isFall)
export const titleOf = (id: string) => byId.get(id)?.title ?? id
