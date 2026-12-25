import type { Settings } from '../../../simulation/settings/settings'
import type { Field } from '../fields'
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
