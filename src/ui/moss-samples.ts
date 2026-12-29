import { lichenKinds, mossKinds } from '@waterfallsim/studio/scene/moss'
import { sheetFrame } from '@waterfallsim/studio/ui/mode-samples'
import type { Stone } from '@waterfallsim/studio/ui/stone-picker'
import sheet from './samples/moss.webp'

// Drawn stones: seven mosses, then seven lichens, in the order of their kinds.
const rows = mossKinds.length + lichenKinds.length
const stones = <T extends string>(kinds: readonly T[], first: number): readonly Stone<T>[] =>
  kinds.map((id, i) => ({ id, picture: sheetFrame(sheet, first + i, rows) }))

export const mossStones = stones(mossKinds, 0)
export const lichenStones = stones(lichenKinds, mossKinds.length)
