import type { DeviceLimits } from '@waterfallsim/studio/scene/display'

/** Lightweight desktop links only. Leave shared scenes and other URL options alone. */
export function quickOpening(url: Pick<Location, 'hash' | 'search'>) {
  if (url.hash) return false
  // The shader loader may run before resumeAfterReload removes the release
  // marker. Make the same decision as Lab will after that history change.
  let { search } = url
  if (search?.includes('cascade-update')) {
    const query = new URLSearchParams(search)
    query.delete('cascade-update')
    search = '?' + query.toString()
  }
  return /^\?lite=(quick|1|ultra)$/.test(search)
}

export const materialSides = [2048, 1024, 512] as const
export type MaterialSide = (typeof materialSides)[number]

/** Use input capabilities and physical screen layout. A small studio window
 * or split-screen desktop should not change the texture allocation. */
export function touchScreen(width: number, height: number, coarse: boolean, hover: boolean) {
  const shortEdge = Math.min(width, height)
  return coarse && shortEdge > 0 && (shortEdge <= 600 || (!hover && shortEdge <= 1024))
}

/** Select before the first upload. An explicitly saved Unrestricted profile
 * lets a tablet opt into the full desktop texture set at its next start. */
export function materialSide(touch: boolean, limits?: DeviceLimits, dynamicHardware = false): MaterialSide {
  // A hardware adapter can climb back to full resolution during the session.
  if (dynamicHardware) return touch ? 1024 : 2048
  if (limits?.edge && limits.edge <= 960) return 512
  if (limits?.quality === 'Low') return 1024
  if (limits?.quality === 'Ultra' && !limits.edge) return 2048
  return touch ? 1024 : 2048
}

type Client = Pick<Navigator, 'maxTouchPoints' | 'platform' | 'userAgent'>

/** iPadOS can ask for the desktop site and report a fine pointer when a
 * trackpad is connected. A MacBook trackpad reports no screen contacts. */
export function appleMobile(client: Client | undefined = globalThis.navigator): boolean {
  if (!client) return false
  const { platform, userAgent, maxTouchPoints } = client
  return (
    /iPhone|iPad|iPod/i.test(userAgent) ||
    (maxTouchPoints > 1 && (/^Mac/.test(platform) || /Macintosh/i.test(userAgent)))
  )
}

/** Software adapters compile and draw on the processor, one thing at a time. */
export function softwareAdapter({ info }: GPUAdapter) {
  const label = info?.description || [info?.vendor, info?.architecture].filter(Boolean).join(' ')
  return !!info?.isFallbackAdapter || /llvmpipe|swiftshader|software rasterizer/i.test(label)
}

export const handheldScreen = () =>
  appleMobile() ||
  touchScreen(
    screen.width,
    screen.height,
    matchMedia('(pointer: coarse)').matches,
    matchMedia('(hover: hover)').matches,
  )
