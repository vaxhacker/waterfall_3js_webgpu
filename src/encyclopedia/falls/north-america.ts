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
  see: ['retreat', 'hydropower', 'plunge-pool', 'white-water', 'yellowstone-lower'],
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
        'The upper fall drops 165 m into a rock bowl. After a step of 9 ft the lower fall drops another 21 m. Benson Bridge crosses the creek between the two. In 1916 the U.S. Geological Survey measured 620 ft in all. Old photographs had claimed over 800.',
        'Springs on Larch Mountain feed the creek. It is usually fullest in winter and spring.',
      ],
    },
    {
      title: 'Built from lava',
      text: [
        'The cliff is a stack of lava flows. The Forest Service counts six of them in the face. Lava filled this country again and again between 6 and 17 million years ago.',
        'Then came water. [Ice Age floods](dry-falls) from Montana tore down the Columbia and left the gorge with steep walls. Side streams that once sloped down to the river now fall off the edge.',
        'Spray does the fine work. It freezes in the cracks of the [basalt](basalt-columns) and breaks off blocks, so the fall stands at the back of a rounded alcove.',
      ],
    },
    {
      title: 'The rock that fell',
      text: [
        'On 4 September 1995 a block about 12 m long broke from the upper fall and burst in the pool. Splinters hurt 20 people on the bridge. The upper pool has been closed ever since.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'Multnomah is the name of a Chinookan people who lived on Sauvie Island. Nobody knows who first gave it to the falls.',
        'Simon Benson, who had made his money in timber, paid for the bridge of 1914. In 1915 he gave the falls to the city of Portland.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Multnomah Falls](scene:Multnomah Falls) is an interpretation. The bridge, the shelf and the shorter second drop are there. The two real falls are far less alike in height than the two you see.',
      ],
    },
  ],
  scenes: ['Multnomah Falls'],
  see: ['latourell', 'basalt-columns', 'celilo', 'dry-falls', 'freezing'],
  sources: [
    { title: 'Multnomah Falls (historical record)', publisher: 'Oregon History Project (Oregon Historical Society)', url: 'https://www.oregonhistoryproject.org/articles/historical-records/multnomah-falls/' },
    { title: 'Multnomah Falls', publisher: 'Friends of the Columbia Gorge', url: 'https://gorgefriends.org/find-a-hike/multnomah-falls/' },
    { title: 'Multnomah Falls, Multnomah County, Oregon', publisher: 'Northwest Waterfall Survey', url: 'https://www.waterfallsnorthwest.com/waterfall/Multnomah-Falls-4051' },
    { title: 'HAER No. OR-36-I, Historic Columbia River Highway, Multnomah Falls Footbridge', publisher: 'Historic American Engineering Record (Library of Congress)', url: 'https://tile.loc.gov/storage-services/master/pnp/habshaer/or/or0300/or0369/data/or0369data.pdf' },
    { title: 'Multnomah Falls Area', publisher: 'U.S. Forest Service', url: 'https://www.fs.usda.gov/r06/columbiarivergorge/recreation/multnomah-falls-area' },
    { title: 'Multnomah Falls (recreation site)', publisher: 'U.S. Forest Service', url: 'https://www.fs.usda.gov/r06/columbiarivergorge/recreation/multnomah-falls' },
    { title: 'Wonders of the Columbia Gorge', publisher: 'Friends of the Columbia Gorge', url: 'https://gorgefriends.org/wonders-of-the-columbia-gorge/' },
    { title: 'First Peoples in the Portland Basin', publisher: 'Oregon History Project (Oregon Historical Society)', url: 'https://www.oregonhistoryproject.org/narratives/commerce-climate-and-community-a-history-of-portland-and-its-people/introduction-3/first-peoples-in-the-portland-basin/' },
    { title: 'National Register nomination: Multnomah Falls Lodge and Footpath', publisher: 'National Park Service (National Register of Historic Places)', url: 'https://npgallery.nps.gov/NRHP/GetAsset/NRHP/81000512_text' },
    { title: 'A Self-Guided Tour of the Geology of the Columbia River Gorge, Open File Report 2004-7', publisher: 'Washington Division of Geology and Earth Resources (copy at Washington State Digital Archives)', url: 'https://digitalarchives.wa.gov/do/3f9f3cf42d5d9798ec01a643a13f9f2c.pdf' },
    { title: 'Slide injures 20 people at Multnomah Falls (5 September 1995)', publisher: 'The Spokesman-Review', url: 'https://www.spokesman.com/stories/1995/sep/05/slide-injures-20-people-at-multnomah-falls/' },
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
        'Coming from Portland on the old Columbia River Highway, it is the first of the gorge’s high falls. The road crosses the creek on a concrete bridge of 1914, and the path to the foot goes under it.',
      ],
    },
    {
      title: 'Columns',
      text: [
        'The cliff is split into tall [columns](basalt-columns). They formed as a thick flow of lava cooled and cracked. Oregon’s geological survey thinks this flow filled an old stream valley. It lacks the blocky joints that most flows of its kind have.',
      ],
    },
    {
      title: 'The yellow patch',
      text: [
        'Beside the water the rock is a strong yellow-green. The color is a crust of lichen, and it can look as if it were lit from behind.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The falls are named for the Latourell family. The Talbot family gave the land to the state in 1929.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Latourell Falls](scene:Latourell Falls) is an interpretation. It has the columns, the narrow jet and raking light. The lichen is missing, and the drop is a tenth of the real one.',
      ],
    },
  ],
  diagram: 'columns',
  scenes: ['Latourell Falls'],
  see: ['basalt-columns', 'multnomah', 'behind-the-fall', 'svartifoss'],
  sources: [
    { title: 'Latourell Falls Trailhead (Guy W. Talbot)', publisher: 'Oregon State Parks', url: 'https://stateparks.oregon.gov/index.cfm?do=park.profile&parkId=112' },
    { title: 'Latourell Falls, Multnomah County, Oregon', publisher: 'Northwest Waterfall Survey', url: 'https://www.waterfallsnorthwest.com/waterfall/Latourell-Falls-4061' },
    { title: 'National Historic Landmark nomination: Columbia River Highway', publisher: 'National Park Service', url: 'https://npgallery.nps.gov/GetAsset/51ba64ac-e576-44cf-b3a4-11ce51588267' },
    { title: 'Latourell Falls Loop', publisher: 'Friends of the Columbia Gorge', url: 'https://gorgefriends.org/find-a-hike/latourell-falls-loop/' },
    { title: 'Columnar jointing in the basalt cliffs at Latourell Falls', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/media/images/columnar-jointing-basalt-cliffs-latourell-falls-or' },
    { title: 'Oregon Geology, vol. 46, no. 9 (field trip guide)', publisher: 'Oregon Department of Geology and Mineral Industries', url: 'https://pubs.oregon.gov/dogami/og/OGv46n09.pdf' },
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
        'The creek rises from springs loaded with calcium, magnesium and bicarbonate, picked up from limestone. Where the water is stirred it loses carbon dioxide and lays down [travertine](travertine). Every fall on this creek stands on a thick plug of it.',
        'The same chemistry gives the color. The dissolved minerals and the travertine send back a strong blue-green.',
      ],
    },
    {
      title: 'Built up and torn down',
      text: [
        'Floods undo the work. In January 1910 one destroyed the village of Supai and cut a notch about 9 m deep in the lip of this fall. In 1990 a flood of 575 m³/s struck the village again.',
        'In August 2008 the creek rose 2.5 m overnight. It left its bed, went around old Navajo Falls and made two new falls. Havasu lost its pair of jets and came down as one.',
      ],
    },
    {
      title: 'Whose canyon',
      text: [
        'This is Havasupai land, outside the national park. The tribe says its village, Supai, has been home for over 1,000 years.',
        'There is no road. Visitors need a reservation and walk 8 miles to Supai, then 2 more to the campground. The tribe asks people to treat the land and water as sacred. Its rules forbid jumping from the falls, flying drones and photographing people or sacred places.',
      ],
    },
    {
      title: 'Flood season',
      text: [
        'Storms from about July to September bring sudden floods. One on 22 August 2024 killed a woman and stranded more than a hundred people.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Havasu Falls](scene:Havasu Falls) is an interpretation. Two streams meet in a turquoise pool under red walls, much as they did before the flood of 2008.',
      ],
    },
  ],
  scenes: ['Havasu Falls'],
  see: ['travertine', 'plitvice', 'kuang-si'],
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
      title: 'The fall',
      text: [
        'A rock on the rim parts the river into two plumes. They join on the way down and land 82 m below.',
      ],
    },
    {
      title: 'A sacred place',
      text: [
        'The Snoqualmie Tribe holds the falls to be the birthplace of its people. In the tribe’s teaching, Moon the Transformer turned a wooden fish weir into the waterfall. In September 2009 the falls were listed on the National Register as a Traditional Cultural Property. In 2019 the tribe bought the lodge at the brink and about 45 acres around it.',
        'In Lushootseed the fall is šəqaʔłdəł, which the tribe’s lessons gloss as “upper lip”. The plunge pool has a name of its own, sqʷəd.',
      ],
    },
    {
      title: 'Power in a cave',
      text: [
        'Engineers cut a chamber in the rock under the falls and put the generators there. They started on 31 July 1899. It was the first power plant built wholly underground. With a second plant of 1910 downstream, the site is rated at about 54 MW. See [Power from a fall](hydropower).',
      ],
    },
  ],
  see: ['hydropower', 'churchill', 'palouse'],
  sources: [
    { title: 'National Register of Historic Places Registration Form, Snoqualmie Falls', publisher: 'National Park Service', url: 'https://npgallery.nps.gov/GetAsset/88f12c2b-db08-4c31-9c59-36acf64e305e' },
    { title: 'First Twin Peaks Festival commences in North Bend on August 14, 1992.', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/11182' },
    { title: 'Snoqualmie Falls', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/281' },
    { title: 'Snoqualmie Tribe Concerned with Unregulated Air Traffic at Snoqualmie Falls', publisher: 'Snoqualmie Indian Tribe', url: 'https://snoqualmietribe.us/snoqualmie-tribe-concerned-with-unregulated-air-traffic-at-snoqualmie-falls/' },
    { title: 'Lesson Plan: Stories of the Land (Grades 3-5)', publisher: 'Snoqualmie Indian Tribe', url: 'https://curriculum.snoqualmietribe.us/wp-content/uploads/2026/01/Lesson-Plan_Stories-of-the-Land.pdf' },
    { title: 'Snoqualmie, Muckleshoot Tribes Close Historic Deal to Transfer Salish Lodge and Land', publisher: 'Snoqualmie Indian Tribe', url: 'https://snoqualmietribe.us/snoqualmie-muckleshoot-tribes-close-historic-deal-to-transfer-salish-lodge-and-land/' },
    { title: 'Snoqualmie Falls generators begin producing electricity on July 31, 1899.', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/3533' },
    { title: 'About Snoqualmie Falls', publisher: 'Puget Sound Energy', url: 'https://www.pse.com/en/pages/facilities/snoqualmie-falls' },
    { title: 'Snoqualmie Falls Cavity Generating Station', publisher: 'American Society of Civil Engineers', url: 'https://www.asce.org/about-civil-engineering/history-and-heritage/historic-landmarks/snoqualmie-falls-cavity-generating-station' },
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
        'The cliffs run for about 5 km. During the last ice age a lobe of ice dammed the Clark Fork in northern Idaho and held back Glacial Lake Missoula in Montana. The dam failed again and again, perhaps as often as 100 times. The largest of the channels that the floods cut runs through here.',
        'At full flood the cliff would hardly have shown. The water over it was so deep that the drop made little more than a dip in the surface.',
      ],
    },
    {
      title: 'How it moved',
      text: [
        'The flood plucked blocks of jointed basalt from the foot of the cliff until the lip caved in. The falls [ate their way upstream](retreat) for about 32 km and left the Lower Grand Coulee behind them.',
      ],
    },
    {
      title: 'An idea too big',
      text: [
        'J Harlen Bretz proposed in 1923 that one huge flood had carved this country. Few geologists believed it. Joseph Pardee had already found the old shorelines of the lake near Missoula, which gave the flood its source. By the 1970s the idea was accepted.',
      ],
    },
  ],
  see: ['retreat', 'palouse', 'dettifoss', 'celilo'],
  sources: [
    { title: 'Sun Lakes-Dry Falls State Park', publisher: 'National Park Service', url: 'https://www.nps.gov/places/sun-lakes-dry-falls-state-park.htm' },
    { title: 'The Channeled Scablands of Eastern Washington: The Geologic Story of the Spokane Flood', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/gip/70007447/report.pdf' },
    { title: 'Ice Age Floods', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/000/ice-age-floods.htm' },
    { title: 'Ice Age Floods in Washington', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/file/8449' },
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
      title: 'A river that changed its mind',
      text: [
        'The Palouse River used to turn west. [Ice Age floods](dry-falls) broke over the divide and cut a shorter way down to the Snake. The new fall then retreated upstream to where it stands, some miles short of the Snake. Few falls on the floods’ path still run.',
      ],
    },
    {
      title: 'Names and tradition',
      text: [
        'This is the homeland of the Palus. In their tradition Beaver tore the canyon open as he fled down the river from giant hunters, and his claw marks are still pointed out on the walls. The number of hunters changes with the teller.',
      ],
    },
    {
      title: 'State waterfall',
      text: [
        'In 2014 it became Washington’s official state waterfall. Schoolchildren from the area had written the bill. Five years before, on 21 April 2009, Tyler Bradt took a kayak over the edge, a world record then for a kayak descent.',
      ],
    },
  ],
  see: ['dry-falls', 'basalt-columns', 'retreat'],
  sources: [
    { title: 'Washington State Waterfall', publisher: 'Washington State Legislature', url: 'https://leg.wa.gov/learn-and-participate/educational-resources/state-symbols/waterfall' },
    { title: 'Palouse Falls State Park', publisher: 'National Park Service', url: 'https://www.nps.gov/places/palouse-falls-state-park.htm' },
    { title: 'Palouse Falls', publisher: 'Spokane Historical (Eastern Washington University)', url: 'https://spokanehistorical.org/items/show/428' },
    { title: 'Cultural Landscapes: People of the Land', publisher: 'Confederated Tribes of the Colville Reservation', url: 'https://www.bpa.gov/-/media/Aep/environmental-initiatives/cultural-resources/cct-landscape-people-of-the-land-brochure-2013.pdf' },
    { title: 'Ice Age Floods in Washington', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/file/8449' },
    { title: 'An Exquisite Scar', publisher: 'Washington State Magazine, Washington State University', url: 'https://magazine.wsu.edu/2004/08/01/an-exquisite-scar/' },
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
        'The creek comes some 16 km down from Ostrander Lake, the one small lake at its head. Ice cut the main valley much deeper than the creek could cut its own. The creek’s gulch now ends in the air, a clear case of a [hanging valley](hanging-valley).',
        'The last glacier in the valley, about 20,000 years ago, ended close to here. The foot of the fall and the edge of the ice were neighbors.',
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
  see: ['falling', 'measuring', 'wallaman', 'behind-the-fall', 'jog'],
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
  kind: 'Curtain',
  rock: 'Rockcastle conglomerate, a pebbly sandstone',
  text: [
    {
      title: 'Held up by pebbles',
      text: [
        'A hard, pebbly sandstone holds the lip. The falls began far downstream near Burnside, some 40 miles away by river, and have [cut their way back](retreat) to here.',
      ],
    },
    {
      title: 'The moonbow',
      text: [
        'On clear nights near full moon the mist shows a [moonbow](spray-bow). It is best when the moon is low. It is often called the only one in the Western Hemisphere. It is not: [Yosemite Falls](yosemite) has them too.',
      ],
    },
    {
      title: 'Nearly dammed',
      text: [
        'In the 1920s a power company planned a dam above the falls and a tunnel to carry the river around them. T. Coleman du Pont offered to buy the land for Kentucky instead. The legislature accepted in March 1930, and it became a state park in 1931.',
      ],
    },
  ],
  diagram: 'bow',
  see: ['spray-bow', 'retreat', 'hydropower', 'yosemite'],
  sources: [
    { title: 'Cumberland Falls Moonbow', publisher: 'Kentucky Historical Society (ExploreKYHistory)', url: 'https://explorekyhistory.ky.gov/items/show/727' },
    { title: 'Geology of Kentucky, Chapter 20: Natural and Scenic Features (A. C. McFarlan)', publisher: 'University of Kentucky book, online edition of the Kentucky Paleontological Society', url: 'https://www.uky.edu/OtherOrgs/KPS/goky/pages/gokych20.htm' },
    { title: 'Cumberland Falls', publisher: 'Kentucky Department of Tourism', url: 'https://www.kentuckytourism.com/places-to-go/natural-attractions/cumberland-falls' },
    { title: 'Civilian Conservation Corps at Cumberland Falls', publisher: 'Kentucky Historical Society (ExploreKYHistory)', url: 'https://explorekyhistory.ky.gov/items/show/730' },
    { title: 'If not for DuPont in the 1920\'s, Cumberland Falls might have been eliminated to make hydro-electric dam', publisher: 'The News Journal (Corbin, Kentucky)', url: 'https://thenewsjournal.net/if-not-for-dupont-in-the-1920s-cumberland-falls-might-have-been-eliminated-to-make-hydro-electric-dam/' },
    { title: 'Lower Yosemite Fall Viewing Area', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/yosemite-falls.htm' },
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
        'People fished salmon at Wyam and along the narrows below it for more than 10,000 years. Families kept their own places on wooden platforms over the water and worked long dip nets. As many as 5,000 people gathered here to fish and trade.',
        'Wyam is said to mean “echo of falling water”.',
      ],
    },
    {
      title: '10 March 1957',
      text: [
        'On that morning The Dalles Dam closed its gates. About four and a half hours later the falls were under water, with at least 10,000 people watching. The year before, Chief Tommy Thompson had led the last First Salmon rite at Celilo while the falls still ran.',
        'The government paid about 26.8 million dollars to the Yakama, Warm Springs, Umatilla and Nez Perce for the flooded fishing places. It did not buy their treaty right to fish.',
      ],
    },
    {
      title: 'Still there',
      text: [
        'People living near the falls had heard blasting, and many came to believe that the falls had been blown up. Sonar maps released in 2008 show the basalt largely whole on the bed of the lake.',
      ],
    },
  ],
  see: ['guaira', 'churchill', 'hydropower', 'dry-falls'],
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
        'The river drops 83 to 85 m, about 30 m more than [Niagara](niagara). It comes down the plane of a fault. On the north side is gneiss more than a billion years old, with limestone on top. On the south are mostly shale and sandstone of about 450 million years.',
      ],
    },
    {
      title: 'The sugarloaf',
      text: [
        'In winter the spray freezes into a [cone](freezing) at the foot, often 30 m high. Sliding down the pain de sucre was a favorite outing in the 19th century.',
      ],
    },
    {
      title: 'Battle and light',
      text: [
        'On 31 July 1759 French troops threw back a British attack on the cliffs beside the falls. At the end of September 1885 current from a small power station here lit 34 arc lamps on Dufferin Terrace in Québec City.',
        'A local legend tells of Mathilde, who leapt from the falls in her wedding dress after her fiancé died in the battle. The thin fall next door is called La Dame Blanche for her.',
      ],
    },
  ],
  see: ['freezing', 'hydropower', 'niagara', 'churchill'],
  sources: [
    { title: 'Chute Montmorency', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/chute-montmorency' },
    { title: 'La chute Montmorency : son histoire géologique', publisher: 'Géologie Québec (Gouvernement du Québec)', url: 'https://gq.mines.gouv.qc.ca/geologie-pour-tous/la-chute-montmorency-son-histoire-geologique/' },
    { title: 'Chute Montmorency (fiche toponymique)', publisher: 'Commission de toponymie du Québec', url: 'https://toponymie.gouv.qc.ca/ct/ToposWeb/Fiche.aspx?no_seq=42134' },
    { title: 'Chute Montmorency', publisher: 'Ville de Québec', url: 'https://www.ville.quebec.qc.ca/citoyens/patrimoine/quartiers/montmorency/interet/chute-montmorency.aspx' },
    { title: 'Chute de la Dame blanche', publisher: 'Ville de Québec', url: 'https://www.ville.quebec.qc.ca/citoyens/patrimoine/quartiers/montmorency/interet/chute-de-la-dame-blanche.aspx' },
    { title: 'History of electricity in Québec: Early years', publisher: 'Hydro-Québec', url: 'https://hydroquebec.com/history-electricity-in-quebec/timeline/early-years.html' },
    { title: 'Montmorency', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/montmorency' },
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
        'The Innu name Patshishetshuanau means the place where the current makes clouds. Before 1971 the fall could be seen and heard 16 km away.',
        'In 1965 Premier Joseph Smallwood renamed the river for Winston Churchill, and the falls took the name too.',
      ],
    },
    {
      title: 'Turned off',
      text: [
        'The river now goes to an underground station that sent out its first power in December 1971. It is rated at 5,428 MW. What is left of the falls is a trickle.',
        'The reservoir covered more than 1,300 square km of Innu land. No record shows that the government asked the Innu, and it paid them nothing at the time.',
      ],
    },
  ],
  technical: [
    {
      title: 'Checking the rating',
      text: [
        'The station has a net head of 312.4 m, and the long-term mean flow is 1,387.5 m³/s. At 90 percent efficiency that gives about 3,830 MW around the clock. The rated 5,428 MW is higher because the reservoir lets the turbines run above the mean flow when power is wanted and below it at other times. Try both in [Power from a fall](diagram:power).',
      ],
    },
  ],
  diagram: 'power',
  see: ['hydropower', 'guaira', 'snoqualmie', 'celilo'],
  sources: [
    { title: 'Churchill Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/churchill-falls' },
    { title: 'Churchill River (Labrador)', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/churchill-river-labrador' },
    { title: 'The Power of Names - Pepamuteiati nitassinat: As we walk across our land', publisher: 'Innu Places (Innu place-names project)', url: 'https://innuplaces.ca/the-power-of-names/' },
    { title: 'Newfoundland and Labrador Studies 2205, chapter 6, topic 2', publisher: 'Heritage Newfoundland & Labrador (Memorial University)', url: 'https://www.heritage.nf.ca/nl-studies-2205/chapter-6-topic-2.pdf' },
    { title: 'Celebrating 50 years since the first delivery of power at the Churchill Falls Generating Station', publisher: 'Newfoundland and Labrador Hydro', url: 'https://nlhydro.com/celebrating-50-years-since-the-first-delivery-of-power-at-the-churchill-falls-generating-station/' },
    { title: 'Electrifying Labrador', publisher: 'Heritage Newfoundland & Labrador (Memorial University)', url: 'https://www.heritage.nf.ca/articles/economy/electrifying-labrador.php' },
    { title: 'Churchill Falls: engineering and specifications', publisher: 'IEEE Canada', url: 'https://ewh.ieee.org/reg/7/millennium/churchill/cf_engineering.html' },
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
  notes: { drop: 'The largest step, from the laser survey. An encyclopedia gives 254 m for the whole fall.', height: 'A laser survey gives the lower figure. Parks Canada gives 373 m on its website and about 380 in its guide.' },
  kind: 'Plunge with steps',
  text: [
    {
      title: 'From ice to river',
      text: [
        'Meltwater from the Daly Glacier runs down a U-shaped [hanging valley](hanging-valley) and off its end into the Yoho Valley. The biggest of its steps is about 260 m.',
        'The name was taken from a Cree word, “it is magnificent”, and made official in 1904.',
      ],
    },
    {
      title: 'How high?',
      text: [
        'Parks Canada says 373 m. A survey with laser and GPS for a waterfall database came to 302 m. The database calls 380 m, which is often quoted, an overestimate. See [How falls are measured](measuring).',
      ],
    },
  ],
  see: ['hanging-valley', 'measuring', 'della', 'krimml'],
  sources: [
    { title: 'Waterfall hikes', publisher: 'Parks Canada', url: 'https://parks.canada.ca/voyage-travel/experiences/sports/randonnee-hiking/chutes-waterfalls' },
    { title: 'Takakkaw Falls (BC Geographical Names record)', publisher: 'BC Geographical Names Office', url: 'https://apps.gov.bc.ca/pub/bcgnws/names/17560.html' },
    { title: 'Takakkaw Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/takakkaw-falls' },
    { title: 'Takakkaw Falls', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/index.php/waterfall/Takakkaw-Falls-2397' },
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
  notes: { height: 'An encyclopedia gives 137 m and the park service 145.' },
  kind: 'Plunge',
  rock: 'Layers of old lava',
  text: [
    {
      title: 'Off the plateau',
      text: [
        'The Murtle River runs over flat layers of old lava and off the edge into a round canyon. It has cut back through several of the layers.',
        'The falls carry the name of John Sebastian Helmcken, a doctor who came from England in 1850 and later served as speaker of the assembly.',
      ],
    },
    {
      title: 'Spray ice',
      text: [
        'In winter the [spray freezes](freezing) into a great cone at the foot, and icicles cover the canyon walls. In 2010 Will Gadd and Tim Emmett climbed the spray ice beside the falls. They named the route Spray On and graded it WI10, far harder than most ice.',
      ],
    },
  ],
  see: ['freezing', 'behind-the-fall', 'takakkaw', 'basalt-columns'],
  sources: [
    { title: 'Helmcken Falls (BC Geographical Names record)', publisher: 'BC Geographical Names Office', url: 'https://apps.gov.bc.ca/pub/bcgnws/names/29284.html' },
    { title: 'Helmcken Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/helmcken-falls' },
    { title: 'Wells Gray Park: Corridor area', publisher: 'BC Parks', url: 'https://bcparks.ca/wells-gray-park/corridor-area/' },
    { title: 'Helmcken Falls in its Winter Majesty', publisher: 'Wells Gray (local tourism organisation, wellsgray.ca)', url: 'https://wellsgray.ca/things-to-do/ski-snow-ice/winter-waterfalls/' },
    { title: 'Helmcken Falls Viewpoint', publisher: 'Information Wells Gray', url: 'https://wellsgraypark.info/helmcken-falls-viewpoint/' },
    { title: 'Climbing Spray Ice Helmcken Falls', publisher: 'Will Gadd (climber\'s own site)', url: 'https://willgadd.com/climbing-spray-ice-helmcken-falls/' },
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
        'Most of the year the water comes down in steps of about 244 m, 61 m and 122 m. After heavy rain they run together. A surveyor, N. C. Stewart, measured the whole by triangulation in 1937.',
        'It is often called the highest in Canada. A waterfall database disagrees, so this encyclopedia leaves the title open.',
      ],
    },
    {
      title: 'Joe and Della',
      text: [
        'Prospector Joe Drinkwater named the falls and the lake for his wife, Della. He mined gold nearby and hauled his ore on a cable strung down the cliff. Bits of it are still there. The trail starts across Great Central Lake, so it can be reached only by boat.',
      ],
    },
  ],
  see: ['measuring', 'takakkaw', 'yosemite'],
  sources: [
    { title: 'Della Falls (BC Geographical Names record)', publisher: 'BC Geographical Names Office', url: 'https://apps.gov.bc.ca/pub/bcgnws/names/13779.html' },
    { title: 'Strathcona Park', publisher: 'BC Parks', url: 'https://bcparks.ca/strathcona-park/' },
    { title: 'Della Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/della-falls' },
    { title: 'Della Falls, British Columbia, Canada', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Della-Falls-1890' },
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
        'Hot groundwater rose through the lava below the falls and turned much of it soft. The river cut that part away quickly and stopped at the hard edge. The canyon is some 240 to 370 m deep.',
        'Iron and sulfur in the altered rock color the walls. The park calls it rusting.',
      ],
    },
    {
      title: 'The green stripe',
      text: [
        'A notch in the lip makes the water deeper at one point. There it leaves the edge in a smooth sheet that stays clear for longer, and you see its own green. Everywhere else it breaks up at once and turns [white](white-water).',
      ],
    },
    {
      title: 'A name from far away',
      text: [
        'The yellow walls did not name the river. The name translates a Hidatsa one, Mi tse a-da-zi, Rock Yellow River. It belonged to sandstones far downstream in Montana.',
      ],
    },
  ],
  see: ['white-water', 'seasons', 'niagara', 'retreat', 'falling'],
  sources: [
    { title: 'Canyon Village and the Grand Canyon', publisher: 'National Park Service', url: 'https://www.nps.gov/yell/planyourvisit/canyonplan.htm' },
    { title: 'Spectacular waterfalls are an often-hidden gem of Yellowstone National Park', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/observatories/yvo/news/spectacular-waterfalls-are-often-hidden-gem-yellowstone-national-park' },
    { title: 'Frequently Asked Questions', publisher: 'National Park Service', url: 'https://www.nps.gov/yell/faqs.htm' },
    { title: 'Yellowstone, Redstone, Greenstone, Blueschist: what makes rocks so colorful?', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/observatories/yvo/news/yellowstone-redstone-greenstone-blueschist-what-makes-rocks-so-colorful' },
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
        'Near the end of the Ice Age a huge lake to the south spilled over its rim, and the top 105 m of it ran off down the Snake. The Bonneville Flood scoured this stretch of canyon and left the falls in its floor. Idaho State University gives dates from 14,500 to 18,000 years ago.',
        'Most falls [move](retreat). This one has worn back very little since. The rock is thick, hard and full of silica.',
      ],
    },
    {
      title: 'A river with a timetable',
      text: [
        'On 1 March 1905 the gates of Milner Dam closed upstream to fill the irrigation canals, and that night Shoshone Falls went dry. The canals can still take the whole river. By autumn the rock may be almost bare.',
        'By day in the summer tourist season the power company lets at least 8.5 m³/s over the lip. Come in spring, when the snow melts, to see it full. A [plant](hydropower) at the falls has run since 1907 and can give 14.7 MW.',
      ],
    },
    {
      title: 'Where the salmon stopped',
      text: [
        'A salmon in the pool below had swum 990 km up the Snake and could go no further. Shoshone, Bannock and other peoples came here to fish and camp.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The Shoshone tell that Coyote upset an old woman’s basket of fish and piled up rocks to stop the water it let loose. In some tellings the last of those dams became Shoshone Falls. In another it is Twin Falls.',
        'Until 1849 they were called the Canadian Falls. Men of a mounted-rifle expedition renamed them for the Shoshone people. Timothy O’Sullivan photographed them in 1868 for a government survey and came back in 1874.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Shoshone Falls](scene:Shoshone Falls) is an interpretation. Broken fans of water come down over dark rock at sunset, with the clouds reflected between them. The drop is 6.5 m, a tenth of the real one.',
      ],
    },
  ],
  scenes: ['Shoshone Falls'],
  see: ['hydropower', 'niagara', 'palouse', 'dry-falls'],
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
  ],
}

export const northAmerica: readonly Fall[] = [
  niagara, multnomah, latourell, yosemite, havasu, snoqualmie, dryFalls, palouse, horsetailYosemite, bridalveil,
  akaka, cumberland, celilo, montmorency, churchill, takakkaw, helmcken, della, yellowstoneLower, shoshone,
]
