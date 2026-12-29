# Multnomah Falls

Open **Multnomah Falls** in Scenes, or play **Crossing Multnomah Creek** in Tours. Search for Benson Bridge in Encascada to find the history, photographs in the source records and controls for the two seasons.

![The two drops in autumn, seen across the lower pool](media/multnomah/scene.webp)

## Make a two-tier shot with Apps

1. In **Scenes**, search for **tiered pool** and choose **Multnomah Falls**. To keep your own light and weather, open your scene instead and choose **Explorer → World → Basalt gorge → Open arch → Apply**. This sets the terrain and both drops.
2. In **Apps → Video → LENS**, choose **Both tiers** for the full course. Switch to **Upper pool** to see where the water lands or **Spillway** to look downstream. If the camera strip is missing, check that the region is **Basalt gorge**.
3. In **Apps → Waterfall Designer**, lower **Flow rate** to zero while the scene plays. Let the last water pass the bridge. The bowl holds water below the lip. Restore the flow to see the current pick up at the notch.
4. For winter, start with **Closed Until the Thaw** and choose **Upper pool** again. Open **Apps → Icicle** and vary **Pool ice**, **Crystal scale** and **Ice fractures**. Watch the edges of the pool first.
5. To keep a shot in a tour, open **Apps → Tour Editor** and use **+ Current settings** in your draft, then **Save**. To play the eight shots below, download [Between the falls](examples/multnomah/between-the-falls.json) and choose **JSON → Open JSON** in Tour Editor.

![The ten Basalt gorge camera buttons in LENS](media/multnomah/tiers/lens-wide.webp)

[Compare the same cameras before and after the pool changes](media/multnomah/README.md#between-the-falls).

## Scenes to import

Download the raw JSON from any of the links below. Open the three scene files individually in a build with **Basalt gorge**. Each contains the settings, camera and initial simulation state. The tour files open in **Tour Editor**.

| File | What to look for |
| --- | --- |
| [Autumn](examples/multnomah/Autumn.json) | The opening view in Multnomah Falls. Follow the gold maple branches down to the arch and the lower pool. |
| [Spring](examples/multnomah/Spring.json) | The same camera with green leaves and a stronger flow. This is a variation from the tour. |
| [Ice](examples/multnomah/Ice.json) | The winter scene, Closed Until the Thaw. Look for the narrow channel of running water. |
| [Between the falls](examples/multnomah/between-the-falls.json) | 8 shots, 68 seconds. Follow the upper plunge through the bowl, over the spillway and into the lower pool. The last two shots return in winter. |
| [Bridge and ledges](examples/multnomah/bridge-tour.json) | 13 shots, 82 seconds. Compare the empty ravine with three arch profiles and change the cover on the ledges. |
| [The footings](examples/multnomah/footings-tour.json) | 10 shots, 64 seconds. Compare the minimum and maximum bearing projection, then look down each approach. |

For a quick pass without importing anything, play **Crossing Multnomah Creek**. Its eight shots cover the seasons and the two drops. [Compare the renders and the source photographs](media/multnomah/README.md).

## Edit the crossing

Open **Explorer → World → Basalt gorge**. Set Footbridge to None for an uninterrupted view of the upper pool. Concrete arch restores the crossing. Change its rise, thickness and number of side arches. Use Footing projection to bring the stone supports forward or tuck them into the banks. Ledge plants and Ledge plant size control the growth on the rock. Use Growroom to thin shrubs or grass.

Any landscape can start from Open arch, High arch or Bare ravine. Choose Apply, then use LENS to frame the crossing. See the [scene settings and integration plan](MULTNOMAH-INTEGRATION.md) for the exact starting values and limits.

## Take a closer look

Open **Apps → Video → LENS**. The strip appears in the Basalt gorge region. A camera selection changes the framing, lens and focus while keeping the current water, vegetation, light and weather. Use Reset view to get the opening composition back. Each tour cue also works as a starting point for editing.

| Camera | What to look for | Reference |
| --- | --- | --- |
| Overlook | White water disappears behind the crossing before it fans out. | [Spring, Matt Ramich, USFS](https://commons.wikimedia.org/wiki/File:20190407_FS_CRGNSA_Multnomah_Falls_in_the_spring_sun_by_Forest_Service_Ranger_Matt_Ramich.jpg) |
| Both tiers | Trace the whole course from the high rim to the lower pool. | Between the falls, shot 1 |
| Upper fall | A thin thread meets the slabs and spreads. | [Upper fall in April](https://commons.wikimedia.org/wiki/File:Multnomah_Falls_upper_falls_2_-_April_2015.JPG) |
| Upper pool | Watch the foam spread over the impact ridge and drift around two shelves. | Between the falls, shot 3 |
| Spillway | Look downstream as the current gathers speed in the notch. | Between the falls, shot 5 |
| Benson Bridge | The little arches beneath the deck grow taller near each bank. | [Frontal elevation, USFS](https://commons.wikimedia.org/wiki/File:Upper_Footbridge_at_Multnomah_Falls-_Columbia_River_Gorge.jpg) |
| On the deck | The scored path passes between two rows of posts. | [Three 1994 views by Brian Grogan, HAER](https://www.loc.gov/resource/hhh.or0369.photos/?st=gallery) |
| Railing | Raised rings sit above the square bases. Runoff stains the slab edge. | [Oblique view, USFS](https://commons.wikimedia.org/wiki/File:Bridge_at_Multnomah_Falls,_Columbia_River_Gorge_National_Scenic_Area.jpg) |
| Wet stone | Ferns project from the rock where the moss thins. | [Basalt wall](https://commons.wikimedia.org/wiki/File:Basalt_Cliff_1781.jpg) |
| Lower pool | The short fall leaves the lip unevenly and spreads to the left. | [Plunge pool](https://commons.wikimedia.org/wiki/File:Plunge_Pool_(21123259259).jpg) |

The wide view starts with **Fluid → Vibrance** at 94%, **Apps → Local Forecast → Atmosphere** at 0.74× and **Apps → Darkroom → Contrast** at 1.05×. Use **Color → Materials** to adjust Vegetation, Pool & river and Waterfall separately. Look for gold against dark green on the banks and white threads above the blue-green pool. All ten LENS views preserve those choices. With the bridge removed, the seven landscape views remain.

For the spring view in the tour, set Autumn color to 6%, Drifting leaves to 0%, Flow rate to 13.5 m³/s and Mist density to 13%. For winter choose **Closed Until the Thaw**, open Icicle, and ease back the frozen fraction while keeping frost high. Compare the [March 2019 freeze photographed by Bart Kicklighter, USFS](https://commons.wikimedia.org/wiki/File:20190305_FS_CRGNSA_A_frozen_Multnomah_Falls_Bart_Kicklighter.jpg).

## Scale and evidence

The [USGS description](https://www.usgs.gov/media/images/multnomah-falls-0) separates a 542 ft upper fall, a 9 ft stretch of rapids and a 69 ft lower fall. Together they account for the familiar 620 ft (189 m). The model compresses the gorge in height and depth and makes the lower fall larger in the opening view. The 6.48-unit scene and its cameras are designed for this simulator.

The bridge in this study is the pedestrian crossing above the lower drop. The roadway at the lodge crosses a separate structure, the Multnomah Creek Bridge, HAER OR-36-H.

## Dimensions in the records

| Component | Original units | Metric | Basis |
| --- | --- | --- | --- |
| Overall length | approximately 52 ft | 15.85 m | HAER and USFS |
| Width of deck | 7 ft | 2.13 m | USFS |
| Parabolic barrel arch span | 45 ft | 13.72 m | HAER and USFS |
| Rail above walking surface | 3 ft 6 in | 1.067 m | HAER |
| Cylindrical baluster diameter | 5 in | 127 mm | HAER |

The [Historic American Engineering Record, OR-36-I, printed page 11](https://tile.loc.gov/storage-services/master/pnp/habshaer/or/or0300/or0369/data/or0369data.pdf#page=12) describes the rock anchors, reinforced concrete, arched openings above the spandrel columns and precast cylindrical shafts. The small raised rings near the ends of each shaft are called astragals. The [Forest Service bridge guide, figures 9 and 10](https://www.fs.usda.gov/t-d/pubs/pdfpubs/pdf00712854/pdf00712854pt02.pdf#page=7) supplies the deck width.

## How the photographs informed the rendering

One foot at the bridge corresponds to 1.16 / 52 scene units. The surrounding gorge is compressed for the simulation. The span runs between modeled anchor points, with a short extension buried in the bank on each side. Varying sightlines and vegetation obscure the arch ends. The opening visible from a camera therefore differs from the full structural span.

* In the [1994 HAER series](https://www.loc.gov/resource/hhh.or0369.photos/?st=gallery), compare the front view with the two above-deck views. Scored walking surface, low stone approach walls, rectangular plinths, paired rings, roof-shaped caps and three rail bays survive the change of angle.
* The [2015 Forest Service view](https://commons.wikimedia.org/wiki/File:Upper_Footbridge_at_Multnomah_Falls-_Columbia_River_Gorge.jpg) shows 16 central openings. From the 3840-pixel preview, take a 1490 × 510 pixel crop beginning at (1190, 710). Around its centre, the top of the rail, walking surface and lower edge of the arch appear at about rows 70, 296 and 425. The angle of view makes these projected distances approximate. The cutouts beside the crown widen towards the banks and a small stained outlet is visible under the centre.
* Compare the [1992 Forest Service oblique](https://commons.wikimedia.org/wiki/File:Bridge_at_Multnomah_Falls,_Columbia_River_Gorge_National_Scenic_Area.jpg) with the 1994 deck photograph. The fawn discoloration at the plinths and slab edge contrasts with the brighter, cooler arch face. The deck sample supplies a surface pattern. Bump relief and response to wetness are inferred in the shader.
* From below, look for a narrow bearing under each end of the arch. The bank is cut back below the walking surface. Staggered courses of stone flank the approach behind each end post. The control sets the projection of each modeled support relative to its default, leaving the deck length unchanged.
* Arch rise, ring thickness, drainage detail, cap depth, outer bay divisions, footing projection and retaining-wall geometry are visual fits. The photos do not establish survey dimensions for those details.

## Ground and canopy

The [western Gorge trail descriptions](https://www.oregonhikers.org/field_guide/Columbia_Gorge_Traverse_Hike) and the [upper Multnomah Creek forest](https://www.oregonhikers.org/field_guide/Larch_Mountain_Crater_Loop_Hike) give regional context. Compare the [fern fronds](https://commons.wikimedia.org/wiki/File:Deer_Fern_3640.jpg) with the [cedar bark](https://commons.wikimedia.org/wiki/File:Red_Cedar_3613.jpg) and [cliff vegetation](https://commons.wikimedia.org/wiki/File:Cliff_face_3649.jpg). The scene uses modeled Douglas-fir and bigleaf maple forms and a mix of ferns, shrubs and grasses. The tree positions and the trail beyond each end of the bridge are visual approximations.

The comparison links above are for study. The [photo materials record](MULTNOMAH-MATERIALS.md) identifies the seven public-domain and CC0 sources used to make the four tiles, their crop coordinates and the limits of the derived shading.

## Renderer and saved scenes

* The region owns its two rock walls, middle pool and near shore. The drawn surface and collision mesh share the carved approaches. Both the CPU and GPU read the same course tables. The water follows the lip, accelerates down the high wall, crosses the middle pool and leaves on a second trajectory. The banks limit how wide the sheet can spread at high flow.
* The atlas is requested with the gorge. The shader samples the material appropriate to the distance, surface direction, moss and spray. A selected cinematic geology map retains priority. The texture stream shares its existing binding and still-export barrier, with a smaller decode on the lowest budget.
* The original Multnomah Falls scene keeps its library position. Saved edits that depend on the earlier Cedar ravine defaults restore those defaults. Select Multnomah Falls afresh to start a new edit in the gorge. The winter scene is appended to the library.

## Draft release note

Follow Multnomah Creek through two falls and across Benson Bridge. The new gorge opens in autumn, freezes in Closed Until the Thaw, and has ten cameras in LENS. Try the Crossing Multnomah Creek tour, then open Encascada for the story of the crossing.
