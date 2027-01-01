import type { Reel, ReelCue, ReelScene } from '@waterfallsim/studio/scene/reels'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { shoot } from '@waterfallsim/studio/scene/shoot'

// Scaled studies. One bed, lighting setup and discharge per site. The two cuts
// change only the camera, so a ledge can be followed from one view to the next.
const gorge = shoot({
  theme: 'Canopy', sky: 'Sunlight', region: 'Lake cliff', bed: 'Slate',
  cliffShore: 65, cliffBelly: -52, cliffTrees: 92, cliffLedges: 24, cliffCap: .38,
  cliffSeeps: 28, cliffCaves: 0, cliffShallows: 0, strata: .45, wetness: 82,
  foliage: true, shrubs: 44, grass: 16, mossCover: 1.1, autumn: 8,
  sun: 119, elevation: 28, sunlight: 1.05, ambient: 1.06, skyPower: .68,
  shafts: 9, haze: .25, bloom: 8, grain: 0, wind: .12, exposure: -.22,
  opening: 1.85, depth: 2.4, clearWater: 2.1, ripple: 35, swell: .26, reflection: 75,
  sideJets: 0, realLight: .86, realFootLine: .46, pulse: 0, foam: 43, spray: 38, mist: 17,
  audioField: 24, audioRoar: 55, audioDrops: 18, audioSpray: 33, path: 'Manual',
}, ['North Carolina', 'Blue Ridge', 'Appalachians'])

const view = (frameYaw: number, framePitch: number, frameRadius: number, frameY: number,
  frameZ: number, fov = 48, frameX = -.72) =>
  ({ frameYaw, framePitch, frameRadius, frameY, frameZ, frameX, fov })
type View = ReturnType<typeof view>

const scenes: ReelScene[] = [], cues: ReelCue[] = []
const cut = { mode: 'Cut', hold: 7, out: 0, in: 0, keepVolume: true } as const
const exit = { mode: 'Fade', hold: 6, out: .6, in: .6, keepVolume: true } as const
function visit(name: string, place: string, note: string, water: Partial<Settings>, wide: View, side: View, detail: View) {
  scenes.push(gorge(name, place, note, 'Falls', { ...water, ...wide }, exit, place.split(' · ')))
  cues.push({ scene: name, ...cut }, { scene: name, ...cut, patch: side }, { scene: name, ...exit, patch: detail })
}

// A 60-foot slide with about 18 feet of relief gives roughly 2.52 m over
// an 8 m horizontal run. Keep the bare stone visible between the streaks.
visit('Sliding Rock', 'Looking Glass Creek · Pisgah',
  'Follow the brown slab down to the short white seam where the water meets the swimming hole.', {
    terrainSeed: 3401, slideRun: 8, slideDrop: 2.52, slideSteps: 1, slideRound: .32,
    slideGather: .1, slideBeds: 0, flow: 3.2, lip: .9, realLight: .28, foam: 21,
    spray: 12, mist: 3, wetness: 100, tintStoneHue: 27, tintStoneSaturation: 38, tintStoneAmount: 48,
    cliffFracture: 12, cliffGrain: 42, cliffLichen: 6,
    sun: 96, audioRoar: 29, audioSpray: 17,
  }, view(12, 9, 11.8, 1.22, 1.6), view(-48, 29, 12.2, 1.1, 1.4), view(28, 5, 6.6, .52, 4.3, 40))

// A shelf stands in for the intermediate pool. Its discharge is continuous.
visit('Linville Falls', 'Linville River · Blue Ridge Parkway',
  'Two white runs part around the upper stone. Look down into the turn before the narrow last plunge.', {
    terrainSeed: 342, slideRun: 6.4, slideSteps: 3, slideLedge: .76, slideRound: .22,
    slideBend: -1.2, slideSplit: .85, slideFinish: .6, slideGather: .75, slideCut: .32,
    lip: 1.15, flow: 14.2, cliffShore: 86, cliffLedges: 53, autumn: 54, leafFall: 5,
    cliffFracture: 92, cliffGrain: 84, cliffLichen: 32,
    realHeight: 26, realPace: .5, mist: 24, spray: 63, audioRoar: 70, sun: 132,
  }, view(-21, 18, 15, 3, .3), view(23, 49, 12.8, 4, -.5, 47, -1), view(13, -7, 8.8, 1.9, 2.4, 42))

// The spray occupies a finite volume. Look along the primary cone, then
// across the river and back into the illuminated droplets with the sun fixed.
visit('Rainbow Falls', 'Horsepasture River · Near Gorges State Park',
  'The low sun catches the spray. Orbit across the river and watch the color change at the far edge of the plume.', {
    terrainSeed: 146, waterfallShape: 'Curtain', fallBands: 1, fallWaist: .84, fallFlare: .86,
    lip: .66, flow: 19.4, reach: .86, breakup: .62, realHeight: 44.5, realPace: 1,
    realCoarsen: .86, realGaps: .42, realClumps: .73, realSurges: .64, realPlume: 1.1,
    realVeil: .8, mist: 48, impactMist: 52, spray: 90, foam: 106, plumeDensity: .34,
    plumeHeight: 1.9, plumeSpread: 1.6, sprayLight: 1.42, wind: -.26,
    cliffFracture: 72, cliffGrain: 56, cliffLichen: 12,
    sun: -132, elevation: 14, shafts: 0, rain: 0, bowGain: 1.16, bowVeil: .62,
    bowX: -.35, bowLift: 1.85, bowZ: -.55, bowSpan: 4.6, bowHeight: 3.1, bowDepth: 2.6,
    audioRoar: 77, audioSpray: 59,
  }, view(-5, 6, 11.8, 3, -1.75), view(39, 19, 13.6, 3.2, -1.8), view(-7, 3, 8.3, 1.85, -.55, 42, -.35))

visit('Looking Glass Falls', 'Looking Glass Creek · Pisgah',
  'Start at the flat brink. The tour’s second shot reveals a narrow shadow behind the curtain.', {
    terrainSeed: 276, waterfallShape: 'Curtain', fallBands: 1, flow: 15.8, lip: .92, fallPleat: .06, reach: .78,
    cliffBelly: -36, cliffCap: .57, realHeight: 18.3, realPace: .81, sun: 88, elevation: 21,
    cliffFracture: 62, cliffGrain: 72, cliffLichen: 44,
  }, view(3, 4, 11, 3, -1.95), view(-35, 26, 12, 3.5, -2), view(26, -9, 8, 1.9, -1.3))

visit('Moore Cove Falls', 'Moore Cove · Pisgah',
  'Look through the thin streaks to the dry wall. The sound of individual drops carries across the hollow.', {
    terrainSeed: 411, flow: 1.4, lip: .21, breakup: 1.12, fallBands: 3, fallGap: 26, fallTrickle: 52,
    cliffBelly: -100, cliffCap: 1.34, cliffCaves: 45, tintStoneHue: 33, tintStoneAmount: 32,
    cliffFracture: 26, cliffGrain: 86, cliffLichen: 14,
    foam: 12, spray: 13, mist: 4, audioRoar: 14, audioDrops: 58,
  }, view(-20, 3, 10.7, 3.1, -2), view(48, 9, 9.8, 3.2, -2.25), view(9, -12, 6.6, 4.7, -2.4, 38))

visit('Courthouse Falls', 'Courthouse Creek · Pisgah',
  'Follow the narrow chute from its leaning shoulder to the dark, deep pool.', {
    terrainSeed: 215, flow: 8.3, lip: .48, slideRun: 2.1, slideSteps: 1, slideGather: .67,
    slideBulge: .44, slideCut: .26, cliffShore: 93, depth: 3.2, mossCover: 1.46, sun: 64,
    cliffFracture: 72, cliffGrain: 76, cliffLichen: 62,
  }, view(14, 10, 12, 2.5, -1), view(-31, 24, 11, 3, -2), view(7, 18, 7.8, .74, -.85, 44))

visit('Second Falls', 'Yellowstone Prong · Graveyard Fields',
  'Open sky lights up the broad lower steps. Follow the seams of wet rock across the stream.', {
    terrainSeed: 418, slideRun: 6, slideSteps: 4, slideLedge: .51, slideRound: .68, slideGather: -.34,
    flow: 10.6, lip: .81, cliffTrees: 37, cliffShore: 18, elevation: 42, autumn: 65, sunlight: 1.34,
    cliffFracture: 32, cliffGrain: 58, cliffLichen: 14,
  }, view(-9, 16, 14, 2.8, .2), view(35, 25, 12, 3, 0), view(-26, 4, 8.4, 1.6, 2))

visit('Bridal Veil Falls', 'Little River · DuPont',
  'Look for the rounded shoulder that joins two short drops to a long polished apron.', {
    terrainSeed: 255, slideRun: 8, slideDrop: 3.45, slideSteps: 3, slideLedge: .14, slideRound: .79,
    slideGather: -.38, slideBeds: .05, slideBulge: .45, slideCut: .19, flow: 8.4, lip: .75,
    realLight: .49, foam: 24, mist: 6, tintStoneHue: 34, tintStoneAmount: 28,
    cliffFracture: 18, cliffGrain: 38, cliffLichen: 10,
  }, view(15, 13, 13.4, 1.5, 1.6), view(-39, 22, 13.6, 1.8, 1.45), view(5, 11, 8.2, 2.8, -1.3))

visit('High Falls', 'Little River · DuPont',
  'A wedge of stone parts the water. Compare the two edges as they spread out down the slope.', {
    terrainSeed: 129, slideRun: 5.1, slideSteps: 1, slideRound: .66, slideSplit: .96, slideGather: -.63,
    slideBeds: .27, flow: 17.5, lip: 1.04, spray: 68, realHeight: 37, realPace: .69, autumn: 34,
    cliffFracture: 54, cliffGrain: 58, cliffLichen: 12,
  }, view(-12, 12, 14.7, 3, .1), view(32, 32, 14, 3, -.2), view(-22, 4, 8, 4.8, -1.9, 41))

visit('Triple Falls', 'Little River · DuPont',
  'Count the three landings from above. At pool level the middle ledge hides the start of the last drop.', {
    terrainSeed: 70, slideRun: 7.7, slideSteps: 3, slideLedge: .72, slideBend: .69,
    slideRound: .24, slideGather: -.14, flow: 12.8, lip: .82, slideBeds: .24, autumn: 43,
    cliffFracture: 38, cliffGrain: 54, cliffLichen: 20,
  }, view(-18, 21, 16, 3, 1), view(32, 43, 14, 3, 1), view(4, 1, 9, 1.6, 3))

// Short drops at Hooker, Turtleback and Soco need lighter water to keep
// the time of the course without triggering the flicker limit.
visit('Hooker Falls', 'Little River · DuPont',
  'Follow the low broken crest from one bank to the other, then find it again in the reflection.', {
    terrainSeed: 140, slideDrop: 1.65, slideRun: .9, slideSteps: 1, slideCut: .35,
    slideRound: .12, slideGather: -.04, flow: 16.4, lip: 1.7, cliffLedges: 12, cliffShore: 12,
    cliffFracture: 22, cliffGrain: 50, cliffLichen: 16,
    mist: 5, spray: 20, reflection: 110, swell: .15, realLight: .41, realFootLine: .85, audioRoar: 39,
  }, view(5, 5, 11.8, .8, -1), view(-37, 16, 11.4, 1, -1.6), view(15, 2, 8, .62, -1, 37))

visit('Turtleback Falls', 'Horsepasture River · Above Rainbow Falls',
  'The water clings to the round shell until the stone curls away beneath it.', {
    terrainSeed: 281, slideDrop: 3.6, slideRun: 3.4, slideSteps: 1, slideRound: .92,
    slideBulge: 1.28, slideCut: .52, slideBeds: .04, slideGather: -.27,
    flow: 11.2, lip: .85, realLight: .62, foam: 56, mist: 9, sun: 83, cliffShore: 32,
    cliffFracture: 8, cliffGrain: 32, cliffLichen: 10,
  }, view(19, 11, 10.4, 1.6, -.3), view(-47, 8, 10.8, 1.5, -.35), view(9, 32, 7, 2.3, -.68, 41))

// Deep joints cross the ledges beside the divided lip. Keep enough bare
// stone to follow the pale shelf between drops from across the gorge.
visit('Upper Whitewater Falls', 'Whitewater River · Nantahala',
  'Start high over the gorge. Follow each white streak until it disappears into the next cloud of spray.', {
    terrainSeed: 4110, slideSteps: 5, slideRun: 5.8, slideLedge: .8, slideBend: 1.34, slideGather: .44,
    slideCut: .51, slideRound: .17, lip: .83, flow: 18.9, realHeight: 125, realPace: .75,
    spray: 82, mist: 41, cliffShore: 95, haze: .54, autumn: 71, audioRoar: 79,
    cliffFracture: 84, cliffGrain: 90, cliffLichen: 38,
  }, view(14, 24, 21.2, 3.4, 0, 39), view(-26, 17, 14, 3, .3), view(6, 6, 9, 1.4, 1.8))

visit('Dry Falls', 'Cullasaja River · Highlands',
  'Look along the side of the bright curtain to see how far the wall recedes behind the water.', {
    terrainSeed: 64, waterfallShape: 'Curtain', fallBands: 3, fallGap: 8, flow: 17.1, lip: .94, fallArch: .34, fallBend: .14,
    fallFray: 48, cliffBelly: -100, cliffCap: 1.46, cliffCaves: 74, reach: 1.28,
    cliffFracture: 40, cliffGrain: 74, cliffLichen: 54,
    realHeight: 19.8, realPace: .78, sun: 72, mist: 31, audioSpray: 44,
  }, view(-14, 5, 12, 3.1, -1.45), view(53, 9, 10.2, 3.1, -1.6), view(-39, -11, 7.3, 4, -2.2))

visit('Cullasaja Falls', 'Cullasaja Gorge · Nantahala',
  'Broad steps become short broken runs. Pick out the shelf that sends the river across the frame.', {
    terrainSeed: 724, slideSteps: 6, slideRun: 7.3, slideLedge: .63, slideBend: -1.45,
    slideGather: -.14, slideBeds: .57, slideRound: .33, flow: 13.4, lip: .73,
    realHeight: 61, realPace: .74, cliffLedges: 63, autumn: 36, sun: 154,
    cliffFracture: 60, cliffGrain: 80, cliffLichen: 32,
  }, view(-24, 19, 17, 3, .64), view(31, 29, 14.6, 3.1, .5), view(-7, 6, 8, 1.55, 2.8))

// A single divided feed approximates the convergence of two creeks here.
visit('Soco Falls', 'Soco Creek and Brush Creek · Qualla Boundary',
  'Two streams converge in a pocket of shade. Trace the dark seam between them toward the pool.', {
    terrainSeed: 19, waterfallShape: 'Curtain', fallBands: 2, fallGap: 58, fallIrregularity: 52,
    fallGather: 89, fallWaist: .69, fallFocus: 74, fallFlare: .55, lip: .93, flow: 8.7, realLight: .58,
    cliffShore: 98, cliffLedges: 49, mossCover: 1.48, sun: 56, sunlight: .78,
    cliffFracture: 56, cliffGrain: 72, cliffLichen: 42,
  }, view(-8, 16, 12, 2.9, -1.75), view(28, 26, 11.6, 3.4, -2), view(-24, 2, 7.7, 1.6, -1.34))

visit('Mingo Falls', 'Mingo Creek · Qualla Boundary',
  'Silver streaks run down a steep dark face. Watch how little foam survives beyond the foot.', {
    terrainSeed: 120, slideSteps: 5, slideRun: 2.4, slideLedge: .29, slideGather: -.37,
    slideBeds: .52, slideRound: .58, flow: 4.2, lip: .29, realHeight: 36, realPace: .91,
    tintStoneHue: 211, tintStoneAmount: 24, foam: 21, mist: 10, spray: 19, cliffShore: 85,
    cliffFracture: 52, cliffGrain: 86, cliffLichen: 36,
  }, view(2, -4, 12.8, 3.4, -1.84, 42), view(-31, 16, 10.9, 3.4, -2), view(18, 6, 7, 2.1, -1.3))

visit('Juney Whank Falls', 'Deep Creek · Great Smoky Mountains',
  'Two steep runs meet on a short shelf. The second shot in the tour looks across that shelf from bridge height.', {
    terrainSeed: 330, slideSteps: 2, slideRun: 4.5, slideLedge: .5, slideGather: .41,
    slideBeds: .64, slideRound: .54, lip: .55, flow: 6.3, mossCover: 1.39, cliffShore: 77,
    cliffFracture: 78, cliffGrain: 60, cliffLichen: 22,
    autumn: 26, ambient: 1.17, audioDrops: 32,
  }, view(-14, 7, 11.8, 3, -.9), view(35, 1, 9, 3.5, -1.1), view(4, 21, 7.4, 1.35, .45, 40))

visit('Elk River Falls', 'Elk River · Elk Park',
  'One strong outlet sends a tight jet across the shadow. Watch the foam fan out on the open pool.', {
    terrainSeed: 251, flow: 20.2, lip: .59, reach: 1.22, fallWaist: .68, fallFocus: 61,
    realHeight: 15.3, realPace: .93, foam: 91, mist: 32, spray: 75, impactMist: 47,
    cliffShore: 14, depth: 3.6, audioRoar: 78, reflection: 91,
    cliffFracture: 68, cliffGrain: 94, cliffLichen: 10,
  }, view(19, 7, 13.2, 2.5, -.75), view(-39, 15, 11.6, 3.1, -1.65), view(3, 4, 8.35, .73, -.3, 42))

visit('Crabtree Falls', 'Blue Ridge Parkway · Little Switzerland',
  'Look at the narrow top first. Follow a single thread as the water widens across the rock.', {
    terrainSeed: 339, slideRun: 4.3, slideSteps: 4, slideGather: -.96, slideBeds: .81,
    slideRound: .46, slideLedge: .28, flow: 7.5, lip: .39, mist: 11, spray: 22,
    mossCover: 1.57, realHeight: 21, realPace: .75, tintStoneHue: 209, tintStoneAmount: 17,
    cliffFracture: 64, cliffGrain: 84, cliffLichen: 34,
  }, view(3, 1, 11.6, 3, -.73), view(38, 17, 11.8, 3.25, -1.1), view(-14, 10, 7.1, 1.48, .5))

visit('Roaring Fork Falls', 'South Toe valley · Mount Mitchell',
  'Round shelves carry a small stream to the right and back through the moss.', {
    terrainSeed: 80, flow: 4.8, lip: .42, slideRun: 8, slideDrop: 4.35, slideSteps: 6,
    slideLedge: .56, slideBend: 1.5, slideRound: .85, slideBeds: .29,
    mossCover: 1.72, cliffTrees: 100, spray: 18, audioRoar: 31, audioDrops: 38,
    cliffFracture: 28, cliffGrain: 72, cliffLichen: 78,
  }, view(-17, 17, 14, 2, 1.25), view(27, 36, 13, 2.2, 1.2), view(-25, 4, 8, 2, 1.2, 39, .45))

visit('Catawba Falls', 'Catawba River · Old Fort',
  'A flight of little steps runs in and out of the green. Try counting from the bottom up.', {
    terrainSeed: 192, slideRun: 7.2, slideSteps: 7, slideBend: -.8, slideGather: -.55,
    slideBeds: .58, slideLedge: .68, slideRound: .36, lip: .48, flow: 8.2, mist: 12,
    mossCover: 1.63, cliffLedges: 66, shrubs: 68, strata: .82, wetness: 94,
    cliffFracture: 82, cliffGrain: 76, cliffLichen: 68,
  }, view(18, 14, 14, 3, .72), view(-24, 31, 12.45, 3, .42), view(4, 1, 7.8, 1.55, 2.84))

visit('Pearson’s Falls', 'Colt Creek · Saluda',
  'The shaded ledges break the stream into short silver bands. The last few drops barely stir the pool.', {
    terrainSeed: 108, slideRun: 5.65, slideSteps: 5, slideRound: .36, slideGather: -.35,
    slideLedge: .73, slideBeds: .38, lip: .52, flow: 5.1, mist: 9, spray: 14,
    cliffShore: 86, sun: 48, ambient: 1.17, shrubs: 32, mossCover: 1.54, audioRoar: 32,
    cliffFracture: 30, cliffGrain: 78, cliffLichen: 38,
  }, view(-8, 5, 11.9, 3, 0), view(35, 18, 12.2, 3.15, -.42), view(-18, 6, 8.6, 1.58, 1.62, 39))

visit('Hickory Nut Falls', 'Fall Creek · Chimney Rock',
  'Follow the slender stream down the tall face. The dark wet track is much wider than the water.', {
    terrainSeed: 404, slideRun: 1.1, slideSteps: 4, slideLedge: .24, slideRound: .63,
    slideGather: .27, slideBeds: .31, flow: 2.8, lip: .22, realHeight: 123, realPace: .85,
    cliffSeeps: 87, cliffLedges: 15, cliffTrees: 45, cliffShore: 14, spray: 22, mist: 14,
    cliffFracture: 24, cliffGrain: 58, cliffLichen: 14,
  }, view(4, -6, 15, 3.45, -2.6, 36), view(32, 10, 12.8, 3, -2.4, 40), view(-12, -13, 8, 4.6, -2.65))

visit('High Shoals Falls', 'South Mountains · Jacob Fork',
  'Find the hard landing. Watch the stream change direction as it crosses the lower shelves.', {
    terrainSeed: 375, slideRun: 5.6, slideSteps: 4, slideLedge: .7, slideRound: .21,
    slideCut: .5, slideGather: .49, slideBend: .82, slideBeds: .46, flow: 12.4, lip: .66,
    spray: 68, foam: 74, mist: 33, cliffShore: 82, autumn: 39, audioSpray: 47,
    cliffFracture: 88, cliffGrain: 76, cliffLichen: 28,
  }, view(-13, 12, 13.7, 3, .1), view(24, 33, 12, 3, -.1), view(7, 6, 7.7, 1.15, 1.69))

visit('Stone Mountain Falls', 'Stone Mountain · Alleghany and Wilkes',
  'A bright line traces the long curve of the slab. The small ripples at the foot give the slope away.', {
    terrainSeed: 230, slideRun: 7.6, slideSteps: 1, slideRound: .87, slideBulge: .47,
    slideBeds: .03, slideGather: .54, lip: .24, flow: 3.7, mist: 4, spray: 11, foam: 18,
    realHeight: 61, realPace: .68, realLight: .56, cliffLedges: 9, cliffTrees: 55, sun: 142,
    cliffFracture: 10, cliffGrain: 52, cliffLichen: 8,
  }, view(-7, 8, 14, 2.7, .9), view(41, 21, 14.8, 3, .9), view(-21, 3, 7.9, 1.15, 3.6))

visit('Window Falls', 'Hanging Rock · Stokes County',
  'The last stream falls past a recess in the rock. Look into the shade and listen for the separate drops.', {
    terrainSeed: 187, slideRun: 2.6, slideSteps: 2, slideLedge: .65, slideGather: .37,
    slideCut: .85, slideRound: .13, lip: .29, flow: 3.5, cliffBelly: -96, cliffCaves: 95,
    cliffLedges: 68, cliffCap: 1.13, mist: 6, spray: 13, foam: 14, audioRoar: 22, audioDrops: 53,
    cliffFracture: 38, cliffGrain: 90, cliffLichen: 52,
  }, view(15, 6, 10.7, 3, -1.35), view(-43, 13, 10.8, 3, -1.5), view(8, -9, 7, 3.8, -2.05, 44))

export const northCarolina: Reel = { name: 'North Carolina Waterfalls', scenes, cues }
