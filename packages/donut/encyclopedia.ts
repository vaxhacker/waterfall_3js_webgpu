import { searchEntry, searchQuery } from '@waterfallsim/sdk/search'
import { reliefCapText, RELIEF_LIMIT } from '@waterfallsim/donut/surface/relief'
import { CODES } from '@waterfallsim/donut/math/codes'
import { plain, pointLines, printPattern, termAt } from '@waterfallsim/donut/math/formula'
import { directionWorking, lengthWorking } from '@waterfallsim/donut/math/working'
import { SPREADS } from '@waterfallsim/donut/math/spreads'
import { GUIDES } from '@waterfallsim/donut/guides'
import { lesson } from '@waterfallsim/donut/lessons'
import { studyData } from '@waterfallsim/donut/research'
import { opening, presetScene, readPoint, sample, type Scene } from '@waterfallsim/donut/scene'
import {
  fmtNum, fmtPair, OPS, PRESETS, SHAPES, SHAPE_IDS, SPREAD_WORDS, spreadDefText, writeSum,
} from '@waterfallsim/donut/math'

export interface Article {
  preset?: string
  section: string
  title: string
  summary: string
  paragraphs: string[]
}
const entry = (section: string) => (title: string, summary: string, ...paragraphs: string[]): Article =>
  ({ section, title, summary, paragraphs })
const app = entry('Apps')
const math = entry('Mathematics')
const study = entry('Research')
const feature = entry('Controls')

export const handbook: Article[] = [
  app('Getting started', 'From an empty list to the first interference pattern.',
    'Open Apps and search for any tool by name. Choosing it opens its tab. Wave Lab starts on Numbers. For a first experiment, clear the list in Waves. In Numbers add 1 twice, then 3 once. Try Length in Paint. Two crests stay bright with two dim valleys between them.',
    'Here is why. Write z = 2 cis A + cis 3A. Its squared length is 5 + 4 cos 2A. At 0° the arrows align and the length is 3. At 90° the arrows oppose and the length is 1. Check both coordinates in Position.',
    'Drag a window by its title, double-click to fold, resize from the corner or press Escape to close. The eye hides all windows and restores them. Drag the main view to rotate. Use Pan to move it, scroll to zoom and Home to reset. The camera icon opens exact controls. Use Pins beside Camera to mark multiple locations on the surface.'),
  app('Where are the controls?', 'Nine apps organize 39 tools. Search Apps by tool name or use the tabs at the top of a window.',
    'Each window has its own color and a diagram. Choose the example beside it to try a new scene or open a related tool. Undo reverses an example edit. In Wave Lab, press a setting under the graph to jump to it. Select the colored equations to see the calculation at the white dot.',
    'Wave Lab holds Numbers, Waves, Number Chart, Operations and Codes. Surface has Shape, Camera, Paint, Relief and Spread. Presets holds the gallery and A/B mix.',
    'Measure combines Pins, Ruler, Arc, Compass, Protractor and the Path controls. Inspector has the Inspector, Position, Complex Plane and The Maths. Graphs shows Scope, X-Y, both corkscrews, Path Length and Direction & Count.',
    'Maths holds Calculator, Calculus, Read Back, Pull a Number and Research. Library includes Encyclopedia and Guides. Workspace has Explorer, Files, History and Appearance. Use Explorer to jump to a setting in its own tab.'),
  app('WaterfallScript', 'Inspect a wave without changing the scene.',
    'Search Apps for Script. Run probe() to see the current point. Run sample({u: 0.25, v: 0}) to move a quarter of the way along the first coordinate at the start of the second. This leaves the probe in place.',
    'Both inputs are fractions from 0 to 1. Results give the native coordinates u and v, the components x and y and the length √(x² + y²). On the opening horn torus the quarter turn gives (0, 1) because 2i − i = i.',
    'During a shape morph, source and target name the charts. Blend is the global fraction. The local wave also follows the chosen matching rule, easing and wave front. Use help() to list commands.'),
  app('A/B mix', 'Choose two presets and play the space between them.',
    'Press / or choose A/B mix. The left end starts with the current surface. Choose a preset for each end or press A ↓ or B ↓ to capture the reading. The A and B buttons beside names in Presets also load a side. Move the rail or press the percentage buttons for the exact ends. Arrows step 1%, Shift with an arrow steps 10%. Double-click the fader for half.',
    'Shape morph moves a single grid. Pick Shape A and Shape B independently of the waves. Select Pinch the hole, then Measure across this shape. Read the chord across the hole and compare it with the curved path. See A/B surface geometry for the derivation. Try Unroll to open a seam or Water ripples for a travelling wave.',
    'Wave morph pairs rows of equal frequency in order. At fader fraction t the new amount is (1−t)cᴬ + tcᴮ. A missing amount is zero. Opposite arrows can disappear at halfway. Try an amount 1 at 0° against the same amount at 180°. The midpoint has length zero. In Cascade morph each successive row starts a little later.',
    'Soft morph dissolves two pictures. Wave and Cascade switch to a geometric morph across different shapes. On the same shape, Wave and Cascade use a dissolve for incompatible spread, paint, contours, relief, layout or more than 512 combined rows. The nearer surface supplies the instruments. The percentage is the position on the rail. In a dissolve the visible weight of the second picture is t²(3−2t).',
    'Sweep travels toward the farther end of the selected range. Drag the upper markers to trim the loop. Time per pass controls one crossing. Delay holds at an end. Ping-pong returns, Pendulum eases, Restart and Reverse repeat in one direction, and Double back turns at 65% and 35% on the outward pass. Swap mirrors the fader while the same physical pass continues. Glide controls how a drag settles. Zero follows directly. At 110 ms a step from rest covers 95% of the distance in 0.11 seconds.',
    'Keep mix closes the app while playback can continue. Save in Files to preserve the pair and reopen paused. Apply waves takes the current field. Waves on a named surface transfers the interpolated list to that native shape. A list over 512 combined rows uses the nearer list. Use nearer side chooses a single surface during a dissolve. Editing waves exits the morph. You can move the probes and measure the intermediate surface. Camera gestures pause playback and keep the two sides available. Cancel mix restores the surface from before the mix.'),
  app('Pins', 'Choose Pins beside Camera, pick a color and tap the surface. Drag to orbit. Done or Escape stops new drops.',
    'Auto cycles through six colors. The square opens the full color picker. Choose a numbered pin on the strip or tap its marker while dropping. Edit changes its name, color and coordinates. Move takes the next tap. A faint pin lies behind the mesh. The coordinate map also reaches hidden faces. Pin at A, B or center copies an existing point.',
    'Route lists each leg and its running total. Move the selected stop earlier or later. With three or more pins, Close loop adds the return leg and shows area estimates. Switch between Pins + path, Pins only and Hidden. Clear pins affects this surface. Undo and Redo use the shared history.',
    'Calipers compares any two pins. Swap reverses the reading. Pin at ½ adds the halfway coordinate. Scrub Height along the route and use the percentage button to pin any sampled position. Heights use Z before relief. The graph spaces samples by coordinate progress. Send to ruler copies A and B. The 3-point tool measures a triangle and fits a circle. Send to protractor also changes the spread center. Inspect, Center compass and Center arc copy a pin to A.',
    'Each of the eleven surfaces holds up to 32 pins. During an A/B dissolve you measure the nearer side. Save scene under Files keeps every set. Presets leave them in place. CSV exports coordinates, field values and outgoing legs for the current surface. See Pin geometry for the formulas.'),
  math('Pin geometry', 'Separate the sampled path on the base surface from straight edges and a circle in space.',
    'Calipers uses Δ = B − A. The chord is |Δ|. Horizontal run h = √(Δx² + Δy²) and rise z = Δz give grade 100z/h percent and tilt atan2(z,h). Azimuth is atan2(Δy,Δx) measured from +X toward +Y. A vertical chord has no azimuth or grade. The chord midpoint is (A+B)/2. Half a coordinate step can fall elsewhere. Change compares 512 segments with 256.',
    'Path adds Ruler lengths, including the final leg only when closed. Heights compare stops. A leg can climb and descend between them. For a closed chord polygon take each consecutive pair relative to the first pin and form half their cross product. The sum of their lengths is the triangle fan area, which can count overlaps. The length of their vector sum gives net projected area. Its Z component is the signed XY area. None measures a curved patch.',
    'For three points A, B, C, the triangle area is |(B−A) × (C−A)|/2. The circle center is the intersection of two perpendicular bisectors in that plane. Repeated or nearly collinear points give no reliable fit. The arc through B sweeps θ = 2(π−∠ABC) radians. Multiply by the radius for length or half the squared radius for sector area.',
    'Try the flat sheet. Put three pins at (0.1, 0.2), (0.4, 0.2) and (0.4, 0.6). Each coordinate unit spans 2.2 model units. Close the loop for a 2.64 perimeter. Calculator gives 0.2904 for 0.66*0.88/2. The circle has radius 0.55.'),
  app('Ruler', 'Compare the straight chord with the chosen route on the surface.',
    'Choose Move A or Move B and drag in the coordinate map. The arrow keys nudge an endpoint. A is the white dot in Position. B is the other point in Measure. Show path draws the route in 3D. Reverse swaps the two. The map breaks a stroke where a coordinate wraps.',
    'The chord is the straight 3D distance through space. The route uses the shorter coordinate differences and interpolates between them. This need not be the shortest surface path. On a Möbius crossing the transverse coordinate reverses. Pair distance compares the two stored complex values instead of 3D points. All distances use the base surface in model units, before relief.'),
  app('Arc', 'Draw a directed portion of a compass circle.',
    'Choose which end to move and drag the graduated dial. The starting direction is 0° to the right and positive angles run counterclockwise in the diagram. Set a signed sweep from −360° to 360°. Reverse sweep changes its sign. Draw on surface traces it around the white dot. A Measure path replaces this overlay.',
    'For a planar circle of radius r and sweep θ in radians, length is r|θ|, chord is 2r|sin(θ/2)| and signed sector area is r²θ/2. With r = 0.2 and a quarter turn the length is π/10. Calculator evaluates pi/10. Compare with the actual sampled surface path and the two endpoint pairs.'),
  app('Compass', 'Set a radius about the white dot and inspect a full circle.',
    'Drag radially or type the radius. Draw circle shares the circle with Measure. Use Walk there to follow it. The radius also sets the arc in Arc. The flat reference is 2πr around and πr² inside.',
    'The shape determines how a circle fits. A plane uses its own distance scale. A sphere advances along great circles at different bearings. A torus scales both coordinates using the local radii at the centre. A finite edge can clip the curve. The number shown is a sampled path length on that surface. Flat area is a comparison, not the area of a curved patch.'),
  app('Protractor', 'Compare a physical angle at the pin with a change of phase.',
    'Move A, the pin and B to form two arms. Offset pin moves it by half the second coordinate range when it starts on A. The pin also controls pin-based spreads. The map shows the coordinates. Read the angle on the circular dial because a flat map can distort angles.',
    'Let p = A − pin and q = B − pin in three dimensions. The unsigned angle is atan2(|p × q|, p · q), from 0° to 180°. A zero arm leaves it undefined. The change of phase is the signed shortest turn between the stored pairs at A and B. A zero pair has no phase.'),
  app('Inspector', 'Pick a point in 3D and examine its surface derivatives and waves.',
    'Drag on the miniature to move the white dot. Use Position for hidden points or exact coordinates. Read the base XYZ, complex value, length and direction. Contributions lists each arrow before addition.',
    'A displacement of one hundred-thousandth of each coordinate range estimates the tangent by differences. At an edge the available interval shrinks to one side. The cross product gives the oriented normal wherever the chart is regular. A coordinate singularity can give no normal even on a smooth surface. A Möbius normal is only local.'),
  math('Fader motion', 'A critically damped spring follows the moving hand.',
    'Call the error x = position − target and its velocity v. Between pointer updates x″ + 2ωx′ + ω²x = 0, so x(t) = [x₀ + (v₀ + ωx₀)t] exp(−ωt). Set ω = 4743.8645 divided by Glide in milliseconds. At one glide time the residual from rest is about 5%.',
    'The fader discards velocity that points away from a new target and lands exactly when the residual falls below 0.00004 or crosses zero. Keyboard nudges skip the spring. This is the same integration used by the WaterfallSim scene crossfader.'),
  math('Metric and length on a surface', 'A unit of angle is not a unit of distance.',
    'For a parametrization P(u,v) set E = Pᵤ · Pᵤ, F = Pᵤ · Pᵥ and G = Pᵥ · Pᵥ. Then ds² = E du² + 2F du dv + G dv². The local area scale is √(EG−F²) = |Pᵤ × Pᵥ|. Angular derivatives here are per degree.',
    'For a path P(t), length is the integral of |P′(t)|. The tools add 512 small chords and compare with 256 chords on the same route. Change on doubling reports their absolute difference. It cannot bound the error of an unresolved feature.'),
  math('A/B surface geometry', 'How to morph the shape, measure the opening and predict its size.',
    'Use normalized coordinates u,v between 0 and 1. Multiply each by its native coordinate range and add the lower bound. Direct pairs equal fractions on both shapes. Reverse replaces a fraction by 1 minus itself. Swap axes exchanges u and v. On the target this gives the matching point Q. The source point is P. At local fraction f the base position is (1−f)P + fQ. Interpolate the two complex values the same way before painting.',
    'Together uses the same f everywhere. For stagger d (percentage divided by 100) and rank r, clamp h = (t−dr)/(1−d) to [0,1]. Along U uses r = u, Along V uses v, Diagonal uses (u+v)/2. From center uses √(2((u−½)²+(v−½)²)). From edges uses one minus this value. Wave uses (1−cos(2πnu))/2 for ripple count n. The earliest rank starts at t = 0 and the last rank finishes at t = 1.',
    'Easing maps h to f. Linear uses h. Smooth uses h²(3−2h). Smoother uses h³(6h²−15h+10). Sine uses (1−cos(πh))/2. Ease in uses h² and Ease out uses 1−(1−h)². Swap mirrors the rail and preserves the source chart, the timing and the current geometry.',
    'The extra motions use e = 4f(1−f). It vanishes at either endpoint and peaks at halfway. Scale x and y by 1 + e·Swell/100 and rotate around z by e·(Spin + Twist·(v−½)) degrees. Add e·(Lift + Ripple height·sin(2π(nu−f))) to z. Sine and cosine with π here use radians.',
    'Check Pinch the hole at 50%. The donut has major radius 1 and tube radius 0.42. Both radii end at 0.71. Direct matching makes R = 1−0.29f and r = 0.42+0.29f. The outer radius R+r stays 1.42. The inner radius R−r is 0.58(1−f). Measure across this shape puts the two probes opposite each other at v = ½. The midpoint chord is 0.58 and the semicircular route is 0.29π ≈ 0.91106. The radius closes fastest at halfway under Smooth because df/dt = 6t(1−t).',
    'A grid can fold, intersect itself or split a seam when its ends have different topology. The ruler, compass and pins follow source coordinates on the moving base surface. A compass circle follows the source construction and can stretch. Display relief moves the visible vertices separately. In transit a strip uses its center sheet, Multiplicity uses direction, and scales, contour lines and four views return at the endpoints. At either end the native surface, its coordinates and its own saved pins take over.'),
  math('A/B interpolation and cancellation', 'A common frequency keeps its place as its arrow changes.',
    'Write zᴬ and zᴮ in the same wave basis. Linearity gives z(t) = (1−t)zᴬ + tzᴮ at a fixed point. Its derivative with respect to the fader is zᴮ−zᴬ. A moving pin or observation point adds its own chain-rule term. The visible hue is calculated after the sum.',
    'In Cascade morph, row j of N starts at 0.4j/max(1,N−1) with j counted from zero. Divide the remaining elapsed fraction by 0.6 and clamp to [0,1] to obtain h. Its blend is h²(3−2h), with zero slope at both ends. Soft morph applies the same easing to the two images.'),
  app('Numbers', 'Add a wave by tapping, typing or dropping a chip on the preview.',
    'Each new number n starts with size 1 and phase 0°. Adding the same number raises its size by 1 up to 3, keeping its phase. A larger size from an operation stays intact. Positive numbers turn counterclockwise, negative numbers reverse the turn, and zero adds a constant.',
    'Type −99 through 99. Whole turns join on a circular coordinate. The flat sheet accepts hundredths and the Möbius strip also admits half turns. The 2.5 chip deliberately lets you try a broken seam. A red join tells you that two answers meet at the same place.'),
  app('Waves', 'Read a row as a rotating arrow with a length and a starting angle.',
    'The lane plots size × cos(nA + phase) across one turn. A white bead marks its start. High frequencies form a band when distinct cycles no longer fit. Change n to adjust frequency, size to stretch the arrow and start to rotate it. A zero size contributes nothing and has no defined starting angle.',
    'The step buttons move to the next half unit of size or the next 15° start. Each row has an independent identity. Removing one preserves the rest. Clear list removes them together. Edit exact values by typing, or use the sliders. Undo in History reverses the last gesture.'),
  app('Number Chart', 'Build patterns over the integers from 0 to 99.',
    'Change Columns from 5 to 12 to reveal progressions. Gold corners mark primes. Move with the arrow keys to read factors and divisors without editing. Press a cell to add its unit wave or remove it. Colour intensity and the small size tell you what is present.',
    'Primes keeps the prime cells, Multiples uses the chosen divisor and Clear chart removes chart entries. These commands preserve fractional and negative waves. One has one positive divisor. Zero is divisible by every nonzero integer and is not prime.'),
  app('Operations', 'Transform the whole list or run a continuous change.',
    'Shift and Smear use elapsed time from the initial list, so small frame errors do not accumulate. A second press stops the run. Windows can close while the field continues. Another edit stops it. Each run is one undo.',
    'Equal frequencies combine by vector addition. A cancellation removes the row. An operation that exceeds ±99 or size 1,000,000 is refused as a unit. Soften the end tapers the highest k distinct indices, k at most 12. In descending order the weights are 1/(k+1) through k/(k+1).'),
  app('Codes', 'Turn each integer wave according to its remainder.',
    'Choose a divisor q. Entry zero of its table applies to multiples of q. Read on through q−1, wrapping negative remainders into 0…q−1. A dash removes the wave, and a degree value rotates its amount. Fractional indices stay put.',
    'For q = 4, even numbers drop out, 1 stays put and 3 flips. The codes for 3, 4, 5, 7 and 8 are multiplicative Dirichlet characters. The alternating sign for 2 fails that test because two flips cancel while 4 still flips.'),
  app('Shape', 'Select the surface on which the field lives.',
    'The first coordinate is u and the second is v. Their names, ranges and wrapping depend on the shape. A change of shape keeps the waves and places the dot, pin and second point in the new domain. The surface entries below give the coordinates and the stripe formulas independently of the active spread.'),
  app('Spread', 'Use stripes or build the phase from offsets about a pin.',
    'On stripes the shape supplies each wave. On other spreads the rule is cis(n g), where g is the named angle field. Drag the pin in the unrolled map. Moving the white observation dot leaves that centre fixed.',
    'At a pinned direction singularity the angle is ambiguous. Wrapped offsets can also jump across the far side. Check warnings before interpreting a winding count. Multiplicity is only defined for stripes.'),
  app('Paint', 'See direction, X, Y, length or multiplicity.',
    'Direction follows a hue circle and fades toward white as length approaches zero. X and Y use opposing colours about zero. Length starts at zero. Their scales follow the surface extrema with a floor of 1. A change in paint leaves the pairs alone.',
    'Four at once compares direction, X, Y and length with the same camera. Level lines follow relief when enabled, otherwise the displayed scalar. Close spacing can trigger a coarser interval. Scales and labels identify the axes and dot.'),
  app('Relief', 'Translate a stored quantity into height.',
    'Select X, Y, length or direction and choose height 1–3. None and zero height leave the base mesh flat in its own coordinates. A bounded displacement prevents strong waves from expanding without limit. Near an axis it can be reduced further to prevent an inversion.',
    'Direction wraps from 360° to 0°. The upright edge there is a branch cut in the displayed height. A continuous pair can cross it. A Möbius strip has no consistent global outward normal, so relief uses a two-sided band.'),
  app('Camera', 'Inspect the same field from a new angle.',
    'Drag the big view or the viewfinder. Orbit follows the drag. Pan slides the picture. The middle button pans in either mode. Use the wheel, pinch or − and + to zoom. Two fingers also move the picture. Double-click or press Home to reset. Click the camera icon for exact controls in Surface.',
    'Focus the picture for arrows or W A S D. Shift with arrows pans. Escape cancels a drag. A single drag or wheel burst takes one undo. The camera changes how the surface looks and leaves wave values alone.',
    'One view width of drag turns the camera through 360°. One view height changes the elevation by 180°, limited to ±89°. Pan X and Y are percentages of the view, positive right and down. Zoom multiplies orthographic magnification. Home returns to −37.5°, 30°, centred at 1×.'),
  app('Position', 'Choose the white dot in the two-coordinate map.',
    'Right increases u and up increases v. Set either coordinate precisely below the map. Follow chooses which coordinate varies on a line through the dot. The other coordinate is held fixed. With Measure active the readout follows the marker, with the stationary pair shown separately. Pick the surface directly in the miniature or use the map for a hidden face.',
    'The map is unrolled. Left and right edges can meet on the surface. On a Möbius strip a turn replaces across s by 1−s. Use the numerical controls to reach a back face or an exact endpoint.'),
  app('Measure', 'Compare two points or walk round a loop.',
    'Between uses the white dot and a second, hollow dot. Change the endpoint on the map. Δu and Δv describe the chosen short route. The angle between endpoint arrows is the shortest rotation, while the accumulated turn also counts full revolutions.',
    'Loop follows a wrapped coordinate or a small circle of the chosen radius. Walk moves along the route and back on a segment. Along path runs from 0 to 1. Rewind with Back to the start. Crossing a zero or a seam that fails to join invalidates the count.'),
  app('Complex Plane', 'Drag a point along the path traced by the sum.',
    'The horizontal component is x and the vertical component is y. Dragging chooses the nearest plotted position. At self-intersections more than one position may give the same pair. Use arrows or exact coordinates to separate them. Follow the path animates a pass.',
    'Each coloured arrow begins at the previous tip. The last tip is the sum. A return to the origin means cancellation. Individual contributions below the diagram show which rows caused it.'),
  app('Corkscrew', 'Give the complex plane a third axis for position.',
    'The front shows y against position, above shows x, the end shows x against y and the corner shows all three. Shift-drag rotates continuously. Drag the trace or use the arrow keys to move the point. A constant pair produces a straight line through the box.'),
  app('Scope', 'Inspect two channels of a measured path.',
    'With Measure active, X is the blue channel and Y the orange. Switch each independently. One, two or four trips fit across the screen. Drag a trace to scrub the marker. Repeating a segment on screen leaves its endpoints unchanged.'),
  app('X-Y', 'Compare the components of a measured path directly.',
    'Horizontal distance is x, vertical distance is y. The curve goes through each stored pair in path order. A circle centred on the origin means a constant length. The marker distinguishes different times at the same place.'),
  app('Path Corkscrew', 'See both components over a measured route.',
    'This projection follows the route fraction instead of a single coordinate. The four views and Shift-drag work as in Corkscrew. A closed loop ends at the same pair one screen length farther along.'),
  app('Path Length', 'Inspect the magnitude of each pair on a path.',
    'Height is √(x²+y²), the distance of the pair from the origin. The lowest dips matter because the direction becomes unstable near zero. Drag across a dip to inspect the pair.'),
  app('Direction & Count', 'Follow signed turn without losing a revolution.',
    'Unwrap consecutive angle differences across the 360° cut and add them. Divide total degrees by 360 to obtain the signed winding count for a closed, continuous, nonzero path. A crossing through zero makes direction undefined.'),
  app('Read Back', 'Measure the integer spectrum of the selected line.',
    'The scale starts at −8 to 8 and expands with the wave list up to ±99. Solid bars give the length of each measured average, outlines the original size. Gold dots mark primes on wider scales. Each row compares pairs, lengths, angles and the distance between the two tips. An FFT shares the work between bars.',
    'For stripes on a full angular line, whole frequencies are orthogonal. On an open segment, a fading surface or a fractional wave, a measured coefficient need not equal one input. A line across a field that only varies in u can be constant.'),
  app('Pull a Number', 'Multiply, average and optionally remove a wave.',
    'Pick k. The test arrow turns every stored pair through −k times the local angle. The matching wave becomes stationary. Every position uses a dense grid, while N positions takes 1 to 16 samples. Paper plots the paths in the complex plane. Steps plots both components of the stored pair, turned pair and running mean. The dashed lines show the final mean. In N positions the circles show exactly which values enter it. The mean holds still between samples. Use the arrows to step by one spacing.',
    'Drag across the graph or run one pass to see the average settle. Inspect the table to see contributions by term. A sparse grid can mistake another wave for k. Taking out is disabled where the test is ambiguous. The shelf retains removed rows. Put them all back adds matching coefficients as pairs.'),
  app('The Maths', 'Substitute the current coordinates into the wave sum.',
    'Each row expands into cosine and sine components with the size, starting phase and shape factor already substituted. Add the x column and the y column separately. The worked examples in this encyclopedia follow your actual document.'),
  app('Presets', 'Browse starter lists, scenes, and brain teasers.',
    'Press P or choose Presets beside Wave Lab. Browse 108 includes 74 scenes in seven groups and 34 wave lists in five groups. Use the group menu or search for a name, shape, spread or tag such as #brain-teasers. Selecting a result in Apps opens the gallery. Press a name in the gallery to load it.',
    'A half number uses the Möbius strip. That list changes the surface when needed so that the twist closes the wave. Star a favorite to find it with the star filter. Save / My presets stores waves, surface, points, paint, relief, viewing angles and zoom in this browser. A saved surface copies the current reading. Assigning a saved entry to a mix copies it again, so renaming, updating or deleting the saved entry leaves the mix intact.',
    'A list replaces the waves. A list marked with relief also changes the height rule. A full scene sets the surface and the displayed picture. A spread centred on a pin takes the white dot as its centre. Stripes keeps the pin on the same shape and resets it to the start on another shape. Between two positions rests on B after a change of shape. Hover or focus a result to preview. Use A or B beside a result to give it a side in A/B mix. Random scene chooses a complete picture. Undo reverses recall.'),
  app('Guides', 'Experiment one step at a time.',
    'Choose a guide and move with Back and Next. A highlighted action performs the next step. Drag the white dot to a gold target or choose Next to demonstrate it. Each step reconstructs its own example. Use this scene applies it to the document. Restore earlier scene takes you back to your starting point. Reading a guide alone changes nothing.'),
  app('Files', 'Take your scene with you.',
    'Save scene downloads a versioned JSON document. Open scene checks the coordinates, row values, ranges and supported format before making an edit. Start over restores the two opening waves. The file contains scene settings and the shelf. Window positions, calculator scratch work, undo history and running timers stay local to the session.'),
  app('History', 'Undo and redo the shared document.',
    'A continuous drag is grouped. Undo a completed gesture with Ctrl or Command and Z. Add Shift for redo. A new edit after undo removes the abandoned redo path. Browsing and rearranging windows do not make history entries.'),
  app('Explorer', 'Find a setting by name, app or address.',
    'Open a folder or search for a key such as probe.u. Values are the actual app settings. The arrow beside a row reveals its owner at that control. A change in the owner updates the same row. Term addresses use a local ID so moving another row does not redirect the control.'),
  app('Appearance', 'Choose a light or dark desktop.',
    'The display treatment changes contrast across the desktop. It does not change wave amounts, sample values or camera position. The colour key and the field receive the same display treatment.'),
  app('Calculus', 'Drag a tangent and find a signed area.',
    'Select x, y or length along the line through the white dot. The tangent and bounds are fractions from 0 to 1. Readouts use native units. On an angle, 0.25 is a quarter of its range. A derivative per degree is π/180 times the corresponding derivative per radian.',
    'The gold line is f(t) + f′(t)(u−t). f″ measures how quickly the slope changes. The shaded region contributes positive area above the axis and negative area below. Reverse From and To to reverse the sign.'),
  app('Calculator', 'Evaluate complex expressions against the white dot.',
    'Use z for the stored pair, x and y for its components, u and v for surface coordinates, i for √−1, pi or π, e and ans. Multiplication must be explicit. Powers associate to the right. For instance, 2*cis(90)+cis(270) gives i. Try abs(z)^2-x^2-y^2.',
    'sin, cos, tan and cis take degrees. arg gives degrees in [0,360) and is undefined at zero. abs, re, im and conj take complex values. sqrt and real powers use the principal angle. ln needs a positive real and exp a real. Calculator results stay in the calculator.'),
  app('Encyclopedia', 'Search this handbook, its equations and the complete catalogs.',
    'Type words, names or symbols. Press Enter for the first match. Filter by chapter or media and select A–Z to sort. Use Alt and the left or right arrow for reading history. Aa changes text size and cover motion. Atlas previews the shapes, Diagrams gives four experiments and Compare orders the preset lists by length. The calculator key opens the worksheet. At the white dot uses your scene. Diagrams keep their own values. The research notes include the method, evidence, limitations and a repeatable experiment.'),
  app('Research', 'Reproduce a finite sampling study on the built-in lists.',
    'Choose a preset and a sample count. The first nonzero wave supplies the test frequency k. Compare the first and shifted grids, their average and the actual amount. The two errors are distances in the complex plane. A positive change in error is worse.',
    'The study uses the ordinary donut with stripes for all lists. See Half-step sampling for the proof and Spike, smeared for a case where extra samples increase the error.'),
  math('Complex pairs', 'One point, one arrow, one complex number.',
    'Write (x,y) as z = x + iy with i² = −1. Its conjugate is x − iy. Multiply by the conjugate to get |z|² = x² + y². Thus the length is √(x² + y²). Direction is atan2(y,x) in degrees with 360° added to negative results. At zero any angle gives the same pair.',
    'Add components separately. Multiplication gives (a,b)(x,y) = (ax−by, ay+bx). To divide by a nonzero w, multiply by its conjugate and divide by |w|². Try (1+i)/(1-i) in Calculator. The result is i.'),
  math('Angles and rotations', 'One revolution is 360° or 2π radians.',
    'cis A abbreviates cos A + i sin A. Its length is 1. The addition rules for sine and cosine give cis A × cis B = cis(A+B). Hence multiplying by r cis B scales lengths by r for r ≥ 0 and adds B to directions.',
    'On a circle, n counts rotations in one revolution. A starting angle rotates the whole wave. A sum uses the tip of one arrow as the tail of the next. Two equal arrows 180° apart cancel. At 90° apart their sum has √2 times the original length.'),
  math('Interference and beats', 'Differences between frequencies govern alignment.',
    'Let two waves have sizes p and q, phases α and β, and numbers n and m. Expand the sum times its conjugate. The squared length is p²+q²+2pq cos((n−m)A+α−β). Here m names the second wave.',
    'For unequal whole numbers the arrows align |n−m| times per turn. Their largest length is p+q and their smallest is |p−q|. This predicts where Length paint goes dark. A third wave adds two more cross terms.'),
  math('Powers, roots and pits', 'A disc point is w = r cis A.',
    'For n ≥ 0 a disc stripe is wⁿ = rⁿ cis(nA). Negative numbers use the conjugate power with exponent |n|, so they still fade toward the centre. For positive k solve a wᵏ + b = 0 by taking k roots of −b/a.',
    'If a and b are nonzero the roots have radius |b/a|^(1/k) and angles (arg(−b/a)+360°j)/k for j from 0 to k−1. Roots with radius greater than one fall outside a unit disc. With b = 0 the centre counts k times.'),
  math('Winding and singular points', 'A closed curve of nonzero pairs carries an integer count.',
    'Take consecutive directions and add multiples of 360° to keep each change close to zero. Sum the changes and divide by 360°. A clockwise turn gives −1. If a sample vanishes the direction there cannot be followed.',
    'Continuous deformations that avoid zero preserve the integer. A positively oriented ring around a polynomial zero of order k winds k times because the vanishing factor is (w−w₀)ᵏ. General fields can have negative winding. A coarse walk can miss rapid turns.'),
  math('Fourier coefficients', 'Turning back cancels the chosen rotation.',
    'For z(A) = Σ cₙ exp(inA) with A in radians, average z(A)exp(−ikA) over 0 to 2π. The term n=k stays cₖ. For any other integer n the antiderivative exp(i(n−k)A)/(i(n−k)) has identical endpoints.',
    'A fractional difference d leaves exp(iπd) sin(πd)/(πd) of that coefficient. This leakage and a surface-dependent scale can change the reading. An average along a different coordinate measures a different signal.'),
  math('Aliasing and resolution', 'Equal samples can represent different rotations.',
    'At angles 360°j/N the extra angle of wave k+N relative to k is 360°j. They look identical. Integer waves confined to −M through M are distinct when N > 2M. Equality confuses the two endpoints.',
    'The measurement grid, plotted points and triangles on screen are separate approximations. Zoom changes projection. It cannot add missing measurements. Compare N positions in Pull a Number with Every position and with the Research experiment.'),
  math('Differentiating a wave', 'A quarter turn gives the tangent.',
    'In radians d exp(inA)/dA = in exp(inA). A second derivative multiplies by −n². A constant drops out. The Rate operation uses this coefficient rule. For a parameter in degrees use π/180 for each differentiation.',
    'The chain rule matters. If z(t) = r(t) exp(iθ(t)) then z′ = (r′ + irθ′) exp(iθ), with θ in radians. For z ≠ 0 the length derivative is (xx′+yy′)/|z|. A zero can give a cusp.'),
  math('Numerical derivatives', 'Calculus compares nearby values in the selected coordinate.',
    'Write fⱼ = f(t+jh). The first estimate is (f₋₂−8f₋₁+8f₁−f₂)/(12h). The second is (−f₋₂+16f₋₁−30f₀+16f₁−f₂)/(12h²). In a Taylor expansion the unwanted low powers cancel. For a sufficiently smooth curve both errors shrink as h⁴.',
    'Start with 0.0001 of the span divided by at least one estimated cycle. Shorten h to fit. At an endpoint use inward differences (−3f₀+4f₁−f₂)/(2h) and (2f₀−5f₁+4f₂−f₃)/h². Inside, large disagreement between one-sided slopes flags a possible corner. Rounding, near-endpoints and missed jumps limit this test.'),
  math('Signed integrals and Simpson’s rule', 'Sum the area under local parabolas.',
    'For even N and h=(b−a)/N the estimate is h/3 times the sum of samples with weights 1,4,2,4,…,2,4,1. Integrating a parabola through a group of three gives weights 1,4,1. Adjacent groups share endpoints. Cubics are exact in exact arithmetic by symmetry.',
    'Use 32 panels per estimated cycle, at least 512 and at most 16,384. The difference from half as many panels is a sensitivity check. Both grids can miss the same narrow peak. Integrating a length over a coordinate differs from integrating speed for arc length.',
    'Example with the opening sum, y = 2 sin A + sin 3A. In degrees, integrate from 0° to 180° to get (4 + 2/3) × 180/π. At 90° the slope vanishes and y″ = 7(π/180)².'),
  math('Colour and level lines', 'The four views draw four functions of one pair.',
    'Direction uses a wheel with 720 entries. A pair of length r blends from white toward its hue by √min(1,r). X and Y divide by their own maximum absolute component or 1, whichever is larger. Length divides by the larger of 1 and the maximum magnitude. The key follows the same surface samples.',
    'A scalar contour at c crosses an edge when its endpoint values straddle c. Linear interpolation puts the crossing a fraction (c−a)/(b−a) along that edge. Joining the crossings gives a polygonal contour. Scalar steps start at 0.25 and double to avoid crowding. Direction starts at 30°, then uses 90° or 180°.',
    'An angle contour θ can be found by turning each pair through −θ. Keep points where the imaginary part vanishes and the real part is positive. This avoids a false contour across the 360° cut. With multiplicity and no relief the lines track length.'),
  math('Multiplicity and divisibility', 'Count patterns returning to their starting direction.',
    'A wave n is back at a whole turn when n × t is an integer. Write t = p/q in lowest terms. For whole n this says q divides n. At 1/3 of a turn the waves 3, 6 and 9 coincide. A prime has no smaller nontrivial divisor. Chart columns make these progressions visible.',
    'Counts use distinct active patterns independent of size and phase. Constant 0 and the common grey start need separate treatment. On a disc or sphere the direction can agree at reduced length. On the Möbius strip half numbers reach the unit pair at isolated edge points because their signed factor is 2s−1.'),
  math('Relief equation', 'A bounded offset keeps large values visible.',
    'For X, Y and length minus one, clamp the value w to [−1.5,1.5]. Direction uses its fraction of a turn with the zero pair at height 0. On a strip, length uses its fraction of the maximum with the denominator at least 1.',
    'For height h and shape limit L use d = L tanh(0.11hw/L) along the surface normal. The strip has two faces with thickness 2|d|. Where an axis limit C applies, use d/(1+(d/C)⁴)^(1/4), with zero offset at C = 0. See Shapes for each limit.'),
  math('Seams, poles and the half twist', 'Matching the two ends depends on the entire pair.',
    'On a wrapped axis the two ends describe one point. Integer frequencies return to their starting phase. Half-integer frequencies change sign. On a Möbius strip crossing the seam also changes s to 1−s, reversing 2s−1 and cancelling the sign change. Off the middle line a complete loop needs two trips.',
    'At a sphere pole or disc centre all longitudes meet. The factor sin(T)^|n| or r^|n| makes the nonconstant stripes vanish there. A coordinate-based spread can have different singularities. A red seam indicates incompatible values at a join.'),
  math('Measuring near zero', 'A small pair can change direction rapidly.',
    'Measure treats lengths below the larger of 10⁻⁹ and 10⁻⁵ times the peak path length as possible zeros. It refines local dips between samples. That tolerance deliberately differs from the single-point direction test. A path through a zero has no signed winding reading.',
    'Between takes a short route in the parameter coordinates, allowing for wraps and the strip flip. It need not minimize distance on the 3D mesh. The endpoint angle discards complete turns, while walking the path accumulates them.'),
  math('Fourier transform and finite lists', 'Read Back evaluates many tests at once.',
    'For N samples zⱼ compute Σ zⱼ cis(−360°jk/N)/N for each k. Splitting even and odd j gives two half-size sums. The odd part picks up the extra factor cis(−360°k/N). The fast Fourier transform reuses the two results for k and k+N/2 by changing a plus to a minus.',
    'Only those frequencies separated by enough samples can be distinguished. Read Back samples the N midpoints. For a full turn starting at zero they add half a grid step to each angle, so the transform receives a correction factor cis(−180°k/N). Pull a Number starts at the first endpoint. The two grids can give different answers for fractional waves. Neither counts a shared endpoint twice. On a disc, taking the test at radius r recovers the coefficient multiplied by r^|n|.'),
  math('Prime waves and zeta heights', 'The preset uses a finite set of rounded frequencies.',
    'A prime is a whole number greater than one with exactly two positive divisors. The prime chart tests possible factors up to the square root because a larger factor would have a smaller partner. Try comparing its peaks with a list of multiples.',
    'The zeta presets use the first 29 tabulated imaginary parts of zeros on the line ½ + it, rounded to hundredths. Each height is used as a frequency. At a sheet coordinate x the phase in radians is 2πtx. The scale exp(2πx) turns x into a multiplicative coordinate. These finite waves illustrate alignment. Peaks do not certify primality or prove a statement about all zeros.'),
  math('Finite models and display precision', 'Read small numbers with their scale in mind.',
    'Data are floating point. The desktop treats lengths below 10⁻⁹ as directionless. Labels may round unlike the stored values. Each list and shelf holds up to 512 rows. Frequencies run from −99 to 99 and sizes up to one million. A limit failure leaves the previous document intact.',
    'A preset is a finite list even when named after an infinite series. Changing the cutoff changes the picture. Near a step a truncated Fourier sum can overshoot. Tapering high frequencies reduces ripples at the cost of a wider transition.'),
  study('Reversing a Möbius ruler', 'Does swapping a pair of pins preserve the measured length at a twist?',
    'On the Möbius strip put one pin at (3.6°, 0.99) and another at (356.4°, 0.01). Calipers reads 0.183180 in either direction. The original sampler gave 1.946465 in one direction. A tiny negative angle rounded to 360° after wrapping. Resetting the angle to zero without carrying the turn reflected the width at a single sample.',
    'We varied the first angle from 0.1° to 89.9° in 0.1° increments and set the second to 360° minus the first. At 512 segments, 360 of 899 original pairs differed by more than 0.0001 on reversal. With the turn carried, none did. Download seam under Research for the current forward and reverse readings.',
    'This checks reversal symmetry in a finite sample. A symmetric route can still differ from a shortest path. The experiment uses the base strip before display relief.'),
  study('Half-step sampling', 'Does a second, shifted grid always improve coefficient recovery?',
    'Assume integer frequencies and a striped donut. Multiply by cis(−kA) and average at A = 360°j/N. For wave n the ratio between successive samples is r = cis(360°(n−k)/N). If r ≠ 1 the finite geometric sum (1−rᴺ)/(1−r) vanishes. Only n = k + qN survive.',
    'A second grid shifted by half a spacing adds a factor cis(180°q) = (−1)ᑫ. Average the grids to remove odd q. Even q survive. This exactly matches taking 2N samples, including the extra cost. Removing an alias can expose another one that it was cancelling.',
    'The study takes each nonempty built-in list with integer frequencies and a nonzero amount, including repeats. Use its first nonzero wave as k. For N from 1 to 16 compare Euclidean error against the sum of all amounts at k. Differences ≤ 10⁻⁸ are ties. This measures this catalog only.'),
  study('Spike, smeared', 'An observed counterexample to monotone improvement.',
    'Choose d-smeared and N = 5 in Research. At k = 1 the contaminating waves are 6 and 11. Each has size 0.25. Smear gives phases 6² × 15° ≡ 180° and 11² × 15° ≡ 15°. The two errors nearly cancel.',
    'The original error is 0.5 sin(7.5°) ≈ 0.065263. Interlacing removes wave 6 and leaves wave 11, so the error rises to 0.25. More samples distinguish more frequencies, yet the particular vector sum can be less accurate.'),
]

const rules = {
  shift: 'cₙ → cₙ cis(−30°n)', times1: 'n → n+1', divide1: 'n → n−1',
  rate: 'cₙ → in cₙ', mirror: 'n → −n', instep: 'cₙ → |cₙ|',
  smear: 'cₙ → cₙ cis(15°n²)', scramble: 'cₙ → cₙ cis(15°(round(n)² mod 23))',
}

let studyCache: ReturnType<typeof studyData> | undefined
export function studies() {
  studyCache ??= studyData()
  return studyCache
}
export const surveyResults = () => studies().grid
export function worked(s: Scene): Article[] {
  const shape = SHAPES[s.shapeId]
  const { u, v } = s.probe
  const pair = readPoint(s)
  return sample(s, () => [
    entry('Live')('At the white dot', shape.name + ' · ' + fmtPair(pair),
      'u = ' + fmtNum(u) + shape.u.unit + ', v = ' + fmtNum(v) + shape.v.unit,
      ...pointLines(shape, u, v).map(l => l.name + ' = ' + plain(l.formula) + ' = ' + fmtNum(l.value)),
      writeSum(shape, s.terms),
      ...s.terms.map(t => {
        const x = termAt(shape, t, u, v)
        return 'n = ' + t.n + ' gives (' + plain(x.xText) + ', ' + plain(x.yText) + ') = ' + fmtPair(x.pair)
      }), lengthWorking(pair), directionWorking(pair)),
    ...SPREADS.map(({ id, label }) => feature(label + ' · spread', 'On ' + shape.name,
      ...(id === 'stripes' ? ['Use the surface pattern under Shapes. The pin is ignored.'] :
        [SPREAD_WORDS[id].say, SPREAD_WORDS[id].letters + ' · ' + SPREAD_WORDS[id].lettersName,
          spreadDefText(id, shape, s.pin), 'The angle for n is n × (' + SPREAD_WORDS[id].gTimes + ').']))),
    ...OPS.map(o => entry('Operations')(o.name(shape), rules[o.id], o.says(shape))),
  ])
}

export function catalog(): Article[] {
  const { grid: survey, phase, cusps, compass, coarseMax, ratio } = studies()
  return sample(opening(), () => [
    ...handbook,
    study('Compass experiment', 'Can a coarse compass distinguish curvature from polygon error?',
      'Set a compass to r. On the unit sphere move a distance r along each meridian from the north pole. The endpoints lie in the plane z = cos r. Their circle has radius sin r and perimeter 2π sin r. Rotating the sphere gives the same prediction about any centre.',
      'A regular N-sided polygon cuts corners. Its perimeter at radius R is 2NR sin(π/N). Divide the sphere polygon by the flat polygon sampled at the same bearings. The common factor cancels. The ratio should be sin(r)/r even with only 32 segments.',
      'We tried every radius from 0.10 to 0.60 in steps of 0.01, at both poles and on the equator at longitude 37°. The sheet was centred at (0.5, 0.5). Each pair used 32 or 512 segments. No circle touched an edge.',
      'Across ' + compass.rows.length + ' pairs, dividing the sphere reading by 2πr gave a maximum absolute ratio error of ' +
        compass.rawError.toExponential(4) + '. Dividing by the measured plane perimeter reduced it to ' + compass.discrepancy.toExponential(4) +
        '. This cancellation relies on matching regular polygons. Clipping, unequal spacing or other surface rules can break it.'),
    study('Catalog experiment', 'Computed by gridSurvey() from the installed wave lists.',
      survey.rows.length / 16 + ' eligible lists × 16 grids = ' + survey.rows.length + ' trials. ' +
      survey.better + ' improved, ' + survey.worse + ' worsened and ' + survey.unchanged + ' tied.',
      'Largest discrepancy against direct 2N sampling or the predicted surviving sum was ' +
      survey.mismatch.toExponential(3) + '. The largest error increase was in ' + survey.worst?.id +
      ' at N = ' + survey.worst?.n + '. See Half-step sampling for the design.'),
    study('Rotating the grid', 'Does the example depend on where sampling begins?',
      'Follow-up to Spike, smeared. Keep k = 1 and N = 5. Turn both sampling grids together by j/360 of one cell for j = 0,…,359. Compare the first grid against the average of both. Use the same 10⁻⁸ tie threshold.',
      phase.better + ' origins improved, ' + phase.worse + ' worsened and ' + phase.unchanged + ' tied. With a fixed origin the two catalog failures were Spike, smeared and Spike, four copies, both at N = 5. The first error in the latter was 0.191342. Both ended at 0.25.',
      'Check the counts without numerical sampling. The two contaminating vectors differ by 165° up to sign at the start. Shifting the origin sweeps the relative angle δ in 1° steps. Their combined length is 0.5 |cos(δ/2)|. After interlacing only one length 0.25 remains.',
      'The new estimate is worse exactly when 120° < δ < 240°. That gives 119 strictly worse integer angles, with equality at the two ends. This test deliberately varies one selected example. Its success rate does not predict the next preset.'),
    study('A cusp between the samples', 'Why the first calculus check looked too good.',
      'Study the length of 1 + cis(nA+φ) on the opening torus. For positive integer n the length is 2|cos((nA+φ)/2)|. Its mean over one turn is 4/π, independent of phase. Substitute t = (nA+φ)/2 in radians and use the integral of |cos t| over each interval of length π, which is 2.',
      'Use Calculus with Length, From 0 and To 1. Divide the signed area by 360. We tested n = 1, 2, 3, 5, 7, 11, 13, 16, 17, 31, 64, 99. The first sweep tried twelve phases in 30° steps. Its largest absolute mean error was ' + coarseMax.toExponential(4) + '.',
      'The follow-up tested 72 phases in 5° steps including the first sweep. Across ' + cusps.rows.length + ' trials the largest error was ' +
        cusps.largest.error.toPrecision(6) + ', about ' + Math.round(ratio) + ' times the earlier maximum. Several frequencies tie to rounding precision. At n = 16 and φ = 125°, 512 panels give 1.272026629 instead of 1.273239545.',
      'The cause is where the zero falls inside a Simpson panel. See When Simpson misses a corner. This diagnostic covers these phases and counts. The true error exceeded the change from the coarser grid by more than 10⁻¹² in ' +
        cusps.underestimated + ' trials. That difference is still not a guaranteed bound.'),
    study('When Simpson misses a corner', 'A local calculation explains the lucky 30° grid.',
      'At 32 steps per cycle each step spans 11.25° of phase. Consider one Simpson panel with nodes 0, 1, 2. Near a zero, the leading term of the length is a scaled absolute value. Put its cusp at a in [0,1], reflecting the panel if necessary.',
      'The exact integral of |x−a| is (a²+(2−a)²)/2 = 2−2a+a². Simpson gives (a + 4(1−a) + 2−a)/3 = 2−4a/3. Subtracting gives a(2/3−a). In particular the leading error vanishes at a = 0 and a = 2/3.',
      'A 30° shift moves the cusp by 8/3 steps. Modulo a two-step panel and after reflection this always gives 0 or 2/3 if the zero started at a panel boundary. The 5° sweep also visits other offsets. Higher terms remain, and other resolutions have different alignments.',
      'Try it in the diagram. Keep the frequency fixed at 16 and alternate 0°, 30° and 125°. Moving the grid relative to a corner tests a different weakness than simply adding more points.'),
    ...SHAPE_IDS.map(id => {
      const sh = SHAPES[id]
      return entry('Shapes')(sh.name, sh.blurb,
        ...[sh.u,sh.v].map(c => c.short + ' · ' + c.plain + ' varies from ' + c.min + c.unit + ' to ' +
          c.max + c.unit + (c.wraps ? ' and wraps.' : ' with distinct ends.')),
        ...pointLines(sh, sh.start.u, sh.start.v).map(l => l.name + ' = ' + plain(l.formula)),
        'Relief limit L = ' + RELIEF_LIMIT[id] + '. ' + (reliefCapText(id) || 'No additional axis limit.'),
        'Stripe pair = (' + plain(printPattern(sh,'cos')) + ', ' + plain(printPattern(sh,'sin')) + ').',
        sh.n === 'half' ? 'Half turns use the twist. ' + plain(printPattern(sh,'cos',true)) + ' is the x component.' :
          sh.n === 'whole' ? 'Choose whole turns for a matching seam.' : 'A fractional turn can end anywhere.')
    }),
    ...Object.values(CODES).map(c => entry('Codes')('Code ÷ ' + c.divisor,
      c.character ? 'A Dirichlet character. Values multiply when inputs multiply.' : 'The even flip. Flipping twice cancels, but 2 × 2 is still even.',
      'Take the nonnegative remainder. Multiply by the corresponding rotation or omit the term.',
      c.turns.map((turn,i) => i + ' → ' + (turn === null ? 'omit' : turn + '°')).join('   ·   '))),
    ...PRESETS.map(p => {
      const s = presetScene(opening(),p)
      return { preset: p.id, ...entry('Presets')(p.name, p.says ?? (p.group ?? 'Scene') + ' · ' + p.id,
        p.scene ? SHAPES[s.shapeId].name + ' · ' + s.spread + ' · paint ' + s.paint + ' · relief ' +
          s.relief + ' · ' + (s.contours ? 'level lines on' : 'level lines off') + (s.paintAll ? ' · four at once' : '') :
          'Replaces the wave list' + (p.relief ? ' and sets ' + p.relief.kind + ' relief.' : '.') +
          (p.only ? ' Switches to ' + SHAPES[s.shapeId].name + ' if needed.' : ''),
        'Each entry gives n → (real, imaginary) before applying the surface pattern.',
        s.terms.map(t => t.n + ' → ' + fmtPair(t.amount)).join('   ·   ') || 'Empty sum = (0, 0).') }
    }),
    ...GUIDES.map(g => entry('Guides')(g.title, g.steps.length + ' steps · ' + (g.group ?? 'How the pieces work'),
      ...g.steps.map((_, i) => (i + 1) + '. ' + lesson(g,i).text))),
  ])
}

export function searchArticles(articles: Article[], words: string, section = '') {
  const query = searchQuery(words)
  return articles.filter(a => {
    if (section && section !== a.section) return false
    if (!words.trim()) return true
    const text = [a.title, a.summary, ...a.paragraphs].join(' ')
    // A formula such as 2×cis(90) can contain significant punctuation.
    return (!words.includes('#') && text.toLowerCase().includes(words.trim().toLowerCase())) ||
      (!!(query.words || query.hashes.length) && query.matches(searchEntry(a.title,[a.section],text)))
  })
}

export interface ControlReading {
  key: string
  label: string
  app: string
  reading: string
  domain: string
}

/** Build an article directly from each registered control, including wave
 * rows added after the desktop started. No DOM dependency. */
export function controlArticles(controls: readonly ControlReading[]) {
  return controls.map(c => {
    const topic = handbook.find(a => a.section === 'Apps' && a.title === c.app)
    if (!topic) throw Error('Missing app article for ' + c.app)
    return entry('Settings')(c.label, c.app + ' · ' + c.reading, c.key + ' · ' + c.domain,
      'Find this setting by its label or address in Explorer. The arrow reveals it in ' + c.app + '.',
      ...topic.paragraphs)
  })
}
