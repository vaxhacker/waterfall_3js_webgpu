import { padSource, validSource } from '@waterfallsim/sdk/input'

// Stable IDs only. The editor gets app names from the launcher, and the
// actual callbacks live on each mounted instance, never in the catalog.
export const appCommands = {
  timeline: {
    previous: 'Previous cue', next: 'Next cue',
    earlier: 'Move cue earlier', later: 'Move cue later', play: 'Play from playhead',
  },
} as const
export type Scope = keyof typeof appCommands
export const scopes = Object.keys(appCommands) as Scope[]
export type AppHandlers<S extends Scope> = Record<keyof typeof appCommands[S], () => void>
export interface FocusedApp {
  scope: Scope
  handlers: Readonly<Record<string, () => void>>
  enabled: () => boolean
}

const controllerSource = (id: string) => padSource(id) || id.startsWith('midi:')

export function assignableSource(source: string) {
  return validSource(source) && source !== 'key:shift' && source !== 'key: ' && !source.startsWith('key:arrow')
}

type Layout = Partial<Record<Scope, Record<string, string>>>
export class AppBindings {
  private bindings: Layout = {}
  private readonly pads = new Set<Scope>()
  get layout(): { readonly [S in Scope]?: Readonly<Record<string, string>> } { return this.bindings }
  restore(value: unknown) {
    const next: Layout = {}
    if (value && typeof value === 'object') for (const scope of scopes) {
      const assignments = (value as Layout)[scope]
      if (!assignments || typeof assignments !== 'object') continue
      for (const [source, action] of Object.entries(assignments)) {
        if (!assignableSource(source) || typeof action !== 'string' || !Object.hasOwn(appCommands[scope], action)) continue
        next[scope] ??= {}
        next[scope][source] = action
      }
    }
    this.bindings = next
    this.pads.clear()
    for (const scope of scopes) if (Object.keys(next[scope] ?? {}).some(controllerSource)) this.pads.add(scope)
  }
  lookup(scope: Scope, source: string) {
    return this.bindings[scope]?.[source]
  }
  hasPad(scope?: Scope) {
    return scope ? this.pads.has(scope) : this.pads.size > 0
  }
  /** Use the assignment shown by the editor as a precondition. A second
   * window must not be able to overwrite a change between render and click. */
  assign(scope: Scope, source: string, action: string | undefined, previous?: string) {
    if (!assignableSource(source) || this.lookup(scope, source) !== previous) return false
    if (action === undefined) {
      if (!previous) return false
      delete this.bindings[scope]?.[source]
      if (!Object.keys(this.bindings[scope] ?? {}).some(controllerSource)) this.pads.delete(scope)
    } else {
      if (previous || !Object.hasOwn(appCommands[scope], action)) return false
      this.bindings[scope] ??= {}
      this.bindings[scope][source] = action
      if (controllerSource(source)) this.pads.add(scope)
    }
    return true
  }
}
