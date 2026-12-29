/** Voicings for the shared physical tape stages. Values are relative to
 * the original alignment. They are tuning choices, not factory measurements.
 * Head geometry changes the bump frequency and gap loss. Record EQ changes
 * which frequencies reach saturation first, before complementary replay EQ.
 * Stability scales the common motor modulation, never the stereo image. */
export function recorderProfiles() {
  function deck(bump: number, gap: number, emphasis: number, flux: number,
    remanence: number, motion: number, compander = 0) {
    return { bump, gap, emphasis, flux, remanence, motion, compander }
  }
  return [
    deck(1, 1, 1, 1, 1, 1),                 // Original
    deck(1.08, 1.06, 1.14, 1.16, 1.25, .86), // A800 multitrack
    deck(.86, .95, .82, .93, 1.35, .73),     // A80
    deck(.78, 1.23, .72, .72, .62, .42),     // ATR-102 two track
    deck(1.27, .91, 1.29, 1.31, 1.18, 1.1),  // 38 narrow track
    deck(1.63, 1.52, 1.48, 1.52, 1.42, 1.22, 5), // 424, Type II noise reduction
    deck(1, 1, 1, 1, 1, 0),                 // PCM-R500 parks the motor
  ]
}
