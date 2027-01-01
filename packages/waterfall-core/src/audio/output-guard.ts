// A coherent return can push reconstructed peaks above full scale even
// when every stored sample fits. Leave extra room around loud attacks.
// This static transfer reduces that risk. It cannot bound every waveform.
export const guardKnee = 37 / 64
export function outputGuardCurve(knee = guardKnee) {
  // The knee falls exactly on a table entry. Interpolation below it is unity.
  // The positive knee is table index 2048 + 2048 × 37/64 = 3232. tanh starts with
  // slope 1, so the shoulder meets the straight line smoothly. As tanh tends to 1
  // the output tends to 38/64, about −4.53 dBFS.
  const width = 1 / 64
  return Float32Array.from({ length: 4097 }, (_, i) => {
    const x = i / 2048 - 1
    const excess = Math.abs(x) - knee
    return excess <= 0 ? x : Math.sign(x) * (knee + width * Math.tanh(excess / width))
  })
}
