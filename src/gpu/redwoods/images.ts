import { bark } from './trunk'
import { leaves } from './crown'
import { floorLeaves } from './floor'
import type { RedwoodImage } from './parts'

/** What the parts draw once, in the order of bindings 2, 3 and 4 in shape.wgsl. */
export const redwoodImages: readonly RedwoodImage[] = [bark, leaves, floorLeaves]
