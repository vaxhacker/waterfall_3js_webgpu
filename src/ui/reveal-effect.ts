import type { LitElement } from 'lit'
import type { EchoDevice } from '@waterfallsim/studio/ui/echo-device'
import type { Equalizer } from '@waterfallsim/studio/ui/equalizer'
import type { Field } from '@waterfallsim/studio/ui/fields'
import type { ReverbDevice } from '@waterfallsim/studio/ui/reverb-device'
import { revealSetting, type Landing } from '@waterfallsim/studio/ui/reveal'

/** Turn the devices of a rack to the band, page or tap that holds a setting,
 * then bring its control into view. `reverb` finds the unit to turn, for a
 * setting of a reverb. */
export async function revealEffect(rack: LitElement, field: Field, reverb?: string): Promise<Landing> {
  const { renderRoot } = rack
  const eq = renderRoot.querySelector<Equalizer>('eq-studio')
  if (eq) {
    await eq.updateComplete
    eq.selectBand(field)
  }
  if (reverb) {
    const room = renderRoot.querySelector<ReverbDevice>(reverb)
    if (!room) return false
    await room.updateComplete
    room.inspect(field)
  }
  const echo = renderRoot.querySelector<EchoDevice>('echo-device')
  if (echo) {
    await echo.updateComplete
    echo.inspect(field)
  }
  const found = await revealSetting(rack, field)
  const gate = found ? undefined : eq?.gate(field)
  return gate && await revealSetting(rack, gate.focus) ? gate.hint ?? true : found
}
