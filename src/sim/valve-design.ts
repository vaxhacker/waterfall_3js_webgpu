/** Common operating ranges wherever a stage appears. Position, model and
 * drive belong to each device. Bias and Sag have the same physical meaning. */
export const valveModels = ['Original', '12AX7', '12AU7'] as const
export const valveBias = [100, 'Cathode', 50, 200, 1, '%',
  'Change the cathode resistor. At 100% the 12AX7 uses 1.5 kΩ and the 12AU7 uses 1.2 kΩ. Listen for a change in headroom.'] as const
export const valveSag = [60, 'Sag', 0, 100, 1, '%',
  'Raise the supply resistance. A strong transient changes the voltage available to the next note. At zero the supply holds steady.'] as const
export const gridDrive = [12, 'Grid', 0, 36, .1, 'dB',
  'Push the grid harder. At high settings its input capacitor can hold charge and soften the next note.'] as const
export const valveModel = [0, 'Valve', 0, 2, 1, '',
  'Choose a common-cathode circuit. Try the high-gain 12AX7 for sharp breakup or the 12AU7 for more headroom. Original keeps the previous sound.'] as const
