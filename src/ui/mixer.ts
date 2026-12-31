import { resetChannels, stripReturn } from '@waterfallsim/studio/scene/strip-reset'
import { opposite, type Crossfader, type Side } from '@waterfallsim/studio/scene/crossfader'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { sourceIcon } from '@waterfallsim/studio/ui/app-activity'
import { brand } from '@waterfallsim/studio/app/brand'
import { html, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { cache } from 'lit/directives/cache.js'
import { repeat } from 'lit/directives/repeat.js'
import { anySolo, clearSwitches, mixKey, mixerBuses, noSignal, type Bus, type MeterReader } from '@waterfallsim/studio/scene/mixer'
import { tapeReturns } from '@waterfallsim/studio/scene/tape-design'
import { isReturn, trackName, type ChannelId, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { controls, presets, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import { emit } from '@waterfallsim/studio/ui/events'
import { firstTrack } from '@waterfallsim/studio/ui/channel-controls'
import type { Field } from '@waterfallsim/studio/ui/fields'
import { PinController } from '@waterfallsim/studio/ui/pins'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import { effectNames } from '@waterfallsim/studio/ui/rack-add'
import type { Landing } from '@waterfallsim/studio/ui/reveal'
import { revealEffect } from '@waterfallsim/studio/ui/reveal-effect'
import { spotlight } from '@waterfallsim/studio/ui/setting-spotlight'
import { mixerAddress, type Editor } from '@waterfallsim/studio/ui/mixer-address'
import { EffectRack } from '@waterfallsim/studio/ui/effect-rack'
import { AudioPanel } from '@waterfallsim/studio/ui/audio-panel'
import { rackOrder } from '@waterfallsim/studio/scene/rack-edit'
import { isOutputStage, outputStages } from '@waterfallsim/studio/scene/master-output'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { canUndoMix, mixerUndo, type MixerUndo } from '@waterfallsim/studio/ui/mixer-undo'
import '@waterfallsim/studio/ui/audio'
import '@waterfallsim/studio/ui/preset-picker'
import '@waterfallsim/studio/ui/master-compressor'
import '@waterfallsim/studio/ui/tape'
import '@waterfallsim/studio/ui/equalizer'
import '@waterfallsim/studio/ui/reverb-device'
import '@waterfallsim/studio/ui/echo-device'
import '@waterfallsim/studio/ui/converter-device'
import '@waterfallsim/studio/ui/stereoizer-device'
import '@waterfallsim/studio/ui/limiter-device'
import '@waterfallsim/studio/ui/haptic-strip'
import '@waterfallsim/studio/ui/haptic-chain'
import { copyParkedLevels, levelUndo } from '@waterfallsim/studio/scene/arrival'
import { MixStrip, type AudioStripLabel } from '@waterfallsim/studio/ui/mix-strip'
import '@waterfallsim/studio/ui/rack-device'
import '@waterfallsim/studio/ui/device-power'
import rackStyles from './styles/app-rack.css'
import mixerSkin from './styles/mixer.css'

// Only fixed rows use this table. Inserts get their names from the rack.
const titles = { Source:'Source', ReturnReverb:'Reverb', Echo:'Echo', Stereoizer:'Stereoizer', Limiter:'Limiter' }
const maker = html`<div class="maker" aria-hidden="true">
  <div class="plate"><svg viewBox="0 0 42 26" width="40" height="25" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round">
      <path d="M2 4h18q6 0 6 6v7M7 8h10q5 0 5 6v5M12 12h3q3 0 3 5M30 6v12M34 3v12M4 22q4-4 8 0t8 0 8 0 8 0"/>
    </svg><i>${brand.company}</i></div>
</div>`
const sourceIds = mixerBuses.map(({ id }) => id)
const sourceIndex = new Map(sourceIds.map((id, i) => [id, i]))
const sourceHint = 'Active shows sources above zero and keeps any you select, edit or turn off until you close the mixer. All shows every source.'

/** A host can show the inserts of a strip its own way, with its own picker and
 * windows. Without one the mixer shows its own rack. */
export interface StripRack {
  /** Additional processors to remove with the strip's own inserts. */
  reset?(track: TrackId): Partial<Settings>
  /** The inserts of this strip, in place of the rack and of Add effect. */
  render(track: TrackId): TemplateResult
  /** Bring a setting of one insert into view. Offer the insert if it is missing. */
  reveal(track: TrackId, effect: RackEffect, field: Field): Promise<Landing>
}

/** The patch as the host applied it, with its equal copies in place of the originals. */
const accepted = (patch: Partial<Settings>, now: Settings): Partial<Settings> =>
  Object.fromEntries(Object.entries(patch).map(([key, value]) => {
    const applied = now[key as keyof Settings]
    return [key, value && typeof value === 'object' && JSON.stringify(value) === JSON.stringify(applied) ? applied : value]
  }))

/** A reset names everything its strip owns, so it can return after later edits.
 * Clearing the sends to a return is one too. */
interface StripUndo {
  id: ChannelId
  owner: unknown
  /** A send can outlive the return it was meant for. */
  returns?: ReadonlyMap<TrackId, unknown>
  /** Missing when the reset found nothing to change in the settings. */
  settings?: { before: Settings; after: Settings; patch: Partial<Settings>; levels: MixerUndo['levels'] }
  /** The part that only the host can take back. */
  host?: (() => void) | undefined
}

/** A strip whose routing and tools belong to the host. */
export type PatchedStrip = AudioStripLabel & {
  io?: () => TemplateResult | typeof nothing
  routing?: () => TemplateResult | typeof nothing
  dryStart?: boolean
  /** Close every send to this return, and hand back how to undo that. Missing while none is open. */
  clearSends?: () => () => void
  /** Reset what this strip has beyond its settings, and hand back how to undo that. */
  reset?: () => (() => void) | undefined
}

/** Only the selected rack is mounted. Changing the view must not
 * change signal routing, source power or any device setting. */
export class SoundMixer extends AudioPanel {
  declare routedSources?: readonly Bus[]
  declare channelNames?: readonly string[]
  /** Patched audio desks supply their own input labels and no native generators. */
  declare trackActions?: (selected: TrackId) => TemplateResult
  declare audioStrips?: ReadonlyMap<Bus, PatchedStrip>
  /** The returns of a patched desk by channel, in order. Without it there are A and B.
   * An empty map hides them all. Their sound does not depend on it. */
  declare returnStrips?: ReadonlyMap<TrackId, PatchedStrip>
  private stripInfo(id: TrackId) {
    return this.returnStrips?.get(id) ?? (id === 'Master' || isReturn(id) ? undefined : this.audioStrips?.get(id))
  }
  /** Is there still a strip for this channel? */
  private present(id: TrackId) {
    return id === 'Master' || !!this.stripInfo(id) || (isReturn(id) && !this.returnStrips)
  }
  /** Tells one owner of a strip from the next on a desk that adds and removes tracks.
   * Undo then keeps a strip reset until another track or song takes the strip. */
  declare stripOwner?: (id: TrackId) => unknown
  private get fed() {
    return this.audioStrips && [...this.audioStrips].flatMap(([id, info]) => info.input ? id : [])
  }
  /** Another word for Master, on a desk that has one. */
  declare mainName?: string | undefined
  private channelName(id: TrackId) {
    return this.stripInfo(id)?.name ?? (id === 'Master' ? this.mainName : undefined) ?? trackName(id)
  }
  /** What a heading calls the strip. Its controls keep the name they were found by. */
  private stripTitle(id: TrackId) {
    return this.stripInfo(id)?.title ?? this.channelName(id)
  }
  declare stripRack?: StripRack
  /** The embedding host owns playback and its controls. */
  declare externalTransport?: boolean
  /** Set false for a host without a haptic output, independently of its routing labels. */
  declare haptics?: boolean
  static override properties = {
    deck: { attribute: false }, mix: { attribute: false }, side: {}, otherSettings: { attribute: false },
    reader: { attribute: false }, audioState: {}, paused: { type: Boolean },
    sampleRate: { type: Number }, watchVideo: { attribute: false }, rig: { attribute: false },
    scene: {attribute:false}, base:{attribute:false},
    haptics: { attribute: false }, haptic: { state: true }, showAll: { state: true },
    preview: { type: Boolean },
    channelNames: {attribute: false}, mainName: {attribute: false}, audioStrips: {attribute: false}, returnStrips: {attribute: false}, trackActions: {attribute: false}, stripRack: {attribute: false}, routedSources: {attribute: false}, externalTransport: {type: Boolean},
    short: {type: Boolean, reflect: true}, track: {state:true}, mapping:{state:true}, restore:{state:true}, resets:{state:true},
  }
  static override styles = [...super.styles, mixerSkin, rackStyles]
  declare mix?: Crossfader
  declare side?: Side
  declare otherSettings?: Settings
  declare reader?: MeterReader
  declare audioState?: FallsAudio['state']
  declare paused?: boolean
  declare sampleRate?: number
  declare watchVideo?: VideoFeed
  declare rig?: CameraRig
  declare scene?: object
  declare private haptic: boolean
  declare showAll: boolean
  /** The picture in the Apps menu: the desk alone, without the signal chain. */
  declare preview?: boolean
  declare private track: TrackId
  declare private mapping: Parameter
  declare private restore: MixerUndo | undefined
  declare private resets: StripUndo[]
  private pendingUndo: { base: Settings; patch: Partial<Settings>; levels: MixerUndo['levels']; reset?: StripUndo | undefined } | undefined
  private undoVisit: object | undefined
  private readonly effects = new EffectRack(this, id => this.stripInfo(id))
  declare private short?: boolean
  // Separate reader identities reset the channel meters' peak holds on a flip.
  private readonly bankReaders: Record<Side, MeterReader> = {
    A: (id, stage) => this.mix ? this.audio?.deckLevels(this.mix, 'A', false, id, stage) ?? noSignal : noSignal,
    B: (id, stage) => this.mix ? this.audio?.deckLevels(this.mix, 'B', false, id, stage) ?? noSignal : noSignal,
  }
  private readonly otherReader: MeterReader = (id, stage) =>
    this.mix && this.side ? this.audio?.deckLevels(this.mix, opposite(this.side), true, id, stage) ?? noSignal : noSignal
  private get channelReader() {
    return this.side && this.reader ? this.bankReaders[this.side] : this.reader
  }
  private bankName(side: Side) {
    const index = this.mix?.slot(side).index
    return side + ' · ' + (index === undefined ? '' : presets[index]?.name ?? 'Scene')
  }
  private turn: Animation | undefined
  private cancelTurn() {
    const turn = this.turn
    this.turn = undefined
    turn?.cancel()
  }
  private flip(side: Side, track = this.track) {
    const { mix } = this
    this.cancelTurn()
    if (!mix || !this.isConnected) return
    const target = mix.slot(side)
    const select = () => {
      if (track !== this.track) void this.show(track)
      emit(this, 'edit-mix-side', side)
    }
    // Even the highlighted bank is a choice: pin it before the picture
    // crosses over, or undo a pending flip without animating another one.
    if (this.side === side) return select()
    const panel = this.renderRoot.querySelector('.console')
    if (!panel || matchMedia('(prefers-reduced-motion: reduce)').matches) return select()
    // The selected bank changes edge-on. Never mirror text or build a
    // second copy of the rack, its analysers or the audio graph.
    const angle = side === 'B' ? 88 : -88
    const tilt = (degrees: number) => ({ transform: `perspective(1200px) rotateX(${degrees}deg)` })
    const turn = panel.animate([tilt(0), tilt(angle)], {duration: 120, easing: 'ease-in'})
    this.turn = turn
    turn.onfinish = () => {
      if (this.turn !== turn || !this.isConnected || this.mix !== mix || mix.slot(side) !== target) return
      this.turn = panel.animate([tilt(-angle), tilt(0)], {duration: 120, easing: 'ease-out'})
      select()
    }
  }
  private width = 0
  private readonly folded = new Set<string>()
  private readonly scrollByTrack = new Map<TrackId,number>()
  private selectionId=0
  private chooseInitial = true
  private holdReturn = false
  private readonly activeSources = new Set<Bus>()
  private readonly bankSize = new ResizeObserver(entries => {
    const entry = entries.find(entry => entry.target === this)
    if (entry && this.width !== entry.contentRect.width) {
      this.width = entry.contentRect.width
      this.revealStrip()
    }
    // The painted console is opaque even when the rest of the rack is glass.
    const bank = this.renderRoot.querySelector<HTMLElement>('.console')
    if (bank && this.audioStrips) this.levelRows(bank)
    if (bank) emit(this, 'opaque-area', bank.getBoundingClientRect())
  })

  // A scroll bar under the numbered strips lifts their faders. Its height
  // depends on the browser and is zero while every strip fits.
  private levelRows(bank: HTMLElement) {
    const bars = [...bank.querySelectorAll<HTMLElement>('.channels, .generators')].map(row => row.offsetHeight - row.clientHeight)
    bank.style.setProperty('--scroll-bar', Math.max(0, ...bars) + 'px')
  }

  private observeBank() {
    this.bankSize.observe(this)
    for (const part of this.renderRoot.querySelectorAll('header, .console')) this.bankSize.observe(part)
  }

  protected override firstUpdated() {
    this.observeBank()
  }

  constructor(){
    super()
    this.showAll=false
    this.mapping='audioLevel'
    this.resets=[]
    new PinController(this)
  }

  override connectedCallback(){
    super.connectedCallback()
    emit(this,'get-audio',(audio:FallsAudio)=>{this.audio=audio})
    this.addEventListener('tune',this.beforeEdit)
    if (this.hasUpdated) {
      this.activeSources.clear()
      this.chooseInitial = true
      this.showAll = false
      this.observeBank()
      this.requestUpdate()
    }
  }

  override disconnectedCallback(){
    this.cancelTurn()
    this.bankSize.disconnect()
    this.removeEventListener('tune',this.beforeEdit)
    this.pendingUndo = this.restore = undefined
    this.resets = []
    this.selectionId++
    super.disconnectedCallback()
  }

  private retain(track: TrackId) {
    if (track !== 'Master' && !isReturn(track)) this.activeSources.add(track)
  }

  protected override willUpdate(changed:PropertyValues<this>){
    if (changed.has('mix') && changed.get('mix')) {
      this.activeSources.clear()
      this.retain(this.track)
    }
    if (changed.has('scene')) {
      this.undoVisit = this.scene
      this.pendingUndo = this.restore = undefined
      this.resets = []
    } else if (this.base ? changed.has('base') : changed.has('settings')) {
      if (this.base) copyParkedLevels(changed.get('base'), this.base, this.scene)
      const now = this.base ?? this.settings
      if (this.pendingUndo) {
        const { base, levels, reset } = this.pendingUndo
        // A patched desk validates a copy of each edit. Its lists are equal, never identical.
        const patch = this.audioStrips ? accepted(this.pendingUndo.patch, now) : this.pendingUndo.patch
        this.pendingUndo = undefined
        const edit = mixerUndo(base, patch, now, levels)
        if (edit && reset) {
          reset.settings = { before: base, after: now, patch, levels }
          this.keepReset(reset)
        } else this.restore = edit
      } else if (this.restore && !canUndoMix(this.restore, now)) this.restore = undefined
    }

    if (this.haptics === false) this.haptic = false
    if (this.audioStrips) {
      if (this.chooseInitial || !this.present(this.track)) {
        this.chooseInitial = false
        this.track = sourceIds.find(id => this.audioStrips?.get(id)?.input) ?? this.audioStrips.keys().next().value ?? 'Master'
      }
      return
    }
    // Source controls establish membership, independently of dry gain,
    // mute, solo or transport. A routed level can wake up from zero. Keep
    // its slot through subsequent silences and append new sources at the end.
    const s = this.settings
    const base = this.base ?? s
    const count = this.activeSources.size
    for (const id of this.routedSources ?? []) this.activeSources.add(id)
    for (const { id, sources } of mixerBuses) {
      if (!this.activeSources.has(id) && sources.some(key => base[key] > 0 || s[key] > 0 || (this.otherSettings?.[key] ?? 0) > 0))
        this.activeSources.add(id)
    }
    if (this.chooseInitial) {
      this.chooseInitial = false
      this.track = this.activeSources.values().next().value ?? 'Master'
    }
    // A new source slides the returns to the right on phones. Keep the
    // selected one on screen unless the user already scrolled away.
    this.holdReturn = !this.showAll && (this.haptic || isReturn(this.track)) &&
      count !== this.activeSources.size && !!this.stripPosition()?.visible
  }

  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('showAll') || this.holdReturn) this.revealStrip()
  }

  private remember(patch: Partial<Settings>, reset?: StripUndo) {
    this.pendingUndo = { base: this.base ?? this.settings, patch, levels: levelUndo(this.scene, patch), reset }
    this.restore = undefined
  }
  private readonly beforeEdit = (event: Event) => {
    const patch = (event as CustomEvent<Partial<Settings>>).detail
    const path = event.composedPath()
    const strip = path.find(node => node instanceof MixStrip)
    if (strip) this.retain(strip.track)
    const edit = this.restore
    if (path.some(el => el instanceof HTMLElement && el.localName === 'preset-picker')) this.remember(patch)
    else if (edit && Object.keys(patch).some(key => Object.hasOwn(edit.before, key))) this.restore = undefined
  }
  /** Undo offers this one next. Both parts of a reset stay one entry. */
  private keepReset(reset: StripUndo) {
    this.resets = [...this.resets.filter(other => other !== reset), reset]
  }
  private get lastReset() {
    return this.resets.findLast(({ id, owner }) => owner === this.stripOwner?.(id))
  }
  private undoChange() {
    const reset = this.restore ? undefined : this.lastReset
    if (reset) {
      const { id, settings, host } = reset
      this.resets = this.resets.filter(other => other !== reset)
      host?.()
      if (settings) {
        const { before, after, patch, levels } = settings
        const back = stripReturn(this.base ?? this.settings, before, after, patch, id)
        if (reset.returns && !isReturn(id)) {
          const sends = this.stripInfo(id)?.sends
          for (const to of tapeReturns) {
            const key = mixKey(id, to)
            const owner = reset.returns.get(to)
            if (owner === undefined || owner !== this.stripOwner?.(to) || sends?.some(send => send.param === key && send.blocked))
              delete back[key]
          }
        }
        this.tune(levels(back))
      }
      return
    }
    const edit = this.restore
    this.restore = undefined
    if (edit && this.scene === this.undoVisit && canUndoMix(edit, this.base ?? this.settings)) this.tune(edit.levels(edit.links.include(edit.before)))
  }

  private stripPosition() {
    if (!this.haptic && this.track === 'Master') return
    const strip = this.renderRoot.querySelector<HTMLElement>(this.haptic ? 'haptic-strip' : `mix-strip[track="${this.track}"]`)
    // On compact consoles the source group becomes display:contents.
    const row = strip?.parentElement?.clientWidth ? strip.parentElement : strip?.parentElement?.parentElement
    if (!row || !strip) return
    if (row.scrollWidth <= row.clientWidth) return { row, visible: true, offset: 0 }
    const bounds = row.getBoundingClientRect()
    const r = strip.getBoundingClientRect()
    const visible = r.left >= bounds.left - 1 && r.right <= bounds.right + 1
    return { row, visible, offset: r.left - bounds.left + (r.width - bounds.width) / 2 }
  }

  // Move only the scrolling bank, preserving the device scroll and Master.
  private revealStrip() {
    const pos = this.stripPosition()
    if (pos && !pos.visible) pos.row.scrollLeft += pos.offset
  }

  private fold(device:Editor, collapsed:boolean) {
    const key=this.track+device
    if(collapsed)this.folded.add(key)
    else this.folded.delete(key)
    this.requestUpdate()
  }

  private showHaptics() {
    const current = this.renderRoot.querySelector('.editor')
    if (!this.haptic && current) this.scrollByTrack.set(this.track, current.scrollTop)
    this.selectionId++
    this.haptic = true
    this.short = false
    current?.scrollTo(0, 0)
    this.revealStrip()
  }
  selectSource(channel: TrackId) {
    return this.show(channel)
  }
  private async show(track:TrackId,device?:Editor){
    this.chooseInitial = false
    this.retain(track)
    const current=this.renderRoot.querySelector('.editor')
    const changing=this.haptic || track!==this.track
    if(changing && current && !this.haptic) this.scrollByTrack.set(this.track,current.scrollTop)
    this.haptic = false
    this.track=track
    this.short=false
    if(device) {
      const insert = availableEffects(track).find(effect => effect === device)
      if (insert) this.effects.open(track, insert)
      else this.fold(device,false)
    }
    const request=++this.selectionId
    await this.updateComplete
    if (!this.isConnected || request !== this.selectionId) return
    const panel = this.renderRoot.querySelector('.editor')
    if (!panel) return
    // A reveal from search or the keyboard can follow immediately after
    // selecting a strip. Never overwrite that jump with a deferred scroll.
    const initial = panel.scrollTop
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    if (!this.isConnected || request !== this.selectionId) return
    this.revealStrip()
    if (device) {
      const row=panel.querySelector<HTMLElement>(`rack-device[data-device="${device}"]`)
      row?.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'})
      if (device === 'EQ') row?.querySelector<import('@waterfallsim/studio/ui/equalizer').Equalizer>('eq-studio')?.revealPlot()
    } else if (changing && panel.scrollTop === initial) {
      panel.scrollTop = this.scrollByTrack.get(track) ?? 0
    }
  }
  async reveal(field?:Field){
    if(!field)return true
    const hit=mixerAddress(field)
    if(!hit)return false
    if (!hit.device) this.effects.openStrip(hit.track)
    await this.show(hit.track,hit.device)
    if (this.track !== hit.track || overtaken(this)) return false
    // Searching a missing insert opens its silent preview. Only choosing
    // it from Add effect can change the saved order or the signal path.
    const effect = availableEffects(hit.track).find(device => device === hit.device)
    if (effect && this.stripRack) return this.stripRack.reveal(hit.track, effect, field)
    if (effect && !this.renderRoot.querySelector(`rack-device[data-device="${effect}"]`)) {
      const picker = this.renderRoot.querySelector('rack-add')?.shadowRoot
        ?.querySelector<import('@waterfallsim/studio/ui/face-picker').FacePicker<RackEffect>>('face-picker')
      if (!picker?.previewChoice(effect)) return false
      // The first strip can expand below the phone viewport after focus.
      picker.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
      spotlight(picker)
      return `Add ${effectNames[effect]} to ${this.channelName(hit.track)} to set ${settingLabel(field)}.`
    }
    if (hit.device === 'Source') {
      const source = this.renderRoot.querySelector<import('@waterfallsim/studio/ui/audio').SoundStudio>('sound-studio')
      await source?.updateComplete
    }
    const reverb = hit.device === 'Reverb' || hit.device === 'ReturnReverb'
    return revealEffect(this, field, reverb ? `rack-device[data-device="${hit.device}"] reverb-device` : undefined)
  }

  private resetSwitches(field:'Solo'|'Mute'){
    const patch=field==='Solo'?{audioTapeASolo:0,audioTapeBSolo:0}:{audioTapeAMute:0,audioTapeBMute:0}
    this.tune({...clearSwitches(field),...patch})
  }

  private utility(patch: Partial<Settings>, reset?: StripUndo) {
    this.remember(patch, reset)
    this.tune(patch)
  }
  private restoreChannel() {
    const id = this.track
    if (id === 'Master') return
    const patch: Partial<Settings> = { ...resetChannels(this.base ?? this.settings, id), ...this.stripRack?.reset?.(id) }
    if (!isReturn(id) && this.stripInfo(id)?.dryStart) patch[mixKey(id,'TapeB')] = -60
    const reset: StripUndo = { id, owner: this.stripOwner?.(id) }
    if (this.stripOwner && !isReturn(id))
      reset.returns = new Map(tapeReturns.map(to => [to, this.stripOwner?.(to)] as const))
    this.utility(patch, this.stripOwner && reset)
    // The settings join this entry once the host has applied them.
    reset.host = this.stripInfo(id)?.reset?.()
    if (reset.host) this.keepReset(reset)
  }
  private clearSends(id: ChannelId, clear: () => () => void) {
    this.pendingUndo = this.restore = undefined
    this.keepReset({ id, owner: this.stripOwner?.(id), host: clear() })
  }
  private utilities(){
    const id=this.track
    if(id==='Master')return nothing
    const name=this.channelName(id)
    const sends=isReturn(id)?mixerBuses.map(bus=>mixKey(bus.id,id)) : []
    const clear=this.stripInfo(id)?.clearSends
    const saved = this.base ?? this.settings
    return html`<div class="strip-tools">
      ${clear?html`<button aria-description=${'Turn off every send to '+name+'. Keep other sends and faders.'}
        @click=${()=>this.clearSends(id, clear)}>Clear sends to ${name}</button>`:sends.some(key=>saved[key]>-60)?html`<button
        aria-description=${'Turn off every send to '+name+'. Keep other sends and faders.'}
        @click=${()=>this.utility(Object.fromEntries(sends.map(key=>[key,-60])))}>Clear sends to ${name}</button>`:nothing}
      <button @click=${this.restoreChannel} aria-label=${'Reset '+name+' strip'}
        aria-description=${'Restore '+name+' fader, switches, tone, effects, pan and outgoing sends. Keep the source and other channels.'}>
        Reset strip</button>
    </div>`
  }
  private header(empty: boolean){
    const s = this.base ?? this.settings
    const solo=anySolo(s)||s.audioTapeASolo>=.5||s.audioTapeBSolo>=.5
    const muted=mixerBuses.some(({id})=>s[mixKey(id,'Mute')]>=.5)||s.audioTapeAMute>=.5||s.audioTapeBMute>=.5
    return html`<header>
      <div class="choices">
        ${this.audioStrips ? html`<span class="track-controls">${this.trackActions?.(this.track)}</span>` : html`<preset-picker instant compact .scene=${this.scene} subject="Sound" .bank=${appBanks.mixer} .settings=${this.base??s}></preset-picker>
        <label class="source-filter" data-tip=${sourceHint}>Sources
          <select aria-label="Mixer sources" aria-description=${sourceHint}
            @change=${(e: Event) => { this.showAll = (e.currentTarget as HTMLSelectElement).value === 'All' }}>
            <option .selected=${!this.showAll}>Active</option>
            <option .selected=${this.showAll}>All</option>
          </select>
        </label>`}
      </div>
      <div class="actions">
        ${this.mix ? html`<div class="banks" role="group" aria-label="Edit scene mixer">
          ${(['A','B'] as const).map(side => html`<button type="button" aria-pressed=${this.side === side}
            data-tip=${'Edit '+this.bankName(side)+' without moving the crossfader'}
            aria-label=${'Edit mixer '+this.bankName(side)} @click=${()=>this.flip(side)}>${side}</button>`)}
        </div>` : nothing}
        ${empty ? html`<span class="empty-hint">No active sources</span>` : nothing}
        ${this.restore || this.lastReset?html`<button type="button" @click=${this.undoChange}>Undo change</button>`:nothing}
        <button type="button" class="solo" ?disabled=${!solo}
          aria-description="Clear saved source and return solos. Keep mutes and automation."
          @click=${()=>this.resetSwitches('Solo')}>Clear solos</button>
        <button type="button" ?disabled=${!muted}
          aria-description="Clear saved source and return mutes. Keep solos, levels and automation."
          @click=${()=>this.resetSwitches('Mute')}>Clear mutes</button>
      </div>
      <div class="routing" role="group" aria-label=${controls[this.mapping][0]} title=${controls[this.mapping][0]}>
        ${this.routing(this.mapping)}
      </div>
    </header>`
  }
  private transport(){
    const state=this.audioState??'off'
    const hint=state==='off'?'Start audio. This disconnects an active microphone.':
      state==='starting'?'Cancel audio startup.':state==='running'?
      'Turn off playback. Keep the mix and all instrument settings.':'Resume interrupted playback.'
    return html`<device-power slot="transport" small console label="Audio" accessible="Master audio"
        .enabled=${state==='running'||state==='starting'} .hint=${hint}
        @power-change=${()=>emit(this,'toggle-audio',null)}></device-power>`
  }
  private strip(id:TrackId,index=0){
    const info = this.stripInfo(id)
    const channelName=id==='Master'||isReturn(id)||info?.letter?undefined:this.channelNames?.[index]
    return html`<mix-strip .haptics=${this.haptics} ?data-io=${!!info?.io} .channelNumber=${channelName===undefined?undefined:index+1}
      .channelName=${channelName} .audioStrip=${info} .fed=${isReturn(id) ? this.fed : undefined} .mainName=${this.mainName} role="group" aria-label=${this.channelName(id)+' channel'}
      data-channel=${info?.letter ?? (id==='Master'?'L · R':isReturn(id)?id.slice(-1):String(index+1).padStart(2,'0'))}
      data-return=${info?.letter ?? nothing}
      .track=${id} .selected=${!this.haptic && id===this.track}
      .otherScene=${this.side && id !== 'Master' ? this.bankName(opposite(this.side)) : undefined}
      .otherReader=${this.side && this.reader ? this.otherReader : undefined}
      @flip-channel=${(e: CustomEvent<TrackId>) => { if (this.side) this.flip(opposite(this.side), e.detail) }}
      .reader=${this.channelReader} .sampleRate=${this.sampleRate} .settings=${this.settings} .base=${this.base} .scene=${this.scene}
      .paused=${this.paused} .playback=${this.audioState==='running'}>
        ${info?.io?.()}
        ${id==='Master'&&!this.externalTransport?this.transport():nothing}
    </mix-strip>`
  }
  private editor(device:Exclude<Editor,RackEffect>){
    const track=this.track,s=this.settings,enabled=this.audioState==='running',running=enabled&&!this.paused
    switch(device){
      // The Return A editor stays mounted when A and B have the same
      // rack. A kept pattern, a muted pad's old level and unfinished
      // grid gestures belong to one visit, even on identical settings.
      case 'Echo':return html`<echo-device .fed=${this.fed} .externalTransport=${this.externalTransport} .editVisit=${this.scene} .settings=${this.base??s} .live=${s} .running=${running} .pins=${this.pins}
        @echo-stroke=${(event:CustomEvent<MixerUndo>)=>{this.restore=event.detail}}></echo-device>`
      case 'Stereoizer':return html`<stereoizer-device .settings=${s} .base=${this.base} .running=${running} .pins=${this.pins}></stereoizer-device>`
      case 'Limiter':return html`<limiter-device .settings=${s} .base=${this.base} .running=${running} .pins=${this.pins}></limiter-device>`
      case 'ReturnReverb':return html`<reverb-device .fed=${this.fed} .editVisit=${this.scene} .authored=${this.base} .settings=${s} .enabled=${enabled} .paused=${this.paused} .pins=${this.pins}></reverb-device>`
      case 'Source':return html`<sound-studio .deck=${this.deck} .scene=${this.scene} .watchVideo=${this.watchVideo} .rig=${this.rig} .base=${this.base} .track=${track} .settings=${s} .pins=${this.pins}
        .enabled=${enabled} .paused=${this.paused} .audio=${this.audio}></sound-studio>`
    }
  }
  private fixed(device:Exclude<Editor,RackEffect>, number:number) {
    const name=this.channelName(this.track)
    const title=device==='Source'?name:titles[device]
    const folded=this.folded.has(this.track+device)
    // Beside the devices of the host it gets the same bar. Its place is fixed.
    const hosted=!!this.stripRack
    return html`<rack-device role="region" data-device=${device} .windowed=${hosted} .removable=${hosted ? false : undefined}
      aria-label=${name+' · '+titles[device]} .heading=${title} .number=${hosted ? undefined : number} .folded=${folded}
      .track=${this.track} .stage=${isOutputStage(device) ? device : 'Source'}
      .reader=${this.audioState === 'running' && !this.paused ? this.channelReader : undefined}
      @fold-device=${(e:CustomEvent<boolean>)=>this.fold(device,e.detail)}>
      ${this.editor(device)}
    </rack-device>`
  }
  private rack() {
    const id = this.track
    const first = id==='TapeA' ? 'Echo' : id==='TapeB' ? 'ReturnReverb' : 'Source'
    const afterInserts = id === 'Master' ? rackOrder(this.base??this.settings,id).length + 1 : 0
    const strip = this.stripInfo(id)
    return html`${strip?.routing?.()}${(strip && !isReturn(id)) || id==='Master' ? nothing : this.fixed(first,1)}
      ${this.effects.channel(id, {
        haptics: this.haptics, scene: this.scene, sampleRate: this.sampleRate, reader: this.channelReader,
        enabled: this.audioState === 'running', paused: !!this.paused, fed: isReturn(id) ? this.fed : undefined,
        bare: !!this.stripRack,
      })}
      ${this.stripRack?.render(id) ?? this.effects.render(id, this.audioState==='running', this.sampleRate, this.paused, this.channelReader)}
      ${id==='Master' ? outputStages.map((device, index) => this.fixed(device, afterInserts + index)) : nothing}`
  }
  protected override render(){
    this.presentControls(this.scene)
    const sources = this.audioStrips ? this.audioStrips.keys() : this.showAll ? sourceIds : this.activeSources
    const empty = !this.audioStrips && !this.showAll && !this.activeSources.size
    return html`${this.header(empty)}
      <div class="console" @select-track=${(e:CustomEvent<TrackId>)=>this.show(e.detail)}
        @focus-mix=${(e:CustomEvent<Parameter>)=>{this.mapping=e.detail}}>
        <div class="channels" ?data-many=${(this.returnStrips?.size ?? 0) > 2}>
          <div class="generators">
            ${repeat(sources, id => id, id => keyed(this.stripOwner?.(id), this.strip(id, sourceIndex.get(id))))}
            ${this.audioStrips?.size === 0 ? firstTrack('audio', () => emit(this, 'add-track', undefined)) : nothing}
            ${empty ? html`<div class="empty">
              <strong>No active sources</strong><span>Choose All to see every source.</span>
            </div>` : nothing}
          </div>
          ${this.returnStrips ? repeat(this.returnStrips.keys(), id => id, id => keyed(this.stripOwner?.(id), this.strip(id)))
            : tapeReturns.map((id,i)=>this.strip(id,mixerBuses.length+i))}
          ${this.haptics === false ? nothing : html`<haptic-strip data-channel="H" role="group" aria-label="Haptics channel"
            .mix=${this.audio?.haptics} .paused=${this.paused} .selected=${!!this.haptic}
            @select-haptics=${this.showHaptics}></haptic-strip>`}
        </div>
        ${this.strip('Master')}
      </div>
      ${this.preview ? nothing : this.chain()}
      ${this.audioStrips ? html`<details class="print"><summary>Print audio</summary><slot name="audio-print"></slot></details>` : nothing}`
  }

  /** The devices of the selected strip, under the bar that folds them. */
  private chain() {
    const name = this.haptic ? 'Haptics' : this.channelName(this.track)
    return html`<div class="rack">
        <button class="chain-title" aria-expanded=${!this.short} aria-controls="devices"
          title=${this.short?'Show devices':'Strips only'} @click=${()=>{this.short=!this.short}}>
          <span aria-hidden="true">${this.short?'▸':'▾'}</span> ${this.haptic || this.audioStrips ? nothing : sourceIcon(this.track, 16)}${this.haptic ? name : this.stripTitle(this.track)} · Signal chain
        </button>
        ${maker}
        ${this.short || this.haptic ? nothing : this.utilities()}
      </div>
      ${cache(this.short ? html`` : html`<section id="devices" class="editor" @focus-mix=${(e: CustomEvent<Parameter>) => { this.mapping = e.detail }} aria-label=${name+' signal chain'}>
        ${this.haptic ? html`<haptic-chain .audio=${this.audio}
          .running=${this.audioState === 'running' && !this.paused}></haptic-chain>` : keyed(this.track,this.rack())}
      </section>`)}`
  }
}
customElements.define('sound-mixer',SoundMixer)
