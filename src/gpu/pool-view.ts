import common from './common.wgsl'
import waterline from './waterline.wgsl'
import poolView from './pool-view.wgsl'

/** The renderer hands this to a PoolMonitor, so a panel loads no shaders. */
export const poolViewCode: readonly string[] = [common, waterline, poolView]
