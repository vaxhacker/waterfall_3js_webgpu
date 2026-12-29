import { html, svg } from 'lit'
import type { ChantReading } from '@waterfallsim/studio/scene/chant'
import { chantLine, chantStyle, type ChantSettings } from '@waterfallsim/studio/scene/chant-score'

/** Adjacent call and reply on a single time axis. Each entry retains its
 * rest so the cursor can follow the current note even after a tempo edit. */
export function chantPreview(s: ChantSettings, pair: number) {
  const call = chantLine(s, pair)
  const answer = chantLine(s, pair + 1)
  const pitches = [...call.events, ...answer.events].map(event => event.pitch)
  const harmony = s.audioChantHarmony ? call.harmony : 0
  const bottom = Math.min(...pitches) + Math.min(harmony, 0)
  const top = Math.max(...pitches) + Math.max(harmony, 0)
  // The signed harmony can extend either end of the range. Centring 51 units on y
  // = 36 leaves 8 clear at both edges after allowing for the 5-unit note. The
  // eight-semitone minimum caps the spacing of a narrow phrase.
  const pitchY = (pitch: number) => 36 - 51 * (pitch - (top + bottom) / 2) / Math.max(8, top - bottom)
  const duration = (line: typeof call) => line.events.reduce((t, e) => t + e.duration, line.pause)
  const split = duration(call), reply = duration(answer)
  const x = (t: number) => t / (split + reply) * 300
  const notes = [call, answer].map(line => {
    let t = line.reply ? split : 0
    const events = line.events.map(event => {
      const at = t
      t += event.duration
      return { at, ...event }
    })
    return { events, rest: { at: t, duration: line.pause } }
  })
  const title = chantStyle(s).name
  const graphic = html`
    <div class="stave">
      <svg viewBox="0 0 300 72" preserveAspectRatio="none" role="img" aria-label=${`${title} · call and answer`}>
        <path d="M0 12H300M0 24H300M0 36H300M0 48H300M0 60H300" stroke="#f8e8eb22"></path>
        <path d=${`M${x(split)} 3v66`} stroke="#fef9eead" stroke-dasharray="2 3"></path>
        ${notes.map(({ events }, i) => svg`
          <g class=${i ? 'answer' : 'call'} opacity=${i ? s.audioChantReply / 100 : 1}>
            ${events.map(({ at, pitch, duration }) => {
              const length = Math.max(1, x(duration) - 2.5)
              return svg`
                <rect x=${x(at)} y=${pitchY(pitch) - 2.5} width=${length} height="5" rx="2.5"></rect>
                <rect x=${x(at)} y=${pitchY(pitch + harmony) - 1.5} width=${length} height="3" rx="1.5"
                  opacity=${s.audioChantHarmony / 125}></rect>
              `
            })}
          </g>
        `)}
      </svg>
      <i class="cursor" hidden></i>
    </div>
    <div class="parts">
      <span class="call">Call · ${split.toFixed(1)} s</span>
      <span class="answer">Answer · ${s.audioChantReply ? `${reply.toFixed(1)} s` : 'off'}</span>
    </div>
  `
  function position(reading: ChantReading) {
    if (reading.line === undefined || reading.phase === undefined) return
    const side = notes[reading.line - pair]
    if (!side) return
    const item = reading.note === undefined ? side.rest : side.events[reading.note]
    // The plot is 300 units wide, so three units are 1%. A tempo change scales
    // both the elapsed time and the span in x by the same factor. A held phase
    // keeps its place even through a rest.
    if (item) return x(item.at + reading.phase * item.duration) / 3
  }
  return { pair, graphic, position }
}
