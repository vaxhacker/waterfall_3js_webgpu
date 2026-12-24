import { feet, type Fall } from '../entry'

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
  names: 'Also Onguiaahra',
  text: [
    {
      title: 'Two falls, one river',
      text: [
        'The Niagara River carries the water of Lake Erie north to Lake Ontario, 58 km in all. Goat Island splits it just above the drop. Horseshoe Falls, on the Canadian side, takes 80 to 90 percent of the water. The American Falls take the rest.',
        'The American Falls stand 59 m high, but fallen blocks are piled at their foot, so the clear drop is only 21 to 34 m. At Horseshoe Falls the water lands in a [plunge pool](plunge-pool) at least as deep as the falls are high.',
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
        'Power came early here. On 26 August 1895 the first generators of the Adams plant began to feed an aluminum works nearby. By the 1920s the plants along the gorge were together taking more water than the law allowed.',
        'The 1950 Niagara Treaty sets the least that must go over the falls. From April through October it is 2,832 m³/s from 8 in the morning until 8 or 10 at night. At all other times it is 1,416 m³/s. The rest may go to the [power stations](hydropower) on both banks. Come back late on a summer night and half of the afternoon’s water is gone.',
      ],
    },
    {
      title: 'The curtain is adjusted',
      text: [
        'Less water would have left the edges of the Horseshoe bare. So in the 1950s the two countries trimmed the falls to fit. They filled in the flanks, which made the crest 108 m shorter, dug some 76,000 m³ of rock out of the river bed and the lip, and built a gated dam upstream to spread the flow. The parks turned the filled ground into viewing terraces.',
        'Color had been studied too. The river is green where it goes over the edge in one thick piece, and [white](white-water) where it breaks up. In the 1920s the physicist A. B. Clark built a telecolorimeter, an instrument on a tripod that rated the green of the Horseshoe point by point. A board of engineers could then say how much water the color needed: at least 5 feet of it, going no faster than 15 feet a second.',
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
        'The cloud over the falls is tallest in fall and winter. Many people blamed the new hotels for thicker mist. Geologists at the University at Buffalo, led by a man who usually studies volcanic plumes, measured it against the Skylon Tower and found another cause. The colder the air is than the water, the higher the warm damp column climbs.',
        'Ice from the lake can pack together below the falls into a bridge from shore to shore. For decades people walked out on it, tobogganed on the ice hills and bought drinks from huts. On 4 February 1912 it broke up with about 35 people on it. Three were carried down the river and died. One of them, Burrell Hecock, was 17, and had turned back to help the other two.',
      ],
    },
    {
      title: 'What lives there',
      text: [
        'From November into the winter the gorge belongs to gulls. Nineteen species have been seen along the river, and between 10,000 and 50,000 Bonaparte’s gulls have been counted in a day. Maidenhair fern, rock polypody and scented liverwort grow in the cool, dripping ground near the falls. Lake sturgeon, which New York lists as endangered, live in the river below.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The name comes from an Indigenous word, probably Iroquoian. Its meaning is not certain. “Thundering waters” and “neck” are the two usual readings. Louis Hennepin, who saw the falls in 1678, wrote that they were “above six hundred foot” high. That is more than three times too much.',
        'A popular story, the Maid of the Mist, has a maiden sacrificed to the falls. Tuscarora elder Rick Hill has said that it never made sense to him. In the account he had from Seneca chief Corbett Sundown, a despairing young woman went over in a canoe, and the Thunder Beings who lived behind the falls rescued and cured her.',
        'After the War of 1812 Tuscarora families were licensed to sell their work beside the American Falls, in return for their service. Tuscarora women are still known for raised beadwork.',
      ],
    },
    {
      title: 'Showmen',
      text: [
        'On 8 September 1827 hotel keepers sent an old schooner, the Michigan, over the falls with two bears, a buffalo, a raccoon and a flock of geese on board, and ten thousand people or more came to watch. Sam Patch jumped from a platform off Goat Island in 1829 and lived. Blondin walked a rope across the gorge in 1859, and later carried his manager over on his back.',
        'Annie Edson Taylor, a schoolteacher of 63, rode a barrel over the falls on 24 October 1901 and lived. In 1930 George Stathakis went over in a barrel with his pet turtle. The whirlpool downstream held them for twenty hours, and it killed him. Stunts had by then been against the law for 18 years.',
        'Others fought to clear the banks. In 1880 a New York commission reported that along the American rapids not a foot of the shore kept its natural character. The state bought the land and had the buildings pulled down. In 1885 parks were created on both sides.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The scene [Niagara · Horseshoe Falls](scene:Niagara · Horseshoe Falls) is an interpretation. It keeps the curved brink and the green water that whitens as it falls. The drop is the simulator’s own 6.5 m, about an eighth of the real one. There is no island and no second fall.',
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
    { title: 'Gorge-ous gulls of the Niagara in winter', publisher: 'New York State Parks', url: 'https://nystateparks.blog/2019/11/26/gorge-ous-gulls-of-the-niagara-in-winter/' },
    { title: 'Affected Environment Part Two (planning document)', publisher: 'U.S. National Park Service', url: 'https://parkplanning.nps.gov/showFile.cfm?sfid=18321&projectID=13344' },
    { title: 'Niagara Falls, Ontario, Canada', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Niagara-Falls-106' },
    { title: 'History of Niagara Falls', publisher: 'City of Niagara Falls, Ontario', url: 'https://niagarafalls.ca/recreation-culture-and-community/history-and-heritage/history-of-niagara-falls/' },
    { title: 'Niagara Falls is rich with Indigenous history — a legacy these Haudenosaunee people want recognized', publisher: 'CBC Radio', url: 'https://www.cbc.ca/radio/unreserved/unmapped-niagara-falls-history-1.7175230' },
    { title: 'Hennepin’s account of the falls, in Epochs of American History', publisher: 'USGenNet', url: 'https://usgennet.org/usa/topic/preservation/epochs/vol1/pg196.htm' },
    { title: 'The Michigan spectacle: a tale of early Niagara Falls tourism', publisher: 'Network in Canadian History and Environment', url: 'https://niche-canada.org/2026/07/07/the-michigan-spectacle-a-tale-of-early-niagara-falls-tourism/' },
    { title: 'The Daredevils of Niagara Falls', publisher: 'Library of Congress', url: 'https://blogs.loc.gov/headlinesandheroes/2019/09/the-daredevils-of-niagara-falls/' },
    { title: 'First barrel ride down Niagara Falls', publisher: 'History.com', url: 'https://www.history.com/this-day-in-history/october-24/first-barrel-ride-down-niagara-falls' },
    { title: 'National Register nomination text, Adams Power Plant Transformer House (NHLS 75001212)', publisher: 'U.S. National Park Service', url: 'https://npgallery.nps.gov/NRHP/GetAsset/NHLS/75001212_text' },
    { title: 'Amazing Niagara Facts', publisher: 'Niagara Falls State Park', url: 'https://www.niagarafallsstatepark.com/park-information/amazing-niagara-facts/' },
  ],
}

const multnomah: Fall = {
  id: 'multnomah',
  title: 'Multnomah Falls',
  subject: 'falls',
  summary: 'A two-step fall of spring water in the Columbia River Gorge, with a footbridge between the steps.',
  place: 'Columbia River Gorge, Oregon, United States',
  region: 'north-america',
  at: [45.576, -122.116],
  river: 'Multnomah Creek',
  height: feet(620),
  drop: feet(542),
  notes: { height: 'The upper fall, a 9 ft step and the lower fall. 186 m without the step, and up to 193 m in one survey.', drop: 'The upper fall' },
  kind: 'Plunge in two steps',
  rock: 'Columbia River basalt',
  text: [
    {
      title: 'Two steps',
      text: [
        'The upper fall drops 165 m into a rock bowl. After a step of 9 ft the lower fall drops another 21 m, and Benson Bridge crosses the creek between the two. Old photographs were sold with a height of over 800 ft printed on them. In 1916 the U.S. Geological Survey measured 620 ft in all.',
        'Most falls in this book live on snow or storms. This one has springs on Larch Mountain behind it, so it never stops. It is fullest in winter and spring.',
      ],
    },
    {
      title: 'Six floors of lava',
      text: [
        'The cliff is a stack of lava flows. Six are exposed between the river and the lip, and the creek crosses five more above. Lava filled this country again and again between 6 and 17 million years ago, and the six in the face alone span more than 400,000 years. Near the lip is a layer of pillows, the round lumps that [lava](basalt-columns) makes when it runs into water.',
        'Then came the [Ice Age floods](dry-falls) from Montana. They tore down the Columbia and left the gorge with steep walls. Side streams that once sloped down to the river now fall off the edge.',
        'A geologist who compared the falls of the gorge in 1978 saw what they have in common. They stand where the flows lie flat or tilt a little upstream. A cracked block then has nowhere to slide, and stays put until the softer layer under it is gone. The alcove behind the water is the work of spray, which gets into the cracks, freezes and pushes.',
      ],
    },
    {
      title: 'The rock that fell',
      text: [
        'On Labor Day, 4 September 1995, people heard a crack, and a block 12 m long left the face behind the upper fall. It fell 69 m into the pool. About sixty people were near, thirty of them a wedding party having pictures taken on the bridge. Water and splinters flew up over the bridge from below and hurt twenty people. Thirteen went to hospital. The day was cool, which was lucky. On a hot one there would have been swimmers in the pool. The upper pool has been closed ever since.',
        'In January 2014 another rock came down in the night and went straight through the deck of the bridge. Nobody was on it. The bridge was shut for four months.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'Multnomah is the name of a Chinookan people who lived on Sauvie Island, down the river. Nobody knows who first gave it to the falls.',
        'Simon Benson had made his money in timber, and in rafts of logs fit to go to sea. He paid for the concrete arch of 1914, 14 m long, that replaced a wooden bridge, and in 1915 he gave the falls to the city of Portland. The lodge followed in 1925. More than two million people come each year, and the railway used to stop here.',
        'In September 2017 the Eagle Creek fire came close. Crews from several parts of the state stayed at the foot of the falls to keep the lodge from burning, and it did not burn. “It’s still green,” one of the fire officers told the radio.',
      ],
    },
    {
      title: 'What lives in the rubble',
      text: [
        'The Larch Mountain salamander is named for the mountain that feeds the falls. It has no lungs and breathes through its skin, which must therefore stay damp. It lives in the heaps of broken basalt at the foot of slopes in and near the gorge, under moss, and nowhere outside Oregon and Washington. A cliff that drops a rock now and then is what it needs.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Multnomah Falls](scene:Multnomah Falls) is an interpretation. The bridge, the shelf and the shorter second drop are there. The two real falls are far less alike in height than the two you see: 165 m and 21 m.',
        'For a winter one, lower the [air temperature](control:airTemp) and turn up the [ice glaze](control:iceGlaze).',
      ],
    },
  ],
  scenes: ['Multnomah Falls'],
  see: ['latourell', 'basalt-columns', 'celilo', 'dry-falls', 'freezing', 'retreat'],
  sources: [
    { title: 'Multnomah Falls (historical record)', publisher: 'Oregon History Project (Oregon Historical Society)', url: 'https://www.oregonhistoryproject.org/articles/historical-records/multnomah-falls/' },
    { title: 'A Self-Guided Tour of the Geology of the Columbia River Gorge, Open File Report 2004-7', publisher: 'Washington Division of Geology and Earth Resources (copy at Washington State Digital Archives)', url: 'https://digitalarchives.wa.gov/do/3f9f3cf42d5d9798ec01a643a13f9f2c.pdf' },
    { title: 'Multnomah Falls Area', publisher: 'U.S. Forest Service', url: 'https://www.fs.usda.gov/r06/columbiarivergorge/recreation/multnomah-falls-area' },
    { title: 'Multnomah Falls', publisher: 'Friends of the Columbia Gorge', url: 'https://gorgefriends.org/find-a-hike/multnomah-falls/' },
    { title: 'Multnomah Falls, Multnomah County, Oregon', publisher: 'Northwest Waterfall Survey', url: 'https://www.waterfallsnorthwest.com/waterfall/Multnomah-Falls-4051' },
    { title: 'National Historic Landmark nomination: Columbia River Highway', publisher: 'National Park Service', url: 'https://npgallery.nps.gov/GetAsset/51ba64ac-e576-44cf-b3a4-11ce51588267' },
    { title: 'National Register nomination: Multnomah Falls Lodge and Footpath', publisher: 'National Park Service (National Register of Historic Places)', url: 'https://npgallery.nps.gov/NRHP/GetAsset/NRHP/81000512_text' },
    { title: 'HAER No. OR-36-I, Historic Columbia River Highway, Multnomah Falls Footbridge', publisher: 'Historic American Engineering Record (Library of Congress)', url: 'https://tile.loc.gov/storage-services/master/pnp/habshaer/or/or0300/or0369/data/or0369data.pdf' },
    { title: 'First Peoples in the Portland Basin', publisher: 'Oregon History Project (Oregon Historical Society)', url: 'https://www.oregonhistoryproject.org/narratives/commerce-climate-and-community-a-history-of-portland-and-its-people/introduction-3/first-peoples-in-the-portland-basin/' },
    { title: 'Slide injures 20 people at Multnomah Falls (5 September 1995)', publisher: 'The Spokesman-Review', url: 'https://www.spokesman.com/stories/1995/sep/05/slide-injures-20-people-at-multnomah-falls/' },
    { title: 'Historic Multnomah Falls footbridge reopens after repairs (20 May 2014)', publisher: 'The Columbian', url: 'https://www.columbian.com/news/2014/may/20/multnomah-falls-footbridge-reopens-repairs/' },
    { title: 'Fire Crews Fight To Preserve Multnomah Falls (6 September 2017)', publisher: 'Oregon Public Broadcasting', url: 'https://www.opb.org/news/series/wildfires/oregon-wildfire-multnomah-falls-safe-green-lodge/' },
    { title: 'Larch Mountain salamander', publisher: 'Oregon Department of Fish and Wildlife', url: 'https://myodfw.com/wildlife-viewing/species/larch-mountain-salamander' },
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
        'It was long said to be 249 ft high, and the National Park Service’s papers on the highway say so too. In 2009 somebody from the Northwest Waterfall Survey, who thought that it looked shorter, stood below it with a rangefinder and read 224 ft. An early survey had given the same figure.',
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
      title: 'Names and people',
      text: [
        'The falls and the village below are named for the Latourell family. The Talbots of Portland had their summer place here and gave it to the state in 1929.',
        'The highway crosses the creek on a concrete bridge of 1914, three arches of 24 m each. Its engineer, K. P. Billner, drew several of the bridges on this road, the footbridge at [Multnomah](multnomah) among them. The path to the foot of the fall goes under it.',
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
    { title: 'Latourell Falls Trailhead (Guy W. Talbot)', publisher: 'Oregon State Parks', url: 'https://stateparks.oregon.gov/index.cfm?do=park.profile&parkId=112' },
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
        'The Upper Fall drops 436 m. The middle cascades add 206 m. The Lower Fall ends it with 98 m, a short walk from the bus stop.',
        'Snow runs this fall. It wakes with the storms of November, peaks in May or June and is often a trickle or nothing at all by August. Visitors in the summer holidays often look up at a bare wall. [A year of water](seasons) shows the same pattern in the river below.',
      ],
    },
    {
      title: 'Granite and ice',
      text: [
        'The granite cooled deep underground, most of it 105 to 85 million years ago. Glaciers later deepened the main valley far faster than its side valleys, and the side streams were left up on the walls in [hanging valleys](hanging-valley). At their largest they filled the valley to the rim. The last one, about 20,000 years ago, reached only two thirds of the way up.',
        'Yosemite Creek did not always leap here. It once ran down the steep gully to the left of the falls. Some hundreds of thousands of years ago a glacier left a ridge of rubble across its path. The creek went around, and came to the edge of a cliff.',
        'The wall still lets go of pieces. At noon on 16 November 1980 a slab of some 4,000 tons fell beside the upper fall and tore out 48 turns of the trail. Three people were killed and 19 hurt. It had been heard cracking the day before, and was taken for gunfire.',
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
        'Muir lived in the valley and watched the falls as other people watch a neighbor. In one gale the whole Upper Fall was blown into ribbons and driven back up over the brow of the cliff. On another winter afternoon it stopped halfway down. It was not blown aside. It hung in the air on the wind that came up the wall, while more water poured over the edge and piled up on it, and he counted to one hundred and ninety before it let go.',
        'One moonlit night he crept in [behind the fall](behind-the-fall) to look at the moon through the water. Then the wind dropped and the fall came back to its place, which was where he was standing. He got down on his knees and held on to the rock until it swung away again.',
        'In April and May, with strong flow and a full moon, the spray at the foot can show a [moonbow](spray-bow).',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'People have lived in the valley for some 8,000 years, and had villages that stood year after year for the last 4,000. The Ahwahneechee name Cholok is said to mean simply “the fall”.',
        'Southern Sierra Miwok narrators told S. A. Barrett in 1906 of the po’lotī, dangerous spirit women who live in the water just below it. A girl from a village near the foot went to fetch water, and her basket came up full of snakes. She tried farther up the stream, and farther, and drew snakes each time, until she stood at the pool itself and a wind blew her in. She came home the next morning with a child wrapped in a blanket. Her mother could not wait and lifted the blanket. The wind rose again and blew the village and everyone in it into the pool.',
        'On 27 March 1851 a militia of miners came into the valley to drive the Ahwahneechee out. Many escaped up Indian Canyon, just east of the falls.',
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
    { title: 'Cook\'s Meadow Tour, First People', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/cooks-meadow-tour-first-people-stop-3.htm' },
    { title: 'R. J. Hartesveldt, Yosemite Valley Place Names (1955)', publisher: 'Yosemite Online Library (reprint of Hartesveldt)', url: 'http://www.yosemite.ca.us/library/yosemite_valley_place_names/' },
    { title: 'S. A. Barrett, Myths of the Southern Sierra Miwok (1919)', publisher: 'University of California Publications in American Archaeology and Ethnology', url: 'http://www.yosemite.ca.us/library/myths_of_the_southern_sierra_miwok/' },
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
        'The dissolved minerals and the pale floor together send back a strong blue-green.',
      ],
    },
    {
      title: 'Built up and torn down',
      text: [
        'The oldest pictures of the fall, from June 1885, show another one. The creek went over a broad lip into a pool 8 to 10 m higher than today’s. Then came 2 January 1910. Rain fell on snow, some earth dams on the plateau gave way, and the flood took away the village of Supai and cut a notch 9 m deep in the lip of the fall. Nearly everybody was up on the plateau for the winter. One person died. The notch has been there ever since, and through it the creek began to gnaw its own bed back toward the village.',
        'In September 1990 a flood of 575 m³/s came down, two or three hundred times the everyday creek, and killed hundreds of ash trees. In August 2008 the water rose 2.5 m in a night. It left its bed, went around old Navajo Falls and made two new falls. Havasu lost its famous pair of jets and came down as one.',
        'What the picture on the wall shows depends on when it was taken. The builder never stops, and the floods come when they like.',
      ],
    },
    {
      title: 'Whose canyon',
      text: [
        'This is Havasupai land. The village has been home for over 1,000 years. In summer the people grew corn, beans and squash beside the creek, and in winter they lived up on the plateau. In 1882 the government drew a reservation around 519 acres of canyon floor and took the rest. They got 185,000 acres back in 1975, most of it on the rim. It took them 93 years.',
        'There is no road. The mail for Supai still travels by mule, 8 miles down the trail. Visitors need a reservation and walk the same way, then 2 miles more to the campground. The tribe asks them to treat the land and water as sacred. Its rules forbid jumping from the falls, flying drones and photographing people or sacred places.',
        'The next fall downstream, Mooney, is twice as high. The way to its foot goes through tunnels in the travertine and down chains.',
      ],
    },
    {
      title: 'Flood season',
      text: [
        'The danger is a storm somewhere else. From about July to September rain that falls far off on the plateau can come down the canyon as a flood. One on 22 August 2024 killed a woman and stranded more than a hundred people. Since 2008 the village has had a warning system.',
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
    { title: 'Travels in Geology: Havasu Canyon: Land of blue-green water', publisher: 'EARTH Magazine (American Geosciences Institute)', url: 'https://www.earthmagazine.org/article/travels-geology-havasu-canyon-land-blue-green-water/' },
    { title: 'Havasupai Places (Indigenous Voices of the Colorado Plateau)', publisher: 'Northern Arizona University, Cline Library', url: 'https://library.nau.edu/speccoll/exhibits/indigenous_voices/havasupai/places.html' },
    { title: 'When the Blue-Green Waters Turn Red: Historical Flooding in Havasu Creek, Arizona (WRIR 96-4059)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/wri/1996/wri96-4059/pdf/WRIR96-4059.pdf' },
    { title: 'USGS Annual Statistics: 09404115 Havasu Creek above the mouth, near Supai, AZ', publisher: 'U.S. Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09404115&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
    { title: 'About Supai', publisher: 'Havasupai Tribe', url: 'https://theofficialhavasupaitribe.com/About-Supai/about-supai.html' },
    { title: 'Havasupai Falls', publisher: 'Arizona Geological Survey', url: 'https://azgs.arizona.edu/havasupai-falls' },
    { title: 'Havasupai Tribe', publisher: 'Inter Tribal Council of Arizona', url: 'https://itcaonline.com/member-tribes/havasupai-tribe/' },
    { title: 'Havasupai Tribe Reservation', publisher: 'National Park Service (Grand Canyon)', url: 'https://www.nps.gov/grca/planyourvisit/havasupai.htm' },
    { title: 'Terms & Conditions', publisher: 'Havasupai Tribe', url: 'https://havasupaireservations.com/terms-conditions/' },
    { title: 'Havasupai Entrance Permit Rules and Regulations', publisher: 'Havasupai Tribe', url: 'https://havasupaireservations.com/havasupai-entrance-permit-rules-and-regulations/' },
    { title: 'FAQs', publisher: 'Havasupai Tribe', url: 'https://havasupaireservations.com/faqs/' },
    { title: 'Grand Canyon National Park Reports Discovery of Deceased Individual Following Flash Flood', publisher: 'National Park Service (Grand Canyon)', url: 'https://www.nps.gov/grca/learn/news/recovery-of-chenoa-nickerson.htm' },
    { title: 'Woman swept away in Grand Canyon flash flood found dead; Havasupai indefinitely closed', publisher: 'KNAU Arizona Public Radio', url: 'https://www.knau.org/knau-and-arizona-news/2024-08-26/woman-swept-away-in-grand-canyon-flash-flood-found-dead-havasupai-indefinitely-closed' },
    { title: 'Seasonal record from annually banded travertine, Grand Canyon (O\'Brien and others, 2005 Annual Meeting)', publisher: 'Geological Society of America', url: 'https://gsa.confex.com/gsa/2005AM/webprogram/Paper94345.html' },
    { title: 'Land Near Grand Canyon Restored to Havasupai Indians (17 January 1975)', publisher: 'Bureau of Indian Affairs', url: 'https://www.bia.gov/as-ia/opa/online-press-release/land-near-grand-canyon-restored-havasupai-indians' },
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
        'A rock on the rim parts the river into two plumes. They join on the way down and land 82 m below.',
        'How much there is to part has been settled by a court. Left alone, the river would send more than 28 m³/s over the edge on four days out of five. Two power plants take most of it. Under the license fought over in the years after 2004, the falls get 28 m³/s through May and June. For most of the rest of the year they get 2.8 by day and 0.7 by night, when nobody is looking. Summer weekends earn a little more. Floods keep no timetable. On 24 November 1990 the gauge near the falls read 2,230 m³/s.',
      ],
    },
    {
      title: 'A sacred place',
      text: [
        'The Snoqualmie call themselves the People of the Moon. In their teaching, Moon the Transformer remade the world for human beings to live in, and here he turned a wooden fish weir into the waterfall. He meant the salmon to go up it. They could not, and there are none above it to this day.',
        'The tribe holds that the mist from the falls joins the earth to the heavens, and that a powerful spirit lives in the pool. People still come to fast, bathe and pray. That is why the minimum flow went to court. Less water means less mist. The judges upheld the plants’ license in 2008, and with it the full flow of May and June, which the regulator had raised partly for the sake of the tribe’s rites.',
        'In Lushootseed the fall is šəqaʔłdəł, which the tribe’s lessons gloss as “upper lip”. The pool has a name of its own, sqʷəd. In 2009 the place was listed on the National Register as a Traditional Cultural Property. In 2019 the tribe bought the lodge at the brink and some 45 acres around it, for 125 million dollars, from the Muckleshoot.',
      ],
    },
    {
      title: 'Power in a cave',
      text: [
        'Charles Baker used to pass the falls as a railway engineer. When the crash of 1893 cost him that job, he persuaded his father to pay for a power plant. The crew sank a shaft 82 m through the rock beside the river, cut a hall at the bottom and put the generators there. It was the first power plant in the world built wholly underground. On 31 July 1899 Baker’s daughter Dorothy, eighteen months old, threw the switch, and Seattle had light from 50 km away.',
        'It ended badly for Baker. There was a fire in 1903, which he took for arson, and the same year his father died. Everything had been put in the father’s name to keep it from the son’s creditors. The lawyers now took the papers at their word, and Baker was out. Much of his machinery was still running a hundred years later. With a second plant of 1910 downstream, the site is rated at about 54 MW. See [Power from a fall](hydropower).',
      ],
    },
    {
      title: 'Visitors',
      text: [
        'The first party of sightseers came through the forest in 1855, fifteen of them. The railway arrived in 1889 and brought John Muir, who called it the most interesting fall he had seen. In 1893 a man jumped from the top with a parachute before a large crowd. The updraft caught him and threw him against the rock, and he did not live to see the hospital.',
        'The big rock on the brink used to be bigger. It was called Seattle Rock and caught so many logs that it was dynamited in 1900. One account has two men, one of them said to be Chief Seattle, guiding a raiding party down the river in canoes. At the rock the two jumped, and the raiders went over. What is left of it is what splits the fall.',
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
    { title: 'Snoqualmie, Muckleshoot Tribes Close Historic Deal to Transfer Salish Lodge and Land', publisher: 'Snoqualmie Indian Tribe', url: 'https://snoqualmietribe.us/snoqualmie-muckleshoot-tribes-close-historic-deal-to-transfer-salish-lodge-and-land/' },
    { title: 'Snoqualmie Falls', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/281' },
    { title: 'Snoqualmie Falls generators begin producing electricity on July 31, 1899.', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/3533' },
    { title: 'About Snoqualmie Falls', publisher: 'Puget Sound Energy', url: 'https://www.pse.com/en/pages/facilities/snoqualmie-falls' },
    { title: 'Snoqualmie Falls Cavity Generating Station', publisher: 'American Society of Civil Engineers', url: 'https://www.asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/snoqualmie-falls-cavity-generating-station' },
    { title: 'Snoqualmie River near Snoqualmie (record flow)', publisher: 'NOAA Northwest River Forecast Center', url: 'https://www.nwrfc.noaa.gov/river/station/flowplot/flowplot.cgi?id=SQUW1' },
    { title: 'Geologic map of the Snoqualmie 7.5-minute quadrangle, King County, Washington (abstract, 2009 Portland GSA Annual Meeting)', publisher: 'Geological Society of America', url: 'https://gsa.confex.com/gsa/2009AM/webprogram/Paper164349.html' },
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
        'At full flood there was not much to see. The water over the lip was so deep that the cliff made only a wrinkle in the surface. It was a proper waterfall just at the end of each flood, for a little while, with nobody there to look at it.',
      ],
    },
    {
      title: 'An idea too big',
      text: [
        'J Harlen Bretz, once a high school teacher in Seattle, proposed in 1923 that one enormous flood had carved this country. Geology had spent a century getting rid of floods that explained everything, and was not pleased to be offered a new one. He was asked where the water had come from and could not say.',
        'Joseph Pardee of the Geological Survey could. In 1910 he had found the old shorelines of the lake above Missoula. Some thirty years later he described ripples of gravel 9 to 15 m high on its floor, which only a lake leaving in a hurry could have made. Satellite pictures finished the argument in the 1970s. In 1979 Bretz, at 96, received the highest medal of American geology. All his enemies were dead, he told his son, and he had nobody left to gloat over.',
      ],
    },
    {
      title: 'Coyote’s dry river',
      text: [
        'The peoples of the Columbia say that the river once ran here. Clara Moore, a Sanpoil storyteller who had lived all her life near the site of Grand Coulee Dam, told in 1950 how it stopped. Coyote was bringing the salmon up from [Celilo](celilo) and made camp by a family at the place where Dry Falls are now. He fed the old people and asked to marry their two daughters. They said that they would rather be free for a while. So he took the river away and made it run where it runs now, and left them hungry.',
        'He told the old man that a smart man would run it through here again one day. Moore said that with a chuckle, because it was just then happening. The upper coulee is now Banks Lake, a reservoir of Columbia water for the fields of the basin.',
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
        'The Palouse used to turn west and reach the Columbia another way. [Ice Age floods](dry-falls) broke over the divide and cut a shorter road straight down to the Snake, through solid basalt. The river took it. The new fall then worked its way back upstream for some 8 km, a few days at a time, while the floods lasted. The river of today is too weak to go on with it. Of all the falls that the floods made, it is one of the last with water in it.',
        'The path from the rim to the canyon floor goes down through twelve million years.',
      ],
    },
    {
      title: 'Drip and torrent',
      text: [
        'The river drains wheat fields, not mountains. Its average is 17 m³/s at the gauge upstream, but three quarters of the year’s water comes from January to April. August averages just under 1. In 1968 the gauge read nothing at all for the first half of that month, and nothing again at the end of it.',
        'The other end of the scale was 4 February 1963, with 950 m³/s, more than fifty times the average.',
      ],
    },
    {
      title: 'Beaver',
      text: [
        'This is the homeland of the Palus. In their tradition the canyon was torn open by Beaver as he fled down the river from giant brothers who wanted the oil from his tail for their hair. His claw marks are still on the walls. He died where the river meets the Snake, and his heart turned into the big rock there, for which the people are named: Palus is “big rock in the river”. It is under water now.',
        'Some tellers have four brothers and some five, and some say that the brothers were wolves. The fall is Aputaput, “falling water”. Another page of the tribes gives it as Ipeluut tikem.',
      ],
    },
    {
      title: 'Over the edge',
      text: [
        'On 21 April 2009 Tyler Bradt, who had come many times to look, paddled a kayak off the lip along a smooth green tongue of water. He fell for 3.7 seconds, was under for six, and came up with a broken paddle and a sprained wrist. It was the highest drop anyone had run. The friends on the bank had been asked to be ready for a broken back. “I wanted to do it, I guess, because I can,” he said.',
        'In 2014 the falls became Washington’s official state waterfall. Schoolchildren from the area had written the bill.',
      ],
    },
  ],
  technical: [
    {
      title: 'Checking the 3.7 seconds',
      formula: 'free-fall',
      text: [
        'A free fall of 3.7 seconds covers ½ × 9.81 × 3.7² = 67 m. The drop was given as 186 ft, or 57 m, which takes only 3.4 seconds in empty air. The difference is what one would expect of a boat that started down the sloping tongue at the lip, still partly held up by the water, and met air on the way. He landed at about 33 m/s, or 120 km/h, in water full of bubbles, which gives.',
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
    { title: 'Washington State Waterfall', publisher: 'Washington State Legislature', url: 'https://leg.wa.gov/learn-and-participate/educational-resources/state-symbols/waterfall' },
    { title: 'Waterfall Kayaking Video, Ultimate Adventure Bucket List', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/adventure/article/waterfall-kayaking-video' },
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
        'It fails more often than it works. A little haze in the west is enough to spoil it. So is a cold week, since the stream is then ice, or a dry one, since it is fed by a very small patch of snow. In some years it happens on one evening or two. Warmer winters bring less snow to that patch, and the park expects the sight to become rarer.',
      ],
    },
    {
      title: 'The other Firefall',
      text: [
        'Many people call the glow a “firefall”. The park keeps that word for something else. From about 1872 the owner of a hotel at Glacier Point, across the valley, built a bonfire on the edge at dusk and pushed the embers over. Later it became a nightly show. A voice from the camp below called up, “Let the fire fall”, and it came down the cliff in a long red stream while the guests sang.',
        'It was a great success, which was the trouble with it. The meadows were trampled and the roads were jammed. The director who stopped it wrote that it suited the valley as well as horns would suit a rabbit. The last one was on 25 January 1968.',
        'Five years later the photographer Galen Rowell caught the water on El Capitan in color at sunset, and the valley had a firefall again. This one needs nobody to light it.',
      ],
    },
    {
      title: 'Crowds',
      text: [
        'On 19 February 2022 the park counted 2,433 people there to watch. Few of the places they stood in had room for them. In other years people had trampled the river banks and then stood in the river, and in 2017 a piece of bank gave way under them. Now a lane of the road is closed in those weeks, parking is moved more than 2 km away, and whole stretches of the river are shut. Bring a lamp for the walk back.',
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
    { title: 'Encroaching Civilization - Visitor Services', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/learn/historyculture/encroaching-civilization-visitor-services.htm' },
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
        'When the creek is low, the daytime breeze up the valley can break the whole fall into [spray](spray) and blow it back up toward the gulch it came from. In May it is too heavy for that and only soaks the visitors. It runs all year, which [Yosemite Falls](yosemite) up the valley cannot.',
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
        'The Southern Sierra Miwuk name is Pohono. Lafayette Bunnell, who rode in with the militia of 1851, understood it to mean a huckleberry patch and was never sure. Others rendered it as “puffing wind”. James Hutchings gave “spirit of the evil wind”, and Bunnell said that he had never heard that before Hutchings used it.',
        'There is a story with a wind in it all the same. Southern Sierra Miwok narrators told S. A. Barrett in 1906 of a lake a short way above the fall where women live who are white and beautiful, with hair down to their feet. They can smell a person coming. They raise a gale to blow him into the lake, drown him and eat him. Not much was known of their looks, they said, because anyone who saw one left at top speed.',
        'The veil was put on in 1856, when a newspaper editor from Mariposa, Warren Baer, suggested the English name for the lacy look of late summer. Hutchings said that it had been his idea.',
      ],
    },
  ],
  technical: [
    {
      title: 'How far a breeze carries it',
      formula: 'reach',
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
    { title: 'S. A. Barrett, Myths of the Southern Sierra Miwok (1919)', publisher: 'University of California Publications in American Archaeology and Ethnology', url: 'http://www.yosemite.ca.us/library/myths_of_the_southern_sierra_miwok/' },
    { title: 'R. J. Hartesveldt, Yosemite Valley Place Names (1955)', publisher: 'Yosemite Online Library (reprint of Hartesveldt)', url: 'http://www.yosemite.ca.us/library/yosemite_valley_place_names/' },
  ],
}

const akaka: Fall = {
  id: 'akaka',
  title: 'ʻAkaka Falls',
  subject: 'falls',
  summary: 'One free drop of 135 m, climbed by a fish 7 cm long.',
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
        'The stream falls 135 m at a single step. That is about 35 percent of all the height it loses from there to the sea. A paved loop of 0.4 mile leads to views of it and of Kahūnā Falls, a little way downstream.',
        'Kolekole Stream never dries up. Its name means “raw, scarred”. It gathers the water of 60 square km, a long narrow strip that starts at 3,449 m, high on the volcano.',
      ],
    },
    {
      title: 'A young mountain, already cut',
      text: [
        'Mauna Kea built most of the ground here with lava between about 250,000 and 65,000 years ago. By the standards of this book that is yesterday. [Jog Falls](jog) drops past rock ten thousand times older. Up to 7.6 m of rain a year falls on the slope above Hilo, a few miles south, and the streams have sawn this side of the mountain into deep channels that end at the sea cliffs.',
        'The old railroad needed 35 trestles to get along the coast. On 1 April 1946 a tsunami took out the one at the Kolekole, and the line never ran again.',
      ],
    },
    {
      title: 'A fish that climbs',
      text: [
        'The ʻoʻopu ʻalamoʻo is a native goby, 7 cm long at most, that lives above the falls. The moʻo in its name means “lizard-like”, for its head. It hatches in the stream, is washed out to sea at once and drifts there for three to six months. Then, 12 to 16 mm long, it finds fresh water, turns inland and goes up.',
        'It climbs in bursts. A flick of the front fins, a wriggle lasting less than a tenth of a second, and it is a couple of body lengths higher on the wet rock. Then it holds on with a sucking disk made from its pelvic fins and rests. A cousin, the ʻoʻopu nōpili, does it another way. It grips by turns with its mouth and its belly and inches up like a caterpillar.',
        'The climb gets it away from the hunters that wait in the river mouths. Two other native fish of these streams cannot do it and stay near the sea. One of them eats small fish.',
      ],
    },
    {
      title: 'The stone that calls rain',
      text: [
        'The Place Names of Hawaiʻi, by Mary Kawena Pukui, Samuel Elbert and Esther Mookini, records a stone at the falls called Pōhaku-a-Pele. Struck with a branch of lehua ʻāpane, the dark-red ʻōhiʻa, it darkens the sky and brings rain. A second stone, Pōhaku-o-Kāloa, lies in the stream a little above the lip.',
        'Visitors are more often told of ʻAkaka, a chief with a wife and two lovers, who was found out, fled and fell from the cliff. Tellers disagree about nearly all the rest. No version of it in Hawaiian is known from the old newspapers and books. The stones have the better papers.',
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
    {
      title: 'The climb, to scale',
      text: [
        'For a goby 14 mm long, 135 m is 9,600 body lengths. For a person 1.7 m tall the same climb would be 16 km. In the laboratory the bursts ran at about 190 mm a second and lasted 0.07 seconds, which is 13 mm each time. From foot to lip that takes some 10,000 bursts, if the fish never slips.',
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
    { title: 'Native Animals (About Streams)', publisher: 'Hawaiʻi Division of Aquatic Resources', url: 'https://dlnr.hawaii.gov/dar/habitat/about-streams/native-animals/' },
    { title: 'H. L. Schoenfuss and R. W. Blob, Kinematics of vertical climbing in Hawaiian freshwater gobies', publisher: 'Society for Integrative and Comparative Biology', url: 'https://sicb.org/abstracts/kinematics-of-vertical-climbing-in-hawaiian-freshwater-gobies/' },
    { title: 'H. L. Schoenfuss and R. W. Blob, Kinematics of waterfall climbing in Hawaiian freshwater fishes (2003)', publisher: 'Journal of Zoology', url: 'https://www.cambridge.org/core/journals/journal-of-zoology/article/kinematics-of-waterfall-climbing-in-hawaiian-freshwater-fishes-gobiidae-vertical-propulsion-at-the-aquaticterrestrial-interface/502143DA514EE2B1E0C194125C13960D' },
    { title: 'The legend of ʻAkaka Falls', publisher: 'Love Big Island', url: 'https://www.lovebigisland.com/big-island-mythology/akaka-falls/' },
    { title: 'Waterfalls of the Hāmākua Coast', publisher: 'Ke Ola Magazine', url: 'https://keolamagazine.com/land/waterfalls-hamakua-coast/' },
    { title: 'Then & Now: “Dillingham’s Folly,” or how the railroad came to Hawaiʻi', publisher: 'Ke Ola Magazine', url: 'https://keolamagazine.com/then-now/dillinghams-folly/' },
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
        'A hard, pebbly sandstone holds the lip. It lies in the rocks of the plateau like a tilted shelf. The falls began where that shelf comes out of a hilltop near Burnside, some 40 miles away by river. The shale under it wore away, the edge broke, and the river has cut its way back to here, lower into the shelf all the time. The gorge is the track.',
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
        'Above the falls lives a small fish that lives nowhere else, the Cumberland darter. It is down to short stretches of twelve streams.',
      ],
    },
    {
      title: 'Nearly dammed',
      text: [
        'The first settlers at the falls, Lewis and Mary Renfro, came in 1850 and took in guests. Lewis Renfro believed that a lost silver mine was near. Swindlers sold shares in it as far away as Paris, and by 1875 Renfro was in debt and out of the property.',
        'A power company bought it next. In the 1920s it planned a dam above the falls and a tunnel to carry the river around them. Tom Wallace, who edited the Louisville Times, fought the plan from 1926 to 1931. He won over motorists, who wanted somewhere to go, and people who did not trust the power companies. Conservationists had not thought of asking either. T. Coleman du Pont offered to buy the land for Kentucky. The legislature accepted in March 1930, and it became a state park in 1931.',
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
    { title: 'Cumberland darter', publisher: 'U.S. Fish and Wildlife Service', url: 'https://www.fws.gov/media/cumberland-darter' },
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
      title: 'Ten thousand years of fishing',
      text: [
        'A river as large as the Columbia should not fit through a gap 45 m wide. Below Celilo it did. It came over the falls in a wide arc and went straight into a slot in the basalt. Every salmon bound for the upper river had to come up through that and then up the falls, close to the rock.',
        'So people stood on the rock. They fished here and along the narrows below for more than 10,000 years. Families kept their own places, handed down, on wooden platforms over the water, and worked dip nets on poles 6 m long. Many wore a rope, because to fall in without one was usually the end. Nobody fished before the First Salmon rite, and those who could not fish took what they needed from the catch.',
        'As many as 5,000 people came at the height of the season, some of them traders from the Midwest and southern California. Lewis and Clark, who passed in October 1805, called it the “great mart” of the country. Wyam is said to mean “echo of falling water”.',
      ],
    },
    {
      title: 'The falls that vanished every spring',
      text: [
        'Clark’s men carried the canoes around the first drop of 6 m and let them down the next, of 2.4 m, on ropes of elk skin. One rope broke, and the people below caught the canoe and gave it back. Patrick Gass measured 37 ft 8 in for the whole. They also noticed the marks of high water on the walls and understood what they meant. In the spring flood the narrows below could not pass the river, the water backed up, and the falls nearly disappeared. That, they wrote, was how the salmon got past.',
        'In such a flood ten times as much water came through as goes over [Niagara](niagara).',
      ],
    },
    {
      title: '10 March 1957',
      text: [
        'The dam at The Dalles was one of a row that made the river a staircase of lakes. In April 1956 Chief Tommy Thompson, said to be more than a hundred years old, led the last First Salmon rite while the falls still ran, and wept as he spoke. Three years earlier a federal fisheries man had advised that the tribes should not be told in advance when the river would be held low, or they would fish the harder.',
        'The gates closed at ten in the morning on 10 March 1957, a Sunday. At least 10,000 people watched from the hills, some to celebrate. Four and a half hours later it was a lake.',
        'The government paid 26.9 million dollars to the Yakama, Warm Springs, Umatilla and Nez Perce for the drowned fishing places. It did not buy their treaty right to fish, which they still have and use.',
      ],
    },
    {
      title: 'Still there',
      text: [
        'People in the village had heard blasting for the dam, and many believed ever after that the falls had been blown up, so that nobody would fight to have them back. The Army’s engineers looked in their files and found nothing, and in 2007 sent a boat with sonar. The pictures, released the next year, show the whole arc of the falls on the floor of the lake. “I actually cried, I was so relieved,” said the writer Elizabeth Woody, of the Warm Springs tribes.',
        'The village of Celilo is still there too, with a longhouse on the bank, facing smooth water.',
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
        'In winter the spray [freezes](freezing) into a cone at the foot, the pain de sucre or sugarloaf. One account of the old paintings makes it a hill of 30 ft. The Canadian Encyclopedia says 30 m or more. Both may have been right, in different winters.',
        'In the 19th century people drove out from Québec by sleigh to climb it and slide down. A watercolor by John B. Wilkinson, from about 1870, shows how the business worked. There is a wooden hut for drinks at the foot of the cone, flying the British flag above the French one. A man with a sled is talking to a family who are not dressed for climbing. At the top somebody stands and watches a couple go down.',
      ],
    },
    {
      title: 'Battle, bridge and lamps',
      text: [
        'Samuel de Champlain named the falls for a Montmorency. The city of Québec and the province’s place-names office say Charles, the admiral of France. The Canadian Encyclopedia says Henri, the duke. In the summer of 1759 the British had a fortified camp on the heights to the east. On 31 July they attacked the French on the cliffs beside the falls and were thrown back. The governor, Frederick Haldimand, built a villa at the top in 1781, and from 1791 to 1794 the duke of Kent lived in it, the father of Queen Victoria. It burned in 1993 and was rebuilt within a year.',
        'A suspension bridge once crossed just above the lip. One of its cables had already lost five of seven strands on the north bank and been repaired, and people crossed it with terror, a newspaper said. On 30 April 1856 it fell. One account sends a wagon and its driver over the falls, another several people. The towers still stand, next to those of the footbridge that is there now.',
        'A sawmill worked at the foot from 1811 to 1892, then a cotton mill until 1985. On 30 September 1885 current from a small station here lit 34 arc lamps on Dufferin Terrace in Québec City. The line was about 30 km long, and nobody in North America had sent power so far.',
        'A local story tells of Mathilde, who was to marry Louis at the end of that summer of 1759. He died in the battle, and she put on her wedding dress and leapt from the falls. Her veil caught on the rocks close by and became La Dame Blanche, a thin fall that comes out of the ground at the top of the cliff.',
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
    { title: 'Montmorency', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/montmorency' },
    { title: 'Bridge 1526: Montmorency Falls, failed April 30, 1856', publisher: 'Bridgemeister', url: 'https://www.bridgemeister.com/bridge.php?bid=1526' },
    { title: 'Travel and Tourism in Wilkinson’s 19th Century Watercolour', publisher: 'Galerie Alan Klinkhoff', url: 'https://www.klinkhoff.ca/blog/category/1/6028/' },
    { title: 'Chute Montmorency (heritage circuit)', publisher: 'BaladoDiscovery', url: 'https://baladodiscovery.com/poi/675/6861/chute-montmorency' },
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
        'The Innu have two names for it. Mishta-Paushtikᵘ means big falls. Patshishetshuanau means the place where the current makes clouds. The falls could be heard 16 km away. In the family memories of Tshaukuesh Penashue, who is Innu, the sound was as steady as the sun and the moon.',
        'In 1839 John McLean of the Hudson’s Bay Company came down the river by canoe, looking for a way to the coast. One evening they heard “the roar of a mighty cataract”. They landed and found a river 400 to 600 yards wide squeezed to 50 at the lip. The solid rock shook under their feet, 200 ft above the gulf. The cloud could be seen from far off, and the fall itself hardly at all, because the canyon turns a corner right below it. That was the end of the trip.',
        'McLean also looked at the canyon, 30 miles of it, and wondered whether the fall had dug it by [moving back](retreat). In rock that hard, the book says, it might have taken millions of years, and the mind shrinks from the thought.',
      ],
    },
    {
      title: 'Two students and a campfire',
      text: [
        'In August 1891 Austin Cary and Dennis Cole of Bowdoin College in Maine had come 300 miles up the river and had to turn back the next day, falls or no falls. At a quarter to twelve Cole noticed a rumble that was not a rapid. They ran.',
        'They had left the sextant with the boat, so they built an instrument out of a compass. Blackflies crawled into its levels and spoiled the sights. They made the falls 316 ft high, which is 96 m and 21 too many.',
        'Back at the boat they found that their campfire had not been out. Half a mile of forest was burnt, and so were the boat and nearly all the food. What was left was some scorched flour, blankets, three dozen matches and 25 cartridges. They walked the 300 miles back, living on red squirrels and stewed cranberries. The canyon below the falls is called Bowdoin Canyon.',
      ],
    },
    {
      title: 'Turned off',
      text: [
        'In 1965 Premier Joseph Smallwood renamed the river for Winston Churchill, and the falls took the name too. The river was dammed upstream with 88 dikes, 9 m high on average, and led to a power station underground. The first power went to Montreal on 6 December 1971. The station is rated at 5,428 MW. What is left of the falls is a trickle.',
        'Nobody had asked the Innu. Families came back to their camps in 1971 and found them under water, with their canoes, their tents and the graves of their people. Daniel Ashini, once grand chief, said that nobody even told them that the falls would cease to exist.',
        'The first compensation came in 2011, from the power company of the province. In 2020 the Innu Nation sued Hydro-Québec, which buys the power under a contract of 1969, for 4 billion dollars. In June 2025 the two agreed in principle on 87 million, paid over 16 years. In August 2026 Canada, Québec and Newfoundland and Labrador announced a deal to replace the contract, enlarge the station and build another one downstream.',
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
    { title: 'The Bowdoin boys in Labrador, 1891', publisher: 'The Bowdoin Orient', url: 'https://bowdoinorient.com/bonus/article/142' },
    { title: 'Fifty Years Past Due (news release, 6 October 2020)', publisher: 'Innu Nation, kept by the Peary-MacMillan Arctic Museum', url: 'https://www.bowdoin.edu/arctic-museum/pdf/10_06_20_innu_nation_news_release.pdf' },
    { title: 'Innu land rights: the damming of the Churchill', publisher: 'Cultural Survival Quarterly', url: 'https://www.culturalsurvival.org/publications/cultural-survival-quarterly/new-cultural-survival-advocacy-campaign-innu-land-rights' },
    { title: 'Innu Nation and Hydro-Québec come to a reconciliation and collaboration agreement (20 June 2025)', publisher: 'Hydro-Québec', url: 'https://news.hydroquebec.com/news/press-releases/all-quebec/innu-nation-hydro-quebec-come-reconciliation-collaboration-agreement.html' },
    { title: 'Agreement on Churchill Falls and Gull Island (17 August 2026)', publisher: 'Prime Minister of Canada', url: 'https://www.pm.gc.ca/en/news/news-releases/2026/08/17/prime-minister-carney-announces-largest-clean-energy-investment-north' },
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
        'The name was put forward by William Van Horne, who ran the Canadian Pacific Railway, and made official on 1 March 1904. It means “it is magnificent”. The province took it from a Cree dictionary printed in 1874. The Encyclopedia of British Columbia says that the word is Stoney.',
      ],
    },
  ],
  technical: [
    {
      title: 'Can water bounce that far?',
      text: [
        'Fall 27 m and you are doing √(2 × 9.81 × 27) = 23 m/s. If the ledge turned all of that sideways, the water would be 46 m from the wall after 2 seconds, and in those 2 seconds it would have dropped another 20 m. So the plume is possible, but only just. The ledge has to be a very good ramp and the water has to arrive in one piece, which is why it needs a big afternoon.',
      ],
      formula: 'jet',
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
        'In 2010 the climbers Will Gadd and Tim Emmett went up the ice that the spray had put on the wall beside the falls. Gadd says it felt like swinging an ax into hard Styrofoam. They named the route Spray On and graded it WI10, three grades harder than any ice climb before it. Another route is called Overhead Hazard, after the icicles, which break off regularly and weigh, Gadd says, as much as a bus.',
      ],
    },
    {
      title: 'The doctor',
      text: [
        'A surveyor came upon the falls in 1913. One encyclopedia says that it was the surveyor who named them, another that it was the premier, Richard McBride. John Sebastian Helmcken had come from England in 1850 as a doctor and became the first speaker of the assembly. Helmcken argued against joining Canada, came round, was offered a seat in the senate and declined, and went back to practicing medicine. The falls were named while the doctor was still alive, at the age of about 88.',
      ],
    },
  ],
  technical: [
    {
      title: 'The weight of a bus',
      text: [
        'Say 12 tonnes for the bus. Ice weighs 917 kg to the cubic meter, so the icicle holds 13 m³. As a slim cone 1.5 m across at the root, it would be 22 m long. If it lets go 60 m above your head it needs 3.5 seconds and arrives at 34 m/s, about 120 km/h. Will Gadd’s advice is to keep looking up.',
      ],
      formula: 'ice',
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
      title: 'Joe and Della',
      text: [
        'Joe Drinkwater was a prospector from Port Alberni. In the autumn of 1899 Drinkwater and Davie Nichols staked claims in these mountains, and in December Joe married Della Fayette. The lake and the falls are named for her, the creek and the valley for him. Joe hauled ore and supplies up and down the cliff on a cable, and bits of it are still there. Joe also built a hotel on Great Central Lake, the Ark, that floated.',
        'The falls turn up in a government mining report of 1906, without a name. The name became official in 1948. Della died in the Yukon. The office that keeps the names has no record of when or how.',
      ],
    },
    {
      title: 'Getting there',
      text: [
        'The path starts at the far end of Great Central Lake, and there is no road to it. You cross the lake by boat, 23 to 33 km depending on where you start, and it is known for its afternoon wind. Then you walk 16 km up Drinkwater Creek through rainforest and cross the creek in a little car hung from a cable, which you pull along yourself. From the middle you see the falls for the first time, still 6 km away.',
        'Strathcona is the oldest park of the province, from 1911. Being on an island, it has its own editions of things: Vancouver Island marmots, a white-tailed ptarmigan found nowhere else, Roosevelt elk.',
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
        'Now bring a river across it. The Yellowstone cut the soft strip away and stopped at the edge of the sound rock. That edge is the Lower Falls, 94 m high. The Upper Falls, 33 m, stand on another hard edge a little way upstream. The canyon below is 240 to 370 m deep and still steams in places.',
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
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The yellow walls did not name the river. The name translates a Hidatsa one, Mi tse a-da-zi, Rock Yellow River. It belonged to sandstones far downstream in Montana.',
        'Charles Cook came on the canyon in 1869 without warning. He sat down, and he thought it was five minutes before anyone spoke. Nathaniel Langford lay flat on the edge the next year and was most struck by the silence: the river raged down there, and no sound of it came up. Ospreys were fishing far below. Another of the party watched bald eagles drop from their nests in the walls to rob them of the trout. In 1871 the painter Thomas Moran came with the government geologist Ferdinand Hayden, who put the height at 350 ft. In 1872 Congress made this the first national park and paid Moran 10,000 dollars for a canvas of the falls and the canyon. It gave the park itself nothing that year.',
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
    { title: 'N. P. Langford, The Discovery of Yellowstone Park (1905)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/11145' },
    { title: 'Yellowstone National Park, Its Exploration and Establishment', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/gip/7000078/report.pdf' },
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
        'The Bonneville Flood scoured this stretch of canyon and left the falls in its floor. Idaho State University gives dates from 14,500 to 18,000 years ago.',
        'Most falls [move](retreat). This one has worn back very little since. The rock is thick, hard and full of silica, and nothing like that flood has come again.',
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
        'A salmon in the pool below had swum 990 km up the Snake, and the Columbia before that, and could go no further. Shoshone, Bannock and other peoples came here to fish and camp. Dams far downstream stop the salmon now, long before they see the falls.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The Shoshone and Bannock tell of Ejuba, Coyote, who went fishing in the Yellowstone country and spilled the basket on the way home. In some tellings it was an old woman’s basket. The water ran, and he piled up rocks to stop it, and it went over each of his dams in turn. Idaho Falls was the first, then American Falls. The last and largest became Shoshone Falls, or, as others tell it, Twin Falls.',
        'Until 1849 they were called the Canadian Falls. Men of a mounted-rifle expedition renamed them for the Shoshone people. Timothy O’Sullivan, who had photographed the battlefields of the Civil War, came in 1868 with a government survey and again in 1874. He liked to put one small person into the picture, looking. Thomas Moran painted the falls in 1900, five years before they were turned off.',
        'A hotel stood on the rim from 1886. A smoldering cigar was blamed when it burned. It was also said that some ladies of Twin Falls had disapproved of what went on there.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Shoshone Falls](scene:Shoshone Falls) is an interpretation. Broken fans of water come down over dark rock at sunset, with the clouds reflected between them. The drop is 6.5 m, a tenth of the real one.',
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
    { title: 'Historic agricultural resources of Twin Falls County, Idaho', publisher: 'Idaho State Historical Society', url: 'https://history.idaho.gov/wp-content/uploads/ID_Historic_Agricultural_Resources_of_Twin_Falls_County_MPD_Final.pdf' },
    { title: 'Murphy and Murphy, Shoshone-Bannock Subsistence and Society (Anthropological Records 16:7)', publisher: 'University of California Press', url: 'https://www.gutenberg.org/files/38884/38884-h/38884-h.htm' },
    { title: 'Shoshone-Bannock Tribes testify in Boise', publisher: 'Shoshone-Bannock Tribes', url: 'https://www.sbtribes.com/shoshone-bannock-tribes-testify-in-boise-opposing-removal-or-breaching-of-dams-in-idaho/' },
    { title: 'Debunking the myth: fear of Yellowstone', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/archeology-debunkingthemyth-fear-of-yellowstone.htm' },
    { title: 'Salmon Falls and Thousand Springs (Reference Series 184)', publisher: 'Idaho State Historical Society', url: 'https://history.idaho.gov/wp-content/uploads/0184.pdf' },
    { title: 'Timothy O\'Sullivan and the Shoshone Falls', publisher: 'Library of Congress', url: 'https://blogs.loc.gov/picturethis/2019/03/timothy-osullivan-and-the-shoshone-falls/' },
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
  notes: { height: 'Before 1869. Zebulon Pike made the drop itself 16½ ft. The 50 ft often given probably counts the rapids too.', flow: 'The yearly mean of 93 years at the gauge of Brooklyn Park, just upstream.' },
  kind: 'Limestone ledge, now a chute of concrete',
  rock: 'Limestone on soft sandstone',
  names: 'Owámniyomni in Dakota',
  text: [
    {
      title: 'The tunnel',
      text: [
        'On the morning of 4 October 1869 some workers under the Mississippi noticed that they were getting wet. They were digging a tailrace for a mill, 2 m square and already 600 m long, in soft sandstone. The bed of the river, a sheet of limestone, was their roof. Within hours the leak had turned the tunnel into a cavern 27 m wide. The next day the roof fell in, and a whirlpool opened in the river.',
        'Bakers left their ovens and barbers their customers. People built rafts, loaded them with rocks and sank them in the hole, and stood on the last one to celebrate “the triumph of human skill”. Then the river ate the rafts. For the next six years it kept finding new ways under the limestone, and mills went into the holes.',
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
        'So the Army’s engineers built one. From 1874 to 1876 they dug a passage below the limestone from bank to bank and filled it with concrete, a wall 564 m long and up to 12 m deep. Then they laid an apron over the lip. It is concrete now, and it is what people photograph. The wall still holds. Nobody has inspected it for as long as anyone can say, and no office will admit to owning it. The drinking water of a million people depends on the pool above.',
        'On 5 September 1882 a small station on Upton Island lit the bars and shops of Washington Avenue. The Park Service calls it the first hydroelectric central station in the country. The flour mills were already there, and for fifty years no city in the United States made more flour.',
      ],
    },
    {
      title: 'Owámniyomni',
      text: [
        'Louis Hennepin named the falls after St. Anthony in 1680. He had just seen a Dakota man in an oak beside them, weeping and offering a beaver robe to the spirit of the water. The Dakota name is Owámniyomni, and the place is sacred to them. Dakota women went to Wíta Wanáǧi, Spirit Island, just below, to give birth within reach of the spray. In 1766 Jonathan Carver found that island full of eagles’ nests, because so many fish were killed trying to get up the falls. Little of the island is left.',
        'In 2020 Congress ordered the five acres beside the closed upper lock to be given up. The Dakota-led group Owámniyomni Okhódayapi was to receive them by the end of 2026, and plans prairie, oaks and a way down to the water.',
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
        'Carver said that he heard the falls from 15 miles away, and a British geologist in 1835 from nearly 30. Spread out evenly, sound loses 6 dB with each doubling of the distance. From 100 m to 24 km is almost eight doublings, or 48 dB. A fall that makes 85 dB at 100 m is down to 37 at 24 km, before the air and the trees take their share. On a still night without a city it is not absurd. See [The sound of a fall](sound).',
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
    { title: 'Owámniyomni Okhódayapi', publisher: 'Owámniyomni Okhódayapi', url: 'https://owamniyomni.org/' },
    { title: 'Mississippi River gorge landslides, Landslide Hazard Atlas', publisher: 'Hennepin County', url: 'https://www.hennepincounty.gov/-/media/hennepinus/residents/emergencies/landslides/landslide-atlas-chapter-7-mississippi-river-gorge-landslides-comp.pdf' },
    { title: 'Using St. Anthony Falls to date the end of the ice age', publisher: 'Science Education Resource Center, Carleton College', url: 'https://serc.carleton.edu/vignettes/collection/25473.html' },
    { title: 'The cutoff wall: St. Anthony Falls’ hidden hazard', publisher: 'Minnesota House of Representatives', url: 'https://www.house.mn.gov/comm/docs/t39uQU4udkCi8ijCnlhxZw.pdf' },
    { title: 'Timeline of the riverfront', publisher: 'Minnesota Historical Society', url: 'https://www.mnhs.org/millcity/learn/history/timeline' },
    { title: 'Minneapolis is ruined! The tunnel disaster of 1869', publisher: 'Historyapolis Project', url: 'https://historyapolis.com/2016/02/22/minneapolis-is-ruined-the-tunnel-disaster-of-1869/index.html' },
    { title: 'The fragile geology of St. Anthony Falls', publisher: 'Minnesota Reformer, on Patch', url: 'https://patch.com/minnesota/minneapolis/fragile-geology-st-anthony-falls-imperiled' },
    { title: 'Federal land in Minneapolis expected to transfer to Dakota-led organization (2025)', publisher: 'MPR News', url: 'https://www.mprnews.org/story/2025/04/15/federal-land-in-minneapolis-expected-to-transfer-to-dakotaled-organization-next-year' },
    { title: 'Annual mean flow, gauge 05288500, Mississippi River at Brooklyn Park', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=05288500&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
  ],
}

const rubyFalls: Fall = {
  id: 'ruby-falls',
  title: 'Ruby Falls',
  subject: 'falls',
  summary: 'A fall inside a mountain in Tennessee, found in 1928 by a man looking for a different cave.',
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
      title: 'Seventeen hours',
      text: [
        'Leo Lambert wanted to reopen the old cave at the foot of Lookout Mountain. A railroad tunnel had cut off its entrance in 1905. So Lambert raised money, bought land higher up and had a shaft dug for an elevator, down through solid limestone, at 5 ft a day. It was to be 420 ft deep. In late December 1928, at 260 ft, the drill broke into a gap too low to stand in, and air blew out of it.',
        'Lambert crawled in with a few others and a carbide lamp. They came back 17 hours later. They had followed the sound of water for some 600 m, until the floor gave out and Lambert dropped into a pool. Beside it a stream was falling out of the dark. On a later trip Ruby Lambert came along, and the fall has had her name since. She threw away the clothes that her husband had worn on the first one. The mud, according to the owners, had an overwhelming smell.',
      ],
    },
    {
      title: 'The wrong cave wins',
      text: [
        'Both caves were open to visitors by 1930. The old one had been a campsite, a hospital in the Civil War and a hideout, and had a signature said to be Andrew Jackson’s. The new one had a waterfall. Tours of the old one ended in 1935, and its elevator has since been sealed.',
        'The company still went bankrupt in the Depression. The next owners put up signs along the roads of the South that said “See Ruby Falls”, and people did. In the 1960s the cave was a fallout shelter, stocked for 720 people for several weeks.',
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
  see: ['trummelbach', 'measuring', 'falling', 'spray'],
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
      title: 'Three dams for three daughters',
      text: [
        'Coyote made these falls, and Aeneas Seymour of the Lakes people told how. An old man was starving with his three daughters because they could not reach the salmon. Coyote offered him a dam in the river in return for the youngest. The old man agreed, and then explained that the eldest had to marry first. So Coyote built falls for fishing at low water and took the eldest, built more for middle water and took the second, and built the highest for high water and got the youngest at last. That is why the falls had three levels and people could fish at any height of the river. Coyote made the old man Salmon Chief and told him to see that everybody shared.',
        'The Confederated Tribes of the Colville Reservation have printed the story in their Book of Legends, beside others in which it was Beaver’s daughter.',
      ],
    },
    {
      title: 'The Salmon Chief',
      text: [
        'The rule was kept. When David Thompson arrived in June 1811 the river was full of fish and one person was fishing, with a spear. The others were waiting. The Salmon Chief would open the season when enough fish had got past, and would divide the catch at the end of each day. Thompson thought this superstition. Some experiments later he wrote that the people here “knew the habits of the Salmon better than we did”.',
        'Between 1,000 and 2,000 people came to fish, and up to 14 tribes met here to trade, buffalo robes from the plains against shells from the coast. Baskets hung from the rocks, and salmon that failed in their leap fell into them. In 1845 the priest Pierre-Jean De Smet saw a basket emptied seven or eight times a day with about 250 fish in it each time. The painter Paul Kane, two years later, thought that the leaping fish looked like a flock of birds.',
        'Kane also explained the name. Boulders caught in hollows below the falls were driven round and round until they had worn holes as smooth as the inside of an iron kettle.',
      ],
    },
    {
      title: 'The Ceremony of Tears',
      text: [
        'The fish were going long before the dam. Canneries near the mouth of the river, 55 of them by 1886, took more than the run could stand. In 1929 the catch at the falls was 1,333 for the season. Then Grand Coulee Dam closed the river downstream. No fish ladder in the world was high enough for it. In June 1940 the tribes called people together at Kettle Falls for three days to say goodbye. Six chiefs spoke, through a loudspeaker. A senator who had long backed the dam spoke of tanks, airplanes and Hitler. The falls went under on 5 July 1941, by one account, and lie some 27 m deep in Lake Roosevelt. Until 1946 salmon still turned up at the foot of the dam.',
        'In August 2019 the Colville Tribes let salmon go above Grand Coulee, the first there in about eighty years. In 2020 they released 100 in the Sanpoil River and found 36 nests that fall. When the reservoir is drawn down very far in spring, the tallest rocks of Kettle Falls come up for a few days.',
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
    { title: 'Salmon spawn in the upper Columbia after an 80-year hiatus (2020)', publisher: 'Cascade PBS', url: 'https://www.cascadepbs.org/environment/2020/12/salmon-spawn-upper-columbia-after-80-year-hiatus/' },
    { title: 'Tribes release salmon above Grand Coulee Dam (2019)', publisher: 'Spokane Public Radio', url: 'https://www.spokanepublicradio.org/regional-news/2019-08-15/tribes-release-salmon-above-grand-coulee-dam' },
    { title: 'Evaluation of fish migration in the Sultan canyon, with leaping speeds (2006)', publisher: 'Snohomish County Public Utility District', url: 'https://www.snopud.com/wp-content/uploads/2021/08/EvalMigration_070106.pdf' },
    { title: 'Annual mean flow, gauge 12399500, Columbia River at the international boundary', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=12399500&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
  ],
}

const willamette: Fall = {
  id: 'willamette',
  title: 'Willamette Falls',
  subject: 'falls',
  summary: 'A big river fall between paper mills near Portland, where people still catch lamprey by hand.',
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
      title: 'Eels',
      text: [
        'In July people hold their breath, dive under the falls and pull fish off the rocks by hand. The fish hang on with their mouths. Pacific lamprey look like eels and are not. They have no jaws and no scales, and their kind has been around for 340 million years. A Nez Perce fisheries chairman calls them “the grandparents of the river”. They are fatty, they have been medicine as well as food, and for the tribes of the region they rank with salmon.',
        'There used to be many places like this one. Dams have drowned some and starved the others. Federal biologists wrote in 2012 that Willamette Falls is the last place in the Columbia basin where lamprey can be gathered as it was always done. The Yakama, Umatilla, Warm Springs, Nez Perce and Grand Ronde all come, and do not agree about who has the older right.',
      ],
    },
    {
      title: 'Coyote builds a trap',
      text: [
        'In the Clackamas story, as the Confederated Tribes of Grand Ronde give it, Coyote came here and found hungry people beside a river full of salmon. The water was too deep for spears. So he built a big waterfall, to bring the fish to the surface, and put a fish trap beside it.',
        'The people at the falls were the Clowewalla and the Clackamas. An American agent wrote in 1837 that they claimed the fishing and took a toll from the tribes who came for it. In 1855 the land was ceded by treaty, and the government moved them by force to the reservation at Grand Ronde.',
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
      title: 'tumwata village',
      text: [
        'The mill on the east bank closed in 2011, and the one across the river in 2025. The Grand Ronde bought the eastern one in 2019, 23 acres of it, and began to take it down. They have named the place tumwata village, after a Native name for the falls. The ground was broken in May 2026, and in December the regional government released 20 million dollars for a walk along the river. Then the public should be able to walk up to the falls again.',
      ],
    },
  ],
  technical: [
    {
      title: 'The step that sets a valley',
      text: [
        'The ledge is the edge of a lava flow that once blocked the river. It works like the sill of a bath. The Willamette above it can cut down only as fast as the basalt allows, so for a long way upstream the river is slow and nearly level. Take away the ledge and a [step](knickpoint) 12 m high would set off up the valley, as it has done in Ecuador at [San Rafael](san-rafael).',
        'In December 1861 the river at Salem reached 14,200 m³/s, 22 times the mean. What high water does to a low step is told under [Moconá](mocona).',
      ],
    },
    {
      title: 'On the set',
      text: [
        'Start from [Quiet Current](scene:Quiet Current) and widen the [river](app:river), or open [Headworks](app:headworks) and be the mill. There is no paper mill to put beside it.',
      ],
    },
  ],
  see: ['celilo', 'kettle-falls', 'hydropower', 'knickpoint', 'snoqualmie'],
  sources: [
    { title: 'Our homelands, with a statement on Willamette Falls', publisher: 'Confederated Tribes of Grand Ronde', url: 'https://www.grandronde.org/culture-history/our-homelands/' },
    { title: 'Indigenous communities catch lamprey at Willamette Falls every summer (2024)', publisher: 'Oregon Public Broadcasting', url: 'https://www.opb.org/article/2024/07/27/willamette-falls-lamprey-celebration/' },
    { title: 'Development takes shape at Willamette Falls (May 2026)', publisher: 'Oregon Public Broadcasting', url: 'https://www.opb.org/article/2026/05/28/tumwata-village-oregon-tribal-leaders-willamette-falls/' },
    { title: 'Metro approves $20 million for Grand Ronde riverwalk (December 2026)', publisher: 'Oregon Public Broadcasting', url: 'https://www.opb.org/article/2026/12/16/grand-ronde-tumwata-village-riverwalk-metro-bond/' },
    { title: 'Will Willamette River lampreys rebound for Northwest tribes? (2012)', publisher: 'National Oceanic and Atmospheric Administration', url: 'https://response.restoration.noaa.gov/node/592' },
    { title: 'Oregon City Falls A-C generator, 1889', publisher: 'Oregon Historical Society', url: 'https://www.oregonhistoryproject.org/articles/historical-records/oregon-city-falls-a-c-generator-1889/' },
    { title: 'Tribe’s historical claims to managing the Willamette Falls fishery (2018)', publisher: 'Smoke Signals, Confederated Tribes of Grand Ronde', url: 'https://www.smokesignals.org/articles/2018/12/13/beckham-report-bolsters-tribes-historical-claims-to-managing-willamette-falls-fishery/' },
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
      title: 'Lunch with Hamilton',
      text: [
        'On a July day in 1778 George Washington sat down under an oak near these falls with a few officers, and they had cold ham, tongue, biscuit and grog. One of them called the falls “meek” beside Niagara. Another was Alexander Hamilton. Thirteen years later Hamilton was running the Treasury and wanted a town that would make things, so that America need not buy them from Britain, and the Society for Establishing Useful Manufactures picked this place for it.',
        'Pierre L’Enfant, who also planned the city of Washington, was hired to lead the water to the mills and wanted an aqueduct. Peter Colt asked Hamilton to remind L’Enfant of economy, took over, and finished the job with a dam and a canal in 1794. The Society gave up spinning after five years. It kept the water, sold it by the wheel and lived on that until 1945. Paterson made cotton, silk, locomotives, Colt’s revolvers and the engine that took Lindbergh to Paris.',
      ],
    },
    {
      title: 'A river with the wrong valley',
      text: [
        'The rock is lava that came up when Africa and America began to part, some 200 million years ago. The softer rock around it has worn away, and it stands up as the Watchung ridges. In the ice age a lake filled the country behind them. When the ice let go, about 13,000 years ago, the water ran out over the ridge at this spot and found a crack more than 20 m deep in the basalt.',
        'It still falls into the side of that crack, turns hard and runs out at the end. A footbridge crosses the crack in front of the falls. Now and then a block falls off. Apart from that the falls have hardly changed since they began. Compare [Niagara](niagara), which has gone 11 km in the same time.',
      ],
    },
    {
      title: '“Some things can be done as well as others”',
      text: [
        'On 30 September 1827 a covered bridge was being pulled across the chasm, and a crowd had come to look. A roller fell into the water and the bridge hung halfway. Sam Patch, a cotton spinner who had worked in mills since the age of seven, had dodged the constables. Patch jumped, some 20 m, and swam back with the rope. The bridge led to a pleasure garden that its owner had made of the woods by the falls, which had been everybody’s, and one historian thinks that this was the point. What Patch used to say is the line above.',
        'He did it here at least twice more, moved on to Niagara in October 1829, and died on 13 November of that year at the falls of the Genesee in Rochester. He has been called the first American to make a living that way.',
      ],
    },
    {
      title: 'Saved from a road',
      text: [
        'The Lenape lived and fished along this river, and were pushed out in the 18th century. One of their names nearby, Acquackanonk, may mean “at the stream of lampreys”.',
        'In the 1960s the state planned a highway through the canals and the old mills. Mary Ellen Kramer, who was married to the mayor, fought it with a young city engineer and a student of architecture, and in 1970 the district went on the National Register, which stopped the road. Since 2011 the falls have been part of a national historical park.',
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
    { title: 'Sam Patch (Rochester History, 1991)', publisher: 'Rochester Public Library', url: 'https://www.libraryweb.org/~rochhist/v53_1991/v53i3.pdf' },
    { title: 'The wonderful leaps of Sam Patch', publisher: 'American Heritage', url: 'https://www.americanheritage.com/wonderful-leaps-sam-patch?issue=51980' },
    { title: 'Paterson’s Great Falls', publisher: 'Untapped New York', url: 'https://www.untappedcities.com/patersons-great-falls/' },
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
      title: 'The right river',
      text: [
        'In June 1805 the Missouri split in two, and Meriwether Lewis and William Clark had to choose. All their men thought it was the north fork. But the Hidatsa had told them in the winter that the true Missouri had a great waterfall in it. On 13 June Lewis, walking ahead across the plain, heard falling water and then saw spray “like a collumn of smoke”. He had the right river, and sat down to describe what he called “the grandest sight I ever beheld”. Then he found that words would not do, and wished that he were a painter.',
        'The next morning he went to see how long the rapids lasted. He found a second fall of 19 ft, then a third of nearly 50, with an edge “as regular and streight as if formed by art”, then a small one, then a fifth of 26 with an eagle’s nest on an island below it. He had met five falls in about 16 km. The last is called Black Eagle Falls, after the bird.',
      ],
    },
    {
      title: 'Half a mile',
      text: [
        'The Hidatsa were also understood to have said that the way around was half a mile. It was 18, through ravines and over prickly pear, with the canoes on homemade carts and double soles on the moccasins. It took about a month. The Blackfeet, the Shoshone and others came to the falls often, but in those weeks there was nobody to ask or to hire. At the upper camp there were grizzlies, which were animals of the plains then and ate the buffalo that the river washed up.',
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
        'Paris Gibson, who dealt in wool, had read the journals. He came to see the falls and founded a town above them in 1884 for the sake of the power. The first dam stood by 1890 or 1891. Now there are five. Black Eagle, Rainbow and the Great Falls each have one on top, Colter Falls is at the bottom of a reservoir, and only Crooked Falls, 6 m high, is as Lewis saw it. No road goes there.',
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
        '[Fault Line](scene:Fault Line) has the hard horizontal beds. In [Headworks](app:headworks) try to run five falls with water for two.',
      ],
    },
  ],
  see: ['hydropower', 'shoshone', 'knickpoint', 'celilo', 'dry-falls'],
  sources: [
    { title: 'Lewis and Clark in Montana, a geologic perspective: Great Falls of the Missouri', publisher: 'Montana Bureau of Mines and Geology', url: 'https://www.mbmg.mtech.edu/Pubs/Lewis-Clark/lewis-clark-greatfalls.asp' },
    { title: 'The five falls of the Missouri', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/000/the-five-falls-of-the-missouri.htm' },
    { title: 'The Great Falls according to Lewis', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/the-great-falls-according-to-lewis.htm' },
    { title: 'Portage route', publisher: 'National Park Service', url: 'https://www.nps.gov/places/portage-route.htm' },
    { title: 'Meriwether Lewis reaches the Great Falls', publisher: 'History.com', url: 'https://www.history.com/this-day-in-history/June-13/meriwether-lewis-reaches-the-great-falls' },
    { title: 'Montana’s greatest wonder: the Missouri River', publisher: 'University of Montana', url: 'https://www.umt.edu/this-is-montana/columns/stories/mgw-missouri-3of5.php' },
    { title: 'Great Falls, Montana', publisher: 'Encyclopedia of the Great Plains, University of Nebraska', url: 'https://plainshumanities.unl.edu/encyclopedia/doc/egp.ct.026.html' },
    { title: 'Black Eagle', publisher: 'NorthWestern Energy', url: 'https://northwesternenergy.com/black-eagle' },
    { title: 'Annual mean flow, gauge 06090300, Missouri River near Great Falls', publisher: 'United States Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=06090300&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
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
        'The black swift comes for the wall. It builds its nest there of moss and lichen, and darts in and out of the falls with insects for its young. Rainbow trout and otters use the pool, which is about 7 m deep. Douglas firs, which want more water than the lava plain has to give, grow large at the bottom.',
      ],
    },
    {
      title: 'Soft white rock',
      text: [
        'The falls are walking upstream like most falls. The layers below the basalt are weaker, the water digs them out and the lip breaks off in blocks. It has left a gorge 2 km long. One of the soft layers is a chalky white. It is diatomite, the shells of tiny algae from a very large lake that once filled the region.',
      ],
    },
    {
      title: 'Not dammed',
      text: [
        'The Ilmawi, one of the bands of the Pit River Tribe, lived beside the falls. Many of their descendants hold the falls and the blue pool to be a sacred place, and the tribe helps to look after the park. In 2024 it got back 650 hectares of meadow higher up, where Burney Creek begins.',
        'In 1917 a power company began to buy the land and the water of the Pit River. Frank and Scott McArthur, who feared for the falls, bought the 160 acres around them first and gave them to the state in 1920. All they asked was that the park be named after their parents. The river was dammed all the same, a little farther down. So many people come now that on summer weekends the gate closes when the lot is full.',
      ],
    },
  ],
  technical: [
    {
      title: 'Why springs do not freeze',
      text: [
        'To cool 1 kg of water from 8 °C to 0 takes 8 × 4.19 = 34 kJ. At 4.4 m³/s the creek brings 4,400 × 34,000 J = 150 MW of warmth with it, all winter, compared with ice water. The fall itself adds 0.09 °C on the way down, which is not worth mentioning. A creek fed by snowmelt at 0 °C has no such reserve, and that is why [Takakkaw](takakkaw) freezes and Burney does not. See [Frozen falls](freezing).',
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
  see: ['seasons', 'freezing', 'basalt-columns', 'retreat', 'multnomah'],
  sources: [
    { title: 'Geological Gems of California State Parks, note 25: McArthur-Burney Falls', publisher: 'California Geological Survey and California State Parks', url: 'https://demo2.parks.ca.gov/pages/734/files/GeoGem%20Note%2025%20McArthru%20Burney%20Falls%20Memorial%20State%20Park.pdf' },
    { title: 'McArthur-Burney Falls Memorial State Park brochure (2016)', publisher: 'California State Parks', url: 'https://www.parks.ca.gov/pages/455/files/mcarthurburneyfallsmemorialspfinalweblayout120816.pdf' },
    { title: 'Falls trail nature saunter, video transcript', publisher: 'California State Parks', url: 'https://demo2.parks.ca.gov/pages/735/files/transcriptfallstrailtourmcarthurburneyfalls.pdf' },
    { title: 'McArthur-Burney Falls Memorial State Park', publisher: 'California State Parks', url: 'https://www.parks.ca.gov/?page_id=455' },
    { title: 'Burney Gardens protected forever and returned to the Pit River Tribe (2024)', publisher: 'Shasta Land Trust', url: 'https://shastalandtrust.squarespace.com/blog/2024/6/10/burney-gardens-protected-forever-amp-returned-to-the-pit-river-tribe' },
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
        'From across the valley there is no doubt that two rivers are going over that cliff. They are white, they fan out, they have folds and drips. They do not move. The water that made them comes from a few small springs.',
        'The springs come up on a shelf at the edge and bubble, which is what the name says: the water boils. It is at 17 to 19 °C. What bubbles is carbon dioxide. The water has been deep down and has taken up lime, gypsum and salt on the way, under pressure. In the open the gas leaves and the lime settles. See [Travertine](travertine).',
      ],
    },
    {
      title: 'Canals that turned to stone',
      text: [
        'Under the crust there are walls. People settled here between 300 and 100 BC, by the latest study, and later led the springs down the slope in narrow canals to rows of small terraces. The lime settled in the canals too, and the whole work turned to stone.',
        'In 1967 the archaeologist James Neely explained it as one of the oldest irrigated fields in Mexico. In 1987 three others looked at the chemistry of the water and said that these had been salt pans. Another replied in the same journal. In 2016 Fabio Flores Granados of the national university, who had dug there too, believed neither. The terraces are a meter or two wide, no farm tool was ever found on them, the soil is salty, and there are signs of offerings by the springs. In this reading the people of the place had built a sacred mountain of water.',
      ],
    },
    {
      title: 'Whose water?',
      text: [
        'Two communities claim these springs. San Isidro Roaguía, the village beside them, built pools and huts and lives on the visitors. San Lorenzo Albarradas, the town it belongs to, says that the land and the income are its own. The site was closed for that in 2005, and again in March 2021, when the town announced that it was for good. In October of that year the village opened it, for 200 people a day. Ask before you drive.',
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
    { title: 'Pocitos and registros: comments on water-control features at Hierve el Agua (1989)', publisher: 'American Antiquity, Cambridge University Press', url: 'https://www.cambridge.org/core/journals/american-antiquity/article/abs/pocitos-and-registros-comments-on-watercontrol-features-at-hierve-el-agua-oaxaca/A05B6993378F7BD32CA19F539E84E2E7' },
    { title: 'Hierve el Agua', publisher: 'Showcaves of the World', url: 'https://showcaves.com/english/mx/karst/HierveElAgua.html' },
    { title: 'Hierve el Agua ya recibe a turistas tras ser reabierto (November 2021)', publisher: 'SDP Noticias', url: 'https://www.sdpnoticias.com/estados/oaxaca/hierve-el-agua-en-oaxaca-ya-recibe-a-turistas-tras-ser-reabierto/' },
    { title: 'Hierve el Agua cerrará definitivamente para turistas (March 2021)', publisher: 'adn Noticias', url: 'https://www.adn40.mx/mexico/hierve-el-agua-oaxaca-turistas-erv/' },
  ],
}

export const northAmerica: readonly Fall[] = [
  niagara, multnomah, latourell, yosemite, havasu, snoqualmie, dryFalls, palouse, horsetailYosemite, bridalveil,
  akaka, cumberland, celilo, montmorency, churchill, takakkaw, helmcken, della, yellowstoneLower, shoshone, saintAnthony, rubyFalls, kettleFalls, willamette, passaic, greatFallsMissouri, burney, hierveElAgua,
]
