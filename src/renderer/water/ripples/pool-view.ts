import common from '../../core/common.wgsl'
import fallClock from '../surges/fall-clock.wgsl'
import waterline from '../pool/waterline.wgsl'
import poolView from './pool-view.wgsl'

/** The renderer hands this to a PoolMonitor, so a panel loads no shaders. */
export const poolViewCode: readonly string[] = [common, fallClock, waterline, poolView]
