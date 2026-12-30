import { html } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { exportName } from '@waterfallsim/studio/app/brand'

interface FileOptions {
  kind: 'scene' | 'tour'
  text: () => string
  read: (file: File) => Promise<void>
}

export function readJSON(file: File) {
  if (file.size > 8 * 1024 * 1024) throw Error('Choose a JSON file under 8 MB.')
  return file.text()
}

export function saveJSON(text: string, label = '') {
  saveTextFile(text, label, 'json')
}

// Keep naming and object URL lifetime identical for snapshots and the
// editable curve files. A later revoke lets the download start first.
export function saveTextFile(text: string, label: string, extension: 'json' | 'csv') {
  downloadText(text, exportName(extension, label), extension)
}

/** Hosts may supply their own file name while sharing Studio's download lifetime and MIME types. */
export function downloadText(text: string, filename: string, extension: 'json' | 'csv') {
  const link = document.createElement('a')
  const type = extension === 'json' ? 'application/json' : 'text/csv;charset=utf-8'
  link.href = URL.createObjectURL(new Blob([text], { type }))
  link.download = filename
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 30000)
}

/** Scene and tour editors both own the text. Read the current buffer only on
 * export, so a running simulation doesn't allocate blobs on every frame. */
export function jsonFiles({ kind, text, read }: FileOptions) {
  const picker = createRef<HTMLInputElement>()
  const tour = kind === 'tour'
  const save = () => saveJSON(text(), tour ? 'tour' : '')
  const open = (event: Event) => {
    const field = event.currentTarget as HTMLInputElement
    const file = field.files?.[0]
    field.value = ''
    if (file) void read(file)
  }
  return html`<input type="file" ${ref(picker)} accept=${tour ? '.json' : '.json,.png'} hidden @change=${open} />
    <button type="button" @click=${save} data-tip=${tour ? 'Download the tour, cues and timing from this text.' : 'Save a scene file including moving objects.'}>
      ${tour ? 'Download JSON' : 'Save JSON'}
    </button>
    <button type="button" @click=${() => picker.value?.click()} data-tip=${tour ? 'Read a tour file into the editor. Save keeps it in this browser.' : 'Read a saved scene or a still with embedded scene data.'}>
      ${tour ? 'Open JSON' : 'Open PNG / JSON'}
    </button>`
}
