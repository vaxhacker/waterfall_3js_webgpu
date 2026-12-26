// Simulation timestamp in seconds. Camera frames may see one blow more
// than once, including when the same frame is rendered for both eyes.
export type HammerBlow = { at: number; pan: number; size: number }
type Strike = (begin: number, end: number, length: number, level: number, pan: number) => void

export function forgeBell(strike: Strike, attack?: (gain: number, pan: number) => void) {
  let last = -Infinity
  return (impact: HammerBlow | undefined, volume: number, width: number, root: number) => {
    if (!impact || Math.abs(impact.at - last) < 0.001) return
    last = impact.at
    if (!volume) return
    const pan = impact.pan * width * 0.01
    const gain = volume * 0.01
    attack?.(gain, pan)
    // A short body knock excites three inharmonic modes. At workshop
    // scale the longest ring is two octaves above the scene root.
    const pitch = Math.min(2350, 4 * root * Math.sqrt(1.5 / Math.max(0.32, impact.size)))
    strike(173, 65, 0.21, gain * 0.37, pan)
    strike(pitch * 1.011, pitch, 1.47, gain * 0.16, pan)
    strike(pitch * 2.736, pitch * 2.736, 0.82, gain * 0.092, pan)
    strike(pitch * 4.37, pitch * 4.29, 0.36, gain * 0.076, pan)
  }
}
