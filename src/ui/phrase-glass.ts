import { observeSize } from '@waterfallsim/studio/ui/observe-size'
import { html, nothing, type PropertyValues } from 'lit'
import { pitchName } from '@waterfallsim/studio/scene/note'
import type { PanFordReading } from '@waterfallsim/studio/scene/pan-ford'
import { returnSeconds } from '@waterfallsim/studio/scene/pan-ford-design'
import { fordPhrase } from '@waterfallsim/studio/scene/pan-ford-score'
import { fallsCrop, type PictureCamera } from '@waterfallsim/studio/scene/scene-crop'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { settingScale } from '@waterfallsim/studio/scene/value-scale'
import type { VideoFeed } from '@waterfallsim/studio/graphics/video-monitor'
import type { DragTarget, Pull } from '@waterfallsim/studio/ui/drag-target'
import { emit } from '@waterfallsim/studio/ui/events'
import { drawCurves, phraseCurves, traceColors, traceHeight, type Curves, type TraceName } from '@waterfallsim/studio/ui/pan-ford-trace'
import { PressDrag } from '@waterfallsim/studio/ui/press-drag'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { reading } from '@waterfallsim/studio/ui/setting-text'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/drag-target'
import '@waterfallsim/studio/ui/scene-glass'
import styles from './styles/phrase-glass.css'

type FordKey = Extract<Parameter, `audioPanFord${string}`>
/** The line that shows a setting best. */
export const traceOf: Partial<Record<Parameter, TraceName>> = {
  audioPanFordHarmonics: 'reed', audioPanFordTouch: 'reed', audioPanFordDrift: 'reed', audioPanFordRate: 'reed',
  audioPanFordEcho: 'tail', audioPanFordTail: 'tail', audioPanFordTailDecay: 'tail', audioPanFordDamp: 'tail', audioPanFordSpace: 'tail',
  audioPanFordBeats: 'tail', audioPanFordTime: 'tail', audioPanFordSync: 'tail',
}
/** Settings that get a handle of their own on their line. */
const pickups = new Set<Parameter>(['audioPanFordHarmonics', 'audioPanFordTouch', 'audioPanFordDrift', 'audioPanFordPulse',
  'audioPanFordHum', 'audioPanFordDamp', 'audioPanFordSpace', 'audioPanFordEcho'])
const lines: Record<TraceName, string> = { deep: 'Bass', reed: 'Overtones', tail: 'Echo' }
const amber = '#ffac62', mint = '#a3ffe4', turn = 2 * Math.PI
const clamp = (x: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, x))
const two = (x: number) => String(x).padStart(2, '0')

/** The display of PAN•FORD: its phrase drawn over the running waterfall. The
 * amber handle moves the first note and its depth, the mint one the tail. */
export class PhraseGlass extends ScenePart {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, base: { attribute: false }, running: { type: Boolean },
    readVoice: { attribute: false }, watchVideo: { attribute: false }, camera: { attribute: false },
    powered: { type: Boolean }, status: {}, picked: {}, musicInput: { attribute: false },
  }
  /** Live values draw the picture. A drag starts from the stored ones. */
  declare settings: Settings
  declare base: Settings
  declare running: boolean
  declare readVoice?: () => PanFordReading | undefined
  declare watchVideo?: VideoFeed | undefined
  declare camera?: PictureCamera | undefined
  declare powered: boolean
  declare musicInput?: 'notes' | 'free' | 'gate'
  /** Why the bass cannot be heard, or nothing while it plays. */
  declare status: string
  declare picked?: Parameter | undefined
  private width = 0
  private height = 0
  private curves: Curves | undefined
  private drawn = ''
  private readonly lines = document.createElement('canvas')
  private held = ''
  private hit = -9
  private paintedAt = 0
  private readonly gesture = new PressDrag()
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly cut = (shape: number) => this.camera ? fallsCrop(this.camera, shape, shape > 1.4 ? 1.35 : 1.2) : { x: .5, y: .5, width: 1, height: 1 }

  constructor() {
    super()
    observeSize(this, () => this.fit())
    this.status = ''
    this.running = false
    new VisibleMeter(this, 40, () => this.running, () => {
      const now = performance.now()
      if (this.reduced.matches && now - this.paintedAt < 500) return
      this.paintedAt = now
      this.paint()
    })
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('musicInput')) {
      this.gestures.retire()
      this.gesture.drop()
      this.hands.endAll()
    }
    const previous = changed.get('picked')
    if (previous && pickups.has(previous)) this.hands.end(previous)
  }
  protected override updated(changed: PropertyValues<this>) {
    if (changed.has('musicInput')) this.fit()
    else this.paint()
  }
  private fit() {
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('#phrase')
    if (!canvas) return
    this.width = canvas.clientWidth
    this.height = canvas.clientHeight
    const density = Math.min(2, devicePixelRatio)
    for (const el of [canvas, this.lines]) {
      el.width = Math.round(this.width * density)
      el.height = Math.round(this.height * density)
    }
    this.drawn = ''
    this.paint()
  }
  private get small() { return this.width < 640 }
  /** Where everything stands, in CSS pixels. */
  private get place() {
    const { width, height, small } = this, side = small ? 27 : 46
    return {
      left: side, right: width - side, middle: height * (small ? .6 : .52), tall: height * (small ? .2 : .265),
      ruler: height - (small ? 48 : 51), edge: height * (small ? .79 : .755),
    }
  }
  private get seconds() {
    return fordPhrase(this.settings).steps * 15 / this.settings.audioTempo
  }

  private tune(key: Parameter, value: number, input?: PointerEvent | KeyboardEvent) {
    const [, min, max, step] = controls[key], digits = String(step).split('.')[1]?.length ?? 0
    const next = Number(clamp(min + Math.round((value - min) / step) * step, min, max).toFixed(digits))
    // Repeating the same coordinate must never reclaim an untouched axis
    // from another editor, even when its saved value changed mid-drag.
    const pull = this.pull
    if (input instanceof PointerEvent && pull) {
      if (next === (pull.sent.get(key) ?? pull.base[key])) return
      pull.sent.set(key, next)
    }
    if (next === this.base[key] || (input && !this.hands.begin(input, key, this.base[key]))) return
    this.hands.move(key, next)
    emit(this, 'tune', { [key]: next })
  }
  private pull: { base: Settings; sent: Map<Parameter, number>; entry: number; picked: Parameter | undefined } | undefined
  private grab(which: string, at?: number) {
    const { base, place } = this
    this.held = which
    this.pull = {
      entry: at === undefined ? base.audioPanFordEntry : 100 * clamp((at - place.left) / (place.right - place.left)),
      base, sent: new Map(), picked: this.picked,
    }
    if (which === 'anchor') emit(this, 'use-setting', 'audioPanFordEntry')
    if (which === 'tail') emit(this, 'use-setting', 'audioPanFordTailDecay')
  }
  private drag(across: number, up: number, input?: PointerEvent | KeyboardEvent) {
    const { pull, held, place } = this
    if (!pull || place.right <= place.left || !place.tall) return
    const { base, picked } = pull
    const share = across / (place.right - place.left)
    if (held === 'anchor') {
      this.tune('audioPanFordEntry', pull.entry + 100 * share, input)
      this.tune('audioPanFordDepth', base.audioPanFordDepth + up / (place.tall * .0088), input)
    } else if (held === 'tail') this.tune('audioPanFordTailDecay', base.audioPanFordTailDecay + share * this.seconds + up * .09, input)
    else if (picked && picked === this.picked) {
      const scale = settingScale(picked)
      this.tune(picked, scale.from(scale.to(base[picked]) + up / 150), input)
    }
  }
  private readonly drop = () => {
    if (this.pull) for (const key of this.pull.sent.keys()) this.hands.end(key)
    this.held = ''
    this.pull = undefined
    this.paint()
  }
  /** Open water: a drag takes the nearest handle. */
  private readonly water = (event: PointerEvent) => {
    if (this.gesture.active || !event.isPrimary || event.button || event.ctrlKey || this.place.right <= this.place.left || !this.height) return
    const box = (event.currentTarget as Element).getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top
    const tail = y > this.place.edge - 32 && Math.abs(x - this.tailX) < 80
    this.gesture.start(event, {
      begin: () => this.grab(tail ? 'tail' : 'anchor', tail ? undefined : x),
      move: (across, down, move) => this.drag(across, -down, move), end: this.drop,
    })
    this.gestures.watch(event, () => this.gesture.drop())
  }
  private get first() {
    const { steps, notes } = fordPhrase(this.settings)
    return notes[0] ? notes[0].step / steps : this.settings.audioPanFordEntry / 100
  }
  private get tailX() {
    const { left, right } = this.place
    return left + (right - left) * ((this.first + this.settings.audioPanFordTailDecay / this.seconds) % 1)
  }
  private step(which: string, { across, up }: Pull, input?: PointerEvent | KeyboardEvent) {
    const { base, picked } = this
    if (which === 'anchor') {
      emit(this, 'use-setting', across ? 'audioPanFordEntry' : 'audioPanFordDepth')
      if (across) this.tune('audioPanFordEntry', base.audioPanFordEntry + across, input)
      else this.tune('audioPanFordDepth', base.audioPanFordDepth + up, input)
    } else {
      const key = which === 'tail' ? 'audioPanFordTailDecay' : picked
      if (key) this.tune(key, base[key] + (across || up) * controls[key][3], input)
    }
  }

  private put(id: string, text: string) {
    const field = this.renderRoot.querySelector(`#${id}`)
    if (field && field.textContent !== text) field.textContent = text
  }
  /** In Notes the player supplies the rhythm. Show just the two live bands. */
  private scope(pen: CanvasRenderingContext2D, live: PanFordReading | undefined) {
    const { width, height } = this, density = pen.canvas.width / width
    const hz = live?.points?.[0]?.[0]
    this.put('source', hz ? 'Last note' : 'Input')
    this.put('note', this.status || (hz ? `${pitchName(hz)}  ${hz.toFixed(1)} Hz` : 'Waiting for notes'))
    pen.setTransform(density, 0, 0, density, 0, 0)
    pen.clearRect(0, 0, width, height)
    pen.lineWidth = 1.5
    for (const name of ['deep', 'reed'] as const) {
      const samples = live?.traces?.[name]
      if (!samples?.length) continue
      const count = Math.min(samples.length, Math.round((live?.rate ?? 48000) * .06))
      pen.strokeStyle = pen.shadowColor = traceColors[name]
      pen.shadowBlur = 5 * density
      pen.beginPath()
      for (let x = 0; x <= width; x++) {
        const at = samples.length - count + Math.round((count - 1) * x / width)
        pen.lineTo(x, height * (.53 - .21 * Math.tanh(4 * samples[at]!)))
      }
      pen.stroke()
    }
  }
  private paint() {
    const canvas = this.renderRoot.querySelector<HTMLCanvasElement>('#phrase'), pen = canvas?.getContext('2d')
    const { width, height, settings: s, picked } = this
    if (!canvas || !pen || !width || !s) return
    const live = this.running ? this.readVoice?.() : undefined
    const remaining = live?.sent !== undefined && s.audioPanFordSpace > 0 ? Math.max(0, s.audioPanFordTailDecay - (live.time - live.sent)) : undefined
    this.put('left', remaining === undefined ? '––' : `${remaining.toFixed(1)} s`)
    if (this.musicInput === 'notes') return this.scope(pen, this.status ? undefined : live)
    const { steps, notes } = fordPhrase(s), bars = steps / 16, seconds = this.seconds
    this.write(live, steps, notes, seconds)
    const density = canvas.width / width, { left, right, middle, tall, ruler, edge } = this.place
    const x = (share: number) => left + (right - left) * share
    // The lines change with a setting, not with the time. Draw them once.
    const cycle = live?.cycle ?? 0, wet = !!picked && traceOf[picked] === 'tail'
    const key = JSON.stringify([width, height, density, cycle, wet, picked && traceOf[picked], s.audioTempo, Object.entries(s).filter(([k]) => k.startsWith('audioPanFord'))])
    if (key !== this.drawn) {
      this.drawn = key
      this.curves = phraseCurves(s, seconds, { cycle, wet })
      const ink = this.lines.getContext('2d')!
      ink.setTransform(density, 0, 0, density, 0, 0)
      ink.clearRect(0, 0, width, height)
      drawCurves(ink, this.curves, this.place, picked && traceOf[picked])
    }
    const curves = this.curves!, count = curves.deep.length - 1
    const y = (share: number, name: TraceName) => middle - tall * curves[name][Math.round(clamp(share) * count)]!
    pen.setTransform(1, 0, 0, 1, 0, 0)
    pen.clearRect(0, 0, canvas.width, canvas.height)
    pen.drawImage(this.lines, 0, 0)
    pen.setTransform(density, 0, 0, density, 0, 0)

    const phase = live?.phase, first = this.first, a = x(first), b = this.tailX, ay = y(first, 'deep')
    const bar = phase === undefined ? -1 : Math.floor(phase * bars)
    const latest = live?.points?.[0]
    if (latest && live.time - latest[1] >= 0) this.hit = latest[1]
    if (phase !== undefined) {
      const beam = pen.createLinearGradient(0, 56, 0, ruler)
      beam.addColorStop(0, '#98ffeb00')
      beam.addColorStop(1, '#a7ffde91')
      pen.fillStyle = beam
      pen.fillRect(x(phase) - .5, 56, 1, ruler - 56)
      const py = y(phase, 'deep'), age = clamp((live!.time - this.hit) / 2.35)
      if (latest && age < 1 && !this.reduced.matches) {
        pen.globalAlpha = 1 - age
        for (const [r, color] of [[12 + 57 * age, mint], [15 + 109 * age, '#c4fff491']] as const) this.ring(pen, x(phase), py, r, color, 1.2)
        pen.globalAlpha = 1
      }
      const samples = live?.traces?.deep
      // Taking every fourth frame leaves N/4 terms, hence √(4 sum / N). The ball
      // can miss a periodic signal entirely. At 48 kHz a 6 kHz sine lands on zeros
      // and a cosine on alternating ±1, though both have full-rate RMS 0.707.
      let sum = 0
      if (samples) for (let i = 0; i < samples.length; i += 4) sum += samples[i]! ** 2
      this.ball(pen, x(phase), py, 4 + 3 * (samples ? traceHeight(Math.sqrt(4 * sum / samples.length)) : 0), '#f0fff9', '#53f1ca')
      pen.fillStyle = mint
      pen.beginPath()
      for (const [dx, dy] of [[-5, -12], [0, -4], [5, -12]] as const) pen.lineTo(x(phase) + dx, ruler + dy)
      pen.fill()
    }
    this.tailLine(pen, first, seconds, x, edge)
    if (notes.length) this.handle(pen, a, ay, amber, 11, this.held === 'anchor' || picked === 'audioPanFordEntry' || picked === 'audioPanFordDepth')
    this.handle(pen, b, edge, mint, 8, this.held === 'tail' || picked === 'audioPanFordTailDecay')
    this.scale(pen, bars, bar, x, ruler)
    const hung = this.hang(picked, curves, x, y, a, b)
    if (hung && picked) {
      pen.save()
      pen.translate(hung.x, hung.y)
      pen.rotate(Math.PI / 4)
      pen.fillStyle = '#0a1d20'
      pen.strokeStyle = pen.shadowColor = traceColors[traceOf[picked] ?? 'deep']
      pen.lineWidth = 2
      pen.shadowBlur = 7 * density
      pen.fillRect(-6, -6, 12, 12)
      pen.strokeRect(-6, -6, 12, 12)
      pen.restore()
    }
    this.note(hung ? hung.x : this.held === 'tail' ? b : a, hung ? hung.y : this.held === 'tail' ? edge : ay)
    for (const [id, at] of [['anchor', notes.length ? [a, ay] : undefined], ['tail', [b, edge]], ['pickup', hung && [hung.x, hung.y]]] as const) {
      const el = this.renderRoot.querySelector<HTMLElement>(`#${id}`)
      if (!el) continue
      el.hidden = !at
      if (at) el.style.translate = `${at[0]}px ${at[1]}px`
    }
  }
  private ring(pen: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, line: number) {
    pen.beginPath()
    pen.arc(x, y, r, 0, turn)
    pen.strokeStyle = color
    pen.lineWidth = line
    pen.stroke()
  }
  private ball(pen: CanvasRenderingContext2D, x: number, y: number, r: number, color: string, glow: string) {
    pen.save()
    pen.shadowColor = glow
    pen.shadowBlur = 20
    pen.fillStyle = color
    pen.beginPath()
    pen.arc(x, y, r, 0, turn)
    pen.fill()
    pen.restore()
  }
  private handle(pen: CanvasRenderingContext2D, x: number, y: number, color: string, r: number, hot: boolean) {
    this.ball(pen, x, y, r + 2, '#011216', color)
    this.ring(pen, x, y, r + (hot ? 9 : 7), color + (hot ? 'f2' : r > 9 ? '66' : '00'), 1)
    this.ring(pen, x, y, r, color, 1.8)
    this.ball(pen, x, y, r - 4, color, color)
  }
  private tailLine(pen: CanvasRenderingContext2D, first: number, seconds: number, x: (share: number) => number, edge: number) {
    const s = this.settings, length = s.audioPanFordTailDecay / seconds
    const back = returnSeconds(s, s.audioTempo)
    pen.save()
    pen.globalAlpha = s.audioPanFordSpace > 0 ? this.held === 'tail' ? .94 : .42 : .14
    pen.fillStyle = mint
    // A tail longer than the phrase comes round again, one line lower.
    // A half-phrase decay starting three quarters of the way through the phrase
    // draws the last quarter of one row and the first quarter of the next. The
    // four-row limit only affects the drawing.
    const laps = Math.min(4, Math.ceil(first + length))
    for (let i = 0; i < laps; i++) {
      const from = x(Math.max(0, first - i)), to = x(Math.min(1, first + length - i))
      pen.fillRect(from, edge - .6 + 4 * (laps - 1 - i), to - from, 1.2)
    }
    if (s.audioPanFordTail >= .5) for (let i = 1; i * back / seconds < length && i <= 60; i++) {
      const t = i * back / seconds, high = 11 * (1 - t / length) ** 1.2
      pen.fillRect(x((first + t) % 1) - .75, edge - high, 1.5, 2 * high)
    }
    pen.restore()
  }
  private scale(pen: CanvasRenderingContext2D, bars: number, now: number, x: (share: number) => number, ruler: number) {
    const every = [1, 2, 4, 8].find(n => bars / n <= (this.small ? 8 : 16)) ?? 8
    pen.fillStyle = '#98d2cd4d'
    pen.fillRect(x(0), ruler, x(1) - x(0), 1)
    pen.font = `${this.small ? 13 : 14}px "DejaVu Sans Mono", "Liberation Mono", monospace`
    pen.textAlign = 'center'
    pen.textBaseline = 'middle'
    for (let i = 0; i <= bars; i++) {
      const big = i % every === 0 || i === bars
      pen.fillStyle = big ? '#abe4dc99' : '#8ee1d64d'
      pen.fillRect(Math.round(x(i / bars)), ruler - (big ? 7 : 4), 1, big ? 7 : 4)
      if (i === bars || i % every) continue
      pen.fillStyle = now >= i && now < i + every ? mint : '#a7c4c5'
      pen.fillText(two(i + 1), x(i / bars), ruler + 20)
    }
  }
  /** The strongest free spot on the line of the picked setting. */
  private hang(picked: Parameter | undefined, curves: Curves, x: (share: number) => number, y: (share: number, name: TraceName) => number, a: number, b: number) {
    if (!picked || !pickups.has(picked)) return
    const name = traceOf[picked] ?? 'deep'
    const line = curves[name], count = line.length - 1
    let best = -1, at = 0
    for (let i = 24; i < count - 24; i++) {
      const px = x(i / count), high = Math.abs(line[i]!)
      if (high <= best || Math.abs(px - a) < (this.small ? 26 : 55) || Math.abs(px - b) < (this.small ? 26 : 40)) continue
      best = high
      at = i
    }
    return best < 0 ? undefined : { x: x(at / count), y: y(at / count, name) }
  }
  /** The value beside the handle in hand. */
  private note(x: number, y: number) {
    const tag = this.renderRoot.querySelector<HTMLElement>('#tag')
    if (!tag) return
    const { held, settings: s, picked } = this
    tag.hidden = !held
    if (!held) return
    const text = held === 'anchor' ? `${reading('audioPanFordEntry', s)}  ${reading('audioPanFordDepth', s)}`
      : held === 'tail' ? reading('audioPanFordTailDecay', s) : picked ? reading(picked, s) : ''
    if (tag.textContent !== text) tag.textContent = text
    tag.style.translate = `${x > this.width - 170 ? x - 30 - tag.offsetWidth : x + 30}px ${y - 12}px`
  }
  private write(live: PanFordReading | undefined, steps: number, notes: readonly { step: number; semitone: number }[], seconds: number) {
    const bars = steps / 16, phase = live?.phase
    this.put('bar', phase === undefined ? '––' : two(Math.floor(phase * bars) + 1))
    this.put('bars', two(bars))
    const beat = phase === undefined ? -1 : Math.floor(phase * bars * 4) % 4
    for (const [i, lamp] of this.renderRoot.querySelectorAll('.beats i').entries()) lamp.toggleAttribute('data-lit', i === beat)
    const latest = live?.points?.[0]
    const hz = latest?.[0]
    this.put('note', hz ? `${pitchName(hz)}  ${hz.toFixed(1)} Hz` : '')
    let wait: number | undefined
    if (phase !== undefined && notes.length) {
      const now = phase * steps, next = notes.find(note => note.step > now)?.step ?? notes[0]!.step + steps
      wait = (next - now) * seconds / steps
    }
    this.put('next', wait === undefined ? '––' : `${wait.toFixed(1)} s`)
  }

  private legend(names: readonly TraceName[]) {
    return html`<p class="legend" aria-hidden="true">${names.map(name => html`<span style=${`--line:${traceColors[name]}`}>${lines[name]}</span>`)}</p>`
  }
  protected override render() {
    if (this.musicInput === 'notes') return html`
      <div class="shade"></div>
      <canvas id="phrase" class="scope" role="img" aria-label="Live bass and overtones"></canvas>
      <div class="lens"></div>
      <dl class="played">
        <div><dt id="source">Input</dt><dd id="note"></dd></div>
        <div class="left"><dt>Echo left</dt><dd id="left"></dd></div>
      </dl>
      ${this.legend(['deep', 'reed'])}`
    const { settings: s, base, picked } = this, { notes } = fordPhrase(s)
    const target = (id: string, label: string, key: FordKey | Parameter, hint: string, value = reading(key, s)) => html`<drag-target id=${id} hidden
      .scene=${this.scene} .binding=${key} .gesture=${this.gesture}
      .label=${label} .value=${base[key]} .min=${controls[key][1]} .max=${controls[key][2]} .text=${value} .hint=${hint} .expanded=${picked === key}
      @press=${() => emit(this, 'pick-setting', key)} @pull-start=${() => this.grab(id)}
      @pull=${({ detail, currentTarget }: CustomEvent<Pull>) => this.drag(detail.across, detail.up, (currentTarget as DragTarget).input)}
      @pull-end=${this.drop}
      @step=${({ detail, currentTarget }: CustomEvent<Pull>) => this.step(id, detail, (currentTarget as DragTarget).input)}></drag-target>`
    return html`<svg width="0" height="0" aria-hidden="true"><filter id="phosphor" color-interpolation-filters="sRGB" x="0" y="0" width="100%" height="100%">
        <feColorMatrix values=".09 .48 .422 0 0 .09 .48 .422 0 0 .09 .48 .422 0 0 0 0 0 1 0"/>
        <feComponentTransfer>
          <feFuncR type="table" tableValues=".0039 .0078 .0157 .0196 .0235 .0314 .0353 .051 .0902 .1725 .3216 .5333 .7216 .8706 .9333"/>
          <feFuncG type="table" tableValues=".0431 .0824 .1294 .1961 .2627 .302 .3569 .4588 .549 .6745 .7765 .8392 .9373 .9686 1"/>
          <feFuncB type="table" tableValues=".0588 .1059 .1569 .2 .2588 .298 .349 .4392 .5059 .6118 .7098 .7843 .902 .9529 1"/>
        </feComponentTransfer></filter></svg>
      ${this.musicInput ? nothing : html`<scene-glass .watchVideo=${this.watchVideo} .cut=${this.cut} .rate=${20} label="The waterfall, live"></scene-glass>`}
      <div class="shade"></div>
      <canvas id="phrase" role="img" aria-label=${`${notes.length === 1 ? 'One note' : `${notes.length} notes`} in ${fordPhrase(s).steps / 16} bars, with the overtones and the echo`}
        @pointerdown=${this.water} @pointermove=${this.gesture.move} @pointerup=${this.gesture.end} @pointercancel=${this.gesture.cancel}></canvas>
      <div class="lens"></div>
      <dl>
        <div class="bar"><dt>Bar</dt><dd><b id="bar"></b><i>/</i><span id="bars"></span></dd></div>
        <div class="beats" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
        <div class="pitch"><dt>Note</dt><dd id="note"></dd></div>
        <div class="next"><dt>Next note</dt><dd id="next"></dd></div>
        <div class="left"><dt>Echo left</dt><dd id="left"></dd></div>
      </dl>
      ${this.musicInput ? (this.status ? html`<span class="music-status" role="status">${this.status}</span>` : nothing)
        : this.status ? html`<div class="off"><button type="button" class="power" @click=${() => emit(this, 'switch-voice', undefined)}>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 3v8m5.5-5a8 8 0 1 1-11 0"/></svg>${this.powered ? 'Turn off' : 'Turn on'}</button>
        <p role="status">${this.status}</p></div>`
        : html`<button type="button" class="on" data-tip="Turn PAN•FORD off." @click=${() => emit(this, 'switch-voice', undefined)}>Turn off</button>`}
      ${this.legend(['deep', 'reed', 'tail'])}
      ${target('anchor', 'First note and depth', 'audioPanFordEntry', 'Drag sideways to move the first note and up or down for its depth.',
        `${reading('audioPanFordEntry', s)}, depth ${reading('audioPanFordDepth', s)}`)}
      ${target('tail', 'Echo fade time', 'audioPanFordTailDecay', 'Drag to make the echo longer or shorter.')}
      ${picked && pickups.has(picked) ? target('pickup', `${controls[picked][0]} on the line`, picked, 'Drag up or down to change it.') : nothing}
      <output id="tag" aria-hidden="true" hidden></output>`
  }
}
customElements.define('phrase-glass', PhraseGlass)
