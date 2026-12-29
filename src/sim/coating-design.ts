/** The Tape heads and Studio 15 use the same coating and field units. */
export const tapeStocks = ['Original', 'Ferric', 'High output'] as const
export const tapeStock = [0, 'Tape stock', 0, 2, 1, '',
  'Choose the original response or a hysteresis model. Ferric bends sooner. High output leaves more room for peaks. Raise Saturation to hear the coating.'] as const
export const tapeBias = [0, 'Bias', -100, 100, .1, '%',
  'Lower bias for grain and brighter edges. Higher bias softens the top end and cleans up low levels.'] as const
export const tapeSaturation = [28, 'Saturation', 0, 100, .1, '%',
  'Round loud transients with magnetic saturation. Push higher for distortion. Zero keeps the recording stage linear.'] as const
