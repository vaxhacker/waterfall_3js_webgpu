# A garden on the spillway

Open **The All-Night Substation**. Under **World → Growth & vines → Branching vines & roots**, choose **Lamp garden** and press **Restart scene & growth**. Watch the concrete pier to the right of the falls. Over 16 seconds the stem climbs the lamp beam and opens a flower below the shade.

![A flowering vine on the mossy spillway pier beside the lamp, with the station windows lit behind it](media/lamp-garden.webp)

Turn **Growth on buildings** down to remove the moss and lichen on the pier. Leave it up and lower **Vine wall coverage** to see the carpet alone. **Vine cliff coverage** controls the rock banks separately.

| Recipe | Try it in | What to watch |
| --- | --- | --- |
| Lamp garden | The All-Night Substation | A first climb, then shorter waves of new leaves beside the lights |
| Maidenhair | Hidden Sanctuary | Splash beside the bank to open extra green shoots |
| Fig roots | The Sunken Forum | Scrub **Growth progress** to follow thick roots splitting down a pillar |
| Rain bells | Hidden Sanctuary | Amber flowers open and retreat on a 24-second loop |

Set **Growth duration** above zero to use **Growth head start**. At 50% the first frame starts halfway into the growth period. Shorten the duration and raise **Regrowth loop** to hear repeated bursts. Set duration to zero to scrub the plants manually with **Growth progress**. Try [The Third Shift](https://thewaterfall.co/#p=6yws5) in [Living Score](LIVING-SCORE.md).

## Hear each new fork

Choose **Rain bells**, then **Link growth accents**. In **Mixer**, choose **Enable audio**. Return to the branch controls and restart the scene. Each qualifying fork plucks the next bass note of **Firefly keys**. Lower **Scene threshold** in **Apps → Sens0R** to hear smaller shoots. Increase **Retrigger delay** for a sparser rhythm.

The link sets a short synth voice. It uses spare pink routes for **Filter peak** and **Flower glow** and leaves an occupied **Synth level** route alone. For a first scene connection it spaces notes by at least 260 ms if the delay still has its default value. **Undo growth accents** restores the previous settings while the link is unchanged.

To wire your own response, open the waveform beside a slider and choose **Branching level** for the fraction of open forks or **Branching trigger** for a fresh accent. Both work without a microphone.

## Recreate the close views

![Golden flowers, veined leaves and woody roots beside a thin cascade on the rock face in Hidden Sanctuary](media/rain-bells.webp)

Start with the scene and recipe in the table. In **Motion**, set **Camera path** to **Manual**. Set **Continuous sway**, **Entry sway**, **Clear banks** and **Lens blur** to zero. Enter the target and view under **Motion → Starting view**. Search for the other dials by name.

| Setting | Lamp garden | Rain bells |
| --- | --- | --- |
| Scene and terrain seed | The All-Night Substation · 91 | Hidden Sanctuary · 445 |
| Target X, height, Z in metres | 3.41, 6.33, −2.58 | −4.25, 6.10, −1.34 |
| View distance, azimuth, elevation | 3.50 m, −20°, 5° | 2.70 m, 61°, 1° |
| Field of view | 45° | 40° |
| Light and color edits | Film grain 3% | Sun azimuth 96°, Sun elevation 28°, Light intensity 0.85, Sky fill 1.26, Vibrance 91% |
| Pause after restarting | 16 s | 12 s |

These stills use High detail and four samples with a frozen shutter at 1280 × 720. Capture before linking the synth to match the flower glow. Water and wind can vary slightly with the pause time.

## Shape the growth

**Root share** moves from leafy climbers to bare roots. **Side shoots** at zero leaves a single stem. Raise **Need for water** to favor damp, shaded stone. **Rain & splash response** adds moisture from rain and the eight latest pool wakes. **Splash soak time** sets the lifetime of each wake’s influence. **Live equations → Wind & leaves** shows the spray, air drying and rain terms.

For a still, set **Growth duration** to zero and adjust **Growth progress**. These controls also affect the other plants. Map **Side shoots** to a macro or a slow LFO to open and close forks. Turn **Branching density** down to zero to clear the branches.

## How it works

The [surface survey](../packages/waterfall-core/src/gpu/branch-field.ts) adapts the [space colonization method of Runions, Lane and Prusinkiewicz](https://www.algorithmicbotany.org/papers/colonization.egwnp2007.html). Each moisture target votes for its nearest joint and retires when reached. Proposed steps check the actual support triangles, including a midpoint test across seams. A support mask protects glass and lamps. New static meshes can pass a material classifier to `branchField`.

A site has at most 64 targets, 19 growth rounds and 32 joints. High detail draws up to 128 sites. Low keeps 48 or fewer, favoring larger plants facing the pool. The [growth clock](../packages/waterfall-core/src/sim/branches.ts) reveals a fixed tree from the base outward. It uses an approximate moisture field and sun direction. Weather, splashes and modulation change which forks open without rebuilding the landscape. Shadow, reflection and main views share the same limits. Loading a mature scene or seeking across time plays no backlog.

The climber is modeled on the [black-eyed Susan vine](https://sweetgum.nybg.org/science/vh/monographs-details/?irn=56530), *Thunbergia alata*: leaves in opposite pairs on winged stalks, and flowers with five blunt lobes around a dark throat. Each plant also has an old stem that [follows the support](../packages/waterfall-core/src/gpu/branch-field.ts) down to an edge or to the next plant. It starts where the growth starts and no sound depends on it. [Leaves, flowers and wood](../packages/waterfall-core/src/gpu/branch-mesh.ts) are copies of a [few shapes](../packages/waterfall-core/src/gpu/vine-forms.ts) that the [vine shader](../packages/waterfall-core/src/gpu/vines.wgsl) bends one by one. The [vines without a growth clock](../packages/waterfall-core/src/gpu/creepers.ts), which climb or hang in other scenes, use the same shapes. Only scenes with vines load them. Plants out of sight are skipped, and small ones use coarser shapes. Leaves and flowers keep out of the falling water.
