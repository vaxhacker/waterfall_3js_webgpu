import type { FrameRange } from '@waterfallmusic/sdk/frame-range'
import type { TapeEdits, TapeAction } from '@waterfallmusic/sdk/tape-edits'
import { stripTitles } from '@waterfallmusic/sdk/channel-title'
import { fourFace } from '@waterfallmusic/sdk/four-face'
import { fourControls } from '@waterfallmusic/sdk/four-controls'
import { FourAudio } from '@waterfallmusic/sdk/four-audio'
import { html, render } from 'lit'
import type { MusicLcdRange } from '@waterfallmusic/sdk/lcd-range'
import { listenKeys, mixerSync, tapeMonitor } from '@waterfallmusic/sdk/four-output'
import { openLiveMonitor, type LiveMonitor } from '@waterfallmusic/sdk/live-monitor'
import {
  prepareFour,
  startFour,
  fourRoutes,
  fourStripDeleted,
  onFourRoutes,
  type FourInput,
} from '@waterfallmusic/sdk/four-routing'
import { tapeTransport } from '@waterfallmusic/sdk/tape-panel'
import { tapeMotion } from '@waterfallmusic/sdk/four-motion'
import { beatSteps } from '@waterfallmusic/sdk/time-signature'
import {
  RATE,
  makeBank,
  makeConfig,
  tapePeaks,
  liveTapeEdit,
  longerTape,
  paste,
  previousTape,
  writeTape,
  type TapeMark,
  type TapeEdit,
  type FourMessage,
  type FourMeter,
} from '@waterfallmusic/sdk/four-model'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import type { TapeSource } from '@waterfallmusic/sdk/export-window'
import { renderFour, resetFourPeakFailure } from '@waterfallmusic/sdk/four-engine'

const armPrompt = 'Arm a track below'
const quiet = (): FourMeter => ({
  t: 0,
  v: 0,
  lag: [0, 0, 0, 0, 0],
  rms: [0, 0],
  peak: [0, 0],
  tp: 0,
  bar: Array(7).fill(0),
  gr: Array(7).fill(0),
  picked: -1,
  parallel: 0,
  limit: 0,
})
function cassette(i: number) {
  return {
    name: 'Tape ' + (i + 1),
    banks: [makeBank(false), makeBank(true)],
    vintage: true,
    data: [] as Float32Array[],
    panBefore: undefined as { left: number; right: number }[] | undefined,
    shorter: undefined as Float32Array[] | undefined,
    undo: [] as TapeEdit[],
    config: makeConfig(),
    head: 0,
  }
}

/** This desk owns four in-memory reels. Only a completed recording replaces
 * a take. Window moves and minimization must leave the tape intact. */
export class MusicFour extends HTMLElement {
  project!: MusicProject
  transport!: MusicTransport
  openExport!: (tape: TapeSource) => void
  selecting = false
  mark: TapeMark | undefined
  private clipboard: Float32Array | undefined
  readonly root = this.attachShadow({ mode: 'open' })
  private readonly tapes = Array.from({ length: 4 }, (_, i) => cassette(i))
  private tapeIndex = 0
  private get tape() {
    return this.tapes[this.tapeIndex]!
  }
  get bank() {
    return this.tape.banks[Number(this.tape.vintage)]!
  }
  readonly cfg = makeConfig()
  private get duration() {
    return (this.tape.data[0]?.length ?? RATE) / RATE
  }
  private controls!: ReturnType<typeof fourControls>
  private motion!: ReturnType<typeof tapeMotion>
  private get monitor() {
    return tapeMonitor(this.project)
  }
  private audio: FourAudio | undefined
  private opening: Promise<void> | undefined
  private pending: AbortController | undefined
  private playing = false
  private starting = false
  private songPlaying = false
  private fault = ''
  get playbackError() {
    return this.fault
  }
  // One-way start/stop coupling, never a second controller for the song.
  // Ignore unrelated clock edits so a scrub or a local stop stays put.
  private readonly follow = () => {
    if (!this.monitor.synced || this.transport.starting || this.transport.playing === this.songPlaying) return
    this.songPlaying = this.transport.playing
    if (!this.songPlaying) this.finishTake()
    if (!this.tape.data.length) return
    if (!this.songPlaying) this.stop()
    else if (!this.fault && !this.playing) void this.play()
  }
  private meter = quiet()
  private animation = 0
  private observer?: ResizeObserver
  private graphDirty = true
  private releaseRoutes?: () => void
  private turn = 0
  private disposed = false
  private readonly armed = new Map<FourInput, number>()
  private titles: ReturnType<typeof stripTitles> = new Map()
  private inputs: (FourInput | undefined)[] = []
  private startRecording = startFour
  private recordingInputs: ReadonlyMap<FourInput, number> | undefined
  private recorder: Awaited<ReturnType<typeof startFour>> | undefined
  private readonly el = (id: string) => this.root.getElementById(id) as HTMLElement
  private readonly input = (id: string) => this.el(id) as HTMLInputElement
  private readonly button = (id: string) => this.el(id) as HTMLButtonElement
  tell(text: string) {
    // A strip command can fail synchronously inside its own input event.
    // Keep the error visible even when that handler publishes a reading.
    this.el('msg').textContent = this.fault || text
  }
  get headMs() {
    return this.tape.head * 1000
  }
  get beatMs() {
    const song = this.project.sequence
    return (15000 * beatSteps(song.signature.unit)) / song.tempo
  }
  private audition: { lane: number; from: number } | undefined
  sync(lane?: number, from = 0) {
    this.requestPaint()
    if (!this.playing) this.meter.lag = this.cfg.delay.slice()
    if (
      lane === undefined ||
      this.playing ||
      this.starting ||
      this.pending ||
      this.monitor.muted ||
      this.fault ||
      !this.tape.data.length ||
      this.disposed
    ) {
      this.audition = undefined
      this.audio?.send({ cfg: this.cfg })
      return
    }
    if (this.audition?.lane === lane) return
    if (this.audio?.ctx.state === 'running' && !this.audition && this.ready) {
      this.audio.send({ cfg: this.cfg, scrub: { lane } })
      return
    }
    const gesture = { lane, from }
    this.audition = gesture
    void this.start().then(open => {
      if (this.audition !== gesture) return
      this.audition = undefined
      if (open && !this.playing && !this.monitor.muted && !this.pending)
        this.audio?.send({ cfg: this.cfg, scrub: gesture })
      else this.audio?.send({ cfg: this.cfg })
    })
  }
  push(index?: number, mixOnly = false) {
    if (mixOnly) this.requestPaint()
    else this.invalidate()
    if (!this.audio) return
    if (index === undefined) return this.audio.send({ bank: this.bank })
    const channel = this.bank[index]!
    const { level, pan, mute, a, b } = channel
    const settings = mixOnly ? { level, pan, mute, a, b } : channel
    this.audio.send({ strip: { index, settings } })
  }
  connectedCallback() {
    if (!this.controls) this.setup()
    this.releaseRoutes ??= onFourRoutes(this.project, this.sources)
    this.monitor.addEventListener('change', this.monitorUI)
    this.project.addEventListener('audio-name', this.sources)
    this.transport.addEventListener('change', this.recordKeys)
    this.project.addEventListener('audio-route', this.sources)
    this.project.sequence.addEventListener('channel-name', this.sources)
    this.sources()
    this.monitorUI()
    this.el('channel').addEventListener('toggle', this.invalidate)
    if (typeof ResizeObserver === 'function') {
      this.observer ??= new ResizeObserver(this.invalidate)
      this.observer.observe(this.el('waves'))
      this.observer.observe(this.el('graph'))
    } else window.addEventListener('resize', this.invalidate)
    this.invalidate()
  }
  disconnectedCallback() {
    this.project.removeEventListener('audio-name', this.sources)
    this.transport.removeEventListener('change', this.recordKeys)
    this.project.removeEventListener('audio-route', this.sources)
    this.project.sequence.removeEventListener('channel-name', this.sources)
    this.monitor.removeEventListener('change', this.monitorUI)
    this.stopPaint()
    this.motion?.release()
  }
  dispose() {
    this.disposed = true
    this.releaseRoutes?.()
    this.monitor.removeEventListener('transport-sync', this.applySync)
    this.transport.removeEventListener('change', this.follow)
    this.pending?.abort()
    this.monitor.listen('both')
    this.audio?.dispose()
    this.audio = undefined
    this.stopPaint()
  }
  private stopPaint() {
    this.observer?.disconnect()
    this.el('channel')?.removeEventListener('toggle', this.invalidate)
    window.removeEventListener('resize', this.invalidate)
    cancelAnimationFrame(this.animation)
    this.animation = 0
  }
  // The worklet delivers the next playback position. A parked deck needs
  // frames only for gestures, layout changes or a peak marker falling away.
  requestPaint() {
    if (!this.animation && this.isConnected && !this.disposed)
      this.animation = requestAnimationFrame(this.paint)
  }
  readonly invalidate = () => {
    this.graphDirty = true
    this.requestPaint()
  }
  private readonly paint = (t: number) => {
    this.animation = 0
    if (!this.clientWidth || this.disposed) return
    if (this.graphDirty) {
      this.graphDirty = false
      this.controls.graph()
    }
    if (this.motion.draw(t, this.tape.head, this.meter)) this.requestPaint()
  }
  private readonly sources = () => {
    const routes = fourRoutes(this.project)
    for (const [bus, lane] of this.armed) {
      if (routes.get(bus) === lane) continue
      this.armed.delete(bus)
      if (!this.recordingInputs?.has(bus) || this.recorder?.finishing) continue
      // Deleting a strip ends a running take as Stop does, and all armed tracks keep
      // what they have. A new patch, or a take that still waits, is cancelled.
      if (this.recorder && fourStripDeleted(this.project, bus)) this.recorder.stop()
      else this.pending?.abort(bus === 'Master' ? 'Main disconnected' : 'T' + lane + ' disconnected')
    }
    this.inputs = Array(4).fill(undefined)
    for (const [bus, lane] of routes) {
      this.inputs[lane - 1] = bus
      if (bus === 'Master') this.inputs[1] = bus
    }
    this.titles = routes.size ? stripTitles(this.project) : new Map()
    const field = this.el('source')
    render(
      routes.size
        ? html`<music-tape-inputs class="patch" aria-label="Tape inputs · dBFS"
            .reader=${this.project.audio.meterLevels}
            .inputs=${this.inputs}
            .names=${this.inputs.map((bus, i) =>
              bus === 'Master' ? (i ? 'Main R' : 'Main L') : bus ? (this.titles.get(bus) ?? bus) : 'Off',
            )}></music-tape-inputs>`
        : 'Choose Tape To in Audio Mixer',
      field,
    )
    // Reopening a blank cassette or renaming another strip must not hide
    // the reason the last take was cancelled.
    const status = this.el('captureState')
    if (!this.pending && !this.armed.size && !this.tape.data.length) {
      if (!status.textContent || status.textContent === armPrompt)
        status.textContent = this.inputs.some(Boolean) ? armPrompt : ''
    }
    this.buttons()
  }
  private arm(i: number) {
    const bus = this.inputs[i]
    if (!bus || this.pending) return
    if (!this.armed.delete(bus)) this.armed.set(bus, bus === 'Master' ? 1 : i + 1)
    this.el('captureState').textContent = !this.armed.size && !this.tape.data.length ? armPrompt : ''
    this.buttons()
  }
  private readonly recordKeys = () => {
    const busy = !!this.pending
    for (let i = 0; i < 4; i++) {
      const bus = this.inputs[i]
      const key = this.button('arm' + i)
      key.disabled = busy || !bus
      key.setAttribute('aria-pressed', String(!!bus && this.armed.has(bus)))
      key.title = !bus
        ? 'Choose Track ' + (i + 1) + ' in Audio Mixer → Tape To'
        : bus === 'Master'
          ? 'Arm tracks 1 and 2 together for stereo Main'
          : 'Arm track ' + (i + 1) + ' for ' + this.titles.get(bus)!
    }
    const record = this.button('capture')
    record.disabled = !busy && !this.armed.size
    record.setAttribute('aria-pressed', String(busy))
    record.textContent = busy ? 'Stop' : 'Record'
    record.title = busy ? 'End the take' : 'Record armed inputs with mixer playback'
    const now = this.button('recordLive')
    now.disabled = !this.armed.size
    // A hidden key drops its focus to the page, where the next Space starts the
    // song and ends this take. Stop takes the focus over.
    if (busy && this.root.activeElement === now) record.focus()
    now.hidden = busy || !this.armed.size || this.transport.playing || this.transport.starting
    this.button('cancelCapture').hidden = !busy
  }
  // Keep following the mixer while the cassette window is closed. Only
  // dispose ends the deck's subscription to the project-wide latch.
  private readonly applySync = () => {
    render(mixerSync(this.monitor), this.el('syncKey'))
    this.songPlaying = false
    if (this.monitor.synced) {
      this.transport.addEventListener('change', this.follow)
      this.follow()
    } else this.transport.removeEventListener('change', this.follow)
    this.tell(
      this.monitor.synced
        ? 'Mixer Sync on · Tape follows song play and stop. Tape speed stays local.'
        : 'Mixer Sync off · Tape plays independently.',
    )
  }
  private readonly monitorUI = () => {
    const m = this.monitor
    render(listenKeys(m), this.el('listenKeys'))
    const out = this.el('outLevel')
    const blank = !this.tape.data.length
    const tape = blank ? (this.motion.recording ? 'Tape silent' : 'Blank tape') : 'Tape'
    out.textContent = m.muted ? 'Song only' : m.only ? tape : 'Song + ' + tape
    out.classList.toggle('silent', m.only && (blank || !m.gain))
  }
  private pressed(id: string, value: boolean) {
    this.button(id).classList.toggle('on', value)
    this.button(id).setAttribute('aria-pressed', String(value))
  }
  selectRange(mark: TapeMark) {
    if (this.pending) return
    this.mark = mark
    this.editButtons()
  }
  private editButtons() {
    const { mark, clipboard } = this
    const busy = !!this.pending
    const toolbar = this.el('edits') as TapeEdits
    toolbar.frames = this.tape.data[0]?.length ?? 0
    toolbar.source = mark ? this.punchSource(mark.lane) : ''
    toolbar.busy = busy
    toolbar.empty = !this.tape.data.length
    toolbar.mark = mark
    toolbar.selecting = this.selecting
    toolbar.canUndo = !!this.tape.undo.length || !!this.tape.shorter
    toolbar.canLayer = mark ? !!toolbar.source : !!this.armed.size
    toolbar.clipFrames = clipboard?.length ?? 0
    toolbar.notice = ''
  }
  private punchSource(lane: number) {
    const bus = this.inputs[lane]
    if (!bus || !this.armed.has(bus)) return ''
    return bus === 'Master' ? (lane === 0 ? 'Main L' : 'Main R') : this.titles.get(bus)!
  }
  private tapeEdit(action: TapeAction) {
    if (this.pending || !this.tape.data.length) return
    if (action === 'punch') {
      if (
        !this.selecting ||
        !this.mark ||
        this.mark.end <= this.mark.start ||
        !this.punchSource(this.mark.lane)
      )
        return
      return void this.record('punch')
    }
    if (action === 'overdub') return void this.record('overdub')
    if (action === 'select') {
      this.selecting = !this.selecting
      this.mark = undefined
      this.motion.mode()
      this.editButtons()
    }
    if (action === 'copy') {
      const mark = this.mark
      if (!mark || mark.end <= mark.start) return
      this.clipboard = this.tape.data[mark.lane]!.slice(mark.start, mark.end)
      this.editButtons()
    }
    if (action === 'paste') {
      if (!this.mark || !this.clipboard) return
      const { lane, start, end } = this.mark
      const limit = end > start ? end : this.tape.data[lane]!.length
      if (start + this.clipboard.length > limit) {
        ;(this.el('edits') as TapeEdits).notice =
          'Copy exceeds ' + (start < end ? 'OUT' : 'end of tape') + ' · tape unchanged'
        return
      }
      this.mark = { lane, start, end: start + this.clipboard.length }
      this.motion.mode()
      this.edit(paste(this.tape.data, this.clipboard, lane, start))
      this.el('captureState').textContent = 'Pasted on T' + (lane + 1)
    }
    if (action === 'undo') {
      if (this.tape.panBefore) {
        this.tape.panBefore.forEach(({ left, right }, i) => {
          const bank = this.tape.banks[i]!
          // A pan moved by hand after recording takes precedence.
          if (bank[0]!.pan === -1) bank[0]!.pan = left
          if (bank[1]!.pan === 1) bank[1]!.pan = right
        })
        this.tape.panBefore = undefined
        if (!this.tape.shorter) {
          this.controls.render()
          this.push(0, true)
          this.push(1, true)
        }
      }
      if (this.tape.shorter) {
        this.stop()
        this.tape.data = this.tape.shorter
        this.tape.shorter = undefined
        if (!this.tape.data.length) {
          this.mark = undefined
          this.selecting = false
          this.tape.head = 0
        } else if (this.mark && this.mark.end > this.tape.data[0]!.length) this.mark = undefined
        this.tape.head = Math.min(this.tape.head, Math.max(0, this.duration - 1 / RATE))
        this.reloadAudio()
      } else if (this.tape.undo.length) this.edit(this.tape.undo, true)
      else return
      this.el('captureState').textContent = 'Tape edit undone'
    }
  }
  private edit(edits: TapeEdit[], undo = false) {
    const tape = this.tape
    const previous = undo ? [] : previousTape(tape.data, edits)
    writeTape(tape.data, edits)
    tape.panBefore = undefined
    tape.shorter = undefined
    tape.undo = previous
    this.motion.redraw(edits)
    this.audio?.send({ edits })
    this.buttons()
  }
  buttons() {
    if (!this.controls) return
    this.requestPaint()
    this.editButtons()
    const busy = !!this.pending
    this.transportKeys()
    this.pressed('bank', this.tape.vintage)
    this.button('bank').textContent = this.tape.vintage ? 'Cassette' : 'Modern'
    this.recordKeys()
    this.el('state').textContent = this.motion.recording
      ? 'REC'
      : this.cfg.hand !== null
        ? 'HAND'
        : this.playing
          ? 'PLAY'
          : 'STOP'
    this.el('shelf')
      .querySelectorAll('button')
      .forEach((b, i) => {
        b.classList.toggle('on', this.tapeIndex === i)
        b.setAttribute('aria-pressed', String(this.tapeIndex === i))
        const tape = this.tapes[i]!
        b.querySelector('span')!.textContent = tape.name
        b.querySelector('small')!.textContent =
          i === this.tapeIndex && this.motion.recording
            ? 'Recording'
            : tape.data[0]
              ? (tape.data[0].length / RATE).toFixed(1) + ' s'
              : 'Blank'
        b.title = 'Load cassette ' + (i + 1) + ' · ' + tape.name
        b.disabled = busy
      })
  }
  private get parked() {
    return (
      !this.playing && !this.starting && this.cfg.hand === null && !this.pending && !!this.tape.data.length
    )
  }
  private readonly tapeActions = {
    play: () => void this.play(true),
    stop: () => this.stopKey(),
    save: () => {
      const tape = this.tape
      this.openExport({
        get name() {
          return tape.name + '.wav'
        },
        render: (signal, progress) =>
          renderFour(
            tape.data,
            tape.banks[Number(tape.vintage)]!,
            tape === this.tape ? this.cfg : tape.config,
            signal,
            progress,
          ),
      })
    },
  }
  private transportKeys() {
    render(
      tapeTransport(this.tapeActions, {
        playing: this.playing,
        rewind: this.parked && this.tape.head > 0,
        disabled: !this.tape.data.length || !!this.pending,
      }),
      this.el('tapeKeys'),
    )
  }
  private readonly receive = (m: FourMessage) => {
    if (m.turn !== this.turn || !this.tape.data.length) return
    if ('end' in m) {
      this.playing = false
      this.tape.head = m.t
      this.controls.clearRepeat()
      this.buttons()
      return
    }
    this.meter = m
    this.requestPaint()
    const atZeroChanged = (this.tape.head === 0) !== (m.t === 0)
    this.tape.head = m.t
    if (atZeroChanged && this.parked) this.transportKeys()
  }
  private failed(reason: string) {
    this.turn++
    this.fault = reason + ' · Press Four Play to retry.'
    this.playing = this.starting = false
    this.opening = undefined
    this.audio?.dispose()
    this.audio = undefined
    this.meter = quiet()
    if (this.cfg.hand !== null || this.cfg.tension !== 1) this.motion.release()
    this.tell('')
    this.buttons()
  }
  private ready = false
  private async start() {
    const turn = this.turn
    if (!this.tape.data.length || this.disposed) return false
    let opening = this.audio
    try {
      if (!opening) {
        this.ready = false
        const audio = new FourAudio(this.monitor)
        this.audio = audio
        opening = audio
        this.opening = audio
          .open(this.receive, reason => {
            if (audio === this.audio) this.failed('Cassette stopped · ' + reason)
          })
          .then(() => {
            if (audio === this.audio) this.sendTape()
          })
      }
      await this.opening
      if (opening !== this.audio) return false
      await opening.ctx.resume()
      if (opening === this.audio) this.ready = true
      return turn === this.turn && opening === this.audio && !this.disposed
    } catch (error) {
      if (opening === this.audio && !this.disposed) this.failed('Cannot start cassette · ' + String(error))
      return false
    }
  }
  wake() {
    if (!this.fault) void this.start()
  }
  private async play(local = false) {
    if (this.starting || this.playing) return
    if (this.fault) {
      if (!local || !this.tape.data.length || this.pending || this.disposed) return
      resetFourPeakFailure()
    }
    this.starting = true
    this.transportKeys()
    const turn = this.turn
    const ready = await this.start()
    if (turn !== this.turn) return
    this.starting = false
    if (!ready) {
      this.transportKeys()
      return
    }
    // A delayed head may still be playing beyond the nominal tape length.
    const last = this.tape.data[0]!.length - 1
    const restart = Math.round(this.tape.head * RATE) === last
    this.setRunning(true, restart)
    // Sending Run itself may have failed. Only a successful local retry
    // returns control to Mixer Sync and the ordinary display.
    if (this.fault && local && this.playing) {
      this.fault = ''
      this.tell('')
    }
  }
  // A falling mixer edge, page hide or cassette change may stop an already
  // parked tape. Only the local key is allowed to ask for a rewind.
  stop() {
    this.setRunning(false, false)
  }
  parkForCache() {
    // Never let a later Play after browser Back commit an old record request.
    this.finishTake()
    this.stop()
  }
  private finishTake() {
    // A synced Stop can arrive while the input worklet is still loading.
    // Commit audio already captured, but never start a take after Stop.
    if (this.recorder) this.recorder.stop()
    else this.pending?.abort()
  }
  private setRunning(run: boolean, rewind: boolean) {
    const turn = ++this.turn
    this.playing = run
    this.starting = false
    if (!run) {
      if (this.cfg.hand !== null || this.cfg.tension !== 1) this.motion.release()
      this.controls.clearRepeat()
    }
    if (rewind) this.tape.head = 0
    this.audio?.send(rewind ? { run, turn, seek: 0 } : { run, turn })
    this.buttons()
  }
  private label() {
    const label = this.el('cassetteName')
    label.textContent = this.tape.name
    label.setAttribute('font-size', String(Math.min(24, Math.floor(320 / this.tape.name.length))))
    this.el('cassetteNumber').textContent = '0' + (this.tapeIndex + 1)
    this.monitorUI()
    this.buttons()
  }
  private load() {
    this.turn++
    this.mark = undefined
    this.selecting = false
    Object.assign(this.cfg, structuredClone(this.tape.config))
    this.meter = quiet()
    this.meter.lag = this.cfg.delay.slice()
    this.input('tapeName').value = this.tape.name
    const rate = this.el('rate') as MusicLcdRange
    rate.value = this.cfg.speed
    this.motion.load(this.tape.data)
    this.controls.render()
    this.controls.paintMods()
    this.label()
    this.sendTape()
  }
  private sendTape() {
    this.audio?.send({
      data: this.tape.data,
      cfg: this.cfg,
      bank: this.bank,
      seek: this.tape.head,
      turn: this.turn,
    })
  }
  private stopKey() {
    this.finishTake()
    this.setRunning(false, this.parked)
  }

  // Record never starts the song. On a cold desk the user can roll the
  // transport after pressing Record, without losing the armed inputs.
  private waitForPlay(controller: AbortController) {
    const { signal } = controller
    const transport = this.transport
    let starting = false
    return new Promise<void>((resolve, reject) => {
      const release = () => {
        transport.removeEventListener('change', change)
        signal.removeEventListener('abort', change)
        if (transport.prepareRecording === prepare) delete transport.prepareRecording
      }
      const prepare = async (ctx: AudioContext) => {
        try {
          await prepareFour(ctx, signal)
        } catch (error) {
          // A same-turn Rewind can already be preparing a different output.
          if (ctx !== this.project.audio.context || signal.aborted) return
          release()
          reject(error)
        }
      }
      const change = () => {
        if (!transport.playing && !signal.aborted) {
          // Starting can be cancelled before the first playing event. Never
          // carry a pending punch over to an unrelated Play, or treat an
          // old playback error as a failure of this new attempt.
          if (transport.starting) starting = true
          if (!starting || transport.starting) return
          // Rewind and output changes pause before restarting. An explicit Stop
          // ends this take even if a fresh Play starts in the same turn. Allow
          // a failed start to report its error just after the stop notification.
          if (!transport.error) {
            const stopped = transport.describe().state === 'stopped'
            queueMicrotask(() => {
              if (!transport.error && (stopped || (!transport.playing && !transport.starting)))
                controller.abort()
            })
            return
          }
        }
        release()
        if (signal.aborted) reject(signal.reason)
        else if (!transport.playing) reject(Error(transport.error))
        else resolve()
      }
      transport.prepareRecording = prepare
      transport.addEventListener('change', change)
      signal.addEventListener('abort', change)
      change()
    })
  }
  private reloadAudio() {
    this.turn++
    this.playing = this.starting = false
    this.meter = quiet()
    this.meter.lag = this.cfg.delay.slice()
    this.motion.load(this.tape.data)
    this.controls.render()
    this.sendTape()
    this.monitorUI()
    this.buttons()
  }

  private async record(mode: 'take' | 'overdub' | 'punch' = 'take', immediate = false) {
    if (this.pending || !this.armed.size || this.disposed) return
    const tape = this.tape
    const mark = mode === 'take' ? undefined : this.mark
    if (mode === 'punch' && (!mark || mark.end <= mark.start)) return
    const routes = new Map(this.armed)
    if (mark) {
      const bus = this.inputs[mark.lane]
      if (!bus || !routes.has(bus)) return
      for (const key of routes.keys()) if (bus !== key) routes.delete(key)
    }
    const status = this.el('captureState')
    const length = tape.data[0]?.length ?? 0
    const position = (cue?: number) => {
      if (mark) return mark.start
      // Mixer Play is announced before the first audible frame. An already
      // rolling tape keeps moving during that lead. Use its measured speed,
      // which can differ from the rate dial, and leave a marked cut fixed.
      const now = this.project.audio.context?.currentTime
      const lead = this.playing && cue !== undefined && now !== undefined ? Math.max(0, cue - now) : 0
      const head = Math.round((tape.head + lead * this.meter.v) * RATE)
      return head >= length - 1 ? length : Math.max(0, head)
    }
    const end = mark && mark.end > mark.start ? mark.end : mode === 'take' ? 120 * RATE : length
    if (end <= position()) {
      status.textContent = 'End of tape · rewind to record'
      return
    }
    const controller = new AbortController()
    const { signal } = controller
    this.recordingInputs = routes
    this.pending = controller
    this.buttons()
    let live: LiveMonitor | undefined
    try {
      // The player chooses when to roll. A recent controller gesture
      // must never switch an armed, synchronized take to free recording.
      if (immediate && !this.transport.playing && !this.transport.starting) {
        status.textContent = 'Opening live input'
        live = await openLiveMonitor(this.project, controller, { inputs: routes })
        signal.throwIfAborted()
      }
      const waitForCue = !live && !this.transport.playing
      if (waitForCue) {
        status.textContent = 'Waiting for mixer Play'
        await this.waitForPlay(controller)
      }
      status.textContent = 'Opening mixer input'
      if (!waitForCue && this.playing && !mark) {
        // Read a moving head only after the input module is ready.
        const ctx = this.project.audio.context
        if (ctx) {
          await prepareFour(ctx, signal)
          if (ctx !== this.project.audio.context) throw Error('Mixer input changed')
        }
      }
      signal.throwIfAborted()
      // A free-running cassette can move while waiting for mixer Play.
      // Only a marked edit stays pinned to the position chosen earlier.
      const cue = live ? undefined : this.transport.playbackStart
      const start = position(cue)
      if (end <= start) {
        status.textContent = 'End of tape · rewind to record'
        return
      }
      let last = -1
      const progress = (elapsed: number) => {
        live?.check()
        const tenth = Math.floor(elapsed * 10)
        if (tenth <= last || signal.aborted) return
        last = tenth
        status.textContent = 'Recording · ' + (tenth / 10).toFixed(1) + ' s' + (live ? ' · Live input' : '')
      }
      const input = await this.startRecording(
        this.project,
        routes,
        (end - start) / RATE,
        signal,
        (elapsed, traces) => {
          if (signal.aborted) return
          if (elapsed && traces) {
            const first = !this.motion.recording
            this.motion.record(start / RATE, elapsed, traces, mark?.lane, mode === 'overdub')
            if (first) {
              this.buttons()
              this.monitorUI()
            }
          }
          progress(elapsed)
        },
        cue,
        () => live?.captured(),
      )
      this.recorder = input
      progress(0)
      const data = await input.done
      signal.throwIfAborted()
      const frames = Math.min(end - start, data[0]?.length ?? 0)
      // An audible strip must not cause another, silent input to erase its
      // existing take. Main is one stereo source even when panned hard left.
      const lanes: number[] = []
      const silent: number[] = []
      for (const [bus, track] of routes) {
        const group = mark ? [mark.lane] : bus === 'Master' ? [0, 1] : [track - 1]
        let peak = 0
        for (const lane of group) {
          const trace = tapePeaks(data[lane]!)
          for (let i = 0; i < trace.length; i++) peak = Math.max(peak, trace[i]!)
        }
        if (!Number.isFinite(peak)) throw Error('Invalid input sample · tape unchanged')
        if (peak > 1e-7) lanes.push(...group)
        else silent.push(...group)
      }
      if (!frames || !lanes.length) {
        status.textContent = 'No signal · tape unchanged'
        return
      }
      const size = Math.max(length, start + frames)
      const expanded = size > length
      const target = !length ? data : !expanded ? tape.data : longerTape(tape.data, size)
      const stereo = mode === 'take' && routes.has('Master') && lanes.includes(0)
      const panBefore = stereo
        ? tape.banks.map(bank => ({ left: bank[0]!.pan, right: bank[1]!.pan }))
        : undefined
      if (stereo) {
        for (const bank of tape.banks) {
          bank[0]!.pan = -1
          bank[1]!.pan = 1
        }
        if (!expanded) {
          this.controls.render()
          this.push(0, true)
          this.push(1, true)
        }
      }
      if (!length) {
        tape.shorter = tape.data
        tape.data = target
        tape.head = 0
        this.reloadAudio()
      } else {
        const edits = lanes.map(lane =>
          liveTapeEdit(lane, start, data[lane]!.subarray(0, frames), target[lane]!, mode === 'overdub', true),
        )
        if (expanded) {
          writeTape(target, edits)
          tape.shorter = tape.data
          tape.data = target
          tape.undo = []
          this.reloadAudio()
        } else this.edit(edits)
      }
      tape.panBefore = panBefore
      const action = mode === 'take' ? 'Recorded' : mode === 'punch' ? 'Punched' : 'Overdubbed'
      status.textContent =
        action +
        ' · ' +
        lanes.map(i => 'T' + (i + 1)).join(' + ') +
        ' · ' +
        (frames / RATE).toFixed(2) +
        ' s' +
        (silent.length ? ' · No signal on ' + silent.map(i => 'T' + (i + 1)).join(' + ') : '') +
        (input.incomplete ? ' · Input interrupted, ending may be missing' : '')
    } catch (e) {
      const reason = typeof signal.reason === 'string' ? signal.reason + ' · ' : ''
      status.textContent = signal.aborted
        ? 'Cancelled · ' + reason + 'tape unchanged'
        : 'Recording failed · ' + String(e)
    } finally {
      this.motion.endRecording()
      this.monitorUI()
      this.recordingInputs = undefined
      this.recorder = undefined
      this.pending = undefined
      live?.close()
      this.buttons()
    }
  }

  private setup() {
    this.root.innerHTML = fourFace
    this.controls = fourControls(this)
    this.motion = tapeMotion(this)
    for (let i = 0; i < 4; i++) this.button('arm' + i).onclick = () => this.arm(i)
    // Record live and Cancel replace each other in one place. The second click
    // of a double click must not undo what the first one did.
    this.button('recordLive').onclick = event => {
      if (event.detail < 2) void this.record('take', true)
    }
    this.button('capture').onkeydown = e => {
      if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault()
    }
    this.button('capture').onclick = event => {
      if (event.detail >= 2) return
      if (this.pending) this.stopKey()
      else void this.record()
    }
    this.el('edits').addEventListener('range-change', e => {
      if (!this.mark || !this.selecting || this.pending) return
      const { start, end } = (e as CustomEvent<FrameRange>).detail
      this.selectRange({ lane: this.mark.lane, start, end })
      this.motion.mode()
    })
    this.el('edits').addEventListener('tape-edit', e => this.tapeEdit((e as CustomEvent<TapeAction>).detail))
    this.button('cancelCapture').onclick = event => {
      if (event.detail < 2) this.pending?.abort()
    }
    this.input('tapeName').oninput = () => {
      this.tape.name = this.input('tapeName').value.trim() || 'Tape ' + (this.tapeIndex + 1)
      this.label()
    }
    this.monitor.addEventListener('transport-sync', this.applySync)
    this.applySync()
    const rate = this.el('rate') as MusicLcdRange
    rate.format = value => value.toFixed(2)
    rate.addEventListener('lcd-input', event => {
      this.cfg.speed = (event as CustomEvent<number>).detail
      this.sync()
    })
    this.button('bank').onclick = () => {
      const before = this.bank
      this.tape.vintage = !this.tape.vintage
      this.bank.forEach((s, i) => {
        const old = before[i]!
        for (const k of [
          'pan',
          'level',
          'mute',
          'a',
          'b',
          'decay',
          'tone',
          'fx',
          'algo',
          'release',
          'ceiling',
          'push',
          'saveda',
          'savedb',
        ] as const)
          Object.assign(s, { [k]: old[k] })
      })
      this.controls.render()
      this.buttons()
      this.push()
    }
    this.tapes.forEach((_, i) => {
      const b = document.createElement('button')
      b.append(document.createElement('span'), document.createElement('small'))
      this.el('shelf').append(b)
      b.onclick = () => {
        if (i === this.tapeIndex) return
        this.stop()
        this.tape.config = structuredClone(this.cfg)
        this.tapeIndex = i
        this.armed.clear()
        this.el('captureState').textContent = 'Session only'
        this.load()
        this.tell('')
      }
    })
    this.load()
  }
}
customElements.define('music-four', MusicFour)
