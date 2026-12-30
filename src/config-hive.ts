/** One catalog with its own reader. Keep the document, storage and automation
 * policies with the owner. No UI, browser storage or scene imports here. */
export class ConfigHive<Scope extends string, Entry extends { name: string }, Value> {
  constructor(
    readonly scope: Scope,
    readonly presets: readonly Entry[],
    readonly read: (input: unknown) => Value,
  ) {}

  indexOf(name: string) { return this.presets.findIndex(item => item.name === name) }
  named(name: string) { return this.presets[this.indexOf(name)] }
}
