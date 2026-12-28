import { html, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { deviceKeys, insertPatch, type DeviceKey, type TrackId } from '../sim/insert-design'
import type { Settings } from '../sim/settings'
import type { AppPreset, AppPresetLibrary } from './app-presets'

export class InsertLibrary {
  private library?: AppPresetLibrary
  private release: (() => void) | undefined
  private rows: AppPreset[] = []
  private selected = ''
  private name = ''
  private message = ''
  private confirm = ''
  private generation = 0
  open = false

  constructor(
    private id: string, private fields: readonly DeviceKey[], private refresh: () => void,
  ) {}

  close() {
    this.generation++
    this.release?.()
    this.release = undefined
    this.open = false
    this.selected = this.name = this.confirm = this.message = ''
  }

  private reload = () => {
    this.rows = this.library?.saved() ?? []
    if (!this.rows.some(row => row.name === this.selected)) this.selected = ''
    this.confirm = ''
    this.refresh()
  }

  async toggle() {
    if (this.open) {
      this.close()
      this.refresh()
      return
    }
    this.open = true
    this.refresh()
    const generation = ++this.generation
    try {
      const { AppPresetLibrary } = await import('./app-presets')
      if (generation !== this.generation) return
      const master = deviceKeys('Master')
      this.library ??= new AppPresetLibrary('mixer', undefined, {
        id: this.id, keys: this.fields.map(key => master[key]),
      })
      this.release = this.library.watch(this.reload)
      this.reload()
    } catch {
      if (generation === this.generation) {
        this.message = 'Preset library unavailable'
        this.refresh()
      }
    }
  }

  render(track: TrackId, settings: Settings, recall: (patch: Partial<Settings>) => void) {
    if (!this.open) return nothing
    const subject = this.id + ' preset'
    const choose = (e: Event) => {
      this.name = this.selected = (e.currentTarget as HTMLSelectElement).value
      this.confirm = this.message = ''
      this.refresh()
    }
    const load = () => {
      const row = this.rows.find(item => item.name === this.selected)
      if (row) recall(insertPatch(this.fields, 'Master', track, row.patch))
      this.message = this.confirm = ''
      this.refresh()
    }
    const write = (action: 'Save' | 'Replace' | 'Delete') => {
      if (!this.library) return
      if (action !== 'Save' && this.confirm !== action) {
        this.confirm = action
        this.message = action + ' “' + this.selected + '”?'
      } else {
        this.confirm = ''
        try {
          if (action === 'Delete') {
            this.library.remove(this.selected)
            this.selected = this.name = ''
            this.message = 'Deleted'
          } else {
            const patch = insertPatch(this.fields, track, 'Master', settings)
            this.library.save(this.name, { patch }, action === 'Replace' ? this.selected : undefined)
            this.selected = this.name = this.name.trim()
            this.message = 'Saved in this browser'
          }
        } catch (error) {
          this.message = error instanceof Error ? error.message : 'Could not save presets'
        }
      }
      this.refresh()
    }
    return html`<div class="insert-library" role="group" aria-label=${'My ' + subject + 's'}>
      <select aria-label=${'Saved ' + subject} @change=${choose}>
        <option value="" .selected=${!this.selected}>My presets…</option>
        ${this.rows.map(row => html`<option value=${row.name} .selected=${row.name === this.selected}>${row.name}</option>`)}
      </select>
      <button type="button" ?disabled=${!this.selected} @click=${load}>Recall</button>
      <input type="text" aria-label=${subject + ' name'} maxlength="60" placeholder="Preset name"
        .value=${live(this.name)} @input=${(e: Event) => {
          this.name = (e.currentTarget as HTMLInputElement).value
          this.confirm = this.message = ''
          this.refresh()
        }}>
      ${(['Save', 'Replace', 'Delete'] as const).map(action => html`
        <button type="button" @click=${() => write(action)}
          ?disabled=${!this.library || (action !== 'Save' && !this.selected) || (action !== 'Delete' && !this.name.trim())}>
          ${this.confirm === action ? 'Confirm ' : ''}${action}
        </button>`)}
      <small role="status">${this.message}</small>
    </div>`
  }
}
