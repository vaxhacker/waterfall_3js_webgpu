import { defineDials } from '@waterfallsim/sdk/parameters/dials'

export const stability = defineDials({
  sprayFilter: [
    0.78,
    'Spray stability',
    0,
    1,
    0.01,
    '',
    'Keep tiny beads and illuminated mist from flashing as they cross a pixel. Higher settings soften the fastest glints.',
  ],
  foliageFilter: [
    0.86,
    'Leaf edges',
    0,
    1,
    0.01,
    '',
    'Blend the thin edges of moving fern and shrub leaves with the view behind them. Use a photo texture on High or Ultra.',
  ],
  glintFilter: [
    0.67,
    'Wet highlights',
    0,
    1,
    0.01,
    '',
    'Spread narrow highlights across wet stone as the eye turns along a bank. Reduce for sharp reflections under a fixed camera.',
  ],
  contactFilter: [
    0.84,
    'Shadow contact',
    0,
    1,
    0.01,
    '',
    'Bring the edge of a shadow close to the stone that casts it. Reduce if fine rock ridges begin to shade themselves.',
  ],
})
