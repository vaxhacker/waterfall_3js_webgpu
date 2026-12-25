interface Watcher extends EventTarget {
  destroy(): void
}
type WatcherType = new () => Watcher

/** The Back button of Android closes what is open instead of leaving the page.
 * Browsers without `CloseWatcher` have the Close button only. */
export class BackButton {
  private watcher: Watcher | undefined
  private listening: AbortController | undefined
  private escaped = false

  constructor(private readonly back: () => void) {}

  start() {
    if (this.listening || !('CloseWatcher' in window)) return
    this.listening = new AbortController()
    // The browser takes Escape for Back as well. The app handles that key.
    window.addEventListener('keydown', ({ key }) => {
      this.escaped = key === 'Escape'
      if (this.escaped) setTimeout(() => { this.escaped = false })
    }, { capture: true, signal: this.listening.signal })
    this.watch()
  }
  stop() {
    this.listening?.abort()
    this.listening = undefined
    this.watcher?.destroy()
    this.watcher = undefined
  }
  private watch() {
    this.watcher = new (window as unknown as { CloseWatcher: WatcherType }).CloseWatcher()
    this.watcher.addEventListener('close', () => {
      if (!this.listening) return
      const { escaped } = this
      // Each one works only once.
      this.watch()
      if (!escaped) this.back()
    })
  }
}
