import type { XmasPart } from './parts'
import shader from './gifts.wgsl'

export const gifts: XmasPart = { shader, passes: {}, grows: [], create: () => ({ grow() {}, aim() {} }) }
