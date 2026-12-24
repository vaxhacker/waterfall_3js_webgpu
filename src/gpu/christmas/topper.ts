import type { XmasPart } from './parts'
import shader from './topper.wgsl'

export const topper: XmasPart = { shader, passes: {}, grows: [], create: () => ({ grow() {}, aim() {} }) }
