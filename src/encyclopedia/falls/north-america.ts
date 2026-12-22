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
    flow: 'The least that treaty allows over the falls, by hour and season. The river itself averages about 5,700 m³/s.',
  },
  kind: 'Curtain over a hard cap',
  rock: 'Lockport dolostone over Rochester Shale',
  names: 'Also Onguiaahra',
  text: [
    {
      title: 'Two falls, one river',
      text: [
        'The Niagara River carries the water of Lake Erie north to Lake Ontario. Goat Island splits it just above the drop. Horseshoe Falls, on the Canadian side, takes 80 to 90 percent of the water. The American Falls take the rest.',
        'The American Falls stand 59 m high, but fallen blocks are piled at their foot, so the clear drop is only 21 to 34 m. At Horseshoe Falls the water lands in a deep [plunge pool](plunge-pool) instead.',
      ],
    },
    {
      title: 'A fall that moves',
      text: [
        'A hard cap of dolostone, about 23 m thick, lies on soft shale. The shale wears back, the cap is left hanging, and blocks break away. As the ice sheet withdrew, some 12,000 years ago or a little more, the river began to spill over the Niagara Escarpment near today’s Queenston and Lewiston. Since then the falls have [cut back](retreat) about 11 km and left the Niagara Gorge behind them.',
        'The brink used to move about a meter a year. Now that much of the river is turned aside for power, the International Joint Commission puts it near 10 cm a year.',
      ],
    },
    {
      title: 'Sharing the water',
      text: [
        'The [1950 Niagara Treaty](treaty) sets the least that must go over the falls. From April through October it is 2,832 m³/s by day and evening. At all other times it is 1,416 m³/s. The rest may go to the [power stations](hydropower) on both banks.',
        'Power came early here. On 26 August 1895 the first two generators of the Adams plant began to feed an aluminum works nearby.',
      ],
    },
    {
      title: 'Dry falls, twice',
      text: [
        'In late March 1848 ice from Lake Erie jammed the head of the river. For about 30 hours the falls all but stopped.',
        'In 1969 engineers did it on purpose. A temporary dam kept the American Falls dry for about six months while they studied the face.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The name comes from an Indigenous word, probably Iroquoian. Its meaning is not certain. “Thundering waters” and “neck” are the two usual readings.',
        'A popular story, the Maid of the Mist, has a maiden sacrificed to the falls. Tuscarora elder Rick Hill has said that it never made sense to him. In the account he had from Seneca chief Corbett Sundown, a despairing young woman went over in a canoe, and the Thunder Beings who lived behind the falls rescued and cured her.',
        'Later came [showmen](daredevils). Blondin walked a rope across the gorge in 1859. Annie Edson Taylor, a schoolteacher of 63, rode a barrel over the falls on 24 October 1901 and lived.',
      ],
    },
    {
      title: 'Birds and plants',
      text: [
        'The river is known worldwide for gulls. Nineteen species have been recorded. The wet and dry walls of the gorge hold one of New York’s richest groups of rare plants.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The scene [Niagara · Horseshoe Falls](scene:Niagara · Horseshoe Falls) is an interpretation. It keeps the curved brink and the green water that whitens as it falls. The drop is the simulator’s own 6.5 m, about an eighth of the real one.',
      ],
    },
  ],
  diagram: 'retreat',
  scenes: ['Niagara · Horseshoe Falls'],
  see: ['retreat', 'treaty', 'hydropower', 'plunge-pool', 'daredevils', 'yellowstone-lower'],
  sources: [
    { title: 'Niagara Falls (Waterfalls)', publisher: 'The Canadian Encyclopedia (Historica Canada)', url: 'https://www.thecanadianencyclopedia.ca/en/article/niagara-falls' },
    { title: 'Glacial and Engineering Geology Aspects of the Niagara Falls and Gorge (1982 field guide)', publisher: 'New York State Geological Association', url: 'https://www.nysga-online.org/wp-content/uploads/2019/06/NYSGA-1982-B2-Glacial-And-Engineering-Geology-Aspects-Of-The-Niagara-Falls-And-Gorge.pdf' },
    { title: 'Section 2: The 1950 Niagara Treaty', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/nbc/watershed/faq/2' },
    { title: 'Niagara Falls is Moving', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/niagara-falls-moving' },
    { title: 'Preservation and Enhancement of the American Falls at Niagara (IJC report)', publisher: 'International Joint Commission', url: 'https://legacyfiles.ijc.org/publications/N7.pdf' },
    { title: 'Affected Environment Part Two (planning document)', publisher: 'U.S. National Park Service', url: 'https://parkplanning.nps.gov/showFile.cfm?sfid=18321&projectID=13344' },
    { title: 'Niagara Falls, Ontario, Canada', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Niagara-Falls-106' },
    { title: 'History of Niagara Falls', publisher: 'City of Niagara Falls, Ontario', url: 'https://niagarafalls.ca/recreation-culture-and-community/history-and-heritage/history-of-niagara-falls/' },
    { title: 'Water Levels fact sheet', publisher: 'Environment Canada (hosted by the IJC)', url: 'https://legacyfiles.ijc.org/tinymce/uploaded/Water%20Level%20Fact%20Sheet-Eng.pdf' },
    { title: 'Niagara Falls is rich with Indigenous history — a legacy these Haudenosaunee people want recognized', publisher: 'CBC Radio', url: 'https://www.cbc.ca/radio/unreserved/unmapped-niagara-falls-history-1.7175230' },
    { title: 'The Daredevils of Niagara Falls', publisher: 'Library of Congress', url: 'https://blogs.loc.gov/headlinesandheroes/2019/09/the-daredevils-of-niagara-falls/' },
    { title: 'First barrel ride down Niagara Falls', publisher: 'History.com', url: 'https://www.history.com/this-day-in-history/october-24/first-barrel-ride-down-niagara-falls' },
    { title: 'National Register nomination text, Adams Power Plant Transformer House (NHLS 75001212)', publisher: 'U.S. National Park Service', url: 'https://npgallery.nps.gov/NRHP/GetAsset/NHLS/75001212_text' },
    { title: 'Amazing Niagara Facts', publisher: 'Niagara Falls State Park', url: 'https://www.niagarafallsstatepark.com/park-information/amazing-niagara-facts/' },
    { title: 'Niagara River Corridor Restoration', publisher: 'National Audubon Society', url: 'https://www.audubon.org/great-lakes/projects/niagara-river-corridor-restoration' },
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
        'Then came water. [Ice Age floods](great-floods) from Montana tore down the Columbia and left the gorge with steep walls. Side streams that once sloped down to the river now fall off the edge.',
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
        'Simon Benson, who had made his money in timber, paid for the bridge of 1914. In 1915 he gave the falls to the city of Portland. The lodge at the foot, by A. E. Doyle, opened in 1925. In September 2017 the Eagle Creek Fire burned more than 48,000 acres and came right around the lodge, and firefighters saved it.',
      ],
    },
    {
      title: 'Living in the gorge',
      text: [
        'The Larch Mountain salamander lives in the steep rubble under these cliffs and in few other places. Fish spawn in the creek below, and visitors are asked not to disturb them.',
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
  see: ['latourell', 'great-floods', 'basalt-columns', 'celilo', 'dry-falls', 'freezing'],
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
    { title: 'Evacuation warnings downgraded for some in Skamania County', publisher: 'The Columbian', url: 'https://www.columbian.com/news/2017/sep/06/eagle-creek-fire-merges-with-indian-creek-fires-burning-30000-acres/' },
    { title: '2017 Pacific Northwest Fire Narrative', publisher: 'U.S. Forest Service and Bureau of Land Management', url: 'https://www.fs.usda.gov/sites/nfs/files/legacy-media/r06/2017%20Fire%20Timeline.pdf' },
    { title: 'Eagle Creek Fire 100 percent contained', publisher: 'Oregon Public Broadcasting', url: 'https://www.opb.org/news/series/wildfires/eagle-creek-fire-100-percent-contained/' },
    { title: 'Larch Mountain salamander in Oregon', publisher: 'Oregon Department of Fish and Wildlife', url: 'https://myodfw.com/wildlife-viewing/species/larch-mountain-salamander' },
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
        'Latourell drops 68 m without touching the rock. The lava leans out at the top and is cut back below, so there is open air [behind the water](behind-the-fall).',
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
        'Beside the water the rock is a strong yellow-green. The color is a crust of [lichen](spray-zone), and it can look as if it were lit from behind.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The falls are named for the Latourell family. Joseph Latourell became postmaster at nearby Rooster Rock in 1887. The Talbot family used the land as a summer place and gave it to the state in 1929.',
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
  see: ['basalt-columns', 'multnomah', 'behind-the-fall', 'spray-zone', 'svartifoss'],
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
        'The Upper Fall drops 436 m. The middle cascades add 206 m. The Lower Fall ends it with 98 m.',
        'Snow runs this fall. It peaks in May or June. By August it is often a trickle or nothing at all, and it wakes again with the storms of fall. [A year of water](seasons) shows the same pattern in the river below.',
      ],
    },
    {
      title: 'Granite and ice',
      text: [
        'The granite cooled deep underground, most of it 105 to 85 million years ago. Glaciers later deepened the main valley far faster than its side valleys. The side streams were left up on the walls in [hanging valleys](hanging-valley).',
        'Yosemite Creek did not always leap here. It once ran down a gully to one side. A ridge of rubble left by a glacier turned it over the cliff.',
      ],
    },
    {
      title: 'Winter and night',
      text: [
        'In winter falling spray builds a [cone of ice](freezing) at the foot of the Upper Fall. It can pass 90 m and is usually gone by mid-April. On cold spring mornings the creek below can fill with frazil, a slush of fine ice crystals.',
        'In April and May, with strong flow and a full moon, the spray can show a [moonbow](moonbow).',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The Ahwahneechee name Cholok is said to mean simply “the fall”. The park’s own name comes from a Miwok word, “those who kill”, which neighbors used for the people of the valley.',
        'Southern Sierra Miwok narrators told S. A. Barrett in 1906 of the po’lotī, dangerous spirit women who live in the water just below the falls.',
        'On 27 March 1851 a militia of miners, the Mariposa Battalion, came into the valley to drive the Ahwahneechee out. The valley was set aside for the public in 1864, and the national park followed in 1890.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Yosemite Falls](scene:Yosemite Falls) is an interpretation of the spring fall. It has pale rock, a narrow strip of meltwater and a little frost in the shade. It shows one drop, not three.',
      ],
    },
  ],
  diagram: 'year',
  scenes: ['Yosemite Falls'],
  see: ['hanging-valley', 'seasons', 'bridalveil', 'horsetail-yosemite', 'moonbow', 'freezing'],
  sources: [
    { title: 'Lower Yosemite Fall Viewing Area', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/yosemite-falls.htm' },
    { title: 'Waterfalls, Yosemite National Park', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/waterfalls.htm' },
    { title: 'Yosemite National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/yosemite-national-park/' },
    { title: 'Geology, Yosemite National Park', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/learn/nature/geology.htm' },
    { title: 'Geology Tour, Origin of Yosemite Falls', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/geology-tour-origin-of-yosemite-falls-stop-2.htm' },
    { title: 'Frazil Ice', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/frazilice.htm' },
    { title: 'Cook\'s Meadow Tour, First People', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/cooks-meadow-tour-first-people-stop-3.htm' },
    { title: 'Archeology and place names, Yosemite', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/learn/historyculture/archeology.htm' },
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
        'This is Havasupai land, outside the national park. The tribe says its village, Supai, has been home for over 1,000 years. From 1882 the government held them to about 519 acres. A law of 3 January 1975 gave back about 185,000.',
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
  see: ['travertine', 'plitvice', 'names', 'kuang-si', 'great-floods'],
  sources: [
    { title: 'Travels in Geology: Havasu Canyon: Land of blue-green water', publisher: 'EARTH Magazine (American Geosciences Institute)', url: 'https://www.earthmagazine.org/article/travels-geology-havasu-canyon-land-blue-green-water/' },
    { title: 'Havasupai Places (Indigenous Voices of the Colorado Plateau)', publisher: 'Northern Arizona University, Cline Library', url: 'https://library.nau.edu/speccoll/exhibits/indigenous_voices/havasupai/places.html' },
    { title: 'When the Blue-Green Waters Turn Red: Historical Flooding in Havasu Creek, Arizona (WRIR 96-4059)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/wri/1996/wri96-4059/pdf/WRIR96-4059.pdf' },
    { title: 'USGS Annual Statistics: 09404115 Havasu Creek above the mouth, near Supai, AZ', publisher: 'U.S. Geological Survey', url: 'https://waterservices.usgs.gov/nwis/stat/?format=rdb&sites=09404115&statReportType=annual&statTypeCd=mean&parameterCd=00060' },
    { title: 'About Supai', publisher: 'Havasupai Tribe', url: 'https://theofficialhavasupaitribe.com/About-Supai/about-supai.html' },
    { title: 'Havasupai Falls', publisher: 'Arizona Geological Survey', url: 'https://azgs.arizona.edu/havasupai-falls' },
    { title: 'Havasupai Tribe', publisher: 'Inter Tribal Council of Arizona', url: 'https://itcaonline.com/member-tribes/havasupai-tribe/' },
    { title: 'Public Law 93-620, Grand Canyon National Park Enlargement Act, 88 Stat. 2089', publisher: 'U.S. Government Publishing Office', url: 'https://www.govinfo.gov/content/pkg/STATUTE-88/pdf/STATUTE-88-Pg2089.pdf' },
    { title: 'Land Near Grand Canyon Restored to Havasupai Indians (17 January 1975)', publisher: 'Bureau of Indian Affairs', url: 'https://www.bia.gov/as-ia/opa/online-press-release/land-near-grand-canyon-restored-havasupai-indians' },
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
  see: ['hydropower', 'names', 'churchill', 'palouse'],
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
        'J Harlen Bretz proposed in 1923 that one huge flood had carved this country. Few geologists believed it. Joseph Pardee had already found the old shorelines of the lake near Missoula, which gave the flood its source. By the 1970s the idea was accepted. See [Ice Age floods](great-floods).',
      ],
    },
  ],
  see: ['great-floods', 'retreat', 'palouse', 'dettifoss', 'celilo'],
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
        'The Palouse River used to turn west. [Ice Age floods](great-floods) broke over the divide and cut a shorter way down to the Snake. The new fall then retreated upstream to where it stands, some miles short of the Snake. Few falls on the floods’ path still run.',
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
  see: ['great-floods', 'dry-falls', 'basalt-columns', 'names'],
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
        'For about two weeks in mid to late February the setting sun lines up with the east edge of El Capitan. If the sky is clear and the water is running, the light comes through it and the fall glows orange. A little haze is enough to spoil it.',
        'It usually runs only from December to April, fed by a very small field of snow.',
      ],
    },
    {
      title: 'The old Firefall',
      text: [
        'Many people call the glow a “firefall”. The park keeps that word for an evening show in which hot embers were pushed off Glacier Point. It began in the 1870s and was last done in January 1968. Galen Rowell photographed the glowing water in color in 1973.',
      ],
    },
    {
      title: 'Crowds',
      text: [
        'On 19 February 2022 the park counted 2,433 people there to watch. Roads and parking are now restricted in those weeks.',
      ],
    },
  ],
  see: ['yosemite', 'bridalveil', 'seasons', 'spray-bow'],
  sources: [
    { title: 'Horsetail Fall', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/horsetailfall.htm' },
    { title: 'Waterfalls', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/waterfalls.htm' },
    { title: 'Yosemite Horsetail Fall \'Firefall\': What you need to know', publisher: 'Yosemite Conservancy', url: 'https://yosemite.org/horsetail-fall/' },
    { title: 'Horsetail Falls, California, United States', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Horsetail-Falls-90' },
    { title: 'Encroaching Civilization - Visitor Services', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/learn/historyculture/encroaching-civilization-visitor-services.htm' },
    { title: 'Recreation', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/learn/historyculture/recreation.htm' },
    { title: 'Geology', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/learn/nature/geology.htm' },
    { title: 'Horsetail Fall (park blog, 22 February 2013)', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/blogs/horsetail-fall.htm' },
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
        'When the creek is low, the daytime breeze up the valley can break the whole fall into [spray](spray) and blow it back up toward the gulch it came from. In May it is too heavy for that. It runs all year.',
        'The Southern Sierra Miwuk name is Pohono. Older books render it as “puffing winds”, or as a huckleberry patch. The meaning is not certain.',
      ],
    },
    {
      title: 'A valley cut off',
      text: [
        'Ice cut the main valley much deeper than the creek could cut its own. The creek’s gulch now ends in the air, a clear case of a [hanging valley](hanging-valley).',
      ],
    },
  ],
  see: ['hanging-valley', 'yosemite', 'spray', 'falling', 'staubbach'],
  sources: [
    { title: 'Bridalveil Fall Viewing Area', publisher: 'National Park Service', url: 'https://www.nps.gov/places/000/bridalveil-fall.htm' },
    { title: 'Geologic History of the Yosemite Valley (Professional Paper 160, F. E. Matthes, 1930)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/pp/0160/report.pdf' },
    { title: 'Waterfalls', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/waterfalls.htm' },
    { title: 'Protecting Pohono: The Restoration of Bridalveil Fall', publisher: 'Yosemite Conservancy', url: 'https://yosemite.org/protecting-pohono-bridalveil-fall/' },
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
  text: [
    {
      title: 'One long drop',
      text: [
        'The stream falls 135 m at a single step. That is about 35 percent of the stream’s whole descent from there to the sea. A paved loop of 0.4 mile leads to views of it and of Kahūnā Falls.',
      ],
    },
    {
      title: 'A fish that climbs',
      text: [
        'The ʻoʻopu ʻalamoʻo is a native goby, 7 cm long at most, that lives above the falls. It gets there by going up them. It swims hard at the wet rock, then holds on with a sucking disk made from its pelvic fins. Hawaiʻi’s native stream fishes sort themselves by how well they climb. Two of them cannot climb at all and stay near the sea. See [Fish at the falls](fish).',
      ],
    },
  ],
  see: ['fish', 'spray-zone', 'falling', 'wallaman'],
  sources: [
    { title: 'ʻAkaka Falls State Park', publisher: 'Hawaiʻi Department of Land and Natural Resources, Division of State Parks', url: 'https://dlnr.hawaii.gov/dsp/parks/hawaii/akaka-falls-state-park/' },
    { title: 'Volcano Watch — Flowing Lava Falls Hard to Observe (29 October 1998)', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/news/volcano-watch-flowing-lava-falls-hard-observe' },
    { title: 'Lentipes concolor, Oopu Alamoo', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/6343' },
    { title: 'Adaptation (About Streams)', publisher: 'Hawaiʻi Division of Aquatic Resources', url: 'https://dlnr.hawaii.gov/dar/habitat/about-streams/adaptation/' },
    { title: 'O`opu alamo`o (Good Guys & Bad Guys)', publisher: 'Bishop Museum, Hawaii Biological Survey', url: 'https://hbs.bishopmuseum.org/good-bad/oopu.html' },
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
        'On clear nights near full moon the mist shows a [moonbow](moonbow). It is best when the moon is low. It is often called the only one in the Western Hemisphere. It is not: [Yosemite Falls](yosemite) has them too.',
      ],
    },
    {
      title: 'Nearly dammed',
      text: [
        'In the 1920s a power company planned a dam above the falls and a tunnel to carry the river around them. T. Coleman du Pont offered to buy the land for Kentucky instead. The legislature accepted in March 1930, and it became a state park in 1931. Men of the Civilian Conservation Corps built its first lodge, cabins and trails.',
      ],
    },
  ],
  diagram: 'bow',
  see: ['moonbow', 'spray-bow', 'retreat', 'hydropower'],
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
        'People fished [salmon](fish) at Wyam and along the narrows below it for more than 10,000 years. Families kept their own places on wooden platforms over the water and worked long dip nets. As many as 5,000 people gathered here to fish and trade. William Clark called the trading ground on this stretch of the river “the Great Mart of all this Country”.',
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
  see: ['fish', 'treaty', 'names', 'great-floods', 'guaira'],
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
        'The river now goes to an underground station that sent out its first power in December 1971. It is rated at 5,428 MW. The lines to Montreal are more than 1,200 km long and run at 735 kV. What is left of the falls is a trickle.',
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
  see: ['hydropower', 'treaty', 'names', 'guaira', 'snoqualmie'],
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
    {
      title: 'Getting there',
      text: [
        'The road opens from late June to early October. Its switchbacks are so tight that anything over 7 m long must back around them.',
      ],
    },
  ],
  see: ['hanging-valley', 'measuring', 'della', 'krimml'],
  sources: [
    { title: 'Waterfall hikes', publisher: 'Parks Canada', url: 'https://parks.canada.ca/voyage-travel/experiences/sports/randonnee-hiking/chutes-waterfalls' },
    { title: 'Takakkaw Falls (BC Geographical Names record)', publisher: 'BC Geographical Names Office', url: 'https://apps.gov.bc.ca/pub/bcgnws/names/17560.html' },
    { title: 'Takakkaw Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/takakkaw-falls' },
    { title: 'Takakkaw Falls', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/index.php/waterfall/Takakkaw-Falls-2397' },
    { title: 'Yoho National Park Visitor Guide 2025-2026', publisher: 'Parks Canada', url: 'https://parks.canada.ca/-/media/pn-np/bc/yoho/wet4/visit/brochures/2025-yoho-visitor-guide.pdf' },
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
  see: ['measuring', 'takakkaw', 'yosemite', 'names'],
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
        'Congress paid Thomas Moran 10,000 dollars for his painting of the canyon in 1872, the year the park was made.',
      ],
    },
  ],
  see: ['white-water', 'seasons', 'niagara', 'retreat', 'falling'],
  sources: [
    { title: 'Canyon Village and the Grand Canyon', publisher: 'National Park Service', url: 'https://www.nps.gov/yell/planyourvisit/canyonplan.htm' },
    { title: 'Spectacular waterfalls are an often-hidden gem of Yellowstone National Park', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/observatories/yvo/news/spectacular-waterfalls-are-often-hidden-gem-yellowstone-national-park' },
    { title: 'Grand Canyon of the Yellowstone - Artist Point', publisher: 'National Park Service', url: 'https://www.nps.gov/places/000/grand-canyon-of-the-yellowstone-artist-point.htm' },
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
        'A [salmon](fish) in the pool below had swum 990 km up the Snake and could go no further. Shoshone, Bannock and other peoples came here to fish and camp. The falls are also the top of the white sturgeon’s range, and they cut off the cutthroat trout above from the trout below.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The Shoshone tell that Coyote upset an old woman’s basket of fish and piled up rocks to stop the water it let loose. In some tellings the last of those dams became Shoshone Falls. In another it is Twin Falls.',
        'Until 1849 they were called the Canadian Falls. Men of a mounted-rifle expedition renamed them for the Shoshone people. Timothy O’Sullivan photographed them in 1868 for a government survey and came back in 1874.',
        'On 8 September 1974 Evel Knievel tried to cross the canyon close by on a rocket. The parachute opened at take-off, and the jump failed.',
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
  see: ['great-floods', 'hydropower', 'fish', 'niagara', 'palouse', 'dry-falls', 'daredevils'],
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
    { title: 'Management plan for the conservation of Snake River white sturgeon in Idaho', publisher: 'Idaho Department of Fish and Game', url: 'https://idfg.idaho.gov/old-web/docs/fish/planSnakeWhiteSturgeon.pdf' },
    { title: 'Management plan for conservation of Yellowstone cutthroat trout in Idaho', publisher: 'Idaho Department of Fish and Game', url: 'https://idfg.idaho.gov/old-web/docs/fish/planYellowCutthroat.pdf' },
    { title: 'Historic agricultural resources of Twin Falls County, Idaho', publisher: 'Idaho State Historical Society', url: 'https://history.idaho.gov/wp-content/uploads/ID_Historic_Agricultural_Resources_of_Twin_Falls_County_MPD_Final.pdf' },
    { title: 'Murphy and Murphy, Shoshone-Bannock Subsistence and Society (Anthropological Records 16:7)', publisher: 'University of California Press', url: 'https://www.gutenberg.org/files/38884/38884-h/38884-h.htm' },
    { title: 'Shoshone-Bannock Tribes testify in Boise', publisher: 'Shoshone-Bannock Tribes', url: 'https://www.sbtribes.com/shoshone-bannock-tribes-testify-in-boise-opposing-removal-or-breaching-of-dams-in-idaho/' },
    { title: 'Debunking the myth: fear of Yellowstone', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/archeology-debunkingthemyth-fear-of-yellowstone.htm' },
    { title: 'Salmon Falls and Thousand Springs (Reference Series 184)', publisher: 'Idaho State Historical Society', url: 'https://history.idaho.gov/wp-content/uploads/0184.pdf' },
    { title: 'Timothy O\'Sullivan and the Shoshone Falls', publisher: 'Library of Congress', url: 'https://blogs.loc.gov/picturethis/2019/03/timothy-osullivan-and-the-shoshone-falls/' },
    { title: 'Evel Knievel Jump Site', publisher: 'Visit Southern Idaho (official tourism office)', url: 'https://visitsouthidaho.com/guided-canyon-rim-trail/locations/knievel-jump-site/' },
    { title: 'Robert C. Truax Collection', publisher: 'Smithsonian National Air and Space Museum', url: 'https://airandspace.si.edu/collection-archive/robert-c-truax-collection/sova-nasm-2016-0008' },
  ],
}

export const northAmerica: readonly Fall[] = [
  niagara, multnomah, latourell, yosemite, havasu, snoqualmie, dryFalls, palouse, horsetailYosemite, bridalveil,
  akaka, cumberland, celilo, montmorency, churchill, takakkaw, helmcken, della, yellowstoneLower, shoshone,
]
