/** Explorer's commands have their own focus scope. A binding here
 * never starts an action on the canvas, or captures the system clipboard. */
export const explorerCommands = {
  create: ['New folder', 'Ctrl+Shift+N'],
  rename: ['Rename', 'F2'],
  panel: ['Open as compact panel', ''],
  window: ['Open in new window', ''],
  jump: ['Jump to control', 'Shift+Enter'],
  copy: ['Copy', 'Ctrl+C'],
  cut: ['Cut', 'Ctrl+X'],
  paste: ['Paste', 'Ctrl+V'],
  remove: ['Delete', 'Delete'],
  undo: ['Undo folder edit', 'Ctrl+Z'],
  select: ['Select all', 'Ctrl+A'],
  menu: ['Context menu', 'Shift+F10'],
  accept: ['Finish editing', 'Enter'],
  cancel: ['Cancel editing or close panel', 'Escape'],
} as const
export type ExplorerAction = keyof typeof explorerCommands
export const explorerActions = Object.keys(explorerCommands) as ExplorerAction[]
export type ExplorerMap = Record<ExplorerAction, string>
const factory = () => Object.fromEntries(explorerActions.map(action => [action, explorerCommands[action][1]])) as ExplorerMap
const valid = /^(?:Ctrl\+)?(?:Alt\+)?(?:Shift\+)?(?:[A-Z0-9]|F(?:[1-9]|1[0-2])|Delete|Backspace|Enter|Escape|Insert|ContextMenu)$/

export function explorerChord(e: KeyboardEvent) {
  if (e.isComposing || e.getModifierState?.('AltGraph')) return ''
  const key = e.key.length === 1 ? e.key.toUpperCase() : e.key
  const chord = (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + key
  return valid.test(chord) ? chord : ''
}

function invalid(action: ExplorerAction, key: string) {
  if (key && !valid.test(key)) return 'Choose a letter, number, function key or editing key.'
  if ((action === 'accept' || action === 'cancel') && /^(Shift\+)?[A-Z0-9]$/.test(key))
    return 'Use a key that leaves typing available.'
  return ''
}

export class ExplorerKeys {
  private keys = factory()
  get layout(): Readonly<ExplorerMap> { return this.keys }
  restore(value: unknown) {
    if (!value || typeof value !== 'object') return
    const next = factory()
    for (const action of explorerActions) {
      const key = (value as Partial<ExplorerMap>)[action]
      if (key === undefined) continue
      if (typeof key !== 'string' || invalid(action, key)) return
      next[action] = key
    }
    // Keep an older layout that assigned the former fixed shortcut to another command.
    if (!Object.hasOwn(value, 'jump') && explorerActions.some(a => a !== 'jump' && next[a] === next.jump)) next.jump = ''
    const bound = Object.values(next).filter(Boolean)
    if (new Set(bound).size === bound.length) this.keys = next
  }
  reset() { this.keys = factory() }
  assign(action: ExplorerAction, key: string) {
    const reason = invalid(action, key)
    if (reason) return reason
    const used = this.lookup(key)
    if (used && used !== action) return 'Already used by ' + explorerCommands[used][0]
    this.keys = { ...this.keys, [action]: key }
    return ''
  }
  readonly actionFor = (event: KeyboardEvent) => this.lookup(explorerChord(event))
  lookup(key: string) {
    return key ? explorerActions.find(action => this.keys[action] === key) : undefined
  }
}
