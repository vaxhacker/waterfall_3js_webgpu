import { LitElement, type PropertyDeclarations } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Field } from '@waterfallsim/studio/ui/fields'
import type { SettingChange } from '@waterfallsim/studio/ui/setting-row'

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

/** Follow a feed while a Lit host is connected. Reused rows can change
 * source, and moving a row must never leave two subscriptions behind. */
export function readFeed(host: LitElement & { feed?: SettingFeed },
  read: (feed: SettingFeed) => void) {
  let source: SettingFeed | undefined
  let stop: (() => void) | undefined
  const disconnect = () => {
    stop?.()
    source = stop = undefined
  }
  host.addController({
    hostConnected() { if (host.hasUpdated && host.feed) host.requestUpdate() },
    hostUpdate() {
      if (!host.isConnected) return
      const { feed } = host
      if (source !== feed) {
        disconnect()
        source = feed
        if (feed) stop = feed.read(() => read(feed))
      }
      if (feed) read(feed)
    },
    hostDisconnected: disconnect,
  })
}

export abstract class FeedReader extends LitElement {
  static override properties: PropertyDeclarations = { feed: { attribute: false } }
  declare feed: SettingFeed
  constructor() {
    super()
    readFeed(this, () => this.read())
  }
  protected abstract read(): void
}
