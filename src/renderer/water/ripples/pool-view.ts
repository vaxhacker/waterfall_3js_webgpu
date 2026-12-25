/** The shader of the pool from above, for the window that shows it. */
import common from '../../core/common.wgsl'
import { globalsCode } from '../../core/globals'
import fallClock from '../surges/fall-clock.wgsl'
import waterline from '../pool/waterline.wgsl'
import poolView from './pool-view.wgsl'

/** The renderer hands this to a PoolMonitor, so a panel loads no shaders. */
export const poolViewCode: readonly string[] = [globalsCode, common, fallClock, waterline, poolView]
