import { html } from 'lit'
import { icon } from '@waterfallsim/studio/ui/icons'

export type PresetEdit = { mode: 'Rename' | 'Update' | 'Delete'; name: string }

/** Native buttons and form live in the host's shadow root. Neither rendering,
 * opening a confirmation nor renaming reads the current document. */
export function presetActions(name: string, start: (edit: PresetEdit) => void) {
  return (['Rename', 'Update', 'Delete'] as const).map(mode =>
    html`<button type="button" aria-label=${mode + ' ' + name} @click=${() => start({mode, name})}>${mode}</button>`)
}

export function presetEditor<T>(options: {
  editing: PresetEdit | undefined
  nameLimit: number
  library: {
    save(name: string, data: T, replace?: string): void
    rename(from: string, to: string): void
    remove(name: string): void
  }
  capture: () => T
  cancel: () => void
  /** Return false to stop a pending edit whose preset changed since it began,
   * for instance in another tab. Runs just before the library is written. */
  review?: (edit: PresetEdit) => boolean
  done: (message: string) => void
  error: (message: string) => void
}) {
  const { editing: edit, library, nameLimit, capture, cancel, done } = options
  const submit = (event: SubmitEvent) => {
    event.preventDefault()
    const form = event.currentTarget as HTMLFormElement
    const name = form.querySelector('input')?.value.trim() ?? ''
    try {
      if (edit && options.review?.(edit) === false) return
      if (!edit) {
        library.save(name, capture())
        form.reset()
        done('Saved ' + name)
      } else if (edit.mode === 'Delete') {
        library.remove(edit.name)
        done('Deleted ' + edit.name)
      } else if (edit.mode === 'Rename') {
        library.rename(edit.name, name)
        done('Renamed to ' + name)
      } else {
        library.save(edit.name, capture(), edit.name)
        done('Updated ' + edit.name)
      }
    } catch (error) {
      options.error(error instanceof DOMException ? 'Could not write to browser storage.'
        : error instanceof Error ? error.message : 'Could not save the preset.')
    }
  }
  if (!edit) return html`<form @submit=${submit}>
    <input class="new" aria-label="Preset name" required maxlength=${nameLimit} placeholder="Name the current setup">
    <button class="primary">${icon('plus', 15)} Save</button></form>`
  return html`<form @submit=${submit}>
    ${edit.mode === 'Rename' ? html`<input aria-label="New preset name" maxlength=${nameLimit} required .value=${edit.name}>`
      : html`<span>${edit.mode === 'Delete' ? 'Delete' : 'Replace'} “${edit.name}”${edit.mode === 'Update' ? ' with the current setup' : ''}?</span>`}
    <button class="back" type="button" @click=${cancel}>Cancel</button>
    <button class="primary">${edit.mode}</button>
  </form>`
}
