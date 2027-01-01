import type { FrameRange } from '@waterfallmusic/sdk/frame-range'
import type { TapeEdits, TapeAction } from '@waterfallmusic/sdk/tape-edits'
import { fourFace } from '@waterfallmusic/sdk/four-face'
import { fourControls } from '@waterfallmusic/sdk/four-controls'
import { FourAudio } from '@waterfallmusic/sdk/four-audio'
import { render } from 'lit'
import type { MusicLcdRange } from '@waterfallmusic/sdk/lcd-range'
import { listenKeys, mixerSync, tapeMonitor } from '@waterfallmusic/sdk/four-output'
import { captureFour, fourRoutes, onFourRoutes } from '@waterfallmusic/sdk/four-routing'
import { tapeTransport } from '@waterfallmusic/sdk/tape-panel'
import { tapeMotion } from '@waterfallmusic/sdk/four-motion'
import {
  RATE,
  makeBank,
  makeConfig,
  overdub,
  punch,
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
    routedPan: null as [number, number][] | null,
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
    if (!this.tape.data.length) return
    if (!this.songPlaying) this.stop()
    else if (!this.fault && !this.playing && !this.pending) void this.play()
  }
  private meter = quiet()
  private animation = 0
  private observer?: ResizeObserver
  private graphDirty = true
  private releaseRoutes?: () => void
  private turn = 0
  private disposed = false
  private replacing = false
  private readonly el = (id: string) => this.root.getElementById(id) as HTMLElement
  private readonly input = (id: string) => this.el(id) as HTMLInputElement
  private readonly button = (id: string) => this.el(id) as HTMLButtonElement
  tell(text: string) {
    // A strip command can fail synchronously inside its own input event.
    // Keep the error visible even when that handler publishes a reading.
    this.el('msg').textContent = this.fault || text
  }
  sync() {
    this.requestPaint()
    this.audio?.send({ cfg: this.cfg })
    if (!this.playing) this.meter.lag = this.cfg.delay.slice()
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
  private customBars = false
  private readonly songBars = () => {
    if (!this.customBars) this.input('bars').value = String(Math.min(64, this.project.sequence.bars))
  }
  connectedCallback() {
    if (!this.controls) this.setup()
    this.songBars()
    this.project.sequence.addEventListener('change', this.songBars)
    this.releaseRoutes = onFourRoutes(this.project, this.sources)
    this.monitor.addEventListener('change', this.monitorUI)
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
    this.project.sequence.removeEventListener('change', this.songBars)
    if (this.replacing) {
      this.replacing = false
      this.el('captureState').textContent = 'Tape unchanged.'
      this.buttons()
    }
    this.releaseRoutes?.()
    this.monitor.removeEventListener('change', this.monitorUI)
    this.stopPaint()
    this.motion?.release()
  }
  dispose() {
    this.disposed = true
    this.project.sequence.removeEventListener('change', this.songBars)
    this.monitor.removeEventListener('transport-sync', this.applySync)
    this.transport.removeEventListener('change', this.follow)
    this.pending?.abort()
    this.monitor.set({ only: false })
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
  private requestPaint() {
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
    const groups = Array.from({ length: 4 }, () => [] as string[])
    for (const [bus, lane] of routes) groups[lane - 1]!.push(this.project.audioLabel(bus))
    const names = groups
      .map((list, i) => (list.length ? i + 1 + ' ← ' + list.join(' + ') : ''))
      .filter(Boolean)
    const field = this.el('source')
    field.textContent = routes.size
      ? 'Tape To · ' +
        groups
          .map((list, i) => (list.length ? i + 1 + ' × ' + list.length : ''))
          .filter(Boolean)
          .join('   /   ')
      : 'Main stereo · L → 1   R → 2'
    this.editButtons()
    field.title = names.join(' · ') || 'Choose Tape To on an Audio Mixer strip to record individual parts.'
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
    const tape = blank ? 'Blank tape' : 'Tape ' + Math.round(m.level * 100) + '%'
    out.textContent = m.muted ? 'Song only' : m.only ? tape : 'Song + ' + tape
    out.classList.toggle('silent', m.only && (blank || !m.gain))
  }
  private pressed(id: string, value: boolean) {
    this.button(id).classList.toggle('on', value)
    this.button(id).setAttribute('aria-pressed', String(value))
  }
  selectRange(mark: TapeMark) {
    if (this.pending || this.replacing) return
    this.mark = mark
    this.editButtons()
  }
  private editButtons() {
    const { mark, clipboard } = this
    const busy = !!this.pending || this.replacing
    const toolbar = this.el('edits') as TapeEdits
    toolbar.frames = this.tape.data[0]?.length ?? 0
    toolbar.source = mark ? this.punchSource(mark.lane) : ''
    toolbar.busy = busy
    toolbar.empty = !this.tape.data.length
    toolbar.mark = mark
    toolbar.selecting = this.selecting
    toolbar.canUndo = !!this.tape.undo.length
    toolbar.clipFrames = clipboard?.length ?? 0
    toolbar.notice = ''
  }
  private punchSource(lane: number) {
    const routes = fourRoutes(this.project)
    if (!routes.size) return ['Main L', 'Main R'][lane] ?? ''
    return [...routes]
      .filter(([, track]) => track === lane + 1)
      .map(([bus]) => this.project.audioLabel(bus))
      .join(' + ')
  }
  private tapeEdit(action: TapeAction) {
    if (this.pending || this.replacing || !this.tape.data.length) return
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
      this.edit([{ lane, start, samples: this.clipboard }])
      this.el('captureState').textContent = 'Pasted on T' + (lane + 1)
    }
    if (action === 'undo') {
      if (!this.tape.undo.length) return
      this.edit(this.tape.undo, true)
      this.el('captureState').textContent = 'Tape edit undone'
    }
  }
  private edit(edits: TapeEdit[], undo = false) {
    const tape = this.tape
    const previous = undo ? [] : previousTape(tape.data, edits)
    writeTape(tape.data, edits)
    tape.undo = previous
    this.motion.redraw(tape.data, edits)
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
    this.button('bank').textContent = this.tape.vintage ? '424 sound' : 'Modern'
    this.button('capture').disabled = busy
    this.input('bars').disabled = !!this.pending
    this.button('capture').textContent = this.replacing ? 'Replace take' : 'Record song'
    this.button('cancelCapture').hidden = !this.pending && !this.replacing
    this.el('state').textContent = this.cfg.hand !== null ? 'HAND' : this.playing ? 'PLAY' : 'STOP'
    this.el('shelf')
      .querySelectorAll('button')
      .forEach((b, i) => {
        b.classList.toggle('on', this.tapeIndex === i)
        b.setAttribute('aria-pressed', String(this.tapeIndex === i))
        const tape = this.tapes[i]!
        b.querySelector('span')!.textContent = tape.name
        b.querySelector('small')!.textContent = tape.data[0]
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
    stop: () => this.setRunning(false, this.parked),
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
      this.tape.head = this.duration - 1 / RATE
      this.controls.clearRepeat()
      this.buttons()
      return
    }
    this.meter = m
    this.requestPaint()
    const atZeroChanged = (this.tape.head === 0) !== (m.t === 0)
    this.tape.head = m.t
    if (atZeroChanged && this.parked) this.transportKeys()
    this.monitor.peaks = m.peak
  }
  private failed(reason: string) {
    this.turn++
    this.fault = reason + ' · Press Four Play to retry.'
    this.playing = this.starting = false
    this.opening = undefined
    this.audio?.dispose()
    this.audio = undefined
    this.meter = quiet()
    this.monitor.peaks = [0, 0]
    if (this.cfg.hand !== null || this.cfg.tension !== 1) this.motion.release()
    this.tell('')
    this.buttons()
  }
  private async start() {
    const turn = this.turn
    if (!this.tape.data.length || this.pending || this.disposed) return false
    let opening = this.audio
    try {
      if (!opening) {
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
      return turn === this.turn && opening === this.audio && !this.disposed && !this.pending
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
    this.monitor.set({ name: this.tape.name })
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
    this.monitor.peaks = [0, 0]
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
  private preparePans(stereo: boolean) {
    const tape = this.tape
    if (stereo === !!tape.routedPan) return
    const saved = tape.routedPan
    tape.routedPan = stereo ? tape.banks.map(bank => [bank[0]!.pan, bank[1]!.pan]) : null
    tape.banks.forEach((bank, i) => {
      bank[0]!.pan = saved?.[i]?.[0] ?? -1
      bank[1]!.pan = saved?.[i]?.[1] ?? 1
    })
  }
  private async record(mode: 'take' | 'overdub' | 'punch' = 'take') {
    const layer = mode !== 'take'
    if (this.pending) return
    const field = this.input('bars'),
      status = this.el('captureState')
    const { seconds, bars } = this.project.sequence
    const mark = this.mark
    if (mode === 'punch' && !mark) return
    const length = layer ? this.duration : (field.valueAsNumber * seconds) / bars
    if ((!layer && !field.checkValidity()) || length > 120) {
      status.textContent =
        'Choose 1–' + Math.min(64, Math.floor((120 * bars) / seconds)) + ' bars · 120 s maximum.'
      return
    }
    if (!layer && this.tape.data.length && !this.replacing) {
      this.replacing = true
      status.textContent = 'Replace all four tracks on this tape?'
      this.buttons()
      return
    }
    this.replacing = false
    if (!layer) this.stop()
    const controller = new AbortController()
    this.pending = controller
    this.buttons()
    status.textContent = 'Recording…'
    const stereo = !fourRoutes(this.project).size
    try {
      const data = await captureFour(this.project, length, controller.signal, p => {
        status.textContent = 'Recording · ' + Math.round(100 * p) + '%'
      })
      controller.signal.throwIfAborted()
      if (layer) {
        const edits =
          mode === 'punch' ? punch(this.tape.data, data, mark!) : overdub(this.tape.data, data, mark)
        if (!edits.length) {
          status.textContent = 'No input at this position · check Tape To. Tape unchanged.'
          return
        }
        this.edit(edits)
        status.textContent =
          (mode === 'punch' ? 'Punched · ' : 'Overdubbed · ') +
          edits.map(edit => 'T' + (edit.lane + 1)).join(' + ')
        return
      }
      if (!data.some(lane => lane.some(x => Math.abs(x) > 1e-7))) {
        status.textContent = 'Silent input · check the pattern, faders and Tape To. Tape unchanged.'
        return
      }
      this.preparePans(stereo)
      this.tape.data = data
      this.tape.undo = []
      this.tape.head = 0
      this.tape.config = {
        ...this.cfg,
        delay: [0, 0, 0, 0, 0],
        hand: null,
        rep: false,
        solo: 0,
      }
      this.load()
      status.textContent = 'Recorded · ' + this.duration.toFixed(2) + ' s · session only'
      this.tell('Drag a waveform to scrub a track. Master moves all four. Positive ms delays playback.')
    } catch (e) {
      status.textContent = controller.signal.aborted
        ? 'Cancelled · tape unchanged.'
        : 'Recording failed · ' + String(e)
    } finally {
      this.pending = undefined
      this.buttons()
    }
  }
  private setup() {
    this.root.innerHTML = fourFace
    this.controls = fourControls(this)
    this.motion = tapeMotion(this)
    // A sustained Enter press must never confirm its own replacement prompt.
    this.button('capture').onkeydown = event => {
      if (event.key === 'Enter' && event.repeat) event.preventDefault()
    }
    this.button('capture').onclick = event => {
      if (event.detail < 2) void this.record()
    }
    this.el('edits').addEventListener('range-change', e => {
      if (!this.mark || !this.selecting || this.pending || this.replacing) return
      const { start, end } = (e as CustomEvent<FrameRange>).detail
      this.selectRange({ lane: this.mark.lane, start, end })
      this.motion.mode()
    })
    this.el('edits').addEventListener('tape-edit', e => this.tapeEdit((e as CustomEvent<TapeAction>).detail))
    this.button('cancelCapture').onclick = () => {
      this.pending?.abort()
      this.replacing = false
      this.el('captureState').textContent = 'Tape unchanged.'
      this.buttons()
    }
    this.input('bars').oninput = () => {
      this.customBars = true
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
        this.replacing = false
        this.el('captureState').textContent = 'Session only'
        this.load()
        this.tell('')
      }
    })
    this.load()
    this.el('captureState').textContent = 'Session only · 120 s per tape'
  }
}
customElements.define('music-four', MusicFour)
