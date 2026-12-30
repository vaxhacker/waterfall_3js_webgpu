import { feet, type Fall } from '@waterfallsim/studio/encyclopedia/entry'

const niagara: Fall = {
  id: 'niagara',
  title: 'Niagara Falls',
  subject: 'falls',
  summary: 'Two great falls on the border of the United States and Canada, working their way upstream.',
  place: 'Niagara Falls, Ontario, Canada, and New York, United States',
  region: 'north-america',
  at: [43.08, -79.07],
  river: 'Niagara River',
  height: [51, 54],
  width: 670,
  flow: [1416, 2832],
  notes: {
    height: 'Horseshoe Falls. Sources give 51, 52 and 54 m.',
    width: 'Crest of Horseshoe Falls. One database gives about 820 m.',
    flow: 'The least that treaty allows over the falls, by hour and season. The river itself averages 5,700 to 5,900 m³/s.',
  },
  kind: 'Curtain over a hard cap',
  rock: 'Lockport dolostone over Rochester Shale',
  names: 'Also Onguiaahra. The parts are Horseshoe Falls, American Falls and Bridal Veil Falls',
  text: [
    {
      title: 'Two falls, one river',
      text: [
        'The Niagara River carries the water of Lake Erie north to Lake Ontario, 58 km in all. Goat Island splits it just above the drop. Horseshoe Falls, on the Canadian side, takes 80 to 90 percent of the water. The American Falls take the rest. Little Luna Island cuts a strip off their side, and that is a waterfall with a name of its own, Bridal Veil Falls.',
        'The American Falls stand 59 m high, but fallen blocks are piled at their foot, so the clear drop is only 21 to 34 m. At Horseshoe Falls the water lands in a [plunge pool](plunge-pool) at least as deep as the falls are high.',
        'The name is Indigenous, probably Iroquoian, and nobody is sure what it meant. “Thundering waters” and “neck” are the usual readings.',
      ],
    },
    {
      title: 'A fall that moves',
      text: [
        'A hard cap of dolostone lies on soft shale. The shale wears back, the cap is left hanging, and blocks break away. As the ice sheet withdrew, 12,000 to 14,000 years ago by different accounts, the river began to spill over the Niagara Escarpment near today’s Queenston and Lewiston. Since then the falls have [cut back](retreat) about 11 km and left the Niagara Gorge behind them.',
        'They have not kept an even pace. Clam shells from the gorge date a slow stretch, from 10,500 to 5,500 radiocarbon years ago, when the upper Great Lakes drained to the sea by way of North Bay and the Ottawa River. The Niagara made do with about a tenth of its present water, and the falls hardly moved. Around 4,500 years ago they broke into an older gorge, cut by an earlier Niagara River and since filled in.',
        'The brink used to move about a meter a year. Now that much of the river is turned aside for power, the International Joint Commission puts it near 10 cm. In 2009, 2012 and 2013 its observers noted single blocks gone from the crest.',
      ],
    },
    {
      title: 'Sharing the water',
      text: [
        'The Adams plant, the first large power station here, began work on 26 August 1895. By the 1920s the plants along the gorge were together taking more water than the law allowed.',
        'The 1950 Niagara Treaty sets the least that must go over the falls. From April through October it is 2,832 m³/s from 8 in the morning until 8 or 10 at night. At all other times it is 1,416 m³/s. The rest may go to the [power stations](hydropower) on both banks. Come back late on a summer night and half of the afternoon’s water is gone.',
      ],
    },
    {
      title: 'The curtain is adjusted',
      text: [
        'Less water would have left the edges of the Horseshoe bare. So in the 1950s the two countries trimmed the falls to fit. They filled in the flanks, which made the crest 108 m shorter, dug some 76,000 m³ of rock out of the river bed and the lip, and built a gated dam upstream to spread the flow.',
        'They also had the color to think of. The river is green where it goes over the edge in one thick piece, and [white](white-water) where it breaks up. A board of engineers had worked out how much water the green needs: at least 5 feet of it, or 1.5 m, going no faster than 15 feet a second.',
      ],
    },
    {
      title: 'Dry falls, twice',
      text: [
        'In late March 1848 ice from Lake Erie jammed the head of the river. For about 30 hours the falls all but stopped.',
        'In 1969 engineers did it on purpose. Rockfalls in 1931 and 1954 had buried the foot of the American Falls. The second, on 28 July 1954, brought down some 168,000 tonnes at Prospect Point. People wanted to know whether the heap could be cleared away. A temporary dam, finished on 12 June, sent the water round to the Horseshoe, and the American Falls stayed dry until 25 November. Geologists mapped the bare face while sprinklers kept the shale damp so that it would not crumble. The heap was measured, discussed for years and left where it was.',
      ],
    },
    {
      title: 'Mist and ice',
      text: [
        'The cloud over the falls is tallest in fall and winter. The colder the air is than the water, the higher the warm, damp column climbs.',
        'Ice from the lake can pack together below the falls into a bridge from shore to shore. People used to walk out on it. On 4 February 1912 it broke up under them, and three were lost.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The scene [Niagara · Horseshoe Falls](scene:Niagara · Horseshoe Falls) is an interpretation. It keeps the curved brink and the green water that whitens as it falls. The rock is 6.5 m high, about an eighth of the real drop. The water takes as long to land as it would from the real height. There is no island and no second fall.',
        'Play the engineers yourself. Lower the [flow rate](control:flow) by half, as the treaty does at night, and watch where the green goes first.',
      ],
    },
  ],
  technical: [
    {
      title: 'How deep is the green?',
      formula: 'critical-depth',
      text: [
        'Take 90 percent of the summer day flow over a crest of 670 m. That is 0.90 × 2,832 / 670 = 3.80 m³/s for each meter of edge, and the river comes to the lip (3.80² / 9.81)^⅓ = 1.14 m deep. At the winter figure of 1,416 m³/s the same sum gives 0.72 m. Half the water still leaves 63 percent of the depth, because depth goes with the two-thirds power of the flow.',
        'The engineers of 1931 asked for 5 feet, or 1.52 m, of water. At their top speed of 15 feet a second, 4.57 m/s, that is 1.52 × 4.57 = 7.0 m³/s for each meter, nearly twice what an even spread of the summer flow gives. The green shows where the river gathers in the deep middle of the curve.',
      ],
    },
    {
      title: 'Eleven kilometers, averaged',
      text: [
        'In 12,500 years 11 km comes to 0.88 m a year. If the falls stood almost still for 5,000 of those years, the rest of the time they moved at 11,000 / 7,500 = 1.5 m a year. Surveys from 1842 to 1905 found 5.3 feet, or 1.6 m, a year for the middle of the Horseshoe. At today’s 0.1 m a year the next kilometer would take 10,000.',
      ],
    },
  ],
  diagram: 'retreat',
  scenes: ['Niagara · Horseshoe Falls'],
  see: ['retreat', 'hydropower', 'saint-anthony', 'plunge-pool', 'white-water', 'yellowstone-lower'],
  sources: [
    { title: 'Niagara Falls (Waterfalls)', publisher: 'The Canadian Encyclopedia (Historica Canada)', url: 'https://www.thecanadianencyclopedia.ca/en/article/niagara-falls' },
    { title: 'Niagara River', publisher: 'The Canadian Encyclopedia (Historica Canada)', url: 'https://thecanadianencyclopedia.ca/en/article/niagara-river' },
    { title: 'Glacial and Engineering Geology Aspects of the Niagara Falls and Gorge (1982 field guide)', publisher: 'New York State Geological Association', url: 'https://www.nysga-online.org/wp-content/uploads/2019/06/NYSGA-1982-B2-Glacial-And-Engineering-Geology-Aspects-Of-The-Niagara-Falls-And-Gorge.pdf' },
    { title: 'K. J. Tinkler and others, Postglacial recession of Niagara Falls in relation to the Great Lakes (1994)', publisher: 'Quaternary Research', url: 'https://www.cambridge.org/core/journals/quaternary-research/article/postglacial-recession-of-niagara-falls-in-relation-to-the-great-lakes/FC56A16E640A0849212C198B9EAB4286' },
    { title: 'G. K. Gilbert, Rate of recession of Niagara Falls (Bulletin 306, 1907)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/bul/0306/report.pdf' },
    { title: 'Section 2: The 1950 Niagara Treaty', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/nbc/watershed/faq/2' },
    { title: 'Niagara Falls is Moving', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/niagara-falls-moving' },
    { title: 'Preservation and Enhancement of the American Falls at Niagara (IJC report)', publisher: 'International Joint Commission', url: 'https://legacyfiles.ijc.org/publications/N7.pdf' },
    { title: 'D. Macfarlane, The Niagara Telecolorimeter', publisher: 'Environment & Society Portal, Rachel Carson Center', url: 'https://www.environmentandsociety.org/printpdf/8492' },
    { title: 'Niagara Falls is actually a marvel of engineering', publisher: 'Canadian Geographic', url: 'https://canadiangeographic.ca/articles/niagara-falls-is-actually-a-marvel-of-engineering/' },
    { title: 'Buffalo District recalls the dewatering of the American Falls', publisher: 'U.S. Army Corps of Engineers', url: 'https://www.dvidshub.net/news/printable/326866' },
    { title: 'The 1954 Prospect Point rockfall at Niagara Falls', publisher: 'The Landslide Blog (American Geophysical Union)', url: 'https://blogs.agu.org/landslideblog/2020/02/26/niagara-falls/' },
    { title: 'Temperatures, not hotels, likely alter Niagara Falls’ mist', publisher: 'University at Buffalo (EurekAlert)', url: 'https://www.eurekalert.org/news-releases/846512' },
    { title: 'Niagara Falls: a winter wonderland', publisher: 'Toronto Public Library', url: 'https://tpl.ca/blogs/post/niagara-falls-a-winter-wonderland/' },
    { title: 'Niagara Falls, Ontario, Canada', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Niagara-Falls-106' },
    { title: 'American, Horseshoe and Bridal Veil Falls: A Primer', publisher: 'Destination Niagara USA', url: 'https://www.niagarafallsusa.com/the-source/american-horseshoe-and-bridal-veil-falls-a-primer/' },
    { title: 'History of Niagara Falls', publisher: 'City of Niagara Falls, Ontario', url: 'https://niagarafalls.ca/recreation-culture-and-community/history-and-heritage/history-of-niagara-falls/' },
    { title: 'Niagara Falls is rich with Indigenous history — a legacy these Haudenosaunee people want recognized', publisher: 'CBC Radio', url: 'https://www.cbc.ca/radio/unreserved/unmapped-niagara-falls-history-1.7175230' },
    { title: 'National Register nomination text, Adams Power Plant Transformer House (NHLS 75001212)', publisher: 'U.S. National Park Service', url: 'https://npgallery.nps.gov/NRHP/GetAsset/NHLS/75001212_text' },
  ],
}

const multnomah: Fall = {
  id: 'multnomah',
  title: 'Multnomah Falls',
  subject: 'falls',
  summary: 'On Benson Bridge you can watch a creek fall 165 m toward you, turn around and see it drop another 21 m.',
  place: 'Columbia River Gorge, Oregon, United States',
  region: 'north-america',
  at: [45.576, -122.116],
  river: 'Multnomah Creek',
  height: feet(620),
  drop: feet(542),
  width: feet(10),
  notes: {
    height: 'Includes the 9 ft rapid between the two falls. The two drops alone add up to 611 ft (186 m).',
    drop: 'The upper fall, down to the first pool.',
    width: 'Average width in the Northwest Waterfall Survey. The creek spreads in high water.',
  },
  kind: 'Plunge in two steps',
  rock: 'Grande Ronde Basalt of the Columbia River Basalt Group',
  text: [
    {
      title: 'The missing nine feet',
      text: [
        'From the foot of Multnomah Falls the long white thread disappears behind a bridge. A much wider fan comes out below. To see where one becomes the other, follow the path up to Benson Bridge. The thread lands in a [plunge pool](plunge-pool) in a hollow in the cliff. The creek runs out through a narrow gap under your feet.',
        'The upper fall drops 542 ft and the lower one 69 ft. That leaves 9 ft of the famous 620 ft to account for. The creek descends those 9 ft in the rapid between the pool and the lower lip.',
        'Springs on Larch Mountain feed the creek even in a dry summer. Winter rains and the spring thaw bring the [high water](seasons). The Columbia River is close enough to see from the trail. Portland lies about 48 km to the west.',
      ],
    },
    {
      title: 'Lava at the lip',
      text: [
        'Look high on the wall for bands of broken rock between great slabs of solid [basalt](basalt-columns). They are the edges of successive [lava flows](flood-basalts) about 16 million years old. At the very brink are pillows, rounded masses of lava that cooled in water. The lava itself sometimes dammed rivers and made lakes in its path.',
        'The [Ice Age floods](dry-falls) out of Montana steepened the walls of the gorge, leaving the side streams high above the river. At Multnomah a weak layer at the foot of the upper fall wore away easily. That is where the two drops divide. Spray seeps into cracks and [freezes](freezing), prying blocks loose and enlarging the hollow behind the water.',
      ],
    },
    {
      title: 'A village downriver',
      text: [
        'Multnomah was the name of a village on Sauvie Island, facing the Columbia. The Chinookan word máɬnumax̣ means “those toward water”. Lewis and Clark recorded the village in 1805. In 1813 seven canoes of Multnomah traders reached Fort Astoria with beaver, deer hides and dried salmon.',
        'The Confederated Tribes of Grand Ronde recount how the Multnomah and neighboring peoples were removed to the Grand Ronde Reservation after the Willamette Valley Treaty of 1855.',
        'Who first put the name on the falls is uncertain. A century after the expedition, Susan Williamson Smith published a poem in Portland called The Legend of Multnomah Falls (1905). In Smith’s telling a chief’s daughter named Multnomah gives her life to end an epidemic and turns into a stream of white water as she falls.',
      ],
    },
    {
      title: 'An arch in the spray',
      text: [
        'Before there was a highway, a trail led from the train and steamboat stops to a timber footbridge. Look for a curved wooden truss in photographs from the 1880s. It was standing by 1883, braced with cables by 1891 and gone by 1899.',
        'The story goes that highway engineer Samuel Lancaster figured the cost of a new footbridge on the back of an envelope. Simon Benson, a Portland lumberman, wrote him a check. K. P. Billner designed the bridge. Robert Ringer’s crew rigged a cable trolley so horses could haul materials up the cliff. They finished the job in 1914.',
        'Ringer signed the deck. When the bridge company objected to a subcontractor getting the credit, he agreed to cover the letters with cement. He later wrote that he first rubbed wet clay into them. Two winters later, frost had lifted off the patch. He could read “R. L. Ringer, 1914” again.',
      ],
    },
    {
      title: 'Portland comes up the gorge',
      text: [
        'Benson gave the city land at Multnomah and Wahkeena Falls in 1915. On 7 June 1916 some 10,000 people gathered below the bridge to dedicate the Columbia River Highway. The queen of Portland’s Rose Festival took part in the pageant.',
        'The railroad still owned the ground by the station. It offered the city the land on condition that Portland build a lodge. In 1925 architect A. E. Doyle, who had designed Portland’s Central Library, gave the lodge steep gables, great chimneys and walls of split local stone in black, gray, brown and red.',
      ],
    },
    {
      title: 'What came over the rail',
      text: [
        'On 4 September 1995 a block of basalt about 12 m long broke loose and struck the upper pool. A wedding party was on the bridge. A wave threw water and rock chips over the railing, injuring twenty people.',
        'In January 2014 a boulder punched a hole about a meter across in the deck. The testing crew used radar to find the steel bars, then drilled out six cylinders of concrete between them. A Forest Service worker tried to catch them with a bucket. Five made it. The creek got the sixth. The bridge reopened in May, a few months short of its hundredth birthday.',
      ],
    },
    {
      title: 'The forest after the fire',
      text: [
        'The Eagle Creek Fire closed the falls in 2017. The lodge reopened that November, the lower viewing deck in March 2018 and the trail to the upper overlook the following November. Above Multnomah Creek, bracken, trailing blackberry and Oregon grape grew back on a slope where fire had run through the treetops.',
        'On the return path from Wahkeena Falls, Douglas-firs and bigleaf maples shade the trail. Look down for licorice ferns among the loose stones. Where the rock face drips, look up for maidenhair ferns.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'Start with the [Multnomah Falls](scene:Multnomah Falls) scene. Turn [Autumn color](control:autumn) down and back up to pick out the maples among the firs. The scene compresses the gorge to fit both falls in view. The measurements here are for the real place.',
        'Choose Benson Bridge, On the deck or Railing in [LENS](app:lens) to move between the arch and the concrete details. For a telephoto view from shore, start from the original scene. Open [GR1PH4ND](app:grip) and set [Target height](control:frameY) to 2.8 m. In [LENS](app:lens), try a [focal length](control:lensMm) of 200 mm on a wide screen or 100 mm in portrait. Set [Focus distance](control:focus) to 9.7 m. Look for the same arch at three different scales.',
        'Watch the gap under the bridge in [Closed Until the Thaw](scene:Closed Until the Thaw), a January freeze. In [Icicle](app:icicle) lower the [frozen fraction](control:freeze) and leave the [frost](control:frost) high to open the stream while the banks stay white.',
      ],
    },
  ],
  technical: [
    {
      title: 'How to read the bridge',
      text: [
        'From far off, trace the arch of reinforced concrete between the cliffs. Its curve is a parabola spanning 45 ft (13.7 m). The whole bridge is about 52 ft (15.8 m) long and the deck is 7 ft (2.13 m) wide. The builders reused timbers from nearby highway projects to hold up the forms for one continuous pour.',
        'Look closer. Smaller arches fill the spaces between the big curve and the deck. The railing repeats the pattern in miniature. It stands 3 ft 6 in (1.07 m) above the deck. Each round post, or baluster, is 5 in (12.7 cm) across, with a collar near each end. At the top it carries half an arch on either side. Set two posts together and the arch is complete.',
        'How high is the crossing? The Historic American Engineering Record puts the bridge 105 ft (32 m) above the lower falls. A newspaper account of the 1995 rockfall gives 95 ft (29 m) above the pool. The height is less certain than the span.',
      ],
    },
    {
      title: 'Where the tape starts',
      text: [
        'Early photographs sometimes gave heights over 800 ft. The U.S. Geological Survey arrived at 620 ft (189 m) in 1916. The Northwest Waterfall Survey counts an extra 10 ft fall just upstream, called Little Multnomah Falls, and gives the intervening rapid 11 ft. Its four drops add up to 632 ft (193 m). The two surveys agree on the 542 ft drop into the upper pool.',
        'Draw Benson Bridge with a 9 cm arch span. Each centimeter now stands for 5 ft. Draw the [two falls](cascade-stages) to the Geological Survey’s measurements. The upper fall drops 108.4 cm, the rapid 1.8 cm and the lower fall 13.8 cm. Even in this small [scale model](model-scale) you need more than a meter of paper for the upper fall alone. Compare that drawing with [two views of the gorge](two-views).',
      ],
    },
  ],
  diagram: 'pool',
  scenes: ['Multnomah Falls', 'Closed Until the Thaw'],
  see: ['latourell', 'willamette', 'celilo', 'measuring', 'retreat', 'freezing'],
  sources: [
    { title: 'Multnomah Falls Footbridge, HAER OR-36-I, history and design, pp. 8–12', publisher: 'Historic American Engineering Record (Library of Congress)', url: 'https://tile.loc.gov/storage-services/master/pnp/habshaer/or/or0300/or0369/data/or0369data.pdf#page=9' },
    { title: 'Brian Grogan, Multnomah Falls Footbridge, photographs', publisher: 'Historic American Engineering Record (Library of Congress)', url: 'https://www.loc.gov/resource/hhh.or0369.photos/?st=gallery' },
    { title: 'Identifying and Preserving Historic Bridges, figures 9 and 10', publisher: 'U.S. Forest Service', url: 'https://www.fs.usda.gov/t-d/pubs/pdfpubs/pdf00712854/pdf00712854pt02.pdf#page=7' },
    { title: 'Multnomah Falls and the lower cascade', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/media/images/multnomah-falls-0' },
    { title: 'Multnomah Falls', publisher: 'Friends of the Columbia Gorge', url: 'https://gorgefriends.org/find-a-hike/multnomah-falls/' },
    { title: 'Multnomah Falls, Multnomah County, Oregon', publisher: 'Northwest Waterfall Survey', url: 'https://www.waterfallsnorthwest.com/waterfall/Multnomah-Falls-4051' },
    { title: 'About the Falls, springs and snowmelt', publisher: 'Multnomah Falls Lodge', url: 'https://www.multnomahfallslodge.com/about-the-falls' },
    { title: 'Field-Trip Guide to a Volcanic Transect of the Pacific Northwest, stop 1 and photographs', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/sir/2017/5022/m/sir20175022m.pdf#page=22' },
    { title: 'A Self-Guided Tour of the Geology of the Columbia River Gorge, Open File Report 2004-7', publisher: 'Washington Division of Geology and Earth Resources', url: 'https://digitalarchives.wa.gov/do/3f9f3cf42d5d9798ec01a643a13f9f2c.pdf#page=9' },
    { title: 'Multnomah (Sauvie Island Indian Village)', publisher: 'The Oregon Encyclopedia (Oregon Historical Society)', url: 'https://www.oregonencyclopedia.org/articles/multnomah_indians/' },
    { title: 'tumwata village, People', publisher: 'Confederated Tribes of Grand Ronde', url: 'https://www.grandronde.org/media/mzofiksh/2023-0112-wm_gbd-tumwata_small.pdf#page=3' },
    { title: 'Susan Williamson Smith, The Legend of Multnomah Falls (Portland, 1905)', publisher: 'Library of Congress', url: 'https://www.loc.gov/item/25017805/' },
    { title: 'Multnomah Falls, photograph from about 1920', publisher: 'Oregon History Project (Oregon Historical Society)', url: 'https://www.oregonhistoryproject.org/articles/historical-records/multnomah-falls/' },
    { title: 'National Register nomination, Multnomah Falls Lodge and Footpath', publisher: 'National Park Service', url: 'https://npgallery.nps.gov/NRHP/GetAsset/NRHP/81000512_text' },
    { title: 'Slide injures 20 people at Multnomah Falls (5 September 1995)', publisher: 'The Spokesman-Review', url: 'https://www.spokesman.com/stories/1995/sep/05/slide-injures-20-people-at-multnomah-falls/' },
    { title: 'Multnomah Falls Benson Footbridge Investigation', publisher: 'Carlson Testing', url: 'https://www.carlsontesting.com/projects/multnomah-falls-benson-footbridge-investigation/' },
    { title: 'Historic Multnomah Falls footbridge reopens after repairs (20 May 2014)', publisher: 'The Columbian', url: 'https://www.columbian.com/news/2014/may/20/multnomah-falls-footbridge-reopens-repairs/' },
    { title: 'Recreation closures after the Eagle Creek Fire, figure 7.5', publisher: 'U.S. Forest Service, Pacific Northwest Research Station', url: 'https://www.fs.usda.gov/pnw/pubs/pnw_gtr1001.pdf#page=368' },
    { title: 'Multnomah–Wahkeena Loop Hike', publisher: 'Oregon Hikers Field Guide (Trailkeepers of Oregon)', url: 'https://www.oregonhikers.org/field_guide/Multnomah-Wahkeena_Loop_Hike' },
  ],
}

const latourell: Fall = {
  id: 'latourell',
  title: 'Latourell Falls',
  subject: 'falls',
  summary: 'A single clear drop past tall basalt columns and a patch of bright lichen.',
  place: 'Columbia River Gorge, Oregon, United States',
  region: 'north-america',
  at: [45.537, -122.218],
  river: 'Latourell Creek',
  height: feet(224),
  notes: { height: 'Older pages give 76 m. A measurement in 2009 did not bear that out.' },
  kind: 'Plunge',
  rock: 'Columnar basalt',
  text: [
    {
      title: 'Clear of the wall',
      text: [
        'Latourell drops 68 m without touching the rock. The lava behind it is cut back into a deep recess, so there is open air [behind the water](behind-the-fall).',
        'It was long said to be 249 ft high, or 76 m, and the National Park Service’s papers on the highway say so too. In 2009 the Northwest Waterfall Survey stood below it with a rangefinder and read 224 ft, or 68 m. An early survey had given the same figure.',
        'Coming from Portland on the old Columbia River Highway, it is the first of the gorge’s high falls. The creek is small. What makes it a sight is a thin stream in front of a very large wall.',
      ],
    },
    {
      title: 'Columns that keep it straight',
      text: [
        'The cliff is split into tall [columns](basalt-columns). They formed as a thick flow of lava cooled and cracked. Oregon’s geological survey thinks that this flow filled an old stream valley. Cooling in a canyon would explain why its joints are not those of its kind: most such flows break into blocks, and this one has a thick upper part of small crooked columns.',
        'In 1923 the geologist Ira Williams explained the shape. The columns stand upright, so when one breaks away it does so along its own side, and the cliff stays as straight as before. Near the foot they are thicker and lie at all angles, and they rest on a platy layer that gives way under the pounding of the water. So the wall is eaten from below and drops its columns one at a time. The cove around the fall is the ground that it has crossed.',
      ],
    },
    {
      title: 'The yellow patch',
      text: [
        'Beside the water the rock is a strong yellow-green. The color is a crust of lichen, and it can look as if it were lit from behind. It grows on the wall to the right of the fall, and the Northwest Waterfall Survey says that it is what most people remember.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Latourell Falls](scene:Latourell Falls) is an interpretation. It has the columns, the narrow jet and raking light. The lichen is missing, and the drop is a tenth of the real one.',
        'Lower the [sun](control:elevation) and watch the edges of the columns. Side light is what makes them stand out, here as on the real wall. The [Set Designer](app:designer) can change how far the wall leans and how wide it is.',
      ],
    },
  ],
  diagram: 'columns',
  scenes: ['Latourell Falls'],
  see: ['basalt-columns', 'multnomah', 'behind-the-fall', 'svartifoss', 'retreat'],
  sources: [
    { title: 'National Historic Landmark nomination: Columbia River Highway', publisher: 'National Park Service', url: 'https://npgallery.nps.gov/GetAsset/51ba64ac-e576-44cf-b3a4-11ce51588267' },
    { title: 'Latourell Falls, Multnomah County, Oregon', publisher: 'Northwest Waterfall Survey', url: 'https://www.waterfallsnorthwest.com/waterfall/Latourell-Falls-4061' },
    { title: 'Oregon Geology, vol. 46, no. 9 (field trip guide)', publisher: 'Oregon Department of Geology and Mineral Industries', url: 'https://pubs.oregon.gov/dogami/og/OGv46n09.pdf' },
    { title: 'Latourell Falls Loop', publisher: 'Friends of the Columbia Gorge', url: 'https://gorgefriends.org/find-a-hike/latourell-falls-loop/' },
    { title: 'Columnar jointing in the basalt cliffs at Latourell Falls', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/media/images/columnar-jointing-basalt-cliffs-latourell-falls-or' },
    { title: 'Latourell Falls', publisher: 'Travel Oregon', url: 'https://traveloregon.com/things-to-do/destinations/waterfalls/latourell-falls/' },
  ],
}

const yosemite: Fall = {
  id: 'yosemite',
  title: 'Yosemite Falls',
  subject: 'falls',
  summary: 'Snowmelt in three stages down a granite wall, loud in May and often dry by August.',
  place: 'Yosemite Valley, California, United States',
  region: 'north-america',
  at: [37.757, -119.597],
  river: 'Yosemite Creek',
  height: [feet(2425), 746],
  drop: feet(1430),
  notes: { height: 'All three stages. The Park Service gives 2,425 ft.', drop: 'Upper Yosemite Fall' },
  kind: 'Plunge, cascades, plunge',
  rock: 'Granite of the Sierra Nevada',
  names: 'Cholok (Ahwahneechee)',
  text: [
    {
      title: 'Three stages',
      text: [
        'The Upper Fall drops 436 m. The middle cascades add 206 m. The Lower Fall ends it with 98 m, a short walk from the bus stop. The Ahwahneechee name Cholok is said to mean simply “the fall”.',
        'Snow runs this fall. It wakes with the storms of November, peaks in May or June and is often a trickle or nothing at all by August. Visitors in the summer holidays often look up at a bare wall. [A year of water](seasons) shows the same pattern in the river below.',
      ],
    },
    {
      title: 'Granite and ice',
      text: [
        'The granite cooled deep underground, most of it 105 to 85 million years ago. Glaciers later deepened the main valley far faster than its side valleys, and the side streams were left up on the walls in [hanging valleys](hanging-valley). At their largest they filled the valley to the rim. The last one, about 20,000 years ago, reached only two thirds of the way up.',
        'Yosemite Creek did not always leap here. It once ran down the steep gully to the left of the falls. Some hundreds of thousands of years ago a glacier left a ridge of rubble across its path. The creek went around, and came to the edge of a cliff.',
        'The wall still lets go of pieces. At noon on 16 November 1980 a slab of some 4,000 tons fell beside the upper fall, tore out 48 turns of the trail and killed three people.',
      ],
    },
    {
      title: 'The hill of ice',
      text: [
        'On cold nights spray freezes on the cliff to both sides of the Upper Fall, in plates a foot or two thick. When the sun touches them they crack off and go down with a crash that John Muir compared to a cock crowing for the whole valley. Below, plates and frozen spray pile up into a [cone of ice](freezing) with the fall running down inside it like water down a chimney. The park says that it can pass 90 m and is usually gone by mid-April. Muir put it at 120 to 150 m and tried to climb it with an axe.',
        'On April mornings the creek below may run thick and white. That is frazil. Drops of mist freeze as they fall, float off and travel as slush. In a cold spring there can be twenty or thirty such mornings. It has usually cleared by nine.',
      ],
    },
    {
      title: 'What the wind can do',
      text: [
        'John Muir, who lived in the valley, watched a gale blow the whole Upper Fall into ribbons and drive it back up over the brow of the cliff. On another winter afternoon it stopped halfway down. It hung in the air on the wind that came up the wall, while more water poured over the edge and piled up on it, and he counted to one hundred and ninety before it let go.',
        'In April and May, with strong flow and a full moon, the spray at the foot can show a [moonbow](spray-bow).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Yosemite Falls](scene:Yosemite Falls) is an interpretation of the spring fall. It has pale rock, a narrow strip of meltwater and a little frost in the shade. It shows one drop, not three.',
        'For a morning after a cold night, lower the [air temperature](control:airTemp) and let the [time lapse](control:iceGrowth) run. For August, turn the [flow rate](control:flow) down to almost nothing.',
      ],
    },
  ],
  technical: [
    {
      title: 'Held up by the wind',
      formula: 'drop-speed',
      text: [
        'A fall high and thin enough to have broken into drops can be stopped by air that rises as fast as the drops sink. For drops 3 mm across that is 7.9 m/s, and for the largest that hold together a little over 9 m/s, or 33 km/h. A gale turned upward by the cliff can do that. The lower half of the Upper Fall in winter is mostly drops, and Muir saw it stop about halfway down.',
        'He guessed that hundreds of tons were hanging there. If he counted seconds, 500 tonnes in 190 of them means 500 / 190 = 2.6 m³/s coming over the edge, which is a fair winter flow for a creek. The guess holds together.',
      ],
    },
  ],
  diagram: 'year',
  scenes: ['Yosemite Falls'],
  see: ['hanging-valley', 'seasons', 'bridalveil', 'horsetail-yosemite', 'freezing', 'sound'],
  sources: [
    { title: 'Lower Yosemite Fall Viewing Area', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/yosemite-falls.htm' },
    { title: 'Waterfalls, Yosemite National Park', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/waterfalls.htm' },
    { title: 'Yosemite National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/yosemite-national-park/' },
    { title: 'Geology, Yosemite National Park', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/learn/nature/geology.htm' },
    { title: 'Geology Tour, Origin of Yosemite Falls', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/geology-tour-origin-of-yosemite-falls-stop-2.htm' },
    { title: 'Yosemite rock-fall database, narratives 1857–2011 (Data Series 746)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/ds/746/Yosemite_rock_fall_database_narratives_1857-2011.pdf' },
    { title: 'Frazil Ice', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/frazilice.htm' },
    { title: 'John Muir, The Yosemite (1912)', publisher: 'The Century Co. (Project Gutenberg)', url: 'https://www.gutenberg.org/ebooks/7091' },
    { title: 'R. J. Hartesveldt, Yosemite Valley Place Names (1955)', publisher: 'Yosemite Online Library (reprint of Hartesveldt)', url: 'http://www.yosemite.ca.us/library/yosemite_valley_place_names/' },
  ],
}

const havasu: Fall = {
  id: 'havasu',
  title: 'Havasu Falls',
  subject: 'falls',
  summary: 'Blue-green spring water over a wall of travertine that it built itself.',
  place: 'Havasupai Reservation, Arizona, United States',
  region: 'north-america',
  at: [36.255, -112.698],
  river: 'Havasu Creek',
  height: feet(100),
  flow: [2, 2.5],
  notes: { flow: 'Yearly means at the gauge near the mouth, 1996 to 2025. The flood of 1990 peaked at 575.' },
  kind: 'Plunge over travertine',
  rock: 'Travertine over Redwall Limestone',
  names: 'The people call themselves the Havasu Baaja, People of the Blue Green Waters',
  text: [
    {
      title: 'Water with stone in it',
      text: [
        'Rain and snow on the plateau above sink into limestone, travel south through the tilted rock and come out at Havasu Springs, the largest spring south of the Colorado in these parts. Upstream of it the canyon is a dry wash. Below it runs a creek of about 2 m³/s, winter and summer, loaded with calcium, magnesium and bicarbonate.',
        'Where the water is stirred it loses carbon dioxide and lays the stone down again as [travertine](travertine). Bacteria help. It does so on twigs and fallen leaves, on the small dams, and above all at the falls, where the stirring is best, so every fall on this creek stands on a thick plug that it made itself. In a section cut through old travertine here, geologists could count the years, fourteen bands, and in each year up to four thin lines of mud. Those were the floods of that summer.',
        'The dissolved minerals and the pale floor together send back a strong blue-green. Red canyon walls make it look stronger still. They are red only on the outside. The Redwall Limestone is gray, and the color is clay, washed down over it from the red beds above.',
      ],
    },
    {
      title: 'Built up and torn down',
      text: [
        'The oldest pictures of the fall, from June 1885, show another one. The creek went over a broad lip into a pool 8 to 10 m higher than today’s. Then came 2 January 1910. Rain fell on snow, some earth dams on the plateau gave way, and the flood cut a notch 9 m deep in the lip. The notch has been there ever since, and through it the creek began to gnaw its own bed back toward the village of Supai.',
        'In September 1990 a flood of 575 m³/s came down, two or three hundred times the everyday creek. In August 2008 the water rose 2.5 m in a night, left its bed, went around old Navajo Falls and made two new falls. Havasu lost its famous pair of jets and came down as one.',
        'What the picture on the wall shows depends on when it was taken. The builder never stops, and the floods come when they like. The next fall downstream, Mooney, is twice as high, and the way to its foot goes through tunnels in the travertine.',
      ],
    },
    {
      title: 'When to go',
      text: [
        'The creek runs blue all year. From about July to September rain that falls far off on the plateau can come down the canyon as a flood, as it did on 22 August 2024.',
        'This is Havasupai land, and the people’s own name comes from the blue-green water. In 2026 visitors needed a reservation from the tribe, and walked in: 8 miles down to Supai and 2 more to the campground, 16 km in all.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Havasu Falls](scene:Havasu Falls) is an interpretation. Two streams meet in a turquoise pool under red walls, much as they did before the flood of 2008.',
        'To play the other creek, raise the [flow rate](control:flow) as far as it goes. The [Set Designer](app:designer) will build the wall higher in a second, which takes the real creek rather longer.',
      ],
    },
  ],
  scenes: ['Havasu Falls'],
  see: ['travertine', 'hierve-el-agua', 'plitvice', 'kuang-si', 'seasons'],
  sources: [
    { title: 'Phantom Ranch Tour: the Redwall Limestone', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/media/images/phantom-ranch-tour-redwall-limestone' },
    { title: 'Travels in Geology: Havasu Canyon: Land of blue-green water', publisher: 'EARTH Magazine (American Geosciences Institute)', url: 'https://www.earthmagazine.org/article/travels-geology-havasu-canyon-land-blue-green-water/' },
    { title: 'Havasupai Places (Indigenous Voices of the Colorado Plateau)', publisher: 'Northern Arizona University, Cline Library', url: 'https://library.nau.edu/speccoll/exhibits/indigenous_voices/havasupai/places.html' },
    { title: 'When the Blue-Green Waters Turn Red: Historical Flooding in Havasu Creek, Arizona (WRIR 96-4059)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/wri/1996/wri96-4059/pdf/WRIR96-4059.pdf' },
    { title: 'USGS Annual Statistics: 09404115 Havasu Creek above the mouth, near Supai, AZ', publisher: 'U.S. Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09404115&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
    { title: 'About Supai', publisher: 'Havasupai Tribe', url: 'https://theofficialhavasupaitribe.com/About-Supai/about-supai.html' },
    { title: 'Havasupai Falls', publisher: 'Arizona Geological Survey', url: 'https://azgs.arizona.edu/havasupai-falls' },
    { title: 'Havasupai Tribe Reservation', publisher: 'National Park Service (Grand Canyon)', url: 'https://www.nps.gov/grca/planyourvisit/havasupai.htm' },
    { title: 'Terms & Conditions', publisher: 'Havasupai Tribe', url: 'https://havasupaireservations.com/terms-conditions/' },
    { title: 'Woman swept away in Grand Canyon flash flood found dead; Havasupai indefinitely closed', publisher: 'KNAU Arizona Public Radio', url: 'https://www.knau.org/knau-and-arizona-news/2024-08-26/woman-swept-away-in-grand-canyon-flash-flood-found-dead-havasupai-indefinitely-closed' },
    { title: 'Seasonal record from annually banded travertine, Grand Canyon (O\'Brien and others, 2005 Annual Meeting)', publisher: 'Geological Society of America', url: 'https://gsa.confex.com/gsa/2005AM/webprogram/Paper94345.html' },
  ],
}

const snoqualmie: Fall = {
  id: 'snoqualmie',
  title: 'Snoqualmie Falls',
  subject: 'falls',
  summary: 'A sacred place of the Snoqualmie people, with one of the oldest underground power plants below it.',
  place: 'Near Snoqualmie, Washington, United States',
  region: 'north-america',
  at: [47.542, -121.837],
  river: 'Snoqualmie River',
  height: feet(268),
  notes: { height: 'One entry elsewhere says 276 ft.' },
  kind: 'Plunge',
  rock: 'Volcanic rock about 20 million years old',
  names: 'šəqaʔłdəł (Lushootseed)',
  text: [
    {
      title: 'A fall with a timetable',
      text: [
        'A rock on the rim parts the river into two plumes. They join on the way down and land 82 m below. The rock used to be bigger, and caught so many logs that it was dynamited in 1900.',
        'How much there is to part has been settled by a court. Left alone, the river would send more than 28 m³/s over the edge on four days out of five. Two power plants take most of it. Under the license fought over in the years after 2004, the falls get 28 m³/s through May and June, which is the time to see them. For most of the rest of the year they get 2.8 by day and 0.7 by night, when nobody is looking. Summer weekends earn a little more. Floods keep no timetable. On 24 November 1990 the gauge near the falls read 2,230 m³/s.',
      ],
    },
    {
      title: 'A sacred place',
      text: [
        'The Snoqualmie hold that the mist from the falls joins the earth to the heavens. Less water means less mist, and that is why the minimum flow went to court. The judges upheld the plants’ license in 2008, and with it the full flow of May and June, which the regulator had raised partly for the sake of the tribe’s rites.',
        'In Lushootseed the fall is šəqaʔłdəł, which the tribe’s lessons gloss as “upper lip”. In the story as Snuqualmie Charlie told it to Arthur Ballard, who printed it in 1929, Moon the Transformer made it out of a wooden fish weir. No salmon gets past it to this day.',
      ],
    },
    {
      title: 'Power in a cave',
      text: [
        'The crew that built the first plant sank a shaft 82 m through the rock beside the river, cut a hall at the bottom and put the generators there. It was the first power plant in the world built wholly underground. It started on 31 July 1899 and lit Seattle, 50 km away. Much of its machinery was still running a hundred years later. With a second plant of 1910 downstream, the site is rated at about 54 MW. See [Power from a fall](hydropower).',
      ],
    },
  ],
  technical: [
    {
      title: 'What the mist costs',
      formula: 'power',
      text: [
        'Every cubic meter a second that goes over the edge carries 9.81 × 81.7 = 801 kW past the machines. In May and June that is 28.3 × 0.801 = 22.7 MW, about four tenths of what both plants can make. By day in winter it is 2.3 MW, and by night 0.6 MW. The court papers say that the plants made about 273,000 MWh in an average year, or 31 MW without a break.',
      ],
    },
  ],
  see: ['hydropower', 'willamette', 'passaic', 'churchill', 'palouse', 'celilo'],
  sources: [
    { title: 'National Register of Historic Places Registration Form, Snoqualmie Falls', publisher: 'National Park Service', url: 'https://npgallery.nps.gov/GetAsset/88f12c2b-db08-4c31-9c59-36acf64e305e' },
    { title: 'Snoqualmie Indian Tribe v. FERC (Ninth Circuit, 2008)', publisher: 'National Indian Law Library', url: 'https://nill.narf.org/bulletins/federal/documents/snoqualmie.pdf' },
    { title: 'Lesson Plan: Stories of the Land (Grades 3-5)', publisher: 'Snoqualmie Indian Tribe', url: 'https://curriculum.snoqualmietribe.us/wp-content/uploads/2026/01/Lesson-Plan_Stories-of-the-Land.pdf' },
    { title: 'Snoqualmie Falls', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/281' },
    { title: 'Snoqualmie Falls generators begin producing electricity on July 31, 1899.', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/3533' },
    { title: 'About Snoqualmie Falls', publisher: 'Puget Sound Energy', url: 'https://www.pse.com/en/pages/facilities/snoqualmie-falls' },
    { title: 'Snoqualmie Falls Cavity Generating Station', publisher: 'American Society of Civil Engineers', url: 'https://www.asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/snoqualmie-falls-cavity-generating-station' },
    { title: 'Snoqualmie River near Snoqualmie (record flow)', publisher: 'NOAA Northwest River Forecast Center', url: 'https://www.nwrfc.noaa.gov/river/station/flowplot/flowplot.cgi?id=SQUW1' },
    { title: 'Geologic map of the Snoqualmie 7.5-minute quadrangle, King County, Washington (abstract, 2009 Portland GSA Annual Meeting)', publisher: 'Geological Society of America', url: 'https://gsa.confex.com/gsa/2009AM/webprogram/Paper164349.html' },
    { title: 'The story of Moon the Transformer, as told by Snuqualmie Charlie', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/2586' },
  ],
}

const dryFalls: Fall = {
  id: 'dry-falls',
  title: 'Dry Falls',
  subject: 'falls',
  summary: 'The cliff of a vast Ice Age waterfall, dry now for thousands of years.',
  place: 'Grand Coulee, Washington, United States',
  region: 'north-america',
  at: [47.607, -119.364],
  river: 'None today',
  height: [feet(350), feet(400)],
  width: [4800, 5600],
  notes: { height: 'Sources differ', width: 'Along the scalloped cliffs, 3 to 3.5 miles' },
  kind: 'Fossil waterfall',
  rock: 'Columbia River basalt',
  text: [
    {
      title: 'A waterfall with no water',
      text: [
        'Dry Falls is a row of scalloped cliffs 5 km long and over 100 m high, with small dark lakes at the foot. Those are the plunge pools. There is no river. People have tried to say how it compares with [Niagara](niagara): four times the size, ten times, twice as high and five times as wide. The last can be checked.',
        'During the last ice age a tongue of ice blocked the Clark Fork in northern Idaho and held back a lake in Montana with some 2,200 km³ of water, up to 600 m deep. Ice is a poor dam. When the lake was deep enough the ice floated and broke, and the lake emptied in two or three days. Then the ice crept back and it began again. The deposits speak of a hundred floods or more, one about every 35 to 55 years. The last was about 13,000 years ago.',
      ],
    },
    {
      title: 'How it moved',
      text: [
        'The Grand Coulee was there first. The ice had pushed the Columbia out of its bed, and the river had begun a new one 80 km long across the lava. The floods made a drain of it.',
        'They did not wear the basalt down so much as take it apart. Water moving at that speed pulls whole [columns](basalt-columns) out of their sockets, like teeth. The falls [ate their way upstream](retreat) for about 32 km, leaving the Lower Grand Coulee behind them. When the ice melted, the Columbia went home to its old valley. The falls stopped where they were.',
        'At full flood there was not much to see. The water over the lip was so deep that the cliff made only a wrinkle in the surface. It was a proper waterfall just at the end of each flood, for a little while.',
        'The peoples of the Columbia also say that the river once ran here. In the story that Clara Moore, a Sanpoil, told in 1950, Coyote took it away.',
      ],
    },
    {
      title: 'An idea too big',
      text: [
        'J Harlen Bretz proposed in 1923 that one enormous flood had carved this country. He was asked where the water had come from and could not say. Joseph Pardee of the Geological Survey could. In 1910 he had found the old shorelines of the lake above Missoula. Some thirty years later he described ripples of gravel 9 to 15 m high on its floor, which only a lake leaving in a hurry could have made. Satellite pictures finished the argument in the 1970s.',
      ],
    },
  ],
  technical: [
    {
      title: 'How deep was it?',
      formula: 'critical-depth',
      text: [
        'Estimates of the speed run from 45 miles an hour to 80, or 20 to 36 m/s. Water that tips over a lip crosses it at about √(9.81 × depth). For 20 m/s it has to be 20² / 9.81 = 41 m deep, and for 36 m/s 36² / 9.81 = 132 m. That is more than the height of the cliff. With the water as deep above as the drop is high, and the coulee below filled as well, the cliff could make no more than a dip.',
      ],
    },
  ],
  see: ['retreat', 'palouse', 'dettifoss', 'celilo', 'great-falls-missouri', 'niagara'],
  sources: [
    { title: 'Ice Age Floods in Washington', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/file/8449' },
    { title: 'The Channeled Scablands of Eastern Washington: The Geologic Story of the Spokane Flood', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/gip/70007447/report.pdf' },
    { title: 'Formed by Megafloods, This Place Fooled Scientists for Decades', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/history/article/channeled-scablands' },
    { title: 'Upper Columbia River Book of Legends (story 40, told by Clara Moore, 1950)', publisher: 'Confederated Tribes of the Colville Reservation', url: 'https://www.bpa.gov/-/media/Aep/environmental-initiatives/cultural-resources/book-of-legends-2024.pdf' },
    { title: 'Sun Lakes-Dry Falls State Park', publisher: 'National Park Service', url: 'https://www.nps.gov/places/sun-lakes-dry-falls-state-park.htm' },
    { title: 'Ice Age Floods', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/000/ice-age-floods.htm' },
    { title: 'People - Ice Age Floods National Geologic Trail', publisher: 'National Park Service', url: 'https://www.nps.gov/iafl/learn/historyculture/people.htm' },
  ],
}

const palouse: Fall = {
  id: 'palouse',
  title: 'Palouse Falls',
  subject: 'falls',
  summary: 'A river moved by Ice Age floods, dropping into a round bowl of basalt.',
  place: 'Near Washtucna, Washington, United States',
  region: 'north-america',
  at: [46.664, -118.224],
  river: 'Palouse River',
  height: feet(198),
  notes: { height: 'Published figures run from 180 to 200 ft.' },
  kind: 'Plunge',
  rock: 'Columnar basalt',
  names: 'Aputaput (Palus) and Ipeluut tikem are both recorded',
  text: [
    {
      title: 'A river in shoes too big for it',
      text: [
        'The bowl under Palouse Falls is far too large for the stream that drops into it. So is the canyon below. Neither is the river’s work.',
        'The Palouse used to turn west and reach the Columbia another way. [Ice Age floods](dry-falls) broke over the divide and cut a shorter road straight down to the Snake, through solid basalt. The river took it. The new fall then worked its way back upstream for 8 to 10 km, a few days at a time, while the floods lasted. The river of today is too weak to go on with it. Of all the falls that the floods made, it is one of the last with water in it.',
        'The path from the rim to the canyon floor goes down through twelve million years.',
        'The Palus, whose homeland this is, call the fall Aputaput, “falling water”. In their tradition the canyon was torn open by Beaver as he fled from giant brothers, and his claw marks are still on the walls.',
      ],
    },
    {
      title: 'Drip and torrent',
      text: [
        'The river drains wheat fields, not mountains. Its average is 17 m³/s at the gauge upstream, but three quarters of the year’s water comes from January to April, and that is when to come. August averages just under 1. In 1968 the gauge read nothing at all for the first half of that month, and nothing again at the end of it.',
        'The other end of the scale was 4 February 1963, with 950 m³/s, more than fifty times the average.',
      ],
    },
  ],
  see: ['dry-falls', 'basalt-columns', 'retreat', 'seasons'],
  sources: [
    { title: 'Ice Age Floods in Washington', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/file/8449' },
    { title: 'An Exquisite Scar', publisher: 'Washington State Magazine, Washington State University', url: 'https://magazine.wsu.edu/2004/08/01/an-exquisite-scar/' },
    { title: 'Palouse River at Hooper, Water Resources Data 2002', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/wdr/WDR-WA-02-1/data/13351000.2002.sw.pdf' },
    { title: 'Cultural Landscapes: People of the Land', publisher: 'Confederated Tribes of the Colville Reservation', url: 'https://www.bpa.gov/-/media/Aep/environmental-initiatives/cultural-resources/cct-landscape-people-of-the-land-brochure-2013.pdf' },
    { title: 'Palouse Falls', publisher: 'Spokane Historical (Eastern Washington University)', url: 'https://spokanehistorical.org/items/show/428' },
    { title: 'Palouse Falls State Park', publisher: 'National Park Service', url: 'https://www.nps.gov/places/palouse-falls-state-park.htm' },
    { title: 'Palouse Falls: a natural site of wonder (23 May 2016)', publisher: 'The Columbian', url: 'https://www.columbian.com/news/2016/may/23/palouse-falls-a-natural-site-of-wonder/' },
  ],
}

const horsetailYosemite: Fall = {
  id: 'horsetail-yosemite',
  title: 'Horsetail Fall',
  subject: 'falls',
  summary: 'A thread of winter water on El Capitan that can glow orange at sunset in the second half of February.',
  place: 'Yosemite Valley, California, United States',
  region: 'north-america',
  at: [37.729, -119.628],
  river: 'A small seasonal stream',
  height: [feet(1000), feet(1280)],
  notes: { height: 'The Park Service gives the lower figure. A database that uses laser surveys gives the higher.' },
  kind: 'Ribbon',
  rock: 'Granite of El Capitan',
  text: [
    {
      title: 'Sunlight, not fire',
      text: [
        'For fifty weeks of the year nobody looks at it. Horsetail Fall slips over the east edge of El Capitan from December to April, a few meters wide, and is easy to miss. Then, for about two weeks in mid to late February, the setting sun lines up with that edge. The rest of the cliff is already in shadow. If the sky is clear and the water is running, light comes through the spray from the side and the fall glows orange, for a few minutes, as if something were burning up there.',
        'It fails more often than it works. A little haze in the west is enough to spoil it. So is a dry winter, since the stream is fed by a very small patch of snow. In some years it happens on one evening or two. Warmer winters bring less snow to that patch, and the park expects the sight to become rarer.',
        'Many people call the glow a “firefall”. The park keeps that word for the bonfire that used to be pushed off Glacier Point, across the valley, for the guests below. That ended in 1968. This one needs nobody to light it. For a waterfall with a real flame behind it go to [Eternal Flame Falls](eternal-flame).',
      ],
    },
    {
      title: 'Crowds',
      text: [
        'Galen Rowell’s color photograph of 1973 began it. On 19 February 2022 the park counted 2,433 people there to watch. In February 2026 most of them had to park 1.5 miles, or 2.4 km, away, and whole stretches of the river bank were shut. Bring a lamp for the walk back.',
      ],
    },
  ],
  technical: [
    {
      title: 'Why only in February',
      text: [
        'The sun sets due west at the equinoxes and farthest south at midwinter. At 37.7° north it goes down at an azimuth whose cosine is sin(δ) / cos(37.7°), where δ is the sun’s height above the equator that day. In the third week of February δ is about −11°, so cos A = −0.191 / 0.791 = −0.241 and the sun sets at 256°, or 14° south of west. The cliff edge does the rest: a little earlier in the year the light is blocked, and a little later it falls on the whole face.',
        'The sun stands at the same place on its way south, in the third week of October. There is no water then.',
      ],
    },
  ],
  see: ['yosemite', 'bridalveil', 'seasons', 'spray-bow'],
  sources: [
    { title: 'Horsetail Fall', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/horsetailfall.htm' },
    { title: 'Waterfalls', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/waterfalls.htm' },
    { title: 'Horsetail Fall (park blog, 22 February 2013)', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/blogs/horsetail-fall.htm' },
    { title: 'Yosemite Horsetail Fall \'Firefall\': What you need to know', publisher: 'Yosemite Conservancy', url: 'https://yosemite.org/horsetail-fall/' },
    { title: 'Horsetail Falls, California, United States', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Horsetail-Falls-90' },
    { title: 'The original Yosemite Firefall', publisher: 'History.com', url: 'https://www.history.com/articles/firefall-yosemite-national-park' },
    { title: 'Geology', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/learn/nature/geology.htm' },
  ],
}

const bridalveil: Fall = {
  id: 'bridalveil',
  title: 'Bridalveil Fall',
  subject: 'falls',
  summary: 'A fall light enough for the valley wind to carry away.',
  place: 'Yosemite Valley, California, United States',
  region: 'north-america',
  at: [37.717, -119.647],
  river: 'Bridalveil Creek',
  height: feet(620),
  kind: 'Plunge',
  rock: 'Granite of the Sierra Nevada',
  names: 'Pohono (Southern Sierra Miwuk)',
  text: [
    {
      title: 'Blown about',
      text: [
        'When the creek is low, the wind pushes the fall sideways and lifts some of it back up as [spray](spray), and it may never reach the rocks straight below. In May it is too heavy for that and only soaks the visitors. It runs all year, which [Yosemite Falls](yosemite) up the valley cannot.',
        'John Muir found a place 30 m up the rubble on the west side, from which you can look up along the underside of the water. It shoots clear of the edge, carried by its run down the slope above, and there is sky between it and the rock. He saw that the underside was grooved and streaked. That is what [water does as it breaks up](falling).',
      ],
    },
    {
      title: 'A valley cut off',
      text: [
        'The creek comes some 16 km down from Ostrander Lake, the one small lake at its head. Ice cut the main valley much deeper than the creek could cut its own. The creek’s gulch now ends in the air, a clear case of a [hanging valley](hanging-valley). The edge itself is one massive sheet of fine-grained granite.',
        'The last glacier in the valley ended a little below here, some 20,000 years ago, and was still 120 to 150 m thick as it passed. François Matthes, in the big survey report of 1930, worked out what that did to the fall. It leaped from the same edge as now and dropped out of sight, into a shaft that the water had melted for itself in the side of the glacier.',
      ],
    },
    {
      title: 'Pohono',
      text: [
        'The Southern Sierra Miwuk name is Pohono. A huckleberry patch, a puffing wind and the spirit of an evil wind have all been offered as its meaning. The English name was suggested in 1856, for the lacy look of late summer.',
      ],
    },
  ],
  technical: [
    {
      title: 'How far a breeze carries it',
      formula: 'drop-speed',
      text: [
        'Drops 1 mm across fall at about 4 m/s once the air has slowed them. From 189 m they need 189 / 4 = 47 seconds. A breeze of 4 m/s moves them as far sideways in that time as they fall, 189 m, so the fall leans at 45 degrees. Where the cliff turns the breeze upward at 4 m/s they do not come down at all.',
      ],
    },
  ],
  see: ['hanging-valley', 'yosemite', 'spray', 'falling', 'staubbach'],
  sources: [
    { title: 'Bridalveil Fall Viewing Area', publisher: 'National Park Service', url: 'https://www.nps.gov/places/000/bridalveil-fall.htm' },
    { title: 'Geologic History of the Yosemite Valley (Professional Paper 160, F. E. Matthes, 1930)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/pp/0160/report.pdf' },
    { title: 'Waterfalls', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/waterfalls.htm' },
    { title: 'Geology Tour, Origin of Yosemite Falls', publisher: 'National Park Service', url: 'https://www.nps.gov/places/000/geology-tour-origin-of-yosemite-falls-stop-2.htm' },
    { title: 'Protecting Pohono: The Restoration of Bridalveil Fall', publisher: 'Yosemite Conservancy', url: 'https://yosemite.org/protecting-pohono-bridalveil-fall/' },
    { title: 'John Muir, The Yosemite (1912)', publisher: 'The Century Co. (Project Gutenberg)', url: 'https://www.gutenberg.org/ebooks/7091' },
    { title: 'R. J. Hartesveldt, Yosemite Valley Place Names (1955)', publisher: 'Yosemite Online Library (reprint of Hartesveldt)', url: 'http://www.yosemite.ca.us/library/yosemite_valley_place_names/' },
  ],
}

const akaka: Fall = {
  id: 'akaka',
  title: 'ʻAkaka Falls',
  subject: 'falls',
  summary: 'One free drop of 135 m down the side of a young volcano.',
  place: 'Near Honomū, Hawaiʻi, United States',
  region: 'north-america',
  at: [19.854, -155.154],
  river: 'Kolekole Stream',
  height: feet(442),
  kind: 'Plunge',
  rock: 'Lava flows of Mauna Kea',
  text: [
    {
      title: 'One long drop',
      text: [
        'The stream falls 135 m at a single step. That is about 35 percent of all the height it loses from there to the sea. A paved loop of 0.4 mile, or 640 m, leads to views of it and of Kahūnā Falls, a little way downstream.',
        'Kolekole Stream never dries up. Its name means “raw, scarred”. It gathers the water of 60 square km, a long narrow strip that starts at 3,449 m, high on the volcano.',
        'A native goby 7 cm long, the ʻoʻopu ʻalamoʻo, climbs the wet rock beside the water and lives above the falls.',
      ],
    },
    {
      title: 'A young mountain, already cut',
      text: [
        'Mauna Kea built most of the ground here with lava between about 250,000 and 65,000 years ago. By the standards of this book that is yesterday. [Jog Falls](jog) drops past rock ten thousand times older. Up to 7.6 m of rain a year falls on the slope above Hilo, a few miles south, and the streams have sawn this side of the mountain into deep channels that end at the sea cliffs.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'No scene stands for ʻAkaka. For a tall thread that wind can push about, load [Angel Falls](scene:Angel Falls) and raise the [crosswind](control:wind).',
      ],
    },
  ],
  technical: [
    {
      title: 'A slip in the units',
      text: [
        'The volcano observatory once wrote that 70 cubic meters of water a second go over ʻAkaka, and gave the same flow as 18,000 gallons a minute. Both cannot be right. A gallon is 3.785 liters, so 18,000 of them a minute is 68 m³ a minute, or 1.1 m³/s. Seventy a second would be a fifth of the [Rhine](rhine). The writer must have meant 70 cubic meters a minute.',
        'At 1.1 m³/s the fall carries 1,000 × 9.81 × 1.1 × 135 = 1.5 MW.',
      ],
    },
  ],
  see: ['falling', 'measuring', 'ruby-falls', 'wallaman', 'behind-the-fall', 'jog'],
  sources: [
    { title: 'ʻAkaka Falls State Park', publisher: 'Hawaiʻi Department of Land and Natural Resources, Division of State Parks', url: 'https://dlnr.hawaii.gov/dsp/parks/hawaii/akaka-falls-state-park/' },
    { title: 'Volcano Watch — Flowing Lava Falls Hard to Observe (29 October 1998)', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/news/volcano-watch-flowing-lava-falls-hard-observe' },
    { title: 'Kolekole, Hawaiʻi (Atlas of Hawaiian Watersheds and Their Aquatic Resources)', publisher: 'Hawaiʻi Division of Aquatic Resources and Bishop Museum', url: 'https://hawaiiwatershedatlas.com/watersheds/hawaii/82033.pdf' },
    { title: 'E. W. Wolfe and others, The geology and petrology of Mauna Kea volcano, Hawaii (Professional Paper 1557)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/pp/1557/report.pdf' },
    { title: 'Atlas of natural hazards in the Hawaiian coastal zone: Hawaii (Map I-2761)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/imap/i2761/sections/6_Hawaii.pdf' },
    { title: 'Lentipes concolor, Oopu Alamoo', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/6343' },
    { title: 'Adaptation (About Streams)', publisher: 'Hawaiʻi Division of Aquatic Resources', url: 'https://dlnr.hawaii.gov/dar/habitat/about-streams/adaptation/' },
  ],
}

const cumberland: Fall = {
  id: 'cumberland',
  title: 'Cumberland Falls',
  subject: 'falls',
  summary: 'A broad river fall in Kentucky, known for its moonbow.',
  place: 'Near Corbin, Kentucky, United States',
  region: 'north-america',
  at: [36.838, -84.344],
  river: 'Cumberland River',
  height: feet(68),
  width: feet(125),
  flow: 92,
  notes: { flow: 'Mean at the gauge by the falls. Floods have passed 1,600, and the driest day on record had 0.1.' },
  kind: 'Curtain',
  rock: 'Rockcastle conglomerate, a pebbly sandstone',
  text: [
    {
      title: 'Held up by pebbles',
      text: [
        'A hard, pebbly sandstone holds the lip. It lies in the rocks of the plateau like a tilted shelf. The falls began where that shelf comes out of a hilltop near Burnside, some 64 km away by river. The shale under it wore away, the edge broke, and the river has cut its way back to here, lower into the shelf all the time. The gorge is the track.',
        'By now the shale is far below and out of reach. What keeps the fall going is that some layers of the same sandstone are harder than others.',
      ],
    },
    {
      title: 'The moonbow',
      text: [
        'The river turns north here, and the moon stands in the south. So on a clear night near the full moon you can stand with the moon at your back and the mist in front, and see a [bow](spray-bow), white or faintly colored. It works for about two days on each side of the full moon. The state’s historians say that it is at its best when the moon is low, before midnight.',
        'It is often called the only one in the Western Hemisphere, and the tourist office says one of two in the world. It is neither. [Yosemite Falls](yosemite) has them, and any fall can that has mist and a clear view of the moon. What is rare is a fall that faces the right way all year.',
      ],
    },
    {
      title: 'Trickle and flood',
      text: [
        'The mean is 92 m³/s, but few days are average ones. On the driest in the record the river brought 0.1 m³/s, which is a garden stream. On 28 January 1918 it brought 1,690.',
        'In the 1920s a power company planned a dam above the falls and a tunnel to carry the river around them. After a long fight in the newspapers T. Coleman du Pont offered to buy the land for Kentucky, and in 1931 it became a state park.',
      ],
    },
  ],
  technical: [
    {
      title: 'When the moon is low enough',
      formula: 'bow',
      text: [
        'A bow is a ring 42 degrees away from the point opposite the light. If the moon stands higher than 42 degrees, the whole ring is below the horizon, and only someone looking down into the mist can see any of it. At 36.8° north a full moon in June climbs no higher than about 90 − 36.8 − 23.4 = 30 degrees, and may show a bow all night. A full moon in December reaches about 77, and only its rising and setting hours will do.',
      ],
    },
  ],
  diagram: 'bow',
  see: ['spray-bow', 'retreat', 'hydropower', 'yosemite', 'victoria'],
  sources: [
    { title: 'Cumberland Falls Moonbow', publisher: 'Kentucky Historical Society (ExploreKYHistory)', url: 'https://explorekyhistory.ky.gov/items/show/727' },
    { title: 'Geology of Kentucky, Chapter 20: Natural and Scenic Features (A. C. McFarlan)', publisher: 'University of Kentucky book, online edition of the Kentucky Paleontological Society', url: 'https://www.uky.edu/OtherOrgs/KPS/goky/pages/gokych20.htm' },
    { title: 'Cumberland Falls', publisher: 'Kentucky Department of Tourism', url: 'https://www.kentuckytourism.com/places-to-go/natural-attractions/cumberland-falls' },
    { title: 'Civilian Conservation Corps at Cumberland Falls', publisher: 'Kentucky Historical Society (ExploreKYHistory)', url: 'https://explorekyhistory.ky.gov/items/show/730' },
    { title: 'If not for DuPont in the 1920\'s, Cumberland Falls might have been eliminated to make hydro-electric dam', publisher: 'The News Journal (Corbin, Kentucky)', url: 'https://thenewsjournal.net/if-not-for-dupont-in-the-1920s-cumberland-falls-might-have-been-eliminated-to-make-hydro-electric-dam/' },
    { title: 'Lower Yosemite Fall Viewing Area', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/yosemite-falls.htm' },
    { title: 'Annual mean flow, gauge 03404500, Cumberland River at Cumberland Falls', publisher: 'U.S. Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=03404500&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
    { title: 'N. G. Huffman, Hanging the Moonbow: Tom Wallace and the Cumberland Falls Fight, 1926–1931', publisher: 'University of Louisville', url: 'https://ir.library.louisville.edu/etd/648/' },
  ],
}

const celilo: Fall = {
  id: 'celilo',
  title: 'Celilo Falls',
  subject: 'falls',
  summary: 'The great fishing falls of the Columbia, under a reservoir since 1957.',
  place: 'Near The Dalles, Oregon and Washington, United States',
  region: 'north-america',
  at: [45.649, -120.978],
  river: 'Columbia River',
  height: 12,
  notes: { height: 'In all, over a long reach. The largest single step was about 6 m. Now drowned.' },
  kind: 'Drowned falls',
  rock: 'Columbia River basalt',
  names: 'Wyam (Sahaptin)',
  text: [
    {
      title: 'A river through a slot',
      text: [
        'A river as large as the Columbia should not fit through a gap 45 m wide. Below Celilo it did. It came over the falls in a wide arc and went straight into a slot in the basalt.',
        'Every salmon bound for the upper river had to come up through that and then up the falls, close to the rock. So people stood on the rock and fished, here and along the narrows below, for more than 10,000 years. Wyam, the name of the place, is said by some to mean “echo of falling water”.',
      ],
    },
    {
      title: 'The falls that vanished every spring',
      text: [
        'Lewis and Clark came down the river in October 1805, at low water. They found a first drop of 6 m, a second of 2.4 m and more below. Patrick Gass, of their party, made the whole of it 37 ft 8 in, or 11.5 m, spread over about a kilometer.',
        'They also noticed the marks of high water on the walls and understood what they meant. In the spring flood the narrows below could not pass the river, the water backed up, and the falls nearly disappeared. That, they wrote, was how the salmon got past. The tribes’ fish commission says that in such a flood ten times as much water came through as goes over [Niagara](niagara) today.',
      ],
    },
    {
      title: '10 March 1957',
      text: [
        'The dam at The Dalles was one of a row that made the river a staircase of lakes. Its gates closed at ten in the morning on 10 March 1957. At least 10,000 people watched from the hills. Four and a half hours later the falls were a lake.',
        'The government paid 26.9 million dollars to the Yakama, Warm Springs, Umatilla and Nez Perce for the drowned fishing places. It did not buy their treaty right to fish.',
      ],
    },
    {
      title: 'Still there',
      text: [
        'Many people believed that the falls had been blown up while the dam was being built. In 2007 the Army’s engineers sent a boat with sonar. The pictures, released the next year, show the falls whole on the floor of the lake.',
      ],
    },
  ],
  see: ['kettle-falls', 'willamette', 'guaira', 'churchill', 'hydropower', 'dry-falls'],
  sources: [
    { title: 'Celilo Falls', publisher: 'Columbia River Inter-Tribal Fish Commission', url: 'https://critfc.org/salmon-culture/tribal-salmon-culture/celilo-falls/' },
    { title: 'Celilo Falls disappears in hours after The Dalles Dam floodgates are closed on March 10, 1957.', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/file/10010' },
    { title: 'Celilo Falls (Columbia River history)', publisher: 'Northwest Power and Conservation Council', url: 'https://www.nwcouncil.org/reports/columbia-river-history/celilofalls/' },
    { title: '"Great Falls of the Columbia" (Lewis and Clark journals, 23 October 1805)', publisher: 'U.S. Geological Survey, Cascades Volcano Observatory', url: 'https://volcanoes.usgs.gov/observatories/cvo/Historical/LewisClark/volcanoes_lewis_clark_october_23_1805.shtml' },
    { title: 'Sonar shows falls still intact (29 November 2008)', publisher: 'The Spokesman-Review', url: 'https://www.spokesman.com/stories/2008/nov/29/sonar-shows-falls-still-intact/' },
  ],
}

const montmorency: Fall = {
  id: 'montmorency',
  title: 'Montmorency Falls',
  subject: 'falls',
  summary: 'A drop straight into the St. Lawrence, with a cone of ice each winter.',
  place: 'Québec City, Quebec, Canada',
  region: 'north-america',
  at: [46.891, -71.147],
  river: 'Montmorency River',
  height: [83, 85],
  notes: { height: 'The province gives 83 m, an encyclopedia 84 and the place-names office 85.' },
  kind: 'Plunge down a fault',
  rock: 'Gneiss capped by limestone, faulted against shale and sandstone',
  text: [
    {
      title: 'Down the fault',
      text: [
        'The river is 100 km long and saves its one big gesture for the last few hundred meters. It drops 83 to 85 m, about 30 m more than Niagara, and is in the St. Lawrence almost at once.',
        'It comes down the plane of a fault. On the northwest side stands gneiss more than a billion years old, with limestone lying flat on top. The southeast side sank, so there the river meets shale and sandstone, softer rock that once lay above the limestone. A [fall](knickpoint) that starts at a fault has a wall ready made. The river only had to find it.',
        'After the ice left, about 12,000 years ago, the land was still pressed down by its weight and the sea came in. It stayed for some 3,000 years and left blue-gray clay and pale sand, in places 180 m above the sea of today. Then the land rose again and the sea drained away. That was 8,700 years ago.',
      ],
    },
    {
      title: 'The sugarloaf',
      text: [
        'In winter the spray [freezes](freezing) into a cone at the foot, the pain de sucre or sugarloaf. A dealer’s note on an old painting makes it a hill of 30 ft. The Canadian Encyclopedia says 30 m or more. Both may have been right, in different winters. In the 19th century people drove out from Québec by sleigh to climb it and slide down.',
      ],
    },
    {
      title: 'Name, bridge and lamps',
      text: [
        'Samuel de Champlain named the falls for a Montmorency. The city of Québec and the province’s place-names office say Charles, the admiral of France. The Canadian Encyclopedia says Henri, the duke.',
        'A suspension bridge once crossed just above the lip. On 30 April 1856 it fell, and people were lost over the edge. The towers still stand, next to those of the footbridge that is there now.',
        'At the end of September 1885 current from a small station here lit 34 arc lamps on Dufferin Terrace in Québec City. The two places are 10 km apart on the map. The city says that the line was 12 km long, Hydro-Québec some 30, and both that nobody in the country had sent power so far.',
        'Close by, a thin fall called La Dame Blanche comes out of the ground at the top of the same cliff.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the river can do',
      text: [
        'The Montmorency drains 1,100 km². Québec’s flood tables, from fifty years of measurements, put the highest day of an ordinary year at 337 m³/s and the highest day of a century at 567. Over 84 m, the ordinary one is 337 × 9.81 × 84 = 278 MW for a day. Divide it by the area and each square kilometer has sent 0.31 m³ a second, which is 26 mm of water over the whole valley between one midnight and the next.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'No scene stands for Montmorency, but [Ice Cathedral](scene:Ice Cathedral) and the [Icicle Studio](app:icicle) are close to its winter. Lower the [air temperature](control:airTemp), give the ice more [hours](control:iceHours), and see how long it takes to make something worth sliding down.',
      ],
    },
  ],
  diagram: 'falling',
  see: ['freezing', 'hydropower', 'niagara', 'churchill'],
  sources: [
    { title: 'Chute Montmorency', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/chute-montmorency' },
    { title: 'La chute Montmorency : son histoire géologique', publisher: 'Géologie Québec (Gouvernement du Québec)', url: 'https://gq.mines.gouv.qc.ca/geologie-pour-tous/la-chute-montmorency-son-histoire-geologique/' },
    { title: 'Chute Montmorency (fiche toponymique)', publisher: 'Commission de toponymie du Québec', url: 'https://toponymie.gouv.qc.ca/ct/ToposWeb/Fiche.aspx?no_seq=42134' },
    { title: 'Chute Montmorency', publisher: 'Ville de Québec', url: 'https://www.ville.quebec.qc.ca/citoyens/patrimoine/quartiers/montmorency/interet/chute-montmorency.aspx' },
    { title: 'Chute de la Dame blanche', publisher: 'Ville de Québec', url: 'https://www.ville.quebec.qc.ca/citoyens/patrimoine/quartiers/montmorency/interet/chute-de-la-dame-blanche.aspx' },
    { title: 'History of electricity in Québec: Early years', publisher: 'Hydro-Québec', url: 'https://hydroquebec.com/history-electricity-in-quebec/timeline/early-years.html' },
    { title: 'Bridge 1526: Montmorency Falls, failed April 30, 1856', publisher: 'Bridgemeister', url: 'https://www.bridgemeister.com/bridge.php?bid=1526' },
    { title: 'Travel and Tourism in Wilkinson’s 19th Century Watercolour', publisher: 'Galerie Alan Klinkhoff', url: 'https://www.klinkhoff.ca/blog/category/1/6028/' },
    { title: 'Débits de crue aux stations hydrométriques du Québec', publisher: 'Centre d’expertise hydrique du Québec', url: 'https://cehq.gouv.qc.ca/debits-crues/tableau-debits-crues.pdf' },
  ],
}

const churchill: Fall = {
  id: 'churchill',
  title: 'Churchill Falls',
  subject: 'falls',
  summary: 'Once a roaring fall in Labrador, now a trickle, its river sent to a giant power station.',
  place: 'Labrador, Canada',
  region: 'north-america',
  at: [53.595, -64.308],
  river: 'Churchill River',
  height: 75,
  notes: { height: 'The main fall. The power station uses a head of 312 m along the whole reach.' },
  kind: 'Diverted falls',
  names: 'Patshishetshuanau and Mishta-Paushtikᵘ (Innu)',
  text: [
    {
      title: 'Place of clouds',
      text: [
        'An average of nearly 1,400 m³/s used to go over a drop of 75 m here, and it could be heard 16 km away. The Innu have two names for the fall. Mishta-Paushtikᵘ means big falls. Patshishetshuanau means the place where the current makes clouds.',
        'In 1839 John McLean of the Hudson’s Bay Company came down the river by canoe. He found it 370 to 550 m wide above the falls and squeezed to 46 at the lip. The solid rock shook under his feet, 60 m above the gulf. The cloud could be seen from far off, and the fall itself hardly at all, because the canyon turns a corner right below it.',
        'McLean also looked at the canyon, 48 km of it, and wondered whether the fall had dug it by [moving back](retreat). In rock that hard, the book says, it might have taken millions of years, and the mind shrinks from the thought.',
      ],
    },
    {
      title: 'Turned off',
      text: [
        'In 1965 Premier Joseph Smallwood renamed the river for Winston Churchill, and the falls took the name too. The river was held back upstream with 88 dikes, 9 m high on average, and led to a power station underground. The first power went to Montreal on 6 December 1971. The station is rated at 5,428 MW. What is left of the falls is a trickle.',
        'Nobody had asked the Innu, whose camps and graves went under the reservoir. In June 2025 Hydro-Québec agreed in principle to pay them 87 million dollars over 16 years.',
      ],
    },
  ],
  technical: [
    {
      title: 'Checking the rating',
      text: [
        'The station has a net head of 312.4 m, and the long-term mean flow is 1,387.5 m³/s. At 90 percent efficiency that gives about 3,830 MW around the clock. The rated 5,428 MW is higher because the reservoir lets the turbines run above the mean flow when power is wanted and below it at other times. Try both in [Power from a fall](diagram:power).',
        'The fall alone was 75 m of that head. The same water over it carried 1,387.5 × 9.81 × 75 = 1,021 MW, about a third of what [Niagara](niagara) had before anybody took water from it. The other three quarters were in the rapids above and the canyon below, and to an engineer those are just as good.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Turbine House](scene:Turbine House) shows where such a river goes. For the falls themselves, open any scene you like and pull the [flow](control:flow) down to almost nothing. The rock stays, and the cloud is gone.',
      ],
    },
  ],
  diagram: 'power',
  see: ['hydropower', 'guaira', 'snoqualmie', 'celilo'],
  sources: [
    { title: 'Churchill Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/churchill-falls' },
    { title: 'Churchill River (Labrador)', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/churchill-river-labrador' },
    { title: 'The Power of Names - Pepamuteiati nitassinat: As we walk across our land', publisher: 'Innu Places (Innu place-names project)', url: 'https://innuplaces.ca/the-power-of-names/' },
    { title: 'Celebrating 50 years since the first delivery of power at the Churchill Falls Generating Station', publisher: 'Newfoundland and Labrador Hydro', url: 'https://nlhydro.com/celebrating-50-years-since-the-first-delivery-of-power-at-the-churchill-falls-generating-station/' },
    { title: 'Churchill Falls: engineering and specifications', publisher: 'IEEE Canada', url: 'https://ewh.ieee.org/reg/7/millennium/churchill/cf_engineering.html' },
    { title: 'Notes of a Twenty-Five Years’ Service in the Hudson’s Bay Territory, volume II (1849)', publisher: 'John McLean, at Project Gutenberg', url: 'https://www.gutenberg.org/files/16864/16864.txt' },
    { title: 'Fifty Years Past Due (news release, 6 October 2020)', publisher: 'Innu Nation, kept by the Peary-MacMillan Arctic Museum', url: 'https://www.bowdoin.edu/arctic-museum/pdf/10_06_20_innu_nation_news_release.pdf' },
    { title: 'Innu land rights: the damming of the Churchill', publisher: 'Cultural Survival Quarterly', url: 'https://www.culturalsurvival.org/publications/cultural-survival-quarterly/new-cultural-survival-advocacy-campaign-innu-land-rights' },
    { title: 'Innu Nation and Hydro-Québec come to a reconciliation and collaboration agreement (20 June 2025)', publisher: 'Hydro-Québec', url: 'https://news.hydroquebec.com/news/press-releases/all-quebec/innu-nation-hydro-quebec-come-reconciliation-collaboration-agreement.html' },
  ],
}

const takakkaw: Fall = {
  id: 'takakkaw',
  title: 'Takakkaw Falls',
  subject: 'falls',
  summary: 'Glacier water from a hanging valley high in the Rockies.',
  place: 'Yoho National Park, British Columbia, Canada',
  region: 'north-america',
  at: [51.5, -116.473],
  river: 'Meltwater of the Daly Glacier',
  height: [feet(992), feet(1248)],
  drop: feet(853),
  notes: { drop: 'The largest step, from the laser survey. An encyclopedia gives 254 m for the whole fall.', height: 'A laser survey gives the lower figure. Parks Canada gave 1,248 ft in 1965 and gives 373 m now.' },
  kind: 'Plunge with steps',
  text: [
    {
      title: 'From ice to river',
      text: [
        'Come in the afternoon. The water of Takakkaw is snow and ice that the sun has been working on. It melts off the Daly and Niles glaciers, gathers in a small lake and runs down a U-shaped [hanging valley](hanging-valley) to the edge of the Yoho Valley. The falls run fullest from July to September, and within each of those days in the middle and late afternoon, when the sun has had time to work and the water time to arrive. In winter very little comes.',
        'The big glacier in the main valley cut deeper than the small one at the side. When both had melted, the small valley was left with its mouth in the air.',
        'Two of the four steps are hidden. Before it reaches the edge, the stream drops through a slot too narrow to see into from below, and some of it runs through holes and tunnels that it has dissolved in the rock. Then comes the main drop of 260 m, and at the end a stair of 29 m.',
      ],
    },
    {
      title: 'The kick',
      text: [
        'The stream shoots out of its slot and falls freely for 23 to 30 m. There it hits a ledge. When the river is high the whole of it bounces, and a plume stands out from the cliff by as much as 46 m before it remembers to fall.',
      ],
    },
    {
      title: 'How high?',
      text: [
        'A park brochure of 1965 said 1,248 ft, which is 380 m. A survey around 1972 came to 373 m, and Parks Canada still says so. Two encyclopedias say 254 m, and the province’s office of names has written into its file that this is wrong. In between lies a survey with laser and GPS for a waterfall database. It found 302 m from top to bottom, give or take 15, with 260 m for the largest step. There is also a figure of 1,650 ft in circulation, which counts everything from the lake to the river. See [How falls are measured](measuring).',
        'The name means “it is magnificent”. The province took it from a Cree dictionary. The Encyclopedia of British Columbia says that the word is Stoney.',
      ],
    },
  ],
  technical: [
    {
      title: 'Can water bounce that far?',
      text: [
        'Start from rest and ignore air resistance. After 27 m the water reaches √(2 × 9.81 × 27) = 23 m/s. If the ledge turns all that speed sideways, the plume travels 46 m in 2 seconds and drops another 20 m.',
        'Give the water 3 seconds to cover the same 46 m. A horizontal launch now takes only 15.3 m/s, but the plume drops 44 m. A side view could settle the question. Where the plume stands 46 m out from the wall, how far below the ledge is it? The [angle at which it leaves the rock](launch-angle) matters too.',
      ],
      formula: 'free-fall',
    },
    {
      title: 'On the set',
      text: [
        'No scene copies Takakkaw. The [Set Designer](app:designer) can give a tall thin fall a ledge near the top. The rest is a matter of [flow](control:flow): with little water the ledge only splashes, with more it throws.',
      ],
    },
  ],
  see: ['hanging-valley', 'measuring', 'della', 'krimml'],
  sources: [
    { title: 'Waterfall hikes', publisher: 'Parks Canada', url: 'https://parks.canada.ca/voyage-travel/experiences/sports/randonnee-hiking/chutes-waterfalls' },
    { title: 'Takakkaw Falls (BC Geographical Names record)', publisher: 'BC Geographical Names Office', url: 'https://apps.gov.bc.ca/pub/bcgnws/names/17560.html' },
    { title: 'Takakkaw Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/takakkaw-falls' },
    { title: 'Takakkaw Falls', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/index.php/waterfall/Takakkaw-Falls-2397' },
    { title: 'Takakkaw Falls (Encyclopedia of BC, preview)', publisher: 'KnowBC', url: 'https://www.knowbc.com/limited/Books/Encyclopedia-of-BC/T/Takakkaw-Falls' },
    { title: 'A Province of Waterfalls', publisher: 'British Columbia Magazine', url: 'https://www.bcmag.ca/a-province-of-waterfalls/' },
  ],
}

const helmcken: Fall = {
  id: 'helmcken',
  title: 'Helmcken Falls',
  subject: 'falls',
  summary: 'A clean plunge off a lava plateau, with a volcano of ice in winter.',
  place: 'Wells Gray Provincial Park, British Columbia, Canada',
  region: 'north-america',
  at: [51.954, -120.177],
  river: 'Murtle River',
  height: [feet(450), 145],
  notes: { height: 'An encyclopedia gives 137 m, the visitor center 141 and the park service 145.' },
  kind: 'Plunge',
  rock: 'Layers of old lava',
  text: [
    {
      title: 'Off the plateau',
      text: [
        'The Murtle River runs over flat layers of old lava and off the edge into a round canyon. Upstream at Dawson Falls the lava is about 200,000 years old. The canyon is much younger. It was cut when the glaciers melted, about 10,000 years ago, by water full of stones that peeled the [basalt columns](basalt-columns) off the walls one after another.',
        'The river is no longer the only tool. All winter the spray drifts up into the cracks of the lava. There it freezes, swells and pushes, and pieces come off. That is how the wall behind the falls came to be hollowed out into a huge amphitheater. The falls have made a room for themselves out of mist.',
      ],
    },
    {
      title: 'Spray ice',
      text: [
        'What does not drift away [freezes](freezing) at the foot. By February there is a cone with the river falling into its open top, and in a cold year it stands more than 50 m high. That is a third of the way up. The falls do not stop. They disappear into the crater.',
        'More spray freezes to the overhanging wall beside the falls. A climber who has been up it says that it is like hard Styrofoam. The icicles there break off regularly, and some weigh as much as a bus.',
        'The falls were named in 1913 for John Sebastian Helmcken, a doctor who had gone into politics.',
      ],
    },
  ],
  technical: [
    {
      title: 'The weight of a bus',
      text: [
        'Say 12 tonnes for the bus. Ice weighs 917 kg to the cubic meter, so the icicle holds 13 m³. As a slim cone 1.5 m across at the root, it would be 22 m long. If it lets go 60 m above your head it needs 3.5 seconds and arrives at 34 m/s, about 120 km/h.',
      ],
      formula: 'free-fall',
    },
    {
      title: 'On the set',
      text: [
        '[Under the Overhang](scene:Under the Overhang) has the hollow wall, and [Ice Cathedral](scene:Ice Cathedral) the winter. Lower the [air temperature](control:airTemp) in the first and you have most of Helmcken in January. The crater at the foot is missing.',
      ],
    },
  ],
  see: ['freezing', 'burney', 'behind-the-fall', 'takakkaw', 'basalt-columns'],
  sources: [
    { title: 'Helmcken Falls (BC Geographical Names record)', publisher: 'BC Geographical Names Office', url: 'https://apps.gov.bc.ca/pub/bcgnws/names/29284.html' },
    { title: 'Helmcken Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/helmcken-falls' },
    { title: 'Wells Gray Park: Corridor area', publisher: 'BC Parks', url: 'https://bcparks.ca/wells-gray-park/corridor-area/' },
    { title: 'Helmcken Falls in its Winter Majesty', publisher: 'Wells Gray (local tourism organisation, wellsgray.ca)', url: 'https://wellsgray.ca/things-to-do/ski-snow-ice/winter-waterfalls/' },
    { title: 'Helmcken Falls Viewpoint', publisher: 'Information Wells Gray', url: 'https://wellsgraypark.info/helmcken-falls-viewpoint/' },
    { title: 'Climbing Spray Ice Helmcken Falls', publisher: 'Will Gadd (climber\'s own site)', url: 'https://willgadd.com/climbing-spray-ice-helmcken-falls/' },
    { title: 'Helmcken Falls (Encyclopedia of BC, preview)', publisher: 'KnowBC', url: 'https://www.knowbc.com/limited/Books/Encyclopedia-of-BC/H/Helmcken-Falls' },
    { title: 'A 50-meter ice cone that few have dared to climb', publisher: 'IFLScience', url: 'https://www.iflscience.com/gaze-into-the-cauldron-of-death-a-50-meter-ice-cone-that-few-have-dared-to-climb-82791' },
  ],
}

const della: Fall = {
  id: 'della',
  title: 'Della Falls',
  subject: 'falls',
  summary: 'Three drops from a lake on Vancouver Island, a boat ride and a long walk away.',
  place: 'Strathcona Provincial Park, British Columbia, Canada',
  region: 'north-america',
  at: [49.454, -125.536],
  river: 'Outflow of Della Lake, to Drinkwater Creek',
  height: feet(1443),
  drop: feet(800),
  kind: 'Three steps with hardly a pause',
  text: [
    {
      title: 'Three drops, or one',
      text: [
        'Most of the year the water comes out of Della Lake and down in steps of about 244 m, 61 m and 122 m. After heavy rain they run together into one. The falls live on snow, are at their best in late spring and early summer, and may be down to a trickle by September.',
        'The surveyor N. C. Stewart measured them by triangulation in 1937. The top was at 3,415 ft and the bottom at 1,972, which leaves 1,443 ft, or 440 m. The three steps in the same file add up to 1,400. It does not say where the other 43 went.',
        'The file also calls the falls the highest in Canada, and so do many books. A waterfall database is certain that they are not, by any way of [counting](measuring). It has even heard of a new survey that made them higher, 480 m, and could not confirm it. This encyclopedia leaves the title open.',
      ],
    },
    {
      title: 'Getting there',
      text: [
        'The path starts at the far end of Great Central Lake, and there is no road to it. You cross the lake by boat, 23 to 33 km depending on where you start, and it is known for its afternoon wind. Then you walk 16 km up Drinkwater Creek through rainforest. The trail is usually clear of snow from the middle of May to the middle of September, so the early part of that is the time for both the walk and the water. The first view comes 6 km before the falls.',
        'The falls are named for Della Drinkwater, whose husband Joe had staked claims in these mountains in 1899. The name has been official since 1948.',
      ],
    },
  ],
  technical: [
    {
      title: 'Measuring from the other side',
      text: [
        'Triangulation needs a base line and three angles. Suppose the surveyor stood 1,000 m from the cliff and saw the top at 30 degrees and the foot at 7.8. The height is 1,000 × (tan 30° − tan 7.8°) = 577 − 137 = 440 m. Now let the instrument be wrong by a tenth of a degree at the top. That moves the answer by 2.3 m. The distances here are made up, but the size of the error is not, and it is far smaller than the quarrels over the record.',
      ],
      formula: 'sight',
    },
  ],
  see: ['measuring', 'takakkaw', 'yosemite'],
  sources: [
    { title: 'Della Falls (BC Geographical Names record)', publisher: 'BC Geographical Names Office', url: 'https://apps.gov.bc.ca/pub/bcgnws/names/13779.html' },
    { title: 'Strathcona Park', publisher: 'BC Parks', url: 'https://bcparks.ca/strathcona-park/' },
    { title: 'Della Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/della-falls' },
    { title: 'Della Falls, British Columbia, Canada', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Della-Falls-1890' },
    { title: 'A Look Back: Joe Drinkwater carves a name for himself in the Alberni Valley', publisher: 'Alberni Valley News', url: 'https://albernivalleynews.com/2020/11/28/a-look-back-joe-drinkwater-carves-a-name-for-himself-in-the-alberni-valley/' },
    { title: 'Della Falls Trail: hiking guide', publisher: 'Off Track Travel', url: 'https://offtracktravel.ca/della-falls-hike-and-canoe-vancouver-island/' },
  ],
}

const yellowstoneLower: Fall = {
  id: 'yellowstone-lower',
  title: 'Lower Falls of the Yellowstone',
  subject: 'falls',
  summary: 'The river leaves hard lava for lava cooked soft by hot water.',
  place: 'Yellowstone National Park, Wyoming, United States',
  region: 'north-america',
  at: [44.718, -110.496],
  river: 'Yellowstone River',
  height: feet(308),
  flow: [19, 240],
  notes: { flow: 'Late fall to the peak of the snowmelt' },
  kind: 'Plunge',
  rock: 'Rhyolite lava, altered by hot water downstream',
  text: [
    {
      title: 'Cooked rock',
      text: [
        'The recipe takes 631,000 years. First a volcano empties itself in one eruption and the ground falls into the hole. Then lava rises under the floor and cracks it. About 480,000 years ago more lava pours out, rhyolite, so stiff that each flow is hundreds of feet thick. Hot gas and acid water come up the cracks for a few hundred thousand years, as they do at the mud pots today, and turn the hard lava in one long strip to something close to clay.',
        'Now bring a river across it. The Yellowstone cut the soft strip away and stopped at the edge of the sound rock. That edge is the Lower Falls, 94 m high. The Upper Falls, 33 m, stand on another hard edge a little way upstream. The canyon below is 250 to 350 m deep and still steams in places.',
      ],
    },
    {
      title: 'A young canyon',
      text: [
        'There was a canyon here about 150,000 years ago, a smaller one. Most of the present one seems to be younger than 20,000 years. As the last ice cap melted, dams of ice near Yellowstone Lake may have held the water and let it go, again and again. The lake may also have done it alone. Its floor shows signs of earthquakes that threw waves over the outlet and down the river. The geologists who say so add “possible” to all of it.',
        'The yellow and red of the walls is iron. The park calls it rusting. It is the same change that made the rock soft.',
      ],
    },
    {
      title: 'The green stripe',
      text: [
        'A notch in the lip makes the water deeper at one point. There it leaves the edge in a smooth sheet that stays clear for longer, and you see its own green. Everywhere else it breaks up at once and turns [white](white-water). [Shoot and drop](falling) are at work side by side.',
        'The most water comes with the snowmelt in spring, about 240 m³/s at the peak. By late fall there may be 19.',
        'The yellow walls did not name the river. The name translates a Hidatsa one, Mi tse a-da-zi, Rock Yellow River. It belonged to sandstones far downstream in Montana.',
      ],
    },
  ],
  see: ['white-water', 'seasons', 'niagara', 'retreat', 'falling', 'dettifoss'],
  sources: [
    { title: 'Canyon Village and the Grand Canyon', publisher: 'National Park Service', url: 'https://www.nps.gov/yell/planyourvisit/canyonplan.htm' },
    { title: 'Spectacular waterfalls are an often-hidden gem of Yellowstone National Park', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/observatories/yvo/news/spectacular-waterfalls-are-often-hidden-gem-yellowstone-national-park' },
    { title: 'Frequently Asked Questions', publisher: 'National Park Service', url: 'https://www.nps.gov/yell/faqs.htm' },
    { title: 'Yellowstone, Redstone, Greenstone, Blueschist: what makes rocks so colorful?', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/observatories/yvo/news/yellowstone-redstone-greenstone-blueschist-what-makes-rocks-so-colorful' },
    { title: 'The grand story of the Grand Canyon of the Yellowstone', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/observatories/yvo/news/grand-story-grand-canyon-yellowstone' },
    { title: 'Grand Canyon of the Yellowstone, Artist Point', publisher: 'National Park Service', url: 'https://www.nps.gov/places/000/grand-canyon-of-the-yellowstone-artist-point.htm' },
    { title: 'Grand Canyon of the Yellowstone, Lookout Point', publisher: 'National Park Service', url: 'https://www.nps.gov/places/000/grand-canyon-of-the-yellowstone-lookout-point.htm' },
  ],
}

const shoshone: Fall = {
  id: 'shoshone',
  title: 'Shoshone Falls',
  subject: 'falls',
  summary: 'A horseshoe on the Snake River, left by one flood and shared with the farms.',
  place: 'Twin Falls, Idaho, United States',
  region: 'north-america',
  at: [42.595, -114.401],
  river: 'Snake River',
  height: feet(212),
  width: [feet(900), feet(925)],
  flow: 82,
  notes: { width: 'Along the lip, by two sources', height: 'The usual figure. One database thinks it includes the drop of the power plant, and that the fall itself may be under 200 ft.', flow: 'Mean for 1924 to 2024 at the gauge near Kimberly. Single years ran from 15 to 303.' },
  kind: 'Horseshoe',
  rock: 'Hard, silica-rich volcanic rock',
  names: 'Canadian Falls until 1849',
  text: [
    {
      title: 'Left by a flood',
      text: [
        'Near the end of the Ice Age a lake of 52,000 km² lay over what is now the Utah desert. It rose until it found a low place in its rim, a saddle of loose gravel at Red Rock Pass, and went over. Gravel does not last long as a dam. The top 105 m of the lake, some 5,000 km³ of water, ran off down the Snake. The Great Salt Lake is what stayed behind.',
        'The Bonneville Flood scoured this stretch of canyon and left the falls in its floor. Idaho State University gives dates from 14,500 to 18,000 years ago. Under the lip is an old lava full of silica, massive and hard, and the river has made slow work of it.',
        'Until 1849 they were called the Canadian Falls. In a story of the Shoshone and Bannock, Coyote was carrying fish home in a basket of water, tripped, and piled up rocks to stop what he had spilled. The falls are the last and largest of his dams.',
      ],
    },
    {
      title: 'Switched on at sunrise',
      text: [
        'On 1 March 1905 a man turned a winch at Milner Dam upstream, the river went into the canals, and that night Shoshone Falls went dry. The canals can still take the whole river, and by autumn the rock may be almost bare.',
        'A plant beside the falls has run since 1907 and can give 14.7 MW. In the summer season it owes visitors at least 8.5 m³/s over the lip by day. A federal survey of the plant in 2007 describes how that is done. At about four in the morning the operator turns the machines down, the pool behind the dam fills, and by sunrise there is a waterfall. After sunset it goes back into the pipes.',
        'Come in spring, when the snow melts, to see it with nobody at the switch. A usual spring brings 280 to 340 m³/s. On 21 June 1997 the gauge read 968.',
      ],
    },
    {
      title: 'Where the salmon stopped',
      text: [
        'A salmon in the pool below had swum 990 km up the Snake, and the Columbia before that, and could go no further. Dams far downstream stop the salmon now, long before they see the falls.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Shoshone Falls](scene:Shoshone Falls) is an interpretation. Broken fans of water come down over dark rock at sunset, with the clouds reflected between them. The rock is 6.5 m high. The water takes as long to land as it would from 65 m, the usual figure for the real drop.',
        'You have the operator’s job. The [flow rate](control:flow) goes from a trickle to spring, and the [split](control:split) sets how far the water breaks into fans.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the falls would be worth',
      formula: 'power',
      text: [
        'At its mean of 82 m³/s the river would give 82 × 9.81 × 64.6 = 52,000 kW over this drop, or 52 MW. The plant can make 14.7. The summer minimum of 8.5 m³/s is worth 5.4 MW, more than a third of what the plant can do, and it is given up in the hottest months, when every pump and cooler in the valley is running.',
      ],
    },
  ],
  scenes: ['Shoshone Falls'],
  see: ['hydropower', 'niagara', 'palouse', 'dry-falls', 'snoqualmie'],
  sources: [
    { title: 'Shoshone Falls Scenic Attraction', publisher: 'City of Twin Falls, Parks and Recreation', url: 'https://www.tfid.org/309/Shoshone-Falls' },
    { title: 'Shoshone Falls Park', publisher: 'Visit Southern Idaho (official tourism office)', url: 'https://visitsouthidaho.com/guided-canyon-rim-trail/locations/guided-canyon-rim-trail-shoshone-falls-park/' },
    { title: 'Shoshone Falls', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Shoshone-Falls-3437' },
    { title: 'Malde, The catastrophic late Pleistocene Bonneville Flood in the Snake River Plain (Professional Paper 596)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/0596/report.pdf' },
    { title: 'Digital Geology of Idaho: the Bonneville Flood', publisher: 'Idaho State University', url: 'https://www.isu.edu/digitalgeologyidaho/bonneville/' },
    { title: 'Shoshone Falls: The Niagara of the West', publisher: 'Intermountain Histories (Brigham Young University)', url: 'https://www.intermountainhistories.org/items/show/850' },
    { title: 'Milner Dam', publisher: 'Twin Falls Canal Company', url: 'https://twinfallscanal.com/milner-dam/' },
    { title: 'Shoshone Falls Hydroelectric Project, HAER ID-45', publisher: 'Historic American Engineering Record, National Park Service (Library of Congress)', url: 'https://tile.loc.gov/storage-services/master/pnp/habshaer/id/id0400/id0481/data/id0481data.pdf' },
    { title: 'Hydroelectric plants', publisher: 'Idaho Power', url: 'https://www.idahopower.com/about-us/energy/energy-sources/hydroelectric/hydroelectric-plants/' },
    { title: 'Annual mean flow, gauge 13090000, Snake River near Kimberly', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=13090000&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
    { title: 'Area blocked to salmon in the Columbia Basin', publisher: 'Columbia River Inter-Tribal Fish Commission', url: 'https://critfc.org/tribal-treaty-fishing-rights/policy-support/columbia-river-treaty/area-blocked-salmon-columbia-basin/' },
    { title: 'Salmon Falls and Thousand Springs (Reference Series 184)', publisher: 'Idaho State Historical Society', url: 'https://history.idaho.gov/wp-content/uploads/0184.pdf' },
    { title: 'Peak flows, gauge 13090000, Snake River near Kimberly', publisher: 'United States Geological Survey', url: 'https://nwis.waterdata.usgs.gov/nwis/peak?site_no=13090000&agency_cd=USGS&format=rdb' },
  ],
}

const saintAnthony: Fall = {
  id: 'saint-anthony',
  title: 'St. Anthony Falls',
  subject: 'falls',
  summary: 'Owámniyomni, the fall that walked from St. Paul to Minneapolis and was then held by a wall.',
  place: 'Minneapolis, Minnesota, United States',
  region: 'north-america',
  at: [44.982, -93.259],
  river: 'Mississippi River',
  height: [5, 15],
  flow: 248,
  notes: { height: 'Before 1869. Zebulon Pike made the drop itself 16½ ft, or 5 m. The 50 ft (15 m) often given probably counts the rapids too.', flow: 'The yearly mean of 93 years at the gauge of Brooklyn Park, just upstream.' },
  kind: 'Limestone ledge, now a chute of concrete',
  rock: 'Limestone on soft sandstone',
  names: 'Owámniyomni in Dakota',
  text: [
    {
      title: 'The tunnel',
      text: [
        'On the morning of 4 October 1869 some workers under the Mississippi noticed that they were getting wet. They were digging a tailrace for a mill, 2 m square and already 600 m long, in soft sandstone. The bed of the river, a sheet of limestone, was their roof. Within hours the leak had turned the tunnel into a cavern 27 m wide. The next day the roof fell in, and a whirlpool opened in the river.',
        'People built rafts, loaded them with rocks and sank them in the hole. Then the river ate the rafts. For the next six years it kept finding new ways under the limestone, and mills went into the holes.',
      ],
    },
    {
      title: 'Twelve thousand years on foot',
      text: [
        'The falls had been moving all along. They began near what is now downtown St. Paul, when the water of a melting ice sheet came down the valley, and passed the mouth of the Minnesota River some 10,000 to 11,000 years ago. From there they cut a gorge of 13.7 km, a little over a meter a year. The hard limestone on top and the sand below made it easy. The water dug out the sand, and the limestone fell off in slabs. See [How falls move](retreat).',
        'In 1878 the geologist Newton Winchell compared old maps and descriptions, worked out the speed of the falls, divided, and got about 8,000 years since the ice. It was one of the first true dates in geology, and not far off.',
        'And the limestone was running out. Engineers found that the sheet ended less than 300 m above the lip. Beyond it there was nothing to fall over.',
      ],
    },
    {
      title: 'A wall under a river',
      text: [
        'So the Army’s engineers built one. From 1874 to 1876 they dug a passage below the limestone from bank to bank and filled it with concrete, a wall 564 m long and up to 12 m deep. Then they laid an apron over the lip. It is concrete now, and it is what people photograph. The wall still holds. Nobody can say when it was last inspected, or which office is responsible for it. The drinking water of a million people depends on the pool above.',
        'On 5 September 1882 a small station at the falls lit the bars and shops of Washington Avenue. The Park Service calls it the first hydroelectric central station in the country.',
      ],
    },
    {
      title: 'Owámniyomni',
      text: [
        'The Dakota name is Owámniyomni, and the place is sacred to them. Louis Hennepin named it after St. Anthony in 1680. Little is left of Wíta Wanáǧi, Spirit Island, which stood in the river just below.',
      ],
    },
  ],
  technical: [
    {
      title: 'How long was left?',
      text: [
        'The sheet of limestone had less than 1,000 ft to go, or 305 m. At 1.24 m a year, which is 13.7 km in 11,000 years, that is 245 years. At the 3.5 ft a year that the county’s own atlas gives, it is 285. After that there was only soft rock, and the falls would have ended. The tunnel nearly saved them the wait.',
      ],
    },
    {
      title: 'Heard from how far?',
      text: [
        'Carver said that he heard the falls from 24 km away, and a British geologist in 1835 from nearly 48. Spread out evenly, sound loses 6 dB with each doubling of the distance. From 100 m to 24 km is almost eight doublings, or 48 dB. A fall that makes 85 dB at 100 m is down to 37 at 24 km, before the air and the trees take their share. On a still night without a city it is not absurd. See [The sound of a fall](sound).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Under the Overhang](scene:Under the Overhang) shows the shape that made this fall walk, a hard lid over a hollow. For the shape that stopped it, open [Headworks](app:headworks). The simulator’s rock never moves, so the wall comes free.',
      ],
    },
  ],
  diagram: 'retreat',
  see: ['retreat', 'niagara', 'knickpoint', 'san-rafael', 'hydropower', 'sound'],
  sources: [
    { title: 'River of History, chapter 6: St. Anthony Falls', publisher: 'National Park Service', url: 'https://www.nps.gov/miss/learn/historyculture/river-of-hisory-chapter-6.htm' },
    { title: 'River of History, chapter 1: Geology', publisher: 'National Park Service', url: 'https://www.nps.gov/miss/learn/historyculture/river-of-history-chapter-1.htm' },
    { title: 'Owámniyomni: Still We Gather (2024)', publisher: 'Open Rivers, University of Minnesota, with Owámniyomni Okhódayapi', url: 'https://openrivers.lib.umn.edu/article/owamniyomni-still-we-gather/' },
    { title: 'Mississippi River gorge landslides, Landslide Hazard Atlas', publisher: 'Hennepin County', url: 'https://www.hennepincounty.gov/-/media/hennepinus/residents/emergencies/landslides/landslide-atlas-chapter-7-mississippi-river-gorge-landslides-comp.pdf' },
    { title: 'Using St. Anthony Falls to date the end of the ice age', publisher: 'Science Education Resource Center, Carleton College', url: 'https://serc.carleton.edu/vignettes/collection/25473.html' },
    { title: 'The cutoff wall: St. Anthony Falls’ hidden hazard', publisher: 'Minnesota House of Representatives', url: 'https://www.house.mn.gov/comm/docs/t39uQU4udkCi8ijCnlhxZw.pdf' },
    { title: 'Timeline of the riverfront', publisher: 'Minnesota Historical Society', url: 'https://www.mnhs.org/millcity/learn/history/timeline' },
    { title: 'Minneapolis is ruined! The tunnel disaster of 1869', publisher: 'Historyapolis Project', url: 'https://historyapolis.com/2016/02/22/minneapolis-is-ruined-the-tunnel-disaster-of-1869/index.html' },
    { title: 'The fragile geology of St. Anthony Falls', publisher: 'Minnesota Reformer, on Patch', url: 'https://patch.com/minnesota/minneapolis/fragile-geology-st-anthony-falls-imperiled' },
    { title: 'Annual mean flow, gauge 05288500, Mississippi River at Brooklyn Park', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=05288500&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
  ],
}

const rubyFalls: Fall = {
  id: 'ruby-falls',
  title: 'Ruby Falls',
  subject: 'falls',
  summary: 'A fall inside a mountain in Tennessee, found in 1928 by a shaft meant for another cave.',
  place: 'Lookout Mountain, Chattanooga, Tennessee, United States',
  region: 'north-america',
  at: [35.019, -85.339],
  river: 'An underground stream, to the Tennessee River',
  height: 44,
  notes: { height: 'The usual 145 ft. The owners’ guide for schools says that the exact height is unknown.' },
  kind: 'Underground plunge',
  rock: 'Limestone',
  text: [
    {
      title: 'Found by drilling',
      text: [
        'In late December 1928 a shaft for an elevator was going down through the limestone of Lookout Mountain, to reopen an old cave at the foot. At 260 ft, or 79 m, the drill broke into a gap too low to stand in, and air blew out of it.',
        'Leo Lambert, whose shaft it was, crawled in with a few others and a carbide lamp, and came back 17 hours later. They had followed the sound of water for some 600 m to a stream falling out of the dark. He named it for his wife.',
      ],
    },
    {
      title: 'Rain, a mountain later',
      text: [
        'The water is rain that has sunk into the mountain. It comes over the edge about 340 m below the summit, runs off through passages where nobody can follow and ends up in the Tennessee River. After a wet week the fall is loud. In a dry spell it would be thin, and then the owners can send water from another part of the cave around again. They say so themselves.',
        'It is about 16 °C down there in every month. There is no big natural way in, so there is little to eat and little that lives there.',
      ],
    },
  ],
  technical: [
    {
      title: 'Nobody has seen the top',
      text: [
        'From the floor of the chamber only the lower part of the fall is in view. The rest goes up into a shaft. That is why a fall with half a million visitors a year has no exact height. A stopwatch would not settle it. From 44 m a clump of water that met no air would need 3.0 seconds and arrive at 29 m/s. A mistake of a fifth of a second is then a mistake of 6 m. See [How falls are measured](measuring).',
        'Sending the water around again is cheap. To lift 10 liters a second back up 44 m takes 1,000 × 9.81 × 0.010 × 44 = 4.3 kW, and more in practice, since no pump is perfect. A few electric kettles use as much.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'There is no cave to walk into, but the light is easy. Take [In the White Room](scene:In the White Room), put the [sun](control:elevation) below the horizon and turn the [moonlight](control:moonLight) off. [Trümmelbach](trummelbach) is the other fall in this book with a roof on.',
      ],
    },
  ],
  diagram: 'falling',
  see: ['trummelbach', 'baatara', 'eternal-flame', 'measuring', 'falling', 'spray'],
  sources: [
    { title: 'Our story', publisher: 'Ruby Falls', url: 'https://www.rubyfalls.com/our-story/' },
    { title: 'Educational resource guide 2026–2027', publisher: 'Ruby Falls', url: 'https://www.rubyfalls.com/wp-content/uploads/2026/02/FINAL-2026-2027-Ruby-Falls-Educational-Resource-Guide-2.10.26.pdf' },
    { title: 'Questions and answers', publisher: 'Ruby Falls', url: 'https://www.rubyfalls.com/plan-your-visit/faq/' },
    { title: 'Ruby Falls', publisher: 'Tennessee Encyclopedia', url: 'https://tennesseeencyclopedia.net/entries/ruby-falls/' },
    { title: 'Ruby Falls', publisher: 'Showcaves of the World', url: 'https://showcaves.com/english/usa/showcaves/RubyFalls.html' },
    { title: 'Discovering the hidden underworld of Ruby Falls (2025)', publisher: 'Chattanooga Tourism Co.', url: 'https://www.visitchattanooga.com/blog/post/wonder-down-under-discovering-the-hidden-underworld-of-ruby-falls/' },
  ],
}

const kettleFalls: Fall = {
  id: 'kettle-falls',
  title: 'Kettle Falls',
  subject: 'falls',
  summary: 'A great salmon fishery of the upper Columbia, under a reservoir since 1941.',
  place: 'Washington, United States',
  region: 'north-america',
  at: [48.639, -118.109],
  river: 'Columbia River',
  height: 15,
  flow: 2800,
  notes: { height: 'Nearly 50 ft in all, in several steps, before the dam.', flow: 'The yearly mean of 87 years at the gauge on the Canadian border, upstream.' },
  kind: 'Drowned cascades',
  rock: 'Quartzite',
  names: 'Shonitkwu, “noisy waters”. La Chaudière',
  text: [
    {
      title: 'Three levels',
      text: [
        'Before the dam the Columbia came down nearly 15 m here in a series of steps over quartzite, and could be heard for miles. The Salish name Shonitkwu means noisy waters. The kettles are potholes in the rock below the falls. Boulders caught in hollows were driven round and round until, as the painter Paul Kane saw in 1847, the holes were as round and smooth as the inside of a cast-iron one. French Canadian boatmen called the place La Chaudière.',
        'The steps worked at every height of the river. In the story as Aeneas Seymour of the Lakes people told it, Coyote built them that way, one fall for low water, one for middle water and one for high, so that people could always fish. A thousand or two came each summer for the salmon.',
      ],
    },
    {
      title: 'Under the lake',
      text: [
        'Grand Coulee Dam closed the river some 160 km downstream, with no way past it for fish. In June 1940 the tribes called people together at the falls for three days to say goodbye. The falls went under on 5 July 1941.',
        'When the reservoir is drawn down very far in spring, the tallest rocks come up for a few days. In August 2019 the Colville Tribes let salmon go above the dam again, the first in about eighty years.',
      ],
    },
  ],
  technical: [
    {
      title: 'What a salmon can jump',
      text: [
        'A fish that leaves the water at speed v can rise v²/2g, like anything else that is thrown. Biologists give a Chinook salmon a top speed of 22.4 ft/s in a short burst, or 6.8 m/s. That is 6.8² / 19.6 = 2.4 m. A fish that has been in the river for a while loses about a quarter of its speed, and with it almost half of the jump: 1.3 m is left. These fish had swum some 1,100 km from the sea.',
        'Fifteen meters in one drop would have been the end of the run. In steps, with pools between them, it could be done, and each step was a place to stand with a spear. Coyote’s three levels are good engineering.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Flood Stage](scene:Flood Stage) has the weight of a big river in June. In the [river](app:river) app you can bring the level up over the rocks. [Celilo Falls](celilo), downstream, went the same way in 1957.',
      ],
    },
  ],
  see: ['celilo', 'willamette', 'guaira', 'plunge-pool', 'hydropower'],
  sources: [
    { title: 'Book of Legends (2024)', publisher: 'Confederated Tribes of the Colville Reservation, History/Archaeology Program', url: 'https://www.bpa.gov/-/media/Aep/environmental-initiatives/cultural-resources/book-of-legends-2024.pdf' },
    { title: 'Kettle Falls: thumbnail history', publisher: 'HistoryLink.org', url: 'https://www.historylink.org/file/7577' },
    { title: 'Kettle Falls', publisher: 'Northwest Power and Conservation Council', url: 'https://www.nwcouncil.org/reports/columbia-river-history/kettlefalls/' },
    { title: 'Ceremony of Tears', publisher: 'Northwest Power and Conservation Council', url: 'https://www.nwcouncil.org/reports/columbia-river-history/ceremonyoftears/' },
    { title: 'Tribes release salmon above Grand Coulee Dam (2019)', publisher: 'Spokane Public Radio', url: 'https://www.spokanepublicradio.org/regional-news/2019-08-15/tribes-release-salmon-above-grand-coulee-dam' },
    { title: 'Evaluation of fish migration in the Sultan canyon, with leaping speeds (2006)', publisher: 'Snohomish County Public Utility District', url: 'https://www.snopud.com/wp-content/uploads/2021/08/EvalMigration_070106.pdf' },
    { title: 'Annual mean flow, gauge 12399500, Columbia River at the international boundary', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=12399500&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
  ],
}

const willamette: Fall = {
  id: 'willamette',
  title: 'Willamette Falls',
  subject: 'falls',
  summary: 'A whole river over a sill of old lava near Portland, between two paper mills.',
  place: 'Oregon City, Oregon, United States',
  region: 'north-america',
  at: [45.352, -122.618],
  river: 'Willamette River',
  height: 12,
  flow: [650, 920],
  notes: { height: 'Given as 40 or 41 ft.', flow: 'Yearly means at the gauges of Salem, above, and Portland, below.' },
  kind: 'Broad ledge across a river',
  rock: 'Basalt',
  names: 'tumwata',
  text: [
    {
      title: 'The step that sets a valley',
      text: [
        'The ledge is the lower edge of a lava flow, 8 km wide, that once blocked the river. It works like the sill of a bath. The Willamette above it can cut down only as fast as the basalt allows, so for a long way upstream the river is slow and nearly level. Take away the ledge and a [step](knickpoint) 12 m high would set off up the valley, as it has done in Ecuador at [San Rafael](san-rafael).',
        'In December 1861 the river at Salem reached 14,200 m³/s, 22 times the mean. What high water does to a low step is told under [Moconá](mocona).',
        'In the Clackamas story, as the Confederated Tribes of Grand Ronde give it, Coyote built the falls to bring the salmon up to where people could reach them. In summer the tribes of the region still pull lamprey off the rocks here by hand.',
      ],
    },
    {
      title: 'Fourteen miles of wire',
      text: [
        'Locks opened on the west bank in 1873, so that boats could get by. In 1889 a company sent direct current from a powerhouse at the falls to Portland, 14 miles or 23 km away. It was the first long line in the country. A year later the company did it again with alternating current.',
        'The east bank had had a paper mill since 1866. The west bank got its own in that same 1889, and between them they shut the public out.',
      ],
    },
    {
      title: 'Seeing them',
      text: [
        'The mill on the east bank closed in 2011, and the one across the river in 2025. The Grand Ronde bought the eastern one and have named the place tumwata village, after a Native name for the falls. In December 2026 the regional government released 20 million dollars for a walk along the river there. For well over a century the mills had kept nearly everybody away from the water.',
      ],
    },
  ],
  technical: [
    {
      title: 'On the set',
      text: [
        'Start from [Before the Plunge](scene:Before the Plunge) and widen the [river](app:river), or open [Headworks](app:headworks) and be the mill. There is no paper mill to put beside it.',
      ],
    },
  ],
  see: ['celilo', 'kettle-falls', 'hydropower', 'knickpoint', 'snoqualmie'],
  sources: [
    { title: 'Our homelands, with a statement on Willamette Falls', publisher: 'Confederated Tribes of Grand Ronde', url: 'https://www.grandronde.org/culture-history/our-homelands/' },
    { title: 'Indigenous communities catch lamprey at Willamette Falls every summer (2024)', publisher: 'Oregon Public Broadcasting', url: 'https://www.opb.org/article/2024/07/27/willamette-falls-lamprey-celebration/' },
    { title: 'Development takes shape at Willamette Falls (May 2026)', publisher: 'Oregon Public Broadcasting', url: 'https://www.opb.org/article/2026/05/28/tumwata-village-oregon-tribal-leaders-willamette-falls/' },
    { title: 'Metro approves $20 million for Grand Ronde riverwalk (December 2026)', publisher: 'Oregon Public Broadcasting', url: 'https://www.opb.org/article/2026/12/16/grand-ronde-tumwata-village-riverwalk-metro-bond/' },
    { title: 'Oregon City Falls A-C generator, 1889', publisher: 'Oregon Historical Society', url: 'https://www.oregonhistoryproject.org/articles/historical-records/oregon-city-falls-a-c-generator-1889/' },
    { title: 'Basalt', publisher: 'Oregon Cultural Heritage Commission', url: 'https://ochcom.org/wp-content/uploads/2026/01/Basalt-Rubin.pdf' },
    { title: 'Annual mean flow, gauge 14191000, Willamette River at Salem', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=14191000&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
    { title: 'Annual mean flow, gauge 14211720, Willamette River at Portland', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=14211720&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
  ],
}

const passaic: Fall = {
  id: 'passaic',
  title: 'Great Falls of the Passaic',
  subject: 'falls',
  summary: 'A river that drops into a crack in the middle of Paterson, New Jersey, and started a factory town.',
  place: 'Paterson, New Jersey, United States',
  region: 'north-america',
  at: [40.916, -74.182],
  river: 'Passaic River',
  height: 23.5,
  width: 79,
  flow: 33,
  notes: { flow: 'The yearly mean of 128 years at the gauge of Little Falls, upstream. Leaflets say 88.' },
  kind: 'Plunge into a crack',
  rock: 'Basalt over sandstone',
  names: 'Totowa Falls, Passaic Falls',
  text: [
    {
      title: 'A river with the wrong valley',
      text: [
        'The rock is lava that came up when Africa and America began to part, some 200 million years ago. The softer rock around it has worn away, and it stands up as the Watchung ridges. In the ice age a lake filled the country behind them. When the ice let go, about 13,000 years ago, the water ran out over the ridge at this spot and found a crack more than 20 m deep in the basalt.',
        'It still falls into the side of that crack, turns hard and runs out at the end. A footbridge crosses the crack in front of the falls. Now and then a block falls off. Apart from that the falls have hardly changed since they began. Compare [Niagara](niagara), which has gone 11 km in the same time.',
      ],
    },
    {
      title: 'Water for sale',
      text: [
        'In 1791 Alexander Hamilton’s Society for Establishing Useful Manufactures picked this place for a factory town. A dam and a canal led the river to the mills from 1794. The society soon gave up spinning, kept the water, and sold it by the wheel until 1945. That is why the falls have a town around them. A power station of 1914 still stands beside them, and they do not get the whole river.',
        'Since 2011 they have been part of a national historical park.',
      ],
    },
  ],
  technical: [
    {
      title: 'Two billion gallons',
      text: [
        'Leaflets say that two billion gallons go over the falls each day. That is 2 × 10⁹ × 3.785 / 1,000 / 86,400 = 88 m³/s. The gauge just upstream has 128 years of records, and their mean is 33. So the leaflet describes a good wet week. In October 1903 the river reached 898 m³/s, and the lowest day on record is zero.',
        'The power station beside the falls, built in 1914, can use much of what there is. Its engineers expected about fifty days a year with too little water. Under the license of 2020 it has to leave 400 cubic feet a second, or 11 m³/s, for the falls in daylight on weekends. On a dry Tuesday you may be looking at a cliff.',
      ],
      formula: 'discharge',
    },
    {
      title: 'On the set',
      text: [
        '[Shift Change](scene:Shift Change) has the working town and [Turbine House](scene:Turbine House) the machinery. The crack is missing from both. In [Headworks](app:headworks) you can keep the water or let it go, weekends included.',
      ],
    },
  ],
  see: ['hydropower', 'niagara', 'basalt-columns', 'saint-anthony', 'snoqualmie'],
  sources: [
    { title: 'Paterson Great Falls: historic resource study (2020)', publisher: 'National Park Service', url: 'https://www.nps.gov/pagr/learn/historyculture/upload/Paterson-Great-Falls-Historic-Resource-Study-2020-Final508-2.pdf' },
    { title: 'Paterson’s geology', publisher: 'National Park Service', url: 'https://www.nps.gov/pagr/learn/nature/paterson-geology.htm' },
    { title: 'Success story: the Great Falls hydropower project', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/000/paterson-falls-new-jersey.htm' },
    { title: 'Great Falls fast facts', publisher: 'Passaic Valley Sewerage Commission', url: 'https://nj.gov/pvsc/protect/pdf/Great_Falls_Fast_Facts.pdf' },
    { title: 'Great Falls raceway and power system', publisher: 'American Society of Civil Engineers', url: 'https://www.asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/great-falls-raceway-and-power-system' },
    { title: 'Annual mean flow, gauge 01389500, Passaic River at Little Falls', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=01389500&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
  ],
}

const greatFallsMissouri: Fall = {
  id: 'great-falls-missouri',
  title: 'Great Falls of the Missouri',
  subject: 'falls',
  summary: 'Five falls in a row that cost Lewis and Clark a month, and now have five dams.',
  place: 'Great Falls, Montana, United States',
  region: 'north-america',
  at: [47.57, -111.123],
  river: 'Missouri River',
  height: 26.5,
  flow: 203,
  notes: { height: 'The largest of the five, as measured in 1805. With Ryan Dam on top it is 45 m.', flow: 'The yearly mean of 69 years at the gauge near Great Falls.' },
  kind: 'Plunge, the largest of five',
  rock: 'Sandstone about 120 million years old',
  text: [
    {
      title: 'Five in a row',
      text: [
        'There are five falls here in about 16 km, and with the rapids between them the river comes down 187 m. Going upstream, as Meriwether Lewis did in June 1805, they are the Great Falls, 26.5 m; Crooked Falls, 6 m; Rainbow, 14.5 m, with an edge “as regular and streight as if formed by art”; Colter, 2 m; and Black Eagle, 8 m.',
        'Lewis heard the first one and then saw its spray, “like a collumn of smoke”. Getting the canoes around all five took the expedition about a month.',
      ],
    },
    {
      title: 'The river was moved',
      text: [
        'The Missouri used to have another valley here. About 15,000 years ago the ice came down as far as the present town and buried it. When the ice went back the river cut a new way across country, over sandstone with softer beds of mudstone between. A young river on layered rock makes steps. The highest one is where the Sunburst Sandstone is thickest, 120 million years old and full of the marks of tides.',
      ],
    },
    {
      title: 'Electric City',
      text: [
        'The first dam stood by 1890 or 1891. Now there are five. Black Eagle, Rainbow and the Great Falls each have one on top, Colter Falls is at the bottom of a reservoir, and only Crooked Falls is as Lewis saw it. No road goes there.',
        'The dams make about 220 MW between them. The state’s geologists remark that the two captains might be amazed at how little water goes over the falls some days. In spring there may be too much for the turbines, and then the Great Falls run, with a dam for a hat.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the falls are worth',
      text: [
        'The river drops 612 ft over the whole series, or 187 m. With 203 m³/s that is 1,000 × 9.81 × 203 × 187 = 372 MW in an average year, if nothing were lost. The plants can make about 220. The rest goes into the friction of the river, into floods that no turbine can take, and into the heads that the dams do not catch.',
      ],
      formula: 'power',
    },
    {
      title: 'On the set',
      text: [
        'Watch the water pause on each ledge in [The Cliff Is Still Warm](scene:The Cliff Is Still Warm). In [Headworks](app:headworks) try to run five falls with water for two.',
      ],
    },
  ],
  see: ['hydropower', 'shoshone', 'knickpoint', 'celilo', 'dry-falls'],
  sources: [
    { title: 'Lewis and Clark in Montana, a geologic perspective: Great Falls of the Missouri', publisher: 'Montana Bureau of Mines and Geology', url: 'https://www.mbmg.mtech.edu/Pubs/Lewis-Clark/lewis-clark-greatfalls.asp' },
    { title: 'The five falls of the Missouri', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/000/the-five-falls-of-the-missouri.htm' },
    { title: 'The Great Falls according to Lewis', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/the-great-falls-according-to-lewis.htm' },
    { title: 'Portage route', publisher: 'National Park Service', url: 'https://www.nps.gov/places/portage-route.htm' },
    { title: 'Black Eagle', publisher: 'NorthWestern Energy', url: 'https://northwesternenergy.com/black-eagle' },
    { title: 'Annual mean flow, gauge 06090300, Missouri River near Great Falls', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06090300&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
    { title: 'Meriwether Lewis reaches the Great Falls', publisher: 'History.com', url: 'https://www.history.com/this-day-in-history/June-13/meriwether-lewis-reaches-the-great-falls' },
  ],
}

const burney: Fall = {
  id: 'burney',
  title: 'Burney Falls',
  subject: 'falls',
  summary: 'A creek that dries up in summer above a fall that never does.',
  place: 'Shasta County, California, United States',
  region: 'north-america',
  at: [41.011, -121.653],
  river: 'Burney Creek',
  height: 39,
  flow: 4.4,
  notes: { flow: 'The usual 100 million gallons a day.' },
  kind: 'Plunge with springs in the wall',
  rock: 'Basalt over older lava and lake beds',
  text: [
    {
      title: 'The second waterfall',
      text: [
        'In August you can walk up the bed of Burney Creek with dry feet. A little over a kilometer above the falls the first water comes up between the stones, and by the time it reaches the edge it is a river. Two white falls go over the lip. Between and beside them, halfway down the cliff, many small ones come straight out of the rock.',
        'A sheet of [basalt](basalt-columns) forms the lip. It is 200,000 years old, 3 to 37 m thick, and full of cracks from its cooling and from earthquakes since. Rain and snowmelt sink into it as into a sponge. Below it lies older lava whose cracks have silted up with clay. The water cannot go down any farther, so it goes sideways, until the cliff cuts it off.',
      ],
    },
    {
      title: 'Always cold',
      text: [
        'Water that has spent a long time underground forgets the season. It comes out at 6 to 9 °C, in July as in January. On a hot day the gorge is a cool room with a wind in it. In winter, when the air is far below freezing, the springs keep running and small icicles grow over the cliff around them.',
        'The Ilmawi, one of the bands of the Pit River Tribe, lived beside the falls, and many of their descendants hold them to be sacred. The falls escaped the power company that began to buy the Pit River in 1917, because the McArthur family bought the land around them and gave it to the state in 1920. In the summer of 2026 a day visit had to be booked ahead.',
      ],
    },
    {
      title: 'Soft white rock',
      text: [
        'The falls are walking upstream like most falls. The layers below the basalt are weaker, the water digs them out and the lip breaks off in blocks. It has left a gorge 2 km long. One of the soft layers is a chalky white. It is diatomite, the shells of tiny algae from a very large lake that once filled the region.',
      ],
    },
  ],
  technical: [
    {
      title: 'How much goes over the lip?',
      formula: 'power',
      text: [
        'Suppose the pool drains at 4.4 m³/s and the creek delivers 3.4 m³/s over the lip. If the level holds steady and there are no other gains or losses, the [pool budget](pool-budget) leaves 1 m³/s for the springs in the wall.',
        'Suppose the springs emerge halfway up the cliff. With η = 1, the two streams together release 1.49 MW as they fall. Sending all the water over the 39 m lip would give 1.68 MW. The difference depends on how much water comes through the cliff and how high each spring sits above the pool.',
      ],
    },
    {
      title: 'Why springs do not freeze',
      text: [
        'To cool 1 kg of water from 8 °C to 0 takes 8 × 4.19 = 34 kJ. At 4.4 m³/s the creek brings 4,400 × 34,000 J = 150 MW of warmth with it, all winter, compared with ice water. Even if all the energy of a 39 m fall became heat, it would add just 0.09 °C. A creek fed by snowmelt at 0 °C has no such reserve, and that is why [Takakkaw](takakkaw) freezes and Burney does not. See [Frozen falls](freezing).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Through the Ferns](scene:Through the Ferns) and [Palm Spring](scene:Palm Spring) are the nearest. The simulator pours its water over the lip only. For the thin falls out of the wall use [split](control:split) and a low [flow](control:flow), and imagine that they begin lower down.',
      ],
    },
  ],
  diagram: 'year',
  see: ['asik-asik', 'seasons', 'freezing', 'basalt-columns', 'retreat', 'multnomah'],
  sources: [
    { title: 'Geological Gems of California State Parks, note 25: McArthur-Burney Falls', publisher: 'California Geological Survey and California State Parks', url: 'https://demo2.parks.ca.gov/pages/734/files/GeoGem%20Note%2025%20McArthru%20Burney%20Falls%20Memorial%20State%20Park.pdf' },
    { title: 'McArthur-Burney Falls Memorial State Park brochure (2016)', publisher: 'California State Parks', url: 'https://www.parks.ca.gov/pages/455/files/mcarthurburneyfallsmemorialspfinalweblayout120816.pdf' },
    { title: 'Falls trail nature saunter, video transcript', publisher: 'California State Parks', url: 'https://demo2.parks.ca.gov/pages/735/files/transcriptfallstrailtourmcarthurburneyfalls.pdf' },
    { title: 'McArthur-Burney Falls Memorial State Park', publisher: 'California State Parks', url: 'https://www.parks.ca.gov/?page_id=455' },
  ],
}

const hierveElAgua: Fall = {
  id: 'hierve-el-agua',
  title: 'Hierve el Agua',
  subject: 'falls',
  summary: 'Two falls of stone in Oaxaca, made by springs that bubble and are not hot.',
  place: 'San Lorenzo Albarradas, Oaxaca, Mexico',
  region: 'north-america',
  at: [16.866, -96.276],
  river: 'Mineral springs',
  height: [50, 90],
  notes: { height: 'The two walls of travertine. An archaeologist who mapped the site has them up to 50 m high.' },
  kind: 'Fossil falls of travertine, still growing',
  rock: 'Travertine',
  names: '“The water boils”',
  text: [
    {
      title: 'A waterfall without a waterfall',
      text: [
        'From across the valley there is no doubt that two rivers are going over that cliff. They are white, they fan out, they have folds and drips. They do not move, because they are stone. The water that made them comes from a few small springs.',
        'The springs come up on a shelf at the edge and bubble, which is what the name says: the water boils. It is at 17 to 19 °C. What bubbles is carbon dioxide. The water has been deep down and has taken up lime, gypsum and salt on the way, under pressure. In the open the gas leaves and the lime settles. See [Travertine](travertine).',
      ],
    },
    {
      title: 'Canals that turned to stone',
      text: [
        'Under the crust there are walls. People settled here between 300 and 100 BC and later led the springs down the slope in narrow canals to rows of small terraces. The lime settled in the canals too, and the whole work turned to stone. Archaeologists have read it as irrigated fields, as salt pans and as a sacred place, and have not agreed.',
      ],
    },
    {
      title: 'Before you go',
      text: [
        'Two communities claim the springs, San Isidro Roaguía beside them and San Lorenzo Albarradas, the town it belongs to. The site was closed for that in 2005 and again in March 2021. In October 2021 the village opened it, for 200 people a day. Closings come with little notice, so ask in Oaxaca before you drive.',
      ],
    },
  ],
  technical: [
    {
      title: 'How fast does it grow?',
      text: [
        'For every 100 g of new stone 44 g of carbon dioxide has to get out of the water. Suppose that a spring brings one liter a second and leaves 200 mg of lime from each liter on the cliff. That is 0.2 g a second, 17 kg a day and 6.3 tonnes a year, or about 2.6 m³ of travertine. Spread over a wall 50 m high and 20 m wide it is a layer of 2.6 mm. In a thousand years the wall is 2.6 m thicker.',
        'The two figures are round guesses, not measurements from here. They show why such a small spring can make such a large thing, if nobody hurries it and nobody leads it into a swimming pool.',
      ],
      formula: 'travertine',
    },
    {
      title: 'On the set',
      text: [
        '[Havasu Falls](scene:Havasu Falls) has the blue water and the curtains of new stone. To see what travertine looks like when the river is gone, take the [flow](control:flow) down until only the wall is left.',
      ],
    },
  ],
  see: ['travertine', 'havasu', 'kuang-si', 'blood-falls'],
  sources: [
    { title: 'Apropiación cultural del paisaje en la época prehispánica: Hierve el Agua (2016)', publisher: 'Universidad Nacional Autónoma de México', url: 'https://www.cephcis.unam.mx/wp-content/uploads/2019/12/hierve-el-agua.pdf' },
    { title: 'Salt production at Hierve el Agua, Oaxaca (1987)', publisher: 'American Antiquity, Cambridge University Press', url: 'https://www.cambridge.org/core/journals/american-antiquity/article/abs/salt-production-at-hierve-el-agua-oaxaca/1C8E05B26E79E8EF4CF728642D1CC970' },
    { title: 'Hierve el Agua', publisher: 'Showcaves of the World', url: 'https://showcaves.com/english/mx/karst/HierveElAgua.html' },
    { title: 'Hierve el Agua ya recibe a turistas tras ser reabierto (November 2021)', publisher: 'SDP Noticias', url: 'https://www.sdpnoticias.com/estados/oaxaca/hierve-el-agua-en-oaxaca-ya-recibe-a-turistas-tras-ser-reabierto/' },
    { title: 'Hierve el Agua cerrará definitivamente para turistas (March 2021)', publisher: 'adn Noticias', url: 'https://www.adn40.mx/mexico/hierve-el-agua-oaxaca-turistas-erv/' },
  ],
}

const eternalFlame: Fall = {
  id: 'eternal-flame',
  title: 'Eternal Flame Falls',
  subject: 'falls',
  summary: 'A small fall over shale, with a gas flame burning in a hollow behind the water.',
  place: 'Chestnut Ridge Park, Orchard Park, New York, United States',
  region: 'north-america',
  at: [42.702, -78.752],
  river: 'Shale Creek',
  height: [9, 11],
  notes: { height: 'About 30 ft by laser survey. Others write 32 and 35.' },
  kind: 'Cascade in two steps',
  rock: 'Shale and siltstone',
  text: [
    {
      title: 'A light behind the water',
      text: [
        'Shale Creek comes down some ten meters of thin gray and black layers in two steps, a short one and a long one. Behind the water is a hollow in the rock, and in the hollow burns a flame, 8 to 20 cm high. The water in front of it scatters the light. On a calm day you can smell the gas.',
        'It is less eternal than its name. A good splash puts it out. A geologist who wanted clean gas for his bottles did so himself, more than once, and found it hard to light again without a soaking. The guide to a geologists’ field trip in 2021 promised that if the flame was out, the leaders would light it and tell nobody.',
      ],
    },
    {
      title: 'Gas from far below',
      text: [
        'There are probably fewer than fifty natural flames like it in the world, most of them near oil fields. In 2013 geologists compared this gas with gas from wells in the region. They traced it to the Rhinestreet Shale, a layer of the Devonian period about 400 m down, and to faults that let it rise. About 35 percent of it is ethane and propane, perhaps more than in any other natural seep known. Many smaller seeps lie around the flame, and those nobody sees.',
        'Not everyone names the same layer. The field guide takes the black shale at the falls for the likely source, and others say the Hanover Shale. The deep one has a puzzle of its own. It is not very warm down there, and by the usual rule such rock should hardly make gas at all. The geologists who studied it think that something else is at work, and say that they do not know what.',
        'People have put this gas to use for a long time. The first gas well in North America was drilled into Devonian shale near Fredonia, in the next county, in 1821. In Cook Forest State Park in Pennsylvania there is a larger flame that looked like a relative. It turned out to be a leak from an old well.',
      ],
    },
    {
      title: 'Early spring',
      text: [
        'The creek lives on rain and melting snow and is usually dry in summer and fall. The flame burns stronger in dry weather. The two are best together in early spring. The path is 900 m long, and it goes down into the ravine, so it is the way back that counts.',
        'The hollow will not last. The fall is [wearing back](retreat), as others do, and one day the roof will be gone. The gas may go on coming then, but wind and water will put the flame out again and again.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'No scene has a fire behind the water. [Ember Grotto](scene:Ember Grotto) has firelight on the water and on the walls of a cave. In [The Blue Part of the Flame](scene:The Blue Part of the Flame) it is sulfur that burns.',
      ],
    },
  ],
  technical: [
    {
      title: 'The flame against the fall',
      formula: 'power',
      text: [
        'The seep gives off about 1 kg of methane a day. Burning a kilogram of methane yields about 50 MJ, so the methane alone is worth 50,000,000 / 86,400 = 580 W, a small electric heater. If 35 of every 100 molecules are ethane or propane, which give two to three times the heat of methane each, they add 550 to 790 W. Together that is 1,130 to 1,370 W.',
        'Give the creek 10 liters a second, which is a guess, and 10 m to fall. That is 1,000 × 9.81 × 0.010 × 10 = 980 W. So on such a day the flame is the stronger of the two. At 12 to 14 liters a second they would be even.',
      ],
    },
  ],
  see: ['behind-the-fall', 'ruby-falls', 'horsetail-yosemite', 'seasons'],
  sources: [
    { title: 'Geologists study mystery of ‘eternal flames’ (2013)', publisher: 'Indiana University, via EurekAlert', url: 'https://www.eurekalert.org/news-releases/842512' },
    { title: 'The science of how eternal flames can naturally burn forever', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/science/article/science-of-eternal-flame' },
    { title: 'Field trip guidebook, 92nd annual meeting (2021): Falls of the Eternal Flame', publisher: 'New York State Geological Association', url: 'https://dspace.sunyconnect.suny.edu/server/api/core/bitstreams/99f62bd3-f8aa-41c5-aa5e-376b160e79e9/content' },
    { title: 'IU Scientists Search For Source Of New York’s Eternal Flame (2020)', publisher: 'Indiana Public Media', url: 'https://www.ipm.org/2020-07-06/iu-researchs-yorks-eternal-flame-49697' },
    { title: 'Eternal Flame Falls: New York’s mini waterfall that hides a grotto filled with undying fire', publisher: 'Live Science', url: 'https://www.livescience.com/planet-earth/geology/eternal-flame-falls-new-yorks-mini-waterfall-that-hides-a-grotto-filled-with-undying-fire' },
    { title: 'Eternal Flame Falls', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/index.php/waterfall/Eternal-Flame-Falls-8994' },
    { title: 'New York’s Eternal Flame Falls is Lit', publisher: 'Discovery', url: 'https://www.discovery.com/exploration/how-does-this-flame-hidden-in-chestnut-ridge-falls-stay-lit-' },
    { title: 'Eternal Flame trail map (2021)', publisher: 'Erie County Department of Parks', url: 'https://www3.erie.gov/parks/sites/www3.erie.gov.parks/files/2021-08/eternal-flametrail-map_11x17.pdf' },
  ],
}

export const northAmerica: readonly Fall[] = [
  niagara, multnomah, latourell, yosemite, havasu, snoqualmie, dryFalls, palouse, horsetailYosemite, bridalveil,
  akaka, cumberland, celilo, montmorency, churchill, takakkaw, helmcken, della, yellowstoneLower, shoshone, saintAnthony, rubyFalls, kettleFalls, willamette, passaic, greatFallsMissouri, burney, hierveElAgua, eternalFlame,
]
