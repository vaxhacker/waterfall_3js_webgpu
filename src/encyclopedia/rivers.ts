import type { Entry } from '@waterfallsim/studio/encyclopedia/entry'
import { studies as s } from '@waterfallsim/studio/encyclopedia/water-sources'

/** A reading path from the approach to the wet margin of the pool. */
export const rivers: readonly Entry[] = [
  {
    id: 'cross-sections', title: 'Gauging a river on a bend', subject: 'rivers',
    summary: 'A rope stretched diagonally across the stream is longer. Does it catch more water?',
    text: [
      { title: 'A line from bank to bank', text: [
        'Picture a line across the river and a curtain hanging from it right down to the bed. In one second, how much water passes through the curtain? That is the [discharge](discharge). A leaf racing along the line can go very fast without crossing it at all.',
      ] },
      { title: 'A slow bank and a deep run', text: [
        'Divide the curtain into narrow strips. For each strip measure the depth and the speed across it, averaged from top to bottom. Add the flows. A rock that sticks up through the river takes a strip out of the sum. In the lee of the rock an eddy can carry water back across the line. Give that strip a minus sign.',
        'Suppose the left half of a 4 m channel is half a meter deep and runs at 1 m/s. The right half is 1.5 m deep and runs at 3 m/s. The two sides carry 1 and 9 m³/s. Multiplying the width by the two simple averages gives only 8. The faster half also has more water in it.',
      ] },
      { title: 'The same current, a longer rope', text: [
        'Turn the line 60° from square across a straight uniform reach. The rope is twice as long. The speed through the curtain is halved. Those two changes cancel. On a curved crest the angle can change all along the lip.',
      ] },
    ],
    technical: [
      { title: 'Count only crossings', formula: 'crossing', text: [
        'A strip 2 m across and 0.75 m deep carries water at 4 m/s, 60° off the perpendicular. Its contribution is 2 × 0.75 × 4 × 0.5 = 3 m³/s. Keep the downstream side of the line the same throughout. If a meter already reports the perpendicular component, use it directly.',
        'Equality between two sections assumes steady flow, no side inflow or loss and no change of storage between them. [A fork](divided-river) needs a longer account.',
      ] },
    ],
    scenes: ['Before the Plunge'], see: ['discharge', 'divided-river', 'tracer', 'brink', 'channel-strips'],
    sources: [s.crossing, s.stream, s.storage],
  },
  {
    id: 'divided-river', title: 'Islands, side falls and storage', subject: 'rivers',
    summary: 'How to follow one river when it pours over several ledges and waits between them.',
    text: [
      { title: 'Two kinds of split', text: [
        'At [Iguazú](iguazu) islands break the crest into many pieces. To find the total flow over the falls, add the water crossing each wet opening once. A deeper opening may carry most of it. Counting curtains gives no reliable division.',
        'At [Moconá](mocona) the river falls sideways into a long cleft. Water lost from the shelf is gained by the channel below. Follow just the shelf and its discharge dwindles downstream. Count the entire river and the transfer cancels.',
      ] },
      { title: 'A lake in the stairs', text: [
        'In a chain of pools such as [Plitvice](plitvice), a surge can reach the top step while the lowest spill is still running at its old rate. The difference is in the rising pools. As the river falls again, a pool can release more than comes into it.',
      ] },
      { title: 'When the lower river rises', text: [
        'A higher river can make a waterfall shorter. At Moconá the lower channel fills and hides the ledge. A free sheet needs air below it. Once the lower water covers the outlet, a rule for a [free brink](brink) no longer measures the flow.',
      ] },
    ],
    technical: [
      { title: 'Where the extra water went', formula: 'storage', text: [
        'For 30 s a terrace receives 12 m³/s and its two outlets pass 5 and 4 m³/s. It gains (12 − 5 − 4) × 30 = 90 m³. Over a constant 600 m² that adds 0.15 m of depth. Use mean rates over the interval. A rising surface usually changes both the area and the spill.',
      ] },
    ],
    scenes: ['Iguazú Falls'], see: ['mocona', 'iguazu', 'plitvice', 'cross-sections', 'tracer'],
    sources: [s.storage, s.stream,
      { title: 'Moconá', publisher: 'Misiones Turismo', url: 'https://misiones.tur.ar/en/mocona/' },
      { title: 'Iguazú and Iguaçu waterfalls', publisher: 'IUGS Geological Heritage Sites', url: 'https://iugs-geoheritage.org/geoheritage_sites/iguazu-iguacu-waterfalls/' }],
  },
  {
    id: 'tracer', title: 'Dye, drift and travel time', subject: 'rivers',
    summary: 'A short pulse of color can pass a downstream station for minutes. Which part tells the time?',
    text: [
      { title: 'Three arrivals', text: [
        'Imagine a brief streak of dye crossing a stream. Farther down, a detector sees the first trace, then the highest concentration, then a long tail. First arrival depends partly on how faint a trace it can see. The peak tells when the strongest color passed.',
      ] },
      { title: 'The quiet route', text: [
        'The fast run in midstream pulls ahead. Dye that spends a while in a quiet pocket behind a boulder can return to the main current much later. Turbulent mixing trades water between routes. This spreading along the river is called longitudinal dispersion.',
        'A surface patch of foam can tell you about one route. It can ride the wind and collect along a seam, while a dissolved tracer can also take the deep route.',
      ] },
      { title: 'Spacing between streaks', text: [
        'Two streaks a second apart can stay a second apart as they accelerate over the [brink](brink). They occupy more meters of river each second. A standing [wave](standing-waves) between them may stay beside the very same stone.',
      ] },
    ],
    technical: [
      { title: 'Add the seconds along the path', text: [
        'For a steady current, travel time is the sum of each length divided by its local speed. A 12 m run at 3 m/s takes 4 s. Another 12 m at 1 m/s takes 12 s. Covering 24 m in 16 s gives 1.5 m/s. An arithmetic mean of the two speeds would give 2 m/s.',
        'That sum follows one path. To find the mean arrival of the dye, weight each sampling time by the mass passing then. With a well mixed cross-section, that mass is concentration × discharge × sample interval.',
      ] },
    ],
    scenes: ['Before the Plunge'], see: ['cross-sections', 'standing-waves', 'surges', 'foam-rafts'],
    sources: [s.travel, s.crossing, s.storage],
  },
  {
    id: 'standing-waves', title: 'Standing waves over a shoal', subject: 'rivers',
    summary: 'A ridge stays above a stone while flecks of white travel through it.',
    text: [
      { title: 'Keep one stone in sight', text: [
        'A rock deflects fresh water upward all day. The hump above it can sit in one place even though every bit of water in it has changed. Follow a fleck through the hump and you can see the difference between a pattern and the current.',
      ] },
      { title: 'News travels both ways', text: [
        'In still shallow water, a small long wave spreads at a speed set by depth. In a current, add the river’s speed for the wave headed downstream and subtract it for the one trying to travel upstream. At the critical speed the upstream wave stands still relative to the bank.',
      ] },
      { title: 'A warning about ripples', text: [
        'A stationary hump by itself gives no exact depth. The stone can force a standing pattern. Short ripples also feel surface tension, and waves traveling across a stream meet only part of its current. Look for a [hydraulic jump](hydraulic-jump) where a fast run meets deeper water.',
      ] },
    ],
    technical: [
      { title: 'A wave and a leaf', formula: 'wave', text: [
        'In 0.40 m of water the long wave speed is 1.98 m/s. With the river moving at 1.50 m/s the upstream crest still makes 0.48 m/s against the current. At 2.50 m/s the river sweeps even that crest downstream at 0.52 m/s.',
      ] },
      { title: 'Compare the two speeds', formula: 'froude', text: [
        'The two Froude numbers are 0.76 and 1.26. This comparison assumes a broad rectangular section, small waves much longer than the depth and a reasonably uniform current. A breaking crest violates the small-wave assumption.',
      ] },
    ],
    scenes: ['Before the Plunge'], see: ['tracer', 'hydraulic-jump', 'discharge', 'surges'],
    sources: [s.critical, s.waves, { title: 'Capillary and gravity waves', publisher: 'MIT', url: 'https://web.mit.edu/fluids-modules/waves/www/material/chap-1.pdf' }],
  },
  {
    id: 'hydraulic-jump', title: 'Hydraulic jumps', subject: 'rivers',
    summary: 'A fast, shallow tongue meets slow, deep water. The river steps upward and gives up energy.',
    text: [
      { title: 'An uphill step', text: [
        'Below a smooth chute the water may be clear and only ankle deep. Then it piles up in a rolling white ridge. Downstream it is deeper and slower. The raised surface comes at the expense of speed. Gravity still carries the river downhill overall.',
      ] },
      { title: 'Water turning back', text: [
        'In a strong jump the tongue shoots under the surface and a roller turns back above it. Foam can make several trips around the roller while most of the river passes on underneath. A weak jump can be a quiet train of waves.',
      ] },
      { title: 'Where it stands', text: [
        'The depth downstream helps set the position of the jump. Too little water there and the jump can move downstream. Too much and the fast tongue can run under a submerged roller. A [plunging jet](plunge-pool) enters a pool from above and needs a different calculation.',
      ] },
    ],
    technical: [
      { title: 'The two depths', formula: 'jump', text: [
        'For 0.20 m of water at 4 m/s the incoming [Froude number](standing-waves) is 2.86. The second depth works out to 0.714 m. At the same flow per meter of width, 0.8 m²/s, the mean speed there falls to 1.12 m/s.',
        'This is a momentum balance between two nearly uniform sections in a level rectangular channel. It assumes pressure set by depth at each end and little bed friction through the jump. It predicts a matching depth, not the length of the roller.',
      ] },
      { title: 'The missing energy', text: [
        'Compare depth plus speed squared divided by 2g on each side. It falls from 1.02 m to 0.78 m. The missing 0.24 m of head goes into turbulent motion and ultimately heat. The [volume passing](discharge) each second stays the same.',
      ] },
    ],
    scenes: ['Flood Stage'], see: ['standing-waves', 'white-water', 'plunge-pool', 'brink'],
    sources: [s.jump, s.critical, { title: 'The 1983 hydraulic jump in Crystal Rapid', publisher: 'Journal of Geology, hosted by the University of Illinois', url: 'https://geology.illinois.edu/~skieffer/papers/CrystalRapid_JGeol_1985.pdf' }],
  },
  {
    id: 'brink', title: 'Drawdown at the brink', subject: 'rivers',
    summary: 'The last meter of river can change where a waterfall lands.',
    text: [
      { title: 'Three places to measure', text: [
        'Upstream, the depth and speed belong to the approaching river. Near a free drop the surface draws down as the current accelerates. In a smooth level channel with a slow approach, the water passes through [critical depth](standing-waves) a little upstream of the end. At the edge it is shallower still.',
      ] },
      { title: 'Water loses its support', text: [
        'A long way upstream the pressure at the bed is nearly the weight of the water above each unit of area. At the lip the paths curve down. The underside of the escaping sheet meets air. Extending the upstream pressure rule right out to the edge misses that change.',
      ] },
      { title: 'What the throw tells you', text: [
        'Seen from the side, two streams leaving level at different speeds fall the same vertical distance in the same time, if air resistance is small. The quicker one lands farther out. This is one way to read a [gap behind the water](behind-the-fall).',
      ] },
    ],
    technical: [
      { title: 'A channel carrying 4 m³/s', formula: 'critical-depth', text: [
        'Consider a 4.2 m wide approach, 0.75 m deep. The mean speed is 4 / (4.2 × 0.75) = 1.27 m/s. At a 3.9 m wide control the flow per meter is 1.026 m²/s. Critical depth is 0.475 m and critical speed 2.16 m/s. The end depth estimate is 0.340 m, giving a launch speed of about 3.02 m/s.',
        'The 0.715 factor comes from a particular free overfall. Use a smooth rectangular channel, slope at most 0.0025, slow approach, width at least three critical depths and a free drop exceeding 0.6 critical depths. Rough lips, steep chutes, clinging water and high tailwater call for measurements.',
      ] },
      { title: 'Two different landing places', formula: 'reach', text: [
        'Over a 6.4 m drop the flight lasts 1.14 s. Using the approach speed would put the landing 1.45 m out. Using the edge estimate gives 3.45 m. Both assume a level launch and still air with negligible drag. A ledge can cut either flight short.',
      ] },
    ],
    scenes: ['Clear Over the Lip'], see: ['discharge', 'standing-waves', 'thinning-sheet', 'cross-sections', 'impact'],
    sources: [s.critical, s.endDepth, s.flight],
  },
  {
    id: 'thinning-sheet', title: 'A thinner sheet and a wider veil', subject: 'rivers',
    summary: 'A waterfall can spread out in the air even as its liquid core draws thinner.',
    text: [
      { title: 'A slice across the fall', text: [
        'Cut a narrow ribbon out of a waterfall in your imagination. The same volume passes the top and bottom each second if no water escapes sideways. Farther down it moves faster. A slice taken square across its path must contain less water per meter of travel.',
      ] },
      { title: 'Which edge did you measure?', text: [
        'The sheet, or nappe, has a ragged fringe of drops and trapped air. A probe near the fringe may see air nine tenths of the time. A probe near the middle may hardly see air at all. Measure between the two airy edges and the veil can widen even as the solid-water equivalent shrinks.',
        'A bright patch can owe its brightness to the many surfaces that scatter light. A dark gap may still carry threads of water. A photograph alone cannot tell you the [discharge](discharge).',
      ] },
      { title: 'What the probes found', text: [
        'In experiments over a sharp weir, Carrillo and colleagues compared several ways of drawing the edge. Their 2020 paper found the 10% air contour close to the thickness predicted from gravity. In the 2021 tests the 50% contour came close before breakup. A single contour cannot stand for all sheets.',
      ] },
    ],
    technical: [
      { title: 'Thickness with the air squeezed out', formula: 'thickness', text: [
        'Take 0.096 m³/s per meter of width, the largest flow per meter in the 2021 series. At 2.25 m/s the equivalent thickness is 42.7 mm. At 6 m/s it would be 16 mm. The first speed is from the study. The second is an example.',
        'For an observed envelope 40 mm thick, 16 mm of liquid would imply 60% air if all parts moved at the same speed. A slower fringe breaks that shortcut. Then add each thin strip’s thickness times its liquid fraction times its speed across the slice.',
      ] },
    ],
    scenes: ['Skógafoss'], see: ['brink', 'ribbons', 'surges', 'impact', 'white-water', 'air-fraction'],
    sources: [s.nappe, s.air, s.flight],
  },
  {
    id: 'ribbons', title: 'Ribbons, holes and beads', subject: 'rivers',
    summary: 'Some gaps begin in the rock. Others open in the air and travel down with the water.',
    text: [
      { title: 'Trace a gap upward', text: [
        'If a dark stripe runs all the way back to a high spot on the lip, the river may be dividing before it leaves the rock. As the level rises, water can cross the high spot and join two ribbons. A hole that opens below a continuous lip has another history.',
      ] },
      { title: 'A rim forms', text: [
        'Surface tension pulls on both faces of a torn sheet. The edges draw away from the hole. Water swept up by the moving edge gathers in a thick rim. A long thin thread can neck down and separate into beads. Look for families of drops along the same flight path.',
      ] },
      { title: 'A pattern on the pool', text: [
        'Several steady ribbons can leave distinct pale patches on the water below. Between them a quieter seam may persist. The seam can disappear when the [jets spread under water](plunge-pool), even if the falling ribbons stay separate all the way down.',
      ] },
    ],
    technical: [
      { title: 'The Taylor–Culick speed', formula: 'retraction', text: [
        'A 1 mm sheet of water at room temperature gives about 0.38 m/s. In a tenth of a second the two retreating sides add about 7.6 cm to a hole’s diameter. A sheet four times as thick gives half the speed.',
        'This speed is relative to the moving water. It assumes a thin uniform sheet with little viscous resistance and an established rim. It cannot say where the first puncture appears. A new tear is also being stretched by the [accelerating current](surges).',
      ] },
    ],
    scenes: ['Red Maple Pass'], see: ['thinning-sheet', 'surges', 'spray', 'foam-rafts', 'jog', 'folded-curtain'],
    sources: [s.film, s.air, { title: 'Comments on a ruptured soap film', publisher: 'Caltech', url: 'https://authors.library.caltech.edu/records/frtzk-83q98' }],
  },
  {
    id: 'impact', title: 'When a waterfall strikes a ledge', subject: 'rivers',
    summary: 'A broad splash can mark a hard turn in the current halfway down a cliff.',
    text: [
      { title: 'The first landing', text: [
        'At [Kegon](kegon) the water strikes a ledge on its way down. Split the journey there. A burst of spray, a sheet spreading over rock and a stream that clears the ledge all leave with different speeds and directions. The height of the whole cliff is a poor guide to the speed of the second impact.',
      ] },
      { title: 'Head on or glancing', text: [
        'On a flat shelf the downward part of the velocity drives the water into the rock. On a steep face much of the same motion runs along it. A fast stream grazing the wall can leave a shining film where a slower one hitting squarely throws a fan of spray.',
      ] },
      { title: 'The long way round', text: [
        'After a short surge, the first pulse reaches the pool directly. The portion caught on rock can keep feeding the pool after that pulse has passed. Count it once, when it arrives. [Wet stone](wet-rock) can stay dark long after the moving film has gone.',
      ] },
    ],
    technical: [
      { title: 'A tenth of a second of water', text: [
        'At 2 m³/s the next 0.10 s brings 0.20 m³, about 200 kg. Suppose the speed perpendicular to a fixed plate is 8 m/s and that component falls to zero. The change in momentum is 200 × 8 = 1,600 N·s, or 16 kN of mean force over that interval. Half the perpendicular speed gives half the impulse and a quarter of the normal kinetic energy.',
        'This estimates one component of momentum transfer. Rebound, an uneven footprint, trapped air and fluctuations in pressure matter. Dividing by a guessed area cannot recover the peak pressure in a crack.',
      ] },
    ],
    scenes: ['Jog Falls'], see: ['kegon', 'takakkaw', 'plunge-pool', 'wet-rock', 'foam-rafts', 'time-steps'],
    sources: [s.impact, s.jets, s.flight],
  },
  {
    id: 'foam-rafts', title: 'Foam rafts and bubble trails', subject: 'rivers',
    summary: 'The splash, the cloud of air below it and the lace on the surface can be in three different places.',
    text: [
      { title: 'A ring before a bubble', text: [
        'Even a smooth stream can disturb the pool and send rings across it. To leave a cloud of bubbles it must also carry air below the surface. Folds on a rough jet can take pockets of air down. Two streams arriving at the same speed can look very different under water.',
      ] },
      { title: 'Where the white patch begins', text: [
        'Water in the jet can carry bubbles deeper than they would rise in the same time. As the jet slows and turns, buoyancy wins. A sideways current shifts the bubbles before they can join the surface raft. That is why a white streak can begin some distance from the splash.',
      ] },
      { title: 'Aging at the surface', text: [
        'Liquid drains out between bubbles. Films rupture and neighboring bubbles merge. Gas can also diffuse from small bubbles into larger ones without a film breaking. A raft can still cover much the same area while holding much less liquid.',
        'Natural surface-active substances from decaying plants can help the films last. The current stretches a patch into lace where one side moves faster. A white stripe alone tells little about the amount of air still under water.',
      ] },
    ],
    technical: [
      { title: 'An offset you can estimate', text: [
        'Take a bubble 0.60 m down, rising at an assumed 0.20 m/s through water moving sideways at 0.8 m/s. It needs 3 s and travels 2.4 m downstream. A downward current of 0.10 m/s doubles both figures. If it matches the rise speed the simple clock stops working.',
        'Real bubbles change size, meet eddies and take different paths. This calculation starts after the bubble has escaped the descending core. It gives no threshold speed for air entrainment.',
      ] },
    ],
    scenes: ['Hidden Sanctuary'], see: ['white-water', 'plunge-pool', 'tracer', 'sound', 'hydraulic-jump'],
    sources: [s.bubbles, s.roughness,
      { title: 'Physical chemistry in foam drainage and coarsening', publisher: 'Université de Rennes', url: 'https://perso.univ-rennes1.fr/arnaud.saint-jalmes/review_saintjalmes_drainage_coarsening_final.pdf' },
      { title: 'Foam, a naturally occurring phenomenon', publisher: 'Michigan Department of Environment, Great Lakes, and Energy', url: 'https://www.michigan.gov/egle/about/organization/water-resources/glwarm/naturally-occurring-phenomena/foam' }],
  },
  {
    id: 'wet-rock', title: 'Wet rock at the waterline', subject: 'rivers',
    summary: 'A glint can vanish in an instant. The dark outline of the splash can last much longer.',
    text: [
      { title: 'One rock, two reflections', text: [
        'Watch the bank as a small wave falls away. A patch of sky slides across the film on the stone. Once the film breaks up the bright reflection goes with it. Water can remain in pores and cracks long after the rock loses its shine.',
      ] },
      { title: 'Why a wet surface can look darker', text: [
        'Light scattered back from rough stone under a film meets the underside of the water surface. At a grazing angle it can be reflected back into the stone and have another chance to be absorbed. Water filling gaps between grains can also reduce scattering. The effect varies with the stone and the viewing angle.',
      ] },
      { title: 'The thin rim beside the bank', text: [
        'At a quiet waterline a meniscus bends the surface close to the rock. The angle of contact and the shape of the rock set the local curve. A bright rim can stay beside a boulder as a much broader band of foam drifts past.',
      ] },
    ],
    technical: [
      { title: 'Where gravity and surface tension balance', formula: 'capillary', text: [
        'For clean water and air, take 0.073 N/m and a density difference of about 1,000 kg/m³. The capillary length is 0.00273 m, less than three millimeters. It is a scale for the bend. It gives neither the height of a splash nor the width of the dark stain left as a river falls.',
      ] },
    ],
    scenes: ['Hidden Sanctuary'], see: ['impact', 'reflected-light', 'water-glitter', 'foam-rafts'],
    sources: [s.interfaces,
      { title: 'Why some things are darker when wet', publisher: 'Applied Optics', url: 'https://opg.optica.org/ao/abstract.cfm?uri=ao-27-7-1278' },
      { title: 'Flow with free surface, chapter 11', publisher: 'Rice University', url: 'https://www.owlnet.rice.edu/~ceng501/Chap11.pdf' }],
  },
]
