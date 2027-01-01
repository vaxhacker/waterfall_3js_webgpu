import { fourFace } from '@waterfallmusic/sdk/four-face'
import { fourControls } from '@waterfallmusic/sdk/four-controls'
import { FourAudio } from '@waterfallmusic/sdk/four-audio'
import { tapeMonitor } from '@waterfallmusic/sdk/four-output'
import { captureFour, fourRoutes, onFourRoutes } from '@waterfallmusic/sdk/four-routing'
import { tapeMotion } from '@waterfallmusic/sdk/four-motion'
import {
  BLOCK,
  RATE,
  clamp,
  makeBank,
  makeConfig,
  type FourMessage,
  type FourMeter,
} from '@waterfallmusic/sdk/four-model'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { download, wave } from '@waterfallmusic/sdk/wave'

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
    master: null as AudioBuffer | null,
    config: makeConfig(),
    head: 0,
  }
}

/** This desk owns four in-memory reels. Only a completed recording replaces
 * a take. Window moves and minimization must leave the tape intact. */
export class MusicFour extends HTMLElement {
  project!: MusicProject
  transport!: MusicTransport
  save = download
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
  private linked = false
  private songPlaying = false
  // One-way start/stop coupling, never a second controller for the song.
  // Ignore unrelated clock edits so a scrub or a local stop stays put.
  private readonly follow = () => {
    if (!this.linked || this.transport.starting || this.transport.playing === this.songPlaying) return
    this.songPlaying = this.transport.playing
    if (this.pending || this.audio?.listening || !this.tape.data.length) return
    if (!this.songPlaying) this.stop()
    else if (!this.playing) void this.play()
  }
  private tail = false
  private player = false
  private segments: Float32Array[][] = []
  printing = false
  needed = false
  private meter = quiet()
  private last = 0
  private animation = 0
  private releaseRoutes?: () => void
  private turn = 0
  private disposed = false
  private replacing = false
  private readonly el = (id: string) => this.root.getElementById(id) as HTMLElement
  private readonly input = (id: string) => this.el(id) as HTMLInputElement
  private readonly button = (id: string) => this.el(id) as HTMLButtonElement
  tell(text: string) {
    this.el('msg').textContent = text
  }
  sync() {
    this.audio?.send({ cfg: this.cfg })
    if (!this.playing) this.meter.lag = this.cfg.delay.slice()
  }
  push() {
    this.audio?.send({ bank: this.bank })
  }
  connectedCallback() {
    if (!this.controls) this.setup()
    this.releaseRoutes = onFourRoutes(this.project, this.sources)
    this.monitor.addEventListener('change', this.monitorUI)
    this.sources()
    this.monitorUI()
    this.animation = requestAnimationFrame(this.paint)
  }
  disconnectedCallback() {
    this.releaseRoutes?.()
    this.monitor.removeEventListener('change', this.monitorUI)
    cancelAnimationFrame(this.animation)
    this.motion?.release()
  }
  dispose() {
    this.disposed = true
    this.transport.removeEventListener('change', this.follow)
    this.pending?.abort()
    this.monitor.set({ only: false })
    this.audio?.dispose()
    this.audio = undefined
    cancelAnimationFrame(this.animation)
  }
  private readonly paint = (t: number) => {
    this.animation = requestAnimationFrame(this.paint)
    if (t - this.last < 30 || !this.clientWidth) return
    this.last = t
    this.motion.draw(t, this.tape.head, this.meter)
    this.controls.graph()
    if (this.printing)
      this.el('info').textContent = 'Printing · ' + ((this.segments.length * BLOCK) / RATE).toFixed(1) + ' s'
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
    field.title = names.join(' · ') || 'Choose Tape To on an Audio Mixer strip to record individual parts.'
  }
  private readonly monitorUI = () => {
    const m = this.monitor
    this.pressed('only', m.only)
    this.pressed('muteTape', m.muted)
    this.el('outLevel').textContent = m.muted || !m.level ? 'Silent' : Math.round(m.level * 100) + '%'
  }
  private pressed(id: string, value: boolean) {
    this.button(id).classList.toggle('on', value)
    this.button(id).setAttribute('aria-pressed', String(value))
  }
  buttons() {
    if (!this.controls) return
    const busy = this.printing || this.needed || !!this.pending
    const blank = !this.tape.data.length
    const listening = !!this.audio?.listening
    this.controls.refreshSends()
    for (const [id, on] of Object.entries({
      loop: this.cfg.loop,
      reverse: this.cfg.dir < 0,
      play: this.playing,
      print: this.printing,
      bank: this.tape.vintage,
      player: this.player,
      link: this.linked,
      listen: listening,
    }))
      this.pressed(id, on)
    this.button('play').disabled = blank || this.tail || !!this.pending || this.needed
    this.button('print').disabled = blank || this.needed || !!this.pending
    this.button('print').textContent = this.printing ? '■ FINISH' : '● PRINT'
    this.button('bank').textContent = this.tape.vintage ? '424 sound' : 'Modern'
    this.button('listen').textContent = listening ? 'Stop print' : 'Listen to print'
    this.button('listen').disabled = this.button('save').disabled = !this.tape.master || busy
    this.button('toPad').disabled = this.button('save').disabled
    this.el('marks').hidden = !this.player
    this.button('capture').disabled = busy
    this.input('bars').disabled = !!this.pending
    this.button('capture').textContent = this.replacing ? 'Replace take' : 'Record song'
    this.button('cancelCapture').hidden = !this.pending && !this.replacing
    this.el('info').textContent = blank
      ? 'Blank tape'
      : this.tape.master
        ? 'Print · ' + this.tape.master.duration.toFixed(1) + ' s'
        : 'Tape · ' + this.duration.toFixed(2) + ' s'
    this.el('state').textContent = listening
      ? 'LISTEN'
      : this.tail
        ? 'TAIL'
        : this.printing
          ? 'PRINT'
          : this.cfg.hand !== null
            ? 'HAND'
            : this.playing
              ? this.cfg.dir > 0
                ? 'PLAY'
                : 'REVERSE'
              : 'STOP'
    this.el('shelf')
      .querySelectorAll('button')
      .forEach((b, i) => {
        b.classList.toggle('on', this.tapeIndex === i)
        b.setAttribute('aria-pressed', String(this.tapeIndex === i))
        b.textContent = i + 1 + '  ' + this.tapes[i]!.name
        b.disabled = busy
      })
  }
  private readonly receive = (m: FourMessage) => {
    if ('pcm' in m) {
      this.segments.push(m.pcm)
      return
    }
    if ('end' in m) {
      this.playing = false
      this.tail = this.printing
      this.controls.clearRepeat()
      this.buttons()
      return
    }
    if ('done' in m) {
      this.printing = this.tail = this.needed = false
      if (this.segments.length) {
        const b = new AudioBuffer({
          numberOfChannels: 2,
          length: this.segments.length * BLOCK,
          sampleRate: RATE,
        })
        for (let k = 0; k < 2; k++) {
          const out = b.getChannelData(k)
          this.segments.forEach((s, i) => {
            out.set(s[k]!, i * BLOCK)
          })
        }
        this.tape.master = b
        this.segments = []
        this.tell('Stereo print ready · export before leaving this session.')
      }
      this.buttons()
      return
    }
    this.meter = m
    this.tape.head = m.t
    if (!this.audio?.listening) this.monitor.peaks = m.peak
  }
  private failed(reason: string) {
    this.playing = this.printing = this.needed = this.tail = false
    this.opening = undefined
    this.audio?.dispose()
    this.audio = undefined
    this.segments = []
    this.tell(reason)
    this.buttons()
  }
  private async start() {
    const turn = this.turn
    if (!this.tape.data.length || this.pending || this.disposed) return false
    try {
      if (!this.audio) {
        const audio = new FourAudio(this.monitor)
        this.audio = audio
        this.opening = audio
          .open(this.receive, () => this.failed('Cassette stopped · press Play to retry.'))
          .then(() => {
            if (audio === this.audio)
              audio.send({ data: this.tape.data, cfg: this.cfg, bank: this.bank, seek: this.tape.head })
          })
      }
      await this.opening
      await this.audio?.ctx.resume()
      return turn === this.turn && !!this.audio && !this.disposed && !this.pending
    } catch (error) {
      this.failed('Cannot start cassette · ' + String(error))
      return false
    }
  }
  wake() {
    void this.start()
  }
  private seek(t: number) {
    const head = clamp(
      t,
      this.cfg.loop ? this.cfg.a : 0,
      (this.cfg.loop ? this.cfg.b : this.duration) - 1 / RATE,
    )
    this.tape.head = head
    this.audio?.send({ seek: head })
  }
  private async play(print = false) {
    if (!(await this.start()) || this.tail || this.needed) return
    this.audio!.stopListening()
    if (!this.cfg.loop && this.cfg.dir > 0 && this.tape.head >= this.duration - 1 / RATE) this.seek(0)
    if (this.cfg.dir < 0 && this.tape.head < 1 / RATE) this.seek(this.duration)
    if (print && !this.printing) {
      this.printing = true
      this.segments = []
      this.cfg.solo = 0
      this.sync()
      this.audio!.send({ print: true })
      this.tell('Printing stereo · Finish ends the pass. Stop includes the room tail. 120 s maximum.')
    }
    this.playing = true
    this.audio!.send({ run: true })
    this.buttons()
  }
  private stop() {
    this.turn++
    this.controls.clearRepeat()
    this.playing = false
    this.audio?.stopListening()
    this.audio?.send({ run: false, tail: this.printing })
    if (this.printing) this.tail = true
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
    Object.assign(this.cfg, structuredClone(this.tape.config))
    this.meter = quiet()
    this.meter.lag = this.cfg.delay.slice()
    this.input('tapeName').value = this.tape.name
    this.input('rate').value = String(this.cfg.speed)
    this.el('rateVal').textContent = this.cfg.speed.toFixed(2) + '×'
    this.input('a').max = String(this.duration - 0.1)
    this.input('b').max = String(this.duration)
    this.motion.load(this.tape.data)
    this.controls.render()
    this.controls.paintMods()
    this.label()
    this.bounds()
    this.audio?.send({ data: this.tape.data, cfg: this.cfg, bank: this.bank, seek: this.tape.head })
    this.monitor.peaks = [0, 0]
  }
  private bounds() {
    const c = this.cfg
    c.b = clamp(c.b, 0.1, this.duration)
    c.a = clamp(c.a, 0, c.b - 0.1)
    for (const key of ['a', 'b'] as const) {
      this.input(key).value = String(c[key])
      this.el('v' + key).textContent = c[key].toFixed(2) + ' s'
    }
    this.sync()
    if (c.loop && (this.tape.head < c.a || this.tape.head >= c.b)) this.seek(c.dir > 0 ? c.a : c.b - 1 / RATE)
  }
  private async record() {
    const field = this.input('bars'),
      status = this.el('captureState')
    const { seconds, bars } = this.project.sequence
    const length = (field.valueAsNumber * seconds) / bars
    if (!field.checkValidity() || length > 120) {
      status.textContent =
        'Choose 1–' + Math.min(64, Math.floor((120 * bars) / seconds)) + ' bars · 120 s maximum.'
      return
    }
    if (this.tape.data.length && !this.replacing) {
      this.replacing = true
      status.textContent = 'Replace all four tracks and the saved print on this tape?'
      this.buttons()
      return
    }
    this.replacing = false
    this.stop()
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
      if (!data.some(lane => lane.some(x => Math.abs(x) > 1e-7))) {
        status.textContent = 'Silent input · check the pattern, faders and Tape To. Tape unchanged.'
        return
      }
      const fresh = !this.tape.data.length
      this.tape.data = data
      this.tape.head = 0
      this.tape.master = null
      this.tape.config = {
        ...this.cfg,
        delay: [0, 0, 0, 0, 0],
        a: 0,
        b: data[0]!.length / RATE,
        hand: null,
        rep: false,
        solo: 0,
      }
      if (fresh && stereo)
        for (const bank of this.tape.banks) {
          bank[0]!.pan = -1
          bank[1]!.pan = 1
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
    this.controls.installMods()
    this.button('capture').onclick = () => void this.record()
    this.button('cancelCapture').onclick = () => {
      this.pending?.abort()
      this.replacing = false
      this.el('captureState').textContent = 'Tape unchanged.'
      this.buttons()
    }
    this.input('bars').value = String(Math.min(64, this.project.sequence.bars))
    this.button('only').onclick = () => this.monitor.set({ only: !this.monitor.only })
    this.button('muteTape').onclick = () => this.monitor.set({ muted: !this.monitor.muted })
    this.input('tapeName').oninput = () => {
      this.tape.name = this.input('tapeName').value.trim() || 'Tape ' + (this.tapeIndex + 1)
      this.label()
    }
    this.button('play').onclick = () => void this.play()
    this.button('stop').onclick = () => this.stop()
    this.button('back').onclick = () => this.seek(this.cfg.dir < 0 ? this.duration : 0)
    this.button('reverse').onclick = () => {
      this.cfg.dir *= -1
      this.sync()
      this.buttons()
    }
    this.button('loop').onclick = () => {
      this.cfg.loop = !this.cfg.loop
      this.bounds()
      this.buttons()
    }
    this.button('link').onclick = () => {
      this.linked = !this.linked
      this.songPlaying = false
      if (this.linked) {
        this.transport.addEventListener('change', this.follow)
        this.follow()
      } else this.transport.removeEventListener('change', this.follow)
      this.tell(
        this.linked
          ? 'Tape follows song play and stop. Speed and loop stay local.'
          : 'Independent cassette transport.',
      )
      this.buttons()
    }
    this.button('player').onclick = () => {
      this.player = !this.player
      this.buttons()
    }
    this.button('print').onclick = () => {
      if (!this.printing) {
        void this.play(true)
        return
      }
      this.needed = true
      this.audio?.send({ print: false })
      this.buttons()
    }
    this.button('listen').onclick = async () => {
      if (this.audio?.listening) {
        this.audio.stopListening()
        this.buttons()
        return
      }
      if (!(await this.start()) || !this.tape.master) return
      this.stop()
      this.audio!.listen(this.tape.master, () => this.buttons())
      this.buttons()
    }
    this.button('toPad').onclick = () => {
      const print = this.tape.master
      if (!print) return
      const { sampler } = this.project
      // A copy in the existing bank participates in song history. Never
      // replace a musician's pad or install a circular live route.
      const pad = sampler.describe().pads.findIndex(p => !p) + 1
      if (!pad) return this.tell('Sampler full · clear a pad first.')
      try {
        sampler.loadBuffer(pad, print)
        this.tell('Stereo print copied to Sampler pad ' + pad + ' · use Undo to remove the copy.')
      } catch (error) {
        this.tell('Sampler · ' + String(error))
      }
    }
    this.button('save').onclick = () => {
      if (this.tape.master) this.save(wave(this.tape.master, 0).blob, this.tape.name + '.wav')
    }
    for (const key of ['a', 'b'] as const)
      this.input(key).oninput = () => {
        this.cfg[key] = this.input(key).valueAsNumber
        this.cfg.loop = true
        this.bounds()
        this.buttons()
      }
    this.button('reset').onclick = () => {
      this.cfg.a = 0
      this.cfg.b = this.duration
      this.bounds()
    }
    this.input('rate').oninput = () => {
      this.cfg.speed = this.input('rate').valueAsNumber
      this.el('rateVal').textContent = this.cfg.speed.toFixed(2) + '×'
      this.sync()
    }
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
