import { eqKey, inputEQDefaults, outputEQDefaults, type EQBus, type EQField, type Tuning } from '@waterfallsim/sdk/audio/eq/bands'

type Recipe = readonly [name: string, description: string, patch: Partial<Record<EQField, number>>]
const flat: Recipe = ['Flat', 'Restore stereo, unity gain and open filters on both curves.', {}]
const notch = 3, pass = 4, lowCut = 5, highCut = 6, steepLowCut = 7, steepHighCut = 8
const lowCut24 = 9, highCut24 = 10

const output = [
  flat,
  ['Clear spray', 'Remove the low wash and lift the sparkling edge of each splash.', {
    LowCut: 48, BGain: -2.5, DGain: 1.7, FGain: 3, Trim: -3,
  }],
  ['Deep pool', 'Bring the plunge forward, scoop the middle and soften the surface fizz.', {
    AHz: 96, AGain: 4.5, CGain: -3, HighCut: 4100, Trim: -4,
  }],
  ['Soft rapids', 'Tame the fatiguing part of a bright curtain while preserving the low current.', {
    LowCut: 34, CHz: 810, CGain: -1.8, DHz: 2850, DGain: -4.3, DQ: 1.4, FHz: 8800, FGain: -2,
  }],
  ['First drops', 'Cut rumble, clear a space around 480 Hz and pick out small impacts.', {
    LowCut: 120, BHz: 480, BGain: -3, BQ: 0.8, DHz: 3200, DGain: 3, EHz: 6600, EGain: 1.8, Trim: -3.6,
  }],
  ['Under the ledge', 'A steep ceiling leaves a resonant, submerged thud. Sweep Clarity to open the surface.', {
    LowCut: 35, BHz: 190, BGain: 2, EType: steepHighCut, EHz: 920, EQ: 1.15, Trim: -2,
  }],
  ['Warm tape', 'A broad low lift and a rounded top bring old recordings closer.', {
    LowCut: 31, BGain: 2.8, DGain: -1.2, FGain: -4.8, HighCut: 13200, Trim: -2,
  }],
  ['Pocket radio', 'Keep a narrow strip of midrange with a small speaker peak.', {
    LowCut: 490, CHz: 1180, CGain: 5, CQ: 1.4, HighCut: 3650, Trim: -5,
  }],
  ['Night listen', 'Turn down deep bass and bright insects together for a gentler balance.', {
    AGain: -5, BGain: -2, EGain: -3, FGain: -2.5, Trim: -3,
  }],
  ['Bell garden', 'Tune three narrow peaks to A, E and a higher C sharp. Try moving the gain scale.', {
    LowCut: 80, Adaptive: 1, BHz: 440, BGain: 7, BQ: 6, CHz: 660, CGain: 6, CQ: 7,
    DHz: 1100, DGain: 5, DQ: 8, HighCut: 6800, Trim: -7.2,
  }],
  ['Dub spring', 'Trim subsonics, carve a space for the bass line and shade the top of the repeats.', {
    LowCut: 36, AHz: 88, AGain: 3, BHz: 310, BGain: -3.5, DHz: 1400, DGain: 2.5,
    EType: highCut, EHz: 5700, EQ: 0.75, Trim: -2.8,
  }],
  ['Wide banks', 'Keep the low end centered. Brighten reflections at the sides of the river.', {
    Mode: 1, Width: 118, LowCut: 34, BGain: -1.5, SideAType: lowCut, SideAHz: 155, SideAQ: 0.7,
    SideDHz: 3100, SideDGain: 1.5, SideFHz: 8000, SideFGain: 2, Trim: -3.8,
  }],
  ['Mono bass', 'Narrow the bottom octave without flattening the air above it.', {
    Mode: 1, SideAType: steepLowCut, SideAHz: 105, SideAQ: 0.7,
  }],
  ['Center voice', 'Place the lead over a softer stereo bed. Check the center with Solo Mid.', {
    Mode: 1, Width: 93, BGain: -2, DHz: 1900, DGain: 2.5, DQ: 0.8, SideDHz: 1900, SideDGain: -3.5, Trim: -2.5,
  }],
  ['Distant rain', 'Leave high droplets at the edges, with a darker, quieter center.', {
    Mode: 1, Width: 132, LowCut: 76, FHz: 2400, FGain: -6, SideBHz: 420, SideBGain: -3,
    SideEHz: 7200, SideEGain: 1.7, Trim: -4.2,
  }],
  ['Two shores', 'Split left and right. The left carries body and the right carries bright detail.', {
    Mode: 2, BGain: 2, FHz: 3600, FGain: -3.5, SideAHz: 240, SideAGain: -3.5,
    SideEHz: 4400, SideEGain: 2, Trim: -2,
  }],
  ['Tideglass · Live keys', 'Use minimum phase for live playing. Clear the low wash and bring out the attack.', {
    Engine: 1, AType: lowCut24, AHz: 42, AQ: 0.92, BHz: 290, BGain: -1.6, BQ: 0.86,
    DHz: 2600, DGain: 1.2, DQ: 0.8, Trim: -1.4,
  }],
  ['Tideglass · Air veil', 'Lift the top octave at 2× while softening the sharper edge of the spray.', {
    Engine: 1, Oversample: 1, EHz: 5800, EGain: -1.4, EQ: 1.75,
    FHz: 12500, FGain: 1.8, FQ: 0.68, Trim: -2,
  }],
  ['Tideglass · River mist', 'Use standard linear phase to soften hiss and make space for voices above the water.', {
    Engine: 2, BHz: 340, BGain: -1.8, BQ: 0.7, DHz: 2350, DGain: -1.2, DQ: 1.2,
    FType: highCut24, FHz: 14800, FQ: 0.85, Trim: -0.3,
  }],
  ['Tideglass · Open shore', 'Keep the deep current in the center. Lift only the side reflections with High resolution and 2×.', {
    Engine: 3, Oversample: 1, Mode: 1, BHz: 220, BGain: -1.2,
    SideAType: lowCut24, SideAHz: 132, SideAQ: 0.96, SideFHz: 7200, SideFGain: 1.6, SideFQ: 0.71,
    Trim: -1.8,
  }],
  ['Tideglass · Hollow rock', 'Use Max resolution to tame a narrow bass resonance. Move band B to the ringing frequency.', {
    Engine: 4, BHz: 84, BGain: -5.6, BQ: 8.5, CHz: 168, CGain: -2.4, CQ: 5, Trim: -0.3,
  }],
  ['Tideglass · Sky window', 'Lift the top octave with a broad natural-phase bell and leave room for the peak.', {
    Engine: 9, EHz: 15000, EGain: 2.5, EQ: .71, Trim: -2.6,
  }],
  ['Tideglass · Ribbon live', 'Soften a narrow upper edge while playing live.', {
    Engine: 5, EHz: 8000, EGain: -2.5, EQ: 2.83,
  }],
  ['Tideglass · Copper edge', 'Reduce boxiness around 500 Hz and bring out the attack.', {
    Engine: 5, CHz: 500, CGain: -1.5, CQ: .71, DHz: 2350, DGain: 1.5, DQ: 1.41, Trim: -1.6,
  }],
  ['Tideglass · Catch the spray', 'Tame sharp syllables above the threshold. Adjust band E to the voice.', {
    Engine: 5, EHz: 6500, EQ: 1.41, ERange: -6, EThreshold: -30, EFirm: 1,
  }],
  // Two light cuts share one center. Splitting the gain changes the shoulders
  // of the dip and leaves both halves available for independent editing.
  ['Tideglass · Twin hollow', 'Ease a nasal midrange with two overlapping cuts in linear phase.', {
    Engine: 2, CHz: 1000, CGain: -3, CQ: 1, DHz: 1000, DGain: -3, DQ: 1,
  }],
  ['Tideglass · Quiet glass', 'Round off a hard top octave with matched linear phase.', {
    Engine: 6, EHz: 15000, EGain: -3, EQ: .71,
  }],
  ['Tideglass · Reed body', 'Scoop the middle gently and keep the attack aligned.', {
    Engine: 7, CHz: 1000, CGain: -5, CQ: 1.05,
  }],
  ['Tideglass · Low arch', 'Pull back a deep resonance with a pair of narrow bells at maximum resolution.', {
    Engine: 8, BHz: 80, BGain: -3, BQ: 4, CHz: 80, CGain: -3, CQ: 4,
  }],
] satisfies Recipe[]

const input = [
  flat,
  ['Speech', 'Reduce handling noise and emphasize the part of speech that carries words.', {
    LowCut: 94, BGain: -3, DGain: 4.5, EGain: 1.5, Trim: -3,
  }],
  ['Kick focus', 'Follow the weight of a kick. A steep high cut excludes most of the snare.', {
    LowCut: 36, AHz: 87, AGain: 4, BHz: 148, BGain: -6, EType: steepHighCut, EHz: 185, EQ: 0.7, Trim: -2,
  }],
  ['Snare crack', 'Catch the snap above a kick while keeping bright cymbals out of the key.', {
    AType: steepLowCut, AHz: 920, AQ: 0.7, DHz: 2200, DGain: 3.2,
    FType: steepHighCut, FHz: 4100, FQ: 0.7, Trim: -3.2,
  }],
  ['Hat ticks', 'Isolate the top of percussion. Check the detector high cut if the meter stays quiet.', {
    DType: steepLowCut, DHz: 4800, DQ: 0.7, EHz: 7200, EGain: 3, HighCut: 14000, Trim: -2,
  }],
  ['Consonants', 'Trigger on the crisp parts of speech while ignoring low notes.', {
    LowCut: 620, CGain: -4, EHz: 5870, EGain: 6, Trim: -4,
  }],
  ['Middle C', 'Follow a narrow note near 262 Hz. Sweep Warmth to find a different pitch.', {
    BType: pass, BHz: 262, BQ: 9,
  }],
  ['Voice center', 'Fold the key to mono and emphasize the vocal range of a stereo song.', {
    Mode: 1, Width: 0, LowCut: 150, BGain: -2, DGain: 2.5, HighCut: 5100, Trim: -2.5,
  }],
  ['Room pulse', 'Follow wide rhythmic reflections while reducing the bright center.', {
    Mode: 1, Width: 145, LowCut: 180, FType: highCut, FHz: 680, FQ: 0.7,
    SideAType: lowCut, SideAHz: 800, SideAQ: 0.7, SideDGain: 2, Trim: -4,
  }],
  ['Wind screen', 'Reject low microphone bumps and gently reduce the chest register.', {
    AType: steepLowCut, AHz: 115, AQ: 0.7, BGain: -2, FGain: -1.5,
  }],
  ['50 Hz hum', 'Notch out 50 Hz mains hum and its first two overtones.', {
    BType: notch, BHz: 50, BQ: 12, CType: notch, CHz: 100, CQ: 12, DType: notch, DHz: 150, DQ: 14,
  }],
  ['60 Hz hum', 'Notch out 60 Hz mains hum and its first two overtones.', {
    BType: notch, BHz: 60, BQ: 12, CType: notch, CHz: 120, CQ: 12, DType: notch, DHz: 180, DQ: 14,
  }],
] satisfies Recipe[]

export function eqPresets<B extends EQBus>(bus: B) {
  const defaults = bus === 'audio' ? outputEQDefaults : inputEQDefaults
  return (bus === 'audio' ? output : input).map(([name, description, changes]: Recipe) => {
    const patch = { ...defaults } as Tuning<B>
    for (const field of Object.keys(changes) as EQField[]) patch[eqKey(bus, field)] = changes[field]!
    return { name, description, patch }
  })
}

export function eqRecipes<B extends EQBus>(bus: B) {
  return Object.fromEntries(eqPresets(bus).map(({ name, patch }) => [name, patch]))
}
