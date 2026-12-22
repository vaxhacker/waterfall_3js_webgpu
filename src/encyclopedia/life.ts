import type { Entry } from './entry'

const sprayZone: Entry = {
  id: 'spray-zone',
  title: 'Life in the spray',
  subject: 'life',
  summary: 'A strip of wet, cool ground that can hold more species than the country around it.',
  text: [
    {
      title: 'A climate a few steps wide',
      text: [
        'A waterfall waters the ground beside it and cools the air. On hot summer days the spray zone of a fall in Wells Gray Park, British Columbia, was up to 10 °C cooler at midday than the slope next to it. Step out of the mist and the plants change.',
      ],
    },
    {
      title: 'Counting everything',
      text: [
        'Three researchers listed every plant, moss and lichen they could find beside six falls in that park, which is also the home of [Helmcken Falls](helmcken). The spray zones held 994 species and the ground nearby 624. They found 550 of them only in the spray.',
        'Of the species that are rare in British Columbia, 72 grew in the spray and 8 outside it. Another 58 could not be named. Some of those are probably new to science.',
      ],
    },
    {
      title: 'Forest, frogs and lichen',
      text: [
        'Across the gorge from [Victoria Falls](victoria) the spray feeds a narrow rainforest in dry country. By the splash basin of [Kaieteur](kaieteur) grow two red-flowered cousins of the African violet. The bright yellow-green patch on the cliff at [Latourell](latourell) is lichen. At the foot of the [Rhine Falls](rhine) a rare moss turned up again in 2011, when the river was very low.',
      ],
    },
    {
      title: 'What can go wrong',
      text: [
        'A strip this narrow is easy to lose. At Dawson Falls in the same park, which many people visit, the ground near the paths was trampled, and moss and lichen were gone. Taking water out of the river would shrink the wet ground as well.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the count shows',
      text: [
        'Six falls gave 994 species in the spray against 624 in the comparison plots, or 1.6 times as many. The gain came from small plants. Lichens, mosses and liverworts made up 505 of the 550 species found only in the spray. At four of the six falls flowering plants, ferns and trees were more varied outside it.',
        'All six falls are in one park, so the numbers should not be carried over to falls in general.',
      ],
    },
  ],
  scenes: ['Inside the Plume', 'Latourell Falls', 'Victoria Falls'],
  see: ['spray', 'victoria', 'kaieteur', 'latourell', 'rhine', 'swifts'],
  sources: [
    { title: 'Wells Gray waterfall spray zones, 2024–25 report', publisher: 'BC Parks Living Lab', url: 'https://nrs.objectstore.gov.bc.ca/kuwyyf/darwyn_coxson_living_lab_wells_gray_waterfall_report_2024_25_fd8cce2633.pdf' },
    { title: 'Waterfall spray zones in Wells Gray Provincial Park, 2023 report', publisher: 'BC Parks Living Lab', url: 'https://nrs.objectstore.gov.bc.ca/kuwyyf/darwyn_coxson_waterfall_spray_zones_living_lab_final_report_2023_c1f6b105c8.pdf' },
    { title: 'World Heritage List record 509, Mosi-oa-Tunya / Victoria Falls (open data)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D509&limit=1' },
    { title: 'Zambezi and Victoria Falls National Parks General Management Plan (April 2024)', publisher: 'Zimbabwe Parks and Wildlife Management Authority', url: 'https://www.zimparks.org.zw/media/2024/07/Zambezi-Victoria-Falls-GMP_April_2024-Final.pdf' },
    { title: 'C. L. Kelloff, The use of biodiversity data in developing Kaieteur National Park', publisher: 'Centre for the Study of Biological Diversity, University of Guyana', url: 'https://naturalhistory.si.edu/sites/default/files/media/file/kelloffcontribs1accessible.pdf' },
    { title: 'Latourell Falls Loop', publisher: 'Friends of the Columbia Gorge', url: 'https://gorgefriends.org/find-a-hike/latourell-falls-loop/' },
    { title: 'Fissidens grandifrons Brid. im Rheinfall bei Schaffhausen (Michael Lüth, Meylania 48, 2012)', publisher: 'Bryolich (Swiss society for bryology and lichenology), Meylania', url: 'http://www.bryolich.ch/pdfs/meylania/Meylania_48_7_8_Lueth.pdf' },
  ],
}

const fish: Entry = {
  id: 'fish',
  title: 'Fish at the falls',
  subject: 'life',
  summary: 'Which fish can get up a waterfall, and what happens where none can.',
  text: [
    {
      title: 'The leap',
      text: [
        'Salmon and steelhead run at a fall and throw themselves up it. How high they get depends on how fast they leave the water. By the sum below, a steelhead at its very fastest could reach 3.3 m, and a pink or chum salmon about 1.1. A deep pool helps. The boil under the fall gives the fish a push at the start.',
      ],
    },
    {
      title: 'The climb',
      text: [
        'In Hawaiʻi a small goby, the ʻoʻopu ʻalamoʻo, climbs. Its belly fins form a sucker. It holds on to the wet rock, swims hard for a moment and holds on again. It is found above [ʻAkaka Falls](akaka). Young eels do something like it at the [Rhine Falls](rhine), where they creep up the wet rock at the side.',
      ],
    },
    {
      title: 'The wall',
      text: [
        'Most high falls stop everything. No salmon got past [Shoshone Falls](shoshone), so peoples from far around came to fish below it. The trout above it have been cut off from their cousins ever since. Lake Chuzenji, behind [Kegon Falls](kegon), had no fish at all until people put some in from 1873.',
      ],
    },
    {
      title: 'Where people fish',
      text: [
        'A fall gathers fish in one place. At [Celilo](celilo) on the Columbia people fished from platforms with long dip nets for more than 10,000 years, until a dam drowned the falls in 1957. The Wagenia still hang great basket traps from poles in the rapids at [Boyoma](boyoma). At [Khone](khone) on the Mekong a study in the 1990s worked out how 110 kinds of fish move through the channels. A power station now blocks one of the main ways up.',
      ],
    },
  ],
  technical: [
    {
      title: 'How high can it jump?',
      formula: 'leap',
      text: [
        'The best speed recorded for steelhead is 26.5 feet a second, or 8.1 m/s. That gives 8.1² / (2 × 9.81) = 3.3 m. Chinook at 6.8 m/s reach 2.4 m, coho at 6.6 reach 2.2 and sockeye at 6.3 reach 2.0.',
        'The same table lists pink and chum at 4.6 m/s. That speed was itself worked out from leaps of 3 to 4 feet, so it proves nothing about the formula.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'The sum is for a fish going straight up. A real one leaps at a slant to clear the lip, and that costs height. Tired fish and small fish do less. T. A. Stuart, who watched salmon and trout at falls, found the start best when the pool was 1.25 times as deep as the fall was high.',
      ],
    },
  ],
  scenes: ['Shoshone Falls', 'Rhine Falls'],
  see: ['celilo', 'shoshone', 'akaka', 'kegon', 'khone', 'boyoma', 'plunge-pool'],
  sources: [
    { title: 'New concepts in fish ladder design: analysis of barriers to upstream fish migration (Powers and Orsborn, 1985)', publisher: 'Bonneville Power Administration', url: 'https://www.waterboards.ca.gov/water_issues/programs/tmdl/docs/303dlists2006/comments/stephen_honer_b.pdf' },
    { title: 'Adaptation (About Streams)', publisher: 'Hawaiʻi Division of Aquatic Resources', url: 'https://dlnr.hawaii.gov/dar/habitat/about-streams/adaptation/' },
    { title: 'Lentipes concolor, Oopu Alamoo', publisher: 'FishBase', url: 'https://www.fishbase.se/summary/6343' },
    { title: 'Aale (Lexikon der Biologie)', publisher: 'Spektrum Akademischer Verlag', url: 'https://www.spektrum.de/lexikon/biologie/aale/10' },
    { title: 'Area blocked to salmon in the Columbia Basin', publisher: 'Columbia River Inter-Tribal Fish Commission', url: 'https://critfc.org/tribal-treaty-fishing-rights/policy-support/columbia-river-treaty/area-blocked-salmon-columbia-basin/' },
    { title: 'Management plan for conservation of Yellowstone cutthroat trout in Idaho', publisher: 'Idaho Department of Fish and Game', url: 'https://idfg.idaho.gov/old-web/docs/fish/planYellowCutthroat.pdf' },
    { title: 'Historic agricultural resources of Twin Falls County, Idaho', publisher: 'Idaho State Historical Society', url: 'https://history.idaho.gov/wp-content/uploads/ID_Historic_Agricultural_Resources_of_Twin_Falls_County_MPD_Final.pdf' },
    { title: 'The Fish of Lake Chuzenji', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/R2-00032.html' },
    { title: 'Celilo Falls (Columbia River history)', publisher: 'Northwest Power and Conservation Council', url: 'https://www.nwcouncil.org/reports/columbia-river-history/celilofalls/' },
    { title: 'Celilo Falls', publisher: 'Columbia River Inter-Tribal Fish Commission', url: 'https://critfc.org/salmon-culture/tribal-salmon-culture/celilo-falls/' },
    { title: 'Through the Dark Continent, Volume 2 (1878), Project Gutenberg eBook 76825', publisher: 'Henry M. Stanley (primary account)', url: 'https://www.gutenberg.org/files/76825/76825-h/76825-h.htm' },
    { title: 'The Main Road Through the Heart of Africa Is the Congo River—For Those Who Dare to Take It', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/magazine/article/congo-river-central-africas-water-highway' },
    { title: 'Fisheries bioecology at the Khone Falls (Mekong River, Southern Laos)', publisher: 'WorldFish', url: 'https://digitalarchive.worldfishcenter.org/items/55aa59fb-b5d6-4b5f-b216-deb72a69223b' },
    { title: 'Fish Passage Monitoring in Khone Falls for the Joint Environment Monitoring Program pilots (JEM), 2023', publisher: 'Charles Sturt University (Gulbali Institute) for the Mekong River Commission', url: 'https://www.giz.de/en/downloads_els/JEM%20Fish%20Passage%20Acoustic%20PILOT%20study%20final%20report_V6.pdf' },
  ],
}

const swifts: Entry = {
  id: 'swifts',
  title: 'Swifts behind the water',
  subject: 'life',
  summary: 'Birds that spend their lives in the air and raise their young behind waterfalls.',
  text: [
    {
      title: 'Through the curtain',
      text: [
        'At dusk great dusky swifts gather over [Iguazú](iguazu) in huge flocks and go in to roost behind the falling water. At [Kaieteur](kaieteur) three kinds of swift share the cave behind the fall. One colony there has several thousand birds.',
      ],
    },
    {
      title: 'Five things a nest needs',
      text: [
        'The black swift of North America nests beside or behind waterfalls, in caves and on a few sea cliffs. In 1961 O. A. Knorr listed what its nest sites share. They have running water. They are high, so the bird can drop straight into flight. No animal can walk to them. The sun does not reach the nest, and nothing stands in the way of the flight out.',
        'The nest is made of moss. The air at sites that have been measured was cool and very damp.',
      ],
    },
    {
      title: 'One egg',
      text: [
        'The pair lays a single egg. The chick stays in the nest for about seven weeks, which is long for a bird of that size. The parents seldom visit, often only at dusk, and bring a large load of flying insects each time. The oldest black swift on record was 16.',
      ],
    },
    {
      title: 'Where they went in winter',
      text: [
        'For a long time nobody knew. Four birds from Colorado were fitted with tiny recorders, and in 2012 the answer was published. They had spent the winter over the lowlands of Amazonas in Brazil, up to 7,000 km from their nests. Where the Canadian birds go is still not known.',
      ],
    },
    {
      title: 'Fewer each year',
      text: [
        'About four in five of North America’s black swifts breed in Canada. Their number is thought to have fallen by more than half since 1973, and the reasons are not well understood. Canada listed the bird as endangered in 2019. Every year part of Johnston Canyon in Banff is closed off the trail while they nest.',
      ],
    },
  ],
  scenes: ['Iguazú Falls', 'Kaieteur Falls', 'Under the Overhang'],
  see: ['behind-the-fall', 'iguazu', 'kaieteur', 'spray-zone', 'fish'],
  sources: [
    { title: 'Assessment and status report on the black swift, 2015', publisher: 'Committee on the Status of Endangered Wildlife in Canada', url: 'https://www.canada.ca/en/environment-climate-change/services/species-risk-public-registry/cosewic-assessments-status-reports/black-swift-2015.html' },
    { title: 'Black swifts in Banff National Park', publisher: 'Parks Canada', url: 'https://parks.canada.ca/pn-np/ab/banff/nature/conservation/especes-species/martinet-swifts' },
    { title: 'Parque Nacional Iguazú: ficha del área protegida', publisher: 'Administración de Parques Nacionales, Argentina', url: 'https://www.argentina.gob.ar/parquesnacionales/nea/parque-nacional-iguazu/ficha-del-area-protegida' },
    { title: 'C. L. Kelloff, The use of biodiversity data in developing Kaieteur National Park', publisher: 'Centre for the Study of Biological Diversity, University of Guyana', url: 'https://naturalhistory.si.edu/sites/default/files/media/file/kelloffcontribs1accessible.pdf' },
    { title: 'C. Barrington Brown, Canoe and Camp Life in British Guiana, 2nd ed. (1877)', publisher: 'Edward Stanford, London (scan at the Internet Archive)', url: 'https://archive.org/details/india.history.resource.84945' },
  ],
}

export const life: readonly Entry[] = [sprayZone, fish, swifts]
