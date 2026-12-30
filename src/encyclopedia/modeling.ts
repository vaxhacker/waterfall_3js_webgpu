import type { Entry } from '@waterfallsim/studio/encyclopedia/entry'
import { studies as s } from '@waterfallsim/studio/encyclopedia/water-sources'

/** From a scale model and a few measurements to a prediction we can check. */
export const modeling: readonly Entry[] = [
  {
    id: 'model-scale', title: 'A waterfall on a table', subject: 'modeling',
    summary: 'Shrink a waterfall to a twenty-fifth of its height and the water needs a fifth of the speed.',
    text: [
      { title: 'Will the sheet clear the ledge?', text: [
        'Imagine a 10 m waterfall with a rock shelf at pool level jutting 6 m from the cliff. Build a scale model 40 cm high. Give it a 24 cm shelf. How fast should the water leave the lip for the little fall to answer the question?',
      ] },
      { title: 'Two clocks', text: [
        'Ignore drag. Water leaving the lip horizontally takes about 1.43 seconds to fall 10 m. On the table it takes just 0.286 seconds. To cover a twenty-fifth of the distance in a fifth of the time, the water must travel at a fifth of the speed.',
      ] },
      { title: 'Where the likeness ends', text: [
        'At 1 m/s the model jet lands 28.6 cm out, clear of the shelf. At 5 m/s the full jet reaches 7.14 m. Check where the main sheet lands. Spray may still wet the rock. Water keeps its [capillary length](wet-rock) of about 2.7 mm. Surface tension now matters across a much larger share of the little sheet.',
      ] },
    ],
    technical: [
      { title: 'Match the Froude number', formula: 'froude', text: [
        'Take a rectangular stream 5 m wide and 1 m deep moving at 5 m/s. On the table it runs 20 cm wide and 4 cm deep at 1 m/s. Both currents travel at 1.60 times the speed of their [long waves](standing-waves).',
      ] },
      { title: 'Size the pump', formula: 'discharge', text: [
        'The big stream carries 25 m³/s. The model needs 0.20 × 0.04 × 1 = 0.008 m³/s, or 8 liters each second. The flow shrinks by a factor of 25 × 25 × 5 = 3,125.',
      ] },
    ],
    diagram: 'miniature',
    see: ['two-views', 'launch-angle', 'checking-models', 'discharge', 'skogafoss'],
    sources: [s.critical, s.flight, s.stream, s.interfaces],
  },
  {
    id: 'two-views', title: 'A gorge from two photographs', subject: 'modeling',
    summary: 'The bridge at Multnomah Falls hides the pool that joins the two drops. A second view puts it back.',
    text: [
      { title: 'Where the water disappears', text: [
        'From below [Multnomah Falls](multnomah) the upper thread seems to run straight into the arch. A model built from that view alone could put the lower lip directly under the upper one. Where would the water turn?',
      ] },
      { title: 'Look along the deck', text: [
        'Compare the front and deck views in the Historic American Engineering Record. Trace the arch ends and the edge of the walking surface. The rail hides different parts of the creek in each picture. Keep the same supports in both views and leave room behind them for the [upper pool](pool-budget).',
      ] },
      { title: 'Which scale?', text: [
        'The scene shortens the gorge and brings the lower fan forward so both falls fit in the frame. The rail gives a local scale at the bridge. Carry that scale up the more distant cliff and the [height estimate](measuring) can go badly wrong.',
      ] },
    ],
    technical: [
      { title: 'A ratio that can be checked', text: [
        'Near the middle of the Forest Service photograph, the rail rises about 226 pixels above the deck. From the deck to the underside of the arch is about 129 pixels in the same view. That gives a ratio of 129 / 226, or 0.57.',
        'If both lengths were upright at the same distance from a level camera, the 3.5 ft rail would give about 2 ft for the second length. The camera looks up and the two edges sit at different depths. Use 0.57 to check a matching camera view. Leave the thickness of the arch open until there is a measurement.',
      ] },
    ],
    scenes: ['Multnomah Falls', 'Closed Until the Thaw'],
    see: ['multnomah', 'model-scale', 'cascade-stages', 'measuring'],
    sources: [
      { title: 'Multnomah Falls Footbridge, history and design, HAER OR-36-I', publisher: 'Library of Congress', url: 'https://tile.loc.gov/storage-services/master/pnp/habshaer/or/or0300/or0369/data/or0369data.pdf#page=12' },
      { title: 'Brian Grogan, Multnomah Falls Footbridge, photographs', publisher: 'Library of Congress', url: 'https://www.loc.gov/resource/hhh.or0369.photos/?st=gallery' },
      { title: 'Upper footbridge at Multnomah Falls, Columbia River Gorge', publisher: 'U.S. Forest Service', url: 'https://commons.wikimedia.org/wiki/File:Upper_Footbridge_at_Multnomah_Falls-_Columbia_River_Gorge.jpg' },
      { title: 'Multnomah Falls and the lower cascade', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/media/images/multnomah-falls-0' },
    ],
  },
  {
    id: 'channel-strips', title: 'A current between samples', subject: 'modeling',
    summary: 'Three samples miss a fast ribbon of water. Four evenly spaced samples make it three times as wide.',
    text: [
      { title: 'One speed for a whole strip', text: [
        'Imagine a stream 12 m wide feeding a waterfall. A leaf races ahead of its neighbors in a narrow current between 4 and 5 m from the left bank. How much of that current will a model catch?',
        'Divide a [cross section](cross-sections) into equal strips. Give each strip the depth and depth-averaged speed at its center. The strip width sets the spatial resolution of the model.',
      ] },
      { title: 'A better look, a worse estimate', text: [
        'With three strips the samples fall at 2, 6 and 10 m. All miss the fast water. With four strips the second sample lands at 4.5 m, right in the middle of it. Now the model makes that current three times as wide.',
      ] },
      { title: 'Where to spend a measurement', text: [
        'Put strip boundaries at both edges of the fast water. At [Rhine Falls](rhine) the limestone towers suggest another place for a boundary, where water meets bare rock. Check the total against an upstream gauge when flow is steady and the reach neither gains nor loses water.',
      ] },
    ],
    technical: [
      { title: 'Three estimates of one discharge', formula: 'crossing', text: [
        'In the imaginary stream the depth is 0.5 m throughout. Water crosses the line squarely at 5 m/s in the fast strip and 1 m/s elsewhere. Three samples give 12 × 0.5 × 1 = 6 m³/s. Four give 0.5 × (3 × 5 + 9 × 1) = 12 m³/s.',
        'Twelve strips a meter wide fit the current exactly. They give 0.5 × (1 × 5 + 11 × 1) = 8 m³/s. The first estimate was 25% low. The second was 50% high.',
      ] },
    ],
    diagram: 'channel', see: ['cross-sections', 'discharge', 'rhine', 'checking-models'],
    sources: [s.crossing, s.storage],
  },
  {
    id: 'launch-angle',
    title: 'Two arcs to the same pool',
    subject: 'modeling',
    summary: 'A third point on a waterfall’s curve can tell two launch speeds apart.',
    text: [
      { title: 'Mark the ends', text: [
        'Imagine a side view of a narrow ribbon of water. From the lip to first contact with the pool it falls 12 m and travels 5 m out. Can we work backward from that horizontal throw to the speed at the lip?',
      ] },
      { title: 'Tilt the launch', text: [
        'Sketch one arc that starts level. Draw another leaving the same spot at 15° below horizontal. The second ribbon already has a downward speed, so it reaches the pool sooner. To cover the same 5 m in less time, it needs more horizontal speed too.',
      ] },
      { title: 'Halfway out', text: [
        'At 2.5 m out, the level launch puts the water 3 m below the lip. The sloping launch puts it about 33 cm lower. A side view with a scale could settle the question if the center of the ribbon is clear enough. A wide [veil of spray](thinning-sheet) could hide the whole difference.',
      ] },
    ],
    technical: [
      { title: 'A level start', formula: 'reach', text: [
        'Assume gravity alone acts on the water in flight. The time is √(2 × 12 / 9.81) = 1.564 s. Dividing the throw by that time gives a launch speed of 3.20 m/s.',
      ] },
      { title: 'A sloping ledge', text: [
        'At 15°, the initial direction alone accounts for 5 tan(15°) = 1.34 m of the drop. Gravity supplies the remaining 10.66 m in 1.474 s. The launch speed along the slope is 5 / (1.474 × cos(15°)) = 3.51 m/s.',
        'Halfway out, half the flight time has passed. The initial downward motion contributes half its drop and gravity contributes a quarter of its share.',
      ] },
    ],
    scenes: ['Clear Over the Lip'],
    see: ['brink', 'behind-the-fall', 'takakkaw', 'time-steps'],
    sources: [s.flight, s.nappe],
  },
  {
    id: 'time-steps', title: 'Time steps and a missing splash', subject: 'modeling',
    summary: 'A jet clears the edge of a rock in one calculation and strikes its face in another. Only the time step changed.',
    text: [
      { title: 'A rock in the way', text: [
        'Imagine water leaving a lip horizontally at 4 m/s. A rock stands 8 m out, its flat top 18 m below the lip. Ignore air resistance. In two seconds the jet travels those 8 m. Has it fallen far enough to strike the face?',
      ] },
      { title: 'A late start', text: [
        'One way to trace the jet is to move the water at its current velocity for a short time, then add the speed it gains from gravity. This is the explicit Euler method. The first step carries the water straight ahead. Each later step uses a downward speed that is already too low by the end of the step.',
      ] },
      { title: 'The same instant in every trial', text: [
        'Halve the time step and double the number of steps. Compare the positions at two seconds. As the steps shrink, the path approaches the [free fall](falling) curve. Even perfect agreement would tell us little about the windblown [spray at Staubbach](staubbach). We left the air out.',
      ] },
    ],
    technical: [
      { title: 'How far below the lip?', formula: 'free-fall', text: [
        'Solving for height gives H = gt²/2. At 2 s the drop is 19.62 m, putting the jet 1.62 m below the rim.',
        'With 0.2 s steps the downward speed increases by 1.962 m/s each time. The ten steps give a drop of 0.2 × 1.962 × (0 + 1 + … + 9) = 17.658 m. The jet clears the rim. Twenty steps of 0.1 s give 18.639 m and a hit. The error has halved from 1.962 m to 0.981 m.',
      ] },
    ],
    diagram: 'falling', see: ['launch-angle', 'impact', 'checking-models', 'falling'],
    sources: [s.flight, s.impact, s.drops],
  },
  {
    id: 'cascade-stages', title: 'Two flights down one cliff', subject: 'modeling',
    summary: 'How can a cascade double the downward speed at the last splash without adding a second in the air?',
    text: [
      { title: 'Where the first flight ends', text: [
        'At [Multnomah Falls](multnomah) a narrow thread lands in a pool just above the footbridge. The creek runs through a gap beneath the bridge and spills over a second lip. A single arc from the clifftop to the foot would sail right past that pool.',
      ] },
      { title: 'A fresh start', text: [
        'In the [plunge pool](plunge-pool) the jet stirs the water and turns. Suppose the current comes out level at the next lip. It can be moving briskly across the edge while its downward speed starts again at zero.',
      ] },
      { title: 'Check the lower lip', text: [
        'Trace the lower sheet in a side view. If it already slopes steeply down as it leaves the rock, give it a [downward launch angle](launch-angle). To estimate the whole journey, add the time the water spends in the pool and the rapid between flights.',
      ] },
    ],
    technical: [
      { title: 'Trade the two drops', formula: 'free-fall', text: [
        'Imagine a 20 m drop followed by a 5 m drop. Assume level launches and ignore air resistance. Here v means downward speed. The flights take 2.02 s and 1.01 s, or 3.03 s together. The water hits the last pool at 9.9 m/s downward.',
        'Put the 20 m drop last. The same two times still add to 3.03 s, but the final downward speed doubles to 19.8 m/s. One uninterrupted 25 m flight would take 2.26 s and end at 22.1 m/s downward.',
      ] },
    ],
    diagram: 'falling', scenes: ['Multnomah Falls'],
    see: ['multnomah', 'impact', 'tracer', 'pool-budget', 'launch-angle'],
    sources: [
      s.flight, s.impact,
      { title: 'Multnomah Falls and the lower cascade', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/media/images/multnomah-falls-0' },
    ],
  },
  {
    id: 'air-fraction', title: 'How much of the curtain is air?', subject: 'modeling',
    summary: 'Two estimates of the air in a falling sheet put the river’s flow a thousand liters a second apart.',
    text: [
      { title: 'Work backward from the pool', text: [
        'Imagine tracing the edges of a [falling sheet](thinning-sheet) just above the pool. Even with its width, thickness and speed in hand, you can still overestimate how much water comes over the lip. The visible envelope encloses air too.',
      ] },
      { title: 'One speed for the whole sheet', text: [
        'Picture a slice at right angles to the current. Suppose everything crosses it at the same speed. If air takes up three-fifths of the slice, only two-fifths of the volume passing each second counts toward the river’s discharge.',
      ] },
      { title: 'Check the answer upstream', text: [
        'Compare the estimate with a [measurement above the lip](cross-sections). In the river diagram, a channel 4 m wide and 0.5 m deep moving at 2 m/s supplies 4 m³/s. Which estimate below agrees with that flow?',
        'This check assumes a steady flow and that all the water reaches the slice. If the estimates disagree, check the speed near the fringe. A fast core and slow spray call for [separate sums](channel-strips) across the sheet.',
      ] },
    ],
    technical: [
      { title: 'A difference of ten percentage points', formula: 'discharge', text: [
        'Suppose the curtain spans 3.9 m, measures 0.221 m thick and moves at 11.61 m/s. Multiplying all three gives about 10 m³/s of water and air together.',
        'Use the liquid share of the thickness for d. At 60% air, d is 0.221 × 0.40 = 0.0884 m, giving 4 m³/s of water. Assume 50% air instead and the estimate rises to 5 m³/s. The photograph looks exactly the same.',
      ] },
    ],
    diagram: 'channel',
    see: ['brink', 'thinning-sheet', 'channel-strips', 'folded-curtain', 'skogafoss'],
    sources: [s.nappe, s.air, s.stream],
  },
  {
    id: 'folded-curtain', title: 'Where a split curtain lands', subject: 'modeling',
    summary: 'A notch in the lip leaves a quieter patch in the pool. Follow the two edges of the gap to find it.',
    text: [
      { title: 'Start at a gap', text: [
        'In Red Maple Pass, follow the space between two [ribbons of water](ribbons) down to the pool. A dark seam could be the shadow of a fold. Look for a break in the line of splashes as well.',
      ] },
      { title: 'Move both edges', text: [
        'Imagine marking the two sides of a split with dye. If the falling sheet folds sideways, the marks can move apart. Projecting the original gap straight down would put the strongest [impacts](impact) too close together.',
      ] },
      { title: 'Let the pool smooth the marks', text: [
        'The scene uses the same bend for the falling strands and the pressure they apply to the pool. It spreads each push over a small area. A fine tear can stay visible in the air while the waves below it merge. This gives a pattern of impacts. It cannot tell us how many liters went down each strand.',
      ] },
    ],
    technical: [
      { title: 'One bend in the model', text: [
        'Measure sideways distance x in units of the spacing between neighboring streams. Put zero at the middle of a gap. One example of the bend sends x to x + 0.5 sin(2πx) / (2π), with angles in radians.',
        'The two edges at −0.17 and +0.17 land near −0.24 and +0.24. With streams a meter apart the gap grows from 34 cm to about 48 cm before the pool spreads the impact. This curve describes the drawing. A real split needs observations at both ends.',
      ] },
    ],
    scenes: ['Red Maple Pass'],
    see: ['ribbons', 'air-fraction', 'impact', 'foam-rafts', 'channel-strips'],
    sources: [
      { title: 'Where a sheet splits, projection of the landing edges', publisher: 'WaterfallSim', url: 'https://github.com/vaxhacker/waterfall_3js_webgpu/blob/90bd44a462b8be141d5a573983b2e893788884d4/docs/RIBBONS.md' },
      s.impact, s.nappe,
    ],
  },
  {
    id: 'pool-budget', title: 'A pulse through a pool', subject: 'modeling',
    summary: 'Two spills can leave a pool at the same level. A waterline halfway through tells them apart.',
    text: [
      { title: 'Between two falls', text: [
        'At [Multnomah Falls](multnomah) the upper fall lands in a pool. The creek escapes through a narrow gap on its way to the lower fall. What happens at the gap when a short pulse of extra water lands in the pool?',
      ] },
      { title: 'Draw a boundary', text: [
        'Imagine a smaller pool with one inlet and one outlet. Ignore seepage, rain and spray losses. For each ten seconds, count the water that enters and subtract the water that leaves. Carry the difference forward in the pool.',
      ] },
      { title: 'What sets the spill?', text: [
        'Mass balance alone cannot predict when the outflow will peak. A forecast needs the starting level, the volume held at each level and a rule for how much the gap passes as the water rises. Check that rule against [measured flows](cross-sections) during a different pulse.',
      ] },
    ],
    technical: [
      { title: 'Twenty seconds of storage', formula: 'storage', text: [
        'Use mean rates for each interval. In the first 10 s, 6 m³/s enters and 3 m³/s leaves. The pool gains 30 m³. In the next 10 s, 2 m³/s enters and 5 m³/s leaves. The pool gives back all 30 m³.',
        'Suppose instead that the outlet passes 4 m³/s throughout. The same 80 m³ leaves in total, but only 20 m³ builds up by halfway. With a constant surface area of 200 m², the rise at 10 s is 10 cm instead of 15 cm.',
      ] },
    ],
    scenes: ['Multnomah Falls'],
    see: ['cascade-stages', 'divided-river', 'plunge-pool', 'checking-models'],
    sources: [s.storage, s.stream, s.crossing],
  },
  {
    id: 'checking-models', title: 'What does a close match prove?', subject: 'modeling',
    summary: 'Two jets of equal speed and thickness can land a handspan apart.',
    text: [
      { title: 'Where the table begins', text: [
        'Carrillo and colleagues describe five flows over a weir in their 2021 study. Table 1 gives the speed of each [sheet](thinning-sheet) at a section downstream of the crest. Start the calculation there. By then gravity has already had time to speed the water up.',
      ] },
      { title: 'Tilt the sheet', text: [
        'Imagine another meter of clear fall from that section. At 2.25 m/s a horizontal jet travels 1.02 m out before it lands. Aim it 15° downward at the same speed and it travels only 0.86 m. Both predictions ignore air resistance.',
        'The two jets have identical release speeds and thicknesses. Checking those quantities alone leaves the [launch angle](launch-angle) wide open. Both landings here are hypothetical.',
      ] },
      { title: 'Keep one run in reserve', text: [
        'Suppose you adjust an angle until the jet lands on a measured mark. That is calibration. To test the prediction, keep the angle fixed and try another flow under the same launch conditions. Compare the predicted landing with a mark you kept out of the fit.',
      ] },
    ],
    technical: [
      { title: 'Check the largest flow', formula: 'thickness', text: [
        'At q = 0.096 m²/s and v = 2.25 m/s, the equivalent liquid thickness b is 42.7 mm. The Reynolds number compares inertia with viscosity. Using density ρ = 1,000 kg/m³ and viscosity μ = 0.001 Pa·s gives ρvb/μ = ρq/μ = 96,000. That is 1.91% above the published 94,202.',
        'Repeating the calculation with the rounded flows gives agreement within 2% for all five runs. Speed cancels out of this check. Even a wrong speed could pass it.',
      ] },
    ],
    scenes: ['Clear Over the Lip'],
    see: ['launch-angle', 'thinning-sheet', 'brink', 'model-scale'],
    sources: [s.nappe, s.flight, s.interfaces],
  },
]
