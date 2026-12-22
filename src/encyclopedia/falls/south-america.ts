import type { Fall } from '../entry'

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
  notes: { height: 'About 72 m at the central horseshoe, up to about 80 m elsewhere.', width: 'Along the whole line, islands included' },
  kind: 'Many falls off the edge of a lava plateau',
  rock: 'Basalt over desert sandstone',
  names: 'Iguaçu in Portuguese. I-guassu, “big water” in Tupi-Guarani',
  text: [
    {
      title: 'Many falls',
      text: [
        'Shortly before it joins the Paraná, the Iguazú spreads out and drops off the edge of a lava plateau. The count of falls runs from about 150 to 300 and changes with the water. Most guides say 275. About 800 m of the line is in Brazil and the rest is in Argentina.',
        'The narrow gorge in the middle is the Devil’s Throat. The river has cut it back over about the last 20,000 years.',
      ],
    },
    {
      title: 'Lava on a desert',
      text: [
        'The rock is [basalt](basalt-columns) that welled up and buried a desert in the age of the dinosaurs. Beds of sandstone lie between the flows.',
      ],
    },
    {
      title: 'Flood and drought',
      text: [
        'The mean flow is about 1,500 m³/s, and 500 to 6,500 is common through the year. In June 2014 more than 40,000 m³/s came down. Later accounts put the peak at 46,000 to 47,000. Every walkway on the Argentine side was closed.',
        'In April 2020 a drought left most of the falls with no water. Dams upstream in Brazil now shape the flow from day to day. They close at weekends, and the falls often run low at the start of the week.',
      ],
    },
    {
      title: 'Swifts and the forest',
      text: [
        'Great dusky swifts are the emblem of the Argentine park. Flocks gather in the evening and [roost behind the falling water](swifts). The Atlantic forest around the falls shelters jaguar, ocelot and river otters.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The name comes from the Tupi-Guarani for “big water”. The first European known to have reached the falls was Álvar Núñez Cabeza de Vaca, on his march overland in 1541.',
        'Both banks are national parks and World Heritage sites. Argentina made its park in 1934 and Brazil in 1939. On nights near full moon a train and a footbridge take visitors out to the Devil’s Throat.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Iguazú Falls](scene:Iguazú Falls) is an interpretation. The river folds around a pocket of rising spray, and macaws cross the near bank. It shows one bend of the falls, not the whole line.',
      ],
    },
  ],
  diagram: 'channel',
  scenes: ['Iguazú Falls'],
  see: ['swifts', 'discharge', 'guaira', 'victoria', 'basalt-columns', 'moonbow'],
  sources: [
    { title: 'Iguazú National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/iguazu-national-park/' },
    { title: 'World Heritage List record 303, Iguazú National Park (open data)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D303&limit=1' },
    { title: 'World Heritage List record 355, Iguaçu National Park (open data)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D355&limit=1' },
    { title: 'Iguaçu National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/iguacu-national-park/' },
    { title: 'Iguazú Falls', publisher: 'Visit Argentina (national tourism office)', url: 'https://www.argentina.travel/en/activities/iguazu-falls' },
    { title: 'Vazão das Cataratas do Iguaçu chega a 13 milhões de litros por segundo (October 2026)', publisher: 'Agência Brasil', url: 'https://agenciabrasil.ebc.com.br/radioagencia-nacional/meio-ambiente/audio/2026-10/vazao-das-cataratas-do-iguacu-chega-13-milhoes-de-litros-por-segundo' },
    { title: 'Vazão histórica das Cataratas do Iguaçu em 2023', publisher: 'Cataratas do Iguaçu, visitor concession of the Brazilian park', url: 'https://cataratasdoiguacu.com.br/blog/vazao-historica-das-cataratas-do-iguacu-em-2023/' },
    { title: 'Un evento extraordinario (9 June 2014)', publisher: 'Administración de Parques Nacionales, Argentina', url: 'https://www.argentina.gob.ar/noticias/un-evento-extraordinario' },
    { title: 'Impactos generados por la sequía 2019-2023 en la región del Litoral argentino', publisher: 'Instituto Nacional del Agua, Argentina', url: 'https://repositorio.ina.gob.ar/server/api/core/bitstreams/3b6f2596-d765-4cde-9005-adbc45d779d3/content' },
    { title: 'World Heritage Outlook: Iguaçu National Park (2020)', publisher: 'IUCN', url: 'https://worldheritageoutlook.iucn.org/node/1016/pdf?year=2020' },
    { title: 'Parque Nacional Iguazú: ficha del área protegida', publisher: 'Administración de Parques Nacionales, Argentina', url: 'https://www.argentina.gob.ar/parquesnacionales/nea/parque-nacional-iguazu/ficha-del-area-protegida' },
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
  notes: { height: 'Surveyed in 1949, lower cascades included', drop: 'The first drop' },
  kind: 'Plunge',
  rock: 'Roraima sandstone',
  names: 'Kerepakupai Merú (Pemón)',
  text: [
    {
      title: 'The drop',
      text: [
        'The stream leaves the flat top of Auyán-tepui and drops 807 m in one go. Cascades below bring the total to 979 m. The figures come from one survey, made in 1949 by an expedition led by the photojournalist Ruth Robertson. No newer one was found for this article.',
        'Over such a height the stream does not stay whole. It breaks into drops, and [air holds the drops back](falling).',
      ],
    },
    {
      title: 'A house of sandstone',
      text: [
        'The mountain is sandstone laid down about 1.8 billion years ago. The sheet once covered the whole region. Movements of the crust cracked it, erosion widened the cracks, and flat-topped blocks were left standing. The Pemón word tepui means “house”.',
        'Poor, wet soil on top grows plants found nowhere else, among them pitcher plants and sundews that feed on insects.',
      ],
    },
    {
      title: 'Season',
      text: [
        'The rains run from about May to November. From December to March or April the flow drops a great deal, and the fall can break up.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'The Pemón name is Kerepakupai Merú, the fall to the deepest place. The English name is for Jimmie Angel, an American pilot who saw it on a flight on 18 November 1933. In October 1937 he landed on the summit. The plane stuck in soft ground and his party had to walk out. The aircraft stayed there until 1970.',
        'In December 2009 President Hugo Chávez said the Pemón name should be used. Both are still in use.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Angel Falls](scene:Angel Falls) is an interpretation. A thread of water leaves a sandstone edge and a crosswind pulls the spray aside. At a drop of 6.5 m the water arrives in one piece. The real stream could not.',
      ],
    },
  ],
  diagram: 'falling',
  scenes: ['Angel Falls'],
  see: ['falling', 'tugela', 'kaieteur', 'gocta', 'measuring', 'names'],
  sources: [
    { title: 'Canaima National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/canaima-national-park/' },
    { title: 'World Heritage List record 701, Canaima National Park (open data)', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D701&limit=1' },
    { title: 'K. Angel, Why the World\'s Tallest Waterfall is Named Angel Falls', publisher: 'Terrae Incognitae (Society for the History of Discoveries)', url: 'https://jimmieangel.org/wp-content/uploads/2024/07/WHY-THE-WORLDS-TALLEST-WATERFALL-IS-NAMED-ANGEL-FALLS.pdf' },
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
  width: 123,
  notes: { height: 'The sheer drop, then with the sloping cataracts below it', width: 'The river just above the brink, in flood, July 1870' },
  kind: 'Plunge',
  rock: 'Roraima sandstone and conglomerate',
  names: 'Kayik Tuwak, “Old Man Falls” (Patamuna)',
  text: [
    {
      title: 'A river in one step',
      text: [
        'The whole river goes over at once. It drops 226 m clear and then runs about 32 km through a gorge before it leaves the highlands.',
        'No gauge record was found for this article. Many pages give 663 m³/s as the average. The park commission calls it an estimated maximum.',
      ],
    },
    {
      title: 'Old sandstone',
      text: [
        'The lip is sandstone and conglomerate, a rock of cemented pebbles, from the Roraima formation, about 1.8 billion years old. It is the same formation that builds the table mountain of [Angel Falls](angel).',
      ],
    },
    {
      title: 'Frogs and swifts',
      text: [
        'The golden rocket frog lives here and nowhere outside Guyana. It spends its life in the water held between the leaves of giant bromeliads. Both parents look after the young.',
        'Three kinds of [swift](swifts) use the hollow behind the fall. At dusk they wheel over the river and go in to roost. Ferns and other plants of the [spray zone](spray-zone) grow near the splash.',
      ],
    },
    {
      title: 'Names and people',
      text: [
        'In Patamuna the fall is Kayik Tuwak, “Old Man Falls”. A former village chief has said that “Kaieteur” is not a name he knows. The geologist Charles Barrington Brown came to the brink on 24 April 1870. His Amerindian companions told him of an old man set adrift in a canoe above the fall. Another story, told as legend, has a chief paddle over to save his people.',
        'The park dates from 1929. In 1973 it was cut to 19 square km to make way for mining. In 1999 it was enlarged to 627.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Kaieteur Falls](scene:Kaieteur Falls) is an interpretation: one broad tongue of amber water from a forested shelf. The canyon behind it is far smaller than the real one.',
      ],
    },
  ],
  diagram: 'falling',
  scenes: ['Kaieteur Falls'],
  see: ['swifts', 'spray-zone', 'angel', 'falling', 'names', 'measuring'],
  sources: [
    { title: 'Kaieteur National Park', publisher: 'Protected Areas Commission, Guyana', url: 'https://www.pac.gov.gy/kaieteur-national-park/' },
    { title: 'C. L. Kelloff, The use of biodiversity data in developing Kaieteur National Park', publisher: 'Centre for the Study of Biological Diversity, University of Guyana', url: 'https://naturalhistory.si.edu/sites/default/files/media/file/kelloffcontribs1accessible.pdf' },
    { title: 'Kaieteur Falls', publisher: 'National Trust of Guyana', url: 'https://ntg.gov.gy/monument/kaieteur-falls/' },
    { title: 'C. Barrington Brown, Canoe and Camp Life in British Guiana, 2nd ed. (1877)', publisher: 'Edward Stanford, London (scan at the Internet Archive)', url: 'https://archive.org/details/india.history.resource.84945' },
    { title: 'Canaima National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/canaima-national-park/' },
    { title: 'Tony Melville (former Toshao of Chenapau), letter on the park board', publisher: 'Stabroek News', url: 'https://www.stabroeknews.com/2016/11/20/opinion/chenapau-village-members-sit-kaieteur-national-park-board/' },
    { title: 'Pettitt and others, vocal repertoire of the golden rocket frog (abstract)', publisher: 'Europe PMC (peer-reviewed journal abstract)', url: 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=EXT_ID:22712952&resultType=core&format=json' },
    { title: 'Anomaloglossus beebei, Amphibian Species of the World', publisher: 'American Museum of Natural History', url: 'https://amphibiansoftheworld.amnh.org/Amphibia/Anura/Dendrobatoidea/Aromobatidae/Anomaloglossinae/Anomaloglossus/Anomaloglossus-beebei' },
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
  kind: 'Drowned falls',
  names: 'Sete Quedas (Portuguese), Saltos del Guairá (Spanish)',
  text: [
    {
      title: 'What was there',
      text: [
        'The Paraná came down 18 or 19 drops in seven groups, which gave the Portuguese name, “seven falls”. They were often called the greatest falls on Earth by volume of water. That leaves out rapids such as [Inga](inga) on the Congo. This article gives no height or flow, because no two good sources for them were found.',
      ],
    },
    {
      title: 'The last year',
      text: [
        'In 1966 Brazil and Paraguay set aside a long quarrel over the land at the falls and agreed to study the river’s power together. A treaty in 1973 approved the dam. People came in crowds to see the falls before they went. On 17 January 1982 a footbridge gave way and 32 visitors died.',
        'The gates of Itaipu shut on 13 October 1982. The lake was meant to take 90 days to fill. With the river in flood it took 14. By 27 October the falls were gone.',
      ],
    },
    {
      title: 'Afterwards',
      text: [
        'The town of Guaíra lost its falls, and much of its income went with them. A national park made for them in 1961 was closed before the water came.',
      ],
    },
  ],
  see: ['celilo', 'hydropower', 'treaty', 'iguazu', 'churchill'],
  sources: [
    { title: 'Death by water: the rise and fall of Los Saltos (E. H. Niland, 2017)', publisher: 'University of Strathclyde repository (journal article)', url: 'https://strathprints.strath.ac.uk/61767/1/Niland_EH_2017_Death_by_water_the_rise_and_fall_of_Los_Saltos.pdf' },
    { title: 'Em 27 de outubro de 1982 o Lago de Itaipu chegava ao limite', publisher: 'Prefeitura Municipal de Guaíra', url: 'https://www.guaira.pr.gov.br/noticias/noticiaAntiga/4158' },
    { title: 'Guaíra dos seus olhos, 40 anos sem as 7 Quedas', publisher: 'Prefeitura Municipal de Guaíra', url: 'https://www.guaira.pr.gov.br/noticias/noticia/1149' },
    { title: 'Prefeitura Municipal de Guaíra, notícia 4003', publisher: 'Prefeitura Municipal de Guaíra', url: 'https://www.guaira.pr.gov.br/noticias/noticia/4003' },
    { title: 'Nossa história', publisher: 'Itaipu Binacional', url: 'https://www.itaipu.gov.br/institucional/sobre-itaipu/nossa-historia' },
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
  notes: { drop: 'The lower fall' },
  kind: 'Tiered, two drops',
  names: 'Said to copy the call of the yellow-tailed woolly monkey',
  text: [
    {
      title: 'Two drops',
      text: [
        'The upper fall is 231 m and the lower is 540 m. The water comes from high grassland between 2,500 and 3,000 m. It is at its best in the rains, December to April.',
      ],
    },
    {
      title: 'Known all along',
      text: [
        'The villagers of Cocachimba lived in sight of it and had a name for it. Stefan Ziemendorff, a German who had first seen it in 2002 or 2005 (accounts differ), came back to measure it and announced it in March 2006 as one of the highest in the world. Its place in such lists depends on who is [measuring](measuring), so no rank is given here.',
        'A local legend puts a fair-haired mermaid in the pool. She drew a man of the village away. The story kept people at a distance.',
      ],
    },
  ],
  see: ['yumbilla', 'measuring', 'angel', 'names'],
  sources: [
    { title: 'Inventario de Recursos Turísticos: Catarata de Gocta', publisher: 'MINCETUR (Peru\'s Ministry of Foreign Trade and Tourism)', url: 'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=2191' },
    { title: 'Let\'s go to Gocta, one of the highest waterfalls in the world!', publisher: 'PromPerú (peru.travel)', url: 'https://www.peru.travel/stories/lets-go-to-gocta-one-of-the-highest-waterfalls-in-the-world' },
    { title: 'A secret waterfall (World of Wonders, 2011)', publisher: 'Slate', url: 'https://slate.com/life/2011/02/a-secret-waterfall.html' },
  ],
}

const yumbilla: Fall = {
  id: 'yumbilla',
  title: 'Yumbilla',
  subject: 'falls',
  summary: 'Four falls hidden in cloud forest, 896 m in all.',
  place: 'Cuispes, Amazonas, Peru',
  region: 'south-america',
  at: [-5.92, -77.901],
  river: 'A stream to the Utcubamba',
  height: 896,
  notes: { height: 'Peru’s mapping institute measured 895.4 m in 2007.' },
  kind: 'Tiered, four drops',
  text: [
    {
      title: 'Hard to see whole',
      text: [
        'The water comes down in four separate falls through cloud forest. Walkers from the village of Cuispes usually visit the first and the last. The second has a path of its own, and the third is almost unexplored.',
        'Peru’s mapping institute measured it in 2007. The path passes orchids and bromeliads, and with luck an Andean cock-of-the-rock.',
      ],
    },
    {
      title: 'A village and its falls',
      text: [
        'The regional government, the district and a tourism association from the village keep up the trails and signs. People in Cuispes say that the name means “heart in love”.',
      ],
    },
  ],
  see: ['gocta', 'measuring', 'angel'],
  sources: [
    { title: 'Inventario de Recursos Turísticos: Catarata de Yumbilla', publisher: 'MINCETUR (Peru\'s Ministry of Foreign Trade and Tourism)', url: 'https://consultasenlinea.mincetur.gob.pe/fichaInventario/index.aspx?cod_Ficha=5882' },
    { title: 'Yumbilla: la madre de las cataratas', publisher: 'El Comercio (Lima)', url: 'https://elcomercio.pe/vamos/peru/yumbilla-madre-cataratas-380472-noticia/' },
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
  notes: { height: 'A set of cascades. Sources give 80 and 81 m.' },
  kind: 'Cascades',
  text: [
    {
      title: 'From mill to grid',
      text: [
        'In January 1913 Delmiro Gouveia started a plant of 1,100 kW at the falls to run his thread mill and light the town of Pedra. In 1948 the federal government set up a company to harness the whole river here. Its first big station began work in 1955 and doubled the power of the northeast.',
      ],
    },
    {
      title: 'By permission',
      text: [
        'The water now goes through the turbines. The falls show themselves only when the company opens the gates. In January 2022 they ran again after 12 dry years.',
      ],
    },
  ],
  see: ['hydropower', 'treaty', 'marmore', 'churchill'],
  sources: [
    { title: 'Cachoeira de Paulo Afonso volta a ficar visível', publisher: 'Secretaria de Turismo do Estado da Bahia', url: 'https://www.ba.gov.br/turismo/noticia/2024-07/3057/cachoeira-de-paulo-afonso-volta-ficar-visivel-e-aquece-turismo-na-regiao-do' },
    { title: 'Revista Brasileira de Geografia, artigo 3989', publisher: 'IBGE (Brazil\'s statistics and geography institute), Revista Brasileira de Geografia', url: 'https://rbg.ibge.gov.br/index.php/rbg/article/download/3989/3269' },
    { title: 'GOUVEIA, Delmiro', publisher: 'CPDOC, Fundação Getulio Vargas', url: 'https://cpdoc.fgv.br/sites/default/files/verbetes/primeira-republica/GOUVEIA,%20Delmiro.pdf' },
    { title: 'O caminho da Axia Energia nas águas do Rio São Francisco', publisher: 'Memória da Eletricidade', url: 'https://www.memoriadaeletricidade.com.br/blog/143067/o-caminho-da-eletrobras-chesf-nas-aguas-do-rio-sao-francisco' },
    { title: 'Paulo Afonso: histórico municipal', publisher: 'IBGE (Brazil\'s statistics and geography institute), Biblioteca', url: 'https://servicodados.ibge.gov.br/api/v1/biblioteca?aspas=3&codmun=292400' },
  ],
}

export const southAmerica: readonly Fall[] = [iguazu, angel, kaieteur, guaira, gocta, yumbilla, pauloAfonso]
