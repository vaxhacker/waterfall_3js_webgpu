import { html, nothing, svg, type SVGTemplateResult } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { Posture } from '@waterfallsim/studio/ui/foreman-acting'
import { type Hold, pointingArm } from '@waterfallsim/studio/ui/foreman-arm'
import { fist, flatHand } from '@waterfallsim/studio/ui/foreman-hands'
import { Pen } from '@waterfallsim/studio/ui/ink'

// He stands at x 215 with his shoes at y 206.
const { part, flat, lines } = new Pen()

/** What he can be doing. Only his free arm and his face differ, so he stays
 * where he is. */
export const poses = ['waiting', 'grinning', 'talking', 'timing', 'laughing', 'cheering', 'guarding'] as const
export type Pose = (typeof poses)[number]

type Look = readonly [x: number, y: number]
type Mouth = 'grin' | 'level' | 'talk' | 'teeth' | 'laugh' | 'purse' | 'small'
interface Face {
  /** Each with its middle, how wide and high it is, and where it looks. Shut
   * eyes are lines, and have none. */
  readonly eyes: readonly (readonly [x: number, y: number, wide: number, high: number, look: Look])[]
  /** Over the eyes, whatever they do. */
  readonly lids: SVGTemplateResult
  readonly brows: SVGTemplateResult
  readonly mouth: Mouth
  /** How far his cigar is up, in degrees. */
  readonly cigar: number
  readonly sweats?: boolean
}
interface Figure { readonly behind: SVGTemplateResult, readonly before: SVGTemplateResult, readonly face: Face, readonly pumps: boolean }

function draw() {
  const floor = svg`<path class="panel" d="M150 30 288 12 298 172 162 190Z"></path>
    ${lines('black', '164,208,.5 184,208.4,5 232,208.4,7 280,206.4,4.5 303,203,.5')}`

  const legs = svg`${part('suit', '184,164* 183,182 184,198* 211,198* 213,180* 217,180* 219,198* 246,198* 247,182 246,164*')}
    ${flat('black', '215,168* 212,182 211,198* 219,198* 218,182', '246,166* 247,182 246,198* 238,198* 242,191 236,187.5* 243,183 238,177.5* 243,173')}
    <path class="cuffs" d="M184 193.4h27v4.6h-27ZM219 193.4h27v4.6h-27Z"></path><path class="seam" d="M184 193.4h27M219 193.4h27"></path>
    ${part('shoe', '189,197.6* 211,197.6* 212.4,206* 167,206* 168,200.6 177,198', 'thin')}
    ${part('shoe', '219,197.6* 241,197.6* 253,198 262,200.6 263,206* 217.6,206*', 'thin')}
    ${lines('polish', '171.6,202.4,.4 178,200.2,1.8 187,200.2,.4', '243,200.2,.4 251,200.2,1.8 258,202,.4')}
    ${lines('black', '190,198,.8 192,202,1.2 191,206,1', '240,198,.8 238,202,1.2 239,206,1')}`

  const coat = svg`${part('suit', '198,94* 190,98 184,106 181,122 179,146 178,169.6* 214,174.6 252,169.6* 254,146 258,122 255,104 246,98 234,94*')}
    ${flat('black', '252,169.6* 254,146 258,122 256,112* 254,121 248,124.6* 253,131 245,134.6* 251,141 243,146* 248,152 240,157* 246,162 236,172.6*')}
    ${lines('black', '214.4,148,1 215,160,1.8 213,173.6,2.2')}
    ${flat('white', '198,92* 214,146* 232,92*')}
    ${part('red', '210,99* 220.4,99* 223,105 218.6,111* 224,130 215,142* 206.6,130 212,111* 207.4,105', 'fine')}
    ${flat('gold', '210.6,117.6* 219.4,113.6* 220.2,116.8* 209.8,121.6*', '208.2,128* 221.4,122* 222.1,125.3* 208.7,131.3*')}
    ${part('white', '199.6,91* 206.6,107* 214.8,98*', 'fine')}${part('white', '231.6,91* 224.4,107* 215.6,98*', 'fine')}
    ${part('suit', '232.4,92.4* 240.4,99.4* 250,115* 242,114.6* 245,121* 215,150*', 'thin')}
    ${[[202.6, 154], [226.4, 154], [203.4, 164.4], [226.4, 164.4]].map(([x, y]) => svg`<circle class="button" cx=${x} cy=${y} r="2.6"></circle>`)}`

  /** This half of the collar lies over the arm with the pointer. */
  const lapel = svg`${part('suit', '198.6,92.4* 190.6,99.4* 181,115* 189,114.6* 186,121* 213.4,150*', 'thin')}
    ${lines('black', '195,95.6,.3 190.4,99.6,1 185,107.8,1 180.8,115,.5')}`

  const cup = svg`${lines('black', '283,36,4.6 276.6,37,4.6 276.8,43.6,4.6 285,48,4.6', '298.4,36,5 304,37.4,5 303.4,44,5 295,48,5')}
    ${lines('gold', '283,35.6,2 276.4,36.6,2 276.6,43.2,2 285,47.6,2', '298,35.6,2 303,37,2 302.6,43.4,2 295,47.6,2')}
    ${part('gold', '281,31.4* 299.4,31.4* 298.6,42 294.4,50 292.4,52.6* 293,60* 287.4,60* 288,52.6* 285.6,50 281.8,42', 'thin')}
    ${flat('brass', '299.4,31.4* 298.6,42 294.4,50 292.4,52.6* 293,60* 290.6,60* 290.4,52* 294,43 294.6,31.4*')}
    ${lines('white', '284,34,.6 284.2,39,1.8 286,44,.5')}${flat('drop', '290.2,35.6* 293,40.4 292.2,43 290.2,43.8 288.2,43 287.4,40.4')}`

  /** His free arm: what goes behind the coat, and what goes over it. */
  const arms = {
    hip: [
      svg`${part('suit', '240,99* 256,101 272,113 287,131 293,144* 288,152 266,160* 259,148* 271,141 264,131 250,126*')}
        ${flat('black', '293,144* 288,152 266,160* 263.4,155.4* 269,156 269,152* 276,154 276,149* 283,150 283,145* 289,146')}
        ${lines('black', '262,131,.5 269,136,2 272,142,.6')}`,
      svg`${flatHand(new Pen({ x: 261, y: 155, turn: -18 }))}${part('white', '263,146.6* 270,159* 265,162* 258.6,149.6*', 'thin')}`,
    ],
    /** Holding up a cup. */
    trophy: [
      svg`${part('suit', '238,99* 252,100 265,108 274,112* 276,101 277.6,89.6* 296,91* 298,106 297,122 288,133 274,133 258,127* 248,126*')}
        ${flat('black', '298,104* 297,122 288,133 274,133 258,127* 262,124.6* 267,128 270,122.6* 276,128 279,122* 283,126 286,118* 291,120 291,109*')}
        ${lines('black', '274,112,.6 279,114.6,2.2 283,121,.6')}
        ${fist(new Pen({ x: 290, y: 65, turn: -90, mirror: true }), new Pen({ x: 285.6, y: 80, turn: 88 }), cup, { cuff: 5.6 })}`,
      svg``,
    ],
    /** Holding a stopwatch. */
    watch: [
      part('suit', '240,99* 257,101 273,114 286,131 292,146* 286,156 270,153 259,142 250,126*'),
      svg`${part('suit', '287,134* 292,147 286,156 274,155.4 264,148 257.6,138* 268.6,127* 275,133 282,137*')}
        ${flat('suit', '274,125* 287,134* 291,146 283,146* 271,131*')}
        ${flat('black', '292,147 286,156 274,155.4 264,148* 266,145* 270,149 273,144.6* 277,150.6 281,145* 284,150 288,143*')}
        ${lines('black', '269.4,128,.4 275,133.6,1.8 282,137,.6')}
        ${part('skin', '257,137* 250,127 245.6,117 245,106 247,97 260,94 272.6,96 276,105 275.6,116 272.4,123 269.4,128*', 'thin')}
        ${part('white', '260.6,141.6* 271.4,129* 266.8,124.4* 255.8,137*', 'thin')}
        ${part('gold', '257,84.4* 263,84.4* 263,90* 257,90*', 'thin')}${part('gold', '250.4,86.4* 246,90.2* 249.4,94* 253.2,90.8*', 'thin')}
        <circle class="ink" cx="260" cy="101.4" r="12.4"></circle><circle class="gold" cx="260" cy="101" r="12.4"></circle><circle class="white" cx="260" cy="101" r="9.8"></circle>
        <path class="red" d="M260 101V91.2A9.8 9.8 0 0 0 250.9 97.3Z"></path>
        ${lines('black', '260,93,1.2 260,95,1.2', '268,101,1.2 266,101,1.2', '252,101,1.2 254,101,1.2', '260,109,1.2 260,107,1.2')}
        <g class="hand">${lines('black', '261.8,101.8,2.4 251.6,97.1,1.4')}</g>
        ${['274.4,114.6 269.6,114.8 266.8,113 267.4,110.2 270.6,109.4 275,109.6 277,112', '276.8,109.6 271.6,109.8 268.8,107.8 269.4,105 272.6,104.2 277.2,104.4 279.2,107', '277,104.2 271.8,104 269.2,101.8 270,99 273.2,98.6 277.6,99.2 279.4,101.8', '275.2,98.6 270.6,97.8 268.4,95.2 269.6,92.8 272.6,92.8 276.4,94.2 277.6,96.6'].map((finger) => part('skin', finger, 'thin'))}
        ${part('skin', '256,126 249,121 244.2,113 242.2,103.6 243.4,95.4 246.4,90.6 249.4,90.6 250.4,94 249.2,101 249.8,108.4 253.2,115.4 259,120', 'thin')}
        ${flat('skin', '262,127 253,123.4 248,117.4 250.4,111.4 254.6,117 262,120.4')}${lines('black', '250.8,112,.5 254.4,117.2,1.6 260.6,120.8,.5')}`,
    ],
    /** Hugging a folder that is none of your business. */
    folder: [
      part('suit', '240,99* 256,101 271,113 283,128 288,143 284,154 270,156 258,148 250,126*'),
      svg`${part('folder', '224.6,110.4* 238,108.6* 240.6,105* 251,103.6* 253,106.6* 264.6,105* 270,148.6* 230,154*', 'thin')}
        ${flat('spine', '264.6,105* 270,148.6* 262,149.7* 257.4,106*')}
        ${lines('red', '236.6,121.6,2.6 240.4,117,3 246,116.6,3.4 249,120.4,3.6 246.6,125,3.4 243.4,129,3', '243.6,134,3.6 243.9,137.4,3.6')}
        ${part('suit', '286,132* 289,144 285,155 270,158.4 254,157.4* 251.6,144* 264,143.4 272,138*')}
        ${lines('black', '271,138.4,.4 277,137,1.8 282,132,.5')}
        ${flat('black', '289,144 285,155 270,158.4 254,157.4* 254,155* 260,156 262,151* 267,155.6 270,150* 275,154 278,147.6* 282,150 284,143*')}
        ${flatHand(new Pen({ x: 256.6, y: 151.2, turn: 3 }))}${part('white', '259,142.6* 261.2,157.6* 256,158.6* 253.6,143.6*', 'thin')}`,
    ],
  } as const

  const head = svg`${part('skin', '193,58* 186,55 183,62 186,71 194,74*', 'thin')}${part('skin', '242,58* 249,55 252,62 249,71 241,74*', 'thin')}
    ${lines('black', '187,60,.4 189.6,64,1.2 188.6,69,.4', '248,60,.4 245.6,64,1.2 246.6,69,.4')}
    ${part('skin', '194,40* 191,56 189,70 191,84 201,95 217,99 234,95 244,84 246,70 243,56 240,40*')}
    ${flat('shade', '243,56* 246,70 244,84 234,95 217,99* 227,93 234,84* 239,72 237,60*')}
    ${part('hair', '193,40* 191,54 192,65* 195,59* 196,63* 198.4,54* 199.6,40*', 'fine')}${part('hair', '241,40* 243,54 243,65* 240,59* 239,63* 235.6,54* 234.4,40*', 'fine')}`

  const hat = svg`<g transform="rotate(-3 217 40)">${part('hat', '190.4,40* 191,25 200,12.4 216,7.6 233,12.4 242,25 243.6,40*')}
    ${flat('hollow', '243.6,40* 242,25 233,12.4* 236,25 235.4,42*')}
    ${part('hat', '206,10* 211,7.4 222,7.4 227,10* 225,24 222,40* 211,40* 208,24', 'fine')}
    <circle class="badge" cx="216.4" cy="24.8" r="6.8"></circle>
    ${flat('drop', '216.3,19.6* 219.6,25 218.6,28.4 216.3,29.4 214,28.4 213,25')}
    ${part('hat', '186,41* 191,38.4 204,40.4 217,41 230,40.2 243,38* 248.4,40* 245,45.6 234,49.4 217,51 200,49.8 189.6,46.6')}
    ${flat('hollow', '186.4,42* 189.6,46.6 200,49.8 217,51 234,49.4 245,45.6 248,40.6* 243,43.6 232,46.6 217,48 201,47 191,44.2')}</g>`

  const nose = svg`${part('hair', '214.6,78.6* 206,77.4 198.4,80.4 194,87.4* 202,86 209,87.4 215,85* 221.4,87.4 229,86 237.6,86.8* 233,79.8 224,77.4', 'fine')}
    ${lines('black', '206,80.6,.4 201.6,82,1 198,84.8,.4', '225.6,80.4,.4 230.4,81.6,1 234,84.4,.4')}
    ${part('skin', '213,56* 211.4,66 206,72 207.6,78.4 214,80.4 221.4,79.4 225.4,75.4 222,68 220,57*', 'fine')}${flat('skin', '211.6,53* 211.4,66* 223,69* 222,53*')}
    ${lines('black', '212.6,57,.4 210.8,65,1.5 206.4,71.6,.9', '209,77.6,.4 212,76.6,1.5 214,78.6,.4', '219,78.2,.4 221.4,76.4,1.4 223.6,77.4,.4')}`

  const cigar = svg`${part('leaf', '230,82.3* 264,69.6* 267.4,78* 233,90.6*', 'thin')}
    ${part('ash', '264.6,70.4* 271.4,67.8* 272.6,70.6* 271.8,72* 273.8,74.6* 267,77.2*', 'fine')}
    ${flat('glow', '264,69.6* 265.8,68.9* 269.2,77.3* 267.4,78*')}${flat('sheen', '234,83.2* 263,72.3* 263.9,74.6* 234.8,85.4*')}
    ${flat('red', '247.6,75.8* 252.8,73.9* 256.2,82.3* 250.9,84.2*')}${flat('gold', '249.2,77.2* 251.3,76.4* 253.9,82.7* 251.8,83.5*')}`
  /** A picture of its own, from the end of his cigar at 0,0. The browser draws
   * an SVG again for every step of a part that moves, and the smoke never stops. */
  const smoke = svg`${lines('white', '2.4,1,.6 8,-7,3.4 .4,-18,5 9,-30,4.4 3.4,-42,.6')}
    ${lines('black', '1,0,1.2 5.4,-7,1.4 -2.6,-18,1.4 6,-30,1.4 1.4,-43,.5')}`

  const bags = lines('black', '202,66.4,.4 206.4,67.2,1.1 210.6,65.8,.4', '224,65.8,.4 228.6,66.8,1.1 233,65,.4')
  const mouths: Record<Mouth, SVGTemplateResult> = {
    grin: svg`${lines('black', '203.6,74.4,.4 196.4,78,1.6 193,83.6,.5', '226.6,75.4,.4 235.6,76.4,1.4 239.4,80.6,.4')}
      ${flat('black', '198,83* 206,85.4 220,85.6 236,81* 235.4,88 227,94 212,94.4 201.4,90.4')}
      ${flat('white', '200.6,85* 208,86.8 221,87 234,83.4* 232.6,87.6 224.6,91 211.4,91.2 203.4,88.6*')}
      ${lines('black', '208.4,86.6,.7 208.8,91.2,.7', '216.6,87,.7 216.8,91.2,.7', '225,86,.7 225,91,.7')}`,
    level: lines('black', '203,89.4,.6 211,90,1.9 220,89,1.7 232,85,.6', '209.6,95,.4 215,95.8,1.1 220.6,95,.4'),
    /** Out of the side of his mouth. */
    talk: svg`${flat('black', '199,84.4* 208,85.4 222,85.2 234,82.6* 231,91 221,95.4 209,94.6 201,90')}
      ${flat('white', '202,85.4* 209,86.4 221,86.4 230,84.6* 228,88.4 209,89*')}${flat('tongue', '206,92.8* 211,90.6 218,90.8 224,93.4* 218,94.4 210,94')}`,
    small: svg`${flat('black', '207,86* 214,85.6 222,85.8 229,85* 226.6,91 219.6,93.8 212.6,93.2 208.6,90')}
      ${flat('tongue', '211.6,91.6* 215.4,89.8 220,89.8 223.4,91.4* 219.4,92.6 214.6,92.6')}`,
    /** His teeth together. */
    teeth: svg`${flat('black', '197,83* 206,85 221,85 236,81* 235,89 226,93 212,93.4 200.6,90.4')}
      ${flat('white', '199.6,85* 207.6,86.8 221,87 233.6,84* 232.4,87.6 224.6,90.4 211.4,90.6 202.4,88.6*')}
      ${lines('black', '205.6,86.4,.7 205.8,89.8,.7', '211.4,87,.7 211.6,90.6,.7', '217.4,87,.7 217.6,90.6,.7', '223.4,86.8,.7 223.6,90.6,.7')}`,
    laugh: svg`${flat('black', '198,83* 206,85.4 222,85.2 235.6,82* 234.6,90 226,96.4 212,97 201,92')}
      ${flat('white', '200.6,85.4* 208,86.8 222,86.8 233,84.2* 231.6,88.2 210,89.4 202.6,88*')}${flat('tongue', '205,93.6* 210,90.6 219,90.6 226,93.8* 220,95.6 211,95.8')}`,
    purse: lines('black', '205,89.6,.6 212,90.6,2 219,89.8,1.6 233,84.6,.6', '209,95,.4 215,96,1.2 221,95,.4'),
  }
  /** Half shut, straight at you, one brow higher than the other. */
  const smug = {
    eyes: [[206, 60.4, 5, 4.2, [.8, 0]], [228, 59.6, 5.2, 4.6, [.4, .2]]],
    lids: svg`${flat('skin', '199.6,60* 201,55.4 206,53.6 211.4,56 212.4,59.6* 206,58.4', '221.6,58.6* 223,53.6 228,51.6 233.6,54.4 234.4,58.4* 228,56.4')}
      ${lines('black', '199.4,60.6,.6 206,58,2 212.6,59.8,.7', '221.4,59,.7 228,56,2 234.8,58.8,.6')}${bags}`,
    brows: flat('black', '197.6,55.4* 203,50 212.4,53* 212,56.6* 204,54', '221.6,51* 229.6,43.4 238.4,49* 236,52* 229.6,48 222.6,54.6*'),
    cigar: 0,
  } as const
  const faces = {
    grin: { ...smug, mouth: 'grin' },
    talk: { ...smug, mouth: 'talk' },
    /** Eyes on the thing beside him, mouth shut, one brow up. */
    wait: {
      eyes: [[206, 60.2, 5.2, 4.8, [-2.6, 1.6]], [228, 59.4, 5.4, 5.2, [-2.8, 1.8]]],
      lids: svg`${lines('black', '199.2,59.8,.6 205.8,55.4,2 212.4,58.8,.7', '221.2,57.8,.7 227.8,53.8,2 234.6,57.6,.6')}${bags}`,
      brows: flat('black', '197,53.4* 203.4,48.6 212.4,51.2* 212,54.6* 204.2,52.4', '221,47.4* 229.6,41 238.8,46.8* 236.8,49.8* 229.6,45.4 222,51*'),
      mouth: 'level', cigar: 0,
    },
    /** Both brows up, his eyes on the beaker. */
    sweat: {
      eyes: [[205.6, 60, 5.6, 6, [-3.2, 0]], [227.6, 59.4, 5.8, 6.2, [-3.4, 0]]],
      lids: lines('black', '199,58,.6 205.6,53,2 212,57.4,.7', '221,56.6,.7 227.8,52,2 234.6,57,.6'),
      brows: flat('black', '197,51* 204,45 213,47* 212.6,50* 204.6,48.6', '221,46.6* 230,44 239,49* 237,51.8* 230,47.8 221.6,50*'),
      mouth: 'teeth', cigar: 0, sweats: true,
    },
    /** Eyes shut, cigar up. */
    laugh: {
      eyes: [],
      lids: lines('black', '198.6,62,.7 205.6,55,2.8 212.6,61,.8', '221.4,60.4,.8 228.2,54,2.8 235,60,.7'),
      brows: flat('black', '196.6,52* 203,46 212.4,49.6* 211.8,52.8* 204,50', '221.4,48.6* 230,44 239,50* 236.6,52.6* 230,47.8 222,52*'),
      mouth: 'laugh', cigar: 20,
    },
    /** Looking anywhere but at you. */
    mum: {
      eyes: [[206, 60.4, 5, 4.6, [3, -2.6]], [228, 59.6, 5.2, 5, [3, -2.6]]],
      lids: svg`${lines('black', '199.4,59.6,.6 206,55.4,2 212.6,58.6,.7', '221.4,58,.7 228,54,2 234.8,57.6,.6')}${bags}`,
      brows: flat('black', '197,53* 203.6,46.4 212.6,49.6* 212,53* 204.4,50.6', '221,49* 229.6,42.6 238.6,48* 236.6,51* 229.6,47 222,52.6*'),
      mouth: 'purse', cigar: 0,
    },
  } as const satisfies Record<string, Face>

  const figure = (arm: keyof typeof arms, face: keyof typeof faces): Figure =>
    ({ behind: arms[arm][0], before: arms[arm][1], face: faces[face], pumps: arm === 'trophy' })
  const figures: Record<Pose, Figure> = {
    waiting: figure('hip', 'wait'),
    grinning: figure('hip', 'grin'),
    talking: figure('hip', 'talk'),
    timing: figure('watch', 'sweat'),
    laughing: figure('hip', 'laugh'),
    cheering: figure('trophy', 'laugh'),
    guarding: figure('folder', 'mum'),
  }
  return { figures, mouths, floor, body: svg`${legs}${coat}`, lapel, head, hat, nose, cigar, smoke, sweat: part('sweat', '0,-6* 3.2,1 0,5.4 -3.2,1', 'fine') }
}
let drawn: ReturnType<typeof draw> | undefined

/** Turns a point about another, clockwise. */
function turned(x: number, y: number, degrees: number, [aboutX, aboutY]: Look): Look {
  const angle = degrees * Math.PI / 180, cos = Math.cos(angle), sin = Math.sin(angle), across = x - aboutX, down = y - aboutY
  return [aboutX + across * cos - down * sin, aboutY + across * sin + down * cos]
}
const neck: Look = [217, 92], lips: Look = [235, 84], slant = -3

/** Where his eyes go. They jump, as eyes do. */
function look({ eyes }: Posture, own: Look, hold: Hold): Look {
  if (eyes === 'you') return [.6, .2]
  if (eyes === 'thing') return [-2.8, Math.min(1.8, Math.max(-1.6, (hold.y - 115) / 40))]
  if (eyes === 'watch') return [2.6, 2.4]
  if (eyes === 'left') return [-2.9, .6]
  return own
}

/** The whole man in a pose, with his pointer there and his face and head like
 * that. It is a lot of ink, so none of it is made before he is first seen, and
 * what a pose never changes is not looked at again. */
export function foreman(pose: Pose, hold: Hold, posture: Posture) {
  drawn ??= draw()
  const { figures, mouths, floor, body, lapel, head, hat, nose, cigar, smoke, sweat } = drawn
  const { behind, before, face, pumps } = figures[pose], tilt = slant + posture.tilt, up = face.cigar + posture.cigar
  const lipped = turned(272.6, 68, -up, lips), [x, y] = turned(...lipped, tilt, neck)
  const still = (part: SVGTemplateResult) => guard([part], () => part)
  return html`<svg viewBox="96 0 208 212" aria-hidden="true" style=${`--ticked:${posture.ticked}deg`}>
      ${still(floor)}<g transform=${pumps ? `rotate(${posture.pump} 246 108)` : nothing}>${still(behind)}</g>${still(body)}${still(before)}
      <g class="arm">${pointingArm({ ...hold, x: hold.x + posture.draw, y: hold.y - posture.lift })}</g>
      ${still(lapel)}<g class="head" transform=${`translate(0 ${-posture.rise}) rotate(${tilt} ${neck.join(' ')})`}>
        ${still(head)}
        ${face.eyes.map(([eyeX, eyeY, wide, high, own]) => {
          const [across, down] = look(posture, own, hold)
          return posture.blink ? svg`<ellipse class="skin" cx=${eyeX} cy=${eyeY} rx=${wide + .8} ry=${high + .8}></ellipse><path class="lash" d=${`M${eyeX - wide} ${eyeY + 1}q${wide} 3.4 ${wide * 2} 0`}></path>`
            : svg`<ellipse class="white" cx=${eyeX} cy=${eyeY} rx=${wide} ry=${high}></ellipse><circle cx=${eyeX + across} cy=${eyeY + down} r="2.5"></circle>
              <circle class="white" cx=${eyeX + across - .8} cy=${eyeY + down - .8} r=".8"></circle>`
        })}
        ${still(face.lids)}<g transform=${`translate(0 ${-posture.brows})`}>${still(face.brows)}</g>
        ${still(mouths[posture.mouth ?? face.mouth])}<g transform=${`rotate(${-up} ${lips.join(' ')})`}>${still(cigar)}</g>${still(nose)}
        ${face.sweats ? [[180, 57, -48], [176, 69, -72]].map(([dropX, dropY, turn]) =>
          svg`<g transform=${`translate(${dropX} ${dropY}) rotate(${turn}) translate(0 ${-posture.fling})`}>${still(sweat)}</g>`) : nothing}
        ${still(hat)}</g></svg>
    <div class="smoke" style=${`translate:${((x - 106.4) / .208).toFixed(1)}% ${((y - posture.rise - 45) / .5).toFixed(1)}%`}>
      <svg viewBox="-10.4 -45 20.8 50" aria-hidden="true">${still(smoke)}</svg></div>`
}
