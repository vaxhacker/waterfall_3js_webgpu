/** The shader of the pool from above, for the window that shows it. */
import common from './common.wgsl'
import { globalsCode } from './globals'
import waterline from './waterline.wgsl'
import poolView from './pool-view.wgsl'

/** The renderer hands this to a PoolMonitor, so a panel loads no shaders. */
export const poolViewCode: readonly string[] = [globalsCode, common, waterline, poolView]
