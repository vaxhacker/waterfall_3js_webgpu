import { dialsOf, switcherDials, type Switcher, type SwitcherDial } from '../sim/switcher'
import { rangeField } from './range-field'

export function videoFields(value: Switcher, set: (key: SwitcherDial, next: number) => void) {
  return dialsOf(value.name).map((key) => {
    const [, label, min, max, unit, tip] = switcherDials[key]
    return rangeField({ label, value: value[key], min, max, step: 1, unit, tip, change: (next) => set(key, next) })
  })
}
