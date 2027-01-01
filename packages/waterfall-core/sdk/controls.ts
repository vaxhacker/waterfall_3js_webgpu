// Keep the same field templates used by the studio. The caller supplies all
// labels, values, options and edit callbacks. Importing this registers no UI.
export { rangeField, rangeInput } from '@waterfallsim/sdk/controls/range'
export { indexedSelect, selectField } from '@waterfallsim/sdk/controls/select'
export { toggleButton } from '@waterfallsim/sdk/controls/toggle'
export { colorPicker } from '@waterfallsim/sdk/controls/color'
export { durationInput } from '@waterfallsim/sdk/controls/duration'

export type RangeOptions = Parameters<typeof import('@waterfallsim/sdk/controls/range').rangeInput>[0]
export type SelectOptions = Parameters<typeof import('@waterfallsim/sdk/controls/select').selectField>[0]
export type ToggleOptions = Parameters<typeof import('@waterfallsim/sdk/controls/toggle').toggleButton>[0]
export type ColorOptions = Parameters<typeof import('@waterfallsim/sdk/controls/color').colorPicker>[0]
export type DurationOptions = Parameters<typeof import('@waterfallsim/sdk/controls/duration').durationInput>[0]
