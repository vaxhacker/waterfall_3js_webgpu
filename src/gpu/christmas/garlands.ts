import type { XmasPart } from './parts'
import shader from './garlands.wgsl'

export const garlands: XmasPart = { shader, passes: {}, grows: [], create: () => ({ grow() {}, aim() {} }) }
