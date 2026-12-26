import { color, colorFields, colorMix, colorPower, type ColorEffect } from './color-design'
import { colorKernel, type ColorFrame } from './color-kernel'
import { deviceKeys, type TrackId } from './insert-design'
import type { InsertFrame } from './insert-path'
import { beatOf } from './score-beat'
import { stripProcessor, stripWorklet } from './strip-worklet'

function make(effect: ColorEffect) {
  const processor = 'cascade-strip-' + effect
  const mix = colorMix[effect]
  return stripWorklet<ColorFrame>({
    processor, readings: 1, lasts: effect === 'Peak',
    source: () => stripProcessor(processor, `(rate,s)=>(${colorKernel.toString()})(rate,s,'${effect}')`),
    heard: s => s[colorPower[effect]]! < .5 && (!mix || s[mix]! > 0),
  })
}
const factories = new Map<ColorEffect, ReturnType<typeof make>>()
export function colorInsert(effect: ColorEffect, id: TrackId, output: AudioNode) {
  const factory = factories.get(effect) ?? make(effect)
  factories.set(effect, factory)
  const unit = factory(output)
  const keys = deviceKeys(id)
  const frame: ColorFrame = { audioTempo: 96 }
  function update(s: InsertFrame, open: boolean) {
    for (const k of colorFields[effect]) frame[k] = s[keys[k]] ?? color.defaults[k]
    frame.audioTempo = s.audioTempo ?? 96
    if (effect === 'TURBULENCE' && open) {
      const { step, time, seconds } = beatOf(output.context, frame.audioTempo)
      if (seconds > 0) {
        frame.audioTempo = 15 / seconds
        const phase = step - time / seconds
        if (Math.abs(phase - (frame.phase ?? 0)) > .001) frame.phase = phase
      }
    }
    unit.update(frame, open)
  }
  return { unit, update }
}
