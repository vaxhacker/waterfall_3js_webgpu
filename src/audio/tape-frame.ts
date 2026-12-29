/**
 * A stationary stereo transfer, suitable as the starting point in a host
 * without the WaterfallSim settings catalog. This still runs the playback
 * filters at 15 IPS. Use MediumOff to audition just the electronics.
 *
 * Copy once per stream and edit the copy between blocks. Two independent
 * decks may read one frame, but they must never share their sample history.
 * The console owns group membership, bypass, routing and meter visibility.
 */
export const neutralTape = Object.freeze({
  // Record and replay drives in dB. The sockets are independent. Bias
  // and sag of a tube are percentages of a nominal circuit operating point.
  TubePre: 0, TubePost: 0, RecordValve: 0, PlayValve: 0, ValveBias: 100, ValveSag: 60,
  // Speed is in inches per second, bump in dB, oxide and motor depths in %.
  Speed: 15, Stock: 0, Bias: 0, Bump: 0, Saturation: 0, Wow: 0, Flutter: 0, Warble: 0,
  Wear: 0, Hiss: 0, Trim: 0, Mix: 100,
  // Recorder type and DAT word clock. Zero retains the original transfer.
  Machine: 0, Digital: 0,
  // Quality steps select 2×, 4× and 8×. Reference is in dBFS RMS,
  // Flux in nWb/m. Zero headroom disables the extra circuit limit.
  Quality: 0, Profile: 0, Record: 0, Makeup: 0, Headroom: 0, Reference: -18,
  Flux: 320, Clip: 0, MediumOff: 0, RecEQ: 0, ReproEQ: 0, Emphasis: 0,
  // All distances are µm except track width (mm). Tilt is in arc minutes.
  WriteGap: 7, ReadGap: 3, Thickness: 11, Spacing: .2, Width: 2.575, Azimuth: 0,
  Noise: 0, Asperity: 0, Leak: 0, Encode: 0, Decode: 0,
  // Manual pressure is signed percent, sweep in seconds, offset in ms.
  Flange: 0, Pressure: 0, Sweep: 2, Range: 5, Invert: 0, Throw: 0,
})

export type TapeFrame = Record<keyof typeof neutralTape, number>
