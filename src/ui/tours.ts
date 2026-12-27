import { jsonFiles, readJSON } from './json-files'
import { beginCopy } from './clipboard'
import './link-button'
import { cache } from 'lit/directives/cache.js'
import { guard } from 'lit/directives/guard.js'
import { createRef, ref } from 'lit/directives/ref.js'
import toursStyles from './styles/tours.css'
import { foundation } from './foundation'
import { timecode, type SelectCue, type MoveCue } from './tour-sequence'
import { limit, hundredths, liveOffset, splitJoin, tourTiming, type TourTiming } from '../sim/tour-timing'
import actions from './styles/tour-actions.css'
import './cue-rhythm'
import './follow-action'
import './transition-fields'
import './video-transition'
import type { PreviewVideo } from './video-transition'
import './transition-tools'
import type { Switcher, VideoTransition } from '../sim/switcher'
import './shot-controls'
import './tour-intro'
import type { ShotMove } from '../sim/shot'
import { plainLook, tourTitle, type Intro } from '../sim/tour-intro'
import type { TourPosition } from '../sim/tour-scrub'
import { LitElement, html, nothing, type PropertyValues } from 'lit'
import { skipUnused } from '../sim/config'
import { emit, focusWindow } from './events'
import { KeepFocus } from './keep-focus'
import { icon } from './icons'
import { initialClock, presets, type Settings } from '../sim/settings'
import {
  cue,
  tourBlackout,
  sceneIndex,
  parseTour,
  plainTour,
  readTourEntry,
  renameTour,
  sameStops,
  sameTour,
  tourEntry,
  tourShelf,
  addTours,
  saveFollow,
  saveTour,
  tours,
  readFollow,
  type Cue,
  type Follow,
  type Tour,
  type TourPlayer,
  withFollow,
  withIntro,
} from '../sim/tours'
import './morph'
import { fadeChannels, transitionDefaults } from '../sim/transition'
import { fadeVisibility, minHold, type SlideOptions, type TransitionShape } from '../sim/slides'

const storageKey = 'cascade.tours.v1'
const draftKey = 'cascade:tour-draft'
const followKey = 'cascade.tour-follow.v1'

export function cueChooser(player: TourPlayer, jump: (position: number) => void) {
  const { position, held, departing, current, exit, remaining, progress, tour } = player
  const count = `${position + 1}/${tour.cues.length}`
  return html`<label class="scene cues" title=${`${tour.name} · Go to cue`}>
    <b>${count}</b>
    <span aria-live="polite">${current.scene}</span>
    <small>${player.ended ? 'Black' : departing ? exit.video?.name ?? exit.mode : held ? 'Live' : Math.ceil(remaining) + ' s'}</small>
    ${icon('down', 15)}
    <i style=${`transform:scaleX(${progress})`}></i>
    <select
      aria-label="Go to cue"
      @change=${(e: Event) => {
        const select = e.target as HTMLSelectElement
        jump(select.selectedIndex)
        select.blur()
      }}
    >
      ${guard([tour, position], () => tour.cues.map((c, i) => html`<option .selected=${i === position}>${i + 1}. ${c.scene}${c.wait ? ' · Wait' : ''}</option>`))}
    </select>
  </label>`
}

export function tourHold(player: TourPlayer, toggle: () => void) {
  if (player.ended) return html`<button class="auto" aria-label="Replay tour" @click=${toggle}>
    ${icon('play', 14)}<span>Replay</span></button>`
  return html`<button
    class="auto"
    aria-label=${player.held ? 'Resume tour' : 'Hold tour'}
    title=${player.held ? 'Resume automatic timing (T)' : 'Hold on a live scene (T)'}
    @click=${toggle}
  >
    ${icon(player.held ? 'play' : 'pause', 14)}<span>${player.held ? 'Play' : 'Hold'}</span>
  </button>`
}

export function firstTour() {
  const first = tours[0]
  if (!first) throw Error('The tour library is empty.')
  return first
}

export function savedTours(): Tour[] {
  try {
    return tourShelf(localStorage.getItem(storageKey)).tours
  } catch {
    return []
  }
}
/** The same tour as Tours lists it. One with another title or follow action
 * will do, unless exactly this one is there as well. */
export function findTour(tour: Tour, saved: readonly Tour[] = savedTours()) {
  const known = [...tours, ...saved]
  return known.find(one => sameTour(one, tour)) ?? known.find(one => sameStops(one, tour))
}
/** Whether Tours has it as it is. Only its follow action may be another one. */
export const isListed = (tour: Tour) => [...tours, ...savedTours()].some(known => sameTour(withFollow(known, tour), tour))
/** The follow actions that someone chose for built-in tours, by name. */
function keptFollows(): Record<string, Follow> {
  try {
    return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(followKey) ?? '{}') as object)
      .map(([name, follow]) => [name, readFollow(follow)]))
  } catch {
    return {}
  }
}
/** A tour from the list with the follow action it has now. */
export function withKeptFollow(tour: Tour): Tour {
  const kept = tours.includes(tour) ? keptFollows()[tour.name] : savedTours().find(({ name }) => name === tour.name)
  return kept ? withFollow(tour, kept) : tour
}
/** Keep the follow action of a tour in the list. One that was only opened keeps it while it plays. */
export function keepFollow(tour: Tour) {
  const same = (known: Tour) => sameStops(known, tour)
  const { loop, after } = tour
  try {
    // A built-in tour saved under its own name is both.
    if (tours.some(same)) localStorage.setItem(followKey, JSON.stringify({ ...keptFollows(), [tour.name]: { loop, after } }))
    if (savedTours().some(same)) localStorage.setItem(storageKey, saveFollow(localStorage.getItem(storageKey), tour))
  } catch {
    // Private windows and full disks refuse.
  }
}
/** Add shared tours to the saved ones. Returns how many were new. */
export function keepTours(incoming: readonly Tour[]) {
  const { added, text } = addTours(localStorage.getItem(storageKey), incoming)
  if (added.length) localStorage.setItem(storageKey, text)
  return added.length
}
/** Saving replaces a tour of the same name, so a new one needs a free name. */
function newName() {
  const taken = new Set(savedTours().map(tour => tour.name))
  let name = 'My tour'
  for (let n = 2; taken.has(name); n++) name = `My tour (${n})`
  return name
}
type Run = 'play-tour' | 'present-tour'
export type PlayTourAt = TourPosition & { paused?: boolean }
type Transport = 'pause' | 'resume'
export function tourActions(tour: Tour, run: (action: Run) => void, transport?: Transport) {
  const pause = transport === 'pause'
  const label = pause ? 'Pause tour' : transport === 'resume' ? 'Resume tour' : 'Play tour'
  return html`<div class="actions">
    <button class="play" @click=${() => run('play-tour')}
      aria-description=${transport ? label + ' in place.' : 'Play this tour with its own timing and transitions.'}>
      ${icon(pause ? 'pause' : 'play', 14)}${label}
    </button>
    <button @click=${() => run('present-tour')} aria-description="Advance scenes yourself with the arrow keys. Esc leaves presentation view.">
      ${icon('slideshow', 17)}Present
    </button>
    <library-link .item=${tour}></library-link>
  </div>`
}

// Source and destination use the same opacity curve as SlideTrack. A fixed
// number of samples keeps the work independent of screen width and length.
function fadeCurve(shape: TransitionShape, split: number) {
  const line = (incoming: boolean) => {
    const start = incoming ? split : 0
    const length = incoming ? 1 - split : split
    return Array.from({length:33}, (_, i) => {
      const x = hundredths(100 * (start + length * i / 32))
      const y = hundredths(31 - 27 * fadeVisibility(shape, incoming, i / 32))
      return `${i ? 'L' : 'M'}${x} ${y}`
    }).join('')
  }
  return html`<svg viewBox="0 0 100 34" preserveAspectRatio="none" aria-hidden="true">
    <path d=${line(false)} vector-effect="non-scaling-stroke" stroke="#ffce91"/>
    <path d=${line(true)} vector-effect="non-scaling-stroke" stroke="#94fff6"/>
  </svg>`
}

type Revision = { tour: Tour, source: Tour | undefined, index: number, offset: number }
type Step = { before: Revision, after: Revision }

const reason = (error: unknown) => error instanceof Error ? error.message : String(error)

/** Captured settings are never edited in place, so equal ones are the same object. */
function alike(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  const [left, right] = [Object.entries(a), Object.entries(b)]
  return left.length === right.length && left.every(([key, value]) => alike(value, (b as Record<string, unknown>)[key]))
}
export const isRange = (field: unknown): field is HTMLInputElement => field instanceof HTMLInputElement && field.type === 'range'

/** The studio owns a single working copy. Keep revisions shallow, including
 * custom captured settings. Only explicit load and play cross the boundary. */
export class TourEditor extends LitElement {
  static override properties = {
    toaster: { state: true }, scrub: { attribute: false }, liveSwitch: { attribute: false },
    draft: { state: true }, activeCue: { state: true }, offset: { state: true },
    message: { state: true }, json: { state: true }, index: { type: Number },
    settings: { attribute: false }, player: { attribute: false }, touring: { attribute: false }, playing: { type: Boolean },
    preview: { type: Boolean }, paused: { type: Boolean }, cued: { type: Boolean }, inspecting: { state: true },
  }
  static override styles = [...foundation, actions, toursStyles]
  declare draft: Tour
  declare private toaster: { from: Cue, to: Cue, opener: HTMLElement } | undefined
  declare liveSwitch?: () => Switcher | undefined
  declare scrub?: (sample?: TourPosition, monitor?: HTMLCanvasElement, wait?: boolean) => Promise<boolean> | undefined
  private readonly monitor = createRef<HTMLCanvasElement>()
  declare activeCue: number
  declare private offset: number
  declare private message: string
  declare private json: string | null
  declare index: number
  declare settings?: Settings
  declare player?: TourPlayer
  /** What it plays. A tour that waited takes over the same player. */
  declare touring?: Tour
  declare playing?: boolean
  declare preview?: boolean
  declare paused?: boolean
  /** Picked in Tours and not started yet. */
  declare cued?: boolean
  declare private inspecting: boolean
  private timing!: TourTiming
  private source: Tour | undefined
  private linked: Tour | undefined
  private linkedDraft: Tour | undefined
  private fileRevision = 0
  private pendingImport = false
  private readonly past: Step[] = []
  private readonly future: Step[] = []
  private gesture?: Revision
  private sliding = false
  /** Paused while another scene was picked to edit. */
  private picked = false
  private saved: Tour | undefined

  constructor() {
    super()
    this.inspecting = false
    this.activeCue = this.offset = this.index = 0
    this.message = ''
    this.json = null
    // Buttons here switch off at the ends of the tour and of Undo. The next
    // key would otherwise go to the live scene. The desk does nothing with it.
    new KeepFocus(this, () => this.renderRoot.querySelector<HTMLElement>('.desk')?.focus({ preventScroll: true }))
  }
  protected override shouldUpdate(changes: PropertyValues<this>) {
    // Capture reads the current scene on demand. A moving camera and scene
    // changes do not require rebuilding a preset list or serializing a draft.
    return !this.hasUpdated || !changes.size || [...changes.keys()].some(k => k !== 'settings' && k !== 'index')
  }
  protected override willUpdate(changes: PropertyValues<this>) {
    if (!this.draft) {
      const first = this.player?.tour ?? withKeptFollow(firstTour())
      this.source = this.draft = this.player ? structuredClone(first) : first
      if (this.player) {
        this.activeCue = this.player.position
        this.offset = this.player.elapsedHold
      }
      if (!this.preview) this.restoreDraft()
    }
    if (!this.timing || changes.has('draft')) {
      this.timing = tourTiming(this.draft)
      if (this.draft.intro) this.titleLook = this.draft.intro
      else if (changes.get('draft')?.cues !== this.draft.cues) this.titleLook = plainLook
    }
    const current = this.interval
    this.offset = limit(this.offset, 0, current.end - current.start)
    if (changes.has('player') || changes.has('touring')) {
      const active = this.player?.tour
      if (this.linked !== active) {
        this.linked = active
        this.linkedDraft = active && (this.draft === this.source || this.draft === this.linkedDraft)
          && sameTour(this.draft, active) ? this.draft : undefined
      }
    }
    // Pausing on a shot is how to get at it. Edit what is on screen.
    const player = this.linkedPlayer
    const live = player && this.timing.intervals[player.position]
    if (changes.has('paused')) {
      if (this.paused && !this.inspecting && !this.picked && !this.gesture && live) {
        this.activeCue = live.index
        this.offset = liveOffset(player, live)
      }
      this.picked = false
    }
    const next = this.interval.next
    if (this.toaster && (this.toaster.from !== this.active || next === undefined || this.toaster.to !== this.draft.cues[next]))
      this.toaster = undefined
  }
  override connectedCallback() {
    super.connectedCallback()
    // A closed window keeps its editor, so go on listening.
    if (!this.preview) {
      window.addEventListener('pagehide', this.keepDraft)
      document.addEventListener('cascade-before-update', this.keepDraft)
    }
  }
  /** An update reloads the page by itself. Leave unsaved work for the next editor. */
  private readonly keepDraft = (event?: Event) => {
    if (!this.draft) return
    try {
      const clean = this.draft === this.source || this.draft === this.saved
      const pendingJSON = this.pendingImport ? { text: this.json, clean } : undefined
      if (clean && !pendingJSON) sessionStorage.removeItem(draftKey)
      else {
        // A name may be blank while it is retyped, and no reader takes that.
        const entry = tourEntry({ ...this.draft, name: this.draft.name.trim() || 'Unsaved tour' })
        // An entry leaves out that the tour is someone else's, which lasts until it is saved.
        const { shared } = this.draft
        sessionStorage.setItem(draftKey, JSON.stringify({ ...entry, shared, pendingJSON }))
      }
    } catch {
      // An automatic update can still wait. A pagehide cannot be cancelled.
      event?.preventDefault()
    }
  }
  private restoreDraft() {
    try {
      const kept = sessionStorage.getItem(draftKey)
      if (!kept) return
      const { shared, pendingJSON, ...entry } = JSON.parse(kept)
      this.draft = { ...readTourEntry(entry), ...(shared && { shared: true }) }
      // It is not the tour the editor opened with, so Edit can open that one.
      this.source = undefined
      this.activeCue = this.offset = 0
      this.message = 'Restored your unsaved tour.'
      // Keep even incomplete text separate until the author chooses Import.
      if (typeof pendingJSON?.text === 'string') {
        this.json = pendingJSON.text
        this.pendingImport = true
        if (pendingJSON.clean === true) this.source = this.draft
        this.message = 'Import tour to use the edited JSON.'
      }
    } catch {
      // Start from the first tour.
    }
  }
  override disconnectedCallback() {
    this.fileRevision++
    this.toaster = undefined
    this.finish()
    super.disconnectedCallback()
  }

  open(tour: Tour) {
    if (this.source && sameTour(this.source, tour)) return
    this.replace(tour, true)
    this.linked = this.player?.tour
    this.linkedDraft = this.linked && sameTour(tour, this.linked) ? this.draft : undefined
    this.inspecting = false
    this.json = null
  }
  private state(): Revision {
    return { tour: this.draft, source: this.source, index: this.activeCue, offset: this.offset }
  }
  private restore(r: Revision) {
    this.source = r.source
    this.select(r)
    this.write(r.tour)
  }
  /** Call after the edit. Undo and Redo each return to the cue it was made on. */
  private remember(before: Revision) {
    if (this.past.length >= 40) this.past.shift()
    this.past.push({ before, after: this.state() })
    this.future.length = 0
  }
  private history(back: boolean) {
    this.finish()
    const step = (back ? this.past : this.future).pop()
    if (!step) return
    const destination = back ? this.future : this.past
    destination.push(step)
    this.restore(back ? step.before : step.after)
  }
  private begin() { this.gesture ??= this.state() }
  private finish(cancel = false) {
    const before = this.gesture
    if (!before) return
    delete this.gesture
    if (before.tour !== this.draft) {
      if (cancel) this.restore(before)
      else if (alike(before.tour, this.draft)) this.write(before.tour)
      else this.remember(before)
    }
    this.requestUpdate()
  }
  private press(e: PointerEvent) {
    // What was typed before this is done. A swipe may not take it back.
    this.release()
    const field = e.composedPath()[0]
    if (e.defaultPrevented || !isRange(field)) return
    // Leaving the last control ends a gesture. Do that before this one begins.
    field.focus({ preventScroll: true })
    this.sliding = true
    this.begin()
  }
  private release(cancel = false) {
    this.sliding = false
    this.finish(cancel)
  }
  private closeText() {
    this.json = null
    this.pendingImport = false
    this.message = ''
  }
  private write(tour: Tour) {
    this.draft = tour
    if (this.json !== null && !this.pendingImport) this.json = this.text(tour)
    this.message = this.pendingImport ? 'Import tour to use the edited JSON.' : ''
  }
  private text(tour: Tour) {
    return JSON.stringify(plainTour(tour), skipUnused, 2)
  }
  /** The draft as the player needs it. It stays someone else's until it is saved. */
  private checked() {
    const { draft: { shared }, linkedPlayer } = this
    // A linked player already owns this exact validated draft. Do not
    // serialize megabytes of settings on every seek within one edit.
    if (linkedPlayer && !!linkedPlayer.tour.shared === !!shared) return linkedPlayer.tour
    const tour = parseTour(JSON.stringify(this.draft))
    return shared ? { ...tour, shared } : tour
  }
  private updateDraft(patch: Partial<Tour>, place?: SelectCue) {
    this.revise({ ...this.draft, ...patch }, place)
  }
  private revise(tour: Tour, place?: SelectCue) {
    const before = this.state()
    this.write(tour)
    if (place) this.select(place)
    if (!this.gesture) this.remember(before)
  }
  /** Take a follow action, also from the list of tours. */
  follow({ loop, after }: Follow) {
    const tour = { ...this.draft, loop, after }
    // The one that is set already is no edit.
    if (!sameTour(tour, this.draft)) this.revise(tour)
  }
  // Retain the chosen style while toggling this draft. Off saves no lead-in.
  private titleLook = plainLook
  private toggleLeadIn() {
    const { draft } = this
    this.revise(withIntro(draft, draft.intro ? undefined : tourTitle(draft.name, this.titleLook)))
  }
  private introduce({ detail }: CustomEvent<Intro>) {
    const tour = withIntro(this.draft, detail)
    if (!sameTour(tour, this.draft)) this.revise(tour)
  }
  private replace(tour: Tour, opened = false) {
    this.finish()
    const before = this.draft && this.state()
    const draft = structuredClone(tour)
    this.source = opened ? draft : undefined
    this.pendingImport = false
    this.select({ index: 0, offset: 0 })
    this.write(draft)
    if (before) this.remember(before)
  }
  private select({ index, offset }: SelectCue) {
    this.inspecting = true
    this.activeCue = index
    this.offset = offset
  }
  private get linkedPlayer() {
    return this.player?.tour === this.linked && this.draft === this.linkedDraft ? this.player : undefined
  }
  private get transport(): Transport | undefined {
    if (!this.linkedPlayer || this.linkedPlayer.ended || this.cued) return undefined
    if (this.playing && !this.paused) return 'pause'
    return this.inspecting ? undefined : 'resume'
  }
  private get interval() {
    const interval = this.timing.intervals[this.activeCue]
    if (!interval) throw Error('Select a scene on the timeline.')
    return interval
  }
  private get active() {
    const current = this.draft.cues[this.activeCue]
    if (!current) throw Error('Select a scene in the tour.')
    return current
  }
  private edit(patch: Partial<Cue>) {
    const cue = this.active
    if (Object.entries(patch).every(([key, value]) => alike(value, cue[key as keyof Cue]))) return
    const next = { ...cue, ...patch }
    if (!next.shot) delete next.shot
    if (next.mode !== 'Video transition') delete next.video
    next.hold = Math.max(minHold(next), next.hold)
    // A marker in the exit stays in the exit.
    const place = next.hold !== cue.hold && this.offset && this.offset >= cue.hold
      ? { index: this.activeCue, offset: this.offset + next.hold - cue.hold } : undefined
    const cues = [...this.draft.cues]
    cues[this.activeCue] = next
    this.updateDraft({ cues }, place)
  }
  focusIntro() {
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLElement>('tour-intro')?.focus({ preventScroll: true }))
  }
  focusScene() {
    void this.updateComplete.then(() => this.renderRoot.querySelector<HTMLButtonElement>('.scene-name')?.focus({ preventScroll: true }))
  }
  chooseScene(index: number, name: string) {
    const cue = this.draft.cues[index]
    if (!cue || sceneIndex(name) < 0) return
    const place = { index, offset: 0 }
    if (cue.scene === name) this.select(place)
    else {
      const cues = [...this.draft.cues]
      const { settings, ...rest } = cue
      cues[index] = { ...rest, scene: name }
      this.updateDraft({ cues }, place)
    }
    this.focusScene()
  }
  private move(from: number, to?: number) {
    const cues = [...this.draft.cues]
    if (!cues[from] || (to === undefined ? cues.length === 1 : !cues[to] || from === to)) return
    const [cue] = cues.splice(from, 1)
    if (to !== undefined && cue) cues.splice(to, 0, cue)
    this.updateDraft({ cues }, { index: to ?? Math.min(cues.length - 1, from), offset: 0 })
  }
  private currentScene() {
    const scene = presets[this.index]
    if (!scene) throw Error('Choose a scene to add.')
    return cue(scene.name)
  }
  private add(capture = false) {
    const item = this.currentScene()
    item.keepVolume = !capture
    // Each stop starts its oscillators anew. After weeks the clock would be too far on to save.
    if (capture && this.settings) item.settings = structuredClone({ ...this.settings, lfoClock: initialClock })
    this.updateDraft({ cues: [...this.draft.cues, item] }, { index: this.draft.cues.length, offset: 0 })
  }
  private readonly previewAt = (marker?: SelectCue) => {
    this.scrub?.(marker && { tour: this.draft, ...marker }, this.monitor.value)
  }
  private run = (mode: Run | 'save', marker?: SelectCue & { dragged?: boolean }) => {
    try {
      const transport = this.transport
      if (mode === 'play-tour' && !marker && transport) {
        this.picked = transport === 'pause' && this.inspecting
        this.inspecting = false
        emit(this, 'tour-playback', transport)
        return
      }
      if (marker) {
        const interval = this.timing.intervals[marker.index]
        if (!interval || !Number.isFinite(marker.offset)) throw Error('Select a time in this tour.')
        this.select({ index: interval.index, offset: limit(marker.offset, 0, interval.end - interval.start) })
      }
      const tour = this.checked()
      if (mode !== 'save') {
        // Nothing is left to play at the very end, where a trim of the last scene leaves the marker.
        const { next, start, end } = this.interval
        if (mode === 'play-tour' && !marker && next === undefined && this.offset >= end - start)
          this.select({ index: 0, offset: 0 })
        this.linked = tour
        this.linkedDraft = this.draft
        if (mode === 'present-tour') emit(this, mode, tour)
        else {
          this.inspecting = false
          const paused = marker?.dragged && (this.paused || !this.player || this.player.held)
          emit<PlayTourAt>(this, 'play-tour-at', {
            tour, index: this.activeCue, offset: this.offset, ...(paused ? { paused: true } : {}),
          })
        }
        return
      }
      localStorage.setItem(storageKey, saveTour(localStorage.getItem(storageKey), tour))
      delete this.draft.shared
      // From here on, changes count from what was saved, also after Undo.
      const { source } = this
      this.source = this.saved = this.draft
      if (source) for (const { before, after } of [...this.past, ...this.future])
        for (const revision of [before, after]) if (revision.source === source) revision.source = this.draft
      emit(this, 'tour-saved', tour)
      this.message = this.pendingImport ? `Saved “${tour.name}” without the edited JSON. Import tour to use it.`
        : `Saved “${tour.name}” in this browser.`
    } catch (error) {
      this.message = reason(error)
    }
  }
  private async read(file: File) {
    const revision = ++this.fileRevision
    const { draft, json } = this
    const current = () => this.isConnected && this.fileRevision === revision && draft === this.draft && json === this.json
    try {
      const text = await readJSON(file)
      if (!current()) return
      const tour = parseTour(text)
      this.replace({ ...tour, shared: true })
      this.message = 'Opened “' + tour.name + '”. Save keeps it in this browser.'
    } catch (error) {
      if (current()) this.message = 'Could not open tour. ' + reason(error)
    }
  }
  private transfer() {
    return html`<div class="import">
      ${!this.pendingImport && this.draft.cues.some(cue => cue.video)
        ? html`<span>Opening this tour requires a version of WaterfallSim with Video transition.</span>`
        : nothing}
      <textarea aria-label="Tour JSON" rows="9" spellcheck="false" .value=${this.json}
        @input=${(e: Event) => {
          this.pendingImport = true
          this.message = 'Import tour to use the edited JSON.'
          this.json = (e.currentTarget as HTMLTextAreaElement).value
        }}></textarea>
      <div class="transfer">
        ${jsonFiles({ kind: 'tour', text: () => this.json ?? '', read: file => this.read(file) })}
        <button @click=${async () => {
          try {
            beginCopy()
            await navigator.clipboard.writeText(this.json ?? '')
            this.message = 'Copied tour.'
          } catch {
            this.renderRoot.querySelector('textarea')?.select()
            this.message = 'Use the copy shortcut to copy the selected text.'
          }
        }}>Copy JSON</button>
        <button @click=${() => {
          try {
            // Text left as it was is still the same tour.
            if (this.pendingImport) this.replace(parseTour(this.json ?? ''))
            this.closeText()
          } catch (e) { this.message = reason(e) }
        }}>Import tour</button>
      </div>
    </div>`
  }
  private hold() {
    const { hold } = this.active
    const min = minHold(this.active)
    return html`<label class="hold">Hold · s<input type="number" aria-label=${`Hold seconds ${this.activeCue + 1}`}
        min=${min} max="180" step=".01" .value=${String(hold)}
        @change=${(e: Event) => {
          const input = e.currentTarget as HTMLInputElement
          const value = Number.isFinite(input.valueAsNumber) ? limit(input.valueAsNumber, min, 180) : hold
          input.value = String(value)
          if (value !== hold) this.edit({ hold: value })
        }}></label>`
  }
  private placement() {
    const i = this.activeCue
    const index = i + 1
    const { cues } = this.draft
    const item = this.active
    return html`<div class="placement">
      <div class="step">
        <button aria-label="Previous scene" ?disabled=${!i} @click=${() => this.select({ index:i - 1, offset:0 })}>${icon('left',16)}</button>
        <b>${index} / ${cues.length}</b>
        <button aria-label="Next scene" ?disabled=${!cues[index]} @click=${() => this.select({ index, offset:0 })}>${icon('right',16)}</button>
      </div>
      <button class="scene-name" aria-label=${`Scene ${index}`} aria-haspopup="dialog"
        aria-description=${`${item.scene}. Choose a scene in the Scene Browser.`}
        data-tip=${`Choose a scene for cue ${index} · ${item.scene}`}
        @click=${() => emit(this, 'choose-tour-scene', {index: i, scene: item.scene})}>
        <span>${item.scene}</span>${icon('down', 15)}
      </button>
      <div class="arrange">
        <button aria-label=${`Move cue ${index} earlier`} ?disabled=${!i} @click=${() => this.move(i, i - 1)}>${icon('left',14)}Earlier</button>
        <button aria-label=${`Move cue ${index} later`} ?disabled=${!cues[index]} @click=${() => this.move(i, i + 1)}>Later${icon('right',14)}</button>
        <button aria-label=${`Remove cue ${index}`} ?disabled=${cues.length === 1} @click=${() => this.move(i)}>Remove</button>
      </div>
      <div class="append">
        <button @click=${() => this.add()}>+ Scene</button>
        <button ?disabled=${!this.settings} @click=${() => this.add(true)}>+ Current settings</button>
      </div>
    </div>`
  }
  private fadeTime(key: 'fadeIn' | 'fadeOut') {
    const seconds = this.draft[key] ?? 0
    const disabled = key === 'fadeOut' && (this.draft.loop || !!this.draft.after)
    const label = key === 'fadeIn' ? 'Fade from black' : 'Fade to black'
    return html`<label class="level edge-fade" data-tip=${disabled
      ? 'Set Follow to Stop to end on black.'
      : 'Picture only, during this hold. Zero turns it off. Short holds shorten the fade.'}>
      ${label} · s<input aria-label=${label + ' seconds'} type="number" min="0" max="10" step=".01"
        ?disabled=${disabled} .value=${String(seconds)} @change=${(e: Event) => {
          const field = e.currentTarget as HTMLInputElement
          const value = Number.isFinite(field.valueAsNumber) ? limit(field.valueAsNumber, 0, 10) : 0
          field.value = String(value)
          if (value === seconds || disabled) return
          const tour = { ...this.draft }
          if (value) tour[key] = value
          else delete tour[key]
          this.revise(tour)
        }}/></label>`
  }
  private readonly picker = createRef<HTMLDialogElement>()
  private async chooseMorph() {
    if (!this.active.mode.endsWith('morph')) this.edit({ mode: 'Soft morph' })
    await this.updateComplete
    const panel = this.renderRoot.querySelector<HTMLElement>('.shape')
    if (panel) {
      panel.tabIndex = -1
      focusWindow(panel)
      panel.scrollIntoView({ block: 'nearest' })
    }
  }
  private async chooseVideo(opener: HTMLElement) {
    const next = this.interval.next
    const to = next === undefined ? undefined : this.draft.cues[next]
    if (!to || this.toaster || this.preview) return
    this.toaster = { from: this.active, to, opener }
    await this.updateComplete
    const dialog = this.picker.value
    if (dialog?.isConnected && !dialog.open) dialog.showModal()
  }
  private closeToaster() {
    const opener = this.toaster?.opener
    this.picker.value?.close()
    this.toaster = undefined
    if (opener?.isConnected) {
      focusWindow(opener)
      opener.scrollIntoView({ block: 'nearest' })
    }
  }
  // TourScrub keeps the two scenes resident by cue identity. Replacing
  // the outgoing cue on every pointer move would reset the transition.
  private videoDrag?: { draft: Tour, tour: Tour, index: number }
  private readonly previewVideo: PreviewVideo = (sample, wait) => {
    if (!sample) {
      delete this.videoDrag
      return this.scrub?.()
    }
    const { video, position, screen } = sample
    const { index, cue } = this.interval
    const { out, in: arrival } = cue
    if (!this.toaster || !(out + arrival)) return
    const elapsed = !out || !arrival ? position * (out + arrival)
      : position < .5 ? position * 2 * out : out + (position * 2 - 1) * arrival
    let drag = this.videoDrag
    if (drag?.draft !== this.draft || drag.index !== index || !alike(drag.tour.cues[index]?.video, video)) {
      const cues = [...this.draft.cues]
      cues[index] = { ...cue, mode: 'Video transition', video }
      drag = { draft: this.draft, tour: { ...this.draft, cues }, index }
      this.videoDrag = drag
    }
    return this.scrub?.({ tour: drag.tour, index, offset: cue.hold + elapsed }, screen, wait)
  }
  private videoPicker() {
    const desk = this.toaster
    if (!desk) return nothing
    const { from, to } = desk
    const { index, next } = this.interval
    return html`<dialog ${ref(this.picker)} aria-label="TOASTER transition"
      @keydown=${(event: KeyboardEvent) => event.stopPropagation()}
      @cancel=${this.closeToaster}>
      <video-transition .recipe=${from.video} .live=${this.liveSwitch}
        .label=${`${from.scene} → ${to.scene}`} .action=${`Apply to cue ${index + 1}`}
        .previewTiming=${from} .previewVideo=${this.previewVideo}
        @close-toaster=${this.closeToaster}
        @video-change=${({ detail }: CustomEvent<VideoTransition>) => {
          if (next === undefined || this.active !== from || this.interval.next !== next || this.draft.cues[next] !== to) return
          this.closeToaster()
          this.finish()
          this.edit({ mode: 'Video transition', video: { ...detail } })
        }}></video-transition>
    </dialog>`
  }
  private inspector() {
    const { cues } = this.draft
    const { cue: item, index:i, start, exit, duration, next } = this.interval
    const join = item.in + item.out
    const after = next === undefined ? undefined : cues[next]
    const fade = item.mode === 'Fade' ? {...transitionDefaults, ...item} : undefined
    const showExit = duration > 0 && this.offset >= item.hold
    const entering = showExit && (item.mode === 'Cut' || this.offset - item.hold >= item.out)
    const frame = entering && after ? after : item
    const black = tourBlackout(this.draft, i, this.offset)
    const title = black ? (this.offset < (this.interval.fades?.start ?? 0) ? 'Fade from black' : 'Fade to black')
      : frame.settings ? 'Custom · Base scene' : showExit ? (entering ? 'Arriving' : 'Leaving') : 'Scene'
    const tint = black ? 'black' : fade ? `rgb(${fadeChannels(fade).map(v => Math.round(v * 255)).join(' ')})` : ''
    const phase = entering ? (this.offset - item.hold - item.out) / item.in : (this.offset - item.hold) / item.out
    const opacity = black ? 1 - black : fade && showExit && Number.isFinite(phase) ? fadeVisibility(fade, entering, phase) : 1
    const balance = item.mode !== 'Cut' && after && join > 0
    return html`<div class="cue" ?data-video=${!!item.video}>
      ${this.preview ? nothing : html`<canvas ${ref(this.monitor)} hidden aria-hidden="true" class="monitor"></canvas>`}
      <section class="shot">
        <shot-controls .cue=${i} .move=${item.shot} .hold=${item.hold}
          @edit-shot=${({detail}: CustomEvent<ShotMove | null>) => {
            if (detail) this.edit({ shot: detail })
            else {
              const { shot, ...rest } = item
              this.updateDraft({ cues: cues.map((c,j) => i === j ? rest : c) })
            }
          }}>
          <div class="still" data-tip="Timing preview from the base scene. Play the tour for custom settings, motion and effects." style=${`background-color:${tint}`}>
            ${this.preview ? nothing : html`<scene-thumb priority .index=${sceneIndex(frame.scene)}
              style=${`opacity:${opacity}`}></scene-thumb>`}
            <span>${title} · ${frame.scene}</span>
            <strong>${timecode(showExit ? exit : start)} — ${timecode(showExit ? exit + duration : exit)}</strong>
          </div>
        </shot-controls>
      </section>
      <section class="timing" ?data-selected=${showExit}>
        <h3>Timing <span>${timecode(start)} – ${timecode(exit + duration)}</span></h3>
        <transition-fields .video=${!!after} @choose-video=${(e: CustomEvent<HTMLSelectElement>) => this.chooseVideo(e.detail)} .cue=${i + 1} .options=${item} .label=${`Transition ${i + 1}`}
          .heading=${after ? 'To ' + after.scene : 'Exit off · Last scene'}
          @transition-change=${(e: CustomEvent<Partial<SlideOptions>>) => this.edit(e.detail)}>${this.hold()}</transition-fields>
        ${after ? html`<transition-tools dialog
          .active=${item.video ? 'video' : item.mode.endsWith('morph') ? 'morph' : undefined}
          .open=${this.toaster ? 'video' : item.mode.endsWith('morph') ? 'morph' : undefined}
          @choose-video=${(e: CustomEvent<HTMLButtonElement>) => this.chooseVideo(e.detail)}
          @choose-morph=${this.chooseMorph}></transition-tools>` : nothing}
        ${balance ? html`<label class="balance" style=${`--at:${100 * item.out / join}%`}>
          <span>Balance <b>${hundredths(join)} s</b></span>
          <div class="handoff">
          ${fade ? fadeCurve(fade, item.out / join) : nothing}
          <input type="range" min="0" max=${join} step=".01" .value=${String(item.out)}
            aria-label="Transition balance" ?disabled=${join === 20}
            aria-valuetext=${`${hundredths(item.out)} seconds out, ${hundredths(item.in)} seconds in`}
            aria-description="Move the handoff without changing the transition length."
            @input=${(e: Event) => {
              const el = e.currentTarget as HTMLInputElement
              const split = splitJoin(item, el.valueAsNumber)
              el.valueAsNumber = split.out
              this.edit(split)
              this.offset = item.hold + split.out
            }}/>
          </div>
        </label>` : nothing}
        <label class="level">Master volume
          <select aria-label=${`Master volume on cue ${i+1}`}
            aria-description="Keep the listener’s current volume or use the scene level. Channel balances always follow the scene."
            @change=${(e: Event) => this.edit({ keepVolume: (e.currentTarget as HTMLSelectElement).value === 'keep' })}>
            <option value="keep" .selected=${!!item.keepVolume}>Keep current volume</option>
            <option value="scene" .selected=${!item.keepVolume}>Use scene volume</option>
          </select>
        </label>
        <label class="wait">
          <input type="checkbox" aria-label=${`Wait for presenter on cue ${i+1}`} .checked=${!!item.wait}
            @change=${() => this.edit({ wait: !item.wait })}/>Wait for presenter
        </label>
        ${i === 0 ? this.fadeTime('fadeIn') : nothing}
        ${i === cues.length - 1 ? this.fadeTime('fadeOut') : nothing}
        <cue-rhythm .options=${item} @edit-window=${(e: CustomEvent<number>) => this.edit({accentWindow:e.detail})}></cue-rhythm>
      </section>
      ${item.video ? nothing : html`<section class="shape">
        <morph-controls tour expanded .options=${item} ?off=${!after}
          .elapsed=${after ? this.offset - item.hold : undefined}
          @scrub-morph=${(e: CustomEvent<number>) => this.select({index: i, offset: item.hold + e.detail})}
          @shape-change=${(e: CustomEvent<Partial<TransitionShape>>) => this.edit(e.detail)}></morph-controls>
      </section>`}
    </div>`
  }
  private key(e: KeyboardEvent) {
    const field = e.composedPath()[0]
    if (e.key === 'Enter' && field instanceof HTMLInputElement && field.type === 'number') {
      field.blur()
      field.focus({ preventScroll: true })
    }
    if (e.key === 'Escape') {
      if (this.gesture) {
        this.finish(true)
        // The slider is still held. What it does next is one more step.
        if (this.sliding) this.begin()
      } else if (this.json !== null) this.closeText()
      else return
      e.preventDefault()
      e.stopPropagation()
      return
    }
    const text = field instanceof HTMLTextAreaElement ||
      (field instanceof HTMLInputElement && field.type !== 'range' && field.type !== 'checkbox')
    if (e.metaKey || e.ctrlKey) {
      if (!text && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        this.history(!e.shiftKey)
      }
    } else if (isRange(field) && /^(Arrow|Page|Home|End)/.test(e.key)) this.begin() // Until the key is up, a held arrow is one step.
    // Focused editor controls own arrows and shortcuts. A cursor operation
    // must never skip a live scene or start the simulator.
    e.stopPropagation()
  }
  protected override render() {
    const { draft } = this
    const count = draft.cues.length
    return html`<div class="desk" tabindex="-1" @keydown=${this.key}
      @keyup=${(e: KeyboardEvent) => { if (!this.sliding && isRange(e.composedPath()[0])) this.finish() }}
      @pointerdown=${this.press}
      @pointerup=${() => this.release()} @pointercancel=${() => this.release(true)}
      @focusout=${() => this.release()}>
      <header>
        <div class="tour-title">
          <input type="text" class="name" aria-label="Tour name" .value=${draft.name}
            @input=${(e: Event) => {
              this.begin()
              this.revise(renameTour(draft, (e.currentTarget as HTMLInputElement).value))
            }}/>
          <button type="button" class="lead-in" aria-label="Lead-in" aria-pressed=${!!draft.intro}
            data-tip="Show the tour name once when the tour starts." @click=${this.toggleLeadIn}>
            Lead-in <span class="lead-in-state" aria-hidden="true">${draft.intro ? 'On' : 'Off'}</span>
          </button>
        </div>
        <div class="file">
          <button @click=${() => this.replace({ name:newName(), loop:true, cues:[{...this.currentScene(),keepVolume:true}] })}>New</button>
          <button @click=${() => this.run('save')} data-tip="Save by name in this browser. Replaces a saved tour of the same name.">Save</button>
          <button aria-expanded=${this.json !== null}
            @click=${() => {
              if (this.json === null) this.json = this.text(draft)
              else this.closeText()
            }}>JSON</button>
          <button aria-label="Undo tour edit" ?disabled=${!this.past.length && !this.gesture} @click=${() => this.history(true)}>↶</button>
          <button aria-label="Redo tour edit" ?disabled=${!this.future.length} @click=${() => this.history(false)}>↷</button>
        </div>
        ${tourActions(draft, this.run, this.transport)}
      </header>
      <div class="meta">
        <div class="tour-status" role="status">${this.message ||
          `${count} ${count === 1 ? 'scene' : 'scenes'}${draft === this.saved ? ' · Saved' : draft !== this.source ? ' · Unsaved' : ''}`}</div>
        <label class="wait" data-tip="Show the faders on play. Adjust one to take control for this cue.">
          <input type="checkbox" .checked=${!!draft.openMacros}
            @change=${() => this.updateDraft({ openMacros: !draft.openMacros })}/>Open Macros on play
        </label>
      </div>
      <div class="ends">
        ${draft.intro ? html`<tour-intro .intro=${draft.intro} @intro-change=${this.introduce}></tour-intro>` : nothing}
        <follow-action class=${draft.after ? 'long' : ''} .tour=${draft} @follow-change=${({ detail }: CustomEvent<Follow>) => this.follow(detail)}></follow-action>
      </div>
      ${cache(this.json === null ? html`
        <tour-sequence .previewAt=${this.previewAt} .timing=${this.timing} .active=${this.activeCue} .offset=${this.offset}
          .preview=${this.preview} .playing=${this.playing && !this.paused}
          .player=${this.linkedPlayer} .inspecting=${this.inspecting}
          @play-cue=${({detail}: CustomEvent<SelectCue>) => this.run('play-tour', detail)}
          @edit-cue=${({detail}: CustomEvent<SelectCue>) => this.select(detail)}
          @edit-video=${async ({detail}: CustomEvent<HTMLElement>) => {
            // Let selection retire the previous cue's draft first.
            const cue = this.active
            await this.updateComplete
            if (this.active === cue && !this.toaster && detail.isConnected) this.chooseVideo(detail)
          }}
          @move-cue=${({detail}: CustomEvent<MoveCue>) => {
            this.select({index:detail.from, offset:0})
            this.move(detail.from, detail.to)
          }}
          @begin-trim=${({detail}: CustomEvent<number>) => {
            this.select({index:detail, offset:0})
            this.begin()
          }}
          @trim-cue=${({detail}: CustomEvent<number>) => {
            this.edit({hold:detail})
            this.offset = detail
          }}
          @end-trim=${({detail}: CustomEvent<boolean>) => this.finish(detail)}>
        </tour-sequence>
        ${this.placement()}
        ${this.inspector()}
      ` : this.transfer())}
    </div>
    ${this.videoPicker()}`
  }
}
customElements.define('tour-editor', TourEditor)
