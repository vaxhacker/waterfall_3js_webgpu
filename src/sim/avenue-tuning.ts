import { defineTuning, parameter as p, type DspChanges } from '@waterfallsim/studio/scene/dsp-tuning'

/** All three detector types use the same controls. Ratio is a 1–100 dial.
 * Travel and exponents let the low end respond differently from full ratio. */
function compressor(
  label: string, threshold: number, knee: number, slope: number, lift: number, drive: number,
) {
  return { label, parameters: {
    thresholdDb: p('Threshold', 'dBFS', threshold, -60, 0, 0.1, 'Centre of the knee at full ratio.'),
    kneeDb: p('Knee width', 'dB', knee, 0.1, 40, 0.1, 'Width of the transition into compression.'),
    slope: p('Reduction slope', 'dB/dB', slope, 0, 1, 0.001, 'Reduction per dB above the knee at full ratio.'),
    liftDb: p('Lift', 'dB', lift, -6, 18, 0.1, 'Makeup at full ratio before saturation.'),
    drive: p('Drive', '×', drive, 0, 3, 0.01, 'Saturation after lift. Zero keeps the gain stage linear.'),
    start: p('Ratio offset', '', 0, 0, 1, 0.01, 'At 1 the lowest ratio has zero compression and lift.'),
    travelDb: p('Threshold travel', 'dB', 0, -45, 45, 0.1, 'Threshold shift at zero intensity, tapering to zero at full ratio.'),
    slopeExponent: p('Slope exponent', '', 1, 0.15, 3, 0.01, 'Below 1 brings in more compression at low ratios.'),
    liftExponent: p('Lift exponent', '', 1, 0.15, 3, 0.01, 'Below 1 brings in more lift at low ratios.'),
    ceilingDb: p('Reduction cap', 'dB', 0, 0, 60, 0.1, 'Maximum reduction at full ratio, scaled by intensity. Zero disables the cap.'),
  } }
}

// Keep the original geometric progression as the starting point. Each
// position is independently editable, including sub-millisecond attacks.
function recovery(label: string, attack: number, release: number) {
  function pair(step: number) {
    const i = step - 1
    return {
      attackUs: p('Attack ' + step, 'µs', attack * 1.5 ** i * 1e6, 50, 100000, 10,
        'Attack time constant at recovery ' + step + '.'),
      releaseMs: p('Release ' + step, 'ms', release * 1.75 ** i * 1000, 1, 10000, 1,
        'Release time constant at recovery ' + step + '.'),
    }
  }
  const [a, b, c, d, e, f] = [pair(1), pair(2), pair(3), pair(4), pair(5), pair(6)] as const
  return { label, parameters: {
    attack1Us: a.attackUs, release1Ms: a.releaseMs,
    attack2Us: b.attackUs, release2Ms: b.releaseMs,
    attack3Us: c.attackUs, release3Ms: c.releaseMs,
    attack4Us: d.attackUs, release4Ms: d.releaseMs,
    attack5Us: e.attackUs, release5Ms: e.releaseMs,
    attack6Us: f.attackUs, release6Ms: f.releaseMs,
  } }
}

export const avenueTuning = defineTuning('waterfall-avenue', 1, {
  rounded: { label: 'Rounded Tone', parameters: {
    focus: p('Focus', '×', 0.46, 0, 1, 0.01, 'Extra selectivity near zero gain.'),
    pivotDb: p('Focus pivot', 'dB', 3.1, 0.1, 12, 0.1, 'Boost or cut where half the extra focus remains.'),
    exponent: p('Focus exponent', '', 5, 1, 10, 0.1, 'Steepness of the focus transition.'),
    bellQ: p('Blunt bell', 'Q', 0.425, 0.2, 1.5, 0.005, 'Base width before focus. Medium and Sharp multiply this Q.'),
    spacing: p('Bell spacing', '×', 2, 1, 3, 0.01, 'Q multiplier from Blunt to Medium and Medium to Sharp.'),
    lowScale: p('Low shelf', '×', 0.875, 0.5, 2, 0.005, 'Low corner multiplier before dividing by focus.'),
    highScale: p('High shelf', '×', 1.25, 0.5, 2, 0.005, 'High corner multiplier before applying focus.'),
    bend: p('High shelf bend', '', 3.3, 0, 10, 0.1, 'Extra shift proportional to the square of frequency over engine rate.'),
    lowHz: p('Lower corner', 'Hz', 2.8, 0.1, 40, 0.1, 'Low roll-off of the powered Rounded stage.'),
    highHz: p('Upper corner', 'Hz', 104000, 20000, 240000, 100, 'Analog upper corner of the powered Rounded stage.'),
  } },
  classic: { label: 'Classic Tone', parameters: {
    lowQ: p('Low shelf', 'Q', 0.71, 0.3, 1.5, 0.01, 'Low shelf damping and low shelf solo.'),
    bluntQ: p('Blunt bell', 'Q', 0.38, 0.2, 2, 0.01, 'Width of the broadest bell.'),
    mediumQ: p('Medium bell', 'Q', 0.95, 0.2, 4, 0.01, 'Width of the middle bell.'),
    sharpQ: p('Sharp bell', 'Q', 3.5, 0.5, 12, 0.01, 'Width of the narrowest bell.'),
    highQ: p('High shelf', 'Q', 0.71, 0.3, 1.5, 0.01, 'High shelf damping and high shelf solo.'),
  } },
  filter: { label: 'Filters', parameters: {
    passQ: p('Pass filters', 'Q', 0.70710678, 0.3, 2, 0.01, 'High and low pass resonance in Filter.'),
    presenceQ: p('Presence', 'Q', 0.95, 0.2, 5, 0.01, 'Width of the presence boost or cut.'),
    keyQ: p('Sidechain bell', 'Q', 1, 0.2, 5, 0.01, 'Detector bell width when the sidechain is active.'),
  } },
  original: compressor('Original', -15, 6, 0.5, 3, 0.72),
  modern: compressor('Modern', -19, 12, 0.5, 3, 0),
  limit: compressor('Limit', -8, 1, 6 / 7, 1, 1.12),
  originalTimes: recovery('Original · recovery', 0.003, 0.055),
  modernTimes: recovery('Modern · recovery', 0.009, 0.095),
  limitTimes: recovery('Limit · recovery', 0.0007, 0.038),
  tape: { label: 'Tape EQ', parameters: {
    slowUs: p('IEC 7½', 'µs', 70, 20, 150, 1, 'IEC high time constant at 7½ inches per second.'),
    fastUs: p('IEC 15', 'µs', 35, 10, 100, 1, 'IEC high time constant at 15 inches per second.'),
    nabUs: p('NAB treble', 'µs', 50, 10, 150, 1, 'NAB high time constant for both speeds.'),
    bassUs: p('NAB bass', 'µs', 3180, 1000, 6000, 10, 'Low corner time constant for both directions.'),
    floorHz: p('Bass floor', 'Hz', 8, 2, 30, 0.1, 'Limits DC gain on conversion back to NAB.'),
  } },
  timing: { label: 'Timing', parameters: {
    holdMs: p('Peak hold', 'ms', 12, 0, 100, 0.1, 'Window before the detector can forget a loud sample.'),
    glideMs: p('Dial glide', 'ms', 12, 1, 100, 0.1, 'Smoothing time for control edits and module fades.'),
    fadeMs: p('Output fade', 'ms', 12, 1, 100, 0.1, 'Engine and mono switch fades.'),
    phaseHz: p('Phase anchor', 'Hz', 20, 10, 40, 0.1, 'Shifts both quadrature paths together.'),
  } },
  meters: { label: 'Meters', parameters: {
    vuMs: p('VU rise', 'ms', 300, 50, 1000, 1, 'Time for the VU needle to reach 99 percent.'),
    peakMs: p('Peak decay', 'ms', 1500, 100, 5000, 10, 'Time for a displayed peak to fall by 20 dB.'),
    phaseMs: p('Correlation', 'ms', 300, 50, 1000, 1, 'Stereo power averaging time constant.'),
    reductionMs: p('Reduction decay', 'ms', 450, 50, 2000, 1, 'Meter decay only. Detector timing is independent.'),
  } },
})
export type AvenueTuning = typeof avenueTuning.defaults
export type AvenueChanges = DspChanges<typeof avenueTuning.groups>
