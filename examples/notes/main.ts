import { requiredElements } from '@waterfallsim/sdk/dom'
import { DocumentHistory } from '@waterfallsim/sdk/history'

const key = 'waterfallsim.sdk.examples.notes.v1'
const ids = ['field', 'ideas', 'list'] as const
type Note = typeof ids[number]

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
  list: new DocumentHistory<string>('')
}
let autosave = true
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
  notes = { field: restore('field'), ideas: restore('ideas'), list: restore('list') }
  active = data.active
  search.value = ''
}

function disableAutosave() {
  autosave = false
  find('#storage').textContent = 'Autosave unavailable. Use Save file.'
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
  find('#excerpt').textContent = latest.trim().slice(0, 180) || 'Empty note'
  restore.disabled = note.value === latest
  find('#warning').textContent = !note.canRedo ? '' : restore.disabled
    ? 'This text already matches the latest revision. Editing here replaces later revisions.'
    : 'Editing here replaces later revisions. Keep this draft as the latest to preserve them.'
  find<HTMLButtonElement>('#text').disabled = !note.value
  showList()
}

function changed() {
  revision++
  message.textContent = ''
  refresh()
  if (autosave) {
    try { localStorage.setItem(key, encode()) } catch { disableAutosave() }
  }
}

function showNote() {
  editor.value = notes[active].value
  changed()
  editor.focus()
}

for (const id of ids) {
  button(id).onclick = () => {
    notes[active].commit()
    active = id
    showNote()
  }
}
search.oninput = showList

timeline.oninput = () => {
  const snapshot = { ...notes[active].snapshot(), at: timeline.valueAsNumber }
  notes[active] = DocumentHistory.restore<string>(snapshot, readText)
  editor.value = notes[active].value
  changed()
}

// Leave the live textarea alone during input so the browser keeps its selection and IME.
let lastInput = 0
editor.oninput = event => {
  const now = performance.now()
  const note = notes[active]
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

function goToLatest(keep: boolean) {
  const note = notes[active]
  const draft = note.value
  // Reach the newest revision before appending the draft so all intervening edits survive.
  while (note.canRedo) note.redo()
  if (keep) note.edit(draft)
  showNote()
  if (keep) message.textContent = 'Kept this draft as the latest revision.'
}
restore.onclick = () => goToLatest(true)
find('#latest').onclick = () => goToLatest(false)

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
find('#text').onclick = () => download(`${button(active).ariaLabel}.txt`, notes[active].value, 'text/plain;charset=utf-8')
find<HTMLButtonElement>('#load').onclick = () => file.click()
file.onchange = async () => {
  const selected = file.files?.[0]
  if (!selected) return
  file.value = ''
  const request = ++revision
  try {
    const text = await selected.text()
    if (request !== revision) return
    openBook(text)
    showNote()
    message.textContent = 'Opened notebook'
  } catch {
    if (request === revision) message.textContent = 'Cannot open this notebook. Your notes are unchanged.'
  }
}

try {
  const saved = localStorage.getItem(key)
  if (saved !== null) openBook(saved)
} catch {
  disableAutosave()
}
editor.value = notes[active].value
refresh()
