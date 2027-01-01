import type { Fall } from '@waterfallsim/studio/encyclopedia/entry'

const victoria: Fall = {
  id: 'victoria',
  title: 'Victoria Falls',
  subject: 'falls',
  summary: 'The Zambezi over the side of a crack in the basalt, 1.7 km wide.',
  place: 'Livingstone, Zambia, and Victoria Falls, Zimbabwe',
  region: 'africa',
  at: [-17.924, 25.857],
  river: 'Zambezi',
  height: [61, 108],
  width: [1690, 1708],
  flow: [1100, 1171],
  notes: { width: 'UNESCO’s record gives 1,708 m and the UNEP-WCMC datasheet 1,690.', height: 'It changes along the lip, from 61 m at the Devil’s Cataract to 108 m at the deepest.', flow: 'The river authority’s long-term mean is 1,100. A study gives 1,171 for the years 1951 to 2002.' },
  kind: 'Curtain into a chasm',
  rock: 'Jurassic basalt, more than 300 m thick',
  names: 'Mosi-oa-Tunya, “the smoke that thunders” (Kololo and Lozi). Syuungwe na mutitima (Leya)',
  text: [
    {
      title: 'Into a crack',
      text: [
        'The Zambezi does not run off the end of its bed here. The bed goes on, at the same level, on the far side of a chasm that lies square across the river. All the water falls into that chasm, is pushed together from both ends and leaves by a single gap. Below the gap it turns, and turns again, through one narrow gorge after another.',
        'The falls are about 1.7 km from end to end and drop as much as 108 m. UNESCO calls it the largest curtain of falling water in the world. There are taller falls, wider ones and some with more water.',
      ],
    },
    {
      title: 'Eight falls in turn',
      text: [
        'The rock is [basalt](basalt-columns), 180 to 200 million years old. The park’s plan counts up to 13 flows, one on another, 10 to 80 m thick. Long cracks run through it from east to west. The river works its way back into one of them, opens it from side to side and falls over its edge along the whole width. Then it finds the next. Each leg of the zigzag below marks an earlier fall, seven in all. At the west end, at the Devil’s Cataract, the drop is already the shortest. There the river has begun on the next.',
        'How fast this goes is read from stone tools. People left them in the sediments the river laid down as the falls passed. The dates allow either 4 to 5 cm a year or 7 to 8. At the faster rate the last 20 km of gorge took 250,000 to 300,000 years, so all of it happened with somebody there to look. The river’s turn into its present course is put much further back, about two million years. See [How a waterfall moves upstream](retreat).',
      ],
    },
    {
      title: 'High water and low',
      text: [
        'The rain falls from December to March. The flood follows, peaks between March and May and hides everything in spray. By October and November the park gives about 262 m³/s, and long stretches of bare rock stand between separate falls. The eastern end, on the Zambian side, gets the least, and the power station takes some of that.',
        'The highest flood on record passed in March 1958, while Kariba Dam was being built downstream. The river authority says 10,000 m³/s in one place and 9,436 in another. Its lowest season, 1995 to 1996, averaged 390. See [Discharge](discharge).',
      ],
    },
    {
      title: 'Rain that falls up',
      text: [
        'The chasm is narrow, so the air that the water drags down has to come up again. It brings the [spray](spray) with it. The cloud can rise 500 m and shows from more than 20 km away. Little streams run back over the opposite edge and never arrive: the wind from below licks them off the wall.',
        'What comes down again keeps a strip of forest alive on dry land that gets about 730 mm of rain a year.',
        'In the months of high water, around full moon, the spray shows a [moonbow](spray-bow). The park opens in the evening for it.',
      ],
    },
    {
      title: 'Smoke that thunders',
      text: [
        'Mosi-oa-Tunya, “the smoke that thunders”, is the name given by the Kololo, who came in the 19th century. The Leya were there before them. Their name, Syuungwe na mutitima, means the heavy mist that resounds.',
        'David Livingstone named the falls for Queen Victoria in November 1855 and guessed the drop at 100 feet. In 1860 he came back and let down a weighted line. It stopped on a ledge at 310 feet, perhaps 50 above the water. That is close to the [figure](measuring) used now.',
      ],
    },
    {
      title: 'Power',
      text: [
        '[Power](hydropower) was first made on the Zambian side in 1938, and the station now has 108 MW. Another dam has long been planned in the Batoka Gorge downstream. Its lake would reach back into the gorges below the falls.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Victoria Falls](scene:Victoria Falls) is an interpretation. Dark ribs of rock divide a wide curtain at sundown, and mist fills the gorge. The rock is 6.5 m high, but the water takes as long to land as it would from 108 m, the deepest real drop.',
        'For the dry season turn [Flow rate](control:flow) down until the ribs show. For April turn it up, with [Mist density](control:mist), until they are gone. The [Moonbow](control:bowMoon) wants a high moon and patience.',
      ],
    },
  ],
  technical: [
    {
      title: 'Two bows at noon',
      formula: 'bow',
      text: [
        'Livingstone saw two rainbows in the chasm at midday, and noted that the sun was overhead. He was right about both. The falls lie at 17.9° south. In mid-November the sun stands over 18.7° south, so at noon it is less than 1° from straight up.',
        'A bow is a ring of 42° around the shadow of your head. With the sun overhead that shadow is at your feet, and in open country the ring lies in the ground. At the edge of a chasm full of drops there is room for it. He had to look down for his rainbows.',
      ],
    },
    {
      title: 'Depth at the edge',
      formula: 'critical-depth',
      text: [
        'At the mean flow each meter of lip gets 1,100 / 1,700 = 0.65 m³/s. The critical depth is (0.65² / 9.81)^⅓ = 0.35 m, and the sheet at the edge is about 25 cm thick. In the flood of 1958 the same sum gives 1.1 m. In truth the lip is uneven, and the deep channels take more than their share.',
        'At low water, spreading 262 m³/s over 1,700 m gives just 0.15 m³/s per meter. Suppose the [wet strips](channel-strips) add up to just a quarter of that width, 425 m. Each wet meter then carries 0.62 m³/s on average, close to the 0.65 above. A dry gap can sit beside a vigorous fall.',
      ],
    },
  ],
  diagram: 'channel',
  scenes: ['Victoria Falls'],
  see: ['retreat', 'discharge', 'spray-bow', 'augrabies', 'kalandula', 'iguazu'],
  sources: [
    { title: 'World Heritage List record 509, Mosi-oa-Tunya / Victoria Falls (open data)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D509&limit=1' },
    { title: 'Mosi-oa-Tunya / Victoria Falls datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/mosi-oa-tunya-victoria-falls/' },
    { title: 'Zambezi and Victoria Falls National Parks General Management Plan (April 2024)', publisher: 'Zimbabwe Parks and Wildlife Management Authority', url: 'https://www.zimparks.org.zw/media/2024/07/Zambezi-Victoria-Falls-GMP_April_2024-Final.pdf' },
    { title: 'Chapter 15: Victoria Falls: Mosi-oa-Tunya, The Smoke That Thunders (abstract)', publisher: 'Environmental Information Service, Namibia', url: 'https://the-eis.com/elibrary/search/12709' },
    { title: 'Assessment of source regions of the Zambezi River (2025)', publisher: 'Hydrology and Earth System Sciences (Copernicus)', url: 'https://hess.copernicus.org/articles/29/4557/2025/' },
    { title: 'River Flows', publisher: 'Zambezi River Authority', url: 'https://www.zambezira.org/hydrology/river-flows' },
    { title: 'Vic Falls records highest flows in a decade (2020)', publisher: 'Sunday Times (TimesLIVE)', url: 'https://www.timeslive.co.za/sunday-times/lifestyle/travel/2020-04-22-vic-falls-records-highest-flows-in-a-decade-but-covid-19-lockdown-means-tourists-cant-see-it-first-hand/' },
    { title: 'J. McGregor, The Victoria Falls 1900-1940: landscape, tourism and the geographical imagination (2003)', publisher: 'Journal of Southern African Studies', url: 'https://keepvictoriafallswild.com/downloads/McGregor(2003)VictoriaFalls1900-1940.pdf' },
    { title: 'Missionary Travels and Researches in South Africa (1857), Project Gutenberg eBook 1039', publisher: 'David Livingstone (primary account)', url: 'https://www.gutenberg.org/cache/epub/1039/pg1039.txt' },
    { title: 'A Popular Account of Dr. Livingstone’s Expedition to the Zambesi and Its Tributaries, Project Gutenberg eBook 2519', publisher: 'David Livingstone (primary account)', url: 'https://www.gutenberg.org/cache/epub/2519/pg2519.txt' },
    { title: 'David Livingstone reaches the Victoria Falls', publisher: 'South African History Online', url: 'https://sahistory.org.za/dated-event/david-livingstone-reaches-victoria-falls' },
    { title: 'About us', publisher: 'ZESCO Limited', url: 'https://www.zesco.co.zm/about' },
    { title: 'Guide to Victoria Falls National Park', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/travel/article/everything-you-need-to-know-victoria-falls-national-park-zimbabwe' },
  ],
}

const tugela: Fall = {
  id: 'tugela',
  title: 'Tugela Falls',
  subject: 'falls',
  summary: 'A small stream off a great wall, and a rival for the title of the world’s highest.',
  place: 'Royal Natal National Park, KwaZulu-Natal, South Africa',
  region: 'africa',
  at: [-28.752, 28.894],
  river: 'Thukela (Tugela)',
  height: [948, 983],
  drop: 411,
  notes: { height: '948 m is the usual figure. A Czech team announced 983 m in 2016.', drop: 'The second of about five leaps, from one database' },
  kind: 'Tiered',
  rock: 'Basalt over Clarens sandstone',
  names: 'uThukela, “something that startles” (isiZulu)',
  text: [
    {
      title: 'The Amphitheatre',
      text: [
        'The largest river of KwaZulu-Natal starts as a brook on a plateau 3,050 m up. It has drained about 3 km² when the ground stops. In front of it is the Amphitheatre, a curved wall of basalt 5 km long and more than 600 m high. The brook goes down that in leaps, the first of about 180 m and the second of some 410. Most people count five. Up to eight can be picked out, and the lower ones hide in a canyon where neither the top nor the valley has a view of them.',
        'Then it is a river, with 502 km to go to the Indian Ocean.',
      ],
    },
    {
      title: 'Highest or second?',
      text: [
        '[Angel Falls](angel) is listed first at 979 m. In November 2016 a party of Czech surveyors measured Tugela and announced 983. They said the old figures were made by reading heights off a barometer and subtracting. Their count takes in a last drop of 10 m, about a kilometer of steep cascades farther on.',
        'The World Waterfall Database did not accept that foot, since it lies more than a kilometer from the cliff. It also thinks the figure for Angel was taken nearly 2 km out, and calls Tugela extremely likely to be the taller. So the four meters between them are not the point. The quarrel is about where a fall ends, and [no tape measure can settle that](measuring).',
      ],
    },
    {
      title: 'Lava on desert sand',
      text: [
        'The wall is Jurassic lava. Below it stands a band of cream and golden sandstone, the Clarens Formation, laid down as desert sand before the lava came. The land was lifted as the continents broke apart. The old account has the edge worn back since then all the way from the coast. Isotopes in the basalt give it only 50 to 95 m in a million years. At that pace it has come some 10 km, and the coast is about 240 away.',
      ],
    },
    {
      title: 'Summer water, winter white',
      text: [
        'The heights get between 1,000 and 2,000 mm a year, much of it in thunderstorms. Seven tenths falls from November to March, less than a tenth in winter. July and August are dry, cold and clear, with frost and snow on top. A stream with so small a basin has nothing in store. It lives from one storm to the next. See [A year at a waterfall](seasons). On foot there are two ways: up the gorge to look at the falls from below, or around the back and up chain ladders to stand where they start.',
      ],
    },
    {
      title: 'Up the wall again',
      text: [
        'Some of this water goes back up. Since 1982 a pumping station hidden inside the mountains has lifted water of the Tugela over the escarpment to the Vaal, for the cities around Johannesburg. When power is short the water runs down again [through turbines](hydropower).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Tugela Falls](scene:Tugela Falls) is an interpretation. A thin stream crosses a broad sunlit cliff and gusts pull the threads apart. It has one drop of 6.5 m, and 146 of those would make the real thing.',
        'The wind does the work here. Raise [Gust strength](control:gust) and lower [Flow rate](control:flow), and the foot of the stream wanders off by itself.',
      ],
    },
  ],
  technical: [
    {
      title: 'What 3 km² can give',
      formula: 'discharge',
      text: [
        'Take 1,500 mm of rain a year on 3 km² and let all of it run off. That is 4.5 million m³, or 0.14 m³/s on average, about a bathtub every second. In truth some of it goes back into the air. The Zambezi carries some 8,000 times as much over [Victoria Falls](victoria), and at 108 m that is still short of one tier here.',
      ],
    },
  ],
  scenes: ['Tugela Falls'],
  see: ['measuring', 'angel', 'falling', 'seasons', 'kalambo'],
  sources: [
    { title: 'Tugela River, KwaZulu-Natal', publisher: 'South African Tourism', url: 'https://www.southafrica.net/gl/en/travel/article/tugela-river-kwazulu-natal' },
    { title: 'Tugela River and Waterfalls, in the Drakensberg', publisher: 'South African History Online', url: 'https://sahistory.org.za/place/tugela-river-and-waterfalls-drakensberg' },
    { title: 'Největší vodopád světa není v Americe, ale v Africe, odhalili čeští vědci (12 December 2016)', publisher: 'Czech Television (ČT24)', url: 'https://ct24.ceskatelevize.cz/clanek/veda/nejvetsi-vodopad-sveta-neni-v-americe-ale-v-africe-odhalili-cesti-vedci-104609' },
    { title: 'Tugela Falls, South Africa', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Tugela-Falls-2' },
    { title: 'Canaima National Park, World Heritage Datasheet', publisher: 'UNEP-WCMC', url: 'http://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/canaima-national-park/' },
    { title: 'Maloti-Drakensberg Park, World Heritage Datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/maloti-drakensberg-park/' },
    { title: 'Denudation rates for the southern Drakensberg escarpment (Fleming et al., 1999)', publisher: 'Geological Society of London, via the Australian National University', url: 'https://openresearch-repository.anu.edu.au/items/f0e0b5de-aac9-49b7-a89e-ef367ae5539f' },
    { title: 'Drakensberg Pumped Storage Scheme', publisher: 'Eskom', url: 'https://www.eskom.co.za/wp-content/uploads/2021/08/HY-0007-Drakensberg-Pumped-Storage-Scheme-Rev-6.pdf' },
  ],
}

const augrabies: Fall = {
  id: 'augrabies',
  title: 'Augrabies Falls',
  subject: 'falls',
  summary: 'A desert river dropping into a gorge of pink gneiss.',
  place: 'Augrabies Falls National Park, Northern Cape, South Africa',
  region: 'africa',
  at: [-28.591, 20.341],
  river: 'Orange River (Gariep)',
  height: [56, 60],
  flow: [30, 79],
  notes: { height: 'The main fall. Most sources give 56 m and some round it to 60.', flow: 'The park’s volunteers give 30 to 60 for an ordinary day. The mean of 2016 to 2020 was 79. The flood of 1988 reached about 7,800.' },
  kind: 'Plunge into a slot',
  rock: 'Pink gneiss',
  names: 'Aukoerebis, “place of great noise” (Khoekhoe)',
  text: [
    {
      title: 'Water from another country',
      text: [
        'It hardly rains at Augrabies. The long-term mean is 125 mm a year, and in 2020 it was 41. The river comes from elsewhere. It rises some 3,300 m up in Lesotho, which is 3 percent of its basin and has much more than its share of the rain. By the time it gets here it has crossed most of South Africa.',
        'So a flood can arrive under a blue sky, with the park in drought. The Khoekhoe name says what that is like: Aukoerebis, the place of great noise. Farmers who trekked in later made Augrabies of it.',
      ],
    },
    {
      title: 'A slot in pink gneiss',
      text: [
        'Above the falls the Orange is broad and runs over rapids. Then it finds a crack. It drops 56 m into a deep pool and goes on through a gorge 18 to 20 km long and up to 240 m deep. The rock is a pink gneiss, hard and bare. It gives way along faults, so the falls are thought to have worked eastward along them, starting about 1.8 million years ago. The geologist who quotes that date adds that nobody has properly explained the fault itself. See [How a waterfall moves upstream](retreat).',
      ],
    },
    {
      title: 'A hundred times the water',
      text: [
        'Between 2016 and 2020 the river averaged 79 m³/s here. In 1988 it carried about 7,800, took out the bridge by the gate and cut the park off for at least three weeks. The Water Research Commission’s magazine puts 1974 higher still, at just over 8,000. Dams upstream have cut the top off smaller floods since. Even so 2011, 2022 and 2023 brought between 3,500 and 4,800.',
        'The park knows the steps by heart. At 1,900 m³/s waves wash over the lookout where the river enters the gorge. At 2,500 the path to the walkways is under water. Above 3,000 the river runs between the second and third decks, and the fourth is too slippery to stand on. In January 2022 the spray could be seen 15 km away, and the wind from the gorge was so strong that people could not look down with their eyes open. A row of extra falls came down the northern bank. It is one of the places where [discharge](discharge) can be read off the furniture.',
      ],
    },
    {
      title: 'A test at the walkway',
      text: [
        'Imagine adjusting a model of the gorge until waves wash over the lookout at 1,900 m³/s. Now raise the flow without changing the shape of the gorge. Does the model put water over the path at 2,500 m³/s? The park’s second landmark gives us a way to [check the prediction](checking-models).',
      ],
    },
  ],
  technical: [
    {
      title: 'The power of a bad week',
      formula: 'power',
      text: [
        'At 79 m³/s the main fall carries 1,000 × 9.81 × 79 × 56 = 43 MW. At 7,800 m³/s the same sum gives 4,300 MW, more than twice what the two plants at [Inga](inga) can make. A gorge in hard rock is mostly dug in weeks like that. In the years between, the river only keeps it clean.',
      ],
    },
  ],
  see: ['seasons', 'retreat', 'victoria', 'epupa'],
  sources: [
    { title: 'Experience Green Kalahari: Your Green Kalahari Travel Guide', publisher: 'Z F Mgcawu District Municipality', url: 'https://www.zfm-dm.gov.za/wp-content/uploads/2024/05/Green-Kalahari-Tourism-brochure.pdf' },
    { title: 'Augrabies Falls - Experience the raw power of nature', publisher: 'South African Tourism', url: 'https://www.southafrica.net/gl/en/travel/article/experience-the-raw-power-of-nature-at-the-augrabies-falls' },
    { title: 'Augrabies Fall National Park, Northern Cape', publisher: 'South African History Online', url: 'https://sahistory.org.za/place/augrabies-fall-national-park-northern-cape' },
    { title: 'Seismicity and neotectonic uplift in the Augrabies Falls National Park, Namaqualand, Northern Cape, South Africa (Earthq Sci 29(5), 2016)', publisher: 'Earthquake Science (open access; Kakaba Madi, University of Fort Hare)', url: 'https://d-nb.info/1119895715/34' },
    { title: 'Lower Orange\'s spectacular summer show draws attention to the plight of SA rivers (The Water Wheel, March/April 2022)', publisher: 'Water Research Commission', url: 'https://www.wrc.org.za/wp-content/uploads/mdocs/WW%20March2022_SOUTH%20AFRICAN%20RIVERS.pdf' },
    { title: 'A Spectacular Show (SANParks Honorary Rangers Newsletter, Edition 1, 2023)', publisher: 'SANParks Honorary Rangers', url: 'https://www.sanparksvolunteers.org/newsletter-vol1-2023/62-63/' },
  ],
}

const blueNile: Fall = {
  id: 'blue-nile',
  title: 'Blue Nile Falls',
  subject: 'falls',
  summary: 'Tis Issat, “smoking water”: a wide curtain on basalt that two power stations have thinned.',
  place: 'Near Bahir Dar, Amhara, Ethiopia',
  region: 'africa',
  at: [11.491, 37.588],
  river: 'Blue Nile (Abay)',
  height: [40, 46],
  width: 400,
  flow: [41, 128],
  notes: { height: 'Sources give 40, 45 and 46 m. The last is the head used by the power station.', width: 'At the peak of the season', flow: 'About 128 as a mean of 1964 to 2000, about 41 as a mean of 2001 to 2006, after the second power station' },
  kind: 'Curtain',
  rock: 'Basalt',
  names: 'Tis Issat, “smoking water” (Amharic). Also Tis Abay',
  text: [
    {
      title: 'Out of a drowned volcano',
      text: [
        'The river the world calls the Blue Nile, and Ethiopia the Abay, leaves Lake Tana at Bahir Dar. For 30 to 35 km it runs through papyrus and fields. Then it goes over a cliff of basalt some 45 m high and, in a good month, 400 m wide. Below, it enters a gorge that farther on is up to 1,400 m deep.',
        'The lake fills the wreck of a volcano. Some 31 million years ago eruptions of the largest kind emptied the ground here, and it fell in along a ring 60 to 80 km across. The last word was a small one. The youngest lava dated in the basin is about 33,000 years old. A review holds that a lava flow at the southern end, younger still, dammed the lake into the shape it has now.',
      ],
    },
    {
      title: 'Three times too low',
      text: [
        'James Bruce came in May 1770, with the river swollen by rain, and called the fall “the most magnificent sight that ever I beheld”. He stood poles of different lengths against the rock and made the drop “nearer forty feet than any other measure”. The real figure is above 130. At [Rjukanfossen](rjukanfossen) and [Vøringsfossen](voringsfossen) the first figures were more than twice too high. Here they were three times too low. See [Measuring a waterfall](measuring).',
      ],
    },
    {
      title: 'Less smoke',
      text: [
        'A [power station](hydropower) of 11 MW opened beside the falls in 1964 and made little difference. The second, of 72 MW, followed in 2001. A gated weir now held back the lake, and most of the river went through pipes. The mean over the edge fell from about 128 m³/s to 41. In 2004 it was less than 5.',
        'The engineers who worked that out also asked what the river needs to stay alive. Their answer was 22 percent of its natural flow. In May 2010 the water found another way out altogether. A tunnel on the far side of the lake now takes 77 or 92 m³/s on average, depending on the account, to a plant of 460 MW on the Beles River.',
        'The falls are fullest from about June to January, and better at weekends, when less water is taken. The spray feeds a small rainforest at the foot, and a forest like that needs the smoke.',
      ],
    },
  ],
  technical: [
    {
      title: 'Turbines larger than the river',
      formula: 'power',
      text: [
        'One cubic meter a second falling 46 m carries 1,000 × 9.81 × 46 = 0.45 MW. The two stations are built for 83 MW together. At an efficiency of 90 percent they can swallow 83.4 / (0.451 × 0.9) = 205 m³/s. The old mean over the falls was 128. With every machine running, an average river left nothing to look at.',
      ],
    },
    {
      title: 'The thickness of a curtain',
      formula: 'critical-depth',
      text: [
        'Spread 128 m³/s evenly over 400 m, and each meter of edge gets 0.32 m³/s. The critical depth is (0.32² / 9.81)^⅓ = 0.22 m, and the water at the edge is about 16 cm deep. The mean of 2004, 4.7 m³/s, gives less than 2 cm. Real water gathers into threads long before that.',
      ],
    },
  ],
  see: ['hydropower', 'behind-the-fall', 'murchison', 'measuring'],
  sources: [
    { title: 'Travels to Discover the Source of the Nile, Volume III (1790), Project Gutenberg eBook 54531', publisher: 'James Bruce (primary account)', url: 'https://www.gutenberg.org/files/54531/54531-h/54531-h.htm' },
    { title: 'Evaluation of Current and Future Water Resources Development in the Lake Tana Basin, Ethiopia (IWMI Research Report 134)', publisher: 'International Water Management Institute', url: 'https://assets.publishing.service.gov.uk/media/57a08b3340f0b64974000a20/RR134.pdf' },
    { title: 'Long-term effects of Abay River flow regulation at Lake Tana on the downstream river channels (2024; open copy at PubMed Central)', publisher: 'Heliyon (open copy at PubMed Central)', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11585872/' },
    { title: 'Estimating the recreational use value of Tis-Abay Waterfall in the upstream of the Blue Nile River, North-West Ethiopia', publisher: 'Heliyon (open copy at PubMed Central)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9834712/' },
    { title: 'Geology and geochronology of the Tana Basin, Ethiopia: LIP volcanism, super eruptions and Eocene–Oligocene environmental change (Prave et al., 2016)', publisher: 'Earth and Planetary Science Letters, via the NERC Open Research Archive', url: 'https://nora.nerc.ac.uk/id/eprint/514082/' },
    { title: 'Water Resources Studies in Headwaters of the Blue Nile Basin: A Review (2021)', publisher: 'Water (MDPI)', url: 'https://www.mdpi.com/2073-4441/13/11/1469' },
    { title: 'Den blå Nilen', publisher: 'Store norske leksikon', url: 'https://snl.no/Den_bl%C3%A5_Nilen' },
    { title: 'Tis Issat Falls', publisher: 'Lake Tana Biosphere Reserve', url: 'https://www.laketana-biosphere.com/visit/tis-issat-falls/' },
    { title: 'A Synthesis Report on Socio-Economic Profile of Abbay-Blue Nile, Baro-Akobo-Sobat-White Nile, Tekeze-Setit-Atbara and Main Nile Basins (draft, April 2007)', publisher: 'Eastern Nile Technical Regional Office (Nile Basin Initiative)', url: 'https://nilebasin.org/sites/default/files/2023-09/OSI_SocioEconomic_EN_Synthesis.pdf' },
  ],
}

const boyoma: Fall = {
  id: 'boyoma',
  title: 'Boyoma Falls',
  subject: 'falls',
  summary: 'Seven low cataracts along 100 km of the upper Congo.',
  place: 'Kisangani to Ubundu, Democratic Republic of the Congo',
  region: 'africa',
  at: [0.491, 25.206],
  river: 'Lualaba, which becomes the Congo',
  height: 60,
  drop: [3, 5],
  width: [460, 730],
  notes: { height: 'The whole chain, over about 100 km', drop: 'No single cataract is higher', width: 'The last cataract, at Kisangani. Stanley put its main arm at 500 yards. An encyclopedia gives 730 m.' },
  kind: 'Chain of cataracts',
  names: 'Formerly Stanley Falls',
  text: [
    {
      title: 'Seven steps',
      text: [
        'The word “falls” promises too much. Boyoma is a chain of seven cataracts between Ubundu and Kisangani, spread over some 100 km of river just south and north of the equator. None of them drops more than 5 m. Add them up and you have less than 35. The whole chain loses about 60, so nearly half of the descent happens in between, where nobody looks.',
        'No boat can pass. A railway was built around the falls to carry goods from one stretch of water to the next. Above them the river is called the Lualaba, and below them it is the Congo.',
      ],
    },
    {
      title: 'The last cataract',
      text: [
        'Henry Morton Stanley went down the river in January 1877 and needed 22 days for the seven. At the last cataract he put the drop at 10 feet, about 3 m. The falls were named for him, and no longer are.',
        'The last cataract, at Kisangani, is the strongest on this stretch. The Wagenia fish it from wooden scaffolds set in the rocks of the rapids.',
      ],
    },
  ],
  technical: [
    {
      title: 'Seven steps and a flat river',
      text: [
        'Sixty meters over 100 km is a slope of 0.6 m in every kilometer. Seven steps of 5 m at most take up to 35 of them. The rest, 25 m or more, is spread over nearly 100 km, about 25 cm to the kilometer. That is a calm river that trips seven times. [Khone](khone) on the Mekong is built the same way.',
        'Try drawing the river as a [staircase](cascade-stages) with seven equal drops and level stretches between. Each drop would have to be 60 / 7 = 8.6 m, taller than any cataract here. The drawing gets both ends of the river right and every step wrong.',
      ],
    },
  ],
  see: ['inga', 'khone', 'celilo'],
  sources: [
    { title: 'Boyoma Falls (The Columbia Encyclopedia, 6th ed.)', publisher: 'Columbia University Press, on Encyclopedia.com', url: 'https://www.encyclopedia.com/reference/encyclopedias-almanacs-transcripts-and-maps/boyoma-falls' },
    { title: 'ボヨマ瀑布 (Britannica International Encyclopaedia, Japanese edition)', publisher: 'Britannica Japan, on Kotobank', url: 'https://kotobank.jp/word/%E3%81%BC%E3%82%88%E3%81%BE%E7%80%91%E5%B8%83-47362' },
    { title: 'Mollusk communities of the central Congo River shaped by combined effects of barriers, environmental gradients, and species dispersal (J. Limnol. 76(3), 2017)', publisher: 'Journal of Limnology', url: 'https://pdfs.semanticscholar.org/5bb7/23e26a1113bacb49c36669483fec6b13595d.pdf' },
    { title: 'Through the Dark Continent, Volume 2 (1878), Project Gutenberg eBook 76825', publisher: 'Henry M. Stanley (primary account)', url: 'https://www.gutenberg.org/files/76825/76825-h/76825-h.htm' },
    { title: 'The Main Road Through the Heart of Africa Is the Congo River—For Those Who Dare to Take It', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/magazine/article/congo-river-central-africas-water-highway' },
  ],
}

const inga: Fall = {
  id: 'inga',
  title: 'Inga Falls',
  subject: 'falls',
  summary: 'The Congo dropping 97 m in rapids. The World Bank calls its power globally unique.',
  place: 'Kongo Central, Democratic Republic of the Congo',
  region: 'africa',
  at: [-5.449, 13.588],
  river: 'Congo',
  height: 97,
  flow: [40000, 41000],
  notes: { flow: 'The mean of the whole river. Sources give 40,000 and 41,000 m³/s.', height: 'Spread along about 32 km' },
  kind: 'Rapids',
  text: [
    {
      title: 'No single drop',
      text: [
        'Nobody has gone over Inga Falls in a barrel, because there is nothing to go over. It is a stretch of rapids about 32 km long in which the river comes down 97 m. It counts because of the water. The Congo averages about 40,000 m³/s, second only to the Amazon. That is roughly a hundred times the [Rhine Falls](rhine).',
        'Between Kinshasa and the port of Matadi there are 32 such rapids, the Livingstone Falls, and together they lose 260 m. The rest of the Congo is a calm river, wide enough for islands and markets on barges. All of its hurry is saved for the last few hundred kilometers.',
        'The level changes little over the year. The basin lies on both sides of the equator, so when it is dry in one half it rains in the other.',
      ],
    },
    {
      title: 'Holes in the bed',
      text: [
        'In this lowest part of the river the bed has canyons more than 220 m deep right next to shallow rapids. Pale fish without eyes, which seem to live at the bottom of those holes, are sometimes found dying at the surface, brought up too fast by the current.',
      ],
    },
    {
      title: 'Power in waiting',
      text: [
        'Two plants stand here: Inga 1 of 1972, at 351 MW, and Inga 2 of 1982, at 1,424 MW. They take less than a tenth of the river. The site could give about 40,000 MW or more, and plans for that have been drawn and redrawn for decades.',
        'The next step is called Inga 3 and would make 3,000 to 11,000 MW. In June 2025 the World Bank approved 250 million dollars for studies and for the communities near the site. None of that is for concrete.',
      ],
    },
  ],
  technical: [
    {
      title: 'Where 40,000 MW comes from',
      formula: 'power',
      text: [
        '1,000 × 9.81 × 40,000 m³/s × 97 m = 38,000 MW with no losses at all. One study says works on the river could raise the head to 150 m. That would hold 59,000 MW. The study’s plan sends 36,800 m³/s through the turbines and gets about 47,500 MW. It leaves a tenth of the mean flow in the bed.',
      ],
    },
  ],
  diagram: 'power',
  see: ['hydropower', 'boyoma', 'discharge', 'guaira'],
  sources: [
    { title: 'Questions and answers on World Bank support for the Grand Inga development programme (2024)', publisher: 'World Bank', url: 'https://www.worldbank.org/en/news/factsheet/2024/10/09/questions-and-answers-on-world-bank-support-for-the-democratic-republic-of-congos-afe-drc-grand-inga-development-program' },
    { title: 'Project Information Document P144712 (2013)', publisher: 'World Bank', url: 'https://documents1.worldbank.org/curated/en/771081468230086348/pdf/PID-Print-P144712-07-31-2013-1375288541313.pdf' },
    { title: 'Salumu Zahera et al. (2025), multi-input modelling of climate impacts at Inga', publisher: 'Polytechnique Montréal (PolyPublie repository)', url: 'https://publications.polymtl.ca/64453/1/2025_Salumu-Zahera_Multi-input_Modeling_Approach_Assess_Impacts.pdf' },
    { title: 'New Inga 3 Development Program to Start With Investments in Local Congolese Communities (3 June 2025)', publisher: 'World Bank', url: 'https://www.worldbank.org/en/news/press-release/2025/06/03/new-inga-3-development-program-to-start-with-investments-in-local-afe-congolese-communities' },
    { title: 'Genomic Analysis of the Only Blind Cichlid Reveals Extensive Inactivation in Eye and Pigment Formation Genes (2020)', publisher: 'Genome Biology and Evolution, via the NSF Public Access Repository', url: 'https://par.nsf.gov/servlets/purl/10327575' },
  ],
}

const murchison: Fall = {
  id: 'murchison',
  title: 'Murchison Falls',
  subject: 'falls',
  summary: 'The Nile through a gap about as wide as a street.',
  place: 'Murchison Falls National Park, Uganda',
  region: 'africa',
  at: [2.278, 31.686],
  river: 'Victoria Nile',
  height: [43, 45],
  width: [6, 8],
  flow: [1100, 1700],
  notes: { height: 'Sources give 43 and 45 m. Baker guessed 120 feet, 37 m.', width: 'The gap in the rock', flow: 'The Victoria Nile as a whole, from a UN report of 1979. Part of it goes over Uhuru Falls.' },
  kind: 'Chute through a slot',
  names: 'Kabalega Falls in the 1970s',
  text: [
    {
      title: 'Squeezed',
      text: [
        'The Victoria Nile comes to Murchison Falls out of 80 km of rapids. In that stretch it goes down 350 m. Then it reaches the broken edge of the Rift Valley, and there the whole river is offered a gap 6 to 8 m wide. It takes it. The water bursts through, falls about 43 m into a pool called the Devil’s Cauldron and throws up spray that nearly always has a rainbow in it.',
        'Below, the hurry is over. The Nile spreads out, slows down and wanders across the valley floor to Lake Albert. Where a river narrows it must run [deeper or faster](discharge), and this one does both.',
      ],
    },
    {
      title: 'The second fall of 1962',
      text: [
        'In 1962 it rained in Uganda for weeks. The Nile rose, broke out of its bed above the gap and made itself a second fall a few hundred meters away. It was also the year of independence, so the new one was called Uhuru Falls, for freedom.',
      ],
    },
    {
      title: 'The name',
      text: [
        'Samuel and Florence Baker came up from Lake Albert by canoe in 1864. Samuel Baker saw the river leap out of the rock, “snow white” against dark cliffs, and put the gap at 50 yards. That is some six times too wide. He named the falls for the president of the Royal Geographical Society, Roderick Murchison. In the 1970s they were called Kabalega Falls, for a king of Bunyoro, and after 1979 the old name came back.',
      ],
    },
    {
      title: 'The dam that went away and came back',
      text: [
        'In June 2019 a South African company asked for a license to build a dam of 360 MW at Uhuru Falls. In August the cabinet said there would be no dam in the park. In December it let a study go ahead after all.',
      ],
    },
  ],
  technical: [
    {
      title: 'The depth in the gap',
      formula: 'critical-depth',
      text: [
        'Push 1,100 m³/s through a gap 7 m wide, and each meter of it must pass 157 m³/s. The critical depth is (157² / 9.81)^⅓ = 13.6 m. So the river has to stand nearly 14 m deep in the slot, at 11.5 m/s, just to get through. At 1,700 m³/s it needs 18 m. A broad river turned on its side is about what it looks like.',
      ],
    },
  ],
  diagram: 'channel',
  see: ['discharge', 'blue-nile', 'hukou', 'huka'],
  sources: [
    { title: 'Murchison Falls National Park', publisher: 'Uganda Wildlife Authority', url: 'https://ugandawildlife.org/national-parks/murchison-falls-national-park/' },
    { title: 'Murchison Falls NP Sensitivity Atlas', publisher: 'National Environment Management Authority (Uganda)', url: 'https://nema.go.ug/chein/?page_id=238' },
    { title: 'December to March ideal for safari at Murchison Falls', publisher: 'The Observer (Uganda)', url: 'https://observer.ug/lifestyle-entertainment/december-to-march-ideal-for-safari-at-murchison-falls/' },
    { title: 'The Albert N\'Yanza, Great Basin of the Nile (1866), Project Gutenberg eBook 3668', publisher: 'Samuel White Baker (primary account)', url: 'https://www.gutenberg.org/cache/epub/3668/pg3668.txt' },
    { title: 'How dropping abhorrent colonial names will change Uganda', publisher: 'The Observer (Uganda)', url: 'https://observer.ug/news/how-dropping-abhorrent-colonial-names-will-change-uganda/' },
    { title: 'Report of the Sub-Committee for the Development and Management of the Fisheries of Lake Victoria (annex)', publisher: 'Food and Agriculture Organization of the United Nations', url: 'https://www.fao.org/fishery/docs/CDrom/aquaculture/a0844t/docrep/008/AD864E/AD864E07.htm' },
    { title: 'Origin of Uhuru Falls', publisher: 'New Vision', url: 'https://www.newvision.co.ug/category/travel/origin-of-uhuru-falls-102987' },
    { title: 'In a flip-flop, Uganda says it’ll allow a study for a dam at Murchison Falls (December 2019)', publisher: 'Mongabay', url: 'https://news.mongabay.com/2019/12/in-a-flip-flop-uganda-says-itll-allow-a-study-for-a-dam-at-murchison-falls/' },
    { title: 'Uganda: geography and climate (after Welcomme, 1979)', publisher: 'FAO', url: 'https://www.fao.org/3/t0473e/T0473E11.htm' },
  ],
}

const ouzoud: Fall = {
  id: 'ouzoud',
  title: 'Ouzoud Falls',
  subject: 'falls',
  summary: 'Three steps over limestone cliffs, 110 m in all, with old stone mills at the top.',
  place: 'Azilal Province, Morocco',
  region: 'africa',
  at: [32.015, -6.719],
  river: 'Oued Tissakht',
  height: [100, 110],
  notes: { height: 'The geopark and its geologists say 110 m, a guide to show caves 100.' },
  kind: 'Tiered, three steps',
  rock: 'Jurassic limestone hung with travertine',
  names: 'Ouzoud, Amazigh for the small mills at the top, or for the act of grinding grain',
  text: [
    {
      title: 'A river that builds and digs',
      text: [
        'The Oued Tissakht gets much of its water from springs 2.8 km above the falls. It comes out of limestone, crosses a plain and drops 110 m in three steps into a side gorge. The main gorge, of the Oued el Abid, lies 1.6 km farther down. The falls began there and have worked their way back.',
        'At the same time the river builds. Spring water from limestone carries lime, and it can hold that only as long as it holds its carbon dioxide. On the way across the plain and in the splash of the falls the gas escapes, and the lime comes out as [travertine](travertine). It hangs from the walls in curtains, forms small caves and drips. The oldest of it has the prints of leaves, roots and twigs from plants that grew here long before there was anybody to press them.',
      ],
    },
    {
      title: 'Named for a mill',
      text: [
        'At the top the stream runs through a row of small stone mills before it falls. In Amazigh ouzoud is the word for these mills, says one source, and for the grinding of grain, says another. Some still turn. It is about the oldest way to use a waterfall: take a little of the water from the side, a few meters before the edge, and send it back when it is done. See [Hydropower](hydropower).',
      ],
    },
    {
      title: 'The small twin',
      text: [
        'Downstream the river makes a second fall that looks like the first and is 15 m high. Geologists who scored the sites of the region gave Ouzoud the most points for science.',
      ],
    },
  ],
  technical: [
    {
      title: 'Backward by 1.6 km',
      formula: 'travertine',
      text: [
        'Two things decide where such a fall stands. The river saws at the limestone and moves the edge upstream. The lime it drops adds a crust on the outside and moves the face the other way. Over the long run the saw has won here by 1,600 m. In [Plitvice](plitvice) and [Havasu](havasu) the crust often wins, and the falls grow taller.',
      ],
    },
  ],
  see: ['travertine', 'hydropower', 'plitvice', 'kuang-si', 'darbat'],
  sources: [
    { title: 'Géoparc Mondial UNESCO du M\'Goun (site text for Ouzoud Waterfalls, read from the site\'s script file)', publisher: 'M\'Goun UNESCO Global Geopark', url: 'https://www.geoparcmgoun.ma/discover' },
    { title: 'Inventory and Enhancement of Geological Heritage in the Ouzoud Syncline (M\'Goun UNESCO Geopark, Central High Atlas, Morocco)', publisher: 'MDPI Proceedings', url: 'https://www.mdpi.com/2504-3900/87/1/12' },
    { title: 'Revived by rainfall, Morocco\'s 10 most breathtaking waterfalls', publisher: 'Yabiladi', url: 'https://en.yabiladi.com/articles/details/185192/revived-rainfall-morocco-s-most-breathtaking.html' },
    { title: 'International Geoscience and Geoparks Programme - List', publisher: 'UNESCO', url: 'https://www.unesco.org/en/iggp/list' },
    { title: 'Cascades d’Ouzoud', publisher: 'Showcaves of the World', url: 'https://showcaves.com/english/ma/karst/Ouzoud.html' },
  ],
}

const kalambo: Fall = {
  id: 'kalambo',
  title: 'Kalambo Falls',
  subject: 'falls',
  summary: 'One thin leap of more than 200 m from a rim of quartzite into the side of the Rift.',
  place: 'On the border of Zambia and Tanzania',
  region: 'africa',
  at: [-8.597, 31.24],
  river: 'Kalambo',
  height: [212, 235],
  notes: { height: 'A survey of 1956 gave 221 m, and that figure is still the usual one. Others range from 212 to 235.' },
  kind: 'Plunge',
  rock: 'Quartzite',
  text: [
    {
      title: 'Why the river waits above',
      text: [
        'Above the falls the Kalambo wanders over a small flat basin. The only way out is a short tight gorge that leads to the edge. When that was blocked, the basin turned into a marsh or a lake and laid down sand and clay, layer on layer, 9 m of it. When it opened again the river cut down through its own mud and showed the layers.',
        'Wood lasts in ground that wet. In 2019 archaeologists found a log here, notched to lie across another, that was worked at least 476,000 years ago. It is the oldest wooden structure known.',
      ],
    },
    {
      title: 'A gorge that gets deeper toward the lake',
      text: [
        'Then it goes over a rim of quartzite, one of the hardest rocks there are, in a single leap. Below lies a gorge up to 300 m deep and about 5 km long, and after it the plain of Lake Tanganyika. The lake fills a crack in the continent that is still opening, and its shoulders are still going up. So the walls of the gorge get higher toward the lake, not lower. The river did not climb over them. It was there first and sawed down while they rose.',
      ],
    },
    {
      title: 'A height that came down',
      text: [
        'The first Europeans to see it said more than 300 m. Measurements in the 1920s brought that down to a little over 200. In 1956 a government surveyor, J. W. Clayphan, made it 221 m, and Zambia still uses his figure. A Norwegian encyclopedia has 212, the archaeologists have 235.',
        'It is often called the second highest single leap in Africa. That is a claim about our lists more than about Africa. The Jinbar in Ethiopia is said to fall 500 m in one go, and few people have heard of it. See [Measuring a waterfall](measuring) and [Tugela](tugela).',
      ],
    },
  ],
  technical: [
    {
      title: 'A river turned to rain',
      formula: 'drag',
      text: [
        'With no air the water would need 6.7 s for 221 m and arrive at 237 km/h. The Kalambo is a small river in the dry season, and a thin jet does not hold together for that long. A 3 mm drop falls at about 8 m/s and takes nearly half a minute. A wind of 3 m/s moves it some 80 m to the side on the way. So at low water much of the river lands beside its own pool.',
      ],
    },
  ],
  see: ['tugela', 'victoria', 'measuring', 'falling', 'retreat'],
  sources: [
    { title: 'Evidence for the earliest structural use of wood at least 476,000 years ago (Barham et al., 2023)', publisher: 'Nature', url: 'https://www.nature.com/articles/s41586-023-06557-9.pdf' },
    { title: 'World’s oldest wooden structure defies Stone-Age stereotypes', publisher: 'NPR', url: 'https://www.npr.org/sections/goatsandsoda/2023/09/22/1200975292/worlds-oldest-wooden-structure-defies-stone-age-stereotypes' },
    { title: 'Archaeologists discover world’s oldest wooden structure', publisher: 'Aberystwyth University', url: 'https://aber.ac.uk/en/news/archive/2023/09/title-266728-en.html' },
    { title: 'Recent excavations at Kalambo Falls, Zambia (Barham et al., 2009)', publisher: 'Antiquity (Cambridge University Press)', url: 'https://www.cambridge.org/core/product/7395F4D17DB49E1584B4342EE6E155A0/core-reader' },
    { title: 'Kalambo Falls', publisher: 'Zambia Tourism', url: 'https://www.zambiatourism.com/destinations/waterfalls/kalambo-falls/' },
    { title: 'Kalambo Falls', publisher: 'Wondermondo', url: 'https://www.wondermondo.com/kalambo-falls/' },
    { title: 'Kalambo Falls', publisher: 'Store norske leksikon', url: 'https://snl.no/Kalambo_Falls' },
  ],
}

const epupa: Fall = {
  id: 'epupa',
  title: 'Epupa Falls',
  subject: 'falls',
  summary: 'A desert river half a kilometer wide comes apart into dozens of falls.',
  place: 'On the border of Namibia and Angola',
  region: 'africa',
  at: [-17.0003, 13.2436],
  river: 'Kunene',
  height: [32, 37],
  width: 490,
  flow: 160,
  notes: { height: 'The highest of many drops', flow: 'A yearly average for the river farther up, near Ruacana. April can bring eleven times as much as October.' },
  kind: 'Segmented, in many clefts',
  names: 'Monte Negro on the Angolan side. Epupa is said to be the Herero word for the foam.',
  text: [
    {
      title: 'A river with an oasis on each bank',
      text: [
        'Dry Namibia has five rivers that run all year. The Kunene draws the western part of its border with Angola. It brings rain from the Angolan highlands through 1,000 km of country that gets less and less of its own. At Epupa it is half a kilometer wide, finds cracks in the rock and goes down them, each arm its own way. Some drop into slots so narrow that you see the smoke and not the fall. Baobabs and fig trees grow along the rim.',
        'High water comes in April and low water in October. In a normal year the one can be eleven times the other, and a good year can bring 14 times as much as a bad one. It never quite stops.',
      ],
    },
    {
      title: 'Green banks in a desert',
      text: [
        'The banks are thick with fan palms. A few hundred meters from the water it is stony hills, and the summer is over 40 °C. Ruacana Falls, 120 m high, are some 140 km upstream. No fish climbs either fall, and some of those in between live nowhere else.',
      ],
    },
    {
      title: 'The dam that was not built',
      text: [
        'In the 1990s the two governments planned a dam just above the falls. The feasibility study of 1997 put 380 km² of land under its lake, with 160 graves of the Himba, the cattle herders on both banks. Of 32 Himba chiefs 26 signed against it, and the plan was shelved. The lake would also have lost far more water to the sun than the country drank.',
      ],
    },
    {
      title: 'The dam that may be',
      text: [
        'The other site in the study was in the Baynes Mountains, 48 km downstream. It would drown 57 km² and leave the falls alone, because the top of its lake is drawn at the height of the pool below them. In November 2024 Namibia and Angola signed for it.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the engineers saw',
      formula: 'power',
      text: [
        'An average of 160 m³/s falling 37 m gives 58 MW. That is not why anyone wanted to dam Epupa. A wall 150 m high would have used four times the height. Baynes was planned at 600 MW and has grown on paper to 878. That needs a deep lake and a river let out in bursts, when the towns want power.',
      ],
    },
  ],
  see: ['victoria', 'augrabies', 'guaira', 'celilo', 'hydropower', 'seasons'],
  sources: [
    { title: 'The Himba and the dam (background sheet, 1998)', publisher: 'Survival International', url: 'https://assets.survivalinternational.org/static/files/related_material/28_13_74_himbabg.pdf' },
    { title: 'Baynes Hydropower Project: non-technical summary', publisher: 'Environmental Resources Management, for the governments of Angola and Namibia', url: 'https://www.erm.com/contentassets/decaeb470695428ea96b9fc4651cd49f/non-technical-summary-annotated.pdf' },
    { title: 'The struggle against large dams (1999)', publisher: 'Cultural Survival', url: 'https://www.culturalsurvival.org/index%2ephp/node/3332' },
    { title: 'N$56.3 million proposed for Baynes power station (2025)', publisher: 'New Era', url: 'https://neweralive.na/?p=344068' },
    { title: 'Kunene', publisher: 'International Rivers', url: 'https://www.internationalrivers.org/where-we-work/africa/kunene/' },
    { title: 'Epupa – Ruacana', publisher: 'World Database of Key Biodiversity Areas', url: 'https://www.keybiodiversityareas.org/site/factsheet/6700' },
    { title: 'Epupa Falls', publisher: 'Wondermondo', url: 'https://wondermondo.com/epupa-falls' },
    { title: 'Baynes campaign', publisher: 'International Rivers', url: 'https://www.internationalrivers.org/where-we-work/africa/kunene/baynes-campaign/' },
  ],
}

const lobe: Fall = {
  id: 'lobe',
  title: 'Lobé Falls',
  subject: 'falls',
  summary: 'A river of Cameroon ends in the Atlantic by falling into it.',
  place: 'Near Kribi, Cameroon',
  region: 'africa',
  at: [2.8826, 9.8976],
  river: 'Lobé',
  height: 20,
  notes: { height: 'The highest step. The river comes down in several.' },
  kind: 'Segmented, into the sea',
  text: [
    {
      title: 'No mouth, only a lip',
      text: [
        'Most rivers get slower and wider toward the end and lose themselves in mud. The Lobé comes through the forest, reaches the coast 7 km south of Kribi and falls into the Atlantic. It has split into many arms by then, and they come down side by side over the last rocks, 20 m at the most. In front of them the water is salt.',
        'For a river that is a rare way to go. If the sea stands still, waves cut the coast back, streams dig in and valleys fill, and the step is soon gone. A fall like this says that the sea has not been here long, or that the rock is hard, or both.',
        'It is often called the only one in the world, even in a report to the United Nations. One geographer has counted 31, among them Alamere Falls in California, 12 m high, which lands on a beach, and two in South Africa. But most of those are streams. This is a river.',
      ],
    },
    {
      title: 'A door in the water',
      text: [
        'The Batanga and the Mabi, who live on this coast, hold the falls to be one of the doors to a village under the water, where their ancestors live.',
        'In 2015 a deepwater port was finished on the same stretch of coast, with a new town planned for 100,000 people. The falls are still there. A dugout takes you up to them.',
      ],
    },
  ],
  technical: [
    {
      title: 'A plunge pool that breathes',
      formula: 'free-fall',
      text: [
        'After 20 m the water arrives at 71 km/h and beats a [pool](plunge-pool) into the bed. But this pool is the sea. At high tide the water is deeper and takes the blow, at low tide the rock takes more of it. Fresh water is about 2.5 percent lighter than salt, so it does not stay down. It comes up again and spreads out on top of the sea.',
      ],
    },
  ],
  see: ['kinds', 'plunge-pool', 'nachi', 'kalambo', 'epupa', 'horizontal-falls'],
  sources: [
    { title: 'Le port de Kribi: force ou menace pour les chutes de la Lobé (S. P. Nnomo Ela, 2016), landscape and beliefs', publisher: 'Université Paris 1 Panthéon-Sorbonne, via Memoire Online', url: 'https://www.memoireonline.com/12/21/12599/m_Le-port-de-Kribi-Force-ou-menace-pour-la-proposition-dinscription-des-chutes-de-la-lobe-sur13.html' },
    { title: 'The same thesis, sites of belief', publisher: 'Université Paris 1 Panthéon-Sorbonne, via Memoire Online', url: 'https://www.memoireonline.com/12/21/12599/m_Le-port-de-Kribi-Force-ou-menace-pour-la-proposition-dinscription-des-chutes-de-la-lobe-sur15.html' },
    { title: 'Cameroun: à la découverte des chutes de la Lobé (2023)', publisher: 'Le360 Afrique', url: 'https://afrique.le360.ma/societe/cameroun-a-la-decouverte-des-chutes-de-la-lobe_BPYAZUSAYJATVNTTZ3X6CPYMQQ/' },
    { title: 'Kribi-Campo (description of an area of ecological importance, 2018)', publisher: 'Convention on Biological Diversity', url: 'https://www.cbd.int/doc/c/89a1/623d/e9435381f795418316b9bc88/soiws-2018-01-kribi-campo-ebsa-fr.pdf' },
    { title: 'Alamere Falls at Point Reyes National Seashore', publisher: 'United States National Park Service', url: 'https://www.nps.gov/places/point-reyes-alamere-falls.htm' },
    { title: 'Waterfalls that flow into the open ocean', publisher: 'Geography Realm', url: 'https://www.geographyrealm.com/waterfalls-that-flow-into-the-ocean/' },
  ],
}

const kalandula: Fall = {
  id: 'kalandula',
  title: 'Kalandula Falls',
  subject: 'falls',
  summary: 'A horseshoe 400 m wide, where rocks on the rim comb the river into white strands.',
  place: 'Kalandula, Malanje Province, Angola',
  region: 'africa',
  at: [-9.074, 16],
  river: 'Lucala',
  height: [30, 105],
  width: [400, 580],
  notes: {
    height: 'In dispute. 105 m is the figure in print nearly everywhere, and a waterfall database doubts it. Two explorers wrote 30 m in 1879.',
    width: 'About 400 m in most of the year, up to 580 in flood.',
  },
  kind: 'Horseshoe of many strands',
  names: 'Also Calandula. Once the Duke of Bragança Falls',
  text: [
    {
      title: 'Combed water',
      text: [
        'The Lucala is the chief tributary of the Kwanza, the largest river in Angola. In the north of the country it comes to the edge of a wide horseshoe and goes over it in pieces. Boulders and notches break up the rim. So there is no sheet, as at [Niagara](niagara), but strand beside strand, some thick and some thin, with dark rock showing between them. Now and then a boulder comes down with the water.',
        'From February to April, late in the rains, the strands grow together. The front is then up to 580 m wide, and the mist is seen from far away. The spray keeps a patch of rainforest green at the foot. On a sunny day the [bow](spray-bow) in it hardly ever goes out. The path to the foot is steep and takes about half an hour.',
      ],
    },
    {
      title: '105 meters, or not',
      text: [
        'Newspapers give 105 m, or 100. A database of waterfalls prints 105 too, and adds that it is skeptical. Another list puts a question mark behind it, because in photographs the falls look lower.',
        'There is an older figure. On 29 March 1879 the Portuguese explorers Hermenegildo Capelo and Roberto Ivens visited a great cataract on the Lucala, close to the house of a chief called Calandula and a day or so from the fort of Duque de Bragança. They write its name as Lianzundo. It can hardly be another. They describe a sheet of foam falling 30 m, steep slopes in spring green, and a wood of orange trees at the bottom. Perhaps they meant one part of the drop. No survey was found that would settle it. See [How falls are measured](measuring).',
        'The falls are also called the second largest in Africa, after [Victoria Falls](victoria). The reports that say so do not say what was measured.',
      ],
    },
  ],
  technical: [
    {
      title: 'A film would settle it',
      formula: 'free-fall',
      text: [
        'Follow one clump of water from the rim to the foot and count the time. Without air, a fall of 30 m takes √(2 × 30 / 9.81) = 2.5 s, and one of 105 m takes 4.6 s. Air makes both longer, and the higher fall by more. So if a clump needs less than four seconds, it did not fall 105 m. Anyone with a telephone and a clear view of the whole drop could find out.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'No scene shows Kalandula. Take the arc of [Niagara · Horseshoe Falls](scene:Niagara · Horseshoe Falls), and pull the sheet into strands with [split](control:split). A little more [flow](control:flow) and it is April.',
      ],
    },
  ],
  see: ['victoria', 'measuring', 'boyoma', 'epupa'],
  sources: [
    { title: 'Quedas de Kalandula voltam a ter pousada após décadas de abandono (2017)', publisher: 'Lusa, in Diário de Notícias', url: 'https://www.dn.pt/lusa/quedas-de-kalandula-voltam-a-ter-pousada-apos-decadas-de-abandono-8926386.html' },
    { title: 'Kalandula Falls: The incredible ‘sacred’ waterfall in Angola (2024)', publisher: 'CNN', url: 'https://www.cnn.com/travel/kalandula-falls-angola' },
    { title: 'Kalandula Falls', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/453' },
    { title: 'Kalandula Falls', publisher: 'Wondermondo', url: 'https://www.wondermondo.com/kalandula-falls/' },
    { title: 'De Benguella ás terras de Iácca, vol. 2 (H. Capello and R. Ivens, 1881)', publisher: 'Imprensa Nacional, Lisbon, via Internet Archive', url: 'https://archive.org/stream/debenguellasterr02cape/debenguellasterr02cape_djvu.txt' },
  ],
}

export const africa: readonly Fall[] = [victoria, tugela, augrabies, blueNile, boyoma, inga, murchison, ouzoud, kalambo, epupa, lobe, kalandula]
