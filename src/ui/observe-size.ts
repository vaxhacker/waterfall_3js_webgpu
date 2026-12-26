import type { LitElement } from 'lit'

/** Observe the host, or a face rendered inside it. A cached window may
 * reconnect without another render. Reattach to the face it already has. */
export function observeSize(host: LitElement, resize: ResizeObserverCallback, selector?: string) {
  const observer = new ResizeObserver(resize)
  let target: Element | null = null
  function follow() {
    if (!host.isConnected) return
    const next = selector ? host.renderRoot.querySelector(selector) : host
    if (target === next) return
    observer.disconnect()
    target = next
    if (target) observer.observe(target)
  }
  host.addController({
    hostConnected: follow,
    ...(selector && { hostUpdated: follow }),
    hostDisconnected() {
      observer.disconnect()
      target = null
    },
  })
}
