import { appAutomation, command, offerPage, scriptDialog } from '@waterfallsim/sdk/automation'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { DocumentHistory } from '@waterfallsim/sdk/history'

const key = 'waterfallsim.sdk.examples.notes.v1'
const ids = ['field', 'ideas', 'list'] as const
type Note = (typeof ids)[number]

const find = requiredElements(document)
const editor = find<HTMLTextAreaElement>('#editor')
const search = find<HTMLInputElement>('#search')
const file = find<HTMLInputElement>('#file')
const timeline = find<HTMLInputElement>('#timeline')
const undo = find<HTMLButtonElement>('#undo')
const redo = find<HTMLButtonElement>('#redo')
const restore = find<HTMLButtonElement>('#restore')
const save = find<HTMLButtonElement>('#save')
const message = find('#status')
const button = (id: Note) => find<HTMLButtonElement>(`[data-note="${id}"]`)

let active: Note = 'field'
let notes = {
  field: new DocumentHistory<string>(''),
  ideas: new DocumentHistory<string>(''),
  list: new DocumentHistory<string>(''),
}
let autosave = true
let saved: string | null = null
let revision = 0

function encode() {
  const entries = ids.map(id => [id, notes[id].snapshot()])
  return JSON.stringify({ version: 1, active, notes: Object.fromEntries(entries) })
}

function readText(value: unknown) {
  if (typeof value !== 'string') throw Error('Invalid note text')
  return value
}

function openBook(json: string) {
  const data = JSON.parse(json)
  if (data?.version !== 1 || !ids.includes(data.active)) throw Error('Invalid notebook')
  const restore = (id: Note) => DocumentHistory.restore<string>(data.notes[id], readText)
  // Finish validating every history before replacing any of the open notes.
  const next = { field: restore('field'), ideas: restore('ideas'), list: restore('list') }
  // Opening a file also replaces the only autosave, including inactive notes and redo history.
  const hasWork = ids.some(id => notes[id].value || notes[id].canUndo || notes[id].canRedo)
  if (
    hasWork &&
    !window.confirm('Replace all notes and revisions? Cancel and use Save file to keep a copy first.')
  )
    return false
  notes = next
  active = data.active
  search.value = ''
  return true
}

function disableAutosave(reason = 'Autosave unavailable.') {
  autosave = false
  find('#storage').textContent = reason + ' Use Save file.'
}

function showList() {
  const query = search.value.trim().toLowerCase()
  let matches = 0
  for (const id of ids) {
    const item = button(id)
    const text = notes[id].value
    item.setAttribute('aria-current', String(id === active))
    find('span', item).textContent = text.trim().slice(0, 80) || 'Empty note'
    item.hidden = !`${item.ariaLabel} ${text}`.toLowerCase().includes(query)
    if (!item.hidden) matches++
  }
  find<HTMLElement>('#empty').hidden = matches !== 0
}

function refresh() {
  const note = notes[active]
  find('#title').textContent = button(active).ariaLabel
  const words = note.value.match(/\S+/g)?.length ?? 0
  find('#count').textContent = `${words} ${words === 1 ? 'word' : 'words'}`
  undo.disabled = !note.canUndo
  redo.disabled = !note.canRedo
  const { at, values } = note.snapshot()
  timeline.max = String(values.length - 1)
  timeline.value = String(at)
  timeline.setAttribute('aria-valuetext', `${at + 1} of ${values.length}`)
  timeline.disabled = values.length === 1
  find('#position').textContent = `${at + 1} / ${values.length}`
  const latest = values[values.length - 1]!
  find('#earlier').hidden = !note.canRedo
  find('#excerpt').textContent = note.canRedo ? latest || 'Empty note' : ''
  restore.disabled = note.value === latest
  find('#warning').textContent = !note.canRedo
    ? ''
    : restore.disabled
      ? 'This text matches the latest revision.'
      : 'Editing keeps this draft and every later revision.'
  find<HTMLButtonElement>('#text').disabled = !note.value
  showList()
}

function changed() {
  revision++
  message.textContent = ''
  refresh()
  if (autosave) {
    try {
      // A second window may have saved a newer notebook since we opened it.
      if (localStorage.getItem(key) !== saved) return disableAutosave('Another window changed this notebook.')
      const next = encode()
      localStorage.setItem(key, next)
      saved = next
    } catch {
      disableAutosave()
    }
  }
}

function showNote() {
  editor.value = notes[active].value
  changed()
  editor.focus()
}

function selectNote(id: Note) {
  notes[active].commit()
  active = id
  showNote()
}
for (const id of ids) button(id).onclick = () => selectNote(id)
search.oninput = showList

function seek(at?: number) {
  const snapshot = notes[active].snapshot()
  const position = at ?? snapshot.values.length - 1
  notes[active] = DocumentHistory.restore<string>({ ...snapshot, at: position }, readText)
  return notes[active]
}

timeline.oninput = () => {
  editor.value = seek(timeline.valueAsNumber).value
  changed()
}

// Keep redo history intact. The first undo after typing returns to the
// selected draft, and a second undo reaches the previous latest revision.
function keepDraft() {
  const draft = notes[active].value
  const note = seek()
  note.edit(draft)
  return note
}

// Leave the live textarea alone during input so the browser keeps its selection and IME.
let lastInput = 0
editor.oninput = event => {
  const now = performance.now()
  if (editor.value === notes[active].value) return
  const note = notes[active].canRedo ? keepDraft() : notes[active]
  if (now - lastInput > 900) note.commit()
  lastInput = now
  const kind = event instanceof InputEvent ? event.inputType : ''
  if (kind === 'insertFromPaste' || kind === 'insertFromDrop' || kind === 'deleteByCut') {
    note.edit(editor.value)
  } else {
    note.edit(editor.value, kind.startsWith('delete') ? 'delete' : 'typing')
  }
  changed()
}
editor.onblur = editor.onpointerdown = () => notes[active].commit()
editor.onselect = () => {
  if (editor.selectionStart !== editor.selectionEnd) notes[active].commit()
}

function move(forward: boolean) {
  const note = notes[active]
  if (forward ? !note.canRedo : !note.canUndo) return
  if (forward) note.redo()
  else note.undo()
  showNote()
}
undo.onclick = () => move(false)
redo.onclick = () => move(true)

restore.onclick = () => {
  keepDraft()
  showNote()
  message.textContent = 'Kept this draft as the latest revision.'
}
find('#latest').onclick = () => {
  seek()
  showNote()
}

editor.onkeydown = event => {
  if (event.isComposing) return
  if (/^(Arrow|Home|End|Page)/.test(event.key)) notes[active].commit()
  const letter = event.key.toLowerCase()
  if (!(event.ctrlKey || event.metaKey) || event.altKey) return
  if (letter === 's' && !event.shiftKey) {
    event.preventDefault()
    save.click()
    return
  }
  if (letter !== 'z' && letter !== 'y') return
  event.preventDefault()
  move(letter === 'y' || event.shiftKey)
}
editor.onbeforeinput = event => {
  if (event.inputType !== 'historyUndo' && event.inputType !== 'historyRedo') return
  event.preventDefault()
  move(event.inputType === 'historyRedo')
}

function download(name: string, contents: string, type: string) {
  const link = document.createElement('a')
  link.download = name
  link.href = URL.createObjectURL(new Blob([contents], { type }))
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 1000)
}
save.onclick = () => download('daybook.json', encode(), 'application/json')
find('#text').onclick = () =>
  download(`${button(active).ariaLabel}.txt`, notes[active].value, 'text/plain;charset=utf-8')
find<HTMLButtonElement>('#load').onclick = () => file.click()
file.onchange = async () => {
  const selected = file.files?.[0]
  if (!selected) return
  file.value = ''
  const request = ++revision
  try {
    const text = await selected.text()
    if (request !== revision) return
    if (!openBook(text)) {
      message.textContent = 'Open canceled. Your notes are unchanged.'
      return
    }
    showNote()
    message.textContent = 'Opened notebook'
  } catch {
    if (request === revision) message.textContent = 'Cannot open this notebook. Your notes are unchanged.'
  }
}

try {
  saved = localStorage.getItem(key)
  if (saved !== null) openBook(saved)
} catch {
  disableAutosave()
}
editor.value = notes[active].value
refresh()

// Return revision metadata only. Text, searches and previews remain local.
const noteId = { type: 'string', enum: ids }
function historyState() {
  const note = notes[active]
  const { at, values } = note.snapshot()
  return {
    active,
    revision: at + 1,
    count: values.length,
    canUndo: note.canUndo,
    canRedo: note.canRedo,
    autosave,
  }
}
export const automation = appAutomation({
  prefix: 'daybook',
  commands: [
    command(
      'history',
      'Read revision history',
      'Read the current notebook position and undo availability without sharing note text.',
      {},
      [],
      historyState,
      { readOnly: true },
    ),
    command(
      'select_note',
      'Select a note',
      'Switch to a named page and finish the current typing group.',
      { note: noteId },
      ['note'],
      ({ note }) => {
        selectNote(note as Note)
        return historyState()
      },
    ),
    command(
      'append',
      'Append text',
      'Append an undoable revision to the active note. The note ID must still match. Older drafts and later revisions are retained.',
      { note: noteId, text: { type: 'string', minLength: 1, maxLength: 2048 } },
      ['note', 'text'],
      ({ note, text }) => {
        if (note !== active) throw Error('Select that note first.')
        const target = notes[active].canRedo ? keepDraft() : notes[active]
        target.commit()
        target.edit(target.value + String(text))
        showNote()
        return historyState()
      },
    ),
    command(
      'visit',
      'Visit a revision',
      'Move to a one-based revision number in the current note without deleting any revisions.',
      { revision: { type: 'integer', minimum: 1 } },
      ['revision'],
      args => {
        seek(Number(args.revision) - 1)
        showNote()
        return historyState()
      },
    ),
    command('undo', 'Undo note edit', 'Visit the preceding revision of this note.', {}, [], () => {
      move(false)
      return historyState()
    }),
    command('redo', 'Redo note edit', 'Visit the following revision of this note.', {}, [], () => {
      move(true)
      return historyState()
    }),
    command('restore', 'Keep a draft', 'Preserve the current draft as a new latest revision.', {}, [], () => {
      if (notes[active].canRedo) {
        keepDraft()
        showNote()
      }
      return historyState()
    }),
  ],
})
offerPage(automation)
find<HTMLButtonElement>('#script').onclick = scriptDialog(automation, 'history()')
