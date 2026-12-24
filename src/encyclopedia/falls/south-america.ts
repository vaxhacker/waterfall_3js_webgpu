import { feet, type Fall } from '../entry'

const iguazu: Fall = {
  id: 'iguazu',
  title: 'Iguazú Falls',
  subject: 'falls',
  summary: 'A line of 150 to 300 falls through the forest, 2.7 km long, around a gorge called the Devil’s Throat.',
  place: 'Misiones, Argentina, and Paraná, Brazil',
  region: 'south-america',
  at: [-25.687, -54.445],
  river: 'Iguazú River',
  height: [72, 80],
  width: 2700,
  flow: 1500,
  notes: { height: 'About 72 m at the central horseshoe, up to about 80 m elsewhere.', width: 'Along the whole line, islands included', flow: 'The long-term mean. Single days have run from about 100 to more than 40,000 m³/s.' },
  kind: 'Many falls off the edge of a lava plateau',
  rock: 'Basalt with beds of sandstone',
  names: 'Iguaçu in Portuguese. I-guassu, “big water” in Tupi-Guarani',
  text: [
    {
      title: 'How many falls?',
      text: [
        'It depends on the day. The count runs from about 150 to 300 and changes with the water. In a drought the thin ones stop and the rest break up into threads. In a flood neighbors join. Most guides settle on 275.',
        'The river rises near the Atlantic, wanders 500 km inland the wrong way for a river in a hurry, spreads out to more than a kilometer and drops off the edge of a lava plateau. The line of falls is 2.7 km long, islands included. About 800 m of it is in Brazil and the rest is in Argentina. Argentina has the falls, as people there like to say, and Brazil has the view.',
      ],
    },
    {
      title: 'Lava, crack, gorge',
      text: [
        'The rock is [basalt](basalt-columns), poured out in sheets as South America and Africa began to part. Dates run from 115 to 134 million years ago. The flows covered 1.2 million square km and piled up as much as 1,500 m. Beds of sandstone lie between them, left by the desert that the lava kept burying.',
        'Below the falls the river runs in a canyon only 80 m wide, and its upper end is the Devil’s Throat. A canyon that narrow and that straight is probably following a fault. It starts at the Paraná, 18 km downstream, and the falls have come all that way.',
        'How long they took is not settled. The World Conservation Monitoring Centre’s sheet on the park says 20,000 years. A figure of 14 to 21 mm a year, which guides quote from a study of 2010, makes it about a million. See the technical notes for how far apart those are.',
      ],
    },
    {
      title: 'Flood and drought',
      text: [
        'The mean flow is about 1,500 m³/s, and 500 to 6,500 is common through the year. On 9 June 2014 it passed 40,000. The power company in Brazil later put the peak at 47,000, some thirty times the mean. The footbridges on the Argentine side were closed. In October 2023 it reached 24,000, and in October 2026 nearly 16,000. Crews now take the railings off the Brazilian walkway ahead of a flood, so that the water can go through without taking the walkway along.',
        'Dry years go as far the other way. The lowest figures given are 114 m³/s for May 1978 and 100 for 1979. In the autumn of 2020 it stayed under 300 for two months, while the parks were shut for the pandemic, and most of the line was bare black rock.',
        'Dams upstream in Brazil shape the days in between. Demand for power falls at the weekend, the gates close, and the falls run low when the week begins.',
      ],
    },
    {
      title: 'The bird that lives behind it',
      text: [
        'The great dusky swift is the emblem of the Argentine park. It is brown, 18 cm long and gray on the head, and it roosts and nests [behind the falling water](behind-the-fall). The nest is a disc of moss, pebbles and mud on the wet rock, usually with a single egg. Climbing and flying hunters both stay out. A young bird’s first flight has to go out through the curtain.',
        'Early in the morning whole flocks leave to hunt insects. They come back at dusk.',
      ],
    },
    {
      title: 'In the spray and above it',
      text: [
        'Spray keeps the air by the falls close to wet through all year, and the forest there is of its own kind. On the ledges and in the shallows above the edge grow river-weeds, flowering plants that hold on to bare rock in fast water as if they were moss.',
        'The falls keep fish apart too, and most of those in the river above are found nowhere else.',
        'Around it stands one of the last large pieces of the inland Atlantic Forest. A count of 2020 put the jaguars on both sides of the border at about 90. No other group of them left in that forest is as big.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The name comes from the Tupi-Guarani for “big water”. Four Mbyá-Guaraní communities live in the Iryapú forest beside Puerto Iguazú. Of its 600 hectares a law of 2004 recognized 265 as theirs. Hotels were given most of the rest. The communities run walks and craft sales of their own, and in 2021 they still had only a provisional title.',
        'The first European known to have come this way was Álvar Núñez Cabeza de Vaca, on his march to Asunción. The date usually given is 1541. By his own book he reached the river on the last day of January, which makes it 1542. He had eighty men in canoes, and the current ran away with them. They heard the water fall “into a chasm”, saw spray rise two spears high above the edge, and carried the canoes around by hand for half a league. That is all he says.',
        'The aviator Alberto Santos-Dumont came in the autumn of 1916, and that July the state of Paraná took over the land beside the falls, which had belonged to a private owner. Argentina made its park in 1934. Its neighbor feared being left behind, and in 1939 Brazil made another. Both are World Heritage sites. Near full moon a train and a footbridge take visitors out to the Devil’s Throat [by moonlight](spray-bow).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Iguazú Falls](scene:Iguazú Falls) is an interpretation. The river folds around a pocket of rising spray, and macaws cross the near bank. It shows one bend of the falls, not the whole line.',
        'To see why nobody agrees on the count, raise the [channel split](control:split) and then lower the [flow rate](control:flow).',
      ],
    },
  ],
  technical: [
    {
      title: 'Water on the lip',
      formula: 'critical-depth',
      text: [
        'Spread 1,500 m³/s evenly over 2,700 m and each meter of edge gets 0.56 m³/s. Water goes over at the critical depth, (q² / g)^⅓ = (0.56² / 9.81)^⅓ = 0.32 m. At 47,000 m³/s it is 17.4 m³/s a meter and (17.4² / 9.81)^⅓ = 3.1 m. Thirty times the water is only ten times as deep. The real edge is uneven, so some of it is dry and some is far deeper than either figure.',
      ],
    },
    {
      title: 'Two clocks for one canyon',
      text: [
        'To cut 18 km in 20,000 years the falls would have to move 18,000 / 20,000 = 0.9 m a year. That is about the old pace of [Niagara](niagara), where the cap lies on soft shale. Here it is basalt all the way down.',
        'At 14 to 21 mm a year the same canyon takes 18,000 / 0.021 = 860,000 to 18,000 / 0.014 = 1.3 million years. The two answers differ by a factor of about fifty, and only one of them can be right.',
      ],
    },
  ],
  diagram: 'channel',
  scenes: ['Iguazú Falls'],
  see: ['discharge', 'guaira', 'victoria', 'basalt-columns', 'behind-the-fall', 'retreat'],
  sources: [
    { title: 'Iguazú National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/iguazu-national-park/' },
    { title: 'Iguaçu National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/iguacu-national-park/' },
    { title: 'World Heritage List record 303, Iguazú National Park (open data)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D303&limit=1' },
    { title: 'Iguazú / Iguaçu waterfalls', publisher: 'IUGS Geological Heritage Sites', url: 'https://iugs-geoheritage.org/geoheritage_sites/iguazu-iguacu-waterfalls/' },
    { title: 'How was Iguazu Falls formed? (cites Stevaux and Latrubesse, 2010)', publisher: 'iguazufalls.com', url: 'https://iguazufalls.com/travel-guide/how-iguazu-falls-was-formed/' },
    { title: 'Iguazú Falls', publisher: 'Visit Argentina (national tourism office)', url: 'https://www.argentina.travel/en/activities/iguazu-falls' },
    { title: 'Vazão das Cataratas do Iguaçu chega a 13 milhões de litros por segundo (October 2026)', publisher: 'Agência Brasil', url: 'https://agenciabrasil.ebc.com.br/radioagencia-nacional/meio-ambiente/audio/2026-10/vazao-das-cataratas-do-iguacu-chega-13-milhoes-de-litros-por-segundo' },
    { title: 'Vazão histórica das Cataratas do Iguaçu em 2023', publisher: 'Cataratas do Iguaçu, visitor concession of the Brazilian park', url: 'https://cataratasdoiguacu.com.br/blog/vazao-historica-das-cataratas-do-iguacu-em-2023/' },
    { title: 'Trecho de passarela cede após forte vazão de água (October 2022)', publisher: 'Correio Braziliense', url: 'https://www.correiobraziliense.com.br/brasil/2022/10/5045037-cataratas-do-iguacu-trecho-de-passarela-cede-apos-forte-vazao-de-agua.html' },
    { title: 'Un evento extraordinario (9 June 2014)', publisher: 'Administración de Parques Nacionales, Argentina', url: 'https://www.argentina.gob.ar/noticias/un-evento-extraordinario' },
    { title: 'Las Cataratas del Iguazú están cerca de recuperar su caudal (May 2020)', publisher: 'La Nación (Buenos Aires)', url: 'https://www.lanacion.com.ar/sociedad/las-cataratas-del-iguazu-estan-cerca-recuperar-nid2369748' },
    { title: 'World Heritage Outlook: Iguaçu National Park (2020)', publisher: 'IUCN', url: 'https://worldheritageoutlook.iucn.org/node/1016/pdf?year=2020' },
    { title: 'Parque Nacional Iguazú: ficha del área protegida', publisher: 'Administración de Parques Nacionales, Argentina', url: 'https://www.argentina.gob.ar/parquesnacionales/nea/parque-nacional-iguazu/ficha-del-area-protegida' },
    { title: 'The great dusky swift of Iguazu Falls', publisher: 'BBC Wildlife (Discover Wildlife)', url: 'https://www.discoverwildlife.com/animal-facts/birds/great-dusky-swift-iguazu-falls' },
    { title: 'Censo indica estabilidade de onças-pintadas na fronteira', publisher: 'WWF-Brasil (eCycle)', url: 'https://www.ecycle.com.br/censo-indica-estabilidade-de-oncas-pintadas-na-fronteira-entre-argentina-e-brasil/' },
    { title: 'M. D. Groos and R. L. Hruby, Farming and tourism of the Mbyá-Guaraní communities of the Iryapú forest (2021)', publisher: 'Ayana, Universidad Nacional de La Plata', url: 'https://revistas.unlp.edu.ar/ayana/article/download/12476/11730/45055' },
    { title: 'Commentaries of Álvar Núñez Cabeza de Vaca, chapter 11, in The Conquest of the River Plate (1891)', publisher: 'Hakluyt Society (Project Gutenberg)', url: 'https://www.gutenberg.org/ebooks/48058' },
    { title: 'F. Freitas, on the making of Iguaçu National Park', publisher: 'Dialnet (journal article)', url: 'https://dialnet.unirioja.es/descarga/articulo/7038844.pdf' },
    { title: 'Parque Nacional do Iguaçu completa 40 anos como Patrimônio Mundial', publisher: 'ICMBio, Brazil', url: 'https://www.gov.br/icmbio/pt-br/assuntos/noticias/parque-nacional-do-iguacu-completa-40-anos-como-patrimonio-mundial-natural-da-unesco' },
    { title: 'Actividades, Parque Nacional Iguazú', publisher: 'Administración de Parques Nacionales, Argentina', url: 'https://www.argentina.gob.ar/parquesnacionales/nea/parque-nacional-iguazu/actividades' },
  ],
}

const angel: Fall = {
  id: 'angel',
  title: 'Angel Falls',
  subject: 'falls',
  summary: 'Usually listed as the highest waterfall on land: 979 m, 807 of them in one drop.',
  place: 'Canaima National Park, Bolívar, Venezuela',
  region: 'south-america',
  at: [5.968, -62.536],
  river: 'A stream off Auyán-tepui, to the Churún',
  height: 979,
  drop: 807,
  notes: { height: 'Surveyed in May 1949, lower cascades included: 3,212 ft', drop: 'The first drop: 2,648 ft' },
  kind: 'Plunge',
  rock: 'Roraima quartz sandstone',
  names: 'Kerepakupai Merú or Churún-Vená (Pemón)',
  text: [
    {
      title: 'The drop',
      text: [
        'The stream breaks out of notches in the side of Auyán-tepui, a flat-topped mountain, 60 to 90 m below the rim. It drops 807 m clear. Cascades below bring the total to 979 m.',
        'Over such a height the stream does not stay whole. It breaks into drops, and [air holds the drops back](falling). After the first few seconds they fall no faster than rain does. The lightest are carried off as mist. In the dry months the whole fall can come apart.',
      ],
    },
    {
      title: 'A house of sandstone',
      text: [
        'The mountain is quartz sandstone laid down about 1.8 billion years ago in a sheet that once covered the whole region. The crust was lifted and cracked, rivers widened the cracks, and flat-topped blocks were left standing with cliffs on every side. More than a hundred stand in the park. [Kaieteur](kaieteur) goes over the edge of the same formation.',
        'Quartz hardly dissolves in water. Given enough time it does, a little, along the edges of the grains, and then the sand washes out. So these mountains have caves. One system in Auyán-tepui, Imawarì Yeuta, was found in 2013. It holds three rivers and at least 22 km of passage, and it may have taken tens of millions of years to form.',
      ],
    },
    {
      title: 'Rain on the roof',
      text: [
        'There is no lake up there and no snow. The falls run on rain, and the summits get 2 to 4 m of it in a year. The rains last from about May to November. From December to March or April the flow drops a great deal.',
        'The top is cool, wet and poor. Nights can fall to 2 °C, and the soil holds next to no food. Some of the plants catch their own: sundews, bladderworts and the pitcher plants called Heliamphora. About 900 kinds of higher plants have been recorded on this one mountain, and many of them grow nowhere else.',
      ],
    },
    {
      title: '“Found myself a waterfall”',
      text: [
        'Jimmie Angel was an American pilot looking for gold. On 18 November 1933 he flew alone into the canyon on the north side of the mountain, and that night he wrote in his log, in capitals, “FOUND MYSELF A WATERFALL”. He told people that it was a mile high. They did not believe him.',
        'On 9 October 1937 he landed on the summit with Marie Angel, Gustavo Heny and Miguel Delgado. The ground looked firm and was a bog. The wheels sank and the airplane stood on its nose. They searched two days for gold and found none, pulled the nose out of the mud with ropes, because Angel would not leave his airplane in that position, and taped ALL OK to a wing with an arrow for the direction they were taking. Then they walked out. It took ten days.',
        'The name Salto Angel was printed on a government map in December 1939. His ashes were scattered over the falls in 1960. The airplane stayed on the mountain until 1970 and now stands outside the airport of Ciudad Bolívar.',
      ],
    },
    {
      title: 'The tape measure',
      text: [
        'For sixteen years nobody knew how high the falls were. Four expeditions set out to reach the foot, and none got there. The fifth was led by the photojournalist Ruth Robertson, who had asked National Geographic for backing and seen “smiles of amusement”. They told her that they would look at the pictures if she brought an engineer.',
        'Her party went up the rivers in dugout canoes with Pemón crews and the guide Aleksandrs Laime, and then on foot. On 12 May 1949 they stood below the falls. A surveyor lent by an oil company, Perry Lowrey, set up a theodolite and measured the angles. The answer was 3,212 ft. Robertson was glad to tell Angel that it was the highest in the world, and sorry to tell him that it was not a mile.',
        'That is still the figure in the books. No newer survey was found for this article.',
      ],
    },
    {
      title: 'Names',
      text: [
        'To the Pemón the tepuis are the homes of the mawari, spirits who guard the land, and until lately they did not climb them. It was foreigners, and Yekuana hired from far away, who went up first.',
        'In 2009 President Hugo Chávez said that the falls were there long before Angel and should go by their own name, Kerepakupai Merú, usually translated as the fall of the deepest place. Elders in the Kamarata valley gave a filmmaker who worked with them another account. The great drop, they said, is Churún-Vená, for vená is a waterfall. Churún-Merú is the water below it, running over rocks.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Angel Falls](scene:Angel Falls) is an interpretation. A thread of water leaves a sandstone edge and a crosswind pulls the spray aside. At a drop of 6.5 m the water arrives in one piece. The real stream could not.',
        'Push the [crosswind](control:wind) to one side and lower the [flow rate](control:flow) for a day in March. For the real thing you would need a cliff more than a hundred times as high.',
      ],
    },
  ],
  technical: [
    {
      title: 'A hundred seconds in the wind',
      formula: 'drop-speed',
      text: [
        'A drop 3 mm across falls at about 7.9 m/s once the air has hold of it. It needs 807 / 7.9 = 102 seconds for the first drop alone. In that time a breeze of 3 m/s, which hardly moves a flag, carries it 3 × 102 = 306 m to one side. A half-millimeter drop falls at about 2 m/s and takes nearly seven minutes. It could land two streets away, if there were streets.',
      ],
    },
    {
      title: 'How far off was a mile?',
      text: [
        'A mile is 5,280 ft and the survey gave 3,212. Angel had guessed 5,280 / 3,212 = 1.64 times too much, from the seat of an airplane, in a canyon, with nothing on the cliff to compare it with. Hennepin did worse at [Niagara](niagara), standing still.',
      ],
    },
  ],
  diagram: 'falling',
  scenes: ['Angel Falls'],
  see: ['falling', 'tugela', 'kaieteur', 'gocta', 'measuring', 'spray'],
  sources: [
    { title: 'Canaima National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/canaima-national-park/' },
    { title: 'World Heritage List record 701, Canaima National Park (open data)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D701&limit=1' },
    { title: 'Tepuis and quartzite karst of Gran Sabana', publisher: 'IUGS Geological Heritage Sites', url: 'https://iugs-geoheritage.org/geoheritage_sites/tepuis-and-quartzite-karst-of-gran-sabana/' },
    { title: 'Venezuela’s flat-topped mountains', publisher: 'NASA Earth Observatory', url: 'https://science.nasa.gov/earth/earth-observatory/venezuelas-flat-topped-mountains-148520/' },
    { title: 'K. Angel, Why the World\'s Tallest Waterfall is Named Angel Falls', publisher: 'Terrae Incognitae (Society for the History of Discoveries)', url: 'https://jimmieangel.org/wp-content/uploads/2024/07/WHY-THE-WORLDS-TALLEST-WATERFALL-IS-NAMED-ANGEL-FALLS.pdf' },
    { title: 'Aviator’s Angel flight', publisher: 'HistoryNet', url: 'https://historynet.com/aviators-angel-flight/' },
    { title: 'J. M. González, The first expedition to Angel Falls: history and feat', publisher: 'Meer', url: 'https://www.meer.com/en/81030-the-first-expedition-to-angel-falls-history-and-feat' },
    { title: 'The forgotten expedition, May 1949', publisher: 'ruthrobertson.org', url: 'https://www.ruthrobertson.org/the-forgotten-expedition-1' },
    { title: 'How Ruth Robertson\'s expedition to the world\'s tallest waterfall succeeded', publisher: 'Houston Public Media', url: 'https://www.houstonpublicmedia.org/articles/shows/houston-matters/2023/10/12/466520/how-ruth-robertsons-expedition-to-the-worlds-tallest-waterfall-succeeded-when-many-men-failed/' },
    { title: 'El Salto del Ángel se llama ahora \'Kerekupai-merú\', por orden de Chávez', publisher: 'El Tiempo (Bogotá)', url: 'https://www.eltiempo.com/archivo/documento/CMS-6809547' },
    { title: 'Cuándo conviene viajar al Salto Ángel', publisher: 'Diario Río Negro', url: 'https://www.rionegro.com.ar/voy-turismo/cuando-conviene-viajar-al-salto-angel-la-mejor-epoca-para-ver-la-cascada-mas-alta-del-mundo-en-su-maximo-esplendor-4537337/' },
  ],
}

const kaieteur: Fall = {
  id: 'kaieteur',
  title: 'Kaieteur Falls',
  subject: 'falls',
  summary: 'A whole river off a sandstone plateau in one drop of 226 m.',
  place: 'Kaieteur National Park, Guyana',
  region: 'south-america',
  at: [5.175, -59.48],
  river: 'Potaro River',
  height: [226, 251],
  drop: 226,
  width: feet(369),
  notes: { height: 'The sheer drop, then with the sloping cataracts below it', width: 'At the edge, in flood, July 1870. The river 180 m upstream was 402 ft wide.' },
  kind: 'Plunge',
  rock: 'Roraima sandstone and conglomerate',
  names: 'Kayik Tuwak, “Old Man Falls” (Patamuna)',
  text: [
    {
      title: 'A river in one step',
      text: [
        'The Potaro slides across a flat shelf of rock, comes to the edge and goes over whole. It drops 226 m clear, tumbles down a slope of boulders and runs for about 32 km through a gorge before it leaves the highlands.',
        'Falls that are much higher carry a stream, and falls that carry much more water are low. It is hard to find another that has both the river and the height. How much river is another matter. No gauge record was found for this article. Many pages give 663 m³/s as the average. The park commission calls that an estimated maximum.',
        'The rains decide what you see. At the airstrip beside the falls May is the wettest month, with 728 mm on average. October is the driest and has 124.',
      ],
    },
    {
      title: 'Old sandstone',
      text: [
        'The lip is sandstone and conglomerate, a rock of cemented pebbles, from the Roraima formation, about 1.8 billion years old. It is the same formation that builds the table mountain of [Angel Falls](angel). Here it ends in a scarp, and the river has cut its gorge back into it from the lowland side. No source used here gives a rate or a date for that.',
        'Behind the water the rock is hollowed out into a great cave. The falls hang over it like a curtain in a doorway.',
      ],
    },
    {
      title: 'Down at dusk',
      text: [
        'Three kinds of swift use the hollow [behind the fall](behind-the-fall): the white-collared, the white-tipped and the white-chinned. The last is rare across the world and has a colony of several thousand here. In the late afternoon they gather from every side and wheel over the river in one mass. Then they drop.',
        'Charles Barrington Brown watched them do it in July 1870. A cloud of birds fell past the edge with half-closed wings for about a hundred feet, turned at a right angle and shot through the mist into the cave. Each bird moved so fast that it looked like a short black line drawn on the sky. It went on until dark.',
      ],
    },
    {
      title: 'A forest made of spray',
      text: [
        'The mist keeps a strip of cloud forest alive along the rim, far lower than such forest usually grows. Orchids, ferns and mosses crowd it. On the bare rock beside it a red sundew, Drosera kaieteurensis, catches insects in cracks that hold hardly any soil.',
        'The plant you cannot miss is a bromeliad taller than a person, Brocchinia micrantha, which stores rain at the base of its leaves. The golden rocket frog lives its whole life in it. The male guards a plant with good pools and calls from it. When the eggs hatch he takes the tadpoles on his back and carries them to a pool that suits them. Females choose males with longer calls, and those turn out to be the better fathers.',
        'The falls are also a wall. Fish cannot climb them, so those upstream have gone their own way. One survey found 28 kinds above the falls, and at least four live nowhere else.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'This is Patamuna country, and the fall is sacred to the Patamuna. In their language it is Kayik Tuwak, “Old Man Falls”. A former chief of Chenapau, the village on the river above, has written that “Kaieteur” is not a name they know.',
        'Brown, a geologist surveying the colony, came to the brink on 24 April 1870. His guide had told him the evening before that the fall was as high as the trees. In Georgetown many people doubted him. The Dutch had kept a post at the river’s mouth and had never mentioned such a thing. The governor sent him back with barometers.',
        'One night that July his Amerindian companions told him, through an interpreter, how it got its name. An old man had become a trouble to his relatives, who were tired of picking the chiggers from his toes. They put him in a bark canoe with his belongings and let the river take him. The canoe can be seen below as a pointed rock, and his box as a square one. Another story, printed by the National Trust, has a chief paddle over of his own will to save his people.',
      ],
    },
    {
      title: 'A park that shrank and grew',
      text: [
        'The colony made a park here in 1929. The commission that runs it today calls it the oldest protected area in the Amazon region. It covered about 116 square km. Later the land was cut to 19.4, little more than the falls and their view, so that people could dig for gold and diamonds in the rest. One account puts that in the early 1960s, another in 1973. In 1999 the park grew to 627. Chenapau has asked since for a real say in how it is run.',
        'Most visitors come by small plane, stay an hour or two and fly out. More than 8,000 a year do. The other way in is a walk of three or four days.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Kaieteur Falls](scene:Kaieteur Falls) is an interpretation: one broad tongue of amber water from a forested shelf. The canyon behind it is far smaller than the real one, and there is no cave.',
        'Turn the [flow rate](control:flow) down for October and up for May. Then open [Aviary](app:birds) and send a flock across toward evening. It will not dive behind the water.',
      ],
    },
  ],
  technical: [
    {
      title: 'What Brown’s figures give',
      formula: 'discharge',
      text: [
        'Brown printed a width of 402 ft and a greatest depth of 20.2 ft, taken 200 yards above the edge in flood, and a speed of 4.09 miles an hour just above it. In meters that is 122.5, 6.16 and 1.83 m/s. If the river were a box as deep as its deepest point, it would carry 122.5 × 6.16 × 1.83 = 1,380 m³/s.',
        'A river bed is rounded, and two thirds of the box is a fairer guess: 920 m³/s. That is a flood in the wettest part of a wet year, guessed from one line across the river and one speed. Even so it makes 663 m³/s look like a high flow and not an average.',
      ],
    },
    {
      title: 'Barometers',
      text: [
        'His party read barometers at the foot and the lip at the same moments, on signal, five times. Air pressure falls by about 1 mm of mercury for every 12 m of height here, so the whole drop is worth only some 19 mm. An error of half a millimeter would be worth 6 m. He printed 741 ft, which is 226 m. The figures in use today are within a meter of it.',
      ],
    },
  ],
  diagram: 'falling',
  scenes: ['Kaieteur Falls'],
  see: ['angel', 'behind-the-fall', 'falling', 'measuring', 'spray', 'iguazu'],
  sources: [
    { title: 'Kaieteur National Park', publisher: 'Protected Areas Commission, Guyana', url: 'https://www.pac.gov.gy/kaieteur-national-park/' },
    { title: 'C. L. Kelloff, The use of biodiversity data in developing Kaieteur National Park', publisher: 'Centre for the Study of Biological Diversity, University of Guyana', url: 'https://naturalhistory.si.edu/sites/default/files/media/file/kelloffcontribs1accessible.pdf' },
    { title: 'P. J. R. Kok and M. Kalamandeen, Introduction to the taxonomy of the amphibians of Kaieteur National Park (2008)', publisher: 'Abc Taxa, Royal Belgian Institute of Natural Sciences', url: 'https://biblio.naturalsciences.be/rbins-publications/abc-txa/abc-taxa-05/abc-taxa-5_high-res_part2.pdf' },
    { title: 'Kaieteur Falls', publisher: 'National Trust of Guyana', url: 'https://ntg.gov.gy/monument/kaieteur-falls/' },
    { title: 'C. Barrington Brown, Canoe and Camp Life in British Guiana, 2nd ed. (1877)', publisher: 'Edward Stanford, London (scan at the Internet Archive)', url: 'https://archive.org/details/india.history.resource.84945' },
    { title: 'Canaima National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/canaima-national-park/' },
    { title: 'Tony Melville (former Toshao of Chenapau), letter on the park board', publisher: 'Stabroek News', url: 'https://www.stabroeknews.com/2016/11/20/opinion/chenapau-village-members-sit-kaieteur-national-park-board/' },
    { title: 'As a father of tadpoles', publisher: 'Defector', url: 'https://defector.com/as-a-father-of-tadpoles' },
    { title: 'Female golden rocket frogs know a good father when they hear him', publisher: 'Mongabay', url: 'https://news.mongabay.com/2019/12/female-golden-rocket-frogs-know-a-good-father-when-they-hear-him/' },
    { title: 'Kaieteur Falls', publisher: 'Guyana Tourism Authority', url: 'https://guyanatourism.com/kaieteur-falls/' },
  ],
}

const guaira: Fall = {
  id: 'guaira',
  title: 'Guaíra Falls',
  subject: 'falls',
  summary: 'Once called the greatest falls on Earth for their water, drowned by the lake of Itaipu in two weeks of 1982.',
  place: 'Paraná, Brazil, and Canindeyú, Paraguay',
  region: 'south-america',
  at: [-24.073, -54.284],
  river: 'Paraná River',
  height: [17, 52],
  notes: { height: 'The river’s whole descent over 5.5 km. It was 52 m at low water and about 17 in a great flood, before the falls were drowned in 1982.' },
  kind: 'Drowned falls',
  rock: 'Basalt',
  names: 'Sete Quedas (Portuguese), Saltos del Guairá (Spanish)',
  text: [
    {
      title: 'What was there',
      text: [
        'Above the falls the Paraná was nearly 4 km wide and in no hurry. Then the plain ended, and the whole river went into a slot in the [basalt](basalt-columns) less than 100 m across. It got there by 18 or 19 cataracts, most of them higher than 30 m, in seven groups. That gave the Portuguese name, “seven falls”.',
        'They were often called the greatest falls on Earth by volume of water. That leaves out rapids such as [Inga](inga) on the Congo. The river averaged about 8,400 m³/s where the dam now stands, 6,500 in the dry months, and Guinness credits the falls with 50,000 in a flood.',
        'Ruy Díaz de Guzmán wrote in 1612 that the noise could be heard eight leagues off and the mist seen from six. Later books improved on him. In one, whole settlements downstream went deaf.',
      ],
    },
    {
      title: 'Falls that shrank in a flood',
      text: [
        'More water made them smaller. The slot below could not carry a flood away, so the river backed up in it. Engineers who surveyed the falls about 1960 found that in the greatest floods the water rose 2.6 m above the falls and 37.4 m below them. Two thirds of the height was gone, under the river itself. The dam only finished the job.',
      ],
    },
    {
      title: 'A place to speak with the gods',
      text: [
        'To the Avá-Guarani the falls were sacred. Here their shamans could reach the levels of the world where the divine beings live. The place downriver where the dam was built was sacred to them as well. The lake covered both, and most of the land they still lived on.',
        'In 2025 the Brazilian state and Itaipu asked their pardon in a public document that says all this. The company has agreed to buy 3,000 hectares for them. The land they claim is 24,000.',
      ],
    },
    {
      title: 'The last year',
      text: [
        'In 1966 Brazil and Paraguay set aside a long quarrel over the land at the falls and agreed to study the river’s power together. The engineer Otávio Marcondes Ferraz, who had built the first big station at [Paulo Afonso](paulo-afonso), had drawn a plan that kept the falls running. A treaty in 1973 chose the dam at Itaipu instead.',
        'People came in crowds to see the falls before they went. On 17 January 1982 a footbridge gave way and 32 visitors died. In July some 40,000 gathered for three days at a quarup, an Indigenous ceremony of mourning, held for the falls. In September the poet Carlos Drummond de Andrade printed a farewell in the Jornal do Brasil.',
        'The gates of Itaipu shut on 13 October 1982. With the Paraná in flood the lake filled in 14 days. Boats took 36,450 animals off the shrinking islands. The water reached the falls only in the last two days, and people from the town stood on the bank and watched. By 27 October there was a lake.',
      ],
    },
    {
      title: 'Afterwards',
      text: [
        'The town of Guaíra lost its falls, and much of its income went with them. A national park made for them in 1961 had already been abolished by decree. The rock is still down there, about where the maps used to put the noise.',
      ],
    },
  ],
  technical: [
    {
      title: 'The drop that was drowned twice',
      text: [
        'At low water the river stood 219 m above the sea at Guaíra and 167 m below the falls. That is a descent of 219 − 167 = 52 m. In the greatest flood the upper level rose to 221.6 and the lower to 204.4, and 17.2 m were left. The loss is 34.8 / 52 = 67 percent.',
        'The slot did it. Four kilometers of river had to pass a gap forty times narrower, so the water below could only get deeper and faster. The simulator’s pool is wide and never does this.',
      ],
    },
    {
      title: 'What the lake was worth',
      formula: 'power',
      text: [
        'Falling 52 m, 8,440 m³/s delivers 1,000 × 9.81 × 8,440 × 52 = 4.3 GW. The dam gathers the drop of the falls and of some 170 km of river below them into one step of 118.4 m, and the same water is worth 1,000 × 9.81 × 8,440 × 118.4 = 9.8 GW. That was the argument for it.',
      ],
    },
  ],
  see: ['celilo', 'hydropower', 'iguazu', 'churchill', 'paulo-afonso'],
  sources: [
    { title: 'Death by water: the rise and fall of Los Saltos (E. H. Niland, 2017)', publisher: 'University of Strathclyde repository (journal article)', url: 'https://strathprints.strath.ac.uk/61767/1/Niland_EH_2017_Death_by_water_the_rise_and_fall_of_Los_Saltos.pdf' },
    { title: 'G. Guidicini and A. Bartorelli, De Sete Quedas a Itaipu', publisher: 'Confea, Brazil', url: 'https://www.confea.org.br/midias/uploads-imce/MIOLO_SeteQuedasItaipu%20-%20COMPRIMIDO.pdf' },
    { title: 'Pedido de desculpas do Estado brasileiro ao povo Avá-Guarani (2025)', publisher: 'Brazilian state and Itaipu Binacional', url: 'https://www.itaipu.gov.br/wp-content/uploads/2025/10/pedido-de-desculpas-do-estado-brasileiro-ao-povo-ava-guarani.pdf' },
    { title: 'Itaipu’s 50-year legacy in Brazil', publisher: 'Brasil de Fato', url: 'https://www.brasildefato.com.br/2025/02/05/one-of-the-world-s-largest-hydroelectric-plants-itaipu-s-50-year-legacy-in-brazil/' },
    { title: 'Em 27 de outubro de 1982 o Lago de Itaipu chegava ao limite', publisher: 'Prefeitura Municipal de Guaíra', url: 'https://www.guaira.pr.gov.br/noticias/noticiaAntiga/4158' },
    { title: 'Guaíra dos seus olhos, 40 anos sem as 7 Quedas', publisher: 'Prefeitura Municipal de Guaíra', url: 'https://www.guaira.pr.gov.br/noticias/noticia/1149' },
    { title: 'Nossa história', publisher: 'Itaipu Binacional', url: 'https://www.itaipu.gov.br/institucional/sobre-itaipu/nossa-historia' },
    { title: 'Greatest waterfall, submerged by a reservoir', publisher: 'Guinness World Records', url: 'https://www.guinnessworldrecords.com/world-records/66593-greatest-waterfall-submerged' },
    { title: 'Cidade paranaense de Guaíra será compensada pela construção de Itaipu', publisher: 'Agência Senado', url: 'https://www12.senado.leg.br/noticias/materias/2019/03/20/cidade-paranaense-de-guaira-sera-compensada-pela-construcao-de-itaipu' },
  ],
}

const gocta: Fall = {
  id: 'gocta',
  title: 'Gocta',
  subject: 'falls',
  summary: 'A 771 m fall in Peru that its neighbors had always known and the rest of the world met in 2006.',
  place: 'Bongará, Amazonas, Peru',
  region: 'south-america',
  at: [-6.022, -77.886],
  river: 'Shique, Upa and Zuta streams',
  height: 771,
  drop: 540,
  notes: { height: 'Two drops together, 231 and 540 m', drop: 'The lower fall' },
  kind: 'Tiered, two drops',
  names: 'La Chorrera, “the spout”. Gocta is said to copy the call of the yellow-tailed woolly monkey.',
  text: [
    {
      title: 'Two drops',
      text: [
        'The upper fall is 231 m and the lower is 540 m, one above the other on a wall that the village of Cocachimba looks straight at. From below they seem to join. December to April brings the most water, and May to November the best paths.',
      ],
    },
    {
      title: 'Known all along',
      text: [
        'In 2005 a German economist, Stefan Ziemendorff, was in the valley to work on drains and spent a day off looking for ruins. In the distance he saw a waterfall that was on no map. (One official account puts this in 2002.) The next March he came back with instruments and told the press that he had found the third highest in the world.',
        'Some 200 people lived under it. They had watched it swell in the rains every year since the village was founded in the 1950s. Nobody had thought it worth mentioning, and nobody had thought it was unusual. Its place in the lists depends on who is [measuring](measuring), so no rank is given here.',
        'The first road reached Cocachimba the year after the announcement, and electric light the year after that.',
      ],
    },
    {
      title: 'The mermaid',
      text: [
        'They had not been to look, either. A man of the village told a reporter in 2010 that his grandparents used to warn children off: go there and you will be enchanted, and you will stay. A certain Gregorio had been seen at the pool with a fair-haired mermaid. When his wife came upon them, the mermaid took him by the hand and pulled him under, and he was not seen again.',
        'It took the safe return of several dozen tourists, he said, before people stopped being afraid.',
      ],
    },
    {
      title: 'What makes the water',
      text: [
        'Above the cliff, between 2,500 and 3,000 m, lies the jalca, a wet grassland on thick peat. It soaks up rain and fog and lets the water go slowly, so the falls still run when it has not rained. The farming community of San Pablo holds a large part of it, and in 2019 asked the environment ministry to recognize 2,604 hectares as a reserve. A survey with satellite pictures and soil cores found that nearly half of the peat that feeds Gocta lies inside.',
      ],
    },
    {
      title: 'Two rare neighbors',
      text: [
        'The yellow-tailed woolly monkey lives in cloud forest in this corner of Peru and nowhere else. Science lost sight of it for nearly fifty years. In 1974 an expedition found one being kept as a pet in a village. It is now on a Peruvian coin.',
        'The marvelous spatuletail is a hummingbird with only four tail feathers. In the male the outer two are long wires with a shining disc at each end, bigger than the bird’s own head. He has muscles to steer them with, and waves them at the female. About 110 kinds of birds and 41 of orchids have been listed around the falls.',
      ],
    },
  ],
  diagram: 'falling',
  see: ['yumbilla', 'measuring', 'angel', 'seasons'],
  sources: [
    { title: 'Inventario de Recursos Turísticos: Catarata de Gocta', publisher: 'MINCETUR (Peru\'s Ministry of Foreign Trade and Tourism)', url: 'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2191' },
    { title: 'Let\'s go to Gocta, one of the highest waterfalls in the world!', publisher: 'PromPerú (peru.travel)', url: 'https://www.peru.travel/stories/lets-go-to-gocta-one-of-the-highest-waterfalls-in-the-world' },
    { title: 'A secret waterfall (World of Wonders, 2011)', publisher: 'Slate', url: 'https://slate.com/life/2011/02/a-secret-waterfall.html' },
    { title: 'Un esfuerzo conjunto para conservar el agua de Gocta', publisher: 'Actualidad Ambiental (SPDA, Peru)', url: 'https://www.actualidadambiental.pe/conservacion-catarata-gocta-amazonas/' },
    { title: 'Área de conservación privada comunal San Pablo - Catarata Gocta', publisher: 'SINIA, Peru’s environment ministry', url: 'https://sinia.minam.gob.pe/documentos/area-conservacion-privada-comunal-san-pablo-catarata-gocta-provincia' },
    { title: 'Who’s that monkey on Peru’s money?', publisher: 'Re:wild', url: 'https://www.rewild.org/blog/whos-that-yellow-tailed-woolly-monkey-on-perus-money' },
    { title: 'Marvelous Spatuletail', publisher: 'American Bird Conservancy', url: 'https://abcbirds.org/birds/marvelous-spatuletail/' },
  ],
}

const yumbilla: Fall = {
  id: 'yumbilla',
  title: 'Yumbilla',
  subject: 'falls',
  summary: 'Four falls hidden in cloud forest, 896 m in all, fed by a cave.',
  place: 'Cuispes, Amazonas, Peru',
  region: 'south-america',
  at: [-5.92, -77.901],
  river: 'A stream to the Utcubamba',
  height: 896,
  notes: { height: 'Peru’s mapping institute measured 895.4 m in 2007.' },
  kind: 'Tiered, four drops',
  names: 'Said in Cuispes to mean “heart in love”',
  text: [
    {
      title: 'Out of a cave',
      text: [
        'The stream begins in the dark. It runs out of a cave called San Francisco, 2,723 m up, and comes down in four separate falls through cloud forest.',
        'That is why photographs of the whole thing are rare. A cliff like the one at [Gocta](gocta), up the valley, shows itself at once. Here you see a piece at a time.',
      ],
    },
    {
      title: 'Finding all four',
      text: [
        'The usual walk from the village of Cuispes is 5 km, about two hours, past three smaller falls named Pabellón, Cristal and Medio Cerro. It ends at the foot of one of the four. Walkers mostly see the first and the last. The second has a path of its own. The third is hard to get at and hardly explored, and the fourth is best seen from open grassland across the way.',
        'Peru’s mapping institute measured the whole in 2007, a year after Gocta had made the news, and got 895.4 m. That is 124 m more than its famous neighbor. A study at once called it the third highest in the world, which is what Gocta had been called. Neither figure says how many steps you may count and still speak of one fall. See [measuring](measuring).',
      ],
    },
    {
      title: 'A village and its falls',
      text: [
        'Tree ferns, alders, bromeliads and orchids line the path. The Andean cock-of-the-rock lives here, and so does the marvelous spatuletail, the hummingbird described under [Gocta](gocta).',
        'People in Cuispes say that the name means “heart in love”. The district and a tourism association from the village keep up the trails and signs. In 2023 the town built a tree nursery, and 26 farming families signed agreements to look after the forest above them. The forest is what keeps the water coming.',
      ],
    },
  ],
  see: ['gocta', 'measuring', 'angel', 'seasons'],
  sources: [
    { title: 'Inventario de Recursos Turísticos: Catarata de Yumbilla', publisher: 'MINCETUR (Peru\'s Ministry of Foreign Trade and Tourism)', url: 'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=5882' },
    { title: 'Yumbilla: la madre de las cataratas', publisher: 'El Comercio (Lima)', url: 'https://elcomercio.pe/vamos/peru/yumbilla-madre-cataratas-380472-noticia/' },
    { title: 'La catarata de Yumbilla, en Perú, es la tercera más alta del mundo, según un estudio', publisher: 'Consumer (Eroski)', url: 'https://www.consumer.es/medio-ambiente/la-catarata-de-yumbilla-en-peru-es-la-tercera-mas-alta-del-mundo-segun-un-estudio.html' },
    { title: 'Environmental committees and their hard work in the Waterfall Valley', publisher: 'Sociedad Peruana de Derecho Ambiental', url: 'https://spda.org.pe/en/historia/environmental-committees-and-their-hard-work-in-the-waterfall-valley/' },
  ],
}

const pauloAfonso: Fall = {
  id: 'paulo-afonso',
  title: 'Paulo Afonso Falls',
  subject: 'falls',
  summary: 'Falls that lit the northeast of Brazil and now run only when the gates open.',
  place: 'Bahia and Alagoas, Brazil',
  region: 'south-america',
  at: [-9.389, -38.196],
  river: 'São Francisco River',
  height: [80, 81],
  notes: { height: 'All the drops together. A survey of the 1850s gave 261 ft 11 in, which is 79.8 m. Later sources give 80 and 81.' },
  kind: 'Cascades',
  rock: 'Granite and syenite',
  text: [
    {
      title: 'King of the rapids',
      text: [
        'The São Francisco crosses a dry country of cactus and thorn, and here it used to fall into a crack. Richard Burton, who came in November 1867 after months in a canoe, thought that [Niagara](niagara) was the monarch of cataracts and this the king of rapids. There was not one fall but a string of them, tangled and steep, and at the end the whole river was jammed into a gorge 260 feet deep. At its narrowest the gorge was 51 feet across.',
        'Burton told visitors to go first to the place called the Mother of the Rapids, where all the water came together, and to look down. What he saw, he wrote, did not seem to be water but a froth of milk.',
        'The emperor Pedro II had been there with his court in October 1859. The poet Castro Alves named a book after the falls and never saw them.',
      ],
    },
    {
      title: 'The thread mill',
      text: [
        'Delmiro Gouveia dealt in hides and had fled Pernambuco after a quarrel with its rulers. He settled at Pedra, a railway station and half a dozen huts, bought the bank of the river at the falls, and hung a power station on the wall of the gorge. It started in January 1913 with 1,100 kW, the first on the river. It lit the town and drove a mill that made sewing thread, the first in Brazil.',
        'He offered to send power to the city of Recife. The governor replied that a proposal so good for the state must hide some swindle.',
        'His thread sold as far off as Chile and Peru. A British company, Machine Cotton, tried to buy him out, and he refused. On 10 October 1917 he was shot on his own porch. Who ordered it was never cleared up. In 1929 the British firm got control of the mill. The next year it was taken apart and the machines were thrown into the São Francisco.',
      ],
    },
    {
      title: 'From mill to grid',
      text: [
        'In 1948 the federal government set up a company to harness the whole river here. Its engineer, Otávio Marcondes Ferraz, put the turbines more than 80 m underground beside the falls. The station began work in 1955. Some 20,000 people had come to a nearly empty place to look for work on it, and a city grew up around the site. Four more stations followed.',
      ],
    },
    {
      title: 'By permission',
      text: [
        'The water now goes through the turbines, and the rock is dry. The falls show themselves only when the company has more water than it can use and opens the gates. After more than 12 dry years that happened in the first months of 2022. Visitors came to see it. On 2 May the gates were shut again, and it was over.',
      ],
    },
  ],
  technical: [
    {
      title: 'How little he needed',
      formula: 'power',
      text: [
        'Water falling 80 m gives up 1,000 × 9.81 × 80 = 785 kJ for each cubic meter. Gouveia’s 1,100 kW took 1,100 / 785 = 1.4 m³/s, or about 1.6 with the losses of machines of that day. The river did not notice. The first federal station, of 180 MW, needs 180,000 / 785 = 230 m³/s before losses.',
      ],
    },
  ],
  see: ['hydropower', 'marmore', 'churchill', 'guaira'],
  sources: [
    { title: 'Cachoeira de Paulo Afonso volta a ficar visível', publisher: 'Secretaria de Turismo do Estado da Bahia', url: 'https://www.ba.gov.br/turismo/noticia/2024-07/3057/cachoeira-de-paulo-afonso-volta-ficar-visivel-e-aquece-turismo-na-regiao-do' },
    { title: 'Chesf fecha comportas da usina de Paulo Afonso (2 May 2022)', publisher: 'Correio (Salvador)', url: 'https://www.correio24horas.com.br/bahia/chesf-fecha-comportas-da-usina-de-paulo-afonso-e-encerra-vertimento-de-cachoeiras-0522' },
    { title: 'R. F. Burton, Explorations of the Highlands of the Brazil, vol. 2 (1869)', publisher: 'Tinsley Brothers, London (text of the Brown University copy)', url: 'https://ondoc.logand.com/d/6969/txt' },
    { title: 'Trecho encachoeirado do São Francisco (1947)', publisher: 'IBGE (Brazil\'s statistics and geography institute), Revista Brasileira de Geografia', url: 'https://rbg.ibge.gov.br/index.php/rbg/article/download/3989/3269' },
    { title: 'Paulo Afonso (Coleção de Monografias 362)', publisher: 'IBGE (Brazil\'s statistics and geography institute), Biblioteca', url: 'https://biblioteca.ibge.gov.br/visualizacao/periodicos/113/col_mono_n362_pauloafonso.pdf' },
    { title: 'GOUVEIA, Delmiro', publisher: 'CPDOC, Fundação Getulio Vargas', url: 'https://cpdoc.fgv.br/sites/default/files/verbetes/primeira-republica/GOUVEIA,%20Delmiro.pdf' },
    { title: 'O caminho da Axia Energia nas águas do Rio São Francisco', publisher: 'Memória da Eletricidade', url: 'https://www.memoriadaeletricidade.com.br/blog/143067/o-caminho-da-eletrobras-chesf-nas-aguas-do-rio-sao-francisco' },
    { title: 'On the history of the lower São Francisco', publisher: 'Zenodo (journal article)', url: 'https://zenodo.org/records/2542140' },
  ],
}

export const southAmerica: readonly Fall[] = [iguazu, angel, kaieteur, guaira, gocta, yumbilla, pauloAfonso]
