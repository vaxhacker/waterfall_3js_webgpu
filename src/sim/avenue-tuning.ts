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
  detector: { label: 'Detector', parameters: {
    original: p('Original ripple', 'dB·s', 0, 0, 0.5, 0.001, 'Fast detector movement scaled by the selected release.'),
    modern: p('Modern ripple', 'dB·s', 0, 0, 0.5, 0.001, 'Fast detector movement scaled by the selected release.'),
    limit: p('Limit ripple', 'dB·s', 0, 0, 0.5, 0.001, 'Fast detector movement scaled by the selected release.'),
    crest: p('Crest response', '×', 0, 0, 1, 0.01, 'Blend excess held peaks toward the recent signal power.'),
    softTop: p('Wet peak trim', 'dB', 0, 0, 12, 0.1, 'Softly round high peaks in the wet branch. Zero bypasses.'),
    cascade: p('Cascaded filters', '', 0, 0, 1, 1, 'Use paired filter sections for the detector and its monitor.'),
  } },
})
export type AvenueTuning = typeof avenueTuning.defaults
export type AvenueChanges = DspChanges<typeof avenueTuning.groups>

/** Next is a second calibration for the same dials. Keep yer hands off
 * the stock bank so opening the Lab never changes a playing strip.
 * Chart the six recoveries separately, me hearties. A good fit at one
 * position can make a different one release hundreds of ms too soon.
 * Attack is in microseconds and release is in milliseconds. */
export const avenueNext = avenueTuning.create({
  original: {
    thresholdDb: -45.3098, kneeDb: 30.1288, slope: 0.529,
    liftDb: 15.123, drive: 0, start: 1,
    travelDb: 13.9928, slopeExponent: 0.4541, liftExponent: 1.0048,
    ceilingDb: 33.2258,
  },
  modern: {
    thresholdDb: -27.132, kneeDb: 29.4036, slope: 0.6311,
    liftDb: 8.2896, drive: 0, start: 1,
    travelDb: -0.1805, slopeExponent: 0.5705, liftExponent: 0.4027,
    ceilingDb: 60,
  },
  limit: {
    thresholdDb: -27.709, kneeDb: 4.6423, slope: 0.8929,
    liftDb: 13.4669, drive: 0, start: 1,
    travelDb: 9.2643, slopeExponent: 0.1978, liftExponent: 1.0199,
    ceilingDb: 32.9801,
  },
  originalTimes: {
    attack1Us: 1803, release1Ms: 77.5449,
    attack2Us: 1803, release2Ms: 143.9088,
    attack3Us: 3246, release3Ms: 371.8546,
    attack4Us: 3246, release4Ms: 605.5712,
    attack5Us: 3246, release5Ms: 1218.7166,
    attack6Us: 3246, release6Ms: 3072.5798,
  },
  modernTimes: {
    attack1Us: 1803, release1Ms: 35.7067,
    attack2Us: 4689, release2Ms: 48.691,
    attack3Us: 6131, release3Ms: 68.8887,
    attack4Us: 9017, release4Ms: 78.9876,
    attack5Us: 10460, release5Ms: 87.6437,
    attack6Us: 16230, release6Ms: 152.565,
  },
  limitTimes: {
    attack1Us: 1803, release1Ms: 102.0707,
    attack2Us: 1803, release2Ms: 190.0751,
    attack3Us: 1803, release3Ms: 488.7129,
    attack4Us: 1803, release4Ms: 793.1216,
    attack5Us: 1803, release5Ms: 1590.932,
    attack6Us: 1803, release6Ms: 3961.2799,
  },
  timing: {
    holdMs: 4,
  },
  detector: {
    original: 0.21, modern: 0.094, limit: 0.27,
    crest: 0.72, softTop: 1.4, cascade: 1,
  },
})
