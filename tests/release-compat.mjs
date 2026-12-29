import { isDeepStrictEqual } from 'node:util'

// Check presence first. Even undefined can be an authored value, and a
// prototype property won't survive the next save.
export function changedSettings(saved, loaded, equivalent = () => false) {
  return Object.keys(saved).filter(key => !Object.hasOwn(loaded, key) ||
    (!isDeepStrictEqual(saved[key], loaded[key]) && !equivalent(key, saved[key], loaded[key])))
}

// The labels can move about in a panel. A stored position still has to
// name the same thing. Report just the first drift in each bank.
export function firstShift(before, after) {
  const index = before.findIndex((key, i) => key !== after[i])
  if (index >= 0) return { index, expected: before[index], actual: after[index] }
}
