import type { Entry } from '@waterfallsim/studio/encyclopedia/entry'

const shafts: Entry = {
  id: 'sun-shafts',
  subject: 'water',
  title: 'Sun shafts in the mist',
  summary: 'Why light hangs in the air, why a pillar can be made of ice and why a grain of pollen flashes.',
  diagram: 'haze',
  scenes: ['Hidden Sanctuary', 'Golden Hour'],
  text: [
    {
      title: 'A hole in the leaves',
      text: [
        'Watch a bright gap between two tree trunks over a waterfall. Light passing through the gap travels on until it meets something. A little turns toward you at each droplet. A dark bank behind the spray makes that faint light easy to see. A branch can cut a black stripe through the shaft.',
        'Sunlight reaches a gorge in nearly parallel rays. The shafts can look like a fan for the same reason that railway tracks meet in the distance. Look for the names crepuscular rays and god rays in the literature.',
      ],
    },
    {
      title: 'Dust that appears out of nowhere',
      text: [
        'Follow one speck against the bank. As it drifts through the opening it brightens, then it seems to disappear. The grain was there the whole time. Fine haze supplies the continuous beam. Larger pollen grains, spray drops and tumbling flakes supply the separate flashes.',
        'A mirror offers a second view of that same grain. The light has to leave the grain in a different direction to reach the water. Compare the two rays in [The second path to the eye](diagram:reflection).',
      ],
    },
    {
      title: 'Is every upright shaft a sun pillar?',
      text: [
        'A high sun can send a steep shaft through [spray](spray). A meteorological sun pillar is a different sight. Many ice crystals reflect sunlight toward you and make a streak above or below the sun. On a pool, tilted wave faces make a related [glitter path](water-glitter).',
        'On [Hidden Sanctuary](scene:Hidden Sanctuary), choose Cathedral light in DRYFT. Move [Sun elevation](control:elevation) from 26° to 74°. Lower [Pollen](control:pollen), then [Sun columns](control:sunColumns). Which change took away the separate points?',
      ],
    },
  ],
  technical: [
    {
      title: 'Through ten meters of haze',
      text: [
        'Extinction σₜ is the sum of absorption and scattering out of a beam, measured in inverse meters. In uniform air the surviving fraction after d meters is T = exp(−σₜd). At 0.1 per meter, 60.7% survives 5 m and 36.8% survives 10 m. Two equal stretches multiply their transmissions.',
        'For light arriving from one direction, the diagram uses S = 0.9 P (1 − T). Nine tenths of extinction is scattering in this example. The sun at each point is equally strong and a ray turns only once. The solid curve is T. The dashed curve is S / (1 + S) so even a strong peak fits. The picture above the graph is illustrative.',
      ],
    },
    {
      title: 'Which way the light turns',
      text: [
        'The Henyey–Greenstein phase function gives a useful approximation. Relative to equal scattering in every direction, P = (1 − g²) / (1 + g² − 2g cos θ)³ᐟ². Divide by 4π for the phase function per steradian. Here θ measures from the direction you look to the direction of the sun. Books that point both arrows away from the scattering point reverse the cosine sign.',
        'Set g to zero, then turn the model through 180°. Try again at 0.55. The direction changes the gold reading but leaves the green one alone. Dense fog also dims incoming sunlight and sends light through many turns. The diagram leaves both effects out.',
      ],
    },
  ],
  see: ['spray', 'reflected-light', 'spray-bow', 'rendering-light'],
  sources: [
    { title: 'Sun pillar', publisher: 'National Weather Service', url: 'https://forecast.weather.gov/glossary.php?word=sun+pillar' },
    { title: 'Participating media', publisher: 'Stanford CS348B', url: 'https://graphics.stanford.edu/courses/cs348b-04/lectures/lecture14/volume.pdf' },
    { title: 'The equation of transfer', publisher: 'PBRT', url: 'https://www.pbr-book.org/3ed-2018/Light_Transport_II_Volume_Rendering/The_Equation_of_Transfer' },
    { title: 'Transmittance', publisher: 'PBRT', url: 'https://www.pbr-book.org/4ed/Volume_Scattering/Transmittance' },
    { title: 'Phase functions', publisher: 'PBRT', url: 'https://pbr-book.org/4ed/Volume_Scattering/Phase_Functions' },
    { title: 'Ray marching', publisher: 'Scratchapixel', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/volume-rendering-for-developers/ray-marching-get-it-right.html' },
  ],
}

const reflected: Entry = {
  id: 'reflected-light',
  subject: 'water',
  title: 'Reflected light in a pool',
  summary: 'Follow two paths from a grain to your eye and find out why a pool turns into a mirror as you stoop.',
  diagram: 'reflection',
  scenes: ['Golden Hour', 'Through the Ferns'],
  text: [
    {
      title: 'One speck, two paths',
      text: [
        'The green line comes straight from a bright grain. The gold one bounces off the water. Extend the upper right part of the gold line below the pool. It meets an imaginary copy of your eye as far below the surface as you are above it.',
        'Drag the eye down. Watch the point where the gold path bends. No grain moved. You are looking at a different patch of water.',
      ],
    },
    {
      title: 'A bright band at the far bank',
      text: [
        'Look straight down into smooth water and most of the light can cross the surface. At a grazing angle much more returns. The same pool can show pebbles near your feet and a bright strip of forest at the far bank.',
        'On rippled water, each slope has its own upright line, called the normal. The angle on the way in equals the angle on the way out when both are measured from that line. An image of a shaft bends with an image of the cliff beside it.',
      ],
    },
    {
      title: 'Where is the mist?',
      text: [
        'Some [lit air](sun-shafts) lies between you and the pool. Some lies between the reflecting patch and the far bank. Reduce [Reflections](control:reflection) in a physical water scene. The haze on your side can still be there. A sun glint or light on the bottom can remain too.',
      ],
    },
  ],
  technical: [
    {
      title: 'Unfold the path',
      text: [
        'The grain is 8 m away horizontally and 1.65 m above the water. At eye height h, similar triangles place the reflection 8h / (h + 1.65) meters across. At h = 1.55 m that is 3.875 m. The angle from vertical is arctan(8 / 3.2), about 68.2°. The diagram uses a flat surface and the same scale in both directions.',
        'For unpolarized light the Fresnel equations average two polarization reflectances. Using indices 1 and 1.333 gives about 2% reflection straight down, 6% at 60° and 35% at 80°. At normal incidence the fraction is ((1.333 − 1) / (1.333 + 1))². The simulator approximates this angular response and adds artistic controls.',
      ],
    },
    {
      title: 'Add the light in travel order',
      text: [
        'Give the far scenery a brightness of 2 in linear units. The far air passes 80% and adds 0.5. The mirror therefore sees 2.1. Let the pool reflect 10% and let the transmitted view have brightness 0.2. At the water the result is 0.1 × 2.1 + 0.9 × 0.2 = 0.39.',
        'Now let the foreground pass 90% and add 0.04. The eye gets 0.391. Of this just 0.045 came from the far mist. Pasting the full 0.5 over the picture would make that contribution more than ten times too bright.',
      ],
    },
  ],
  see: ['sun-shafts', 'water-glitter', 'rendering-light', 'plunge-pool'],
  sources: [
    { title: 'Specular reflection and transmission', publisher: 'PBRT', url: 'https://www.pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission' },
    { title: 'Planar reflections', publisher: 'Epic', url: 'https://dev.epicgames.com/documentation/unreal-engine/planar-reflections?application_version=4.27' },
    { title: 'The equation of transfer', publisher: 'PBRT', url: 'https://www.pbr-book.org/3ed-2018/Light_Transport_II_Volume_Rendering/The_Equation_of_Transfer' },
    { title: 'Ocean lighting', publisher: 'Bruneton, Neyret and Holzschuch', url: 'https://anato-data.inrialpes.fr/Publications/2010/BNH10/article.pdf' },
  ],
}

const glitter: Entry = {
  id: 'water-glitter',
  subject: 'water',
  title: 'Glitter paths and underwater caustics',
  summary: 'A bright road stretches toward you. A moving net lights the stones below it. Which one follows your eye?',
  scenes: ['Golden Hour', 'Hidden Sanctuary'],
  text: [
    {
      title: 'A road of little mirrors',
      text: [
        'In Adam Voiland’s photograph from Rodeo Beach, California, the bright path spreads near the breaking waves and narrows on calmer water offshore. Open the NASA field note below. Find the individual points at the near end of the path.',
        'Each flash comes from a facet turned just right to send sunlight into the eye. Its normal bisects the directions toward the observer and sun. Change viewpoint and a different set of slopes sparkles. A [reflected shaft](reflected-light) can appear elsewhere because it shows an extended patch of bright air.',
      ],
    },
    {
      title: 'Light gathers on a stone',
      text: [
        'A wave bends rays that enter the water. Where neighboring rays crowd together they draw a bright line called a caustic. Where they spread apart the bottom darkens. A wave can also focus reflected light onto a wet wall.',
        'In the WebGL Water experiment below, draw one ripple and press Space to freeze it. Drag the background to move your eye. Find a bright line on the floor and a flash on the surface. Which one stays on the same tile? Use L to change the light.',
      ],
    },
    {
      title: 'A shaft below the surface',
      text: [
        'Particles in water redirect light along the whole submerged path. A bright patch painted on the bed alone cannot light suspended silt. The shaft bends at the surface and fades with depth. The [mist diagram](diagram:haze) shows why even a steady light fades.',
        'Compare [Focused sunlight](control:rayFocus) and [Sun columns](control:sunColumns) over the shallows of [Hidden Sanctuary](scene:Hidden Sanctuary). Let the surface move. Follow the pattern on the bottom, then the glints and finally the reflections of the banks.',
      ],
    },
  ],
  technical: [
    {
      title: 'Follow the area',
      text: [
        'For parallel entry and receiving planes, a 10 cm square of rays landing on a 5 cm square lights a quarter of the area. With no losses each square centimeter gets four times the power. Real estimates account for incidence angle, reflection at entry, shadows, foam and absorption. At a focus the ideal area can approach zero. A finite sun and a finite pixel soften the peak.',
        'A renderer can spread individual ray hits into footprints or connect them as a grid. Separate footprints may leave gaps. A grid can stretch across unrelated surfaces. The simulator refracts a grid through moving normals, estimates the area change and limits the peak. The canopy pattern belongs at the entry point, before the bend.',
      ],
    },
    {
      title: 'Waves too small to draw',
      text: [
        'Draw large waves as geometry. Smaller waves can tilt the normal without moving the outline. For slopes smaller than a pixel, broaden the distribution of facet normals. Counting the same wave at all three scales makes the surface too rough. A microfacet model such as GGX predicts a smooth average. Rare glitter flakes need separate, stable statistics across the pixel footprint.',
        'A submerged ray can be sampled at several depths. Trace the sun back through the surface for each sample and attenuate the light on both legs. The simulator estimates the entry slope from the broad swell. A full photon beam calculation can resolve much finer moving concentrations of light.',
      ],
    },
  ],
  see: ['reflected-light', 'rendering-light', 'sun-shafts', 'white-water'],
  sources: [
    { title: 'Adam Voiland', publisher: 'NASA Earth Observatory', url: 'https://science.nasa.gov/blogs/earth-matters/2016/11/09/ground-to-space-a-glittering-path-of-san-francisco-sunglint/' },
    { title: 'WebGL Water', publisher: 'Evan Wallace', url: 'https://www.madebyevan.com/webgl-water/' },
    { title: 'Specular reflection and transmission', publisher: 'PBRT', url: 'https://www.pbr-book.org/4ed/Reflection_Models/Specular_Reflection_and_Transmission' },
    { title: 'Roughness using microfacet theory', publisher: 'PBRT', url: 'https://pbr-book.org/4ed/Reflection_Models/Roughness_Using_Microfacet_Theory' },
    { title: 'Ocean lighting', publisher: 'Bruneton, Neyret and Holzschuch', url: 'https://anato-data.inrialpes.fr/Publications/2010/BNH10/article.pdf' },
    { title: 'Real-time glints', publisher: 'Deliot and Belcour', url: 'https://arxiv.org/abs/2306.05051' },
    { title: 'Water caustics', publisher: 'NVIDIA', url: 'https://developer.nvidia.com/blog/generating-ray-traced-caustic-effects-in-unreal-engine-4-part-2/' },
    { title: 'Photon points and beams', publisher: 'Jarosz et al.', url: 'https://cs.dartmouth.edu/~wjarosz/publications/jarosz11comprehensive.html' },
    { title: 'Effective water simulation', publisher: 'GPU Gems', url: 'https://developer.nvidia.com/gpugems/gpugems/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models' },
  ],
}

const rendering: Entry = {
  id: 'rendering-light',
  subject: 'water',
  title: 'Rendering shafts of sunlight',
  summary: 'How a simulator can draw drifting dust, reflections and soft shadows without following every photon.',
  scenes: ['Hidden Sanctuary', 'Golden Hour'],
  text: [
    {
      title: 'Watch the left bank',
      text: [
        'Move the divider across the waterfall. The camera stays still. On the bright side the light reaches past the lip and across the pool. Is the gold over the water a reflection? A single finished picture cannot tell you. Follow [both paths](reflected-light) separately.',
        'The pictures capture an earlier version of Hidden Sanctuary with pollen present in both views. At 0%, 50%, 100% and 200% Sun columns, the mean displayed brightness was 37.65, 43.57, 48.38 and 56.13 on a scale of 0 to 255. The sun stood 33° up at azimuth 39° and exposure stayed at −1.25. These values include the camera’s treatment of highlights. They measure the display, not the energy of the sun.',
      ],
    },
    {
      title: 'One field for haze and grains',
      text: [
        'Thirteen overlapping openings send bundles parallel to the sun. They are a designed pattern. Shadows from real scenery can split them. At each point the renderer asks how close it is to a bundle and whether the sun can reach it. Pollen, ash, glitter, wet rock and [mist](sun-shafts) can all respond to the same patch of light.',
        'A tiny moving grain can fall between pixels. Spread its light over a wider spot. If the radius doubles, start with a quarter of the peak to keep the same total energy. Use the same grain and clock in both views but work out its apparent size and brightness for each eye.',
      ],
    },
    {
      title: 'Draw the air in the mirror',
      text: [
        'Render a second view for the pool. Start the reflected light integral where the virtual ray enters the air above the water and finish at the reflected scenery. Let the waves bend that image with the bank. Apply the surface reflection fraction once. Add the air between you and the pool in the main view.',
        'The full mirror can show a source beyond the edge of your screen. Some small Low views use only the depths visible on screen to save work. They can miss that source. Strongly displaced waves also show the limits of bending a single flat mirror.',
      ],
    },
  ],
  technical: [
    {
      title: 'When three samples suffice',
      text: [
        'Inside radius R, the radial weight is (1 − r²/R²)². Along a straight chord r² is quadratic in distance, so the weight has degree four. Three-point Gauss–Legendre quadrature is exact up to degree five. The central chord of a unit shaft of unit peak integrates to 16/15. A twig casting a sharp shadow between all three sample points can still be missed.',
        'For a 1280 × 720 view, a quarter-width, quarter-height layer has 57,600 pixels. At 13 openings each that is 748,800 intersection candidates. Three shadow tests per surviving opening give an upper bound of 2,246,400 tests. Four 16-bit channels take 450 KiB. These are counts. Use measured frame times to judge a device.',
      ],
    },
    {
      title: 'Keeping a dark bank dark',
      text: [
        'A reduced image can blur sky onto rock. Save the reflected depth, then favor neighboring samples whose visible distances agree with the full-size pixel. WebGPU needs the stored depth from a finished pass and a separate target for the light. A later pass can blend it into the mirror before thick fog. Layering approximates overlapping media.',
        'A radial blur is cheap but can streak a surface texture. Epipolar sampling spends more work at depth edges along projected rays. For many lights, a camera-aligned grid of volume cells, or froxels, can hold density and illumination together. Reusing old samples smooths noise but can leave trails behind moving lights.',
      ],
    },
    {
      title: 'An experiment for a renderer',
      text: [
        'Freeze the clock, camera, exposure and waves. Block the direct view of a bright patch while leaving it visible in the mirror. Compare four linear images with neither path, foreground alone, reflection alone and both together. Only the reflected path should change the raw mirror. An additive model should sum the two differences before grading. With extinction, weight them as in the pool example.',
        'Raise the water a meter and the virtual eye must rise two. Move a rock through the mirror ray. Follow a single grain across a shadow. Try a sudden sun change and look for a lingering streak. Compare the view from below and a still photo, and finally turn the shafts off.',
      ],
    },
  ],
  see: ['sun-shafts', 'water-glitter', 'reflected-light', 'spray'],
  sources: [
    { title: 'Ray marching', publisher: 'Scratchapixel', url: 'https://www.scratchapixel.com/lessons/3d-basic-rendering/volume-rendering-for-developers/ray-marching-get-it-right.html' },
    { title: 'Volumetric light scattering as a post-process', publisher: 'GPU Gems 3', url: 'https://developer.nvidia.com/gpugems/gpugems3/part-ii-light-and-shadows/chapter-13-volumetric-light-scattering-post-process' },
    { title: 'High-speed off-screen particles', publisher: 'GPU Gems 3', url: 'https://developer.nvidia.com/gpugems/gpugems3/part-iv-image-effects/chapter-23-high-speed-screen-particles' },
    { title: 'Planar reflections', publisher: 'Epic', url: 'https://dev.epicgames.com/documentation/unreal-engine/planar-reflections?application_version=4.27' },
    { title: 'Epipolar sampling', publisher: 'Engelhardt and Dachsbacher', url: 'https://faculty.digipen.edu/~gherron/references/References/LightEffects/VolumetricLighting/espmss10.pdf' },
    { title: 'Volumetric lighting in Frostbite', publisher: 'Hillaire', url: 'https://www.advances.realtimerendering.com/s2015/index.html' },
    { title: 'Volumetric fog', publisher: 'Epic', url: 'https://dev.epicgames.com/documentation/unreal-engine/volumetric-fog-in-unreal-engine?lang=en-US' },
    { title: 'WebGPU', publisher: 'W3C', url: 'https://www.w3.org/TR/webgpu/' },
  ],
}

export const sunlight: readonly Entry[] = [shafts, reflected, glitter, rendering]
