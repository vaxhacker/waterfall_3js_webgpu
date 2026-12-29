/** Amplitude and power are ratios to a reference. A normalized sample
 * magnitude of 1 is 0 dBFS. A gain of 1 is a 0 dB change. Never clamp a
 * physical reading to the bottom or top of a particular display. */
export const amplitudeDb = (amplitude: number) => amplitude > 0 ? 20 * Math.log10(amplitude) : -Infinity
export const powerDb = (power: number) => power > 0 ? 10 * Math.log10(power) : -Infinity
export const dbAmplitude = (db: number) => 10 ** (db / 20)

/** The response curve has a finite floor. This limit applies to
 * filter gain only, never to a measured signal or FFT line. */
export const eqResponseDb = (gain: number) => amplitudeDb(Math.max(1e-6, gain))
export const eqFloorDb = eqResponseDb(0)

/** The default range is shared by the EQ plots and Spectra. Only drawing clips. */
export const spectrumDepth = 96
export const dbPosition = (db: number, depth = spectrumDepth) => Math.max(0, Math.min(1, 1 + db / depth))
