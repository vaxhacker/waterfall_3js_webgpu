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
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  link.download = exportName('json', label)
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
