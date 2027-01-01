// Two attractors per octave, measured in semitones relative to the
// shared root. The derivative stays positive. No quantized steps or jumps.
const fifth = 12 * Math.log2(3 / 2)
const width = 1.85

function bend(value: number) {
  const octave = Math.round(value / 12) * 12
  const dominant = Math.round((value - fifth) / 12) * 12 + fifth
  const distance = value - (Math.abs(value - octave) < Math.abs(value - dominant) ? octave : dominant)
  // Adjacent centres are at least 12 − 12 log₂(3/2) ≈ 4.98 semitones apart. Two
  // 1.85-wide shoulders fit in that gap, so switching to the nearer centre happens
  // where both pulls are zero.
  const x = Math.min(1, Math.abs(distance) / width)
  // Inside the shoulder the slope is 1 − .79(1 − x²)(1 − 5x²). It bottoms out at
  // .21 on the note, peaks at 1.632 where x² = .6 and returns to 1 at the edge.
  // Even a slow drag keeps moving in the same direction.
  return value - .79 * distance * (1 - x*x)**2
}

/** Invert once on press so an arbitrary detuning survives a zero-length gesture. */
export function harmonicDrag(hz: number, root: number) {
  const at = 12 * Math.log2(hz / root)
  // The pull moves pitch by less than width, so this interval brackets the unique
  // inverse. After 32 halvings it spans 3.7 / 2³² ≈ 8.6 × 10⁻¹⁰ semitones.
  let a = at - width, b = at + width
  for (let i=0; i<32; i++) {
    const mid = (a+b)/2
    if (bend(mid) < at) a=mid
    else b=mid
  }
  const origin=(a+b)/2
  return (semitones: number) => {
    if (semitones === 0) return hz
    const target=root * 2**(bend(origin+semitones)/12)
    return Math.max(45,Math.min(3600,Math.round(target*10)/10))
  }
}
