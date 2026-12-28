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

const openingKey = 'waterfallsim.graphics-opening'
const recent = 5 * 60_000

/** WebKit may restart a tab without giving it a chance to handle device.lost.
 * Only remember an unfinished launch in this tab. Never persist a downgrade
 * in the user's device profile, and never initiate an automatic reload. */
export class MobileStart {
  private token = ''
  constructor(private readonly store: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>) {}

  begin(now = Date.now()): boolean {
    try {
      const previous = Number(this.store.getItem(openingKey))
      this.mark(now)
      return previous > 0 && now >= previous && now - previous < recent
    } catch {
      return false
    }
  }

  mark(now = Date.now()) {
    this.token = String(now)
    try {
      this.store.setItem(openingKey, this.token)
    } catch {
      /* Storage denied. */
    }
  }

  complete() {
    try {
      if (this.store.getItem(openingKey) === this.token) this.store.removeItem(openingKey)
    } catch {
      /* Storage denied. */
    }
  }
}

export function mobileStart() {
  try {
    return new MobileStart(sessionStorage)
  } catch {
    return undefined
  }
}
