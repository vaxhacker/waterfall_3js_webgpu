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
        'The Jökulsá á Fjöllum starts under the Vatnajökull ice cap and carries so much ground-up rock that it runs gray. In winter only springs feed it, about 100 m³/s. In July the ice begins to melt in earnest, and by the middle of August the river is at 400. It works as a thermometer. In the hot summer of 2021 it stayed high for two months and reached 700 on the last day of August. The next July a hut warden near Askja found the ground white eight mornings in a row, and the river hardly passed 350.',
        'Dettifoss is the middle one of three. Selfoss, 10 m high and very wide, stands just upstream, Hafragilsfoss with 27 m just below. Between the falls the canyon has sliced through a row of old craters, and in the wall you can see the crack that fed them.',
      ],
    },
    {
      title: 'Three floods, or none',
      text: [
        'The canyon is 25 to 28 km long and about 100 m deep. In 2015 a team from Edinburgh and Potsdam had a clear answer to who dug it. They measured helium-3, which cosmic rays make in rock once it lies open to the sky, on the steps above the river. The ages fell into three groups: 9,000, 5,000 and 2,000 years. So three floods had done the work, each in days, when volcanoes under the ice melted it and let the water go at once. Whole columns of [basalt](basalt-columns) were tipped over and carried off, and each flood drove the falls some 2 km upstream. The first made Ásbyrgi, a horseshoe canyon near the sea, and then left it dry. An American survey of the deposits had put the last great flood at 700,000 m³/s or more.',
        'In 2018 a second team, from London, dated steps in the canyon with the same isotope and came to the opposite view. It found a retreat of about 70 cm a year and gave the credit to the ordinary river, working all the time. The argument is about what a step in a canyon wall means, and it is open.',
        'The park goes and looks at the fall. It says that Dettifoss still [moves](retreat) south by about half a meter a year, and that the narrow last 500 m of the canyon are its own work since the floods. You can feel why. Put a hand on the rock beside it, and it shakes.',
      ],
    },
    {
      title: 'The most powerful, by one count',
      text: [
        'The park calls Dettifoss the most powerful waterfall in Europe. That means flow and height together. It does not carry the most water, not even in Iceland. Urriðafoss in the south has 363 m³/s over a small drop, almost the same as the [Rhine Falls](rhine). In power, Dettifoss and the Rhine come out close. The technical notes work it through.',
      ],
    },
    {
      title: 'Left alone',
      text: [
        'The poet Einar Benediktsson wanted the fall harnessed and said so in verse. Þorsteinn Erlingsson was so much against it that he answered with a poem of his own, “Við fossinn”, By the Waterfall. The geology was on his side. The lava here leaks too much to hold a reservoir, and the plans for the canyon were given up.',
        'Plans for the highland above it lived longer. On 10 August 2019 the minister signed an order at Ásbyrgi that closed the river to power schemes, the first of its kind in the country.',
        'It is bare ground. Snow buntings and wheatears live among the stones, and sometimes a falcon comes by. The road on the east side is shut until late May.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Dettifoss](scene:Dettifoss) looks at the fall from the side: gray water, black rock, and a second, finer stream of spray that the wind drives back upstream. Selfoss and the canyon are left out. Turn [Flow](control:flow) down to half and you have the same place in February.',
      ],
    },
  ],
  technical: [
    {
      title: 'Dettifoss against the Rhine',
      formula: 'power',
      text: [
        'Dettifoss: 1,000 × 9.81 × 200 m³/s × 45 m = 88 MW. Rhine Falls: 1,000 × 9.81 × 366 m³/s × 23 m = 83 MW. The lead is small and changes with the season. In February, when Dettifoss falls to about 100 m³/s, the Rhine is ahead. In August Dettifoss has 177 MW and leads again.',
      ],
    },
    {
      title: 'Half a meter a year, tested',
      text: [
        'The Edinburgh study gives the upper 5 km of the canyon to two floods, 5,000 and 2,000 years ago. At 70 cm a year an ordinary river needs 7,100 years for the same 5 km, and at the park’s half a meter 10,000. Two quite different stories end at the same place, and that is why it takes dates to tell them apart.',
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
    { title: 'Er Dettifoss vatnsmesti foss Evrópu?', publisher: 'University of Iceland Science Web (Vísindavefurinn)', url: 'https://www.visindavefur.is/svar.php?id=4198' },
    { title: 'Jökulsá á Fjöllum sem hitamælir (Einar Sveinbjörnsson, meteorologist)', publisher: 'Heimildin (formerly Kjarninn)', url: 'https://heimildin.is/ybw43/jokulsa-a-fjollum-sem-hitamaelir/' },
    { title: 'Deeply incised canyon created by just three flash floods', publisher: 'GFZ German Research Centre for Geosciences', url: 'https://www.gfz.de/en/press/news/details/deeply-incised-canyon-created-by-just-three-flash-floods' },
    { title: 'Floods created home of Europe\'s biggest waterfall, study shows', publisher: 'University of Edinburgh release via ScienceDaily', url: 'https://www.sciencedaily.com/releases/2015/02/150209161429.htm' },
    { title: 'Great Holocene floods along Jökulsá á Fjöllum, north Iceland (Waitt, 2002)', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/publications/great-holocene-floods-along-jokulsa-a-fjollum-north-iceland' },
    { title: 'Imaggeo on Mondays: The most powerful waterfall in Europe', publisher: 'European Geosciences Union', url: 'https://blogs.egu.eu/geolog/2014/07/14/imaggeo-on-mondays-the-most-powerful-waterfall-in-europe/' },
    { title: 'Jökulsárgljúfur', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/jokulsargljufur' },
    { title: 'Uplift and erosion histories of ancient and modern landscapes (thesis, 2018)', publisher: 'Imperial College London (Spiral)', url: 'https://spiral.imperial.ac.uk/entities/publication/99eb07f6-905e-4d82-82fb-61ca0c24d7b0' },
    { title: 'Constraining bedrock erosion during extreme flood events (Baynes, 2016)', publisher: 'University of Edinburgh, record in FAO AGRIS', url: 'https://agris.fao.org/search/en/records/67653ce1c0e94e3bc2917812' },
    { title: 'Vatnasvið Jökulsár á Fjöllum fyrsta svæðið sem friðlýst er gegn orkuvinnslu', publisher: 'Government of Iceland, 10 August 2019', url: 'https://www.stjornarradid.is/efst-a-baugi/frettir/stok-frett/2019/08/10/Vatnasvid-Jokulsar-a-Fjollum-fyrsta-svaedid-sem-fridlyst-er-gegn-orkuvinnslu/' },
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
        'From the front it is a white line on a cliff. From behind it is a window. A layer of lava caps the cliff, and below it lie beds of tuff and breccia in several colors, made when lava met water or ice and broke up. They crumble, the lava does not, and what remains is a hollow [behind the fall](behind-the-fall) with room for a path. It goes in on one side and out on the other.',
        'The fall is only 11 m wide and carries about a cubic meter a second when it is in good form, so the wind does what it likes with it. Gusts throw it about, sometimes violently. Half a dozen smaller falls along the same cliff do not seem to come from a river at all but from springs that break out at the top.',
      ],
    },
    {
      title: 'Far from the sea',
      text: [
        'This was the coast. Waves cut the cliff at the end of the last ice age, when the sea stood much higher against the land. Since then the sea has drawn back some 5 km, and a plain has grown in front of the cliff. [Skógafoss](skogafoss), farther east, drops off the same old shore.',
        'The pool has a name of its own, Kerið, the Tub. Sea trout and sea char can be seen in it. They have come up from the sea to the exact place where the sea used to be.',
      ],
    },
    {
      title: 'The hidden neighbor',
      text: [
        'A few minutes’ walk away is Gljúfrabúi, the one who lives in the gorge. It falls 40 m into a cleft behind a rock called Franskanef, and to see more than the top of it you take off your shoes and wade in between the walls. Its river is another kind, smaller and fed by springs in a marsh on the heath. The geopark records that people held the rock and the cliffs around it to be homes of the huldufólk, the hidden people. A little cave there is called Ömpuhellir, after a woman who lived in it as a hermit. The farm on the land, Hamragarðar, is empty now.',
      ],
    },
    {
      title: 'Falling rock',
      text: [
        'A cliff that is hollow at the bottom sheds stone at the top. On 2 September 2017 police closed the path after rocks of 100 kg or more came down nearby. In spring 2023 it happened again, and the council approved repairs. In winter the spray freezes on the roof of the hollow, and in a thaw the ice comes down in slabs, so the round is often closed. Since July 2017 the parking costs money, which is meant for paths and toilets.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Seljalandsfoss](scene:Seljalandsfoss) keeps the two things that matter: the sheet stands clear of the rock, and low sun reaches into the hollow behind it. The path and the people are left out. For the view from inside there is [Under the Overhang](scene:Under the Overhang). Raise [Gust](control:gust) to see why nobody stays dry.',
      ],
    },
  ],
  technical: [
    {
      title: 'How far a wind carries it',
      formula: 'drop-speed',
      text: [
        'A drop of 3 mm falls at about 8 m/s once the air has caught it, so 60 m take it about 8 seconds. In a wind of 10 m/s it goes sideways at nearly the same speed as the air. That makes some 70 m, more than the fall is high. The core of the stream, where the water is still in lumps, takes 3.5 seconds and hardly moves over.',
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
        'You walk toward Gullfoss and the river disappears. The Hvítá, the White River, comes down from the Langjökull and Hofsjökull ice caps over a flat moor, goes down one step of about 11 m and another of about 20 at an angle to the first, and is gone, into a canyon 100 m wide from rim to rim.',
        'The lips are lava. Between the lavas lie beds of old river sediment, and the top one, 8 m of gravel turned to stone, has loose pockets that the water simply washes out. Then the lava above has nothing under it. The environment agency blames those pockets for most of the speed at which the fall eats its own feet.',
      ],
    },
    {
      title: 'Who cut the canyon?',
      text: [
        'For a long time there were two answers. One said that the river had done it, at an even pace, since the ice left. The other said that a flood had done it. Behind the melting ice sheet a lake was dammed up in the highland at Kjölur, 25 to 30 km³ of it by the first estimate, and when the ice let go, it ran out here. In 1993 Haukur Tómasson worked out that it had filled and emptied about once in ten years for a century or two, and that the largest floods had 200,000 to 300,000 m³/s. The canyon looks right for it. It is a box, too large for the river in it.',
        'Greta Wells and her colleagues went over the whole way of the water again and in 2022 published a map of what it had left: scoured rock, fields of boulders, canyons where nothing runs today. They count four routes and perhaps two lakes. What is missing is dates. The environment agency thought the even pace more likely, and its management plan of 2016 says that river and floods did it together.',
      ],
    },
    {
      title: 'Sigríður of Brattholt',
      text: [
        'Early in 1907 an Englishman offered 50,000 krónur for the falls. That was fifty times what the farm at Brattholt was insured for. “I will not sell my friend,” said the farmer, Tómas Tómasson. But later he leased them, and men who stood for foreign companies got hold of the lease.',
        'His daughter Sigríður Tómasdóttir was 36. She had never been to school, read a great deal, drew flowers, and had built the first path to the falls with her sisters. She set out to have the lease declared void. For years she went to Reykjavík and back on her own case, over mountain roads and through rivers, in every season. She lost. Her lawyer, Sveinn Björnsson, later the first president of Iceland, wrote that she then threatened to throw herself into the falls on the day the digging began, and to see if they thought that would bring them luck.',
        'No digging began. The investors lost interest, in 1928 the rent stopped coming, and the lease was void after all. The state bought the falls in 1945. In 1979 they became a nature reserve, partly on land that Einar Guðmundsson, who had grown up at Brattholt as a foster child, gave for nothing. Her memorial stands beside them.',
      ],
    },
    {
      title: 'The gold in the name',
      text: [
        'The name may come from the way the water can gleam like gold, or from the [bow](spray-bow) that often stands over it. Nobody is sure. The summer river is milky with rock flour, 130 m³/s of it against 109 in the mean of the year. The largest floods on record had about 2,000.',
        'The spray is good to plants. Berry heath, moss and scrub grow where it falls. It is less good to people. In frost it glazes the lower path, and then the path is shut.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Gullfoss](scene:Gullfoss) keeps the slant. Lines of white water run diagonally across a shelf before the drop, and the river above is part of the picture. The simulator has one main fall, so the second step and the canyon are only suggested. [River silt](control:riverSilt) sets how milky the water is.',
      ],
    },
  ],
  technical: [
    {
      title: 'A flood in numbers',
      formula: 'discharge',
      text: [
        '300,000 m³/s would empty a lake of 25 km³ in 83,000 seconds, a little less than a day. That is 2,750 times the river of today. The Hvítá at its mean of 109 m³/s needs more than seven years for the same water.',
      ],
    },
    {
      title: 'What was not built',
      formula: 'power',
      text: [
        '1,000 × 9.81 × 109 m³/s × 32 m = 34 MW, before any losses, and only if the whole river goes through the pipes. That is about ten large wind turbines of today.',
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
    { title: 'Geomorphology of jökulhlaups along the Hvítá river, SW-Iceland (Wells et al., Jökull 72, 2022)', publisher: 'Iceland Glaciological Society', url: 'https://jokull.jorfi.is/wp-content/uploads/2023/02/jokull2022.72.035.pdf' },
    { title: 'Reconstruction of Early Holocene jökulhlaups along the Hvítá River and Gullfoss waterfall (EGU 2020)', publisher: 'University of Texas, University of Iceland and University of Edinburgh', url: 'https://meetingorganizer.copernicus.org/EGU2020/EGU2020-1065.html' },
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
        'Most waterfalls are cutting their river down. These are building it up. Sixteen larger lakes and many small ones step down from 636 m to 503 m above the sea, and each is held by a dam of soft stone that the overflow keeps making higher. The upper lakes lie in broad basins of dolomite, the lower ones in a narrow limestone canyon.',
        'The Great Waterfall, Veliki slap, does not belong to the chain. It comes from a separate stream, the Plitvica, over the canyon wall at the end. Encyclopedias give it 78 m. The park measures 62 m to the first pool and 87 to the start of the Korana. It is the highest in Croatia, on two thirds of a cubic meter a second.',
      ],
    },
    {
      title: 'Dams that grow',
      text: [
        'The water has been through limestone and is loaded with it. Where it splashes over an edge it loses carbon dioxide, and some of the stone has to come out. Moss, algae and bacteria do the rest. Freshwater moss lives on the bicarbonate in the water, and when it takes the carbon for itself, crystals of calcite are left on its stem. The moss turns to stone at the bottom while it goes on growing at the top. A survey in 2016 to 2019 counted 44 kinds of moss on the dams and cascades. Palustriella commutata is the commonest. This is [travertine](travertine), or tufa.',
        'The park gives the dams about 13.5 mm a year. Mud settles in the lakes 17 times more slowly, so the lakes get deeper. The dams growing today began 6,000 to 7,000 years ago. Older ones stand dry above the water, up to 300,000 years old, from earlier warm times between the ice ages.',
      ],
    },
    {
      title: 'The drowned waterfall',
      text: [
        'Four hundred years ago Kozjak, the largest lake, was two lakes with a dam and a 40 m waterfall between them. The dam at the outlet grew faster. The water rose behind it, crept up the fall and closed over it. It is still there. On a clear day you can look down on it from the electric boat.',
        'The other way takes one bad month. In March and April 2018 two high waters came two weeks apart, and on 9 April a piece of the dam at Milino Lake broke off and much of the lake ran out. A study in 2021 went through decades of gauges and found the balance turning. The flow has grown since 2001, the floods with it, and at Kozjak the crest now loses more than it gains.',
      ],
    },
    {
      title: 'A queen, a sawmill, a war',
      text: [
        'In a legend that the park retells, the land had dried up, the people prayed for days, and the Black Queen sent rain until the lakes were full. Prošćansko, the first of them, is said to have its name from prositi, to beg.',
        'In 1890 a merchant from Senj built a sawmill at the upper lakes and moved the water around to suit it. Six years later a professor bought the place, pulled the sheds down and opened an inn. By then there was a society in Zagreb, founded in 1893, to look after the lakes. Plitvice became Croatia’s first national park on 8 April 1949 and joined the World Heritage List in 1979.',
        'On Easter Sunday, 31 March 1991, Croatian police and police of the Serb Krajina fought here. A Croatian and a Serb policeman were killed, and the war had its first dead. From 1992 to 1997 the park was on the list of World Heritage in Danger, for its broken buildings and drains. The dams had gone on growing all the time.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Plitvice Lakes](scene:Plitvice Lakes) keeps the texture. Fine threads of water with gaps between them fall into a clear pool, and you can see pale terraces under the ripples. The chain of lakes is left out, and the dam does not grow while you watch. For ice, which comes here in hard winters, see [Freezing](freezing) and try [Air temperature](control:airTemp).',
      ],
    },
  ],
  technical: [
    {
      title: 'Forty meters in four centuries',
      formula: 'travertine',
      text: [
        'If the outlet of Kozjak grew at today’s 5.6 mm a year, 400 years make 2.2 m. At the park’s mean of 13.5 mm they make 5.4 m. Neither covers a fall of 40 m. So either the dam grew much faster then, or the drowned fall kept most of its height under water because the lower lake was already deep. The park does not say which.',
      ],
    },
    {
      title: 'The whole staircase',
      text: [
        '636 − 503 = 133 m in sixteen steps, a mean of 8 m each. At 2.8 m³/s, the mean of Kozjak, all of them together have 1,000 × 9.81 × 2.8 × 133 = 3.7 MW. The Rhine Falls have twenty times as much and build nothing.',
      ],
    },
  ],
  scenes: ['Plitvice Lakes'],
  see: ['travertine', 'havasu', 'kuang-si', 'freezing', 'nuorilang'],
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
    { title: 'The wonderful world of freshwater mosses', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/en/the-wonderful-world-of-freshwater-mosses/' },
    { title: 'Povijest', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/prirodna-i-kulturna-bastina/kulturno-povijesna-bastina/povijest/' },
    { title: 'Prosecutor v. Milan Martić, judgment of 12 June 2007', publisher: 'International Criminal Tribunal for the former Yugoslavia', url: 'https://www.icty.org/x/cases/martic/tjug/en/070612.pdf' },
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
        'The Rhine has moved house several times. Until about 200,000 years ago it left Schaffhausen to the west. That valley filled with gravel from the Alps, and it turned south. That one filled too. After the last ice age it had to find its way once more, over a table of hard limestone, and at Neuhausen it ran into the side of its own buried bed. Gravel is easy. The river washed it out, and the limestone wall of the old channel has been standing in the open ever since, 23 m high, with the river going over it. That was about 15,000 to 17,000 years ago.',
        'So this fall did not walk to its place like [Niagara](niagara). It was dug up. And the Rhine comes out of Lake Constance almost without stones, so it has little to grind with. The rock under the water is green with algae, which no river with a full load of gravel would allow.',
      ],
    },
    {
      title: 'Snow sets the pace',
      text: [
        'The mean flow is 366 m³/s. February averages about 250 and June about 560, when the high snow melts. From 1959 to 2020 the gauge saw a peak of 1,173 in May 1999 and a daily low of 115 in February 1963. Older books give 95 for the year 1921. The whole pattern is drawn in [A year of water](diagram:year).',
        'Some years the snow does not come. In April 2025 there was about half the usual water, and the mossy rocks under the fall stood in the sun. Botanists wait for that. In November 2011 one of them walked out at low water and found Fissidens grandifrons, a moss of warm countries that had been looked for here in vain five years before.',
      ],
    },
    {
      title: 'Rocks in a coat',
      text: [
        'Two teeth of limestone stand in the middle, the last of the old wall. The big one has stairs, and boats go there. They are not as natural as they look. The small one was given a wall for protection at the end of the 19th century. In 1979 people began to fear that the big one was shaking in high water, and in the winter of 1984 a footbridge 130 m long was built out to it, the rock was laid dry, and it got a skin of sprayed concrete. In 2024 a geologist set a seismometer the size of a small pot on top of it to measure how it hums. There is no cause for worry, say the two cantons that own it. If the note ever changes, they will know that something inside has given way.',
      ],
    },
    {
      title: 'Work and argument',
      text: [
        'The falls stopped every boat between Lake Constance and Basel. Goods went around by road, and the little castle of Wörth below the falls was the place where they changed from one to the other. Salmon came as far as the basin and were caught there, until power stations lower down shut them out. Young eels still get past, crawling up the wet rock at the side. Mills used the water from the 12th century, iron forges from 1404.',
        'In 1887 the ironworks asked for up to 75 m³/s to make aluminum. The geologist Albert Heim gave a lecture against it, sums included. In 1888 Europe’s first factory to make aluminum with electricity started all the same, on [power](hydropower) from the falls. A committee to protect them was formed in 1951, when the present power station was finished. In May 2014 voters in Schaffhausen turned down a law that would have let more plants onto the Rhine, 59 percent against. In 2022 the cantonal parliament changed the law after all, so a new plant at the falls is possible. Voters would have the last word.',
      ],
    },
    {
      title: 'People who looked',
      text: [
        'The oldest report is from May 1416. Poggio Bracciolini, a papal secretary on the way to the baths at Baden, had to get off his boat and walk around. He heard a sound that “seemed to express the indignation of the river at being thus impeded”, and it carried half a mile. The oldest picture is a woodcut of 1544.',
        'Goethe set out at half past six in the morning on 18 September 1797, in fog, and took notes like a physicist: which parts look green, which purple, how a rainbow stands still in foam that tries to tear it apart. He went back at ten, and in the afternoon. J. M. W. Turner drew the falls in 1802. In April 1857, when the railway over them was opened, they were lit up with fireworks. These days the fireworks are on 31 July.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Rhine Falls](scene:Rhine Falls) keeps the rock in the middle. The current parts around a narrow stack and the two plumes meet again below. The width, the castle and the boats are left out. For June raise [Flow](control:flow), for February lower it, and let [River grade](control:riverGrade) make the rapids above the lip faster.',
      ],
    },
  ],
  technical: [
    {
      title: 'Thin water',
      formula: 'critical-depth',
      text: [
        'At 366 m³/s each meter of the 150 m edge gets 2.4 m³/s. Over a level sill that makes a sheet some 0.6 m deep at the edge, moving at 4 m/s. In June it is 0.8 m. The falls look mighty because they are broad and broken, and [white water](white-water) looks deeper than it is.',
      ],
    },
    {
      title: 'What was asked for in 1887',
      formula: 'power',
      text: [
        '75 m³/s over 23 m is 17 MW. In a normal June that would have been one part in seven of the river. On the lowest day of 1963, with 115 m³/s, it would have been two thirds. Heim came to much the same with the figures of his time: a quarter or a fifth at ordinary levels, half or more in a bad winter. He thought that the falls need 400 to look their best.',
      ],
    },
  ],
  diagram: 'year',
  scenes: ['Rhine Falls'],
  see: ['seasons', 'dettifoss', 'hydropower', 'discharge', 'venta'],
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
    { title: 'So wird die Standfestigkeit des Rheinfallfelsens gemessen', publisher: 'SRF (Swiss public broadcaster), 28 July 2024', url: 'https://www.srf.ch/news/schweiz/beobachtung-mit-neuer-methode-so-wird-die-standfestigkeit-des-rheinfallfelsens-gemessen' },
    { title: 'Swiss geotope no. 039: Rheinfall', publisher: 'swisstopo and the Swiss Academy of Sciences', url: 'https://data.geo.admin.ch/ch.swisstopo.geologie-geotope/PDF/geotope-CH_039.pdf' },
    { title: 'Life of Poggio Bracciolini, chapter 2 (William Shepherd, with the letter of 1416)', publisher: 'Elfinspell', url: 'https://elfinspell.com/PoggioLifeCh2.html' },
    { title: 'Fissidens grandifrons Brid. im Rheinfall bei Schaffhausen (Lüth, Meylania 48, 2012)', publisher: 'Bryolich, Swiss association of bryology and lichenology', url: 'http://www.bryolich.ch/pdfs/meylania/Meylania_48_7_8_Lueth.pdf' },
    { title: 'Vortrag über die Rheinfallfrage, gehalten am 1. April 1887 (Albert Heim)', publisher: 'Badische Landesbibliothek Karlsruhe', url: 'https://digital.blb-karlsruhe.de/download/pdf/6821929.pdf' },
    { title: 'Moos-Felsen statt tosende Wassermassen', publisher: 'Stuttgarter Nachrichten (dpa), 10 April 2025', url: 'https://www.stuttgarter-nachrichten.de/inhalt.rheinfall-bei-schaffhausen-moos-felsen-statt-tosende-wassermassen-zu-sehen.912c1f77-88ed-4213-93e1-f7efb44347d3.html' },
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
        'Hugo asked what this thing could be, as high as a mountain and shaped like a wall, and settled on “the colosseum of nature”. The cirque of Gavarnie is a bowl of cliffs in three tiers at the head of the valley, and the fall hangs on the left of it. The ice that cut it was one of five sources of a glacier that reached past Lourdes, 55 km down the valley.',
        'What is left of that ice sits on the ledges above the fall like steps. The strips were still joined up around 1800. Since then they have drawn back and broken into pieces. Avalanches pile snow at the foot of the wall, and the falling water eats tunnels through the piles and leaves snow bridges standing.',
      ],
    },
    {
      title: 'Water from the other side',
      text: [
        'Much of the water starts at the Lac Glacé, the frozen lake, on the Spanish side of the ridge. It lies on the far slope, but the massif is limestone and full of holes. The water sinks, passes under the border inside the mountain, and comes out at the top of the fall in France, where it is the beginning of the Gave de Pau. In the height of the thaw many other falls run down the tiers beside it.',
        'The limestone was laid down under the sea, then piled up in sheets as Iberia pushed into Europe. Water dissolves it from within while ice and frost work from outside.',
      ],
    },
    {
      title: 'A slow veil',
      text: [
        'Hippolyte Taine, in his book on the Pyrenees, counted a dozen brooks coming off the last tier and called this one the thirteenth cascade on the left. He saw that it does not look as if it were falling. It comes down “slowly, like a dropping cloud, or the unfolding of a muslin veil”. He was right about the physics, too. After the first few dozen meters the water is spray, the air holds it, and it sinks at the speed of [rain](falling).',
        'Nobody had an easy time with the height. The first estimates were 1,200 feet, then 529 toises, which would be a kilometer, then 1,493 feet. Taine has 1,266. The jumps did the fame of the place no harm. Today it is 422 or 423 m. The geological survey says the water dives that far directly. The World Waterfall Database sees a ledge on the way, and a longest drop of 280.',
      ],
    },
    {
      title: 'Who came',
      text: [
        'Shepherds first, from both sides, who shared the pastures over the border. There was a hospice for travelers before the climb to Aragon. Then came the scholars. Ramond de Carbonnières climbed Mont Perdu above the cirque in 1802, wrote the book that made these mountains fashionable, and was the first to complain of what visitors do to them. In 1828 the Duchess of Berry had herself carried up to the gap in the ridge, the Brèche de Roland, in a chair. Victor Hugo came in 1843. France and Spain have shared the massif as a World Heritage site since 1997.',
      ],
    },
  ],
  technical: [
    {
      title: 'Toises and feet',
      text: [
        'The old French toise is 1.949 m, the old foot a sixth of that, 0.325 m. So 1,200 feet are 390 m, 529 toises are 1,031 m, and 1,493 feet are 485 m. The first guess was the best, 8 percent too low, and Taine’s 1,266 feet, if they are French ones, are 411 m. See [Measuring a waterfall](measuring).',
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
    { title: 'Paysage du cirque de Gavarnie (Mérimée record IA65001003)', publisher: 'French Ministry of Culture', url: 'https://pop.culture.gouv.fr/notice/merimee/IA65001003' },
    { title: 'A Tour Through the Pyrenees (Hippolyte Taine)', publisher: 'Project Gutenberg eBook 44429', url: 'https://gutenberg.org/cache/epub/44429/pg44429-images.html' },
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
  flow: [0.36, 57],
  notes: { drop: 'The upper and lower steps are about 140 m each.', flow: 'The mean of the lowest and the highest flows of each year. The mean of all is 5.6 m³/s.' },
  kind: 'Tiered, three steps',
  text: [
    {
      title: 'A valley that lagged behind',
      text: [
        'The Alps have been rising for about 30 million years, but not all at once. The upper Salzach valley came up more slowly than the high country next to it, and then an Ice Age glacier dug it deeper still. The side valley of the Krimmler Ache was left [hanging](hanging-valley). Its river comes down in three steps of about 140, 100 and 140 m. A band of very hard rock crosses here, and it has kept the steps where they are.',
      ],
    },
    {
      title: 'Loudest at night',
      text: [
        'This is glacier water. An eighth of the 110 km² above the falls was ice when the Alpine Club counted it. June and July bring 30 to 40 times as much water as February. And each summer day has a tide of its own. The sun melts the ice around noon, the water needs 9 to 12 hours for the 18 km down the valley, and the falls are at their fullest between nine in the evening and midnight, when the visitors are at dinner.',
        'The biggest flood on record came on 25 August 1987. At its peak it would have filled the 65 million liter basin of the local power company in six minutes. At mean flow the river needs more than three hours for that, and at low water a hundred.',
      ],
    },
    {
      title: '327 mosses',
      text: [
        'The spray keeps the air damp and takes the edge off summer and winter. Botanists have found 327 kinds of moss around the falls: 221 true mosses, 88 liverworts, 17 peat mosses and one lantern moss. They grow in rings. The one that dares closest is Blindia acuta, which covers rock in the thick of the spray and has it almost to itself. Mosses of the forest floor come next, and lime-loving kinds that have no business on this rock, and a few of the Atlantic kind that are rare in the middle of the Alps. Away from the spray hardly any moss grows on the trees.',
        'Dippers and grey wagtails hunt in the river. Sixty-two kinds of birds have been counted near the falls.',
      ],
    },
    {
      title: 'A path, a painter’s hut, a factory',
      text: [
        'About 1835 a local official, Ignaz von Kürsinger, had steps built up to the lip of the lowest fall and a hut put there for painters, since there were no cameras. Somebody burned the hut down and the path went to ruin. In 1899 the falls were to be handed over to a factory. The plan was turned down with two arguments: it would hurt the tourist trade, and a river that nearly stops in winter is not much use to a factory. In August 1901 the path of today was opened. The Alpine Club still mends it every spring after the avalanches, and every five or six years the railings are worn out and replaced.',
        'Salzburg made the falls a natural monument in 1961. In 1967 they got the nature diploma of the Council of Europe, and since 1983 they have been part of the national park. The busiest day in the club’s book is 28 July 1992, with 10,090 people.',
      ],
    },
    {
      title: 'Breathing the spray',
      text: [
        'People have been sent to Krimml for their lungs for a long time. Somebody finally tested it. A trial published in 2012 took 54 children with allergic asthma to a three-week camp here. Half of them spent an hour a day in the [spray](spray). Symptoms eased in both halves. Only the spray group improved on every measure of the lungs, and only that group still showed the benefit two months later. It is one small study by one team.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the basin tells',
      formula: 'discharge',
      text: [
        '65,000 m³ in 6 minutes is 65,000 / 360 = 180 m³/s. That is 32 times the mean flow. At 5.6 m³/s the basin takes 3 hours and 13 minutes. The hundred hours of low water mean 0.18 m³/s, half the lowest flow of an ordinary year and a thousandth of the flood.',
        'Over 380 m the mean flow would give 1,000 × 9.81 × 5.6 × 380 = 21 MW. At the winter low there would be 1.3.',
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
    { title: '100 Jahre Krimmler Wasserfallweg, 1901–2001', publisher: 'Österreichischer Alpenverein, Sektion Warnsdorf/Krimml', url: 'https://www.wasserfaelle-krimml.at/images/downloads/prospekte/100_Jahre_Wasserfallweg_DE.pdf' },
    { title: 'Allgemeine Texte Wasserfall (flow, mosses, birds)', publisher: 'Krimmler Wasserfälle', url: 'https://www.wasserfaelle-krimml.at/images/downloads/presse/Allgemeine_Texte_Wasserfall.pdf' },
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
        'The dam was for Imperial Chemical Industries, which wanted more water for its works on the lower Tees, first of all to make fertilizer. The ground to be flooded held arctic and alpine plants left over from the ice age, on the sugar limestone. The Botanical Society of the British Isles took the case to Parliament in 1966. A scientist at Kew was quoted there calling the plan “an act of scientific vandalism”. The other side answered that only 17 acres out of 300 with rare plants would go under. The Commons let the bill go on, by 112 votes to 82.',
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
        'A small stream comes to the edge of the Mürrenfluh and steps off. For the first moments it is water. Then the [air](falling) gets into it, and by the time it arrives, 297 m lower, it is mostly dust, which is what the name says. The wind along the cliff plays with it all the way down. In a gust the lower half leaves for a walk along the wall and comes back.',
        'It is strongest in spring and early summer, when snow melts above. In winter it is often a column of ice.',
      ],
    },
    {
      title: 'Seventy-two of them',
      text: [
        'Ice carved the Lauterbrunnen valley into a trough with walls up to 600 m high. Glaciologists like to show it as the textbook U and add that a U this true is rare. The side streams were left at the top. The valley counts 72 falls. The village has lived with them for a while: in 1240 its name was written down in Latin as “in claro fonte”, at the clear spring.',
      ],
    },
    {
      title: 'No longer the highest',
      text: [
        'Swiss children used to learn that the Staubbach is the country’s highest fall. Then two geographers, Florian Spichtig and Christian Schwick, went around and measured. In 2006 they let themselves down on ropes at the Seerenbach falls above Lake Walen and found a step of 305 m, eight more than here. Later they looked again at the Mürrenbach, in this same valley. They had written it off as a staircase. It turned out to have no landing anywhere, and three measurements gave 417 m.',
        'What the Staubbach keeps is the free fall. Some of its water really does come all the way down without touching rock. It is a matter of definitions, as Spichtig told a reporter.',
      ],
    },
    {
      title: 'Two poets and a horse',
      text: [
        'Caspar Wolf painted the fall in the 1770s. Goethe stood here in October 1779, and by the 14th he had sent Charlotte von Stein his “Song of the Spirits over the Waters”, in which the soul of man is like water: it comes from heaven, goes up to heaven, and must come down again.',
        'Byron arrived on 22 September 1816 in a thunderstorm and lodged with the curate across the road. He saw something less soothing. To him the fall was the tail of a white horse streaming in the wind, the pale horse that Death rides in the Apocalypse. “It is neither mist nor water, but a something between both.” At seven the next morning he went back, stood in the sun and moved about to see the [bow](spray-bow) move with him.',
      ],
    },
    {
      title: 'Try it',
      text: [
        'No scene here is called Staubbach, but you can make one. Take a thin fall such as [Seljalandsfoss](scene:Seljalandsfoss), turn [Flow](control:flow) far down and [Gust](control:gust) up, and watch the lower half go.',
      ],
    },
  ],
  technical: [
    {
      title: 'Why it bends at the bottom',
      formula: 'drop-speed',
      text: [
        'A drop of 1 mm sinks at about 4 m/s. In a light breeze of 3 m/s it drifts 0.75 m sideways for each meter it falls. Over the last 100 m that makes 75 m. The top 20 m take only 2 seconds, and there the stream is still whole and the wind can hardly get hold of it. The two together draw the curve of Byron’s horse’s tail.',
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
    { title: 'Waterfalls fall from their heights', publisher: 'SWI swissinfo.ch', url: 'https://www.swissinfo.ch/eng/waterfalls-fall-from-their-heights/7747844' },
    { title: 'Byron’s Swiss Tour (1816), from Moore’s Letters and Journals', publisher: 'University of Alberta', url: 'https://sites.ualberta.ca/~dmiall/Travel/Byron_Oberland.htm' },
    { title: 'Lauterbrunnental (Glaciers online)', publisher: 'SwissEduc', url: 'https://www.swisseduc.ch/glaciers/earth_icy_planet/glaciers10-en.html?id=9' },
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
  flow: 20,
  notes: { height: 'From the lowest of the ten falls to the highest' },
  kind: 'Falls in a slot',
  rock: 'Limestone about 140 million years old',
  text: [
    {
      title: 'Inside the rock',
      text: [
        'You hear it before you see it, and then you still do not see it. The falls are inside the mountain. One stream drains the walls of the Eiger, Mönch and Jungfrau, 24 km² of them, half under ice and snow. It has sawn itself so deep into the limestone that in places no daylight reaches it. Down there it drops through ten falls, 140 m from the first to the last, around corners and through [kettles](plunge-pool) of its own making.',
        'Up to 20 m³/s come through in a thaw or a storm. In summer the water is white with rock flour, in autumn it clears. From December to March there is only a trickle under ice.',
      ],
    },
    {
      title: 'A mill in the glacier',
      text: [
        'Lukas Hottinger, a geologist from Basel, explained the slot like this. During the last ice age the valley was full of ice to the rim. Meltwater ran along the edge of the glacier and found a shaft down through it, a glacier mill, and at the bottom it bored into the rock. When the ice went, 15,000 to 20,000 years ago, the river simply went on in the same hole. The other streams of the valley, like the [Staubbach](staubbach), were left at the rim and fall over it in the open.',
        'The limestone began as lime mud in a shallow sea, about 140 million years ago. Later strata from farther south were pushed over it. The polished walls show the folds.',
      ],
    },
    {
      title: '20,200 tonnes a year',
      text: [
        'Hydraulic engineers at ETH Zürich worked out how much rock the stream carries through: about 20,200 tonnes a year, from clay to boulders. Limestone is soft next to that, and every stone that passes takes a little of it along. Most of the load ends up on the bottom of Lake Brienz.',
      ],
    },
    {
      title: 'A drum with stairs',
      text: [
        'The name is said to come from Trommelbach, a stream that sounds like a drum. The writer Friederike Brun was told so in 1799. Until 1877 people could reach only the lowest fall. Stairs and bridges followed by 1886, and in 1913 a lift in a sloping tunnel, 100 m up in a minute. The cabin of today is the third.',
        'One family has looked after the falls since the first stairs. One winter a grandson of the founder climbed beside the frozen water with a friend and found caves above that nobody had seen, and his father drilled on toward them. There are few lamps, on purpose. “It makes you more attentive because subconsciously you are a little afraid because of the dark,” the grandson told a reporter in 2002. He was 76 then and still scraped chewing gum off the path with his pocket knife.',
      ],
    },
  ],
  technical: [
    {
      title: 'A load of 20,200 tonnes',
      text: [
        'Limestone weighs about 2.7 tonnes a cubic meter, so the load is 20,200 / 2.7 = 7,500 m³. Spread over the 24 km² that is 0.31 mm a year, or 31 cm in a thousand years, taken off the Eiger, Mönch and Jungfrau. On average it is 55 tonnes a day, though a river like this does most of its carrying in the few weeks when it is high.',
      ],
    },
  ],
  see: ['staubbach', 'plunge-pool', 'sound', 'hanging-valley'],
  sources: [
    { title: 'Trümmelbach-Waterfalls (leaflet: general, drainage area, geology, development, literature)', publisher: 'Trümmelbachfälle (operator of the falls)', url: 'https://www.truemmelbachfaelle.ch/downloads/truemmelbach-waterfalls_english.pdf' },
    { title: 'Trümmelbach Waterfalls', publisher: 'Jungfrau Region Tourismus', url: 'https://jungfrauregion.swiss/en/summer/see-and-do/excursions/trip-destinations/truemmelbach-waterfalls/' },
    { title: 'Grindelwald–Lauterbrunnen: Über die Passhöhe der Kleinen Scheidegg (excursion leaflet)', publisher: 'swisstopo, Swiss Federal Office of Topography', url: 'https://www.swisstopo.admin.ch/dam/de/sd-web/eaHy-FjVyaAm/02-Grindelwald-Lauterbrunnen.pdf' },
    { title: 'Geology of the Trümmelbach Falls (L. Hottinger, University of Basel)', publisher: 'Trümmelbachfälle', url: 'https://truemmelbachfaelle.ch/e/geologie.html' },
    { title: 'Life springs from Trümmelbach Falls', publisher: 'SWI swissinfo.ch', url: 'https://www.swissinfo.ch/eng/life-springs-from-truemmelbach-falls/1288100' },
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
        'The Velino built its own dam. Its water is so full of lime that it leaves crusts of [travertine](travertine) wherever it goes, and at the edge above the Nera valley the crusts grew over thousands of years to a plate more than 100 m thick. Behind it the river lost itself in lakes and marshes on the plain of Rieti.',
        'In 271 BC the Roman statesman Manius Curius Dentatus is said to have had a channel cut through the plate. The marsh ran out over the edge, and there was the waterfall, 165 m in three steps. A study of the barrier says that the river had made a fall of 160 m here by itself long before, while the crusts were growing. The Roman one works as a drain to this day. It also goes on clogging itself, since the water still leaves its crusts in every channel anyone digs.',
      ],
    },
    {
      title: 'The first flood case in court',
      text: [
        'Dry fields for Rieti meant floods for Terni, just below. In 54 BC the people of Terni went to court and asked for the channel to be shut. Cicero spoke for Rieti. Geologists writing for the Italian survey call it the first lawsuit in history about the risk from a hydraulic work. Nothing was decided, and the quarrel went on for some 1,800 years, now and then with weapons.',
        'Every remedy was a new cut. The one of 1422, made over the furious objections of Terni, nearly started a war. Pope Paul III had another dug in the 1540s, and around 1600 the Roman channel was cleared again for Clement VIII, whose name is still on the top step. In 1787 the architect Andrea Vici was sent to cut slantwise across the second step. That gave the fall the shape it has now.',
        'A drawing by the young Leonardo da Vinci, dated 1473, shows a fall in a landscape a little like this one. Some scholars see the Marmore in it. There is no proof that he was here.',
      ],
    },
    {
      title: 'On at a signal',
      text: [
        'The steelworks of Terni took their first 5 m³/s in 1890, others followed, and in the 1920s the whole river was led into a tunnel. Since then the fall has been a matter of timetable. At set hours a signal sounds, the gates open, and within minutes a dry cliff turns into a river at full strength. Then it is shut off, and the water goes back to the [turbines](hydropower). In December 2026 the operators promised water on every day of 2027, winter weekdays included, for the first time.',
        'Before all that, the Velino brought 60 m³/s to the edge on average and up to 285 in a flood.',
      ],
    },
    {
      title: 'An endless April',
      text: [
        'Byron gave the Marmore several stanzas of Childe Harold. The famous line is “the hell of waters”. The exact one comes just after: the spray falls back as a rain without end, he says, and is “an eternal April to the ground”, and makes it all one emerald. The travertine around the fall is soft, wet and green, and it slides. After heavy rain in November 2012 the paths had to be made safe against falling rock.',
      ],
    },
    {
      title: 'Try it',
      text: [
        'The [Headworks](app:headworks) is the simulator’s own gatehouse. Close the gates, wait until the rock is dry, and open them again. That is the whole job at Terni.',
      ],
    },
  ],
  technical: [
    {
      title: 'Why nobody lets it run',
      formula: 'power',
      text: [
        '1,000 × 9.81 × 60 m³/s × 165 m = 97 MW. That is what the old mean flow is worth in pipes, less a tenth for the machines. The choice is the same every day: a waterfall or a power station.',
      ],
    },
  ],
  see: ['hydropower', 'travertine', 'paulo-afonso', 'trollhattan'],
  sources: [
    { title: 'La Cascata delle Marmore (Parco Fluviale del Nera)', publisher: 'Parks.it / Parco Fluviale del Nera', url: 'https://www.parks.it/parco.fluviale.nera/page.php?id=76' },
    { title: 'MARMORE, Cascata delle - Enciclopedia Italiana (1934)', publisher: 'Treccani', url: 'https://www.treccani.it/enciclopedia/cascata-delle-marmore_(Enciclopedia-Italiana)/' },
    { title: 'La Storia della Cascata delle Marmore', publisher: '165m Servizi Turistici (marmorefalls.it)', url: 'https://www.marmorefalls.it/ita/1/blog/1/la-storia-della-cascata-delle-marmore/' },
    { title: 'Orari e aperture (Cascata delle Marmore, official site)', publisher: 'Cascata delle Marmore official site (Comune di Terni concession)', url: 'https://cascatadellemarmore.info/orari-e-aperture/' },
    { title: 'Cascata delle Marmore, svolta storica nel 2027: per la prima volta il rilascio dell\'acqua 365 giorni l\'anno', publisher: 'Cascata delle Marmore official site (Comune di Terni concession)', url: 'https://cascatadellemarmore.info/cascata-delle-marmore-svolta-storica-nel-2027-per-la-prima-volta-il-rilascio-dellacqua-365-giorni-lanno/' },
    { title: 'Childe Harold\'s Pilgrimage, Canto IV (Project Gutenberg eBook 5131)', publisher: 'Lord Byron (primary text)', url: 'https://www.gutenberg.org/files/5131/5131-h/5131-h.htm' },
    { title: 'La cascata delle Marmore: uno straordinario scenario per artisti di ogni tempo (Mem. Descr. Carta Geol. d’It. 108, 2021)', publisher: 'ISPRA, Geological Survey of Italy', url: 'https://development.isprambiente.gov.it/resolveuid/4bac408f243544b58c689a277084a8fb' },
    { title: 'The Marmore travertine barrier (Carrara, 1995)', publisher: 'ENEA Open Archive', url: 'https://iris.enea.it/handle/20.500.12079/1348' },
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
        'On 20 June somebody opens a valve on the mountain, and one of the great falls of Europe begins. On 20 August it is closed again. For the rest of the year the Mardøla goes through a tunnel to the Grytten power station, and what comes over the edge is whatever the slope below the intake collects, which can be next to nothing.',
        'The longest free drop is 297 m. Add up all the steps and you get 655 or 705, depending on which article of the same encyclopedia you read. The rules for the water date from 1990: 2.5 m³/s until the end of July, 2.0 in August, and never more than the river would bring by itself. The radio called it tourist water in 1970, before there was any. In the valley the fall is known as the ghost.',
      ],
    },
    {
      title: 'The camp of 1970',
      text: [
        'Eikesdalen had already given water to one power scheme and had been promised that it would not be asked again. In June 1970 the parliament voted to take the Mardøla as well. On 25 July protesters stopped the road works up on the plateau, with tents and chains, and sat down in front of the machines. Some were students of philosophy from Oslo, around Sigmund Kvaløy. Others were farmers from the two villages below. One of them, Olav Utigard, 70 years old, had forged the chains. Around the tenth day forty young people came up from the jazz festival in Molde, which some of the farmers liked less.',
        'On 6 August several hundred people from the other side of the mountain, where the power station was to stand, marched up against the camp. One of their signs said “Hippies go home (if you have one)”. The police cleared the site that day, and a second camp on the 27th. The picture that everybody knows is from that last day: the philosopher Arne Næss, carried off by policemen and smiling. Ingrid Fadnes, who wrote the history of the campaign, points out that he was not one of its organizers and that the farmers are missing from the picture.',
        'It was the first civil disobedience for nature in Norway. It failed. The station has run since 1975. But in 1973 the country got its first plan for rivers that must be left alone, and the camp had a good part in that.',
      ],
    },
    {
      title: 'What it could be worth',
      text: [
        'After fifty years a license can be reviewed, and the villages have asked for that. An economist’s thesis of 2015 weighed the electricity against the visitors. The best of the cases it looked at gave the fall more water in the daytime and less at night in the high season. The power company would lose 18 percent more than under the plan of the energy directorate, and society would gain about twice as much. We found no decision.',
      ],
    },
    {
      title: 'Try it',
      text: [
        'The [Headworks](app:headworks) let you work the valve. For the kind of water that comes down here, thin and long, see [Staubbach](staubbach).',
      ],
    },
  ],
  technical: [
    {
      title: 'The price of a summer',
      formula: 'power',
      text: [
        'From the reservoir to the station the water would fall some 900 m. 2.3 m³/s over 62 days are 12.3 million m³. 12.3 × 10⁹ kg × 9.81 × 900 m = 1.1 × 10¹⁴ J, or 30 GWh, of which the turbines would get about nine tenths. The station makes 548 GWh in a mean year. So the two months cost it about one twentieth.',
      ],
    },
  ],
  see: ['hydropower', 'voringsfossen', 'gullfoss', 'trollhattan'],
  sources: [
    { title: 'Mardalsfossen', publisher: 'Store norske leksikon', url: 'https://snl.no/Mardalsfossen' },
    { title: 'The Mardalsfossen Waterfall (20.06-20.08)', publisher: 'Fjord Norway (regional tourist board)', url: 'https://www.fjordnorway.com/en/see-and-do/the-mardalsfossen-waterfall-2006-2008' },
    { title: 'Grytten kraftverk', publisher: 'Store norske leksikon', url: 'https://snl.no/Grytten_kraftverk' },
    { title: 'Grytten kraftverk', publisher: 'Statkraft', url: 'https://www.statkraft.no/kraftproduksjon/kraftverk/grytten-vannkraftverk/' },
    { title: 'Mardøla-aksjonen', publisher: 'Store norske leksikon', url: 'https://snl.no/Mard%C3%B8la-aksjonen' },
    { title: '40 år siden Mardøla-aksjonen', publisher: 'NRK', url: 'https://www.nrk.no/mr/40-ar-siden-mardola-aksjonen-1.7171984' },
    { title: 'Mardøla-aksjonen (Ingrid Fadnes), Mediehistorisk tidsskrift 2020 nr. 34', publisher: 'Mediehistorisk tidsskrift (journal)', url: 'https://medietidsskrift.no/wp-content/uploads/2020/12/MHT-2020-34-Fadnes-Mardola-IDO.pdf' },
    { title: 'Electricity or the environment? Better economic use of the water resources in the Grytten power plant (thesis, 2015)', publisher: 'Norwegian University of Life Sciences, record in FAO AGRIS', url: 'https://agris.fao.org/search/en/records/647480fb79cbb2c2c1b90d82' },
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
      title: 'A valley that took a wrong turn',
      text: [
        'Up on the Hardangervidda the Bjoreio runs through a wide, open valley. Then the ground stops. Below lies Måbødalen, narrow, steep and much younger, and the river drops 182 m into it, most of that in one last leap. The new valley has been gnawing its way back into the old one through several ice ages.',
        'It did not do it neatly. The fall does not come down at the end of the canyon but over the side of it. The geologist Inge Aarseth explains why. A river under a glacier is squeezed by the weight of the ice and need not follow the lowest line. This one was pushed up against the north flank of the old valley, found cracks there, and cut its canyon askew. A river in the open air would never have done that.',
      ],
    },
    {
      title: 'The almanac man',
      text: [
        'At four in the morning on 6 July 1821 the astronomer Christopher Hansteen left Maurset on the plateau with local guides to take bearings for the almanac. They had a surprise for him. They came out of the scrub on the edge of a vertical cleft, so narrow, he thought, that he could throw a stone across, and so deep that everything at the bottom looked blue. He had one of them hold him by the arm while he leaned out, “and he did not let go”, he reported, with an exclamation mark.',
        'To give readers an idea of the depth he took the spire of the Church of Our Lady in Copenhagen, 380 feet, times three, and arrived at about 1,200 feet, twice the real height. The learned world called him the discoverer of Vøringsfossen. The people who showed it to him had a way down past it, a staircase of loose stones with 124 bends and some 1,500 steps, and used it with packhorses.',
      ],
    },
    {
      title: 'Water by license',
      text: [
        'Most of the river now goes to the power stations at Sima. When the license was given in 1973, the sight of the fall counted for more than anything else in the bargain, and it got 12 m³/s from 1 June to 15 September. For the rest of the year there was no such rule. Then the salmon below went down in the 1990s. In some winters 30 to 40 percent of their nests in the gravel lay dry, and the eggs froze.',
        'Since 2004 temporary rules have moved a little water from summer to winter. A royal decree of June 2025 settled it: 10.5 m³/s in summer, 1 in winter and 1.5 in between. It was a trade between people who come to look and fish that do not. The spray zone by the fall is listed as a valuable habitat, too, and lives on the summer water.',
      ],
    },
    {
      title: 'The edge',
      text: [
        'Three people fell to their deaths here between 2009 and 2014. Until then nothing was fenced off. Platforms with railings opened from 2016 on, and in 2020 a steel bridge with 99 steps, 47 m long and 16 m higher on one side than on the other, was hung across the river right at the lip. You can now stand where Hansteen had himself held by the arm.',
      ],
    },
  ],
  technical: [
    {
      title: 'Hansteen’s church towers',
      text: [
        'A Danish foot was 0.314 m. Three spires of 380 feet make 1,140, which he rounded up to 1,200, or 377 m. The fall has 182. A stone dropped from the lip would have helped him: it takes 5.4 seconds for the last 145 m, and √(2 × 377 / 9.81) = 8.8 seconds would be needed for his. See [Measuring a waterfall](measuring).',
      ],
    },
    {
      title: 'A trade in water',
      formula: 'discharge',
      text: [
        'The step from 12 to 10.5 m³/s saves 1.5 m³/s for 107 days, 13.9 million m³. Spread over the other 258 days that is 0.6 m³/s, half or more of what must now run in winter.',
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
    { title: 'Måbødalen – geology (Inge Aarseth)', publisher: 'Kringom, University of Bergen and partners', url: 'https://kringom.no/en/hardanger-og-voss/eidfjord/mabodalen-geology' },
    { title: 'Denne utkikksplattformen skal redde liv', publisher: 'NRK, 6 July 2017', url: 'https://www.nrk.no/vestland/denne-utkikksplattformen-skal-redde-liv-1.13590537' },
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
        'The water is slight and the drop is only 20 m. People climb 140 m from the visitor center for the rock. It hangs around the fall in thick six-sided columns, dark and unusually regular, like the pipes of an organ. The name means black fall.',
        'About 300,000 years ago lava ran over the Skaftafell heath and filled an old riverbed. It cooled slowly, shrank and split. The cracks grew in at right angles to the surfaces where the heat was leaving, and since that was mostly the top and the bottom of the flow, the [columns](basalt-columns) stand on end. A river has since found its way back into the same place and is taking the lava out again.',
      ],
    },
    {
      title: 'Reading a column',
      text: [
        'In 2013 the geologist Lawrence Tanner published a paper on nothing but the surfaces of these columns. The sides carry stripes across, a few centimeters to a few decimeters apart. Each stripe is one step of the crack. It jumped that far, stopped, waited until the rock behind it had cooled, and jumped again. In each stripe there is a pattern like a feather, and the feather shows which way the crack ran.',
        'Where a column has parted straight across, the end shows something else, a ring inside the polygon, almost as wide as the column. Tanner puts that down to the last melt, squeezed about under the weight of the rock above. Under a microscope the crystals lie across the column, not along it.',
      ],
    },
    {
      title: 'The walk',
      text: [
        'The trail climbs through birch woods, 1.5 km to a viewpoint, passing two smaller falls. Hundafoss, the dogs’ fall, is named for farm dogs that were washed over it in high water. At Magnúsarfoss stands a turf hut with a generator in it, which gave the farm of Bölti its electricity from 1925 to 1973. The path crosses a footbridge in the ravine and leaves it by steps that are themselves pieces of basalt. Higher up are the turf farmhouse of Sel and, on both sides of the heath, the tongues of the glaciers.',
        'Skaftafell became a national park in 1967. Since 2008 it has been a corner of the much larger Vatnajökull National Park.',
      ],
    },
    {
      title: 'Columns in Reykjavík',
      text: [
        'It is often said that this fall gave the architect Guðjón Samúelsson the idea for the church Hallgrímskirkja and for the ceiling of the National Theatre. He did like basalt. He called the style of the theater the cliff style, and gave it imitation columns outside and in. The church parish says that its building recalls columnar basalt, mountains and glaciers. Neither names a particular waterfall, and we found no word of his that does.',
      ],
    },
  ],
  technical: [
    {
      title: 'A hanging column',
      formula: 'overhang',
      text: [
        'Take a column 0.5 m across that hangs free for 2 m. As a cylinder it has 0.39 m³, and at 2,900 kg/m³ it weighs 1.1 tonnes. All of that hangs on one joint of 0.2 m², a pull of about 57 kPa. Sound basalt holds a hundred times as much. A joint that frost has been working at does not. The sizes are ours, chosen for the sum.',
      ],
    },
  ],
  see: ['basalt-columns', 'latourell', 'skogafoss', 'dettifoss', 'morsarfoss'],
  sources: [
    { title: 'Svartifoss (Skaftafell)', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell/destination-svartifoss' },
    { title: 'Svartifoss - Sjónarsker - Sel (trail S2)', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell/svartifoss-sjonarsker-sel-s2' },
    { title: 'Svartifoss Waterfall (guide)', publisher: 'Perlan museum, Reykjavík', url: 'https://perlan.is/articles/svartifoss-waterfall-iceland-guide' },
    { title: 'Svartifoss Waterfall', publisher: 'Visit South Iceland (regional tourist board)', url: 'https://www.south.is/en/place/svartifoss-waterfall' },
    { title: 'Húsið og sagan (the building and its history)', publisher: 'Hallgrímskirkja', url: 'https://www.hallgrimskirkja.is/husi%C3%B0-og-sagan' },
    { title: 'Iceland\'s waterfalls', publisher: 'Visit Iceland (national tourist office)', url: 'https://www.visiticeland.com/article/iceland-waterfalls/' },
    { title: 'Svartifoss and other attractions in Skaftafell', publisher: 'Guide to Iceland', url: 'https://guidetoiceland.is/connect-with-locals/regina/svartifoss-waterfall-in-skaftafell-national-park' },
    { title: 'Surface Morphology of Basalt Columns at Svartifoss (Tanner, 2013), abstract', publisher: 'Journal of Geological Research, record in e-Marefa', url: 'https://search.emarefa.net/en/detail/BIM-475065-surface-morphology-of-basalt-columns-at-svartifoss-vatnajöku' },
    { title: 'Þjóðleikhúsið (the National Theatre building)', publisher: 'Leikminjasafn Íslands, Icelandic theater museum', url: 'https://leikminjasafn.is/safnkostur/leiklistarsaga/islensk-leikhus/thjodleikhusid/' },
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
        'In August 1810 the geologist Jens Esmark was in Telemark on his own account, looking for copper. The state silver mine at Kongsberg had nearly closed, and he had mines of his own. He had heard of a very high fall and brought a mercury barometer he had built himself. An old woman called Marlene led him up through the gorge to the edge, for a fee, and watched him read it.',
        'The reading at the top was right. But nobody could get down to the foot of the fall, so he took the lower one at a farm called Våer, some way down the valley, and supposed that the river between was nearly flat. It is not. He came out at about 270 m and wrote to Copenhagen that this was “the highest waterfall not only in Europe, but in the whole known world”. The vertical drop is 104 m. It is not even near the top of the Norwegian list.',
        'Two hundred years later his biographer Geir Hestmark and the county geologist went back to find out how he had gone wrong. In August 2010 the town celebrated the mistake for three days, with the fall turned on for an hour.',
      ],
    },
    {
      title: 'What the mistake was good for',
      text: [
        'The highest fall in the world had to be painted. Johannes Flintoe and Johan Christian Dahl did it, prints went around Europe, and people with money came to see for themselves. A hut for them at Krokan above the fall counts as one of the first tourist lodges in Norway. The flow of visitors lasted a century. Jules Verne came in the 1860s and later set the most dramatic scene of a novel on the edge of it.',
        'Esmark has a better claim to fame. He was the first to see that glaciers had once covered Norway. Norway’s national encyclopedia uses Rjukan as its example of a step that glaciers cut into a valley floor, so the man who mismeasured the fall also understood how it got there.',
      ],
    },
    {
      title: 'Into the pipes',
      text: [
        'The name comes from the Old Norse for the smoking one. In 1911 the smoke stopped. The water went to a new power station at Vemork, then the largest in the world, which made fertilizer out of air. One winter day in 1943 Norwegian saboteurs got into it and blew up part of the heavy-water works. The town and the works have been World Heritage since 2015.',
        'On most days now the rock is dry. Now and then the fall is let loose, and the hillside shakes. In the wet summer of 2007 a big block came down and has been lying in the riverbed since, a few meters from the lip.',
      ],
    },
    {
      title: 'Mari’s path',
      text: [
        'The path beside the fall is Maristien, Mari’s path. As the national encyclopedia tells the story, she was a poor herd girl who met a rich farmer’s son there in secret. One stormy night he fell, and she grieved at the spot until it took her as well. The tourist office prints a version from a newspaper of 1921 in which he has a name, Øystein. There are others.',
      ],
    },
  ],
  technical: [
    {
      title: 'Esmark’s barometer',
      text: [
        'Near the ground the mercury drops about 1 mm for every 11 m you climb. For a fall of 104 m that makes 9 mm, and for the 270 m that Esmark reported 25. His instrument was good enough. The 166 m he had too many were real, too, only they belonged to the river below the fall. See [Measuring a waterfall](measuring).',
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
    { title: 'Målefeilen som skapte en næring', publisher: 'GEO (geo365.no), 3 July 2014', url: 'https://geo365.no/?p=5540' },
  ],
}

const trollhattan: Fall = {
  id: 'trollhattan',
  title: 'Trollhättan Falls',
  subject: 'falls',
  summary: 'The falls of Sweden’s largest river, led into pipes, and switched on again for visitors.',
  place: 'Trollhättan, Västra Götaland, Sweden',
  region: 'europe',
  at: [58.2817, 12.2783],
  river: 'Göta',
  height: 32,
  notes: { height: 'What the power station uses. The falls were a row of steps over the same distance.' },
  kind: 'Cascade, now behind gates',
  text: [
    {
      title: 'A waterfall with opening hours',
      text: [
        'In July 2026 there was a waterfall in Trollhättan at noon, at two, four, six and eight, and at eleven at night, on three days. For the rest of the year there was a dry gorge. A loudspeaker announces it, the gates open, and 300 m³/s go down the bed. Thousands of people stand on the banks and on the Oscar Bridge and watch a river arrive.',
        'If you miss it you have to hope for a wet year. The gates also open when the great lake upstream gets too full, and nobody can say when. [Mardalsfossen](mardalsfossen) in Norway gets a whole season, [Marmore](marmore) in Italy a timetable for most of the year.',
      ],
    },
    {
      title: 'What was here',
      text: [
        'The Göta drains Vänern, the largest lake in Sweden, and that lake collects the water of an area a tenth the size of the country. On average it carries 550 m³/s, more than any other Swedish river. At Trollhättan all of that went down a staircase of rock, and the biggest step was called Hell Fall. Ships had no way past. In 1064 the Norwegian king Harald Hardrada is said to have dragged sixty of them around on land. In the 1700s it took up to 900 horses to haul the goods past.',
        'Christopher Polhem, the great engineer of the time, tried to build locks and had to give up. In 1800 they were ready at last, blasted out of the rock beside the falls. Hans Christian Andersen came through on a steamer and had three hours to look while it climbed. In his book of 1851 he tried the sea, he tried “effervescing champagne” and “boiling milk”, and then he gave up on words. The local boys who had offered themselves as guides, he noted with satisfaction, had also gone quiet.',
      ],
    },
    {
      title: 'The first state power station',
      text: [
        'In 1910 the Swedish state opened its first hydroelectric plant here, Olidan. The board set up to build it took the name of the thing it was using up. It is the energy company Vattenfall today, and that means waterfall. By 1921 Olidan had 13 turbines. By the end of the 1930s so much of the river ran through turbines that the bed got water only on some Sundays, when nobody needed the power.',
        'In the spring of 1959 there was more water in the lake than the stations could use. The town’s tourist association had an idea. On 15 June the company let the falls run for three times two hours, and 40,000 people came in 10,000 cars, to a town of 30,000. They have been doing it every year since. A historian who has studied the day points out that dams were becoming unpopular just then, and that it did the company no harm to be the one who gives you back the waterfall.',
      ],
    },
  ],
  technical: [
    {
      title: 'The price of a show',
      formula: 'power',
      text: [
        'With a head of 32 m, 300 m³/s are worth 94 MW. The Olidan station takes 280 m³/s and makes 84 MW of it. So as long as the falls run, they cost about one Olidan. If a show lasts a quarter of an hour, that is around 21 MWh.',
      ],
    },
  ],
  see: ['mardalsfossen', 'marmore', 'hydropower', 'rjukanfossen', 'rhine', 'venta'],
  sources: [
    { title: 'The Day of the Waterfall: tourism, identity, and gender at the Trollhättan hydropower plant (Zimmer, 2021)', publisher: 'Environment & Society Portal, Rachel Carson Center', url: 'https://www.environmentandsociety.org/printpdf/9372' },
    { title: 'Trollhättan waterfalls', publisher: 'West Sweden Tourist Board', url: 'https://www.vastsverige.com/en/trollhattan-vanersborg/produkter/trollhattan-waterfalls/' },
    { title: 'Power plants: Olidan', publisher: 'Vattenfall', url: 'https://powerplants.vattenfall.com/olidan' },
    { title: 'Slussarnas historia (history of the locks, in Swedish)', publisher: 'Swedish Transport Administration', url: 'https://bransch.trafikverket.se/contentassets/d67d6580c3484b2d894e506481c139dd/slussarnas-historia.pdf' },
    { title: 'H. C. Andersen, Pictures of Sweden (1851)', publisher: 'Project Runeberg', url: 'https://runeberg.org/pictswed/02.html' },
  ],
}

const venta: Fall = {
  id: 'venta',
  title: 'Venta Rapid (Ventas Rumba)',
  subject: 'falls',
  summary: 'Two meters high, 249 wide, and famous for fish caught in the air.',
  place: 'Kuldīga, Latvia',
  region: 'europe',
  at: [56.9683, 21.9794],
  river: 'Venta',
  height: 2,
  width: [240, 270],
  notes: { height: '1.6 to 2 m, depending on the river. It goes down as the river goes up, and in a flood it can vanish.', width: 'Usually given as 249 m. In a flood 270. One tourist page says 100 to 110.' },
  kind: 'Block, a low step or rapid',
  rock: 'Dolomite',
  text: [
    {
      title: 'The widest in Europe',
      text: [
        'The step is about as high as a door. What makes it worth a line in the record books is the other direction. It runs right across the Venta, 249 m in the middle of summer and some 270 when the river is up. The [Rhine Falls](rhine) have 150.',
        'The lip is a layer of hard dolomite with softer dolomite below it. The river eats out the soft layer, the hard one hangs over for a while and breaks. It is what [Niagara](niagara) does, at a hundredth of the size. The current is strongest in the middle, so the middle has gone back farthest and the line across the river is bent.',
      ],
    },
    {
      title: 'Fish out of the air',
      text: [
        'In April the vimba come up from the Baltic to spawn. They are a kind of bream. If the river is high, they swim over the step. If not, they jump. Hundreds are in the air on a good day, and many of them fall back. In earlier times there were salmon too.',
        'Nobody needed a net. People here hung baskets along the lip and let the fish that jumped short fall in. The first papers about it are from the end of the 17th century, and German encyclopedias passed it on as a wonder: a town in Courland where fish are caught in the air. Tourist guides say that Duke Jacob invented the baskets. The historian Mārīte Jakovļeva of the national museum cites an ethnographer who thought the custom medieval at least.',
      ],
    },
    {
      title: 'Who got the catch',
      text: [
        'She has also found out how it was run. Around 1720 there were some 70 peasant farms on the duke’s estate, and each had to set up one basket. The fish of the first day went to the poor of the town, Latvian and German. The second day was the pastor’s, the third belonged to the duke’s officials. From the fourth day on everything went to the court.',
        'Every trade had its oath, and the watchman at the falls had one as well. The one of 11 June 1761 is kept in the national archive, and it is in Latvian, where most are in German. He swore to look after the fish baskets so that there would be no thieving and no harm to his gracious lord.',
        'Photographs from the 1920s and 30s show the falls still full of baskets, by then in private stretches. Today it is forbidden to catch the vimba that jump. Farther off people may fish for them, but there was a rule that nobody does it on a Tuesday. That is the fish’s day off, said the radio.',
      ],
    },
    {
      title: 'Boats',
      text: [
        'No boat got over the step. Goods had to be unloaded, carried through Kuldīga and loaded again, and the town lived well on that. A canal around the falls was begun in the 17th century and given up, since the dolomite was too hard, and blasting it broke the houses nearby. The ditch is still there. In 2023 the old town became a World Heritage site. In the same year reeds and weeds were cleared from three kilometers of river, several thousand cubic meters of them, so that the fish have clean gravel to spawn on.',
      ],
    },
  ],
  technical: [
    {
      title: 'A jump of two meters',
      formula: 'jet',
      text: [
        'To rise 2 m a body has to leave the water at 6.3 m/s, or 23 km/h, straight up. For 1 m it needs 4.4 m/s. That is the use of a little flood: when the pool below comes up faster than the lip above, half the height is gone and the fish needs 30 percent less speed. The fish that jumps at the right hour beats the fish that jumps harder.',
      ],
    },
  ],
  see: ['rhine', 'retreat', 'trollhattan', 'khone', 'celilo', 'niagara'],
  sources: [
    { title: 'Ventas rumbā sākusies vimbu lēkšana (the vimba start to jump, 24 April 2023)', publisher: 'Latvian Public Media (LSM)', url: 'https://www.lsm.lv/raksts/dzive--stils/vide-un-dzivnieki/24.04.2023-ventas-rumba-sakusies-vimbu-leksana.a506121/' },
    { title: 'Kuldīgā atjauno Ventas straujteces (rapids restored, 5 October 2023)', publisher: 'Latvian Public Media (LSM)', url: 'https://www.lsm.lv/raksts/zinas/latvija/05.10.2023-kuldiga-ar-aizauguma-likvidesanu-atjauno-ventas-straujteces.a526640/' },
    { title: 'Divas nelegāli noķertas vimbas (two illegal vimba)', publisher: 'Latvian Radio (LSM)', url: 'https://www.lsm.lv/raksts/dzive--stils/vide-un-dzivnieki/divas-nelegali-nokertas-vimbas-makskerniekam-izmaksajusas-290-eiro.a177666/' },
    { title: 'Ventas Rumba (Venta Rapids)', publisher: 'Wondermondo', url: 'https://wondermondo.com/ventas-rumba-venta-rapids' },
    { title: 'Kuldīga', publisher: 'Hanseatic League', url: 'https://www.hanse.org/en/hanse/kuldiga' },
    { title: 'The Venta waterfall', publisher: 'Latvian Country Tourism Association', url: 'https://www.celotajs.lv/en/e/ventasrumba' },
    { title: 'The Venta Waterfall', publisher: 'Latvia Travel', url: 'https://www.latvia.travel/en/sight/venta-waterfall' },
  ],
}

const morsarfoss: Fall = {
  id: 'morsarfoss',
  title: 'Morsárfoss',
  subject: 'falls',
  summary: 'Iceland’s highest fall, which nobody had seen before 2007 because there was ice in front of it.',
  place: 'Skaftafell, Vatnajökull National Park, Iceland',
  region: 'europe',
  at: [64.1124, -16.8848],
  river: 'Meltwater of Vatnajökull',
  height: [227, 240],
  notes: { height: 'First put at 240 m or more, then measured at 228. The foot is ice, so the figure can change.' },
  kind: 'Plunge onto a glacier',
  rock: 'Lava and tuff, up to 5 million years old',
  names: 'Fall of the Morsá, the river of the valley',
  text: [
    {
      title: 'A new number one',
      text: [
        'For many years Glymur was the highest fall in Iceland, at 198 m. Then a rival came out from behind a glacier. Morsárjökull is one of the tongues of the great ice cap Vatnajökull. It used to come down over a cliff as one thick fall of ice. As the ice got thinner the cliff showed through it, and in 2007 there was a waterfall to be seen on it, longer than any on the maps.',
        'The first estimate was no less than 240 m. Nobody was keen to stand below it with a tape, since the edge of the glacier drops blocks of ice down the same wall. Now 228 m is the figure most people use. Some still say 240.',
      ],
    },
    {
      title: 'Hard to look at',
      text: [
        'It is a thin thing, a strand of meltwater on a dark wall, with others beside it. There is ice above it and ice below. The nearest good view on foot is from the ridge of Kristínartindar, 6 km away, and you should bring binoculars. A trail of 19.5 km goes up the valley to the lake in front of the glacier. There you can hear ice falling in summer. Photographers go by helicopter. One collector of waterfalls looked at the pictures, saw “a rather tiny stream” and stayed home. A record alone does not make a [Skógafoss](skogafoss).',
      ],
    },
    {
      title: 'The glacier that comes apart',
      text: [
        'Morsárjökull is 3.5 km long and has two arms. The eastern one lost its link with the ice cap around 1940. Ice still falls down to it over the cliff. The western one hangs on, but only in part.',
        'In the same year in which the fall was noticed, on 20 March 2007, a piece of the mountain came down as well. The scar is 330 m high. Rock spread over a fifth of the glacier, 720,000 m², and in April there was more. It has been riding down the valley on the ice ever since. Walls that ice has leaned on for a long time become loose when it goes. When the geologists who mapped the slide gave a talk about it, they ended with a question: do we have to be concerned about more of them? Their answer was one word, yes.',
      ],
    },
    {
      title: 'What comes next',
      text: [
        'If the ice at the foot sinks, the fall gets longer, a meter for every meter. It could beat its own record without doing a thing. But it lives on the melting of the ice above, and that is running out too. In the end there will be a bare cliff with a brook that depends on rain, like the falls that older glaciers left behind. [Hanging valley](hanging-valley) shows how that ends. [Svartifoss](svartifoss), in the same park, needs no ice.',
      ],
    },
  ],
  technical: [
    {
      title: 'Two heights and a watch',
      formula: 'free-fall',
      text: [
        'You can measure a cliff like this with a watch, at least roughly. A block of ice that breaks off at the top and falls free for 228 m is down after 6.8 s. From 240 m it takes 7.0 s. The two figures that people argue about are a fifth of a second apart. Seen from the ridge, the sound of the block arrives 18 s after you see it land.',
      ],
    },
  ],
  see: ['svartifoss', 'hanging-valley', 'blood-falls', 'measuring', 'sutherland', 'nansen'],
  sources: [
    { title: 'Morsárfoss travel guide', publisher: 'Guide to Iceland', url: 'https://guidetoiceland.is/travel-iceland/drive/morsarfoss' },
    { title: 'The Morsárjökull rock avalanche in the southern part of the Vatnajökull glacier (Sæmundsson et al., 2008)', publisher: 'SEDIBUD workshop, University of Colorado', url: 'https://csdms.colorado.edu/w/images/ThorsteinnSaemundsson.pdf' },
    { title: 'Morsárjökull (trail M2)', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell/m2-morsarjokull' },
    { title: 'Mass movements on outlet glaciers in Iceland (Sæmundsson and Margeirsson, 2016)', publisher: 'European Geosciences Union', url: 'https://meetingorganizer.copernicus.org/EGU2016/EGU2016-4704.pdf?pdf' },
    { title: 'Morsárfoss', publisher: 'European Waterfalls', url: 'https://www.europeanwaterfalls.com/waterfalls/morsarfoss/' },
    { title: 'Morsárfoss (18 March 2026)', publisher: 'Rajan Parrikar Photo Blog', url: 'https://blog.parrikar.com/2026/03/18/morsarfoss/' },
  ],
}

export const europe: readonly Fall[] = [
  skogafoss, dettifoss, seljalandsfoss, gullfoss, plitvice, rhine, gavarnie, krimml, highForce, staubbach, trummelbach, marmore, mardalsfossen, voringsfossen, svartifoss, rjukanfossen, trollhattan, venta, morsarfoss]
