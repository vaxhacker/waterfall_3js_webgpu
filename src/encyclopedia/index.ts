import { isFall, type Entry, type Fall } from './entry'
import { africa } from './falls/africa'
import { asia } from './falls/asia'
import { europe } from './falls/europe'
import { iceAndSea } from './falls/ice-and-sea'
import { northAmerica } from './falls/north-america'
import { oceania } from './falls/oceania'
import { southAmerica } from './falls/south-america'
import { lava } from './lava'
import { life } from './life'
import { people } from './people'
import { rock } from './rock'
import { fold } from './search'
import { water } from './water'

const letters = new Intl.Collator('en')
/** Every article, in the order of the alphabet. ʻAkaka stands under A. */
export const entries: readonly Entry[] = [
  ...northAmerica, ...southAmerica, ...europe, ...africa, ...asia, ...oceania, ...iceAndSea,
  ...water, ...rock, ...lava, ...life, ...people,
].sort((a, b) => letters.compare(fold(a.title), fold(b.title)))
const byId = new Map(entries.map((entry) => [entry.id, entry]))
export const entryOf = (id: string) => byId.get(id)
export const falls: readonly Fall[] = entries.filter(isFall)
export const titleOf = (id: string) => byId.get(id)?.title ?? id
