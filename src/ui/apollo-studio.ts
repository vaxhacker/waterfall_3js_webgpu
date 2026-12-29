import { amplitudeDb } from '@waterfallsim/sdk/audio/decibels'
import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html, nothing, type PropertyValues } from 'lit'
import { apollo, apolloReels, apolloTapes, genesisReel, startingReel } from '@waterfallsim/studio/scene/apollo-design'
import type { ApolloFrame } from '@waterfallsim/studio/scene/apollo'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/apollo-flight'
import { clock, readout, setClock, traces, two } from '@waterfallsim/studio/ui/apollo-display'
import styles from './styles/apollo.css'

const labels = ['Flight', 'Scan']
const hints = [
  'Play whole reels in order, including the original pauses. Gap sets the wait between reels.',
  'Hear six shorter exchanges per reel in order. Gap sets the wait between exchanges.',
]
const seekHint = 'Click the waveform to seek to the nearest marked call. Use arrow keys to move between calls, or Enter to replay one.'

export class ApolloStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private frame: ApolloFrame | undefined
  private preview = -1
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  constructor() {
    super()
    new VisibleMeter(this, 65, () => this.running && !!this.settings.audioApollo,
      () => this.paint())
  }
  private display?: {
    clock: SVGGElement[]; time: HTMLElement; head: HTMLElement; bars: HTMLElement; peak: HTMLElement
    status: HTMLElement; call: HTMLElement; canvas: HTMLCanvasElement; wave: HTMLElement
  }

  private get status() {
    const s = this.settings
    if (!s.audioApollo) return 'Raise Level to tune in'
    const blocked = monitorStatus(s, this.running, 'Apollo', 'APOLLO', this.outputs)
    if (blocked) return blocked
    if (this.frame?.status === 'retry') return 'Reel unavailable · retrying'
    if (this.frame?.status === 'gap') return 'Next in ' + Math.ceil(this.frame.wait) + ' s'
    return this.outputs.notice || (this.frame?.status === 'receiving' ? 'Receiving' : 'Tuning…')
  }
  private get reel() { return this.frame?.reel ?? startingReel(this.settings) }
  private get call() { return this.frame?.call ?? Math.round(this.settings.audioApolloCall) }

  protected override willUpdate(changed: PropertyValues<this>) {
    const previous = changed.get('settings')
    if (previous && (previous.audioApolloGenesis >= .5) !== (this.settings.audioApolloGenesis >= .5)) {
      this.frame = undefined
      this.preview = -1
    }
    if (!this.settings.audioApollo) this.frame = undefined
    if (changed.has('running') && !this.running) this.frame = undefined
  }
  protected override firstUpdated() {
    const find = <T extends HTMLElement>(selector: string) => this.renderRoot.querySelector<T>(selector)!
    this.display = {
      clock: [...this.renderRoot.querySelectorAll<SVGGElement>('.digits g')],
      time: find('.time'), head: find('.head'), bars: find('.bar'), peak: find('.peak'), status: find('.status'),
      call: find('.call'), canvas: find('canvas'), wave: find('.wave'),
    }
  }
  protected override updated() { this.refresh() }
  private paint() {
    const frame = this.readVoice?.() as ApolloFrame | undefined
    if (!frame || frame.reel === undefined) return
    const previous = this.reel
    const call = this.call
    this.frame = frame
    if (previous !== this.reel) {
      this.preview = -1
      this.requestUpdate()
    } else if (previous === genesisReel && call !== this.call) this.requestUpdate()
    else this.refresh()
  }
  private refresh() {
    const d = this.display
    if (!d) return
    const tape = apolloTapes[this.reel]!
    const selected = this.preview >= 0 ? this.preview : this.call
    const mark = tape.calls[selected]!
    const frame = this.frame
    const position = frame?.position ?? tape.calls[this.call]!.start
    const seconds = Math.floor(position + tape.from)
    setClock(d.clock, seconds)
    const time = 'Archive time ' + clock(seconds)
    if (d.time.ariaLabel !== time) d.time.ariaLabel = time
    d.head.style.left = 100 * position / tape.duration + '%'
    const title = `${two(selected + 1)} · ${mark.name} · ${clock(tape.from + mark.start)}–${clock(tape.from + mark.stop)}`
    if (d.call.textContent !== title) {
      d.call.textContent = title
      d.wave.setAttribute('aria-label', 'Seek exchange · ' + title)
      d.wave.querySelectorAll('i').forEach((marker,i) => { marker.classList.toggle('chosen', i === selected) })
    }
    const current = this.status
    if (d.status.textContent !== current) {
      d.status.textContent = current
      d.status.classList.toggle('on', current === 'Receiving')
    }
    const db = frame?.peak ? amplitudeDb(frame.peak) : -Infinity
    const currentPeak = db > -100 ? Math.round(db) + ' dBFS' : '−∞ dBFS'
    if (d.peak.textContent !== currentPeak) d.peak.textContent = currentPeak
    const level = Math.min(1, Math.max(0, (db + 60) / 60))
    d.bars.style.setProperty('--strength', (Math.ceil(level * 24) / 24) * 100 + '%')
    const c = d.canvas.getContext('2d')
    if (!c) return
    c.clearRect(0, 0, 256, 48)
    c.strokeStyle = '#ffc26d'
    c.lineWidth = 1.6
    c.beginPath()
    c.moveTo(0,24)
    const samples = this.reduced.matches ? undefined : frame?.samples
    for (let x = 0; x < 256; ++x) {
      const y = samples ? samples[samples.length - 512 + x * 2]! : 0
      c.lineTo(x, 24 + Math.max(-23, Math.min(23, y * 109)))
    }
    c.stroke()
  }
  private tuneCall(index: number) {
    const reel = this.reel
    const call = Math.max(0, Math.min(5, index))
    this.preview = -1
    if (this.settings.audioApolloCall === call && startingReel(this.settings) === reel) {
      this.playNote(6 * reel + call)
    } else if (reel === genesisReel) this.tune({ audioApolloCall: call })
    else this.tune({ audioApolloCall: call, audioApolloReel: reel })
  }
  private nearest(e: MouseEvent) {
    const box = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const tape = apolloTapes[this.reel]!
    const time = (e.clientX - box.left) / box.width * tape.duration
    const inside = tape.calls.findIndex(mark => time >= mark.start && time < mark.stop)
    if (inside >= 0) return inside
    let nearest = 0
    tape.calls.forEach((mark,i) => {
      if (Math.abs(time - mark.start) < Math.abs(time - tape.calls[nearest]!.start)) nearest = i
    })
    return nearest
  }
  private scrub(e: KeyboardEvent) {
    const keys: Record<string,number> = { ArrowLeft: this.call - 1, ArrowRight: this.call + 1,
      ArrowDown: this.call - 1, ArrowUp: this.call + 1, Home: 0, End: 5 }
    if (!Object.hasOwn(keys, e.key)) return
    e.preventDefault()
    e.stopPropagation()
    this.tuneCall(keys[e.key]!)
  }
  private scope() {
    const reel = this.reel
    const tape = apolloTapes[reel]!
    return html`<section class="scope" aria-label="Receiver monitor">
      <div class="readings">
        <div class="time" role="img" aria-label="Archive time" data-tip="Elapsed time in the original NASA audio file.">
          <span>Archive min / sec</span>${readout}
        </div>
        <div class="signal" data-tip="Peak signal at the receiver output before the APOLLO strip and Master.">
          <span class="level-title">Signal <b class="peak"></b></span>
          <div class="bar"></div>
          <div class="scale"><span>−60</span><span>−40</span><span>−20</span><span>0</span></div>
        </div>
        <div class="monitor"><span>Audio</span><canvas width="256" height="48" aria-hidden="true"></canvas></div>
      </div>
      <div class="title"><span>${reel === genesisReel ? 'Genesis' : `Reel ${two(reel + 1)} / ${apolloReels.length}`}</span>
        <strong>${tape.title}</strong><span>${clock(tape.duration)}</span></div>
      <button class="wave" type="button" data-setting="audioApolloCall" aria-label="Seek exchange"
        data-tip=${seekHint} aria-description=${seekHint}
        @pointermove=${(e: PointerEvent) => { if (e.pointerType === 'mouse') { this.preview = this.nearest(e); this.refresh() } }}
        @pointerleave=${() => { this.preview = -1; this.refresh() }}
        @click=${(e: MouseEvent) => this.tuneCall(e.detail ? this.nearest(e) : this.call)}
        @keydown=${inputDispatcher.focused(this.scrub)}>
        <svg viewBox="0 0 768 76" preserveAspectRatio="none" aria-hidden="true"><path d=${traces[reel]}/></svg>
        ${tape.calls.map(mark => html`<i style=${`left:${mark.start * 100 / tape.duration}%;width:${(mark.stop - mark.start) * 100 / tape.duration}%`}></i>`)}
        <span class="head"></span>
      </button>
      <div class="cue"><span>Seek call</span><strong class="call"></strong></div>
    </section>`
  }
  private selectors() {
    const selected = startingReel(this.settings)
    const genesis = selected === genesisReel
    const call = Math.round(this.settings.audioApolloCall)
    const scan = Math.round(this.settings.audioApolloScan)
    const advice = apollo.advice.audioApolloGenesis
    return html`<div class="selectors" ?data-genesis=${genesis}>
      <div class="memory">
        <label for="mission">Mission</label>
        <select id="mission" aria-label="Mission" aria-description=${advice}
          data-tip=${advice} data-setting="audioApolloGenesis"
          @change=${(e: Event) => this.tune({ audioApolloGenesis: (e.target as HTMLSelectElement).selectedIndex, audioApolloCall: 0 })}>
          <option value="0" .selected=${!genesis}>Apollo 11</option>
          <option value="1" .selected=${genesis}>Apollo 8 · Genesis</option>
        </select>
        ${this.routing('audioApolloGenesis','Mission')}
      </div>
      ${genesis ? nothing : html`<div class="memory">
        <label for="reel">Start reel</label>
        <select id="reel" aria-label="Start reel" aria-description=${apollo.advice.audioApolloReel}
          data-tip=${apollo.advice.audioApolloReel} data-setting="audioApolloReel"
          @change=${(e: Event) => this.tune({audioApolloReel: (e.target as HTMLSelectElement).selectedIndex, audioApolloCall: 0})}>
          ${apolloReels.map((tape,i) => html`<option value=${i} .selected=${i === selected}>
            ${two(i + 1)} · ${tape.title} · Day ${tape.day}</option>`)}
        </select>
        ${this.routing('audioApolloReel','Start reel')}
      </div>`}
      <div class="memory">
        <label for="call">Start call</label>
        <select id="call" aria-label="Start call" data-tip=${apollo.advice.audioApolloCall}
          aria-description=${apollo.advice.audioApolloCall}
          @change=${(e: Event) => this.tune({ audioApolloCall: (e.target as HTMLSelectElement).selectedIndex })}>
          ${apolloTapes[selected]!.calls.map((mark,i) => html`<option value=${i} .selected=${i === call}>
            ${two(i + 1)} · ${mark.name}</option>`)}
        </select>
        ${this.routing('audioApolloCall', 'Start call')}
      </div>
      <div class="memory">
        <span>Reception</span>
        <div class="keys" role="group" data-setting="audioApolloScan" aria-label="Reception" data-tip=${apollo.advice.audioApolloScan}>
          ${labels.map((mode,i) => html`<button type="button" data-tip=${hints[i]!} aria-description=${hints[i]!}
            aria-pressed=${scan === i} @click=${() => { if (scan !== i) this.tune({ audioApolloScan: i }) }}>${mode}</button>`)}
        </div>
        ${this.routing('audioApolloScan','Reception')}
      </div>
    </div>`
  }
  protected override render() {
    const mission = apolloTapes[this.reel]?.mission
    return html`<article aria-label=${appTitles.apollo}>
      <header>
        <div class="stamp">
          <svg class="badge" width="44" height="44" viewBox="0 0 48 48" aria-hidden="true">
            <circle cx="24" cy="24" r="21" fill="#101f30" stroke="#d9c9a8" stroke-width="2"/>
            <path d="M24 4L10 37L24 28L38 37Z" fill="#f5ecdb"/>
            <path d="M24 4V28L38 37Z" fill="#ec9c52"/>
            <ellipse cx="24" cy="24" rx="23" ry="7" transform="rotate(-32 24 24)" fill="none" stroke="#f8b873" stroke-width="1.5"/>
            <path d="M13 12l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z" fill="white"/>
          </svg>
          <h3>${appTitles.apollo}</h3><b>${mission}</b><span>Air / Ground receiver</span></div>
        <preset-picker .scene=${this.scene} instant compact subject=${appTitles.apollo} .settings=${this.settings} .bank=${appBanks.apollo}></preset-picker>
      </header>
      <div class="glass">
        <section class="flight">
          <apollo-flight .reel=${this.reel} .call=${this.call}
            @choose-call=${(e: CustomEvent<number>) => this.tuneCall(e.detail)}
            @choose-reel=${(e: CustomEvent<number>) => {
            const reel = e.detail
            if (this.settings.audioApolloReel === reel && !this.settings.audioApolloCall) this.playNote(6 * reel)
            else this.tune({ audioApolloReel: reel, audioApolloCall: 0 })
          }}></apollo-flight>
          <span class="status"></span>
          <div class="receiver">
            ${this.dial('audioApollo','Level')}
            ${this.dial('audioApolloNudge','Nudge')}
          </div>
        </section>
        ${this.scope()}
      </div>
      ${this.selectors()}
      <div class="knobs">
        ${this.dial('audioApolloBass','Low cut')}
        ${this.dial('audioApolloTreble','High cut')}
        ${this.dial('audioApolloTones','Tones')}
        ${this.dial('audioApolloNoise','Static')}
        ${this.dial('audioApolloFade','Fade')}
        ${this.dial('audioApolloGap','Gap')}
      </div>
      <footer><span>NASA · Apollo ${mission} audio</span><span>APOLLO → Master</span></footer>
    </article>`
  }
}
customElements.define('apollo-studio', ApolloStudio)
