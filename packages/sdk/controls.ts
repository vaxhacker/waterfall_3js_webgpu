// Keep the same field templates used by the studio. The caller supplies all
// labels, values, options and edit callbacks. Importing this registers no UI.
export { rangeField, rangeInput } from '../../src/ui/range-field'
export { indexedSelect, selectField } from '../../src/ui/select-field'
export { toggleButton } from '../../src/ui/toggle-button'
export { durationInput } from '../../src/ui/duration-input'

export type RangeOptions = Parameters<typeof import('../../src/ui/range-field').rangeInput>[0]
export type SelectOptions = Parameters<typeof import('../../src/ui/select-field').selectField>[0]
export type ToggleOptions = Parameters<typeof import('../../src/ui/toggle-button').toggleButton>[0]
export type DurationOptions = Parameters<typeof import('../../src/ui/duration-input').durationInput>[0]
