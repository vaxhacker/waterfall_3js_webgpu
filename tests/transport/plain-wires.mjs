// The least of a Web Audio graph. For tests that book gates or players on a bare
// clock and never listen to the sound, but whose tracks still need a fader.

/** Give a clock gain nodes that keep their value and know where they lead. A target or
 * a ramp is read as if it had arrived. */
export function withGains(clock) {
  const param = () => {
    const set = function (value) { this.value = value }
    return { value: 1, cancelScheduledValues() {}, setValueAtTime: set, setTargetAtTime: set, linearRampToValueAtTime: set }
  }
  const node = () => {
    const links = new Set()
    return {
      context: clock, gain: param(), links,
      connect(to) { links.add(to); return to },
      disconnect(to) { if (to) links.delete(to); else links.clear() },
    }
  }
  return Object.assign(clock, { createGain: node })
}

/** Whether a sound gets from one node to another, past no gain that is shut. */
export const reaches = (from, to) =>
  from === to || (from.gain?.value !== 0 && [...(from.links ?? [])].some(next => reaches(next, to)))
