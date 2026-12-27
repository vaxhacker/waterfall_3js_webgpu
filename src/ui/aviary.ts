import { appTitles } from '../app-titles'
import { channelIndicator } from './channel-indicator'
import { channelStatus } from './channel-status'
import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { appBanks } from './app-banks'
import { arrive, silent } from '../sim/arrival'
import { birdRecordings, firstRecording, recordedPhrase, songNames, songPhrase, wildlife } from '../sim/wildlife'
import { InstrumentPanel } from './instrument-panel'
import './aviary-pair'
import styles from './styles/aviary.css'

const groups = [...new Set(birdRecordings.map(bird => bird.group))].map(group => ({
  group,
  choices: birdRecordings.flatMap((bird, i) => bird.group === group ? [{ ...bird, value: firstRecording + i }] : []),
}))

const plumage = html`<svg viewBox="0 0 56 46" width="49" height="40" fill="currentColor" aria-hidden="true">
  <path d="M19 27C17 16 8 9 2 7Q11 23 19 27M6 4Q22 8 25 26Q23 25 6 4"/>
  <path d="M2 2Q19 1 29 22Q35 11 44 18L56 19L44 21Q37 29 25 32L9 44L19 32L6 36Q15 30 19 30L29 26Q22 9 2 2" />
  <circle cx="40" cy="18" r="1.1" fill="#123b32"/>
</svg>`
const addHint = 'Add three macaws. Keep existing levels and mappings. Start silent, unmapped controls at 44% volume and 65% chance.'
const shared = 'Distance and Seed affect songbirds and crickets on separate strips. Distant calls and macaw flybys keep their own timing and sound.'

export class AviaryStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]

  private status(layers: number) {
    const s = this.settings
    return channelStatus(s, this.running, 'Birds', layers ? '' : 'Raise Song or Calls', 'Birds strip', this.outputs)
  }

  // Illustrate the seeded first phrase. This is a preview of its shape,
  // independent of the live scheduler and the current level.
  private contour() {
    const bird = birdRecordings[Math.round(this.settings.audioSongType) - firstRecording]
    if (bird) {
      const calls = recordedPhrase(this.settings, 0, bird)
      const last = calls.at(-1)!
      const length = last.when + last.length
      const x = (t: number) => 4 + 136 * t / length
      const credit = bird.credit === 'Legowelt' ? 'Legowelt synth mix' : 'Field recording by ' + bird.credit
      const tip = `${bird.name} · ${credit}. First phrase at this Seed, ${length.toFixed(2)} s. Gold marks the answer.`
      return html`<svg class="contour" viewBox="0 0 144 48" preserveAspectRatio="none" role="img"
        aria-label=${tip} data-tip=${tip}>
        <path d="M0 24H144M36 0V48M72 0V48M108 0V48" fill="none" stroke="#f1e2bc23" />
        ${calls.map(({ when, length, level, clip }, i) => svg`<path stroke=${i ? 'var(--gold)' : 'currentColor'}
          stroke-width=${Math.max(0.6, (x(length) - 4) / clip.peaks.length * 0.8)} stroke-linecap="round"
          d=${clip.peaks.map((p, j) => {
            const h = Math.max(0.4, p * level * 0.29)
            return `M${x(when + length * (j + 0.5) / clip.peaks.length)} ${24 - h}v${2 * h}`
          }).join('')}/>`)}
      </svg>`
    }
    const notes = songPhrase(this.settings, 0)
    const length = notes.reduce((end, n) => Math.max(end, n.when + n.length), 0)
    const x = (t: number) => 5 + 134 * t / Math.max(2.5, length)
    const y = (hz: number) => 44 - 6.8 * Math.log2(hz / 120)
    return html`<svg class="contour" viewBox="0 0 144 48" preserveAspectRatio="none" aria-hidden="true"
      data-tip=${`First phrase at this Seed, ${length.toFixed(2)} s. The curve follows pitch. A softer line marks the answer if there is one.`}>
      <path d="M0 12H144M0 24H144M0 36H144M36 0V48M72 0V48M108 0V48" fill="none" stroke="#f1e2bc23" />
      ${notes.map(n => svg`<path
        d=${`M${x(n.when)} ${y(n.from)}Q${x(n.when + n.length / 2)} ${y(n.turn)} ${x(n.when + n.length)} ${y(n.to)}`}
        fill="none" stroke="currentColor" stroke-width=${1.5 + n.level} opacity=${n.level + 0.1} stroke-linecap="round"/>`)}
    </svg>`
  }

  private phrase() {
    const s = this.settings
    const phrase = Math.round(s.audioSongType)
    const hint = wildlife.advice.audioSongType
    return html`<div class="phrase">
      <select aria-label="Bird phrase" aria-description=${hint} data-tip=${hint} data-setting="audioSongType"
        @change=${(e: Event) => {
          const value = Number((e.currentTarget as HTMLSelectElement).value)
          if (value === phrase) return
          const patch = { audioSongType: value }
          this.tune(value >= firstRecording && silent(this.own, 'audioBirdsong')
            ? arrive(this.own, 'audioBirdsong', '', patch, undefined, this.scene) : patch)
        }}>
        <optgroup label="Synth phrases">
          ${songNames.map((name, i) => html`<option value=${i + 1} .selected=${i + 1 === phrase}>${name}</option>`)}
        </optgroup>
        ${groups.map(({ group, choices }) => html`<optgroup label=${group}>
          ${choices.map(bird => html`<option value=${bird.value} .selected=${phrase === bird.value}
            aria-label=${bird.name} title=${bird.name}>${bird.label}</option>`)}
        </optgroup>`)}
      </select>
      ${guard([phrase, s.audioSongPitch, s.audioSongPace, s.audioSongReply, s.audioNatureSeed],
        () => this.contour())}
      ${this.routing('audioSongType', 'Bird phrase')}
    </div>`
  }

  private flybys() {
    const s = this.settings
    const count = Math.round(s.birds)
    if (!count) return html`<span>${s.flight ? 'No flock' : 'Flight stopped'}</span><button type="button" class="add" data-tip=${addHint}
      aria-label="Add three calling macaws to scene" aria-description=${addHint}
      @click=${() => this.editOwn({
        birds: 3,
        ...(!this.own.audioMacaw && !this.modulated('audioMacaw') ? { audioMacaw: 44 } : {}),
        ...(!this.own.audioMacawChance && !this.modulated('audioMacawChance') ? { audioMacawChance: 65 } : {}),
      })}>
      Add 3 to scene</button>`
    const state = !s.audioMacaw ? 'Raise Macaws' : !s.audioMacawChance ? 'Raise Chance'
      : !s.flight ? 'Flight stopped' : 'At crossings'
    return html`<span>${count} ${count === 1 ? 'bird' : 'birds'} · ${state}</span>`
  }

  protected override render() {
    const s = this.settings
    const layers = Number(s.audioBirdsong > 0) + Number(s.audioCalls > 0)
      + Number(!!(Math.round(s.birds) && s.flight && s.audioMacaw && s.audioMacawChance))
    const block = this.status(layers)
    const bird = birdRecordings[Math.round(s.audioSongType) - firstRecording]
    const own = this.own
    const other = own.audioCalls || (Math.round(own.birds) && own.flight && own.audioMacaw && own.audioMacawChance)
    return html`<div class="case">
      <header>
        <h2>${plumage}<strong>${appTitles.birds}</strong></h2>
        ${channelIndicator(s, 'Birds', block, `${layers} ${layers === 1 ? 'layer' : 'layers'} enabled`)}
        <preset-picker .scene=${this.scene} instant compact subject="Birds" .bank=${appBanks.birds} .level=${other ? undefined : 'audioBirdsong'} .settings=${this.own}
          hint="Keep levels you set, Distance, Seed and scene birds."></preset-picker>
      </header>
      <aviary-pair .scene=${this.scene} .base=${this.own} .pan=${s.audioSongPan} .spread=${s.audioSongWidth}></aviary-pair>
      <section class="song" aria-label="Songbirds">
        <h3>Songbirds
          <span>${!s.audioBirdsong ? 'Raise Song to hear phrases'
            : Math.abs(s.audioSongPan) === 100 ? 'Pan inward to hear Spread' : bird?.name ?? 'Edits shape the next phrase'}</span>
        </h3>
        <div class="voices">
          ${this.phrase()}
          <div class="knobs">
            ${this.dial('audioBirdsong', 'Song')}
            ${this.dial('audioSongPitch', 'Pitch')}
            ${this.dial('audioSongPace', 'Speed')}
            ${this.dial('audioSongGap', 'Interval')}
            ${this.dial('audioSongReply', 'Answer')}
            ${this.dial('audioSongPan', 'Pan')}
            ${this.dial('audioSongWidth', 'Spread')}
          </div>
        </div>
      </section>
      <div class="banks">
        <section class="calls" aria-label="Distant calls">
          <h3>Distant calls <span>${s.audioCalls ? 'Across banks' : 'Raise Calls'}</span></h3>
          <div class="knobs">${this.dial('audioCalls', 'Calls')}${this.dial('audioCallGap', 'Spacing')}</div>
        </section>
        <section class="wildlife" aria-label="Shared wildlife">
          <h3 data-tip=${shared}>Wildlife <span>Songbirds + crickets${!s.audioCrickets && !s.audioBirdsong ? ' off' : ''}</span></h3>
          <div class="knobs">${this.dial('audioNatureDistance', 'Distance')}${this.dial('audioNatureSeed', 'Seed')}</div>
        </section>
        <section class="flight" aria-label="Macaw flybys">
          <h3>Flybys ${this.flybys()}</h3>
          <div class="knobs">${this.dial('audioMacaw', 'Macaws')}${this.dial('audioMacawChance', 'Chance')}</div>
        </section>
      </div>
    </div>`
  }
}
customElements.define('aviary-studio', AviaryStudio)
