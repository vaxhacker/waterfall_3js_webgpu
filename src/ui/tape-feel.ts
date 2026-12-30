/** One preference for both wheels on this device. It never travels in a scene. */
export type TapeFeel = Readonly<{ torque: number; inertia: number; brake: number; sensitivity: number }>
export const studioFeel: TapeFeel = { torque: 50, inertia: 24, brake: 65, sensitivity: 50 }

// Equal travel on either side of centre halves or doubles scrub distance.
export function tapeSensitivity(feel: TapeFeel) {
  return 2 ** ((feel.sensitivity - 50) / 25)
}

const key = 'cascade.scrubz.v1'
let current: TapeFeel | undefined

export function readFeel(raw: unknown): TapeFeel {
  if (!raw || typeof raw !== 'object') return studioFeel
  const dial = (name: keyof TapeFeel) => {
    const value = (raw as Partial<TapeFeel>)[name]
    return typeof value === 'number' && Number.isFinite(value)
      ? Math.max(0, Math.min(100, Math.round(value))) : studioFeel[name]
  }
  return { torque: dial('torque'), inertia: dial('inertia'), brake: dial('brake'), sensitivity: dial('sensitivity') }
}

export function tapeFeel() {
  if (current) return current
  try {
    current = readFeel(JSON.parse(localStorage.getItem(key) ?? 'null'))
  } catch {
    current = studioFeel
  }
  return current
}

export function setTapeFeel(next: TapeFeel) {
  current = readFeel(next)
  try { localStorage.setItem(key, JSON.stringify(current)) } catch { /* Keep the controls usable in private windows. */ }
  return current
}
