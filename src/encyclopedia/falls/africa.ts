import type { Fall } from '../entry'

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
  flow: 1171,
  notes: { width: 'UNESCO’s record gives 1,708 m and the UNEP-WCMC datasheet 1,690.', height: 'It changes along the lip, from 61 m at the Devil’s Cataract to 108 m at the deepest.', flow: 'Mean of the years 1951 to 2002' },
  kind: 'Curtain into a chasm',
  rock: 'Jurassic basalt, more than 300 m thick',
  names: 'Mosi-oa-Tunya, “the smoke that thunders” (Kololo and Lozi). Syuungwe na mutitima (Leya)',
  text: [
    {
      title: 'Into a crack',
      text: [
        'The Zambezi does not run off the end of its bed here. It falls sideways into a deep, narrow chasm that lies across its path. The falls are about 1.7 km from end to end and drop as much as 108 m. UNESCO calls it the largest curtain of falling water in the world.',
        'The spray can rise 500 m and be seen from more than 20 km away.',
      ],
    },
    {
      title: 'Eight falls in turn',
      text: [
        'The rock is [basalt](basalt-columns), 180 to 200 million years old, with long cracks running east and west. Over about two million years the river has worked its way back from one crack to the next. The zigzag gorges below mark seven earlier falls. The Devil’s Cataract has begun to cut the eighth. See [How a waterfall moves upstream](retreat).',
      ],
    },
    {
      title: 'High water and low',
      text: [
        'The flow averages about 1,170 m³/s. It peaks between March and May. By October and November the park gives about 262, and long stretches of bare rock show between separate falls. The highest flood on record came in March 1958, near 10,000 m³/s.',
      ],
    },
    {
      title: 'Forest and falcons',
      text: [
        'Opposite the falls the spray comes down like rain and keeps a strip of [forest](spray-zone) alive. Taita falcons and black eagles breed in the gorges below.',
        'Around full moon in the months of high water the spray shows a [moonbow](moonbow), and the park opens in the evening for it.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'Mosi-oa-Tunya means “the smoke that thunders”. The Leya name, Syuungwe na mutitima, means the heavy mist that resounds, and hints at rainbows. For the Leya of Chief Mukuni the falls are holy. Water is drawn here, and rain is asked for at the yearly Lwiindi ceremony.',
        'Stone tools show that people have been near the falls for a very long time. David Livingstone reached them on 16 November 1855 and named them for Queen Victoria. The bridge over the gorge dates from 1905. [Power](hydropower) was first made here in 1938.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Victoria Falls](scene:Victoria Falls) is an interpretation. Dark ribs of rock divide a wide curtain at sundown, and mist fills the gorge. The drop is 6.5 m. The deepest real one is almost 17 times that.',
      ],
    },
  ],
  diagram: 'channel',
  scenes: ['Victoria Falls'],
  see: ['retreat', 'moonbow', 'spray-zone', 'discharge', 'names', 'iguazu'],
  sources: [
    { title: 'World Heritage List record 509, Mosi-oa-Tunya / Victoria Falls (open data)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D509&limit=1' },
    { title: 'Mosi-oa-Tunya / Victoria Falls datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/mosi-oa-tunya-victoria-falls/' },
    { title: 'Zambezi and Victoria Falls National Parks General Management Plan (April 2024)', publisher: 'Zimbabwe Parks and Wildlife Management Authority', url: 'https://www.zimparks.org.zw/media/2024/07/Zambezi-Victoria-Falls-GMP_April_2024-Final.pdf' },
    { title: 'Assessment of source regions of the Zambezi River (2025)', publisher: 'Hydrology and Earth System Sciences (Copernicus)', url: 'https://hess.copernicus.org/articles/29/4557/2025/' },
    { title: 'Hydrology', publisher: 'Keep Victoria Falls Wild', url: 'http://keepvictoriafallswild.com/victoria-falls/conservation/hydrology.html' },
    { title: 'River Flows', publisher: 'Zambezi River Authority', url: 'https://www.zambezira.org/hydrology/river-flows' },
    { title: 'Vic Falls records highest flows in a decade (2020)', publisher: 'Sunday Times (TimesLIVE)', url: 'https://www.timeslive.co.za/sunday-times/lifestyle/travel/2020-04-22-vic-falls-records-highest-flows-in-a-decade-but-covid-19-lockdown-means-tourists-cant-see-it-first-hand/' },
    { title: 'J. McGregor, The Victoria Falls 1900-1940: landscape, tourism and the geographical imagination (2003)', publisher: 'Journal of Southern African Studies', url: 'https://keepvictoriafallswild.com/downloads/McGregor(2003)VictoriaFalls1900-1940.pdf' },
    { title: 'Batoka Gorge scheme, Annex M: Cultural Heritage Report (Zambia)', publisher: 'ERM', url: 'https://www.erm.com/contentassets/6bdbb76b347f4e9fb9b9c14054806210/annexes/annex-m---zam-cultural-heritage-report.pdf' },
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
        'The stream runs to the edge of a curved wall of basalt, 5 km long and more than 600 m high, and goes down it in leaps. Most people count five. Up to eight can be picked out.',
        'It is a small stream, and it follows the rain. Most of that falls from November to March. Winter is dry, with frost and snow on the heights.',
      ],
    },
    {
      title: 'Highest or second?',
      text: [
        '[Angel Falls](angel) is listed first at 979 m. In 2016 a Czech party measured Tugela and announced 983. The World Waterfall Database says they took the foot more than a kilometer from the falls. It thinks the figure for Angel was taken nearly 2 km out, and calls Tugela extremely likely to be the taller. The quarrel is about where a fall ends, and [no tape measure can settle that](measuring).',
      ],
    },
    {
      title: 'Lava on desert sand',
      text: [
        'The cliffs are Jurassic lava on top of golden sandstone that was once desert sand. The land was lifted as the continent rifted, and erosion has eaten the edge back ever since.',
        'Bearded vultures nest here.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The isiZulu name uThukela is explained as something that startles. The Basotho knew the mountain as Phofung, for its eland. Two French missionaries, Arbousset and Daumas, came in 1836 and marked it on their map as Mont aux Sources.',
        'The area became a national park in 1916 and was named Royal after a visit in 1947. Further down, water is pumped from the Tugela over the mountains to the Vaal by a [pumped-storage plant](hydropower) finished in 1982.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Tugela Falls](scene:Tugela Falls) is an interpretation. A thin stream crosses a broad sunlit cliff and gusts pull the threads apart. It has one drop.',
      ],
    },
  ],
  scenes: ['Tugela Falls'],
  see: ['measuring', 'angel', 'falling', 'seasons', 'hydropower', 'names'],
  sources: [
    { title: 'Tugela River, KwaZulu-Natal', publisher: 'South African Tourism', url: 'https://www.southafrica.net/gl/en/travel/article/tugela-river-kwazulu-natal' },
    { title: 'Tugela River and Waterfalls, in the Drakensberg', publisher: 'South African History Online', url: 'https://sahistory.org.za/place/tugela-river-and-waterfalls-drakensberg' },
    { title: 'Největší vodopád světa není v Americe, ale v Africe, odhalili čeští vědci (12 December 2016)', publisher: 'Czech Television (ČT24)', url: 'https://ct24.ceskatelevize.cz/clanek/veda/nejvetsi-vodopad-sveta-neni-v-americe-ale-v-africe-odhalili-cesti-vedci-104609' },
    { title: 'Tugela Falls, South Africa', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Tugela-Falls-2' },
    { title: 'Canaima National Park, World Heritage Datasheet', publisher: 'UNEP-WCMC', url: 'http://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/canaima-national-park/' },
    { title: 'Maloti-Drakensberg Park, World Heritage Datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/maloti-drakensberg-park/' },
    { title: 'World Heritage List open data, Maloti-Drakensberg Park (id 985)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D985&limit=1' },
    { title: 'Modelling Zulu ceramic traditions in the Upper and Lower uThukela Basin, KwaZulu-Natal (manuscript)', publisher: 'University of Pretoria repository', url: 'https://repository.up.ac.za/server/api/core/bitstreams/b8b71f1d-cc07-47fb-8edd-6a63af2b3923/content' },
    { title: 'T. Arbousset and F. Daumas, Relation d\'un voyage d\'exploration au nord-est de la colonie du Cap de Bonne-Espérance (1842)', publisher: 'University of Cape Town, Five Hundred Year Archive', url: 'https://emandulo.cs.uct.ac.za/collection/FHYA%20Depot/Arbousset_Relation_d_un_voyage_d_exploration_au_no.pdf' },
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
  flow: [30, 60],
  notes: { height: 'The main fall. Most sources give 56 m and some round it to 60.', flow: 'On an ordinary day. The flood of 1988 reached about 7,800.' },
  kind: 'Plunge into a slot',
  rock: 'Pink gneiss',
  names: 'Aukoerebis, “place of great noise” (Khoekhoe)',
  text: [
    {
      title: 'Noise in the desert',
      text: [
        'About 125 mm of rain falls here in a year. About half of the water comes from the highlands of Lesotho, far to the east. The Khoekhoe name Aukoerebis means the place of great noise.',
        'Below the fall the river runs through a gorge about 18 km long and 240 m deep, cut into pink gneiss. The falls are thought to have started about 1.8 million years ago, and have worked east along faults since.',
      ],
    },
    {
      title: 'A hundred times the water',
      text: [
        'In 1988 a flood of about 7,800 m³/s took out the bridge by the gate and cut the park off for at least three weeks. That is a hundred times the everyday flow or more. An account of the flood of 1974 puts it higher still.',
      ],
    },
  ],
  see: ['seasons', 'retreat', 'names', 'victoria'],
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
  summary: 'Tis Issat, “smoking water”, now shared with two power stations.',
  place: 'Near Bahir Dar, Amhara, Ethiopia',
  region: 'africa',
  at: [11.491, 37.588],
  river: 'Blue Nile (Abay)',
  height: [40, 46],
  width: 400,
  flow: [41, 128],
  notes: { height: 'Sources give 40, 45 and 46 m.', width: 'At the peak of the season', flow: 'About 128 before the second power station, about 41 in the years after it' },
  kind: 'Curtain',
  names: 'Tis Issat, “smoking water” (Amharic)',
  text: [
    {
      title: 'Less smoke',
      text: [
        'The river leaves Lake Tana and reaches the falls some 32 to 35 km on. In the wet months the curtain is about 400 m wide.',
        'A [power station](hydropower) beside the falls opened in 1964. A second, much larger one followed in 2001. The mean flow over the edge dropped from about 128 m³/s to about 41. The fall is fuller from about June to January, and at weekends when less water is taken.',
      ],
    },
    {
      title: 'Two travelers',
      text: [
        'The Jesuit Jerónimo Lobo, who was in Ethiopia in the 1620s, wrote that he had sat under the arch of the falling water. James Bruce came in May 1770, called it the most magnificent sight he had ever beheld, and said Lobo’s seat was impossible. See [Behind the fall](behind-the-fall).',
      ],
    },
  ],
  see: ['hydropower', 'treaty', 'behind-the-fall', 'names', 'murchison'],
  sources: [
    { title: 'A Synthesis Report on Socio-Economic Profile of Abbay-Blue Nile, Baro-Akobo-Sobat-White Nile, Tekeze-Setit-Atbara and Main Nile Basins (draft, April 2007)', publisher: 'Eastern Nile Technical Regional Office (Nile Basin Initiative)', url: 'https://nilebasin.org/sites/default/files/2023-09/OSI_SocioEconomic_EN_Synthesis.pdf' },
    { title: 'Estimating the recreational use value of Tis-Abay Waterfall in the upstream of the Blue Nile River, North-West Ethiopia', publisher: 'Heliyon (open copy at PubMed Central)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9834712/' },
    { title: 'Evaluation of Current and Future Water Resources Development in the Lake Tana Basin, Ethiopia (IWMI Research Report 134)', publisher: 'International Water Management Institute', url: 'https://assets.publishing.service.gov.uk/media/57a08b3340f0b64974000a20/RR134.pdf' },
    { title: 'Long-term effects of Abay River flow regulation at Lake Tana on the downstream river channels (2024; open copy at PubMed Central)', publisher: 'Heliyon (open copy at PubMed Central)', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11585872/' },
    { title: 'Travels to Discover the Source of the Nile, Volume III (1790), Project Gutenberg eBook 54531', publisher: 'James Bruce (primary account)', url: 'https://www.gutenberg.org/files/54531/54531-h/54531-h.htm' },
    { title: 'Bruce Explores Ethiopia', publisher: 'EBSCO Research Starters', url: 'https://www.ebsco.com/research-starters/history/bruce-explores-ethiopia/' },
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
  notes: { height: 'The whole chain, over about 100 km', drop: 'No single cataract is higher', width: 'The last cataract, at Kisangani' },
  kind: 'Chain of cataracts',
  names: 'Formerly Stanley Falls',
  text: [
    {
      title: 'Seven steps',
      text: [
        'None of the seven drops more than 5 m. Over the whole 100 km chain the river falls about 60 m, and no boat can pass. A railway carries goods around them. Above the falls the river is the Lualaba, and below them it is the Congo.',
      ],
    },
    {
      title: 'Baskets in the rapids',
      text: [
        'At the last cataract the people known as Wagenia plant heavy poles in the rapids and lash huge basket traps to them. H. M. Stanley came through in 1877. He wrote that Wagenya was the Arabs’ name for them, and that they called themselves Wenya. They still [fish](fish) this way.',
      ],
    },
  ],
  see: ['fish', 'inga', 'names', 'khone', 'celilo'],
  sources: [
    { title: 'Boyoma Falls (The Columbia Encyclopedia, 6th ed.)', publisher: 'Columbia University Press, on Encyclopedia.com', url: 'https://www.encyclopedia.com/reference/encyclopedias-almanacs-transcripts-and-maps/boyoma-falls' },
    { title: 'ボヨマ瀑布 (Britannica International Encyclopaedia, Japanese edition)', publisher: 'Britannica Japan, on Kotobank', url: 'https://kotobank.jp/word/%E3%81%BC%E3%82%88%E3%81%BE%E7%80%91%E5%B8%83-47362' },
    { title: 'Mollusk communities of the central Congo River shaped by combined effects of barriers, environmental gradients, and species dispersal (J. Limnol. 76(3), 2017)', publisher: 'Journal of Limnology', url: 'https://pdfs.semanticscholar.org/5bb7/23e26a1113bacb49c36669483fec6b13595d.pdf' },
    { title: 'Through the Dark Continent, Volume 2 (1878), Project Gutenberg eBook 76825', publisher: 'Henry M. Stanley (primary account)', url: 'https://www.gutenberg.org/files/76825/76825-h/76825-h.htm' },
    { title: 'The Main Road Through the Heart of Africa Is the Congo River—For Those Who Dare to Take It', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/magazine/article/congo-river-central-africas-water-highway' },
    { title: 'Fish as "Primitive Money": Barter Markets of the Songola (Yuji Ankei, Senri Ethnological Studies)', publisher: 'National Museum of Ethnology, Japan', url: 'https://minpaku.repo.nii.ac.jp/record/3324/files/SES15_002.pdf' },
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
        'This is a stretch of rapids, about 32 km long. It counts because of the water. The Congo averages about 40,000 m³/s, second only to the Amazon. That is roughly a hundred times the [Rhine Falls](rhine).',
      ],
    },
    {
      title: 'Power in waiting',
      text: [
        'Two plants stand here: Inga 1 of 1972, at 351 MW, and Inga 2 of 1982, at 1,424 MW. The site could give about 40,000 MW or more.',
      ],
    },
  ],
  technical: [
    {
      title: 'Where 40,000 MW comes from',
      formula: 'power',
      text: [
        '1,000 × 9.81 × 40,000 m³/s × 97 m = 38,000 MW with no losses at all. One study says works on the river could raise the head to 150 m. That would hold 59,000 MW. The study’s plan sends 36,800 m³/s through the turbines and gets about 47,500 MW.',
      ],
    },
  ],
  diagram: 'power',
  see: ['hydropower', 'boyoma', 'discharge', 'guaira'],
  sources: [
    { title: 'Questions and answers on World Bank support for the Grand Inga development programme (2024)', publisher: 'World Bank', url: 'https://www.worldbank.org/en/news/factsheet/2024/10/09/questions-and-answers-on-world-bank-support-for-the-democratic-republic-of-congos-afe-drc-grand-inga-development-program' },
    { title: 'Project Information Document P144712 (2013)', publisher: 'World Bank', url: 'https://documents1.worldbank.org/curated/en/771081468230086348/pdf/PID-Print-P144712-07-31-2013-1375288541313.pdf' },
    { title: 'Salumu Zahera et al. (2025), multi-input modelling of climate impacts at Inga', publisher: 'Polytechnique Montréal (PolyPublie repository)', url: 'https://publications.polymtl.ca/64453/1/2025_Salumu-Zahera_Multi-input_Modeling_Approach_Assess_Impacts.pdf' },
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
  notes: { height: 'Sources give 43 and 45 m.', width: 'The gap in the rock' },
  kind: 'Chute through a slot',
  names: 'Kabalega Falls in the 1970s',
  text: [
    {
      title: 'Squeezed',
      text: [
        'After long rapids the Nile reaches a gap 6 to 8 m wide and bursts through it, down about 43 m. Where a river narrows it must run [deeper or faster](discharge).',
        'In the floods of 1962, the year of Uganda’s independence, the river broke over at a second place beside the first. That one is called Uhuru Falls, for freedom.',
      ],
    },
    {
      title: 'Named twice',
      text: [
        'Samuel Baker, who came with Florence Baker in 1864, named it for the president of the Royal Geographical Society. Under Idi Amin it was called Kabalega Falls, for the king of Bunyoro who fought colonial rule. One account ties the change to a proclamation of December 1972. Another says it was never made official. After Amin fell in 1979 the old name came back.',
      ],
    },
  ],
  diagram: 'channel',
  see: ['discharge', 'names', 'blue-nile', 'hukou'],
  sources: [
    { title: 'Murchison Falls National Park', publisher: 'Uganda Wildlife Authority', url: 'https://ugandawildlife.org/national-parks/murchison-falls-national-park/' },
    { title: 'Murchison Falls NP Sensitivity Atlas', publisher: 'National Environment Management Authority (Uganda)', url: 'https://nema.go.ug/chein/?page_id=238' },
    { title: 'December to March ideal for safari at Murchison Falls', publisher: 'The Observer (Uganda)', url: 'https://observer.ug/lifestyle-entertainment/december-to-march-ideal-for-safari-at-murchison-falls/' },
    { title: 'The Albert N\'Yanza, Great Basin of the Nile (1866), Project Gutenberg eBook 3668', publisher: 'Samuel White Baker (primary account)', url: 'https://www.gutenberg.org/cache/epub/3668/pg3668.txt' },
    { title: 'How dropping abhorrent colonial names will change Uganda', publisher: 'The Observer (Uganda)', url: 'https://observer.ug/news/how-dropping-abhorrent-colonial-names-will-change-uganda/' },
    { title: 'Report of the Sub-Committee for the Development and Management of the Fisheries of Lake Victoria (annex)', publisher: 'Food and Agriculture Organization of the United Nations', url: 'https://www.fao.org/fishery/docs/CDrom/aquaculture/a0844t/docrep/008/AD864E/AD864E07.htm' },
    { title: 'Origin of Uhuru Falls', publisher: 'New Vision', url: 'https://www.newvision.co.ug/category/travel/origin-of-uhuru-falls-102987' },
  ],
}

const ouzoud: Fall = {
  id: 'ouzoud',
  title: 'Ouzoud Falls',
  subject: 'falls',
  summary: 'Three steps over limestone cliffs, with mills at the top and macaques around it.',
  place: 'Azilal Province, Morocco',
  region: 'africa',
  at: [32.015, -6.719],
  river: 'Oued Tissakht',
  height: 110,
  kind: 'Tiered, three steps',
  rock: 'Jurassic limestone hung with travertine',
  text: [
    {
      title: 'Three steps of limestone',
      text: [
        'The stream drops 110 m in three steps off Jurassic limestone. [Travertine](travertine) hangs from the walls, laid down by the water as carbon dioxide escapes from it. The falls are one of the sites of the M’Goun geopark, which has been on UNESCO’s list since 2015.',
      ],
    },
    {
      title: 'Mills and macaques',
      text: [
        'At the top small watermills still grind grain, turned by the stream before it falls. The name is Amazigh. One account takes it from the mills. Barbary macaques live in the trees around the falls.',
      ],
    },
  ],
  see: ['travertine', 'hydropower', 'plitvice', 'names'],
  sources: [
    { title: 'Géoparc Mondial UNESCO du M\'Goun (site text for Ouzoud Waterfalls, read from the site\'s script file)', publisher: 'M\'Goun UNESCO Global Geopark', url: 'https://www.geoparcmgoun.ma/discover' },
    { title: 'Inventory and Enhancement of Geological Heritage in the Ouzoud Syncline (M\'Goun UNESCO Geopark, Central High Atlas, Morocco)', publisher: 'MDPI Proceedings', url: 'https://www.mdpi.com/2504-3900/87/1/12' },
    { title: 'Revived by rainfall, Morocco\'s 10 most breathtaking waterfalls', publisher: 'Yabiladi', url: 'https://en.yabiladi.com/articles/details/185192/revived-rainfall-morocco-s-most-breathtaking.html' },
    { title: 'International Geoscience and Geoparks Programme - List', publisher: 'UNESCO', url: 'https://www.unesco.org/en/iggp/list' },
  ],
}

export const africa: readonly Fall[] = [victoria, tugela, augrabies, blueNile, boyoma, inga, murchison, ouzoud]
