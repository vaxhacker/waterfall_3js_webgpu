import { logger } from '@waterfallsim/studio/scene/event-log'
import { type Broadcast, BroadcastWatch } from '@waterfallsim/studio/ui/broadcast'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { LitElement, css, html, nothing } from 'lit'

const storageKey = 'cascade:resume'
const retryKey = 'cascade:retry'
const build = document.querySelector<HTMLMetaElement>('meta[name="cascade-version"]')?.content

export const version = document.querySelector<HTMLMetaElement>('meta[name="app-version"]')?.content
export const versionLabel = version ? 'v' + version + (build ? ' · ' + build.slice(0, 8) : '') : 'Local build'

/** True when Try again brought this page its scene. */
export let retried = false
/** True when Try again left the scene behind, because it had stopped twice. */
export let leftBehind = false

/** Try again: bring the scene back, unless it already came back and stopped before it was `steady`. */
export function reloadAfterFailure(snapshot: () => string, steady: boolean) {
  try {
    if (steady || !retried) sessionStorage.setItem(retryKey, snapshot())
    // The history of this tab, or a link in the address, could open the same scene again.
    else {
      history.replaceState(history.state, '', location.pathname + location.search)
      sessionStorage.setItem(retryKey, '')
    }
  } catch {
    /* Without storage, the page opens as it would on any reload. */
  }
  location.reload()
}
function sceneFromFailure() {
  try {
    const text = sessionStorage.getItem(retryKey)
    sessionStorage.removeItem(retryKey)
    retried = !!text
    leftBehind = text === ''
    return text
  } catch {
    /* Storage can be off. */
  }
}

// Only a published build has the release marker. An offline document and
// a development server never poll the network.
export function resumeAfterReload() {
  const failed = sceneFromFailure()
  if (failed) return failed
  if (!build) return
  const url = new URL(location.href)
  if (!url.searchParams.has('cascade-update')) return
  url.searchParams.delete('cascade-update')
  history.replaceState(history.state, '', url)
  const text = sessionStorage.getItem(storageKey)
  if (!text) return
  sessionStorage.removeItem(storageKey)
  return text
}

// The second is for the browser's own full screen, which has no element.
const fullScreen = () => !!document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches

export class ReleaseNotice extends LitElement {
  static override properties = {
    broadcast: { attribute: false },
    next: { state: true }, seconds: { state: true }, blocked: { state: true }, resting: { state: true },
  }
  declare broadcast?: Broadcast
  declare next: string
  declare seconds: number
  declare blocked: boolean
  /** Reloading would end a broadcast or leave full screen and stop sound. */
  declare resting: boolean
  private timer = 0
  private checking = false
  private postponed = 0
  private lastCheck = 0
  snapshot?: () => string
  busy?: () => boolean
  static override styles = [
    ...foundation,
    css`
      :host {
        position: fixed;
        bottom: 92px;
        left: 50%;
        transform: translateX(-50%);
        max-width: calc(100vw - 20px);
        z-index: 20;
      }
      section {
        background: hsl(var(--tint) 7% / 0.97);
        border: 1px solid #a6eade4a;
        padding: 14px 18px;
        box-shadow: 0 12px 42px #0007;
        border-radius: 16px;
        display: flex;
        align-items: center;
        gap: 14px;
        flex-wrap: wrap;
        max-width: 100%;
        width: max-content;
      }
      p {
        font-size: 13px;
        margin: 0;
      }
      button {
        color: var(--aqua);
        min-height: 32px;
        padding: 6px 8px;
      }
      button:first-of-type {
        background: var(--aqua);
        color: #092023;
        font-weight: 600;
      }
    `,
  ]
  constructor() {
    super()
    // A failed audio device can start and end a connection in a single
    // turn. Reset the clock on the event, before Lit batches those changes.
    new BroadcastWatch(this, () => this.next ? this.broadcast : undefined, () => this.rest())
  }
  override connectedCallback() {
    super.connectedCallback()
    if (!build || !/^https?:$/.test(location.protocol)) return
    this.timer = window.setInterval(this.tick, 1000)
    document.addEventListener('visibilitychange', this.tick)
    document.addEventListener('fullscreenchange', this.tick)
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    clearInterval(this.timer)
    document.removeEventListener('visibilitychange', this.tick)
    document.removeEventListener('fullscreenchange', this.tick)
  }
  private rest() {
    this.resting = !!this.broadcast?.active || fullScreen()
    if (this.resting) this.seconds = 15
    return this.resting
  }
  protected override willUpdate() { this.rest() }
  private tick = () => {
    if (this.rest()) return
    if (document.hidden || Date.now() < this.postponed) return
    if (!this.next) {
      if (Date.now() - this.lastCheck > 60000) void this.check()
      return
    }
    if (this.blocked || this.busy?.()) return
    if (--this.seconds <= 0) this.reload()
  }
  private async check() {
    if (this.checking || !navigator.onLine) return
    this.checking = true
    this.lastCheck = Date.now()
    try {
      const res = await fetch('version.json?t=' + this.lastCheck, {
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      if (!res.ok) return
      const release: unknown = await res.json()
      if (
        typeof release !== 'string' ||
        release === build ||
        !/^[a-f0-9]{16}$/.test(release) ||
        !this.isConnected
      )
        return
      // Wait for the new HTML too. Pages may serve old and new files concurrently.
      const page = await fetch('index.html?cascade-update=' + release, {
        cache: 'no-store',
        signal: AbortSignal.timeout(8000),
      })
      if (!page.ok || !(await page.text()).includes('name="cascade-version" content="' + release + '"'))
        return
      this.next = release
      logger('App').info('A new version is ready', release)
      this.seconds = 15
    } catch {
      /* Keep running through transient network errors. */
    } finally {
      this.checking = false
    }
  }
  private reload() {
    if (this.rest() || this.busy?.()) return
    try {
      if (!this.snapshot) return
      // Store drafts first. If either write fails the editor stays open.
      if (!document.dispatchEvent(new Event('cascade-before-update', { cancelable: true }))) {
        this.blocked = true
        return
      }
      sessionStorage.setItem(storageKey, this.snapshot())
    } catch {
      this.blocked = true
      return
    }
    const url = new URL('index.html', location.href)
    url.search = location.search
    url.hash = location.hash
    url.searchParams.set('cascade-update', this.next)
    location.replace(url.href)
  }
  protected override render() {
    if (!this.next || this.resting) return nothing
    return html`<section>
      <p role="status">
        ${this.blocked ? 'Update ready. Save your scene before reloading.' : this.busy?.() ? 'Update ready. Finish editing to resume the countdown.' : 'New version ready. Restoring your scene after reload in ' + this.seconds + ' s.'}
      </p>
      <button ?disabled=${!!this.busy?.()} @click=${() => this.reload()}>
        ${this.blocked ? 'Retry' : 'Reload now'}
      </button>
      <button
        title="Remind me in fifteen minutes"
        @click=${() => {
          this.postponed = Date.now() + 900000
          this.next = ''
          this.blocked = false
        }}
      >
        Later
      </button>
    </section>`
  }
}
customElements.define('release-notice', ReleaseNotice)
