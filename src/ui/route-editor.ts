import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { html, type PropertyValues, type PropertyDeclarations } from 'lit'
import type { Sidechain } from '@waterfallsim/studio/scene/sidechain'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { emit, SettingsPanel, type Field } from '@waterfallsim/studio/ui/fields'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { InputHistory } from '@waterfallsim/studio/ui/input-history'
import { ProcessState } from '@waterfallsim/studio/ui/input-processing'
import { ResponseState } from '@waterfallsim/studio/ui/music-choices'
import '@waterfallsim/studio/ui/music-response'
import type { InputTargets } from '@waterfallsim/studio/ui/input-targets'
import '@waterfallsim/studio/ui/input-targets'

type Edit = { name: string; patch: Partial<Settings> }

function editorState() {
  return { history: new InputHistory(), processing: new ProcessState(), response: new ResponseState() }
}

// A studio window can be recreated when reopened. Histories follow the
// editable scene and stay separate for Input and Sens0R.
const editors = new WeakMap<object, Map<string, ReturnType<typeof editorState>>>()

export abstract class RouteEditor extends SettingsPanel {
  static override properties: PropertyDeclarations = {
    paused: { type: Boolean }, playing: { type: Boolean }, owner: { attribute: false },
    version: { state: true },
  }
  declare paused: boolean
  declare playing: boolean
  declare owner?: object & { token?: object | undefined; settings?: Settings }
  declare protected detail: boolean
  declare protected version: number
  protected chain?: Sidechain
  protected editor = editorState()
  private applying = false
  private editing?: object
  /** What the last undo or redo here left on screen. */
  private restored?: Settings
  protected get targets() { return this.renderRoot.querySelector<InputTargets>('input-targets') }
  protected get editName(): string { return appTitles.sensor }
  protected get previewOnly() { return false }
  constructor() {
    super()
    this.version = 0
    this.addEventListener('keydown', inputDispatcher.focused(this.keys))
    this.addEventListener('pointerdown', () => this.editor.history.begin(), true)
    this.addEventListener('input-edit', event => {
      if (this.stale) return
      const { name, patch } = (event as CustomEvent<Edit>).detail
      this.editor.history.remember(name, this.historyBase, patch)
      this.write(patch)
      this.editor.history.accept(this.historyBase)
    })
    this.addEventListener('tune', event => {
      if (this.applying || !this.chain) return
      if (this.stale) return event.stopPropagation()
      const patch = (event as CustomEvent<Partial<Settings>>).detail
      const keys = Object.keys(patch)
      const label = keys.length === 1 ? settingLabel(keys[0] as Field) : this.editName
      this.editor.history.remember(label, this.historyBase, patch)
      this.requestUpdate()
    })
  }
  protected get base() { return this.chain?.base?.() ?? this.settings }
  // A deck can keep showing its old scene while the chosen one loads.
  // Sens0R's displayed frame can also lag a synchronous edit by one render.
  private get historyBase() { return this.owner?.settings ?? this.chain?.base?.() ?? this.base }
  private get visit(): object { return this.owner?.token ?? this.owner ?? this }
  private get stale(): boolean { return this.editing !== undefined && this.editing !== this.visit }
  private release = () => this.editor.history.end()
  protected connection = () => this.refresh()
  protected refresh = () => { this.version++ }
  override connectedCallback() {
    super.connectedCallback()
    if (this.previewOnly) return
    emit(this, 'get-chain', (c: Sidechain) => { this.chain = c })
    this.chain?.addEventListener('status', this.connection)
    this.chain?.addEventListener('request', this.refresh)
    this.refresh()
    window.addEventListener('pointerup', this.release, true)
    window.addEventListener('pointercancel', this.release, true)
    window.addEventListener('blur', this.release)
  }
  override disconnectedCallback() {
    this.chain?.removeEventListener('status', this.connection)
    this.chain?.removeEventListener('request', this.refresh)
    this.release()
    window.removeEventListener('pointerup', this.release, true)
    window.removeEventListener('pointercancel', this.release, true)
    window.removeEventListener('blur', this.release)
    super.disconnectedCallback()
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (changes.has('owner') || this.editing !== this.visit) {
      this.release()
      const owner = this.visit
      this.editing = owner
      delete this.restored
      const tools = editors.get(owner) ?? new Map()
      this.editor = tools.get(this.localName) ?? editorState()
      tools.set(this.localName, this.editor)
      editors.set(owner, tools)
    }
    this.editor.history.accept(this.historyBase)
  }
  protected escape() { return false }
  private write(patch: Partial<Settings>) {
    if (!Object.keys(patch).length) return
    this.applying = true
    try { this.tune(patch) } finally { this.applying = false }
    this.requestUpdate()
  }
  /** A conflicting local undo still consumes its shortcut. Do not undo a global edit too. */
  private restore(redo: boolean) {
    if (this.stale) return true
    const base = this.historyBase
    const patch = this.editor.history.restore(base, redo)
    this.requestUpdate()
    if (!patch) return false
    const changes = (Object.keys(patch) as (keyof Settings)[]).some((key) => patch[key] !== base[key])
    if (changes) {
      this.write(patch)
      this.restored = this.historyBase
    }
    return true
  }
  private keys = (e: KeyboardEvent) => {
    const target = e.composedPath()[0]
    if (target instanceof HTMLInputElement && target.type !== 'range') return
    if (target instanceof HTMLSelectElement && target.matches(':open')) return
    if (e.key === 'Escape') {
      if (!this.escape()) {
        if (!this.targets?.editing) return
        void this.targets.back()
      }
    } else if ((e.ctrlKey || e.metaKey) && /^(z|y)$/i.test(e.key)) {
      const redo = e.shiftKey || e.key.toLowerCase() === 'y'
      // With nothing to restore here the key is for the whole app. Right after
      // the last restore it is not, as that would turn the change round again.
      if (!this.restore(redo) && this.historyBase !== this.restored) {
        // The app says what it undoes.
        this.editor.history.notice = ''
        return
      }
    } else if (e.key.startsWith('Arrow') || e.key === 'Home' || e.key === 'End') {
      e.stopPropagation()
      return
    } else return
    e.stopPropagation()
    e.preventDefault()
  }
  protected history(name: string) {
    const h = this.editor.history
    return html`<div class="history">
      <button aria-description="Undo the last ${name} edit on this side. Keep the connection and later changes." aria-label=${'Undo' + (h.undo ? ' ' + h.undo : '')} ?disabled=${!h.undo} @click=${() => this.restore(false)}>Undo</button>
      <button aria-description="Restore an undone ${name} edit on this side." aria-label=${'Redo' + (h.redo ? ' ' + h.redo : '')} ?disabled=${!h.redo} @click=${() => this.restore(true)}>Redo</button>
      <small role="status">${h.notice || (h.undo ? 'Last edit · ' + h.undo : '')}</small>
    </div>`
  }
}
