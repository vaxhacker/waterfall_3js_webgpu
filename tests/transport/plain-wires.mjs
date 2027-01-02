// The least of a Web Audio graph. For tests that book gates or players on a bare
// clock and never listen to the sound, but whose tracks still need a fader.

/** Give a clock gain nodes that keep their value and carry nothing. A target or a
 * ramp is read as if it had arrived. */
export function withGains(clock) {
  const param = () => {
    const set = function (value) { this.value = value }
    return { value: 1, cancelScheduledValues() {}, setValueAtTime: set, setTargetAtTime: set, linearRampToValueAtTime: set }
  }
  const node = () => ({ context: clock, gain: param(), connect: to => to, disconnect() {} })
  return Object.assign(clock, { createGain: node })
}
