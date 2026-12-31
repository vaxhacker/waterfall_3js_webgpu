import { html, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { deviceKeys, insertPatch, isMoving, type DeviceKey, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { defaults, type Settings } from '@waterfallsim/studio/scene/settings'
import type { AppPreset, AppPresetLibrary } from '@waterfallsim/studio/ui/app-presets'
import { readJSON, saveJSON, saveTextFile } from '@waterfallsim/studio/ui/json-files'

// A bank contains named presets. A CSV contains one current device,
// including edits that have never been saved. Only a device that knows
// its own columns should offer the latter. Both use Master addresses.
interface CurveFile {
  write: (patch: Partial<Settings>) => string
  read: (text: string) => Partial<Settings>
}

/** A preset from before bands could move says nothing about it. The bands that
 * it sets rest, whatever the ones that they replace do. A preset that holds only
 * a few dials, such as Trim, leaves all others alone. */
function complete(fields: readonly DeviceKey[], patch: Partial<Settings>) {
  const keys = deviceKeys('Master'), moving = fields.flatMap(field => {
    const key = keys[field]
    return key && isMoving(key) ? [key] : []
  })
  if (moving.some(key => patch[key] !== undefined)) return patch
  const resting = moving.filter(key => {
    const band = key.replace(/(Range|Threshold|Attack|Release|Spectral)$/, '')
    return ['Hz', 'Gain', 'Q'].every(dial => band + dial in patch)
  })
  return { ...patch, ...Object.fromEntries(resting.map(key => [key, defaults[key]])) }
}

export class InsertLibrary {
  private library?: AppPresetLibrary
  private readonly picker = createRef<HTMLInputElement>()
  private readonly curvePicker = createRef<HTMLInputElement>()
  private release: (() => void) | undefined
  private rows: AppPreset[] = []
  private selected = ''
  private name = ''
  private message = ''
  private confirm = ''
  private generation = 0
  private curveRequest = 0
  open = false

  constructor(
    private id: string, private fields: readonly DeviceKey[], private refresh: () => void,
    private curve?: CurveFile,
  ) {}

  close() {
    this.generation++
    this.curveRequest++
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
      const { AppPresetLibrary } = await import('@waterfallsim/studio/ui/app-presets')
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

  private exportCurve(track: TrackId, settings: Settings) {
    if (!this.curve) return
    this.confirm = ''
    try {
      const patch = insertPatch(this.fields, track, 'Master', settings)
      saveTextFile(this.curve.write(patch), this.id + ' curve', 'csv')
      this.message = 'Curve download started'
    } catch (error) {
      this.message = error instanceof Error ? error.message : 'Could not export this curve'
    }
    this.refresh()
  }

  private async openCurve(input: HTMLInputElement, track: TrackId, recall: (patch: Partial<Settings>) => void) {
    const file = input.files?.[0]
    input.value = ''
    if (!file || !this.curve) return
    // File reads can finish out of order. Invalidate an older read even
    // when the latest file is invalid. The bank may still be loading.
    const request = ++this.curveRequest
    this.confirm = ''
    try {
      // Check size before reading bytes. A full two-channel table is
      // typically less than 1 KiB. Scene changes invalidate the picker.
      if (file.size > 16 * 1024) throw Error('Choose an EQ table up to 16 KiB.')
      const text = await file.text()
      if (request !== this.curveRequest) return
      // Decode the entire table before sending one ordinary recall. This
      // preserves undo and never writes the user's private preset bank.
      const patch = this.curve.read(text)
      recall(insertPatch(this.fields, 'Master', track, patch))
      this.message = 'Curve applied'
    } catch (error) {
      if (request !== this.curveRequest) return
      this.message = error instanceof Error ? error.message : 'Could not read this curve'
    }
    this.refresh()
  }

  private exportBank() {
    if (!this.library) return
    this.confirm = ''
    try {
      saveJSON(this.library.exportDeviceBank(), this.id + ' bank')
      this.message = 'Bank download started'
    } catch {
      this.message = 'Could not export this bank'
    }
    this.refresh()
  }

  private async importBank(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (!file || !this.library) return
    const generation = this.generation
    this.confirm = ''
    try {
      const text = await readJSON(file)
      if (generation !== this.generation) return
      const { added, skipped } = this.library.importDeviceBank(text)
      this.message = `Imported ${added}` + (skipped ? ` · Kept ${skipped} existing` : '')
    } catch (error) {
      if (generation !== this.generation) return
      this.message = error instanceof DOMException ? 'Could not read the file or save in this browser.'
        : error instanceof SyntaxError ? 'Choose a valid JSON file.'
        : error instanceof Error ? error.message : `Could not import this ${this.id} bank.`
    }
    this.refresh()
  }

  render(track: TrackId, settings: Settings, recall: (patch: Partial<Settings>) => void, allowFiles = true) {
    if (!this.open) return nothing
    const subject = this.id + ' preset'
    const choose = (e: Event) => {
      this.name = this.selected = (e.currentTarget as HTMLSelectElement).value
      this.confirm = this.message = ''
      this.refresh()
    }
    const load = () => {
      const row = this.rows.find(item => item.name === this.selected)
      if (row) recall(insertPatch(this.fields, 'Master', track, complete(this.fields, row.patch)))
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
      <button type="button" ?disabled=${!this.library || !this.rows.length} @click=${() => this.exportBank()}
        data-tip="Download all your saved presets in a JSON bank.">Export bank</button>
      ${allowFiles ? html`<button type="button" ?disabled=${!this.library} @click=${() => this.picker.value?.click()}
        data-tip="Add presets from a JSON bank. Existing names keep their settings.">Import bank</button>
      <input type="file" accept=".json,application/json" hidden ${ref(this.picker)}
        @change=${(e: Event) => void this.importBank(e.currentTarget as HTMLInputElement)}>` : nothing}
      ${this.curve ? html`
        <button type="button" @click=${() => this.exportCurve(track, settings)}
          data-tip="Download both curves and the current EQ controls as editable CSV.">Export CSV</button>
        ${allowFiles ? html`<button type="button" @click=${() => this.curvePicker.value?.click()}
          data-tip="Apply a complete EQ table to this strip. Undo restores the previous settings.">Open CSV</button>
        <input type="file" accept=".csv,text/csv" hidden ${ref(this.curvePicker)}
          @change=${(e: Event) => void this.openCurve(e.currentTarget as HTMLInputElement, track, recall)}>` : nothing}` : nothing}
      <small role="status">${this.message}</small>
    </div>`
  }
}
