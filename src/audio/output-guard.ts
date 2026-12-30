// A coherent return can push reconstructed peaks above full scale even
// when every stored sample fits. Leave extra room around loud attacks.
// This static transfer reduces that risk. It cannot bound every waveform.
export const guardKnee = 37 / 64
export function outputGuardCurve(knee = guardKnee) {
  // The knee falls exactly on a table entry. Interpolation below it is unity.
  // The positive knee is table index 2048 + 2048 × 37/64 = 3232. tanh starts with
  // slope 1, so the shoulder meets the straight line smoothly. As tanh tends to 1
  // the output tends to 38/64, about −4.53 dBFS.
  // Build both sides together when the mixer and limiter worklet start.
  // The middle entry is already zero.
  const width = 1 / 64, curve = new Float32Array(4097)
  for (let i = 1; i <= 2048; i++) {
    const x = i / 2048
    const excess = x - knee
    const y = excess <= 0 ? x : knee + width * Math.tanh(excess / width)
    curve[2048 + i] = y
    curve[2048 - i] = -y
  }
  return curve
}
