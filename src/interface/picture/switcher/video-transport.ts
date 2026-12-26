import { html, nothing } from 'lit'
import type { Crossfader } from '../../../simulation/scenes/crossfader/crossfader'
import { beatLengths } from '../../../simulation/picture/switcher/switcher'

/** Transport controls on the A/B rail. State belongs to the mix. */
export function videoKeys(mix: Crossfader, changed: () => void) {
  const run = () => {
    if (mix.running) mix.stop()
    else mix.play()
    changed()
  }
  const busy = mix.running
  return html`<button type="button" class="take" title="Jump to the other end immediately"
      @click=${() => { mix.take(); changed() }}>${mix.nextAction}</button>
    <button type="button" class="auto" aria-pressed=${busy}
      title=${busy ? 'Hold here and cancel any waiting move' : mix.loop ? 'Run the A/B loop' : 'Run once to the other end'}
      @click=${run}>${busy ? 'Stop' : mix.loop ? 'Loop' : 'Auto'}</button>`
}

export function videoLength(mix: Crossfader, changed: () => void) {
  if (!mix.switcher) return nothing
  return html`<label class="length">Length
    <select aria-label="Length of a move" @change=${(e: Event) => {
      mix.switchTo({ beats: Number((e.currentTarget as HTMLSelectElement).value) })
      changed()
    }}>
      ${beatLengths.map(n => html`<option value=${n} .selected=${n === mix.switcher?.beats}>
        ${n ? `${n} ${n === 1 ? 'beat' : 'beats'}` : 'In seconds'}</option>`)}
    </select></label>`
}
export function videoTime(mix: Crossfader) {
  const tempo = mix.moveTempo
  return html`<span class="duration" role="status">${mix.waiting ? 'Waiting for beat · ' : ''}${mix.passTime.toFixed(2)} s
    ${tempo > 0 ? `at ${Math.round(tempo)} BPM` : '· no tempo'}</span>`
}
