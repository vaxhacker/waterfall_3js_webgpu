import { HistoryTree, type HistoryStep } from '@waterfallsim/sdk/history'
import { html, css, LitElement } from 'lit'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallsim/studio/ui/tree-view'
import type { TreeNode } from '@waterfallsim/studio/ui/tree-view'
import type { MusicDocuments, MusicSong } from '@waterfallmusic/sdk/documents'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { generators } from '@waterfallmusic/sdk/generators/bank'
import { isBasic, midiDevices } from '@waterfallmusic/sdk/midi-effects'
import { StripLayout } from '@waterfallmusic/sdk/strips'

type Snapshot = { song: string; layout: ReturnType<StripLayout['snapshot']>; selected: number }
type Step = HistoryStep & { snapshot: Snapshot; label: string }
const key = 'waterfallmusic.recovery.v1'
const alternate = key + '.previous'
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
function describe(before: Snapshot, after: Snapshot) {
  if (before.song === after.song)
    return same(before.layout.midi, after.layout.midi) ? 'Audio channels' : 'MIDI channels'
  type CurrentSong = Extract<MusicSong, { version: 3 }>
  const a: CurrentSong = JSON.parse(before.song),
    b: CurrentSong = JSON.parse(after.song)
  if (a.tempo !== b.tempo) return b.tempo + ' BPM'
  if (a.loop !== b.loop) return b.loop ? 'Enable loop' : 'Disable loop'
  if (a.concertA !== b.concertA) return 'Concert A · ' + b.concertA + ' Hz'
  if (!same(a.mixer, b.mixer)) return 'Rename channel'
  for (const [i, ch] of b.channels.entries()) {
    const label = 'CH ' + String(i + 1).padStart(2, '0') + ' · '
    if (!same(ch, a.channels[i])) return label + 'Mixer'
    const left = a.chains?.[i],
      right = b.chains?.[i]
    if (!same(left, right)) {
      const added = right?.order.find(id => !left?.order.includes(id))
      const removed = left?.order.find(id => !right?.order.includes(id))
      const edited = right?.order.find(id => !same(left?.patches?.[id], right?.patches?.[id]))
      const id = added ?? removed ?? edited
      if (!id) return label + 'Device chain'
      const name = isBasic(id) ? midiDevices[id].name : (deviceBank.get(id)?.title ?? id)
      return label + (removed && !added ? 'Remove ' : '') + name
    }
    if (!same(a.tracks[i], b.tracks[i])) {
      const previous = a.tracks[i]?.generator,
        current = b.tracks[i]?.generator
      const track = 'PX ' + (i + 1) + ' · '
      if (same(previous, current)) return track + 'Pattern'
      const id = current?.active
      return track + (id ? (generators[id]?.title ?? id) : 'Generator off')
    }
    if (!same(a.routing?.[i], b.routing?.[i]) || a.audioTo?.[i] !== b.audioTo?.[i]) return label + 'Routing'
  }
  if (!same(a.constellation, b.constellation)) return 'Constellation'
  if (!same(a.inputs, b.inputs) || a.samplerChannel !== b.samplerChannel) return 'Instrument input'
  if (!same(a.submix, b.submix) || !same(a.stripFeeds, b.stripFeeds)) return 'Audio routing'
  return (
    Object.keys({ ...a.settings, ...b.settings })
      .find(k => !same(Reflect.get(a.settings, k), Reflect.get(b.settings, k)))
      ?.replace(/^audio/, '')
      .replace(/([a-z])([A-Z])/g, '$1 $2') || 'Edit song'
  )
}

// The browser holds the last two completed saves, separate from the user's
// preset library. No MIDI grant, audio buffer or running playhead is serialized.
export class MusicSession extends EventTarget {
  readonly tree = new HistoryTree<Step>()
  readonly cursor = { at: 0, tip: 0, floor: 0 }
  private initial: Snapshot
  private serial = 0
  private bytes = 0
  private pending = false
  private restoring = false
  private writing = false
  private primaryValid = false
  private label = ''
  private gesture = false
  private timer: number | undefined
  private changes = new AbortController()
  notice = ''
  constructor(
    readonly documents: MusicDocuments,
    readonly layout: StripLayout,
    readonly page = false,
  ) {
    super()
    const { project, transport } = documents
    if (page) this.recover()
    this.initial = this.snapshot()
    const options = { signal: this.changes.signal }
    const watch = (target: EventTarget, ...names: string[]) => {
      for (const name of names) target.addEventListener(name, this.queue, options)
    }
    watch(project, 'change', 'audio-name', 'audio-route', 'clip-route', 'gate-change')
    watch(project.sequence, 'channel-name', 'pattern-edit', 'generator-patch')
    watch(transport, 'change')
    watch(layout, 'change')
    documents.addEventListener(
      'change',
      () => {
        if (!this.restoring) {
          this.label = 'Load song'
          this.queue()
        }
      },
      options,
    )
    if (page) {
      project.sequence.addEventListener(
        'channel-select',
        () => {
          if (!this.restoring) this.scheduleSave()
        },
        options,
      )
      window.addEventListener('pagehide', this.flush, options)
      document.addEventListener(
        'visibilitychange',
        () => {
          if (document.hidden) this.flush()
        },
        options,
      )
    }
  }
  private snapshot(): Snapshot {
    return {
      song: this.documents.save(),
      layout: this.layout.snapshot(),
      selected: this.documents.project.sequence.selectedChannel,
    }
  }
  private get current() {
    return this.tree.get(this.cursor.at)?.snapshot ?? this.initial
  }
  private restore(data: Snapshot) {
    if (!Number.isInteger(data.selected) || data.selected < 1 || data.selected > 16)
      throw Error('Invalid channel')
    const checked = new StripLayout()
    checked.restore(data.layout)
    this.restoring = true
    try {
      this.documents.restoreEdit(data.song)
      this.layout.restore(checked.snapshot())
      this.documents.project.sequence.selectChannel(data.selected)
    } finally {
      this.restoring = false
    }
  }
  private recover() {
    for (const name of [key, alternate]) {
      try {
        const raw = localStorage.getItem(name)
        if (!raw) continue
        this.restore(JSON.parse(raw))
        this.primaryValid = name === key
        this.notice = this.primaryValid ? 'Last song restored' : 'Earlier save restored'
        return
      } catch {
        this.notice = 'Recovery unavailable. Save your song manually.'
      }
    }
  }
  private publish() {
    this.dispatchEvent(new Event('change'))
    if (this.page) this.scheduleSave()
  }
  private scheduleSave() {
    this.writing = true
    window.clearTimeout(this.timer)
    this.timer = window.setTimeout(this.persist, 300)
  }
  private readonly persist = () => {
    if (!this.writing) return
    this.writing = false
    try {
      const next = JSON.stringify({
        ...this.current,
        selected: this.documents.project.sequence.selectedChannel,
      })
      const previous = localStorage.getItem(key)
      if (previous === next) return
      if (previous && this.primaryValid) {
        // The backup is optional when a browser has room for just one copy.
        // An unsuccessful setItem leaves the last completed save intact.
        try {
          localStorage.setItem(alternate, previous)
        } catch {
          /* Still attempt the current song. */
        }
      }
      localStorage.setItem(key, next)
      this.primaryValid = true
      this.notice = 'Saved locally'
    } catch {
      this.notice = 'Browser save failed. Save your song manually.'
    }
    this.dispatchEvent(new Event('change'))
  }
  private readonly queue = () => {
    if (this.restoring || this.pending) return
    this.pending = true
    if (!this.gesture) queueMicrotask(this.commit)
  }
  private readonly commit = () => {
    if (!this.pending || this.gesture) return
    this.pending = false
    const label = this.label
    this.label = ''
    const before = this.current
    let snapshot: Snapshot
    try {
      snapshot = this.snapshot()
    } catch {
      this.notice = 'Cannot save this edit. Check the song size and save manually.'
      this.dispatchEvent(new Event('change'))
      return
    }
    if (before.song === snapshot.song && same(before.layout, snapshot.layout)) return
    const id = ++this.serial
    this.tree.set(id, { id, parent: this.cursor.at, snapshot, label: label || describe(before, snapshot) })
    this.cursor.at = this.cursor.tip = id
    this.bytes += snapshot.song.length
    // Keep recent branches and a usable base even for large scores.
    while (this.tree.size > 256 || (this.bytes > 24 * 1024 * 1024 && this.tree.size > 1)) {
      const oldest = this.tree.values().next().value!
      const children = this.tree.children()
      const root = children.get(this.cursor.floor)!
      let removed = oldest
      if (root.length === 1) {
        this.initial = oldest.snapshot
        this.cursor.floor = oldest.id
      } else {
        const path = this.tree.trail(id)
        removed = [...this.tree.values()].find(step => !path.includes(step.id) && !children.has(step.id))!
      }
      this.bytes -= removed.snapshot.song.length
      this.tree.delete(removed.id)
    }
    this.publish()
  }
  private readonly flush = () => {
    this.gesture = false
    this.commit()
    this.persist()
  }
  bind(host: HTMLElement) {
    const signal = this.changes.signal
    host.addEventListener(
      'pointerdown',
      () => {
        this.commit()
        this.gesture = true
      },
      { signal, capture: true },
    )
    const end = () => {
      if (!this.gesture) return
      this.gesture = false
      queueMicrotask(this.commit)
    }
    for (const name of ['pointerup', 'pointercancel', 'blur'])
      window.addEventListener(name, end, { signal, capture: true })
    host.addEventListener(
      'keydown',
      event => {
        if (event.defaultPrevented || event.altKey || !(event.ctrlKey || event.metaKey)) return
        const target = event.composedPath()[0]
        if (
          target instanceof HTMLElement &&
          (target.isContentEditable || target.matches('textarea,input:not([type=range])'))
        )
          return
        const key = event.key.toLowerCase()
        if (key !== 'z' && key !== 'y') return
        event.preventDefault()
        event.stopPropagation()
        this.move(key === 'y' || event.shiftKey ? 1 : -1)
      },
      { signal, capture: true },
    )
  }
  move(direction: number) {
    this.commit()
    const id = direction < 0 ? this.tree.back(this.cursor) : this.tree.ahead(this.cursor)
    if (id !== undefined) this.go(id)
  }
  go(id: number) {
    this.commit()
    if (id === this.cursor.at || (id !== this.cursor.floor && !this.tree.has(id))) return
    this.restore(this.tree.get(id)?.snapshot ?? this.initial)
    if (id === this.cursor.floor) this.cursor.at = id
    else this.tree.go(this.cursor, id)
    this.publish()
  }
  close() {
    this.flush()
    this.changes.abort()
    window.clearTimeout(this.timer)
  }
}

class MusicHistory extends LitElement {
  static override properties = { session: { attribute: false }, expanded: { state: true } }
  declare session: MusicSession
  declare private expanded: Set<string>
  static override styles = [
    ...foundation,
    css`
    :host{display:block;padding:12px;color:#dcebf2;background:#14232b;--ui-label:13px;--ui-muted:#a4bac6;--aqua:#92efd9}
    header{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
    button{padding:8px 14px;border-radius:6px;background:#294651;color:inherit;border:1px solid #527180}
    button:disabled{opacity:.45}
    tree-view{--row:35px;--step:13px;overflow:auto;max-height:60vh}
  `,
  ]
  private readonly updateTree = () => {
    const { tree, cursor } = this.session
    this.expanded = new Set([cursor.floor, ...tree.trail(cursor.at)].map(String))
  }
  override connectedCallback() {
    super.connectedCallback()
    this.session.addEventListener('change', this.updateTree)
    this.updateTree()
  }
  override disconnectedCallback() {
    this.session.removeEventListener('change', this.updateTree)
    super.disconnectedCallback()
  }
  protected override render() {
    const { tree, cursor, notice } = this.session
    const children = tree.children()
    // A long linear editing session stays one column wide. Only forks indent.
    const branch = (id: number, label: string): TreeNode[] => {
      const nodes: TreeNode[] = []
      for (;;) {
        const next = children.get(id) ?? []
        const node: TreeNode = { id: String(id), label, note: id === cursor.at ? 'Current' : undefined }
        nodes.push(node)
        if (next.length === 0) break
        if (next.length > 1) {
          nodes[nodes.length - 1] = {
            ...node,
            children: next.flatMap(step => branch(step.id, step.id + ' · ' + step.label)),
          }
          break
        }
        id = next[0]!.id
        label = id + ' · ' + next[0]!.label
      }
      return nodes
    }
    return html`<header>
      <button ?disabled=${tree.back(cursor) === undefined} @click=${() => this.session.move(-1)}>Undo</button>
      <button ?disabled=${tree.ahead(cursor) === undefined} @click=${() => this.session.move(1)}>Redo</button>
      <span>${notice}</span>
      </header>
      <tree-view picks label="Song history" .nodes=${branch(cursor.floor, cursor.floor ? 'Earlier edits' : 'Start')}
        .selected=${String(cursor.at)} .expanded=${this.expanded}
        @choose-node=${(event: CustomEvent<string>) => this.session.go(Number(event.detail))}
        @toggle-node=${({ detail: { id, open } }: CustomEvent<{ id: string; open: boolean }>) => {
          const next = new Set(this.expanded)
          if (open) next.add(id)
          else next.delete(id)
          this.expanded = next
        }}></tree-view>`
  }
}
customElements.define('music-history', MusicHistory)
