/** Stop an envelope where it is. Firefox has no cancelAndHoldAtTime. */
export function hold(param: AudioParam, now: number) {
  if (param.cancelAndHoldAtTime) param.cancelAndHoldAtTime(now)
  else {
    const value = param.value
    param.cancelScheduledValues(now)
    param.setValueAtTime(value, now)
  }
}
