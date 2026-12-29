import type { Desktop } from '@waterfallsim/studio/scene/desktops'
import type { Settings } from '@waterfallsim/studio/scene/settings'

type Edge = 'head-fill' | 'button' | 'bevel' | 'button-surface' | 'control' | 'field' | 'motion' | 'rim' | 'track' | 'thumb'

/** Soft gray plastic with a black line around each key, and white fields.
 * Relief sets the depth of every edge. */
export function warpStyle(s: Settings, d: Desktop): Partial<Record<`desk-${Edge}`, string>> {
  if (d.chrome !== 'warp') return {}
  const depth = s.desktopRelief
  const line = '0 0 0 1px #2b2c33'
  const edges = (hi: string, low: string) =>
    depth ? `inset ${depth}px ${depth}px ${hi},inset -${depth}px -${depth}px ${low}` : 'inset 0 0 0 1px #6f7078'
  const raised = edges('#fff', '#85868e'), sunken = edges('#6f7078', '#fff')
  const key = `${line},${raised},0 2px 2px 1px #0003`
  const surface = 'linear-gradient(#e6e6e6,#c6c6c6)'
  return {
    'desk-head-fill': 'inset 0 1px #ffffff6b,inset 0 -1px #081046',
    'desk-button': key,
    'desk-bevel': key,
    'desk-button-surface': surface,
    'desk-control': surface,
    'desk-field': sunken,
    'desk-motion': sunken,
    'desk-rim': `${line},inset 1px 1px #fff,inset -1px -1px #6f7078,inset 0 0 0 3px var(--desk-paper),0 8px 24px 2px #0007`,
    'desk-track': '8px',
    'desk-thumb': '17px',
  }
}
