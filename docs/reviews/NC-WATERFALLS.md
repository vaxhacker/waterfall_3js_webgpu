# North Carolina waterfalls in 27 stops

Start with the **wet shoulder at Sliding Rock**, then try to follow the water through **Linville**. At **Rainbow**, change the camera first and watch where the sunlight intersects the spray. Keep the land, sun and flow fixed while comparing angles. Haze, a long exposure or a flood can change the apparent width of a fall.

This is an art and simulation reference. The proposed tests below describe what a finished scene should do. A camera position is a virtual viewpoint. Some photographs show historical conditions or inaccessible ground.

## What to build and how to test it

| Priority | Reference | Design and acceptance check |
| --- | --- | --- |
| 1 | Sliding Rock | Vary run and relief independently in the shared rock profile. With an estimated 18 ft relief over 60 ft along the slab, start around 17.5° and compare the convex shoulder from the side. Check for dry stone as flow falls. |
| 2 | Linville and Soco | Give each reach its own direction, cross section and outlet. Track inflow, water in transit, storage and outflow. Feed a pulse through the upper basin and require a delayed response below. Target a volume residual under 1% over the trial. |
| 3 | Rainbow | Try the existing finite spray volume first. Compare the arc against illuminated mist from three angles. If the two drift apart, share the plume density and stop integration at the first opaque surface. |
| 4 | Dry, Moore Cove and Window | Model a ceiling, floor and wall around a void. Verify that a camera can pass behind the sheet, see through the opening and preserve the dry zone under the roof. |
| 5 | Juney Whank and High Falls | Place the bridge and rail in the same world coordinates as the rock. Use their silhouettes and occlusion to check camera scale. Keep them fixed through flow and season changes. |

The rock and lane models live in [rock-slide.ts](../../packages/waterfall-core/src/sim/rock-slide.ts) and [slide-flow.ts](../../packages/waterfall-core/src/sim/slide-flow.ts). Start a multi-reach prototype at [channel.ts](../../packages/waterfall-core/src/sim/channel.ts). Check the optical axis in [water-light.ts](../../packages/waterfall-core/src/sim/water-light.ts) against [rainbow.wgsl](../../packages/waterfall-core/src/gpu/rainbow.wgsl).

## Photograph credits

The 209 entries include 84 local previews, each linked to its Commons file page. The named photographer retains the indicated rights. Each Creative Commons preview remains under the linked license. The previews were scaled and encoded as WebP for this guide. The other 125 entries point to the publisher’s gallery, with the individual file identified for comparison. They have no bundled image. The photographs are reference material, separate from the application assets.

## 01 · Sliding Rock

**Looking Glass Creek · Pisgah** · The slide stays dark

At pool level, watch for the white seam at the foot. Now reverse the camera. From above, that same seam vanishes behind the convex shoulder and the pool opens out. The side views explain why most of the slab still looks like brown stone.

**Scene check**

Match the pool edge and rail from both ends on one surface. At low flow, dark dry islands should widen. Add people and their wakes only after the empty slope works.

| View | Photograph and credit |
| --- | --- |
| [![High reverse toward the pool and deck](../media/carolina-photos/sl14.webp)](https://commons.wikimedia.org/wiki/File:170730-fs-pisgah-cmr-987_23543769568_o_%2838863296410%29.jpg) | **High reverse toward the pool and deck**<br>[170730-fs-pisgah-cmr-987 23543769568 o (38863296410).jpg](https://commons.wikimedia.org/wiki/File:170730-fs-pisgah-cmr-987_23543769568_o_%2838863296410%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |
| [![Upper overlook toward the crowded pool](../media/carolina-photos/nc136.webp)](https://commons.wikimedia.org/wiki/File:Weekday_afternoon_at_Sliding_Rock.jpg) | **Upper overlook toward the crowded pool**<br>[Weekday afternoon at Sliding Rock.jpg](https://commons.wikimedia.org/wiki/File:Weekday_afternoon_at_Sliding_Rock.jpg)<br>US Forest Service - Southern Region · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| [![Broad face beside the queue rail](../media/carolina-photos/nc102.webp)](https://commons.wikimedia.org/wiki/File:Sliding_Rock.JPG) | **Broad face beside the queue rail**<br>[Sliding Rock.JPG](https://commons.wikimedia.org/wiki/File:Sliding_Rock.JPG)<br>Lincolnh · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Side profile where the slab rolls away](../media/carolina-photos/sl08.webp)](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-1235_23641697558_o_%2825802740827%29.jpg) | **Side profile where the slab rolls away**<br>[170729-fs-pisgah-lsc-1235 23641697558 o (25802740827).jpg](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-1235_23641697558_o_%2825802740827%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |
| [![Low side view along the film](../media/carolina-photos/sl01.webp)](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-0951_36784319484_o_%2840631883572%29.jpg) | **Low side view along the film**<br>[170729-fs-pisgah-lsc-0951 36784319484 o (40631883572).jpg](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-0951_36784319484_o_%2840631883572%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |
| [![Looking down the last chute](../media/carolina-photos/sl10.webp)](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-1646_37494064221_o_%2826802320238%29.jpg) | **Looking down the last chute**<br>[170729-fs-pisgah-lsc-1646 37494064221 o (26802320238).jpg](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-1646_37494064221_o_%2826802320238%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |
| [![Impact close to the waterline](../media/carolina-photos/sl00.webp)](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-0859_37446266516_o_%2826802334378%29.jpg) | **Impact close to the waterline**<br>[170729-fs-pisgah-lsc-0859 37446266516 o (26802334378).jpg](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-0859_37446266516_o_%2826802334378%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |
| [![Thin film lit from behind](../media/carolina-photos/sl06.webp)](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-1111_37446252146_o_%2826802323678%29.jpg) | **Thin film lit from behind**<br>[170729-fs-pisgah-lsc-1111 37446252146 o (26802323678).jpg](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-1111_37446252146_o_%2826802323678%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |
| [![Head of the slide and entry markers](../media/carolina-photos/sl11.webp)](https://commons.wikimedia.org/wiki/File:170730-fs-pisgah-cmr-1283_37348517756_o_%2840631824122%29.jpg) | **Head of the slide and entry markers**<br>[170730-fs-pisgah-cmr-1283 37348517756 o (40631824122).jpg](https://commons.wikimedia.org/wiki/File:170730-fs-pisgah-cmr-1283_37348517756_o_%2840631824122%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |

**Other angles at the source**

- [Empty slope across the foaming seam](https://hikingwnc.com/sliding-rock/) · Chris / HikingWNC · DSC_5138.JPG
- [Summer shade and narrow bright channels](https://hikingwnc.com/sliding-rock/) · Chris / HikingWNC · DSC_3005.JPG
- [Crowd and handrail for scale](https://www.romanticasheville.com/sliding_rock_north_carolina.htm) · RomanticAsheville.com / RA Media · Sliding Rock NC
- [Oblique across the lip of the pool](https://www.romanticasheville.com/sliding_rock_north_carolina.htm) · RomanticAsheville.com / RA Media · Sliding Rock NC
- [Lower bank across the full run](https://www.romanticasheville.com/sliding_rock_north_carolina.htm) · RomanticAsheville.com / RA Media · Sliding Rock NC

Background and location · [National Park Service](https://www.nps.gov/places/sliding-rock.htm) · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/sliding-rock-falls) · [Chris / HikingWNC](https://hikingwnc.com/sliding-rock/) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/sliding_rock_north_carolina.htm)

## 02 · Linville Falls

**Linville River · Blue Ridge Parkway** · The missing middle

Start at the broad upper pool. Turn downstream and the river fits into a crack. It takes a view across the gorge to put that crack and the lower plunge in the same picture. Look back from the basin and the two upper falls disappear again.

**Scene check**

From the upper pond, hear the lower impact without seeing it. At Chimney View see both levels. At basin level the upstream lip must disappear. A pulse arrives downstairs only after the upper pool responds.

| View | Photograph and credit |
| --- | --- |
| [![Across the gorge with both levels in view](../media/carolina-photos/li01.webp)](https://commons.wikimedia.org/wiki/File:Linville_Falls_%282021%29.jpg) | **Across the gorge with both levels in view**<br>[Linville Falls (2021).jpg](https://commons.wikimedia.org/wiki/File:Linville_Falls_%282021%29.jpg)<br>P. Hughes · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Driftwood caught at the upper shelf](../media/carolina-photos/li02.webp)](https://commons.wikimedia.org/wiki/File:Linville_Falls_2.jpg) | **Driftwood caught at the upper shelf**<br>[Linville Falls 2.jpg](https://commons.wikimedia.org/wiki/File:Linville_Falls_2.jpg)<br>Patrick Reynolds · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Plunge Basin Overlook from the east](../media/carolina-photos/li08.webp)](https://commons.wikimedia.org/wiki/File:Linville_Falls-27527-2.jpg) | **Plunge Basin Overlook from the east**<br>[Linville Falls-27527-2.jpg](https://commons.wikimedia.org/wiki/File:Linville_Falls-27527-2.jpg)<br>Ken Thomas · Public domain |
| [![Looking back upriver from the boulders](../media/carolina-photos/li09.webp)](https://commons.wikimedia.org/wiki/File:Linville_Falls-27527-3.jpg) | **Looking back upriver from the boulders**<br>[Linville Falls-27527-3.jpg](https://commons.wikimedia.org/wiki/File:Linville_Falls-27527-3.jpg)<br>Ken Thomas · Public domain |
| [![Low portrait of the jet against the wall](../media/carolina-photos/li10.webp)](https://commons.wikimedia.org/wiki/File:Linville_Falls-27527-4.jpg) | **Low portrait of the jet against the wall**<br>[Linville Falls-27527-4.jpg](https://commons.wikimedia.org/wiki/File:Linville_Falls-27527-4.jpg)<br>Ken Thomas · Public domain |
| [![Sunlit water emerging from deep shadow](../media/carolina-photos/li12.webp)](https://commons.wikimedia.org/wiki/File:Linville_Falls.jpg) | **Sunlit water emerging from deep shadow**<br>[Linville Falls.jpg](https://commons.wikimedia.org/wiki/File:Linville_Falls.jpg)<br>5minutes at English Wikipedia · [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5) |
| [![Distant gorge in evening light](../media/carolina-photos/li15.webp)](https://commons.wikimedia.org/wiki/File:LinvilleSunsetFall.jpg) | **Distant gorge in evening light**<br>[LinvilleSunsetFall.jpg](https://commons.wikimedia.org/wiki/File:LinvilleSunsetFall.jpg)<br>Hemant bhor · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Stitched 200° panorama for context only](../media/carolina-photos/li03.webp)](https://commons.wikimedia.org/wiki/File:Linville_Falls_Pano-27527.jpg) | **Stitched 200° panorama for context only**<br>[Linville Falls Pano-27527.jpg](https://commons.wikimedia.org/wiki/File:Linville_Falls_Pano-27527.jpg)<br>Ken Thomas · Public domain |

**Other angles at the source**

- [Upper pool and split lip across a rock shelf](https://be-roberts.com/nc13/linv.htm) · B. E. Roberts · Upper_Linville_Falls
- [Water-level view between the two upper entries](https://hikingwnc.com/202-linville-falls/) · Chris / HikingWNC · DSC_0498
- [Looking into the turn under the block](https://hikingwnc.com/202-linville-falls/) · Chris / HikingWNC · DSC_0507
- [Close view down the middle slot](https://be-roberts.com/nc13/linv.htm) · B. E. Roberts · Middle_Falls_Gorge
- [Chimney View and the lower outlet](https://be-roberts.com/nc13/linv.htm) · B. E. Roberts · Linville_Falls
- [Erwins View with the full forest scale](https://hikingwnc.com/202-linville-falls/) · Chris / HikingWNC · DSC_0518

Background and location · [NPS viewpoints and lower plunge](https://www.nps.gov/blri/planyourvisit/linville-falls-trails.htm) · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/linville-falls) · [B. E. Roberts](https://be-roberts.com/nc13/linv.htm) · [Chris / HikingWNC](https://hikingwnc.com/202-linville-falls/)

## 03 · Rainbow Falls

**Horsepasture River · near Gorges State Park** · What the mist reveals

Look past the bright arc to the rail. The bow crosses the air over the viewing area as well as the water. The lower shots show the river peeling away from a dark, inclined wall in separate curtains. The flood pair changes the entire silhouette.

**Scene check**

Keep flow steady and move until the arc misses the spray. Then shade the droplets. In each case the color should disappear while the mist remains. In a flood, let spray cross the lower viewpoint. Keep the arc in front of or behind the rail according to depth.

The two Commons photographs record the 2004 flood. Use the other sources for ordinary flow and the much smaller area of spray.

| View | Photograph and credit |
| --- | --- |
| [![Flood front during the 2004 Frances event](../media/carolina-photos/ra02.webp)](https://commons.wikimedia.org/wiki/File:Horsepasture_river_flood_front.jpg) | **Flood front during the 2004 Frances event**<br>[Horsepasture river flood front.jpg](https://commons.wikimedia.org/wiki/File:Horsepasture_river_flood_front.jpg)<br>Wncoutdoors · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Flood crest from above in the same event](../media/carolina-photos/ra03.webp)](https://commons.wikimedia.org/wiki/File:Horsepasture_river_flood_top.jpg) | **Flood crest from above in the same event**<br>[Horsepasture river flood top.jpg](https://commons.wikimedia.org/wiki/File:Horsepasture_river_flood_top.jpg)<br>Wncoutdoors · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |

**Other angles at the source**

- [A winter bow reaches across the overlook](https://www.romanticasheville.com/rainbow_falls.htm) · RomanticAsheville.com / RA Media · Rainbow Falls NC
- [Full elevation with the bare wall on the left](https://legacy.ncwaterfalls.com/horse1.htm) · Rich Stevenson / NCWaterfalls.com · horse
- [Looking up alongside the stream in autumn](https://legacy.ncwaterfalls.com/horse1.htm) · Rich Stevenson / NCWaterfalls.com · horse
- [From the brink down the valley](https://legacy.ncwaterfalls.com/horse1.htm) · Rich Stevenson / NCWaterfalls.com · horse
- [Pool-side view of the steps in the face](https://www.romanticasheville.com/rainbow_falls.htm) · RomanticAsheville.com / RA Media · Rainbow Falls, NC
- [A second bow just over the deck](https://hikingwnc.com/022-rainbow-falls-gorges/) · Chris / HikingWNC · DSC_10055.JPG
- [Low spray band against foreground rocks](https://legacy.ncwaterfalls.com/horse1.htm) · Rich Stevenson / NCWaterfalls.com · horse
- [First opening between trees](https://hikingwnc.com/022-rainbow-falls-gorges/) · Chris / HikingWNC · IMG_1619.JPG
- [High water seen through a trunk fork](https://hikingwnc.com/022-rainbow-falls-gorges/) · Chris / HikingWNC · IMG_1622.JPG
- [Lower platform and the flaring jet](https://hikingwnc.com/022-rainbow-falls-gorges/) · Chris / HikingWNC · IMG_1627.JPG
- [Looking across the falling sheet from below](https://hikingwnc.com/022-rainbow-falls-gorges/) · Chris / HikingWNC · IMG_1636.JPG

Background and location · [Federal river profile](https://www.fws.gov/rivers/river/horsepasture) · [Optics · University of Arizona](https://webs.optics.arizona.edu/gsmith/Rainbow.html) · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/rainbow-falls-horsepasture-river) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/rainbow_falls.htm) · [Rich Stevenson / NCWaterfalls.com](https://legacy.ncwaterfalls.com/horse1.htm) · [Chris / HikingWNC](https://hikingwnc.com/022-rainbow-falls-gorges/)

## 04 · Looking Glass Falls

**Looking Glass Creek · Pisgah** · A curtain with room around it

Back up until the creek fills the lower half of the view. The block of white water is small against the bank, and the autumn leaves draw a line straight toward it. Now move to the side to see how far the curtain projects from its wall.

**Scene check**

Use the upper view to place the lip. From across the pool preserve a sliver of darkness behind it. Downstream, keep the reflection broken by the same small riffles.

| View | Photograph and credit |
| --- | --- |
| [![Looking upstream over the shallow runout](../media/carolina-photos/lg10.webp)](https://commons.wikimedia.org/wiki/File:Looking_Glass_Falls_-_Flickr_-_fmerenda.jpg) | **Looking upstream over the shallow runout**<br>[Looking Glass Falls - Flickr - fmerenda.jpg](https://commons.wikimedia.org/wiki/File:Looking_Glass_Falls_-_Flickr_-_fmerenda.jpg)<br>Frank Merenda from Asheville, NC, USA · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| [![Opposite the pool and overhanging shelf](../media/carolina-photos/lg30.webp)](https://commons.wikimedia.org/wiki/File:Looking_Glass_Falls_in_Autumn.jpg) | **Opposite the pool and overhanging shelf**<br>[Looking Glass Falls in Autumn.jpg](https://commons.wikimedia.org/wiki/File:Looking_Glass_Falls_in_Autumn.jpg)<br>LTreadwell · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![High side view through haze](../media/carolina-photos/lg12.webp)](https://commons.wikimedia.org/wiki/File:Looking_Glass_Falls_-_North_Carolina_-_14588882559.jpg) | **High side view through haze**<br>[Looking Glass Falls - North Carolina - 14588882559.jpg](https://commons.wikimedia.org/wiki/File:Looking_Glass_Falls_-_North_Carolina_-_14588882559.jpg)<br>Dougtone · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| [![Facing the impact with swimmers for scale](../media/carolina-photos/lg02.webp)](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-0662_37494083611_o_%2840631884742%29.jpg) | **Facing the impact with swimmers for scale**<br>[170729-fs-pisgah-lsc-0662 37494083611 o (40631884742).jpg](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-0662_37494083611_o_%2840631884742%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |
| [![Close view of the ragged sheet edge](../media/carolina-photos/lg00.webp)](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-0622_37494086231_o_%2826802337318%29.jpg) | **Close view of the ragged sheet edge**<br>[170729-fs-pisgah-lsc-0622 37494086231 o (26802337318).jpg](https://commons.wikimedia.org/wiki/File:170729-fs-pisgah-lsc-0622_37494086231_o_%2826802337318%29.jpg)<br>Cecilio Ricardo / USDA Forest Service · Public domain |
| [![Floodwater and a widened white base](../media/carolina-photos/lg28.webp)](https://commons.wikimedia.org/wiki/File:Looking_glass_falls_flood.jpg) | **Floodwater and a widened white base**<br>[Looking glass falls flood.jpg](https://commons.wikimedia.org/wiki/File:Looking_glass_falls_flood.jpg)<br>Wncoutdoors · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Leaf color around the recessed wall](../media/carolina-photos/lg36.webp)](https://commons.wikimedia.org/wiki/File:Pisgah_National_Forest_%288143243807%29.jpg) | **Leaf color around the recessed wall**<br>[Pisgah National Forest (8143243807).jpg](https://commons.wikimedia.org/wiki/File:Pisgah_National_Forest_%288143243807%29.jpg)<br>Jeff Gunn from Atlanta, USA · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| [![Distant bank with fog over the rim](../media/carolina-photos/lg22.webp)](https://commons.wikimedia.org/wiki/File:Looking_Glass_Falls_-_North_Carolina_-_14775197402.jpg) | **Distant bank with fog over the rim**<br>[Looking Glass Falls - North Carolina - 14775197402.jpg](https://commons.wikimedia.org/wiki/File:Looking_Glass_Falls_-_North_Carolina_-_14775197402.jpg)<br>Dougtone · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |

**Other angles at the source**

- [Ice on the side wall beside the pool](https://hikingwnc.com/008-looking-glass-falls/) · Chris / HikingWNC · DSC_10297

Background and location · [National Park Service](https://www.nps.gov/places/looking-glass-falls.htm) · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/looking-glass-falls) · [Chris / HikingWNC](https://hikingwnc.com/008-looking-glass-falls/)

## 05 · Moore Cove Falls

**Moore Cove · Pisgah** · An almost empty veil

Look up through the droplets. The arch of dark rock overhead gives this trickle its scale. From the front the layered wall and the damp patch below take up more space than the falling water.

**Scene check**

The rear camera sees tree canopy between drops. In shade the water should almost vanish against bright leaves and brighten against the dark back wall.

| View | Photograph and credit |
| --- | --- |
| [![Whole alcove and horizontal layers](../media/carolina-photos/mo01.webp)](https://commons.wikimedia.org/wiki/File:Moore_Cove_Falls_-_panoramio.jpg) | **Whole alcove and horizontal layers**<br>[Moore Cove Falls - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Moore_Cove_Falls_-_panoramio.jpg)<br>Will Thomas · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Reverse from under the roof](../media/carolina-photos/mo00.webp)](https://commons.wikimedia.org/wiki/File:Inside_of_Moore_Cove_Falls.jpg) | **Reverse from under the roof**<br>[Inside of Moore Cove Falls.jpg](https://commons.wikimedia.org/wiki/File:Inside_of_Moore_Cove_Falls.jpg)<br>Urban Versis 32 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Oblique with tree at the edge of the fall](../media/carolina-photos/mo02.webp)](https://commons.wikimedia.org/wiki/File:Moore_cove_falls_hemlock.jpg) | **Oblique with tree at the edge of the fall**<br>[Moore cove falls hemlock.jpg](https://commons.wikimedia.org/wiki/File:Moore_cove_falls_hemlock.jpg)<br>Wncoutdoors · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Upward view of the projecting lip](../media/carolina-photos/mo06.webp)](https://commons.wikimedia.org/wiki/File:Moore_Cove_top_section.jpg) | **Upward view of the projecting lip**<br>[Moore Cove top section.jpg](https://commons.wikimedia.org/wiki/File:Moore_Cove_top_section.jpg)<br>Gary Stevens from Asheville NC · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| [![Spray colors in backlight](../media/carolina-photos/mo05.webp)](https://commons.wikimedia.org/wiki/File:Moore_Cove_Rainbow.jpg) | **Spray colors in backlight**<br>[Moore Cove Rainbow.jpg](https://commons.wikimedia.org/wiki/File:Moore_Cove_Rainbow.jpg)<br>Gary Stevens from Asheville NC · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| [![Through the trunks toward the hollow](../media/carolina-photos/mo08.webp)](https://commons.wikimedia.org/wiki/File:Pisgah_National_Forest_-_Moore_Cove_Falls_01.jpg) | **Through the trunks toward the hollow**<br>[Pisgah National Forest - Moore Cove Falls 01.jpg](https://commons.wikimedia.org/wiki/File:Pisgah_National_Forest_-_Moore_Cove_Falls_01.jpg)<br>P. Hughes · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Light droplets over the splash rocks](../media/carolina-photos/mo09.webp)](https://commons.wikimedia.org/wiki/File:Pisgah_National_Forest_-_Moore_Cove_Falls_02.jpg) | **Light droplets over the splash rocks**<br>[Pisgah National Forest - Moore Cove Falls 02.jpg](https://commons.wikimedia.org/wiki/File:Pisgah_National_Forest_-_Moore_Cove_Falls_02.jpg)<br>P. Hughes · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

**Other angles at the source**

- [Bright winter floor and frozen splashes](https://hikingwnc.com/009-moore-cove-falls/) · Chris / HikingWNC · DSC_10322.JPG

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/moore-cove-falls) · [Chris / HikingWNC](https://hikingwnc.com/009-moore-cove-falls/)

## 06 · Courthouse Falls

**Courthouse Creek · Pisgah** · A narrow notch and a deep pool

The upper channel is barely visible. The bright streak leans out of a dark recess, then lands in a surprisingly large green pool. Use the diagonals of the enclosing rock to locate it.

**Scene check**

In the wide shot the dark pool should dominate. Shift sideways and reveal the recess next to the water. Change clarity and keep the same shoreline.

| View | Photograph and credit |
| --- | --- |
| [![Across the fallen wood and stones](../media/carolina-photos/nc48.webp)](https://commons.wikimedia.org/wiki/File:Courthouse_Falls.jpg) | **Across the fallen wood and stones**<br>[Courthouse Falls.jpg](https://commons.wikimedia.org/wiki/File:Courthouse_Falls.jpg)<br>Kadoka1 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |

**Other angles at the source**

- [Green basin and narrow opening](https://www.romanticasheville.com/courthouse_falls.htm) · RomanticAsheville.com / RA Media · Courthouse Falls NC
- [Tight view on the leaning chute](https://hikingwnc.com/074-courthouse-falls/) · Chris / HikingWNC · DSC_14157
- [Turbid water after rain](https://hikingwnc.com/074-courthouse-falls/) · Chris / HikingWNC · DSC_11315A.jpg
- [Looking over the entire pool](https://hikingwnc.com/074-courthouse-falls/) · Chris / HikingWNC · DSC_1629.JPG
- [Deep shade under the banks](https://hikingwnc.com/074-courthouse-falls/) · Chris / HikingWNC · DSC_1626.JPG
- [Along the rocky shoreline](https://www.romanticasheville.com/courthouse_falls.htm) · RomanticAsheville.com / RA Media · Courthouse Falls

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/courthouse-falls) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/courthouse_falls.htm) · [Chris / HikingWNC](https://hikingwnc.com/074-courthouse-falls/)

## 07 · Second Falls

**Yellowstone Prong · Graveyard Fields** · Rock shelves in open daylight

The long view puts a pale ledge between the upper river and an apron of boulders. At the pool the water spreads over rounded rock and leaves small sheltered pockets. The same dry seam runs almost all the way across.

**Scene check**

From the downstream camera, the boulders mask the bottom of the falls. At water level, keep the small lip and pool clearly separate.

| View | Photograph and credit |
| --- | --- |
| [![Facing the slope from below](../media/carolina-photos/gf07.webp)](https://commons.wikimedia.org/wiki/File:Second_Falls_at_Graveyard_Fields.jpg) | **Facing the slope from below**<br>[Second Falls at Graveyard Fields.jpg](https://commons.wikimedia.org/wiki/File:Second_Falls_at_Graveyard_Fields.jpg)<br>Patrick Reynolds · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

**Other angles at the source**

- [Lower approach over the boulders](https://hikingwnc.com/041-second-falls/) · Chris / HikingWNC · DSC_9984.JPG
- [Across the catch pool in winter light](https://hikingwnc.com/041-second-falls/) · Chris / HikingWNC · DSC_9889.JPG
- [Lower face with person for scale](https://www.romanticasheville.com/graveyard.htm) · RomanticAsheville.com / RA Media · Second Falls, Graveyard Fields
- [Tight on the horizontal shelves](https://hikingwnc.com/041-second-falls/) · Chris / HikingWNC · DSC_3055.JPG
- [Overhanging edge beside the shallow apron](https://www.romanticasheville.com/graveyard.htm) · RomanticAsheville.com / RA Media · Second Falls Graveyard Fields

Background and location · [National Park Service](https://www.nps.gov/places/second-falls.htm) · [Chris / HikingWNC](https://hikingwnc.com/041-second-falls/) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/graveyard.htm)

## 08 · Bridal Veil Falls

**Little River · DuPont** · Two short falls and a long slide

The first Little River stop has a small roof at the top, a long stretch of wet granite and another interruption near the foot. The potholes in front are a useful scale clue. This is the DuPont falls, distinct from its namesake near Highlands.

**Scene check**

In reverse, daylight is visible beneath the upper lip. From far below that gap nearly disappears and the long slope becomes the subject.

| View | Photograph and credit |
| --- | --- |
| [![Potholes in the granite foreground](../media/carolina-photos/bv02.webp)](https://commons.wikimedia.org/wiki/File:Bridal_veil_falls_holes.jpg) | **Potholes in the granite foreground**<br>[Bridal veil falls holes.jpg](https://commons.wikimedia.org/wiki/File:Bridal_veil_falls_holes.jpg)<br>Wncoutdoors · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![From behind the upper fall](../media/carolina-photos/bv00.webp)](https://commons.wikimedia.org/wiki/File:Behind_bridal_veil_falls.jpg) | **From behind the upper fall**<br>[Behind bridal veil falls.jpg](https://commons.wikimedia.org/wiki/File:Behind_bridal_veil_falls.jpg)<br>Wncoutdoors · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Lip beyond the flat stone apron](../media/carolina-photos/bv01.webp)](https://commons.wikimedia.org/wiki/File:Bridal_Veil_Falls_DuPont_State_Forest.jpg) | **Lip beyond the flat stone apron**<br>[Bridal Veil Falls DuPont State Forest.jpg](https://commons.wikimedia.org/wiki/File:Bridal_Veil_Falls_DuPont_State_Forest.jpg)<br>Michael Sprague from Candler, North Carolina · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |

**Other angles at the source**

- [Through the trees toward the full slide](https://hikingwnc.com/015-bridalveil-falls-dupont/) · Chris / HikingWNC · DSC_5279.JPG
- [Across the upper slab](https://hikingwnc.com/015-bridalveil-falls-dupont/) · Chris / HikingWNC · DSC_5293.JPG
- [Short first curtain from the front](https://hikingwnc.com/015-bridalveil-falls-dupont/) · Chris / HikingWNC · DSC_5303.JPG
- [Side view into the upper recess](https://hikingwnc.com/015-bridalveil-falls-dupont/) · Chris / HikingWNC · DSC_5313.JPG

Background and location · [Friends of DuPont Forest](https://www.dupontforest.com/explore/bridal-veil-falls/) · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/bridal-veil-falls) · [Chris / HikingWNC](https://hikingwnc.com/015-bridalveil-falls-dupont/)

## 09 · High Falls

**Little River · DuPont** · Follow the dry wedge

From the overlook, find the covered bridge at the tree line. Track the dark rock below it that divides a broad white slope. Close in on the foot and the right branch breaks into several short falls.

**Scene check**

From the bridge, look over the crest. From the opposite bank, the same span belongs above the divided face. At lower discharge the dark wedge grows without moving.

| View | Photograph and credit |
| --- | --- |
| [![Front view of the dry center](../media/carolina-photos/hi00.webp)](https://commons.wikimedia.org/wiki/File:Dupont_Forest_High_Falls.jpg) | **Front view of the dry center**<br>[Dupont Forest High Falls.jpg](https://commons.wikimedia.org/wiki/File:Dupont_Forest_High_Falls.jpg)<br>Seth Taylor · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Lower shelves and the splash line](../media/carolina-photos/hi02.webp)](https://commons.wikimedia.org/wiki/File:High_Falls_Dupont_3.jpg) | **Lower shelves and the splash line**<br>[High Falls Dupont 3.jpg](https://commons.wikimedia.org/wiki/File:High_Falls_Dupont_3.jpg)<br>Seth Taylor · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Steep view from below](../media/carolina-photos/hi03.webp)](https://commons.wikimedia.org/wiki/File:High_Falls_Dupont_Park.jpg) | **Steep view from below**<br>[High Falls Dupont Park.jpg](https://commons.wikimedia.org/wiki/File:High_Falls_Dupont_Park.jpg)<br>Seth Taylor · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Wider view across green banks](../media/carolina-photos/hi04.webp)](https://commons.wikimedia.org/wiki/File:High_Falls_Dupont_State_Forest.jpg) | **Wider view across green banks**<br>[High Falls Dupont State Forest.jpg](https://commons.wikimedia.org/wiki/File:High_Falls_Dupont_State_Forest.jpg)<br>Seth Taylor · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

**Other angles at the source**

- [Autumn overlook and divided face](https://hikingwnc.com/002-high-falls-dupont-forest/) · Chris / HikingWNC · High Falls from the overlook - October 2015
- [Covered span through the trunks](https://hikingwnc.com/002-high-falls-dupont-forest/) · Chris / HikingWNC · High Falls from below the overlook - October 2012
- [Downstream view from the bridge](https://hikingwnc.com/002-high-falls-dupont-forest/) · Chris / HikingWNC · High Falls from the Covered Bridge - July 2015

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/high-falls-little-river) · [Chris / HikingWNC](https://hikingwnc.com/002-high-falls-dupont-forest/)

## 10 · Triple Falls

**Little River · DuPont** · Three separate landings

In the overlook view the top drop sits well behind the bottom one. Down on the middle shelf the upper and lower portions can slip out of sight. Count the places where water slows down before leaving the next lip.

**Scene check**

The wide view should include three separated bursts of white. The middle view should show nearby water crossing a broad shelf while a drop is hidden behind its edge.

| View | Photograph and credit |
| --- | --- |
| [![Lower tier through autumn leaves](../media/carolina-photos/nc111.webp)](https://commons.wikimedia.org/wiki/File:Triple_Falls_DuPont_State_Forest.jpg) | **Lower tier through autumn leaves**<br>[Triple Falls DuPont State Forest.jpg](https://commons.wikimedia.org/wiki/File:Triple_Falls_DuPont_State_Forest.jpg)<br>Gary Stevens from Asheville NC · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| [![All three levels in mist](../media/carolina-photos/nc113.webp)](https://commons.wikimedia.org/wiki/File:Triple_Falls%2C_North_Carolina_%288-11-2006%29.jpg) | **All three levels in mist**<br>[Triple Falls, North Carolina (8-11-2006).jpg](https://commons.wikimedia.org/wiki/File:Triple_Falls%2C_North_Carolina_%288-11-2006%29.jpg)<br>5minutes at English Wikipedia · [CC BY 2.5](https://creativecommons.org/licenses/by/2.5) |

**Other angles at the source**

- [Autumn from the overlook](https://hikingwnc.com/the-waterfall-list/001-triple-falls-dupont-forest/) · Chris / HikingWNC · dsc_5349.jpg
- [Downstream overlook looking up the run](https://hikingwnc.com/the-waterfall-list/001-triple-falls-dupont-forest/) · Chris / HikingWNC · Triple Falls from Downstream Overlook - October 2012
- [Low across a shelf toward a higher tier](https://hikingwnc.com/the-waterfall-list/001-triple-falls-dupont-forest/) · Chris / HikingWNC · Triple Falls - October 2012
- [Across the river facing the lower ledge](https://www.dupontforest.com/explore/triple-falls/) · Friends of DuPont Forest · triple-falls-trail-4.jpg
- [Across the broad shelf with people for scale](https://www.dupontforest.com/explore/triple-falls/) · Friends of DuPont Forest · triple-falls-trail-1.jpg
- [Low into the sun across the exposed stone](https://www.dupontforest.com/explore/triple-falls/) · Friends of DuPont Forest · triple-falls-trail-2.jpg

Background and location · [Friends of DuPont Forest](https://www.dupontforest.com/explore/triple-falls/) · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/triple-falls) · [Chris / HikingWNC](https://hikingwnc.com/the-waterfall-list/001-triple-falls-dupont-forest/)

## 11 · Hooker Falls

**Little River · DuPont** · The shortest horizon

The last Little River scene nearly erases the vertical dimension. A dark, slow pool occupies most of the frame. From the side, the white line resolves into a ledge with a separate gap at one end.

**Scene check**

Keep a long reflection from the far view. At the side camera avoid a tall wall of foam. A slight rise in pool level should noticeably shorten the drop.

| View | Photograph and credit |
| --- | --- |
| [![Across open water in autumn](../media/carolina-photos/ho02.webp)](https://commons.wikimedia.org/wiki/File:Hooker_Falls_DuPont_State_Forest_NC.jpg) | **Across open water in autumn**<br>[Hooker Falls DuPont State Forest NC.jpg](https://commons.wikimedia.org/wiki/File:Hooker_Falls_DuPont_State_Forest_NC.jpg)<br>Gary Stevens from Asheville NC · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| [![Looking along the crest](../media/carolina-photos/ho01.webp)](https://commons.wikimedia.org/wiki/File:Hooker_Falls_-_DuPont_State_Forest_-_panoramio.jpg) | **Looking along the crest**<br>[Hooker Falls - DuPont State Forest - panoramio.jpg](https://commons.wikimedia.org/wiki/File:Hooker_Falls_-_DuPont_State_Forest_-_panoramio.jpg)<br>Will Thomas · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Broad face and short side channel](../media/carolina-photos/ho00.webp)](https://commons.wikimedia.org/wiki/File:DuPont_State_Forest_-_Hooker_Falls.jpg) | **Broad face and short side channel**<br>[DuPont State Forest - Hooker Falls.jpg](https://commons.wikimedia.org/wiki/File:DuPont_State_Forest_-_Hooker_Falls.jpg)<br>P. Hughes · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

**Other angles at the source**

- [Overhead view with the shelf exposed](https://hikingwnc.com/003-hooker-falls-dupont-forest/) · Chris / HikingWNC · Hooker Falls from overlook - October 2013
- [Side view through red leaves](https://hikingwnc.com/003-hooker-falls-dupont-forest/) · Chris / HikingWNC · Hooker Falls from the side - October 2012
- [Opposite shore at water level](https://hikingwnc.com/003-hooker-falls-dupont-forest/) · Chris / HikingWNC · Hooker Falls from the clearing - October 2013

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/hooker-falls) · [Chris / HikingWNC](https://hikingwnc.com/003-hooker-falls-dupont-forest/)

## 12 · Turtleback Falls

**Horsepasture River · above Rainbow** · Where the sheet lets go

Just upstream of Rainbow Falls, a polished dome makes the water curl over like a brim. The downstream view compresses the dome into a short bright ledge. From the side you can see how far the water travels on rock before it leaves it.

**Scene check**

From the side, check for a thin air gap only after the turn. At the upper camera the sheet must still touch the crown. The far camera should see the same boulder interrupting the foot.

| View | Photograph and credit |
| --- | --- |
| [![Front detail of the short curtain](../media/carolina-photos/tu01.webp)](https://commons.wikimedia.org/wiki/File:Turtleback_falls_above_rainbow_nc.jpg) | **Front detail of the short curtain**<br>[Turtleback falls above rainbow nc.jpg](https://commons.wikimedia.org/wiki/File:Turtleback_falls_above_rainbow_nc.jpg)<br>Wncoutdoors · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |

**Other angles at the source**

- [Across the pool toward the shell](https://hikingwnc.com/023-turtleback-falls/) · Chris / HikingWNC · DSC_5571.JPG
- [Looking over the slick upper lip](https://hikingwnc.com/023-turtleback-falls/) · Chris / HikingWNC · IMG_1644.JPG
- [Low side with the boulder in silhouette](https://hikingwnc.com/023-turtleback-falls/) · Chris / HikingWNC · DSC_10087.JPG
- [Lower channel with fallen timber](https://hikingwnc.com/023-turtleback-falls/) · Chris / HikingWNC · DSC_5575.JPG
- [Looking upstream through a sunlit opening](https://hikingwnc.com/023-turtleback-falls/) · Chris / HikingWNC · DSC_10081.JPG
- [Connecting reach seen from the Rainbow end](https://hikingwnc.com/023-turtleback-falls/) · Chris / HikingWNC · IMG_1640.JPG

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/turtleback-falls) · [Chris / HikingWNC](https://hikingwnc.com/023-turtleback-falls/)

## 13 · Upper Whitewater Falls

**Whitewater River · Nantahala** · A river drawn in switchbacks

Back away until the whole opening is visible. At low water a pale connecting shelf links two larger falls. Follow it across the frame before looking at the enormous lower drop. The smaller bow photograph is a useful check against Rainbow.

**Scene check**

In haze the upper and lower drops should remain separated. From a tighter camera the white thread across the ledge must feed the lower fan. Only the sunlit spray can carry a bow.

| View | Photograph and credit |
| --- | --- |
| [![Wide opening across the gorge](../media/carolina-photos/ww01.webp)](https://commons.wikimedia.org/wiki/File:North_Carolina_-_Upper_Whitewater_Falls_01.jpg) | **Wide opening across the gorge**<br>[North Carolina - Upper Whitewater Falls 01.jpg](https://commons.wikimedia.org/wiki/File:North_Carolina_-_Upper_Whitewater_Falls_01.jpg)<br>P. Hughes · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Vertical study of the full sequence](../media/carolina-photos/ww02.webp)](https://commons.wikimedia.org/wiki/File:North_Carolina_-_Upper_Whitewater_Falls_02.jpg) | **Vertical study of the full sequence**<br>[North Carolina - Upper Whitewater Falls 02.jpg](https://commons.wikimedia.org/wiki/File:North_Carolina_-_Upper_Whitewater_Falls_02.jpg)<br>P. Hughes · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Mist obscuring the upper drop](../media/carolina-photos/nc139.webp)](https://commons.wikimedia.org/wiki/File:Whitewater_falls_1.jpg) | **Mist obscuring the upper drop**<br>[Whitewater falls 1.jpg](https://commons.wikimedia.org/wiki/File:Whitewater_falls_1.jpg)<br>Drmies · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Lower section and angled feed](../media/carolina-photos/ww06.webp)](https://commons.wikimedia.org/wiki/File:Whitewaterfalls.jpg) | **Lower section and angled feed**<br>[Whitewaterfalls.jpg](https://commons.wikimedia.org/wiki/File:Whitewaterfalls.jpg)<br>NoobThreePointOh · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0) |
| [![Tight view of the divided lip](../media/carolina-photos/ww05.webp)](https://commons.wikimedia.org/wiki/File:Whitewater_Falls_partial_view.jpg) | **Tight view of the divided lip**<br>[Whitewater Falls partial view.jpg](https://commons.wikimedia.org/wiki/File:Whitewater_Falls_partial_view.jpg)<br>Gary Stevens from Asheville NC · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |

**Other angles at the source**

- [Hazy low water exposing the connecting bed](https://hikingwnc.com/025-whitewater-falls/) · Chris / HikingWNC · DSC_11413
- [High flow framed by foliage](https://www.romanticasheville.com/whitewater_falls.htm) · RomanticAsheville.com / RA Media · Upper Whitewater Falls, NC
- [Spray bow at the base of a tier](https://www.romanticasheville.com/whitewater_falls.htm) · RomanticAsheville.com / RA Media · Upper Whitewater Falls Rainbow

Background and location · [Regional guide · 411 ft](https://www.romanticasheville.com/whitewater_falls.htm) · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/whitewater-falls) · [Chris / HikingWNC](https://hikingwnc.com/025-whitewater-falls/) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/whitewater_falls.htm)

## 14 · Dry Falls

**Cullasaja River · Highlands** · Turn the camera around

The front view suggests a solid wall of white. Move beside it to find a broad dark opening. From inside the recess the trees beyond are visible through the tears in the sheet.

**Scene check**

Take a camera behind the falls without clipping into stone. From the reverse angle break the bright background into visible gaps and moving water. Keep the sheltered ground darker and less wet.

| View | Photograph and credit |
| --- | --- |
| [![Across the trees toward the curtain](../media/carolina-photos/dr00.webp)](https://commons.wikimedia.org/wiki/File:Dry_Falls_Nantahala_NF.jpg) | **Across the trees toward the curtain**<br>[Dry Falls Nantahala NF.jpg](https://commons.wikimedia.org/wiki/File:Dry_Falls_Nantahala_NF.jpg)<br>Ken Lund from Las Vegas, Nevada, USA · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| [![Separated columns in lower flow](../media/carolina-photos/dr03.webp)](https://commons.wikimedia.org/wiki/File:Dry_Falls2.JPG) | **Separated columns in lower flow**<br>[Dry Falls2.JPG](https://commons.wikimedia.org/wiki/File:Dry_Falls2.JPG)<br>Zhans33 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Through the trunks toward the roof](../media/carolina-photos/dr04.webp)](https://commons.wikimedia.org/wiki/File:DryFallsNC.jpg) | **Through the trunks toward the roof**<br>[DryFallsNC.jpg](https://commons.wikimedia.org/wiki/File:DryFallsNC.jpg)<br>5minutes at English Wikipedia · [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5) |

**Other angles at the source**

- [High water and a dark recess](https://hikingwnc.com/179-dry-falls/) · Chris / HikingWNC · DSC_12984
- [Looking into the thick central curtain](https://hikingwnc.com/179-dry-falls/) · Chris / HikingWNC · DSC_12988
- [Side profile from under the projecting roof](https://hikingwnc.com/179-dry-falls/) · Chris / HikingWNC · DSC_12995
- [Reverse through the sheet](https://hikingwnc.com/179-dry-falls/) · Chris / HikingWNC · DSC_13004

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/dry-falls) · [Chris / HikingWNC](https://hikingwnc.com/179-dry-falls/)

## 15 · Cullasaja Falls

**Cullasaja Gorge · Nantahala** · Two views that barely agree

From the far side, the water steps down through the trees in a neat procession. From the bottom, the nearest dark slab fills much of the view. Use the slab to work out which part of the procession should still be visible.

**Scene check**

Switch straight from the distant view to a low oblique. The upper falls must recede behind the nearer slabs without changing the geometry or water source.

| View | Photograph and credit |
| --- | --- |
| [![Portrait of the tiers across the gorge](../media/carolina-photos/nc52.webp)](https://commons.wikimedia.org/wiki/File:Cullasaja.jpg) | **Portrait of the tiers across the gorge**<br>[Cullasaja.jpg](https://commons.wikimedia.org/wiki/File:Cullasaja.jpg)<br>Sdrtm at English Wikipedia · [CC BY-SA 3.0](http://creativecommons.org/licenses/by-sa/3.0/) |

**Other angles at the source**

- [Distant view through autumn foliage](https://www.romanticasheville.com/cullasaja_falls.htm) · RomanticAsheville.com / RA Media · Cullasaja Falls
- [Up the staggered channel in summer](https://www.romanticasheville.com/cullasaja_falls.htm) · RomanticAsheville.com / RA Media · Cullasaja Falls
- [Upper water from below](https://hikingwnc.com/176-cullasaja-falls/) · Chris / HikingWNC · DSC_12920
- [Mist lifting above the rock](https://hikingwnc.com/176-cullasaja-falls/) · Chris / HikingWNC · DSC_12922
- [Broken stones at the foot](https://hikingwnc.com/176-cullasaja-falls/) · Chris / HikingWNC · DSC_12926
- [Wall beside the lower channel](https://hikingwnc.com/176-cullasaja-falls/) · Chris / HikingWNC · DSC_12929

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/cullasaja-falls) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/cullasaja_falls.htm) · [Chris / HikingWNC](https://hikingwnc.com/176-cullasaja-falls/)

## 16 · Soco Falls

**Soco Creek and Brush Creek · near Cherokee** · Two sources, one voice

Both sides converge toward the center, but they start on separate walls. A view that favors one branch can omit much of the other. Find the fork again in the water below.

**Scene check**

Reduce one inlet to zero. Its wall stays wet briefly, the other still runs, and the outflow falls by that inlet’s contribution once storage settles.

| View | Photograph and credit |
| --- | --- |
| [![Looking up a single stepped face](../media/carolina-photos/so02.webp)](https://commons.wikimedia.org/wiki/File:Soco_Falls_North_Carolina_2020_1.jpg) | **Looking up a single stepped face**<br>[Soco Falls North Carolina 2020 1.jpg](https://commons.wikimedia.org/wiki/File:Soco_Falls_North_Carolina_2020_1.jpg)<br>Fredlyfish4 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Close light on the upper rocks](../media/carolina-photos/so03.webp)](https://commons.wikimedia.org/wiki/File:Soco_Falls_North_Carolina_2020_2.jpg) | **Close light on the upper rocks**<br>[Soco Falls North Carolina 2020 2.jpg](https://commons.wikimedia.org/wiki/File:Soco_Falls_North_Carolina_2020_2.jpg)<br>Fredlyfish4 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

**Other angles at the source**

- [Facing both arms and the shared foot](https://www.romanticasheville.com/soco_falls.htm) · RomanticAsheville.com / RA Media · Double falls
- [Downstream among the dark stones](https://hikingwnc.com/055-soco-falls/) · Chris / HikingWNC · 2020-11-01_00018.jpg
- [Autumn with an open view into the fork](https://www.romanticasheville.com/soco_falls.htm) · RomanticAsheville.com / RA Media · Soco Falls NC
- [Narrow study of the small ledges](https://www.romanticasheville.com/soco_falls.htm) · RomanticAsheville.com / RA Media · Soco Falls, North Carolina
- [One side through summer foliage](https://www.romanticasheville.com/soco_falls.htm) · RomanticAsheville.com / RA Media · Soco Falls, North Carolina

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/soco-falls) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/soco_falls.htm) · [Chris / HikingWNC](https://hikingwnc.com/055-soco-falls/)

## 17 · Mingo Falls

**Mingo Creek · Qualla Boundary** · Silver lines in the trees

The branches make a natural portrait frame. A few bright strands at the top split into many slender tracks over hundreds of tiny edges. In winter the outline widens into a single mass of ice.

**Scene check**

In the full portrait the flow reads as a few threads. Closer in, the threads split at the same ledges. The winter version follows the wet lanes.

| View | Photograph and credit |
| --- | --- |
| [![Over the lower debris toward the full height](../media/carolina-photos/mi04.webp)](https://commons.wikimedia.org/wiki/File:Smoky_Mountains_-_Mingus_Falls.jpg) | **Over the lower debris toward the full height**<br>[Smoky Mountains - Mingus Falls.jpg](https://commons.wikimedia.org/wiki/File:Smoky_Mountains_-_Mingus_Falls.jpg)<br>P. Hughes · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Looking up through summer shade](../media/carolina-photos/mi03.webp)](https://commons.wikimedia.org/wiki/File:MingoFalls-Aug08-CherokeeNC.jpg) | **Looking up through summer shade**<br>[MingoFalls-Aug08-CherokeeNC.jpg](https://commons.wikimedia.org/wiki/File:MingoFalls-Aug08-CherokeeNC.jpg)<br>Tim Ross · Public domain |
| [![Crosswise layers near the base](../media/carolina-photos/mi00.webp)](https://commons.wikimedia.org/wiki/File:Mingo_Falls_-_panoramio_%281%29.jpg) | **Crosswise layers near the base**<br>[Mingo Falls - panoramio (1).jpg](https://commons.wikimedia.org/wiki/File:Mingo_Falls_-_panoramio_%281%29.jpg)<br>hakkun · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |

**Other angles at the source**

- [Upper section between bare trees](https://hikingwnc.com/056-mingo-falls/) · Chris / HikingWNC · DSC_0930.JPG
- [Side rail leading toward the cascade](https://www.romanticasheville.com/mingo_falls.htm) · RomanticAsheville.com / RA Media · Mingo Falls NC
- [Ice filling the channels in winter](https://www.romanticasheville.com/mingo_falls.htm) · RomanticAsheville.com / RA Media · Mingo Falls frozen
- [Full portrait with sparse foliage](https://hikingwnc.com/056-mingo-falls/) · Chris / HikingWNC · DSC_0926.JPG

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/mingo-falls) · [Chris / HikingWNC](https://hikingwnc.com/056-mingo-falls/) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/mingo_falls.htm)

## 18 · Juney Whank Falls

**Deep Creek area · Great Smoky Mountains** · A bridge in the middle

The bridge leads straight across the falling water. At its midpoint, the upstream camera is mostly dark rock and white lines. Turn the camera downstream and the creek seems to vanish into leaves.

**Scene check**

At deck height look up and down the flow. From the side preserve the dark gap beneath the boards. No water should rise through the bridge.

**Angles at the source**

- [Diagonal along the timber bridge](https://blueridgeawaits.com/deep-creek-waterfall-loop/) · Blue Ridge Awaits · Juney Whank Falls and wooden bridge.
- [Bridge from the trail opening](https://stephpurk.com/juney-whank-falls/) · Steph Purk · View of Juney Whank Falls from the trail
- [Upper cascade with the lip on one side](https://stephpurk.com/juney-whank-falls/) · Steph Purk · Upper falls of Juney Whank Falls
- [Upstream from the crossing](https://hikingwnc.com/057-juney-whank-falls/) · Chris / HikingWNC · DSC_1014.JPG
- [Reverse down the lower run](https://stephpurk.com/juney-whank-falls/) · Steph Purk · Looking at the Lower falls of Juney Whank from the bridge
- [Side view before the bridge](https://hikingwnc.com/057-juney-whank-falls/) · Chris / HikingWNC · DSC_1013.JPG
- [Looking up through green leaves](https://blueridgeawaits.com/deep-creek-waterfall-loop/) · Blue Ridge Awaits · Juney Whank Falls spilling onto darkened rocks.

Background and location · [National Park Service](https://www.nps.gov/places/juney-whank-falls.htm) · [Blue Ridge Awaits](https://blueridgeawaits.com/deep-creek-waterfall-loop/) · [Steph Purk](https://stephpurk.com/juney-whank-falls/) · [Chris / HikingWNC](https://hikingwnc.com/057-juney-whank-falls/)

## 19 · Elk River Falls

**Elk River · near Elk Park** · One powerful outlet

A small notch ejects a single dense stream into a very wide pool. The dark recess and sunlit wall give you two edges to align. The downstream view explains where that much water goes.

**Scene check**

Across the pool the column should detach cleanly. From the side reveal a dark gap behind the water and a pool much wider than the white impact.

| View | Photograph and credit |
| --- | --- |
| [![From the far side of the broad pool](../media/carolina-photos/nc58.webp)](https://commons.wikimedia.org/wiki/File:Elk_River_Trail_October_2022_02_%28Elk_River_Falls%29.jpg) | **From the far side of the broad pool**<br>[Elk River Trail October 2022 02 (Elk River Falls).jpg](https://commons.wikimedia.org/wiki/File:Elk_River_Trail_October_2022_02_%28Elk_River_Falls%29.jpg)<br>Michael Barera · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Tight on the pinched head](../media/carolina-photos/nc59.webp)](https://commons.wikimedia.org/wiki/File:Elk_River_Trail_October_2022_03_%28Elk_River_Falls%29.jpg) | **Tight on the pinched head**<br>[Elk River Trail October 2022 03 (Elk River Falls).jpg](https://commons.wikimedia.org/wiki/File:Elk_River_Trail_October_2022_03_%28Elk_River_Falls%29.jpg)<br>Michael Barera · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

**Other angles at the source**

- [Low near the forward rock shelf](https://www.romanticasheville.com/elk_river_falls.htm) · RomanticAsheville.com / RA Media · Elk River Falls NC
- [Wide oblique with people for scale](https://www.romanticasheville.com/elk_river_falls.htm) · RomanticAsheville.com / RA Media · Elk River Falls NC
- [Looking upstream over aerated water](https://hikingwnc.com/455-elk-river-falls/) · Chris / HikingWNC · DSC_6691
- [Looking away toward the pool outlet](https://www.romanticasheville.com/elk_river_falls.htm) · RomanticAsheville.com / RA Media · Elk River Falls

Background and location · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/elk_river_falls.htm) · [Chris / HikingWNC](https://hikingwnc.com/455-elk-river-falls/)

## 20 · Crabtree Falls

**Blue Ridge Parkway · near Little Switzerland** · A fine branching fan

Start with the little tree growing out in front. Its trunk divides the view much like the ribs divide the descending water. The close views show tiny streams repeatedly coming back together.

**Scene check**

At low flow retain several thin bright paths with dark gaps between them. Pull the camera to the side to confirm the ribs stand proud of the surface.

| View | Photograph and credit |
| --- | --- |
| [![Full fan beyond the foreground rocks](../media/carolina-photos/cr18.webp)](https://commons.wikimedia.org/wiki/File:Crabtree_Falls%2C_outside_of_Asheville%2C_NC.jpg) | **Full fan beyond the foreground rocks**<br>[Crabtree Falls, outside of Asheville, NC.jpg](https://commons.wikimedia.org/wiki/File:Crabtree_Falls%2C_outside_of_Asheville%2C_NC.jpg)<br>Sergiy Galyonkin · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| [![Shade and the crooked trunk](../media/carolina-photos/cr06.webp)](https://commons.wikimedia.org/wiki/File:Crabtree_Falls_5.jpg) | **Shade and the crooked trunk**<br>[Crabtree Falls 5.jpg](https://commons.wikimedia.org/wiki/File:Crabtree_Falls_5.jpg)<br>Jdshepard at en.wikipedia · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0) |
| [![Light on the crest and foot](../media/carolina-photos/cr07.webp)](https://commons.wikimedia.org/wiki/File:Crabtree_Falls_7.JPG) | **Light on the crest and foot**<br>[Crabtree Falls 7.JPG](https://commons.wikimedia.org/wiki/File:Crabtree_Falls_7.JPG)<br>User:Jdshepard · Public domain |
| [![Low oblique over the ribs](../media/carolina-photos/cr11.webp)](https://commons.wikimedia.org/wiki/File:Crabtree_Falls_May_2021.jpg) | **Low oblique over the ribs**<br>[Crabtree Falls May 2021.jpg](https://commons.wikimedia.org/wiki/File:Crabtree_Falls_May_2021.jpg)<br>Sergiy Galyonkin · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| [![Behind the forked trunk](../media/carolina-photos/cr16.webp)](https://commons.wikimedia.org/wiki/File:Crabtree_Falls%21.jpg) | **Behind the forked trunk**<br>[Crabtree Falls!.jpg](https://commons.wikimedia.org/wiki/File:Crabtree_Falls%21.jpg)<br>Kadoka1 · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Close study of intersecting threads](../media/carolina-photos/cr20.webp)](https://commons.wikimedia.org/wiki/File:Crabtree-falls_%287578701376%29.jpg) | **Close study of intersecting threads**<br>[Crabtree-falls (7578701376).jpg](https://commons.wikimedia.org/wiki/File:Crabtree-falls_%287578701376%29.jpg)<br>Forest Wander from Cross Lanes, USA · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| [![Bridge and forest context](../media/carolina-photos/cr03.webp)](https://commons.wikimedia.org/wiki/File:Crabtree_Falls_11.JPG) | **Bridge and forest context**<br>[Crabtree Falls 11.JPG](https://commons.wikimedia.org/wiki/File:Crabtree_Falls_11.JPG)<br>Jdshepard at en.wikipedia · Public domain |

Background and location · [National Park Service](https://www.nps.gov/places/crabtree-falls.htm)

## 21 · Roaring Fork Falls

**South Toe valley · near Mount Mitchell** · A staircase that turns

Look for the dark point jutting in halfway down. The creek bends around it, turns again and fans into the shallow pool. Compare the green and rust-colored banks to see how the background affects the legibility of the white zigzag.

**Scene check**

Check from near the pool and across the bank. The middle spur must alternately hide and reveal the upper water without the channel becoming a straight staircase.

**Angles at the source**

- [Low oblique with the turning channel](https://hikingwnc.com/212-roaring-fork-falls/) · Chris / HikingWNC · DSC_0766
- [Wide view across the pool in autumn](https://www.romanticasheville.com/roaring_fork_falls.htm) · RomanticAsheville.com / RA Media · Roaring Fork Creek Falls
- [Looking up the middle shelves](https://www.nctripping.com/roaring-fork-falls/) · NC Tripping · The gentle cascade at Roaring Fork Falls
- [Vertical study of the full zigzag](https://hikingwnc.com/212-roaring-fork-falls/) · Chris / HikingWNC · DSC_0769
- [The last pair of turns](https://hikingwnc.com/212-roaring-fork-falls/) · Chris / HikingWNC · DSC_0780
- [From beside the pool for scale](https://www.nctripping.com/roaring-fork-falls/) · NC Tripping · fishing with a net at the base of Roaring Fork Falls
- [Looking up the upstream run](https://www.romanticasheville.com/roaring_fork_falls.htm) · RomanticAsheville.com / RA Media · Roaring Fork Falls

Background and location · [Chris / HikingWNC](https://hikingwnc.com/212-roaring-fork-falls/) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/roaring_fork_falls.htm) · [NC Tripping](https://www.nctripping.com/roaring-fork-falls/)

## 22 · Catawba Falls

**Catawba River · Old Fort** · A staircase glimpsed in pieces

Start near the small pool. Climb the image one patch of white at a time. Some drops turn behind rocks, others spread sideways across mossy shelves. The detail views show how little of this is a continuous white wall.

**Scene check**

Follow the largest visible thread down through the forks. It must feed the bright final step. Shutting off flow should leave small pools and wet ledges behind.

| View | Photograph and credit |
| --- | --- |
| [![Up through the mossy rocks](../media/carolina-photos/ca00.webp)](https://commons.wikimedia.org/wiki/File:Catawba_Falls_2020.jpg) | **Up through the mossy rocks**<br>[Catawba Falls 2020.jpg](https://commons.wikimedia.org/wiki/File:Catawba_Falls_2020.jpg)<br>Fredlyfish4 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Stylized fall color, use for shape only](../media/carolina-photos/ca02.webp)](https://commons.wikimedia.org/wiki/File:Fake_Fall_at_Catawba_Falls%2C_NC_%2851673569168%29.jpg) | **Stylized fall color, use for shape only**<br>[Fake Fall at Catawba Falls, NC (51673569168).jpg](https://commons.wikimedia.org/wiki/File:Fake_Fall_at_Catawba_Falls%2C_NC_%2851673569168%29.jpg)<br>Sergiy Galyonkin · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |
| [![Human scale among the boulders](../media/carolina-photos/nc74.webp)](https://commons.wikimedia.org/wiki/File:Man_taking_a_picture_of_Catawba_Falls.jpg) | **Human scale among the boulders**<br>[Man taking a picture of Catawba Falls.jpg](https://commons.wikimedia.org/wiki/File:Man_taking_a_picture_of_Catawba_Falls.jpg)<br>Sergiy Galyonkin · [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0) |

**Other angles at the source**

- [Facing the full lower slope from the pool](https://hikingwnc.com/207-catawba-falls/) · Chris / HikingWNC · DSC_0672
- [Two neighboring drops among wet blocks](https://hikingwnc.com/207-catawba-falls/) · Chris / HikingWNC · DSC_0689
- [Tall isolated strand](https://hikingwnc.com/207-catawba-falls/) · Chris / HikingWNC · DSC_0696
- [Lowest reach and pool](https://hikingwnc.com/207-catawba-falls/) · Chris / HikingWNC · DSC_0699

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/catawba-falls) · [Chris / HikingWNC](https://hikingwnc.com/207-catawba-falls/)

## 23 · Pearson’s Falls

**Colt Creek · Saluda** · A staircase in shadow

Read the rock layers on the right, then look for their continuation under the white curtains. They remain almost level while the active water shifts sideways from ledge to ledge.

**Scene check**

At the front camera, match the discontinuous rows of white. In the side view check that each row has depth and lands on the next shelf.

| View | Photograph and credit |
| --- | --- |
| [![Dappled light and high canopy](../media/carolina-photos/pe01.webp)](https://commons.wikimedia.org/wiki/File:Pearson_Falls.jpg) | **Dappled light and high canopy**<br>[Pearson Falls.jpg](https://commons.wikimedia.org/wiki/File:Pearson_Falls.jpg)<br>Marussek · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Close view of an individual shelf](../media/carolina-photos/pe18.webp)](https://commons.wikimedia.org/wiki/File:Pearson%27s_Falls_Pacolet_River.jpg) | **Close view of an individual shelf**<br>[Pearson's Falls Pacolet River.jpg](https://commons.wikimedia.org/wiki/File:Pearson%27s_Falls_Pacolet_River.jpg)<br>Gary Stevens from Asheville NC · [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) |
| [![A small reflection near the foot](../media/carolina-photos/pe16.webp)](https://commons.wikimedia.org/wiki/File:Pearson%27s_Falls_8.jpg) | **A small reflection near the foot**<br>[Pearson's Falls 8.jpg](https://commons.wikimedia.org/wiki/File:Pearson%27s_Falls_8.jpg)<br>Marussek · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

**Other angles at the source**

- [Creekside view with the lower rocks](https://hikingwnc.com/152-pearsons-falls/) · Chris / HikingWNC · dsc_11850a
- [Lateral view from the bench](https://hikingwnc.com/152-pearsons-falls/) · Chris / HikingWNC · dsc_11858a
- [Looking across the terraced wall](https://hikingwnc.com/152-pearsons-falls/) · Chris / HikingWNC · dsc_11865a
- [Stacked rows in shadow](https://hikingwnc.com/152-pearsons-falls/) · Chris / HikingWNC · dsc_11868a

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/pearsons-falls) · [Chris / HikingWNC](https://hikingwnc.com/152-pearsons-falls/)

## 24 · Hickory Nut Falls

**Fall Creek · Chimney Rock** · A thread against a cliff

From across the valley, the rock wall dominates and the waterfall looks like a scratch. The view from below makes the lower stream feel much closer and the top almost unreachable. Keep both scales in mind.

**Scene check**

Hold the rim and landing steady through a change of distance. At the long view the water should remain thin but continuous. From below see breaks and glints.

| View | Photograph and credit |
| --- | --- |
| [![Across the valley above the canopy](../media/carolina-photos/hn00.webp)](https://commons.wikimedia.org/wiki/File:15-18-225%2C_hickory_nut_falls_-_panoramio.jpg) | **Across the valley above the canopy**<br>[15-18-225, hickory nut falls - panoramio.jpg](https://commons.wikimedia.org/wiki/File:15-18-225%2C_hickory_nut_falls_-_panoramio.jpg)<br>David Dugan · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |
| [![Bare branches against the narrow cascade](../media/carolina-photos/hn01.webp)](https://commons.wikimedia.org/wiki/File:HickoryNutFalls.jpg) | **Bare branches against the narrow cascade**<br>[HickoryNutFalls.jpg](https://commons.wikimedia.org/wiki/File:HickoryNutFalls.jpg)<br>5minutes · [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0) |

**Other angles at the source**

- [Looking up past the viewing area](https://hikingwnc.com/137-hickory-nut-falls/) · Chris / HikingWNC · DSC_2205.JPG
- [Up the near-vertical rock](https://hikingwnc.com/137-hickory-nut-falls/) · Chris / HikingWNC · DSC_2218.JPG
- [Oblique on the lower face](https://hikingwnc.com/137-hickory-nut-falls/) · Chris / HikingWNC · DSC_2227.JPG
- [Detail of the final streams](https://hikingwnc.com/137-hickory-nut-falls/) · Chris / HikingWNC · DSC_2228.JPG

Background and location · [Kevin Adams · NC Waterfalls](https://ncwaterfalls.com/waterfalls/hickory-nut-falls) · [Chris / HikingWNC](https://hikingwnc.com/137-hickory-nut-falls/)

## 25 · High Shoals Falls

**South Mountains State Park** · After the main impact

The main fall takes the eye straight down. Follow the water farther and the path becomes a sequence of choices through huge angular blocks. Those little channels are as important here as the white column above them.

**Scene check**

When the camera swings from the column toward the boulders, follow the same flow between the rocks. At reduced flow the upper gaps should drain first.

| View | Photograph and credit |
| --- | --- |
| [![Looking upward beside the column](../media/carolina-photos/hs01.webp)](https://commons.wikimedia.org/wiki/File:HighShoalsFalls.jpg) | **Looking upward beside the column**<br>[HighShoalsFalls.jpg](https://commons.wikimedia.org/wiki/File:HighShoalsFalls.jpg)<br>5minutes at English Wikipedia · [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5) |

**Other angles at the source**

- [Plunge and second step in one frame](https://hikingwnc.com/353-high-shoals-falls/) · Chris / HikingWNC · DSC_17823
- [Tall dark face next to the jet](https://hikingwnc.com/353-high-shoals-falls/) · Chris / HikingWNC · DSC_17817
- [Divided water over lower rocks](https://www.romanticasheville.com/south_mountains.htm) · RomanticAsheville.com / RA Media · High Shoals Falls
- [A small drop between large blocks](https://hikingwnc.com/353-high-shoals-falls/) · Chris / HikingWNC · dsc_17813.jpg
- [Looking into a gap beneath the logs](https://hikingwnc.com/353-high-shoals-falls/) · Chris / HikingWNC · dsc_17834.jpg
- [Split channels downstream](https://hikingwnc.com/353-high-shoals-falls/) · Chris / HikingWNC · dsc_17835.jpg

Background and location · [Chris / HikingWNC](https://hikingwnc.com/353-high-shoals-falls/) · [RomanticAsheville.com / RA Media](https://www.romanticasheville.com/south_mountains.htm)

## 26 · Stone Mountain Falls

**Stone Mountain State Park** · A river reduced to a line

The pale slab takes up almost the entire scene. On a dry day a thin bright line picks its way down the middle. The upper view exposes a broad shoulder where the rock starts turning away.

**Scene check**

Lower the flow. The remaining thread should follow the same worn groove, with a slowly fading stain beside it and a compact pool at the foot.

| View | Photograph and credit |
| --- | --- |
| [![Across the boulder apron](../media/carolina-photos/nc104.webp)](https://commons.wikimedia.org/wiki/File:Stone_Mountain_Falls_1.png) | **Across the boulder apron**<br>[Stone Mountain Falls 1.png](https://commons.wikimedia.org/wiki/File:Stone_Mountain_Falls_1.png)<br>Marshallhash89 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Low side along the exposed slab](../media/carolina-photos/nc106.webp)](https://commons.wikimedia.org/wiki/File:Stone_Mountain_Falls_3.png) | **Low side along the exposed slab**<br>[Stone Mountain Falls 3.png](https://commons.wikimedia.org/wiki/File:Stone_Mountain_Falls_3.png)<br>Marshallhash89 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |
| [![Looking straight up the reflective track](../media/carolina-photos/nc105.webp)](https://commons.wikimedia.org/wiki/File:Stone_Mountain_Falls_2.png) | **Looking straight up the reflective track**<br>[Stone Mountain Falls 2.png](https://commons.wikimedia.org/wiki/File:Stone_Mountain_Falls_2.png)<br>Marshallhash89 · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) |

**Other angles at the source**

- [Full face and slim channel](https://hikingwnc.com/093-stone-mountain-falls/) · Chris / HikingWNC · DSC_5245
- [Terminal run between rounded blocks](https://hikingwnc.com/093-stone-mountain-falls/) · Chris / HikingWNC · DSC_5247.JPG
- [View over the upper shoulder](https://hikingwnc.com/093-stone-mountain-falls/) · Chris / HikingWNC · DSC_5251.JPG
- [Pool and slope in one portrait](https://hikingwnc.com/093-stone-mountain-falls/) · Chris / HikingWNC · DSC_5221.JPG

Background and location · [Chris / HikingWNC](https://hikingwnc.com/093-stone-mountain-falls/)

## 27 · Window Falls

**Hanging Rock State Park** · A waterfall seen through stone

Find the small opening in the wall. On the other side the upper water appears in a narrow ring of daylight. The lower drop is easier to see and has an entirely different background.

**Scene check**

Move across the window. The near rim should slide past the upper fall with parallax before hiding it. From outside, the same wall frames the lower drop.

**Angles at the source**

- [Looking toward the upper fall through rock](https://hikingwnc.com/070-window-falls/) · Chris / HikingWNC · DSC_11631.JPG
- [Rock window from the observation deck](https://hikingwnc.com/070-window-falls/) · Chris / HikingWNC · DSC_11662.JPG
- [Reverse through the opening toward the railing](https://hikingwnc.com/070-window-falls/) · Chris / HikingWNC · DSC_11606.JPG
- [Hidden drop and stepped floor](https://hikingwnc.com/070-window-falls/) · Chris / HikingWNC · DSC_11616.JPG
- [Lower curtain against the ledge](https://hikingwnc.com/070-window-falls/) · Chris / HikingWNC · DSC_11655.JPG
- [Lower pool side with a foreground stump](https://hikingwnc.com/070-window-falls/) · Chris / HikingWNC · DSC_11658.JPG

Background and location · [Chris / HikingWNC](https://hikingwnc.com/070-window-falls/)
