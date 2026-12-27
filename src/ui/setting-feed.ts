import { LitElement, type PropertyDeclarations } from 'lit'
import type { Settings } from '../sim/settings'
import type { Field } from './fields'
import type { SettingChange } from './setting-row'

/** What many small readouts need to know, without drawing the view around
 * them again. The view publishes and each readout checks its own setting. */
export class SettingFeed {
  /** Live values, with automation. */
  settings: Settings | undefined
  /** Authored values. Only these say what a setting is connected to. */
  base: Settings | undefined
  changes: ReadonlyMap<Field, SettingChange> = new Map()
  pins: readonly Field[] = []
  /** How many settings changed inside each folder, by its id. */
  inside: ReadonlyMap<string, number> = new Map()
  private readonly readers = new Set<() => void>()

  publish(next: Partial<Pick<SettingFeed, 'settings' | 'base' | 'changes' | 'pins' | 'inside'>>) {
    Object.assign(this, next)
    for (const read of this.readers) read()
  }
  /** Returns the way to stop. */
  read(reader: () => void) {
    this.readers.add(reader)
    return () => void this.readers.delete(reader)
  }
}

/** Reads a feed while it is on the page. */
export abstract class FeedReader extends LitElement {
  static override properties: PropertyDeclarations = { feed: { attribute: false } }
  declare feed: SettingFeed
  private source: SettingFeed | undefined
  private stop: (() => void) | undefined

  /** Look at the feed, and ask for an update only if something shows. */
  protected abstract read(): void
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.requestUpdate()
  }
  protected override willUpdate() {
    if (!this.isConnected) return
    // A list may reuse its DOM when its owner supplies another feed.
    if (this.source !== this.feed) {
      this.stop?.()
      this.source = this.feed
      this.stop = this.feed?.read(() => this.read())
    }
    if (this.feed) this.read()
  }
  override disconnectedCallback() {
    this.stop?.()
    this.source = undefined
    this.stop = undefined
    super.disconnectedCallback()
  }
}
