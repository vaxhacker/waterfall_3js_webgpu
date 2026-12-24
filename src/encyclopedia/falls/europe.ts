import { feet, type Fall } from '../entry'

const skogafoss: Fall = {
  id: 'skogafoss',
  title: 'Skógafoss',
  subject: 'falls',
  summary: 'A straight curtain over an old sea cliff, with a legend of gold behind it.',
  place: 'Skógar, South Iceland',
  region: 'europe',
  at: [63.532, -19.511],
  river: 'Skógá',
  height: [60, 62],
  width: [15, 30],
  notes: { height: 'The Environment Agency gives 60 m, the regional tourist board and the geopark 62.', width: 'Iceland’s Environment Agency gives 25 m on one page and 15 m in its management plan. A waterfall database gives over 100 ft.' },
  kind: 'Curtain',
  rock: 'Basalt and palagonite tuff',
  names: 'Translated as “the forest waterfall”',
  text: [
    {
      title: 'Off the old coast',
      text: [
        'This cliff was once the shore. At the end of the ice age the flat land in front of it lay under the sea, and waves worked at the foot of the Eyjafjöll hills. Then the sea drew back. The edge stayed where it was, and the river still drops 60 m off it.',
        'The hills are basalt and palagonite tuff. The plain is far younger. East of the river lies Skógasandur, a sheet of sand brought down by glacier rivers and above all by floods from under the ice. It was probably laid between the years 600 and 900.',
      ],
    },
    {
      title: 'More than twenty above it',
      text: [
        'The Skógá rises on Fimmvörðuháls, the pass between the Eyjafjallajökull and Mýrdalsjökull glaciers. The pass reaches 1,132 m and used to lie under ice. Springs feed the river as well as rain. On the way down it goes over more than 20 falls by the management plan’s count, over 30 by the geopark’s. The topmost looks like Skógafoss and has the same name.',
        'A path climbs beside the fall, follows the river up and crosses the pass to Þórsmörk, about 24 km in all. In March 2010 a crack 300 m long opened up there. Lava ran into a gorge and made a fall of its own, up to 50 m high. Two new cones, Magni and Móði, mark the place. The pass went quiet on 13 April. The next day the summit of Eyjafjallajökull erupted instead, and went on until 23 May.',
      ],
    },
    {
      title: 'Spray, wind and ice',
      text: [
        'The spray never stops. In winter it freezes in front of the fall, and ice breaks from the walls of the gorge. The district is known for mild weather and for violent storms. In a gale some of the lighter falls along these hills are blown back up into the air.',
        'On 14 February 2020 the river all but stopped. People who knew it suspected a dam of slush somewhere upstream, which could give way at any moment. Police and rescue teams moved the visitors back. The weather was too bad for anyone to go up and look.',
        'On sunny days the spray often carries a [bow](spray-bow). The old sea cliff faces south, so toward midday the sun stands behind you as you look at the water. That is what a bow needs.',
      ],
    },
    {
      title: 'Fulmars and a small forest',
      text: [
        'Fulmars nest on the cliffs on both sides. They are protected now, and on the European red list. In Mýrdalur, the next district east, people lived on them: in 1900 they took 28,000 chicks. The down kept the smell of the bird’s stomach oil. One cure was to leave it for years in a cave.',
        'Oystercatchers nest along the river below, golden plovers on the heath above. Salmon and trout run up from the sea. The forest in the name is harder to find. The only wood in the district stands at Skógar, and it is neither large nor tall. Pupils of the old school planted part of it.',
      ],
    },
    {
      title: 'The chest behind the fall',
      text: [
        'Þrasi Þórólfsson settled at Skógar. The medieval Book of Settlements makes him a sorcerer, and his neighbor Loðmundur another. When the glacier river between them flooded, each of the two sent it over onto the other’s land, until they agreed on a course. The museum at Skógar takes the story for the memory of an eruption under Mýrdalsjökull, soon after the first people came.',
        'Jón Árnason’s folk tales of the 1860s add the gold. Þrasi hid a chest of it under the fall. Around 1600 three men went after it and turned back, because their farmhouse seemed to be on fire. It was not. They tried again and got a hook through the ring on the side of the chest. Only the ring came away.',
        'A ring said to be that one hung on the church door at Skógar until the church was given up in 1890, and then at Eyvindarhólar until 1961. It is now in the museum, and in the museum’s logo.',
      ],
    },
    {
      title: 'Half a million pairs of feet',
      text: [
        'About 147,000 foreign visitors came in 2008 and 555,000 in 2015. The grass in front of the fall turned to mud and had to be fenced off to recover. In 2018 the heath above it went onto the agency’s red list of damaged land. A new path has taken it off again. The car park and the campsite are to move farther away.',
        'The fall and a strip of river some 7 km long have been a protected natural monument since 1987. The river has moved since then and left the area that was drawn for it. The plan is to move the line.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Skógafoss](scene:Skógafoss) is an interpretation, 6.5 m high, or about a ninth of the real drop. It keeps the dense, even curtain, the green cliff and the low sun behind you. It leaves out the plain, the steps and the crowd.',
        'The scene opens with the [sun](control:elevation) 20 degrees up. Raise it and the bow sinks toward the pool. [Spray rainbow](control:bowGain) sets how strong it is. For the lava fall on the pass, open [Caldera](app:caldera).',
      ],
    },
  ],
  technical: [
    {
      title: 'Where to stand for the bow',
      text: [
        'The top of a bow stands 42 degrees up, less the height of the sun. With the sun at 20 degrees that leaves 22. To see it level with a lip 60 m up, stand 60 / tan 22° = 149 m back. At half that distance it crosses the water about 30 m up.',
      ],
    },
    {
      title: 'When noon is too high',
      text: [
        'The fall lies at 63.5° north. The noon sun there climbs from 90 − 63.5 − 23.4 = 3 degrees at midwinter to 50 at midsummer. Seen from flat ground, a bow needs less than 42. By this sum noon is too high from early May to about 9 August. In those months come in the morning or the evening.',
      ],
    },
  ],
  diagram: 'bow',
  scenes: ['Skógafoss'],
  see: ['seljalandsfoss', 'spray-bow', 'gullfoss', 'dettifoss'],
  sources: [
    { title: 'Stjórnunar- og verndaráætlun Skógafoss 2019–2028', publisher: 'Environment Agency of Iceland', url: 'https://ust.is/library/Skrar/Stj%c3%b3rnunar-%20og%20verndar%c3%a1%c3%a6tlun-Sk%c3%b3gafoss.pdf' },
    { title: 'About the area (Skógafoss)', publisher: 'Environment Agency of Iceland', url: 'https://ust.is/english/visiting-iceland/protected-areas/south/skogafoss/about-the-area/' },
    { title: 'Auglýsing um náttúruvætti, Stjórnartíðindi B nr. 477/1987', publisher: 'Ministry of Education (Iceland), official gazette', url: 'https://www.ust.is/library/Skrar/Einstaklingar/Fridlyst-svaedi/Auglysingar/skogafoss_477_1987.pdf' },
    { title: 'Skogafoss Waterfall in South Iceland (geosite)', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.katlageopark.com/geosites/geology-culture/skogafoss/' },
    { title: 'Best Waterfalls to Visit in Katla UNESCO Global Geopark', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.katlageopark.com/blog/best-waterfalls-to-visit-in-katla-unesco-global-geopark/' },
    { title: 'The 2010 eruption of Eyjafjallajökull (Fimmvörðuháls sign)', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.katlageopark.com/geosites/eyjafjallajoekull-viewpoint-history-walk/myndaskilti-2/' },
    { title: 'Þrasi\'s Ring', publisher: 'Skógar Museum (Skógasafn)', url: 'https://www.skogasafn.is/skogar-museum/artifacts/%C3%BErasis-ring' },
    { title: 'Möguleg krapastífla í Skógá – hætta á flóði (14 February 2020)', publisher: 'Government of Iceland (Ísland.is)', url: 'https://island.is/frett/moguleg-krapastifla-i-skoga-haetta-a-flodi' },
    { title: 'Arctic Fulmar', publisher: 'Matarauður Íslands (Icelandic food heritage project)', url: 'https://mataraudur.is/en/material/arctic-fulmar/' },
    { title: 'Waterfalls of the South Coast', publisher: 'Visit South Iceland', url: 'https://www.south.is/en/travel-info/newsblog/explore-the-waterfalls-of-the-south-coast-of-iceland' },
    { title: 'Your Guide to Iceland\'s Waterfalls', publisher: 'Visit Iceland', url: 'https://www.visiticeland.com/article/iceland-waterfalls/' },
    { title: 'Skógafoss, Iceland', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Skogafoss-14730' },
  ],
}

const dettifoss: Fall = {
  id: 'dettifoss',
  title: 'Dettifoss',
  subject: 'falls',
  summary: 'Gray glacier water in a canyon cut by three great floods.',
  place: 'Vatnajökull National Park, Northeast Iceland',
  region: 'europe',
  at: [65.815, -16.384],
  river: 'Jökulsá á Fjöllum',
  height: [44, 45],
  width: 100,
  flow: 200,
  notes: { height: 'Sources give 44 and 45 m.', flow: 'The usual figure. About 100 in winter and 400 in August. It reached about 700 on 31 August 2021.' },
  kind: 'Curtain',
  rock: 'Layers of basalt lava',
  text: [
    {
      title: 'A river of meltwater',
      text: [
        'The Jökulsá á Fjöllum starts at the Vatnajökull ice cap and carries so much ground-up rock that it runs gray. In winter only springs feed it. By mid-August it runs four times as strong. Selfoss stands just upstream and Hafragilsfoss just below.',
      ],
    },
    {
      title: 'Three floods',
      text: [
        'The canyon is 25 to 28 km long, about 100 m deep in many places and nearly 120 at the deepest. Dating of rock terraces above the river shows that most of the work was done in three bursts, about 9,000, 5,000 and 2,000 years ago. Volcanoes under the ice melted it and let the water go all at once. One late flood peaked at 700,000 m³/s or more. Each drove the falls upstream by as much as 2 km.',
        'Between floods the fall still [moves](retreat). The park puts it at about half a meter a year. You can feel the rock shake beside it.',
      ],
    },
    {
      title: 'The most powerful?',
      text: [
        'The park calls Dettifoss the most powerful waterfall in Europe. That means flow and height together. It does not carry the most water. The [Rhine Falls](rhine) carry far more, over a lower drop, and the two come out close. The technical notes work it through.',
      ],
    },
    {
      title: 'Left alone',
      text: [
        'The river has never been dammed. The lava here leaks too much to hold a reservoir. The poet Einar Benediktsson wanted the fall harnessed, and Þorsteinn Erlingsson answered him with a poem against it. In August 2019 the catchment above the planned dams, and the main channel below them, were closed to power schemes.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Dettifoss](scene:Dettifoss) is an interpretation of the flood from the side: gray water, black rock and spray blowing back upstream.',
      ],
    },
  ],
  technical: [
    {
      title: 'Dettifoss against the Rhine',
      formula: 'power',
      text: [
        'Dettifoss: 1,000 × 9.81 × 200 m³/s × 45 m = 88 MW. Rhine Falls: 1,000 × 9.81 × 366 m³/s × 23 m = 83 MW. The lead is small and changes with the season. In February, when Dettifoss falls to about 100 m³/s, the Rhine is ahead.',
      ],
    },
  ],
  diagram: 'retreat',
  scenes: ['Dettifoss'],
  see: ['retreat', 'rhine', 'hydropower', 'gullfoss', 'dry-falls'],
  sources: [
    { title: 'Dettifoss - Vatnajökull National Park', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/jokulsargljufur/dettifoss' },
    { title: 'Vatnasvið Jökulsár á Fjöllum fyrsta svæðið sem friðlýst er gegn orkuvinnslu', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/frettir/vatnasvid-jokulsar-a-fjollum-fyrsta-sv%C3%A6%C3%B0did-sem-fridlyst' },
    { title: 'Dettifoss and a row of waterfalls', publisher: 'Environment Agency of Iceland', url: 'https://ust.is/english/visiting-iceland/protected-areas/north-east/dettifoss-and-a-row-of-waterfalls/' },
    { title: 'Dettifoss', publisher: 'Store norske leksikon', url: 'https://snl.no/Dettifoss' },
    { title: 'Dettifoss Waterfall', publisher: 'Visit North Iceland', url: 'https://www.northiceland.is/en/place/dettifoss-waterfall' },
    { title: 'The Diamond Circle in North Iceland', publisher: 'Visit Iceland', url: 'https://www.visiticeland.com/article/diamond-circle/' },
    { title: 'Er Dettifoss vatnsmesti foss Evrópu?', publisher: 'University of Iceland Science Web (Vísindavefurinn)', url: 'https://www.visindavefur.is/svar.php?id=4198' },
    { title: 'Jökulsá á Fjöllum sem hitamælir (Einar Sveinbjörnsson, meteorologist)', publisher: 'Heimildin (formerly Kjarninn)', url: 'https://heimildin.is/ybw43/jokulsa-a-fjollum-sem-hitamaelir/' },
    { title: 'Deeply incised canyon created by just three flash floods', publisher: 'GFZ German Research Centre for Geosciences', url: 'https://www.gfz.de/en/press/news/details/deeply-incised-canyon-created-by-just-three-flash-floods' },
    { title: 'Floods created home of Europe\'s biggest waterfall, study shows', publisher: 'University of Edinburgh release via ScienceDaily', url: 'https://www.sciencedaily.com/releases/2015/02/150209161429.htm' },
    { title: 'Great Holocene floods along Jökulsá á Fjöllum, north Iceland (Waitt, 2002)', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/publications/great-holocene-floods-along-jokulsa-a-fjollum-north-iceland' },
    { title: 'Imaggeo on Mondays: The most powerful waterfall in Europe', publisher: 'European Geosciences Union', url: 'https://blogs.egu.eu/geolog/2014/07/14/imaggeo-on-mondays-the-most-powerful-waterfall-in-europe/' },
    { title: 'Jökulsárgljúfur', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/jokulsargljufur' },
  ],
}

const seljalandsfoss: Fall = {
  id: 'seljalandsfoss',
  title: 'Seljalandsfoss',
  subject: 'falls',
  summary: 'A narrow fall you can walk behind.',
  place: 'Seljaland, South Iceland',
  region: 'europe',
  at: [63.616, -19.993],
  river: 'Seljalandsá',
  height: [60, 65],
  width: 11,
  notes: { height: 'About 60 m on the signs, 62 or 65 m elsewhere', width: 'An average, from one database' },
  kind: 'Plunge',
  rock: 'Lava over palagonite tuff and breccia',
  text: [
    {
      title: 'Behind the water',
      text: [
        'A layer of lava caps the cliff over beds of tuff and breccia. The cliff is undercut, which leaves a hollow [behind the fall](behind-the-fall). A path goes in on one side and out on the other. It is wet, and in winter it may be closed when ice hangs over it.',
      ],
    },
    {
      title: 'Far from the sea',
      text: [
        'Waves cut this cliff at the end of the last ice age, when the sea stood much higher. The sea has since drawn back several kilometers. [Skógafoss](skogafoss), farther east, drops off the same old coast.',
        'The pool has a name of its own, Kerið, the Tub. Sea trout and sea char can be seen in it.',
      ],
    },
    {
      title: 'The hidden neighbor',
      text: [
        'A few minutes’ walk away is Gljúfrabúi, a 40 m fall in a cleft behind a rock called Franskanef. The geopark records that people held the rock and the cliffs around it to be homes of the huldufólk, the hidden people.',
      ],
    },
    {
      title: 'Falling rock',
      text: [
        'Cliffs like this shed stone. On 2 September 2017 police closed the path after rocks of 100 kg or more came down nearby. In May 2023, after rock had come down again, the council approved repairs to the paths.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Seljalandsfoss](scene:Seljalandsfoss) is an interpretation. The sheet stands clear of the rock and low sun reaches into the hollow behind it.',
      ],
    },
  ],
  scenes: ['Seljalandsfoss'],
  see: ['behind-the-fall', 'skogafoss', 'freezing', 'latourell'],
  sources: [
    { title: 'Seljalandsfoss waterfall', publisher: 'Visit South Iceland', url: 'https://www.south.is/en/place/seljalandsfoss-waterfall' },
    { title: 'Interesting places in Katla Geopark and Vestmannaeyjar', publisher: 'Visit South Iceland', url: 'https://www.south.is/en/destinations/towns-regions/katla-geopark-vestmannaeyjar/interesting-places' },
    { title: 'Seljalandsfoss and Gljúfrabúi', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.katlageopark.com/geosites/mainly-geology/seljalandsfoss-gljufrabui/' },
    { title: 'Katla UNESCO Global Geopark map and guide (PDF)', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.south.is/static/files/Kortogfl/2023-25/katla-geopark_2025-597x480mm_web.pdf' },
    { title: 'Your Guide to Iceland\'s Waterfalls', publisher: 'Visit Iceland', url: 'https://www.visiticeland.com/article/iceland-waterfalls/' },
    { title: 'Seljalandsfoss, Iceland', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Seljalandsfoss-19104' },
    { title: 'Gönguleiðin á bak við Seljalandsfoss lokuð vegna grjóthruns', publisher: 'DFS.is (Dagskráin, South Iceland newspaper)', url: 'https://www.dfs.is/frettir/gonguleidin-a-bak-vid-seljalandsfoss-lokud-vegna-grjothruns/' },
    { title: 'Sveitarstjórn - 314. fundur - 11.05.2023', publisher: 'Rangárþing eystra (municipality)', url: 'https://www.hvolsvollur.is/is/stjornsysla/stjornsysla/fundargerdir/sveitarstjorn/314' },
  ],
}

const gullfoss: Fall = {
  id: 'gullfoss',
  title: 'Gullfoss',
  subject: 'falls',
  summary: 'Two great steps on the Hvítá. A plan to harness them was fought for years, and lapsed.',
  place: 'Árnessýsla, South Iceland',
  region: 'europe',
  at: [64.326, -20.121],
  river: 'Hvítá',
  height: 32,
  drop: [20, 21],
  flow: 109,
  notes: { drop: 'The lower step. The upper is about 11 m.', flow: 'About 130 in summer. Floods have reached about 2,000.' },
  kind: 'Tiered, two main steps',
  rock: 'Basalt lava with beds of sediment between',
  names: '“Golden falls”',
  text: [
    {
      title: 'Two steps into a crack',
      text: [
        'The Hvítá, the White River, brings meltwater from the Langjökull and Hofsjökull ice caps. At Gullfoss it goes down one step of about 11 m and another of about 20, and disappears into a canyon 70 m deep.',
        'Hard lava makes the lips. Between the lavas lie beds of sediment nearly 10 m thick, and those give way first.',
      ],
    },
    {
      title: 'Who cut the canyon?',
      text: [
        'The river has probably run in this area for about 10,000 years, moving west until it cut the present canyon. How much it cut by itself, and how much was done by glacier floods, is still argued over.',
      ],
    },
    {
      title: 'Sigríður of Brattholt',
      text: [
        'In 1907 an Englishman asked to buy the falls. The farmer at Brattholt, Tómas, refused, but he later leased them. His daughter Sigríður Tómasdóttir, who had guided visitors here and helped make the first path down, fought the lease in court. The judgment went against the family. Her lawyer, Sveinn Björnsson, later the first president of Iceland, recalled that she had threatened to throw herself into the falls if work began.',
        'In the end the rent stopped being paid and the lease lapsed. No dam was built. The state bought the falls in 1945 and made them a nature reserve in 1979. Her memorial stands beside them.',
      ],
    },
    {
      title: 'Why golden?',
      text: [
        'The name may come from the way the water can gleam like gold, or from the [bow](spray-bow) that often stands over it. Nobody is sure.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Gullfoss](scene:Gullfoss) is an interpretation. Lines of white water run slantwise across a shelf before the drop. The simulator has one main fall, so the two steps are only suggested.',
      ],
    },
  ],
  scenes: ['Gullfoss'],
  see: ['dettifoss', 'skogafoss', 'spray-bow', 'hydropower'],
  sources: [
    { title: 'Stjórnunar- og verndaráætlun Gullfoss 2016–2025', publisher: 'Environment Agency of Iceland', url: 'https://ust.is/library/Skrar/utgefid-efni/Verndaraaetlanir/LOKA%C3%9ATG%C3%81FA_Stj%C3%B3rnunar-%20og%20verndar%C3%A1%C3%A6tlun%20Gullfoss.pdf' },
    { title: 'About Gullfoss', publisher: 'Gullfosskaffi (visitor centre at the falls)', url: 'https://gullfoss.is/about-gullfoss/' },
    { title: 'Gullfoss: náttúra og jarðfræði', publisher: 'Environment Agency of Iceland', url: 'https://ust.is/nattura/natturuverndarsvaedi/fridlyst-svaedi/sudurland/gullfoss/nattura-og-jardfraedi/' },
    { title: 'Gullfoss waterfall', publisher: 'Visit South Iceland', url: 'https://www.south.is/en/place/gullfoss-waterfall' },
    { title: 'Af hverju heitir Gullfoss þessu nafni ef það er ekkert gull í honum?', publisher: 'University of Iceland Science Web (Vísindavefurinn)', url: 'https://www.visindavefur.is/svar.php?id=6268' },
    { title: 'Culture and history (Gullfoss)', publisher: 'Environment Agency of Iceland', url: 'https://umhverfisstofnun.is/english/visiting-iceland/protected-areas/south/gullfoss/culture-and-history/' },
    { title: 'Gullfoss', publisher: 'Environment Agency of Iceland', url: 'https://ust.is/english/visiting-iceland/protected-areas/south/gullfoss' },
  ],
}

const plitvice: Fall = {
  id: 'plitvice',
  title: 'Plitvice Lakes',
  subject: 'falls',
  summary: 'Sixteen lakes held back by dams of stone that the water is still building.',
  place: 'Plitvice Lakes National Park, Croatia',
  region: 'europe',
  at: [44.881, 15.616],
  river: 'Korana headwaters and the Plitvica stream',
  height: [78, 87],
  drop: 62,
  notes: { height: 'Veliki slap, the Great Waterfall. The park gives 87 m in all.', drop: 'To the first pool' },
  kind: 'Falls over travertine dams',
  rock: 'Travertine, also called tufa, on dolomite and limestone',
  text: [
    {
      title: 'Steps of lakes',
      text: [
        'Sixteen larger lakes and many small ones step down from 636 m to 503 m above the sea. Each spills into the next. The Great Waterfall comes from a separate stream, the Plitvica, and drops to the start of the Korana. It is the highest in Croatia. In hard winters the lakes and falls [freeze](freezing).',
      ],
    },
    {
      title: 'Dams that grow',
      text: [
        'The water is loaded with dissolved limestone. Where it splashes over an edge it lets some go, and moss, algae and bacteria hold the new stone in place. This is [travertine](travertine), and here it grows by around a centimeter a year. The barriers now growing are about 6,000 to 7,000 years old. Floods also break them. A study in 2021 found signs that at two of the lakes they have lately been wearing down.',
      ],
    },
    {
      title: 'A legend and a park',
      text: [
        'In a legend the park retells, a Black Queen answered prayers for rain and filled the lakes.',
        'Plitvice became Croatia’s first national park in 1949 and joined the World Heritage List in 1979.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Plitvice Lakes](scene:Plitvice Lakes) is an interpretation. Fine threads of water fall into a clear pool, and you can see pale terraces under the ripples. The chain of lakes is left out.',
      ],
    },
  ],
  scenes: ['Plitvice Lakes'],
  see: ['travertine', 'havasu', 'kuang-si', 'freezing'],
  sources: [
    { title: 'Plitvička jezera', publisher: 'Croatian Encyclopedia (Miroslav Krleža Institute of Lexicography)', url: 'https://www.enciklopedija.hr/clanak/plitvicka-jezera' },
    { title: 'Nacionalni park Plitvička jezera (Proleksis enciklopedija)', publisher: 'Croatian Encyclopedia (Miroslav Krleža Institute of Lexicography)', url: 'https://proleksis.lzmk.hr/41999/' },
    { title: 'Water dispersed into thousands of droplets', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/en/water-dispersed-into-thousands-of-droplets/' },
    { title: 'Amazing facts about Plitvice Lakes', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/en/amazing-facts-about-plitvice-lakes/' },
    { title: 'General information', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/en/about-the-park/general-information/' },
    { title: 'Age and growth of the tufa barriers', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/en/natural-and-cultural-heritage/natural-heritage/tufa/age-and-growth-of-the-tufa-barriers/' },
    { title: 'Hydrological System of the Plitvice Lakes: Trends and Changes in Water Levels, Inflows, and Losses (Radišić et al., 2021)', publisher: 'Hydrology (MDPI); University of Rijeka and Plitvice Lakes National Park authors', url: 'https://www.mdpi.com/2306-5338/8/4/174' },
    { title: 'Plitvice Lakes National Park (World Heritage open data)', publisher: 'UNESCO World Heritage Centre', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D98&limit=1' },
    { title: 'Plitvice Lakes National Park (World Heritage datasheet)', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/plitvice-lakes-national-park/' },
  ],
}

const rhine: Fall = {
  id: 'rhine',
  title: 'Rhine Falls',
  subject: 'falls',
  summary: 'Europe’s largest waterfall by the common reckoning: 150 m wide, 23 m high, and fullest in June.',
  place: 'Neuhausen am Rheinfall, Switzerland',
  region: 'europe',
  at: [47.677, 8.616],
  river: 'Rhine',
  height: 23,
  width: 150,
  flow: 366,
  notes: { flow: 'Federal gauge at Neuhausen, 1959 to 2020' },
  kind: 'Broad cascade',
  rock: 'Jurassic limestone',
  names: 'Rheinfall. Older records have Loufen, an old word for a fall',
  text: [
    {
      title: 'A river across an old one',
      text: [
        'In the ice ages the Rhine changed its bed more than once, and gravel filled the beds it left. The river now runs over hard limestone and meets one of those buried channels. It has washed the gravel out, and the edge of the limestone is the fall. The rocks standing in midstream are what is left of that edge. The fall itself is about 15,000 to 17,000 years old.',
      ],
    },
    {
      title: 'Snow sets the pace',
      text: [
        'The mean flow is 366 m³/s. February averages about 250 and June about 560, when the high snow melts. From 1959 to 2020 the gauge saw a peak of 1,173 in May 1999 and a daily low of 115 in February 1963. The whole pattern is drawn in [A year of water](diagram:year).',
      ],
    },
    {
      title: 'Work and argument',
      text: [
        'The falls stopped every boat between Lake Constance and Basel, so goods went around by road. Salmon came up as far as the falls until power stations lower down shut them out. Mills and iron forges used the water from the Middle Ages on. In 1888 the first aluminum smelter in Europe started here on [power](hydropower) from the falls.',
        'People have pushed back as well. A committee to protect the falls was formed in 1951. In May 2014 voters in Schaffhausen turned down a law that would have let more power plants onto the Rhine, 59 percent against. In 2022 the cantonal parliament changed the law after all, so a new plant at the falls is possible. Voters would have the last word.',
      ],
    },
    {
      title: 'Painters',
      text: [
        'The oldest known picture is a woodcut of 1544. Goethe spent 18 September 1797 here and watched the falls from several sides. J. M. W. Turner drew them in 1802.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Rhine Falls](scene:Rhine Falls) is an interpretation. The current parts around a narrow stack of rock and joins again below.',
      ],
    },
  ],
  diagram: 'year',
  scenes: ['Rhine Falls'],
  see: ['seasons', 'dettifoss', 'hydropower', 'discharge'],
  sources: [
    { title: 'Rheinfall', publisher: 'Historisches Lexikon der Schweiz', url: 'https://hls-dhs-dss.ch/de/articles/016145/' },
    { title: 'Rheinfall', publisher: 'Gemeinde Neuhausen am Rheinfall', url: 'https://neuhausen.ch/rheinfall' },
    { title: 'Abfluss Rhein - Neuhausen, Flurlingerbrücke 2288 (Jahrestabelle 2020)', publisher: 'Bundesamt für Umwelt (Swiss Federal Office for the Environment)', url: 'https://www.hydrodaten.admin.ch/documents/Jahrestabellen/2288Q_20.pdf' },
    { title: 'Der Rheinfall bei Neuhausen / Schaffhausen (Luftbilder der Schweiz)', publisher: 'PHBern / University of Zurich', url: 'https://lds.geo.uzh.ch/dam/jcr:6fa3b082-7fd4-4ff0-ac68-620a2d5667b0/01_Rheinfall_PreviewQuality.pdf' },
    { title: 'Bleibt der Rheinfall ein Rheinfall?', publisher: 'gwf Wasser|Abwasser (water industry journal)', url: 'https://gwf-wasser.de/sonstiges/bleibt-der-rheinfall-ein-rheinfall/' },
    { title: 'Leitfaden Landschaft Rheinfall', publisher: 'Kanton Schaffhausen', url: 'https://sh.ch/CMS/get/file/f4ee5d3e-a33b-4845-b481-c9ce61a4daa1' },
    { title: 'Schweizerische Metallurgische Gesellschaft', publisher: 'Historisches Lexikon der Schweiz', url: 'https://hls-dhs-dss.ch/de/articles/043004/2011-10-27/' },
    { title: 'Schaffhausen: Der Rheinfall soll weiter sprudeln', publisher: 'SRF (Swiss public broadcaster)', url: 'https://www.srf.ch/news/schweiz/abstimmungen-sh-schaffhausen-der-rheinfall-soll-weiter-sprudeln' },
    { title: 'Die Rückkehr des Lachses in der Schweiz – Potential und Perspektiven (expert report, 2016)', publisher: 'Fischwerk for the Bundesamt für Umwelt', url: 'https://www.bafu.admin.ch/dam/en/sd-web/pcdBvk2GtgKN/rueckkehr-lachs.pdf' },
    { title: 'Tagebücher 1797, September (3. Reise in die Schweiz)', publisher: 'J. W. von Goethe\'s diary, Zeno.org edition', url: 'http://www.zeno.org/Literatur/M/Goethe,+Johann+Wolfgang/Tageb%C3%BCcher/1797/September+(3.+Reise+in+die+Schweiz)' },
    { title: 'J.M.W. Turner, \'Schaffhausen: Looking across the Rhinefall to Laufen Castle\' 1802', publisher: 'Tate', url: 'https://www.tate.org.uk/art/research-publications/jmw-turner/joseph-mallord-william-turner-schaffhausen-looking-across-the-rhinefall-to-laufen-castle-r1148451' },
  ],
}

const gavarnie: Fall = {
  id: 'gavarnie',
  title: 'Grande Cascade de Gavarnie',
  subject: 'falls',
  summary: 'The highest fall in mainland France, fed through the mountain from a lake in Spain.',
  place: 'Gavarnie, Hautes-Pyrénées, France',
  region: 'europe',
  at: [42.693, -0.004],
  river: 'Gave de Pau',
  height: [422, 423],
  drop: [280, 422],
  notes: { height: 'Sources give 422 and 423 m.', drop: 'The geological survey sees one jet of 422 m. A database counts two steps, the longer of 280.' },
  kind: 'One long drop, or two',
  rock: 'Limestone in great thrust sheets',
  text: [
    {
      title: 'In the wall of the cirque',
      text: [
        'Glaciers carved the cirque, a bowl of cliffs at the head of the valley. The fall hangs on its wall. In the height of the thaw many others run beside it.',
        'Much of its water starts at the Lac Glacé, the “frozen lake”, on the Spanish side. It sinks underground there and comes out at the top of the fall.',
      ],
    },
    {
      title: 'A sea floor on end',
      text: [
        'The limestone was laid down under the sea, then piled up in sheets as Iberia pushed into Europe. Victor Hugo came in 1843 and called the place the colosseum of nature. Since 1997 the massif has been a World Heritage site that France and Spain share.',
      ],
    },
  ],
  see: ['hanging-valley', 'krimml', 'measuring', 'staubbach'],
  sources: [
    { title: 'Vallée de Luz-Gavarnie', publisher: 'Parc national des Pyrénées', url: 'https://pyrenees-parcnational.fr/votre-visite/decouvrir-le-parc-national/les-vallees-du-parc-national/vallee-de-luz-gavarnie' },
    { title: 'Gavarnie (Inventaire général du patrimoine culturel)', publisher: 'Région Occitanie, Patrimoines', url: 'https://patrimoines.laregion.fr/actualites/gavarnie' },
    { title: 'World Heritage datasheet: Pyrénées - Mont Perdu', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/pyrenees-mont-perdu/' },
    { title: 'UNESCO open data, World Heritage List record 773: Pyrénées - Mont Perdu', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D773&limit=1' },
    { title: 'Notice de la carte géologique à 1/50 000: Gavarnie (1082N)', publisher: 'BRGM, French geological survey', url: 'http://ficheinfoterre.brgm.fr/Notices/1082N.pdf' },
    { title: 'Gavarnie, Grande Cascade de, France', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Gavarnie-Grande-Cascade-de-56' },
  ],
}

const krimml: Fall = {
  id: 'krimml',
  title: 'Krimml Waterfalls',
  subject: 'falls',
  summary: 'Three steps of glacier water in the Austrian Alps, 380 m in all.',
  place: 'Krimml, Salzburg, Austria',
  region: 'europe',
  at: [47.198, 12.171],
  river: 'Krimmler Ache',
  height: 380,
  drop: 140,
  notes: { drop: 'The upper and lower steps are about 140 m each.' },
  kind: 'Tiered, three steps',
  text: [
    {
      title: 'Three steps',
      text: [
        'The Krimmler Ache leaves its high valley in steps of about 140, 100 and 140 m. It runs strongest in late June and July. A path of about 4 km has climbed beside it for more than a century.',
      ],
    },
    {
      title: 'Breathing the spray',
      text: [
        'A trial published in 2012 took 54 children with allergic asthma to a three-week camp at Krimml. Half of them spent an hour a day in the [spray](spray). Symptoms eased in both halves. Only the spray group improved on every measure of the lungs, and only that group still showed the benefit two months later. It is one small study by one team.',
      ],
    },
  ],
  see: ['spray', 'hanging-valley', 'gavarnie', 'staubbach'],
  sources: [
    { title: 'Krimml Waterfalls', publisher: 'Nationalpark Hohe Tauern', url: 'https://hohetauern.at/en/?catid=44&id=874&view=article' },
    { title: 'Die Krimmler Wasserfälle', publisher: 'Österreichischer Alpenverein, Sektion Warnsdorf/Krimml', url: 'https://www.wasserfaelle-krimml.at/staunen/die-krimmler-wasserfaelle' },
    { title: 'Krimmler Wasserfälle (AEIOU, Austrian encyclopedia)', publisher: 'Austria-Forum, AEIOU', url: 'https://austria-forum.org/af/AEIOU/Krimmler_Wasserf%C3%A4lle' },
    { title: 'ISRCTN04002573: Effects of waterfall aerosol on paediatric allergic asthma', publisher: 'ISRCTN registry', url: 'https://www.isrctn.com/ISRCTN04002573' },
    { title: 'Effects of ionized waterfall aerosol on pediatric allergic asthma (Gaisberger et al., J Asthma 2012; abstract)', publisher: 'Journal of Asthma, abstract served by Europe PMC', url: 'https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=DOI:10.3109/02770903.2012.705408&resultType=core&format=json' },
  ],
}

const highForce: Fall = {
  id: 'high-force',
  title: 'High Force',
  subject: 'falls',
  summary: 'The River Tees over the hard edge of the Whin Sill.',
  place: 'Upper Teesdale, County Durham, England',
  region: 'europe',
  at: [54.65, -2.188],
  river: 'River Tees',
  height: feet(70),
  kind: 'Plunge',
  rock: 'Dolerite of the Whin Sill over sandstone and limestone',
  names: 'From foss, Old Norse for waterfall',
  text: [
    {
      title: 'Molten rock, sideways',
      text: [
        'About 330 million years ago this was a warm shallow sea near the equator. Its ooze became limestone, and sand from a river delta lay down on top. Some 35 million years later molten rock at over 1,000 °C pushed up from below, found no way out and spread sideways between the beds. It set as a flat sheet of dolerite, up to 70 m thick in Teesdale. Quarrymen called hard dark rock whin and a flat layer a sill, so this one is the Whin Sill.',
        'The heat cooked whatever it touched. Limestone turned into a marble that Teesdale calls sugar limestone. The shale under the fall was baked into small columns, as the geologist John Phillips noted here in 1855.',
      ],
    },
    {
      title: 'Hard over soft',
      text: [
        'The Tees runs over the edge of the sheet and drops about 21 m. You can read the whole story in the cliff: dark dolerite on top, sandstone in the middle, gray limestone below, sometimes with a fossil in it. The lower beds wear away first. Then blocks of the sill break off, and the fall [moves upstream](retreat). Meltwater began the gorge some 15,000 years ago, at the end of the ice age.',
      ],
    },
    {
      title: 'Two falls in a flood',
      text: [
        'As a rule there is one stream. In a great flood the river finds a second channel through the rocks and there are two. Phillips saw them and thought it “a very grand scene”. He also tried to wade the Tees in flood one evening to save himself a few miles of walking, tried again, and put it in his book as a foolish experiment.',
        'Two falls are rarer now. In the early 1970s a dam at Cow Green, farther up, began to even out the river.',
      ],
    },
    {
      title: 'The fight over Cow Green',
      text: [
        'The dam was for Imperial Chemical Industries, which wanted more water for its works on the lower Tees, first of all to make fertilizer. The ground to be flooded held arctic and alpine plants left over from the ice age, on the sugar limestone. The Botanical Society of the British Isles took the case to Parliament in 1966. A scientist at Kew was quoted there calling the plan “an act of scientific vandalism”. The other side answered that only 17 acres out of 300 with rare plants would go under. The bill went through by 112 votes to 82.',
        'The lake has since changed the weather beside it. A study found fewer ground frosts near the shore than before.',
      ],
    },
    {
      title: 'What grows on the way',
      text: [
        'The Pennine Way comes up to the fall through the largest juniper wood in England, a remnant of what grew here after the ice. The berries feed fieldfares and flavor gin. In 2011 bushes dying on Holwick Moor, close by, turned out to have Phytophthora austrocedri, a microbe that attacks the roots. Until then it was known only from Argentina.',
        'The verges below the fall have over 200 kinds of plants, among them globeflower, shrubby cinquefoil and melancholy thistle. Ring ouzels, black grouse and golden plovers breed on the reserve.',
      ],
    },
    {
      title: 'Wine in the spring',
      text: [
        'George Lambert made the first known painting in 1746. In 1776 the traveler William Hutchinson looked down on a party of gentlemen and ladies at lunch on the rocks, with a servant catching spring water to mix with their wine. By 1834 there was a path, a flight of rude steps and an inn, which is still open. J. M. W. Turner had come in 1816.',
        'Force is foss, brought by Norse settlers over a thousand years ago. The Icelanders at [Skógafoss](skogafoss) use the same word.',
      ],
    },
  ],
  see: ['retreat', 'niagara', 'skogafoss', 'rhine'],
  sources: [
    { title: 'High Force geosite', publisher: 'North Pennines National Landscape', url: 'https://northpennines.org.uk/location/high-force-geosite/' },
    { title: 'High Force and Bowlees Geotrail: Whinstone, waders & wild flowers', publisher: 'North Pennines National Landscape', url: 'https://northpennines.org.uk/wp-content/uploads/2024/10/High-Force-Walk.2024.pdf' },
    { title: 'High Force Waterfall: History and Geology', publisher: 'Raby Estates (owner of the falls)', url: 'https://www.raby.co.uk/high-force/waterfall/history/' },
    { title: 'Upper Teesdale (100 Great Geosites)', publisher: 'The Geological Society of London', url: 'https://www.geolsoc.org.uk/GeositesUpperTeesdale' },
    { title: 'John Phillips, The Rivers, Mountains, and Sea-Coast of Yorkshire (1855), page on High Force', publisher: '19th Century Geology (scanned book)', url: 'https://geology.19thcenturyscience.org/books/1855-Phillips-Yorkshire/PDFpages/1855-Phillips-Yorkshire-0046.pdf' },
    { title: 'Tees Valley and Cleveland Water Bill, House of Commons, 28 July 1966', publisher: 'Hansard, UK Parliament', url: 'https://api.parliament.uk/historic-hansard/commons/1966/jul/28/tees-valley-and-cleveland-water-bill-by' },
    { title: 'Water in the Wilderness (25 June 1965)', publisher: 'The Spectator', url: 'https://archive.spectator.co.uk/article/25th-june-1965/12/water-in-the-wilderness' },
    { title: 'An investigation into the impact of environmental change upon the vegetation of Widdybank Fell, Upper Teesdale (thesis)', publisher: 'Durham University', url: 'https://etheses.durham.ac.uk/id/eprint/4407/' },
    { title: 'Phytophthora austrocedrae emerges as a serious threat to juniper in Britain (2014)', publisher: 'Forest Research (Plant Pathology)', url: 'https://cdn.forestresearch.gov.uk/2022/02/ppa12253_1.pdf' },
    { title: 'Durham’s National Nature Reserves', publisher: 'Natural England (GOV.UK)', url: 'https://www.gov.uk/government/publications/durhams-national-nature-reserves/durhams-national-nature-reserves' },
    { title: 'High Force', publisher: 'Bridges on the Tyne (also covers the Tees)', url: 'https://bridgesonthetyne.co.uk/highforc.html' },
    { title: '\'High Force\', Joseph Mallord William Turner, 1816', publisher: 'Tate', url: 'https://www.tate.org.uk/art/artworks/turner-high-force-d11202' },
  ],
}

const staubbach: Fall = {
  id: 'staubbach',
  title: 'Staubbach Falls',
  subject: 'falls',
  summary: 'The “dust stream”: 297 m of free fall that turns to spray on the way.',
  place: 'Lauterbrunnen, Bern, Switzerland',
  region: 'europe',
  at: [46.59, 7.906],
  river: 'Staubbach',
  height: 297,
  kind: 'Plunge',
  names: '“Dust stream”',
  text: [
    {
      title: 'Water to dust',
      text: [
        'The stream leaves the rim of a valley that ice carved into a deep U, and falls 297 m free. By the bottom it is mostly fine spray, which is what the name says. See [Falling water](falling) for why.',
        'It is strongest in spring and early summer, when snow melts above.',
      ],
    },
    {
      title: 'A poem about water',
      text: [
        'Caspar Wolf painted the fall in the 1770s. Goethe saw it on his Swiss journey of 1779 and wrote “Song of the Spirits over the Waters” from it.',
      ],
    },
  ],
  diagram: 'falling',
  see: ['falling', 'trummelbach', 'hanging-valley', 'bridalveil', 'spray'],
  sources: [
    { title: 'Der Staubbach im Lauterbrunnental', publisher: 'Freies Deutsches Hochstift / Frankfurter Goethe-Museum, on museum-digital', url: 'https://hessen.museum-digital.de/object/73063?navlang=de' },
    { title: 'Staubbachfall Waterfall', publisher: 'Lauterbrunnen Tourismus', url: 'https://lauterbrunnen.swiss/en/map/detail/staubbachfall-waterfall-72e97e9f-26fb-4ec2-ba72-c035d9d03e75.html' },
    { title: 'Staubbach Falls', publisher: 'Switzerland Tourism', url: 'https://www.myswitzerland.com/en-us/experiences/staubbach-falls-free-falling-waters-with-a-mist-of-spray/' },
    { title: 'Lauterbrunnen', publisher: 'Historisches Lexikon der Schweiz', url: 'https://hls-dhs-dss.ch/articles/000338/2010-08-18/' },
    { title: 'World Heritage datasheet: Swiss Alps Jungfrau-Aletsch', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/swiss-alps-jungfrau-aletsch/' },
    { title: 'Trümmelbach Waterfalls', publisher: 'Jungfrau Region Tourismus', url: 'https://jungfrauregion.swiss/en/summer/see-and-do/excursions/trip-destinations/truemmelbach-waterfalls/' },
  ],
}

const trummelbach: Fall = {
  id: 'trummelbach',
  title: 'Trümmelbach Falls',
  subject: 'falls',
  summary: 'Ten falls inside a mountain, reached by a lift.',
  place: 'Lauterbrunnen, Bern, Switzerland',
  region: 'europe',
  at: [46.569, 7.915],
  river: 'Trümmelbach',
  height: 140,
  notes: { height: 'From the lowest of the ten falls to the highest' },
  kind: 'Falls in a slot',
  rock: 'Limestone about 140 million years old',
  text: [
    {
      title: 'Inside the rock',
      text: [
        'The stream drains the great walls of the Eiger, Mönch and Jungfrau. It has cut a narrow slot into the limestone and drops through it in ten falls. Meltwater began the slot while ice still filled the valley, some 15,000 to 20,000 years ago.',
        'In a thaw or a storm up to 20 m³/s comes through. From December to March there is only a trickle under ice. The water also brings down about 20,000 tonnes of debris a year, from clay to boulders, which grinds at the limestone.',
      ],
    },
    {
      title: 'A drum in the mountain',
      text: [
        'The name is said to come from Trommelbach, a stream that sounds like a drum. People heard the falls long before they saw them. Until 1877 only the lowest could be reached. Stairs, bridges and, from 1913, a lift in a tunnel opened the rest.',
      ],
    },
  ],
  see: ['staubbach', 'plunge-pool', 'sound', 'hanging-valley'],
  sources: [
    { title: 'Trümmelbach-Waterfalls (leaflet: general, drainage area, geology, development, literature)', publisher: 'Trümmelbachfälle (operator of the falls)', url: 'https://www.truemmelbachfaelle.ch/downloads/truemmelbach-waterfalls_english.pdf' },
    { title: 'Trümmelbach Waterfalls', publisher: 'Jungfrau Region Tourismus', url: 'https://jungfrauregion.swiss/en/summer/see-and-do/excursions/trip-destinations/truemmelbach-waterfalls/' },
    { title: 'Grindelwald–Lauterbrunnen: Über die Passhöhe der Kleinen Scheidegg (excursion leaflet)', publisher: 'swisstopo, Swiss Federal Office of Topography', url: 'https://www.swisstopo.admin.ch/dam/de/sd-web/eaHy-FjVyaAm/02-Grindelwald-Lauterbrunnen.pdf' },
  ],
}

const marmore: Fall = {
  id: 'marmore',
  title: 'Cascata delle Marmore',
  subject: 'falls',
  summary: 'A waterfall made by the Romans and switched on by the hour.',
  place: 'Terni, Umbria, Italy',
  region: 'europe',
  at: [42.552, 12.715],
  river: 'Velino, falling to the Nera',
  height: [160, 165],
  flow: 60,
  notes: { height: 'All three steps. The park gives 165 m and an older encyclopedia about 160.', flow: 'Before the river was taken for industry, by a reference work of the 1930s' },
  kind: 'Made by people. Tiered, three steps',
  rock: 'Travertine',
  text: [
    {
      title: 'A drain with a view',
      text: [
        'The Velino used to lose itself in marshes on the plain of Rieti. In 271 BC the Roman statesman Manius Curius Dentatus is said to have had a channel cut to drain them, over the edge and into the Nera. Pope Paul III had another channel dug in 1547, and in 1601 the old one was recut. In 1787 the architect Andrea Vici made a slanting cut on the second step, which gave the fall its present shape.',
        'The water leaves crusts of [travertine](travertine) all over the sides of the fall, and the name comes from them.',
      ],
    },
    {
      title: 'On at a signal',
      text: [
        'Most of the time the river goes through [turbines](hydropower). At set hours a signal sounds, the gates open, and within minutes the fall is at full strength. In December 2026 the operators promised water on every day of 2027, under a trial calendar.',
        'Byron called it a “hell of waters” in Childe Harold.',
      ],
    },
  ],
  see: ['hydropower', 'travertine', 'paulo-afonso'],
  sources: [
    { title: 'La Cascata delle Marmore (Parco Fluviale del Nera)', publisher: 'Parks.it / Parco Fluviale del Nera', url: 'https://www.parks.it/parco.fluviale.nera/page.php?id=76' },
    { title: 'MARMORE, Cascata delle - Enciclopedia Italiana (1934)', publisher: 'Treccani', url: 'https://www.treccani.it/enciclopedia/cascata-delle-marmore_(Enciclopedia-Italiana)/' },
    { title: 'La Storia della Cascata delle Marmore', publisher: '165m Servizi Turistici (marmorefalls.it)', url: 'https://www.marmorefalls.it/ita/1/blog/1/la-storia-della-cascata-delle-marmore/' },
    { title: 'Orari e aperture (Cascata delle Marmore, official site)', publisher: 'Cascata delle Marmore official site (Comune di Terni concession)', url: 'https://cascatadellemarmore.info/orari-e-aperture/' },
    { title: 'Cascata delle Marmore, svolta storica nel 2027: per la prima volta il rilascio dell\'acqua 365 giorni l\'anno', publisher: 'Cascata delle Marmore official site (Comune di Terni concession)', url: 'https://cascatadellemarmore.info/cascata-delle-marmore-svolta-storica-nel-2027-per-la-prima-volta-il-rilascio-dellacqua-365-giorni-lanno/' },
    { title: 'Childe Harold\'s Pilgrimage, Canto IV (Project Gutenberg eBook 5131)', publisher: 'Lord Byron (primary text)', url: 'https://www.gutenberg.org/files/5131/5131-h/5131-h.htm' },
  ],
}

const mardalsfossen: Fall = {
  id: 'mardalsfossen',
  title: 'Mardalsfossen',
  subject: 'falls',
  summary: 'A great Norwegian fall that now runs for two months a year, and the protest that tried to stop that.',
  place: 'Eikesdal, Møre og Romsdal, Norway',
  region: 'europe',
  at: [62.47, 8.12],
  river: 'Mardøla',
  height: [655, 705],
  drop: 297,
  flow: [2, 2.5],
  notes: { height: 'All its steps together', flow: 'The summer release, 20 June to 20 August' },
  kind: 'Tiered',
  text: [
    {
      title: 'Two months of water',
      text: [
        'The longest free drop is 297 m. The river goes to the Grytten power station, which has run since 1975. From 20 June to 20 August 2.0 to 2.5 m³/s is let down the face for visitors. The rest of the year it can be nearly dry.',
      ],
    },
    {
      title: 'The camp of 1970',
      text: [
        'On 25 July 1970 protesters stopped the work. In August the police carried them away, the philosopher Arne Næss among the last. It was the first use of civil disobedience to defend nature in Norway. The station was built all the same, but the protest helped bring about the country’s first protection plan for rivers in 1973.',
      ],
    },
  ],
  see: ['hydropower', 'voringsfossen', 'gullfoss'],
  sources: [
    { title: 'Mardalsfossen', publisher: 'Store norske leksikon', url: 'https://snl.no/Mardalsfossen' },
    { title: 'The Mardalsfossen Waterfall (20.06-20.08)', publisher: 'Fjord Norway (regional tourist board)', url: 'https://www.fjordnorway.com/en/see-and-do/the-mardalsfossen-waterfall-2006-2008' },
    { title: 'Grytten kraftverk', publisher: 'Store norske leksikon', url: 'https://snl.no/Grytten_kraftverk' },
    { title: 'Grytten kraftverk', publisher: 'Statkraft', url: 'https://www.statkraft.no/kraftproduksjon/kraftverk/grytten-vannkraftverk/' },
    { title: 'Mardøla-aksjonen', publisher: 'Store norske leksikon', url: 'https://snl.no/Mard%C3%B8la-aksjonen' },
    { title: '40 år siden Mardøla-aksjonen', publisher: 'NRK', url: 'https://www.nrk.no/mr/40-ar-siden-mardola-aksjonen-1.7171984' },
    { title: 'Mardøla-aksjonen (Ingrid Fadnes), Mediehistorisk tidsskrift 2020 nr. 34', publisher: 'Mediehistorisk tidsskrift (journal)', url: 'https://medietidsskrift.no/wp-content/uploads/2020/12/MHT-2020-34-Fadnes-Mardola-IDO.pdf' },
  ],
}

const voringsfossen: Fall = {
  id: 'voringsfossen',
  title: 'Vøringsfossen',
  subject: 'falls',
  summary: 'The fall at the edge of the Hardanger plateau, its summer flow set by license.',
  place: 'Eidfjord, Vestland, Norway',
  region: 'europe',
  at: [60.427, 7.251],
  river: 'Bjoreio',
  height: 182,
  drop: [142, 145],
  flow: 10.5,
  notes: { drop: 'The last step. A database gives 142 m and the tourist board 145. No official measurement was found.', flow: 'The least that must run on a 12-hour average, 1 June to 15 September' },
  kind: 'Tiered, with a long last drop',
  text: [
    {
      title: 'Off the plateau',
      text: [
        'The Bjoreio drops 182 m from the Hardangervidda into the valley of Måbødalen, most of it in one last leap. The astronomer Christopher Hansteen came on it while crossing the plateau in 1821 and wrote about it. People of the district knew it already.',
        'To give readers an idea of the depth he compared it with a church spire and arrived at about 1,200 feet, twice the real height.',
      ],
    },
    {
      title: 'Summer water',
      text: [
        'Most of the river goes to [power stations](hydropower). The license keeps some for the fall in summer. Under the rules of 1973 that was 12 m³/s. Since 2004 temporary rules have moved a little of it to the rest of the year, to help the fish in the river below. Those of 2018 left 11, and since June 2025 it has been 10.5.',
        'Since 2020 a steel footbridge with 99 steps has crossed at the lip.',
      ],
    },
  ],
  see: ['hydropower', 'mardalsfossen', 'rjukanfossen'],
  sources: [
    { title: 'Vøringsfossen', publisher: 'Store norske leksikon', url: 'https://snl.no/V%C3%B8ringsfossen' },
    { title: 'Vøringsfossen (Norwegian Scenic Route Hardangervidda)', publisher: 'Norwegian Scenic Routes, Norwegian Public Roads Administration', url: 'https://www.nasjonaleturistveger.no/en/routes/hardangervidda/voringsfossen/' },
    { title: 'Vøringsfossen, Vestland, Norway', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Voringsfossen-269' },
    { title: 'Vøringsfossen', publisher: 'Visit Hardangerfjord (regional tourist board)', url: 'https://hardangerfjord.com/en/attractions/voringsfossen-1571743' },
    { title: 'Kongelig resolusjon 20. juni 2025: Reviderte vilkår for tillatelser til Statkraft Energi AS for reguleringene i Eidfjord Nord', publisher: 'Energidepartementet (Norwegian Government)', url: 'https://www.regjeringen.no/contentassets/1fea621da6014ff7930409899eeda6f6/reviderte-vilkar-for-tillatelser-til-statkraft-energi-as-for-reguleringene-i-eidfjord-nord-i-eidfjord-kommune-og-ulvik-herad-l.pdf' },
    { title: 'Endrer vannføringen i Vøringsfossen (2010)', publisher: 'Statkraft', url: 'https://www.statkraft.no/Presserom/nyheter-og-pressemeldinger/2010/endrer-vannforingen-i-voringsfossen/' },
    { title: 'Hansteen og Vøringsfossen (museum story DF.943)', publisher: 'DigitaltMuseum', url: 'https://digitaltmuseum.no/011085439727/hansteen-og-voringsfossen' },
    { title: 'Natur og friluftsliv (leksikon, Institutt for biovitenskap)', publisher: 'University of Oslo', url: 'https://www.mn.uio.no/ibv/tjenester/kunnskap/plantefys/leksikon/n/natur-og-friluftsliv.html' },
    { title: 'Spektakulær trappebru ved Vøringsfossen', publisher: 'Statens vegvesen', url: 'https://www.vegvesen.no/om-oss/presse/aktuelt/nasjonalt/spektakulaer-trappebru-ved-voringsfossen/' },
  ],
}

const svartifoss: Fall = {
  id: 'svartifoss',
  title: 'Svartifoss',
  subject: 'falls',
  summary: 'A small stream in front of a wall of black basalt columns.',
  place: 'Skaftafell, Vatnajökull National Park, Iceland',
  region: 'europe',
  at: [64.023, -16.975],
  river: 'Stórilækur',
  height: 20,
  kind: 'Plunge',
  rock: 'Columnar basalt',
  names: '“Black fall” (Icelandic)',
  text: [
    {
      title: 'A wall of columns',
      text: [
        'The water is slight and the drop is only 20 m. People come for the rock. It hangs around the fall in thick six-sided [columns](basalt-columns), unusually regular. The name means black fall.',
        'About 300,000 years ago lava ran over the Skaftafell heath and filled an old riverbed. It cooled slowly, shrank and split. The cracks ran in at right angles to the cooling surface, so the columns stand on end.',
      ],
    },
    {
      title: 'The walk',
      text: [
        'The trail climbs about 140 m in 1.5 km from the visitor center to a viewpoint, crosses a footbridge in the ravine and leaves it by steps of basalt.',
      ],
    },
    {
      title: 'Columns in Reykjavík',
      text: [
        'It is often said that this fall gave the architect Guðjón Samúelsson the idea for the church Hallgrímskirkja. The church itself speaks of basalt columns in general and names no fall.',
      ],
    },
  ],
  see: ['basalt-columns', 'latourell', 'skogafoss', 'dettifoss'],
  sources: [
    { title: 'Svartifoss (Skaftafell)', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell/destination-svartifoss' },
    { title: 'Svartifoss - Sjónarsker - Sel (trail S2)', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell/svartifoss-sjonarsker-sel-s2' },
    { title: 'Svartifoss Waterfall (guide)', publisher: 'Perlan museum, Reykjavík', url: 'https://perlan.is/articles/svartifoss-waterfall-iceland-guide' },
    { title: 'Svartifoss Waterfall', publisher: 'Visit South Iceland (regional tourist board)', url: 'https://www.south.is/en/place/svartifoss-waterfall' },
    { title: 'Húsið og sagan (the building and its history)', publisher: 'Hallgrímskirkja', url: 'https://www.hallgrimskirkja.is/husi%C3%B0-og-sagan' },
    { title: 'Iceland\'s waterfalls', publisher: 'Visit Iceland (national tourist office)', url: 'https://www.visiticeland.com/article/iceland-waterfalls/' },
    { title: 'Svartifoss and other attractions in Skaftafell', publisher: 'Guide to Iceland', url: 'https://guidetoiceland.is/connect-with-locals/regina/svartifoss-waterfall-in-skaftafell-national-park' },
  ],
}

const rjukanfossen: Fall = {
  id: 'rjukanfossen',
  title: 'Rjukanfossen',
  subject: 'falls',
  summary: 'Once called the highest fall in the world. Its river now runs in a pipe.',
  place: 'Tinn, Telemark, Norway',
  region: 'europe',
  at: [59.867, 8.479],
  river: 'Måna',
  height: 104,
  kind: 'Plunge',
  names: 'From Old Norse Rjúkandi, “the smoking one”',
  text: [
    {
      title: 'A record by mistake',
      text: [
        'The geologist Jens Esmark measured the fall in 1810. Two modern accounts give his result as 452 or 532 alen, the old Norwegian ell. Even the smaller is more than twice the truth. It made Rjukanfossen the highest waterfall in the world, on paper, and it brought some of the first tourists to Norway. [Measuring a waterfall](measuring) is harder than it looks. The real drop is 104 m.',
        'Travelers came all through the 19th century, Jules Verne among them.',
      ],
    },
    {
      title: 'A step cut by ice',
      text: [
        'Norway’s national encyclopedia uses this fall to show how glaciers of the Ice Age cut a steep step into the floor of a [valley](hanging-valley). The river Måna goes over the step in one drop.',
      ],
    },
    {
      title: 'Into the pipes',
      text: [
        'In 1911 the water went to a new [power station](hydropower) at Vemork, then the largest in the world. The electricity made fertilizer. On most days now the rock is dry. The river runs in pipes and tunnels, and the fall is let loose only now and then.',
      ],
    },
    {
      title: 'A name and a legend',
      text: [
        'Rjukan comes from the Old Norse for the smoking one.',
        'A path beside the fall is named for Mari, a herd girl. Legend has it that she met a rich farmer’s son there in secret. One stormy night he fell, and she grieved at the spot until it took her as well. The story is told in several versions.',
      ],
    },
  ],
  see: ['measuring', 'hydropower', 'voringsfossen', 'mardalsfossen', 'hanging-valley'],
  sources: [
    { title: 'Rjukanfossen (Tinn)', publisher: 'Store norske leksikon', url: 'https://snl.no/Rjukanfossen_-_Tinn' },
    { title: 'foss', publisher: 'Store norske leksikon', url: 'https://snl.no/foss' },
    { title: 'kraftutbyggingen i Rjukan', publisher: 'Store norske leksikon', url: 'https://snl.no/kraftutbyggingen_i_Rjukan' },
    { title: 'Maristigen', publisher: 'Store norske leksikon', url: 'https://snl.no/Maristigen' },
    { title: 'Kraftverk: Vemork', publisher: 'Norwegian Water Resources and Energy Directorate (NVE)', url: 'https://www.nve.no/om-nve/nves-listefoerte-kulturminner/kraftverk/vemork/' },
    { title: 'Vemork gamle kraftstasjon', publisher: 'Riksantikvaren (Directorate for Cultural Heritage)', url: 'https://riksantikvaren.no/fredninger/vemork-gamle-kraftstasjon/' },
    { title: 'Apollon 2/2023 (research magazine)', publisher: 'University of Oslo', url: 'https://www.uio.no/forskning/forskningsnytt/apollon/om/utgaver/pdf/apollon-2023-utgave2.pdf' },
    { title: 'Feirer 200 år med norsk turisme', publisher: 'NRK', url: 'https://www.nrk.no/vestfoldogtelemark/feirer-200-ar-med-norsk-turisme-1.7234560' },
    { title: 'Natur og friluftsliv (leksikon)', publisher: 'University of Oslo, Department of Biosciences', url: 'https://www.mn.uio.no/ibv/tjenester/kunnskap/plantefys/leksikon/n/natur-og-friluftsliv.html' },
    { title: 'En verdensarv blir til', publisher: 'Verdensarven i Telemark (Rjukan–Notodden industriarv)', url: 'https://www.industriarven.no/en/en-verdensarv-blir-til/' },
    { title: 'Rjukanfossen', publisher: 'Visit Telemark (county tourist board)', url: 'https://www.visittelemark.no/produkter/rjukanfossen' },
    { title: 'The legend about Mari', publisher: 'Visit Rjukan (local tourist office)', url: 'https://visitrjukan.com/en/p/the-legend-about-mari/' },
  ],
}

export const europe: readonly Fall[] = [
  skogafoss, dettifoss, seljalandsfoss, gullfoss, plitvice, rhine, gavarnie, krimml, highForce, staubbach, trummelbach, marmore, mardalsfossen, voringsfossen, svartifoss, rjukanfossen,
]
