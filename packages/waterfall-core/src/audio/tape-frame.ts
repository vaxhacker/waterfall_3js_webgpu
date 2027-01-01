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
  // Compact cassette alignment. Only machines 7 and up use these fields.
  ShellRate: 0, ShellStock: 0,
  ShellSpeed: 1,
  ShellEncode: 0,
  ShellDecode: 0,
  ShellEq: 0,
  ShellTracking: 0,
  ShellLink: 100,
  ShellHx: 0,
  ShellMemory: 12,
  ShellBass: 100,
  ShellLift: 0,
  ShellLeak: 100,
  ShellWow: 100,
  ShellMotor: 100,
  ShellFlutter: 100,
  ShellWander: 4,
  ShellScrape: 3,
  ShellPack: 28,
  ShellHiss: 0,
  ShellBed: 1,
  ShellModNoise: 8,
  ShellMains: 0,
  ShellHum: -68,
  ShellDrop: 0,
  ShellDepth: 55,
  ShellLength: 40,
  ShellWrinkle: 0,
  ShellPrint: -80,
  ShellSeed: 424,
  ShellCeiling: 0,
  ShellSol: 0,
  ShellWidth: 0.597,
  ShellPitch: 0.902,
  ShellGap: 0,
  ShellBumpHz: 72,
  ShellBandwidth: 100,
  ShellMotorHz: 6.73,
  ShellFlutterHz: 38,
  ShellWowBalance: 64,
  ShellDriftHz: 0.187,
  ShellScrapeHz: 310,
  ShellHissHz: 11000,
  ShellGrainHz: 600,
  ShellRelease: 159,
  ShellBuzz: 23,
  ShellPrintHz: 600,
  ShellEdge: 100,
  ShellMonitor: 0,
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
