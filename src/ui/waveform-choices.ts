import { svg } from 'lit'
import { waveform } from '@waterfallsim/studio/scene/modulation'
import { shapes, type Channel } from '@waterfallsim/studio/scene/settings'
import type { FaceChoice } from '@waterfallsim/studio/ui/face-picker'

type Shape = typeof shapes[number]
const menu = new Map<Channel, readonly FaceChoice<Shape>[]>()

function trace(shape: Shape, id: Channel) {
  const random = !['Sine', 'Triangle', 'Saw', 'Square', 'Clock pulse'].includes(shape)
  const periods = random ? 8 : 2
  const samples = shape === 'Clock pulse' || shape === 'Probability gate' ? 4 : shape === 'Hold' || shape === 'Logistic map' ? 1 : shape === 'Square' || shape === 'Triangle' ? 2
    : shape === 'Saw' ? 1 : random ? 12 : 48
  const count = periods * samples
  const x = (i: number) => 4 + i * 96 / count
  const y = (phase: number) => Number((18 - waveform(shape, id, phase) * 12).toFixed(2))
  let line = 'M4 ' + y(0)
  for (let i = 1; i <= count; i++) {
    if (['Square', 'Clock pulse', 'Probability gate', 'Logistic map', 'Hold'].includes(shape)) {
      line += 'H' + x(i)
      if (i < count) line += 'V' + y(i / samples)
    } else if (shape === 'Saw') {
      line += `L${x(i)} ${y(i - .00001)}`
      if (i < count) line += 'V' + y(i)
    } else line += `L${x(i)} ${y(i / samples)}`
  }
  return line
}

function phosphor(d: string, compact = false) {
  return svg`<svg class="wave" viewBox="0 0 104 36" preserveAspectRatio="none" aria-hidden="true" fill="none" stroke="currentColor">
    <path d="M4 18H100 M52 3V33" stroke-opacity=".26" />
    <path d=${d} fill="none" stroke="currentColor" stroke-width=${compact ? 5 : 6} stroke-opacity=".12"/>
    <path class="curve" d=${d} fill="none" stroke="currentColor" stroke-width=${compact ? 3.5 : 1.75}
      stroke-linejoin="round" stroke-linecap="round"/>
  </svg>`
}

export function waveformChoices(id: Channel) {
  const ready = menu.get(id)
  if (ready) return ready
  const choices = shapes.map(shape => {
    const line = trace(shape, id)
    return { id: shape, label: shape, thumbnail: phosphor(line, true), diagram: phosphor(line) }
  })
  menu.set(id, choices)
  return choices
}
