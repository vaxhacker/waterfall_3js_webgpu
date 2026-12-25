// Two attractors per octave, measured in semitones relative to the
// shared root. The derivative stays positive. No quantized steps or jumps.
const fifth = 12 * Math.log2(3 / 2)
const width = 1.85

function bend(value: number) {
  const octave = Math.round(value / 12) * 12
  const dominant = Math.round((value - fifth) / 12) * 12 + fifth
  const distance = value - (Math.abs(value - octave) < Math.abs(value - dominant) ? octave : dominant)
  const x = Math.min(1, Math.abs(distance) / width)
  return value - .79 * distance * (1 - x*x)**2
}

/** Invert once on press so an arbitrary detuning survives a zero-length gesture. */
export function harmonicDrag(hz: number, root: number) {
  const at = 12 * Math.log2(hz / root)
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
