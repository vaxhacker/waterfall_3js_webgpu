// Rows and columns both follow the scene's signed lead order. Diagonals
// give the lead distance as a percentage of its phrase. In each row a
// positive backing part builds energy, a negative one releases it and a zero
// holds its original setting. Each part rests once over all eight pads.
type Row = readonly [number, number, number, number, number, number, number, number]
type Backing = readonly [Row, Row, Row, Row, Row, Row, Row, Row]

export const backing = {
  // The answering pair crosses the crest together. Drain the foot of the
  // fall in the third pad, bring the whole width back on the downbeat.
  surge: [
    [110, 59, 0, 31, 18, -26, -43, 34],
    [-62, 106, 23, 39, 0, 47, -21, -16],
    [-57, -48, 105, -62, -37, -45, -29, 0],
    [62, 53, -41, 112, 38, 26, 0, 45],
    [-27, 38, 33, 0, 106, -59, 36, -39],
    [24, 0, -19, 44, 56, 110, 21, -41],
    [-39, -37, -29, -46, -51, 0, 108, -62],
    [0, 32, 58, -23, 45, 41, 37, 111],
  ],
  // A slow inhalation and a long exhale. Each exposed lead has room
  // beside it. Let the light and air arrive late.
  breath: [
    [103, 44, 0, -21, 16, -13, 23, -35],
    [-46, 108, 19, 0, -21, 36, -17, 26],
    [-28, -38, 102, -41, -26, -32, -48, 0],
    [38, 33, -24, 107, 29, 0, 43, 18],
    [-17, 22, 44, -33, 105, -39, 0, -23],
    [27, 0, -16, 16, 42, 106, -27, 48],
    [0, -18, 27, -46, -32, -24, 102, -54],
    [34, 27, 39, 25, 0, 51, 32, 109],
  ],
  // The next part opens, the previous one folds back. A quieter crest
  // travels along the opposite side of the circle, wrapping at pad eight.
  orbit: [
    [107, 61, 23, 0, -42, -28, -19, -52],
    [-51, 109, 60, 23, 0, -41, -28, -18],
    [-17, -53, 106, 61, 25, 0, -43, -29],
    [-29, -18, -51, 110, 62, 23, 0, -43],
    [-42, -29, -16, -52, 107, 60, 23, 0],
    [0, -41, -27, -19, -51, 108, 61, 24],
    [25, 0, -42, -29, -18, -52, 106, 61],
    [60, 24, 0, -41, -28, -16, -53, 110],
  ],
  // Alternate a strike on the odd parts with a response on the evens.
  // On the last two pads let the offbeat back into the chord.
  syncopation: [
    [112, -48, 34, -23, 57, 0, 21, -37],
    [-53, 108, -41, 58, 0, 39, -22, 32],
    [49, -59, 109, -45, 27, -34, 0, -18],
    [0, 55, -31, 113, -51, 35, -28, 48],
    [60, 0, 53, -38, 110, -21, 34, -47],
    [-36, 46, -25, 62, -31, 111, -17, 0],
    [-24, -39, 0, -52, 43, 21, 106, 56],
    [39, 30, 46, 0, -25, 59, 42, 112],
  ],
  // Keep each pair close, then pull the first player left when the
  // second takes over. The other pairs stay quiet enough to hear that turn.
  duet: [
    [108, 62, -19, 0, 31, -27, 18, 24],
    [-61, 108, 0, 26, 17, 35, -27, -21],
    [-22, -38, 107, 59, -33, -17, 0, 28],
    [26, 39, -63, 110, 24, -23, 31, 0],
    [38, 0, 28, -21, 109, 63, -36, 16],
    [0, -24, -32, 39, -62, 107, 27, 37],
    [-35, 18, 26, -31, 0, -34, 108, 62],
    [18, 33, -27, 31, 41, 0, -61, 110],
  ],
  // Hard outlines on one side of the picture cross softer, darker
  // masses on the other. Swap the foreground and background on pad five.
  negative: [
    [106, 53, 43, 25, -59, -31, 0, -43],
    [39, 110, 32, 0, -26, -61, -44, -29],
    [-24, 25, 104, 42, 0, -37, -62, -34],
    [58, 0, 26, 107, -41, -23, -37, -59],
    [-62, -39, -29, -31, 109, 53, 42, 0],
    [-42, -61, 0, -37, 26, 108, 36, 51],
    [0, -29, -59, -26, 43, 38, 106, 28],
    [-33, -23, -39, -61, 39, 0, 23, 110],
  ],
  // A slow attack above a moving shadow. Close the foreground before
  // lighting the horizon. Reserve the brightest combined reply for the end.
  nocturne: [
    [104, 49, -32, -19, 0, 24, -28, -41],
    [28, 107, -21, 32, -47, -31, -42, 0],
    [-46, -37, 104, -43, -19, -25, 0, -54],
    [31, 26, -52, 109, 39, 0, 23, 17],
    [-34, -29, 0, 57, 107, -19, -23, 36],
    [-19, 0, 46, -32, 24, 108, 33, 52],
    [0, -54, -38, -26, -31, 35, 106, -33],
    [43, 38, 21, 0, 54, 41, 32, 111],
  ],
  // Keep the familiar positions for wholly custom banks without a
  // recognisable factory arrangement.
  custom: [
    [100, 48, 0, -18, 27, -11, 18, 35],
    [-49, 100, 18, 13, -27, 37, 0, -22],
    [-69, -59, 100, -73, -52, -45, -37, 0],
    [51, 65, -40, 100, 30, 0, 27, 22],
    [-21, 31, 23, 0, 100, -28, -25, -33],
    [18, 0, 25, 38, 41, 100, -12, 43],
    [-31, -34, -27, -36, 0, -15, 100, -51],
    [0, 22, 51, 23, 59, 30, 41, 100],
  ],
} as const satisfies Record<string, Backing>

export type Accompaniment = keyof typeof backing
