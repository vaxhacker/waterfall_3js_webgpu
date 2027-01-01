import { devicesOf, heldSounds, restoreHeldSounds } from '@waterfallsim/studio/scene/held-sound'
// One branching history per desk. The project events only tell us *when*
// to look. The file writer decides *what* was edited, including edits from
// scripts and controller bindings.
import { HistoryTree, type HistoryCursor, type HistoryStep } from '@waterfallsim/sdk/history'
import type { MusicSong, MusicDocuments } from '@waterfallmusic/sdk/documents'
import type { MusicMixer } from '@waterfallmusic/sdk/controllers'
import { rememberPrograms, restorePrograms } from '@waterfallmusic/sdk/programs'
import { sameFields } from '@waterfallmusic/sdk/receiver'
import { changed, difference, together, type Change, type Direction } from '@waterfallmusic/sdk/song-changes'
import { stripPlace } from '@waterfallmusic/sdk/chain-place'
import { chainDevice } from '@waterfallmusic/sdk/devices/bank'
import { devices } from '@waterfallmusic/sdk/constellation/bank'
import { rememberGrab, restoreGrab } from '@waterfallmusic/sdk/constellation/glaciermill'
import { rememberReels, restoreReels } from '@waterfallmusic/sdk/constellation/threeweirs'
import { songTitle } from '@waterfallmusic/sdk/song-title'

/** Parts of the session that need to travel with a song edit, but must
 * never appear in a song file. Internal takes share immutable samples. */
function localState({ project }: MusicDocuments, mixer?: MusicMixer) {
  return {
    state: project.editState(),
    programs: rememberPrograms(project.scene),
    pads: project.sampler.rememberPads(),
    prints: mixer?.tracks.map(track => track.rememberPrint()) ?? [],
    mixes: mixer?.tracks.map(track => track.rememberMix()) ?? [],
  }
}
type Local = ReturnType<typeof localState>

/** What devices recorded from the playing song. It can arrive long after the edit
 * that asked for it, so each step keeps what was there when the song left it. */
const recorded = (song: object) => ({
  song,
  devices: devicesOf(song),
  grab: rememberGrab(song),
  reels: rememberReels(song),
  held: heldSounds(song),
})
type Recorded = ReturnType<typeof recorded>
/** The samples of these, each once however many steps share them. */
function recordedBytes(steps: Iterable<Recorded>) {
  const sounds = new Set<Float32Array>()
  for (const { grab, reels, held } of steps) {
    if (grab?.ice) sounds.add(grab.ice.left).add(grab.ice.right)
    for (const shelf of reels.values())
      for (const reel of shelf.reels) if (reel) sounds.add(reel.take.left).add(reel.take.right)
    if (held) for (const sound of held.values()) for (const part of sound.parts) sounds.add(part)
  }
  return [...sounds].reduce((sum, part) => sum + part.byteLength, 0)
}
type LocalChange = { before: Local; after: Local }

export interface SongStep extends HistoryStep {
  readonly at: number
  readonly name: string
  readonly track: string
  /** The two sides in the musician's words, where the song file has an address. */
  readonly before?: string
  readonly after?: string
  readonly opened: boolean
  readonly change: Change | undefined
}
interface Entry extends SongStep {
  readonly local: LocalChange
  readonly clock?: { edit: Change | undefined; delta: Change } | undefined
  readonly bytes: number
}

// Keep a view selection in Save without spending an Undo step on it.
// An insertion, removal, reorder or sound edit in the same turn still counts.
function viewChange(delta: Change, { copies }: MusicSong) {
  const only = (change: Change, test: (key: string, child: Change) => boolean): boolean =>
    'fields' in change &&
    !change.order &&
    Object.entries(change.fields).every(([key, child]) => test(key, child))
  const pageOnly = (slot: Change, id: string) =>
    only(
      slot,
      (key, patch) =>
        key === 'patch' && only(patch, field => devices[id]?.viewKeys?.includes(field) === true),
    )
  return only(delta, (group, value) => {
    if (group === 'constellation') return only(value, (id, slot) => pageOnly(slot, id))
    if (group === 'copies')
      return only(value, (uid, slot) => {
        const copy = copies?.[uid]
        return !!copy && 'module' in copy && pageOnly(slot, copy.module)
      })
    if (group === 'chains')
      return only(value, (_, chain) =>
        only(
          chain,
          (key, patches) =>
            key === 'patches' &&
            only(patches, (id, patch) => only(patch, field => chainDevice(id)?.viewKey === field)),
        ),
      )
    return false
  })
}

// Allow roughly 64 MiB of differences, independent of the number of steps.
// Include object overhead as well as the text of paths and values. Sample
// data is charged once, however many edits share the same recording.
const allowance = 64 * 1024 * 1024
function cost(change: Change | undefined, local: LocalChange) {
  const data = change ? 4 * JSON.stringify(change).length : 0
  if (local.before === local.after) return 256 + data
  const programs = 4 * JSON.stringify(local.after.programs).length
  // Local Undo positions retain one reference per previous strip edit.
  const strips = local.after.mixes.reduce(
    (size, mix, i) => size + (mix !== local.before.mixes[i] ? 8 * mix.length + 1024 : 0),
    0,
  )
  // A step where devices came or went has its own list of their numbers. With 150 copies
  // it took 24 bytes for each name.
  const { devices } = local.after.state
  const numbers = devices === local.before.state.devices ? 0 : 24 * Object.keys(devices).length
  return 256 + data + 2048 + programs + strips + numbers
}

function overlaps(edit: Change | undefined, delta: Change): boolean {
  if (!edit) return false
  if (!('fields' in edit) || !('fields' in delta)) return true
  return Object.entries(delta.fields).some(([key, field]) => overlaps(edit.fields[key], field))
}

function combine(first: Change | undefined, last: Change | undefined) {
  return first && last ? together(first, last) : (first ?? last)
}

function authored(step: Entry) {
  return step.clock ? step.clock.edit : step.change
}

function revised(step: Entry, change: Change | undefined, clock?: Entry['clock']): Entry {
  return { ...step, change, clock, bytes: cost(change, step.local) }
}

// A clock tick can turn several generators on one track. Keep all fields
// of each page together, but undo only the page belonging to the edit.
function splitTurns(edit: Change | undefined, played: Change) {
  if (!overlaps(edit, played)) return { other: played }
  let own: Change | undefined
  let other: Change | undefined
  function split(delta: Change, path: string[]) {
    if ('fields' in delta && !delta.order && path.length < 5) {
      for (const [key, field] of Object.entries(delta.fields)) split(field, [...path, key])
      return
    }
    // tracks / number / generator / patches / id
    const turn = path.reduceRight<Change>((child, key) => ({ fields: { [key]: child } }), delta)
    if (overlaps(edit, turn)) own = combine(own, turn)
    else other = combine(other, turn)
  }
  split(played, [])
  return { own, other }
}

function advanced(step: Entry, delta: Change) {
  const change = combine(step.change, delta)
  const played = combine(step.clock?.delta, delta)
  if (step.opened || !played) return revised(step, change)
  const edit = authored(step)
  const { own, other } = splitTurns(edit, played)
  return revised(step, change, other && { edit: combine(edit, own), delta: other })
}

function differentPads(a: Local, b: Local) {
  const left = a.pads.current,
    right = b.pads.current
  if (left === right) return false
  // Compare the identity of a recording, never walk its PCM frames.
  return left.pads.some((pad, i) => pad?.source !== right.pads[i]?.source) || !sameFields(left, right)
}

export class MusicHistory extends EventTarget {
  readonly began = Date.now()
  readonly line: HistoryCursor = { at: 0, tip: 0, floor: 0 }
  private readonly steps = new HistoryTree<Entry>()
  private readonly scope = new AbortController()
  private readonly samples = new Map<object, number>()
  private readonly recordings = new Map<number, Recorded>()
  // Taken at the first change of a step, before a device can act on it.
  private leaving: Recorded | undefined
  private seen: MusicSong
  private local: Local
  private serial = 0
  private bytes = 0
  private queued = false
  private applying = false
  private advancing = false
  private heldSong: MusicSong | undefined
  private held = false
  private program: string | undefined

  constructor(
    private readonly documents: MusicDocuments,
    private readonly mixer?: MusicMixer,
    private readonly limit = allowance,
  ) {
    super()
    this.seen = documents.historySong()
    this.local = localState(documents, mixer)
    const { project, transport } = documents
    const { signal } = this.scope
    const watch = (source: EventTarget, ...events: string[]) => {
      for (const event of events) source.addEventListener(event, this.queue)
      signal.addEventListener(
        'abort',
        () => {
          for (const event of events) source.removeEventListener(event, this.queue)
        },
        { once: true },
      )
    }
    project.addEventListener('before-change', this.beforeChange, { signal })
    watch(project, 'change', 'tracks', 'audio-name')
    watch(project.sequence, 'channel-name', 'pattern-edit', 'generator-patch')
    project.sequence.addEventListener('generator-advance', this.beforeAdvance, { signal })
    project.sequence.addEventListener('generator-advanced', this.afterAdvance, { signal })
    watch(transport, 'change')
    watch(project.clips.events, 'clips-change', 'clip-mix')
    project.addEventListener(
      'device-program',
      event => {
        if (this.queued) this.program = (event as CustomEvent<string>).detail
      },
      { signal },
    )
    documents.addEventListener('before-open', this.beforeOpen, { signal })
    documents.addEventListener('change', this.opened, { signal })
  }

  private readonly beforeOpen = () => this.look()
  private readonly beforeChange = () => {
    if (!this.applying && !this.advancing) this.leaving ??= recorded(this.local.state.scene)
  }
  private readonly opened = () => this.look(true)
  close() {
    this.scope.abort()
    this.bytes = 0
    this.steps.clear()
    this.samples.clear()
    this.recordings.clear()
  }
  get size() {
    return this.steps.size
  }
  get canUndo() {
    return this.back() !== undefined
  }
  get canRedo() {
    return this.line.at !== this.line.tip
  }
  get memory() {
    return this.bytes
  }
  step(id: number): SongStep | undefined {
    return this.steps.get(id)
  }
  caption(id: number) {
    const step = this.step(id)
    return step ? step.name + ' · ' + step.track : 'Start'
  }
  trail(id: number) {
    return this.steps.trail(id)
  }
  children(): ReadonlyMap<number, readonly SongStep[]> {
    return this.steps.children()
  }
  back() {
    return this.steps.back(this.line)
  }
  ahead() {
    return this.steps.ahead(this.line)
  }

  /** A pointer or repeating key may make hundreds of changes. Wait for
   * release, including a final rollback from a cancelled drag. */
  begin() {
    if (this.queued) this.look()
    this.held = true
  }
  end() {
    this.held = false
    if (this.queued) this.look()
  }
  private readonly queue = () => {
    if (this.applying || this.advancing || this.queued) return
    this.queued = true
    this.beforeChange()
    if (!this.held)
      queueMicrotask(() => {
        if (this.queued && !this.held) this.look()
      })
  }

  private readonly beforeAdvance = () => {
    if (this.queued && this.held) this.heldSong = this.documents.historySong()
    else if (this.queued) this.look()
    this.advancing = true
  }
  private readonly afterAdvance = () => {
    if (this.advancing && !this.applying && this.fold()) this.dispatchEvent(new Event('change'))
  }

  /** A page turn completes the current edit without moving the cursor. */
  private fold() {
    this.advancing = false
    const before = this.heldSong ?? this.seen
    this.heldSong = undefined
    let song = this.documents.historySong()
    let delta = difference(before, song)
    if (!delta) return false
    if (before !== this.seen) {
      // Move the starting song of the drag forward only for pages it didn't queue.
      delta = splitTurns(difference(this.seen, before), delta).other
      if (!delta) return false
      song = changed(this.seen, delta, 'after') as MusicSong
    }
    const step = this.steps.get(this.line.at)
    this.seen = song
    if (step) this.replace(advanced(step, delta))
    if (this.canRedo) {
      const updates = new Map<number, Entry>()
      this.rebase(this.line.at, song, delta, updates)
      for (const child of updates.values()) this.replace(child)
    }
    return !!step || this.canRedo
  }

  /** Unrelated edits inherit the played page. At the first edit that changed
   * it on each branch, go back to the old page before applying that edit. */
  private rebase(
    parent: number,
    song: MusicSong,
    delta: Change,
    updates: Map<number, Entry>,
    children = this.steps.children(),
  ) {
    const pending = [{ at: parent, turns: delta }]
    for (const { at, turns } of pending) {
      for (const child of children.get(at) ?? []) {
        if (updates.has(child.id)) continue
        // Another song starts at an Open, and nothing played before it belongs there.
        const { own, other } = child.opened ? { own: turns } : splitTurns(child.change, turns)
        if (other) pending.push({ at: child.id, turns: other })
        if (own) {
          const reverse = difference(song, changed(song, own, 'before'))
          updates.set(child.id, revised(child, combine(reverse, child.change)))
        }
      }
    }
  }

  /** Synchronous boundary for hosts making several edits in one turn. */
  look(opened = false) {
    if (this.applying || this.advancing || this.scope.signal.aborted) return false
    this.queued = false
    const sounds = this.leaving ?? recorded(this.local.state.scene)
    this.leaving = undefined
    const program = this.program
    this.program = undefined
    const song = this.documents.historySong()
    const next = localState(this.documents, this.mixer)
    const before = this.local
    const change = difference(this.seen, song)
    const pads = differentPads(before, next)
    const print = next.prints.findIndex((take, i) => take.buffer !== before.prints[i]?.buffer)
    const mix = next.mixes.findIndex((strip, i) => !sameFields(strip.current, before.mixes[i]?.current))
    const takes = pads || print >= 0 || mix >= 0
    const programs = !sameFields(before.programs, next.programs)
    // Swap back can change only the owner of the recordings. A host can
    // report the same Open again after the document event has handled it.
    const swapped = opened && before.state.scene !== next.state.scene
    if (!swapped && !takes && change && viewChange(change, song)) {
      this.seen = song
      this.local = next
      return false
    }
    if (!swapped && !change && !takes) {
      // Naming the same sound only changes the starting point of the next edit, and so does
      // a script that puts an equal device in the place of another one.
      if (programs || !sameFields(before.state.devices, next.state.devices)) this.local = next
      return false
    }
    // Two branches can start with the same sound under different names.
    // Share unchanged snapshots, but keep the choice on each branch.
    const modified =
      swapped || takes || programs || next.pads !== before.pads || !sameFields(before.state, next.state)
    const local = { before, after: modified ? next : before }
    const words = songTitle(this.seen, song, change, opened, pads, print, bus =>
      stripPlace(this.documents.project, bus),
    )
    if (!change && mix >= 0) {
      const { current } = next.mixes[mix]!
      const old = before.mixes[mix]!.current
      const key = (['level', 'pan', 'muted', 'solo'] as const).find(k => old[k] !== current[k])
      words.name = key ? { level: 'Level', pan: 'Pan', muted: 'Mute', solo: 'Solo' }[key] : 'EQ'
      words.track = 'Track ' + (mix + 1)
    }
    if (program && !opened) words.name = program
    const id = ++this.serial
    this.leave(sounds)
    this.keep({
      id,
      parent: this.line.at,
      at: Date.now(),
      ...words,
      opened,
      change,
      local,
      bytes: cost(change, local),
    })
    this.line.at = this.line.tip = id
    this.seen = song
    this.local = local.after
    this.prune()
    this.dispatchEvent(new Event('change'))
    return true
  }

  undo() {
    this.look()
    return this.go(this.back())
  }
  redo() {
    this.look()
    return this.go(this.ahead())
  }

  /** Cross the common ancestor once, then validate only the destination.
   * Nothing intermediate reaches listeners, device windows or the mixer. */
  go(id: number | undefined) {
    if (id === undefined || (id !== 0 && !this.steps.has(id)) || this.applying || this.scope.signal.aborted)
      return false
    if (this.queued) this.look()
    if (this.line.at === id || (id && !this.steps.has(id))) return false
    const from = this.trail(this.line.at)
    const to = this.trail(id)
    while (from.length && from.at(-1) === to.at(-1)) {
      from.pop()
      to.pop()
    }
    let song = this.seen
    let local = this.local
    let programs = local.programs
    let crossedOpen = false
    const updates = new Map<number, Entry>()
    let children: Map<number, Entry[]> | undefined
    const cross = (at: number, side: Direction) => {
      let step = updates.get(at) ?? this.steps.get(at)!
      crossedOpen ||= step.opened
      // Carry the played page back until we cross the edit that queued it.
      // Publish the new differences only if the jump succeeds.
      if (side === 'before' && step.clock) {
        const { edit, delta } = step.clock
        step = revised(step, edit)
        updates.set(at, step)
        const parent = this.steps.get(step.parent)
        if (parent) updates.set(parent.id, advanced(parent, delta))
        children ??= this.steps.children()
        this.rebase(step.parent, song, delta, updates, children)
      }
      if (step.change) song = changed(song, step.change, side) as MusicSong
      programs = step.local[side].programs
      if (step.local.before !== step.local.after) local = step.local[side]
    }
    // Leaving this step can push the oldest ones out.
    const sounds = this.recordings.get(id)
    const kept = [...this.recordings.values()].reverse()
    let apply: () => boolean
    try {
      for (const at of from) cross(at, 'before')
      for (const at of to.reverse()) cross(at, 'after')
      apply = this.documents.prepareRevision(song, local.state, crossedOpen, () => {
        restorePrograms(local.state.scene, programs)
        if (sounds) {
          restoreGrab(local.state.scene, sounds.grab)
          restoreHeldSounds(local.state.scene, sounds.held)
        }
        restoreReels(local.state.scene, sounds?.reels, kept)
        if (local.pads !== this.local.pads) local.pads.restore()
        for (const [i, take] of local.prints.entries())
          if (take.buffer !== this.local.prints[i]?.buffer) take.restore()
        for (const [i, strip] of local.mixes.entries()) if (strip !== this.local.mixes[i]) strip.restore()
      })
    } catch {
      return false
    }
    this.applying = true
    this.leave(recorded(this.local.state.scene))
    try {
      if (!apply()) return false
      for (const step of updates.values()) this.replace(step)
      this.steps.go(this.line, id)
      this.seen = song
      this.local = localState(this.documents, this.mixer)
    } finally {
      this.applying = false
      if (this.advancing) this.fold()
    }
    this.dispatchEvent(new Event('change'))
    return true
  }

  /** Long tapes have an allowance of their own. Without one they would push out steps. */
  private leave(sounds: Recorded) {
    const { recordings, line } = this
    recordings.delete(line.at)
    recordings.set(line.at, sounds)
    for (const at of recordings.keys()) if (at && !this.steps.has(at)) recordings.delete(at)
    for (const at of recordings.keys()) {
      if (at === line.at || recordedBytes(recordings.values()) <= this.limit) break
      recordings.delete(at)
    }
  }
  private account(step: Entry, count: 1 | -1) {
    this.bytes += count * step.bytes
    const include = (source: object, bytes: number) => {
      const before = this.samples.get(source) ?? 0
      if (!before) this.bytes += bytes
      if (before + count) this.samples.set(source, before + count)
      else {
        this.samples.delete(source)
        this.bytes -= bytes
      }
    }
    for (const side of [step.local.before, step.local.after]) {
      for (const source of side.pads.sources) include(source, source.channels.length * source.frames * 4)
      for (const { buffer } of side.prints)
        if (buffer) include(buffer, buffer.length * buffer.numberOfChannels * 4)
    }
  }
  private keep(step: Entry) {
    this.steps.set(step.id, step)
    this.account(step, 1)
  }
  private replace(step: Entry) {
    this.bytes += step.bytes - this.steps.get(step.id)!.bytes
    this.steps.set(step.id, step)
  }
  private drop(step: Entry) {
    this.steps.delete(step.id)
    this.account(step, -1)
  }
  /** As in Studio, old runs become coarser before any branch is lost.
   * Preserve the start, every fork and the current gesture. */
  private prune() {
    while (this.bytes > this.limit && this.steps.size > 1) {
      const children = this.children()
      const old = [...this.steps.values()].find(step => children.get(step.id)?.length === 1)
      const next = old && this.steps.get(children.get(old.id)![0]!.id)
      if (!old || !next) {
        const end = [...this.steps.values()].find(step => step.id !== this.line.at && !children.has(step.id))
        if (end) {
          this.drop(end)
          continue
        }
        break
      }
      const change = combine(old.change, next.change)
      const local = { before: old.local.before, after: next.local.after }
      const opened = old.opened || next.opened
      const delta = combine(old.clock?.delta, next.clock?.delta)
      const edit = delta && combine(authored(old), authored(next))
      this.drop(old)
      this.drop(next)
      this.keep({
        ...next,
        clock: delta && !opened && !overlaps(edit, delta) ? { edit, delta } : undefined,
        name: 'Earlier edits',
        before: '',
        after: '',
        opened,
        parent: old.parent,
        change,
        local,
        bytes: cost(change, local),
      })
    }
  }
}
