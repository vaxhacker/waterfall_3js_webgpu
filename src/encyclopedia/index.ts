import { isFall, type Entry, type Fall } from '@waterfallsim/studio/encyclopedia/entry'
import { africa } from '@waterfallsim/studio/encyclopedia/falls/africa'
import { asia } from '@waterfallsim/studio/encyclopedia/falls/asia'
import { europe } from '@waterfallsim/studio/encyclopedia/falls/europe'
import { iceAndSea } from '@waterfallsim/studio/encyclopedia/falls/ice-and-sea'
import { northAmerica } from '@waterfallsim/studio/encyclopedia/falls/north-america'
import { oceania } from '@waterfallsim/studio/encyclopedia/falls/oceania'
import { southAmerica } from '@waterfallsim/studio/encyclopedia/falls/south-america'
import { lava } from '@waterfallsim/studio/encyclopedia/lava'
import { modeling } from '@waterfallsim/studio/encyclopedia/modeling'
import { rivers } from '@waterfallsim/studio/encyclopedia/rivers'
import { rock } from '@waterfallsim/studio/encyclopedia/rock'
import { fold } from '@waterfallsim/studio/encyclopedia/search'
import { water } from '@waterfallsim/studio/encyclopedia/water'

const letters = new Intl.Collator('en')
/** Every article, in the order of the alphabet. ʻAkaka stands under A. */
export const entries: readonly Entry[] = [
  ...northAmerica, ...southAmerica, ...europe, ...africa, ...asia, ...oceania, ...iceAndSea,
  ...water, ...rivers, ...modeling, ...rock, ...lava,
].sort((a, b) => letters.compare(fold(a.title), fold(b.title)))
const byId = new Map(entries.map((entry) => [entry.id, entry]))
export const entryOf = (id: string) => byId.get(id)
export const falls: readonly Fall[] = entries.filter(isFall)
export const titleOf = (id: string) => byId.get(id)?.title ?? id
