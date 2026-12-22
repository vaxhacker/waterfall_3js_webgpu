import type { Entry } from './entry'

const retreat: Entry = {
  id: 'retreat',
  title: 'How a waterfall moves upstream',
  subject: 'rock',
  summary: 'A fall eats its way back into the land and leaves a gorge behind it.',
  text: [
    {
      title: 'A step on the move',
      text: [
        'Water wears the lip of a fall and the rock under it. Pieces come off, and the whole step shifts a little way upstream. What it leaves behind is a gorge. The [falls at Niagara](niagara) have gone back about 11 km in some 12,000 years.',
      ],
    },
    {
      title: 'Hard rock on soft',
      text: [
        'The schoolbook picture comes from Niagara. A thick cap of hard dolostone lies on soft shale. The shale wears back first and leaves the cap hanging over a notch, until the cap breaks and falls. [High Force](high-force) and [Hukou](hukou) work in the same way.',
        'The picture may be wrong about the breaking. Yuichi Hayakawa and Yukinori Matsukura worked out how far the cap at the Horseshoe could hang before its own weight snapped it. They got 20 to 44 m. The notch there is no deeper than about 10. They think the face loses one block after another and hardly ever a great slab. The diagram lets you run it both ways.',
      ],
    },
    {
      title: 'Fast and slow',
      text: [
        'Between 1842 and 1905 the crest of the Horseshoe went back about 1.5 m a year. Now that power stations take much of the water, the figure is nearer 10 cm.',
        'It has changed pace before. Shells from the gorge show that the fall hardly moved from about 10,500 to 5,500 years ago. In that time the upper Great Lakes drained to the sea by another way and the river was small.',
      ],
    },
    {
      title: 'All at once',
      text: [
        'Some falls do most of their moving in a few days. The canyon below [Dettifoss](dettifoss) was cut mainly by three great floods, which drove the falls back as much as 2 km at a time. [Dry Falls](dry-falls) went 32 km in the [Ice Age floods](great-floods).',
        'A few go the other way. Where water lays down [travertine](travertine), the step builds up.',
      ],
    },
  ],
  technical: [
    {
      title: 'When would the cap break?',
      formula: 'overhang',
      text: [
        'The cap is treated as a beam held at one end. At Horseshoe Falls it is 30 m thick. Rock with joints in it has a strength in tension of 1 to 4.99 MPa at this size. The weaker figure gives √(30 × 1 / (3 × 0.025)) = 20 m and the stronger 44.7 m. The paper prints 19.8 to 44.3.',
      ],
    },
    {
      title: 'Speed from dated places',
      text: [
        'The time scale joins five places. The fall stood at the escarpment 12,500 years ago, at Niagara Glen 10,500, above the Glen 5,500 and at the Whirlpool 4,500. Between them it is moved at a steady rate: 1.4 m a year, then 0.24, 1.0 and 1.3.',
        'The ages are radiocarbon years, which are not quite calendar years. The distances up to the Whirlpool are 2.8, 4 and 5 km. They were measured on a map for this diagram and are not published figures.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'The cap is taken as one sound beam under its own weight. The curve of the crest, the load of the river and the open joints are not counted. The blocks in the diagram fall on a regular beat. Real ones do not.',
      ],
    },
  ],
  diagram: 'retreat',
  scenes: ['Niagara · Horseshoe Falls', 'Under the Overhang'],
  see: ['niagara', 'plunge-pool', 'knickpoint', 'great-floods', 'behind-the-fall', 'high-force'],
  sources: [
    { title: 'Stability analysis of waterfall cliff face at Niagara Falls', publisher: 'University of Tsukuba', url: 'https://tsukuba.repo.nii.ac.jp/record/21252/files/EG_116-1.pdf' },
    { title: 'Rate of recession of Niagara Falls, Bulletin 306', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/bul/0306/report.pdf' },
    { title: 'Postglacial recession of Niagara Falls in relation to the Great Lakes', publisher: 'Quaternary Research', url: 'https://www.cambridge.org/core/journals/quaternary-research/article/postglacial-recession-of-niagara-falls-in-relation-to-the-great-lakes/FC56A16E640A0849212C198B9EAB4286' },
    { title: 'Deglaciation and formation of a knickpoint: Niagara Falls', publisher: 'Carleton College', url: 'https://serc.carleton.edu/vignettes/collection/25474.html' },
    { title: 'Preservation and Enhancement of the American Falls at Niagara (IJC report)', publisher: 'International Joint Commission', url: 'https://legacyfiles.ijc.org/publications/N7.pdf' },
    { title: 'The retrogressive erosion rate at Hukou waterfall, Yellow River and the relation to the Hancheng Fault', publisher: 'Seismology and Geology (journal), 2016', url: 'https://www.dzdz.ac.cn/EN/Y2016/V38/I4/911' },
    { title: 'High Force geosite', publisher: 'North Pennines National Landscape', url: 'https://northpennines.org.uk/location/high-force-geosite/' },
    { title: 'Floods created home of Europe\'s biggest waterfall, study shows', publisher: 'University of Edinburgh release via ScienceDaily', url: 'https://www.sciencedaily.com/releases/2015/02/150209161429.htm' },
    { title: 'Deeply incised canyon created by just three flash floods', publisher: 'GFZ German Research Centre for Geosciences', url: 'https://www.gfz.de/en/press/news/details/deeply-incised-canyon-created-by-just-three-flash-floods' },
    { title: 'Ice Age Floods in Washington', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/file/8449' },
  ],
}

const columns: Entry = {
  id: 'basalt-columns',
  title: 'Basalt columns',
  subject: 'rock',
  summary: 'How a sheet of lava cracks into a wall of pillars, with nobody carving it.',
  text: [
    {
      title: 'Cracks that share the work',
      text: [
        'Lava shrinks as it cools. A thick flow cannot shrink in one piece, so it cracks. The cracks start at the surfaces that cool first and work inward one short step at a time. Seen from above they join into a net, and each mesh of the net becomes a column. Most have about six sides.',
        'The steps leave marks like chisel cuts across the face of a column. From their size geologists can work out how fast the cracks went.',
      ],
    },
    {
      title: 'Slow cooling, thick columns',
      text: [
        'Quick cracks make thin columns and slow cracks thick ones. Lucas Goehring, L. Mahadevan and Stephen Morris measured columns in Washington, British Columbia and on the island of Staffa, and they grew their own in the laboratory. A thick cake of wet cornstarch splits into columns as it dries. The same rule fits the lava and the starch.',
        'Deep in a flow, water does much of the cooling. It seeps down the cracks, boils and carries the heat away.',
      ],
    },
    {
      title: 'Columns and waterfalls',
      text: [
        '[Svartifoss](svartifoss) falls in front of a dark curtain of columns, and [Latourell](latourell) drops past a wall of them. The cracks are also the weak places in the rock. At [Dry Falls](dry-falls) the Ice Age floods pulled out block after block along them.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'Many scenes in the simulator stand on basalt columns. [Latourell Falls](scene:Latourell Falls) is the nearest to a real place. In [Hailstone](scene:Hailstone) the columns stand like black pillars in a storm.',
      ],
    },
  ],
  technical: [
    {
      title: 'Width and speed',
      formula: 'columns',
      text: [
        'Cracks that move in at 6.15 m a year leave columns 0.3 × 6.5 × 10⁻⁷ × 31,557,600 / 6.15 = 1.0 m across. Columns of 0.5 m need 12.3 m a year and columns of 2 m need 3.1. At 6.15 m a year one front would take 3.3 years to pass through 20 m of lava.',
        'The number 0.3 is known only to within 0.2 either way. Judged from its width alone, a column may have formed at anything from a third of the speed given here to five thirds of it.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'The speed is taken as steady. Near the top and bottom of a real flow the cracks start fast and slow down, so the columns there grow wider with depth. The diagram draws a tidy net of six-sided cells. Real nets are less regular.',
      ],
    },
  ],
  diagram: 'columns',
  scenes: ['Latourell Falls', 'Hailstone', 'First Snow'],
  see: ['svartifoss', 'latourell', 'multnomah', 'dry-falls', 'palouse', 'retreat'],
  sources: [
    { title: 'Nonequilibrium scale selection mechanism for columnar jointing', publisher: 'Proceedings of the National Academy of Sciences', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2615021/' },
    { title: 'Svartifoss (Skaftafell)', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/skaftafell/destination-svartifoss' },
    { title: 'Svartifoss Waterfall (guide)', publisher: 'Perlan museum, Reykjavík', url: 'https://perlan.is/articles/svartifoss-waterfall-iceland-guide' },
    { title: 'Oregon Geology, vol. 46, no. 9 (field trip guide)', publisher: 'Oregon Department of Geology and Mineral Industries', url: 'https://pubs.oregon.gov/dogami/og/OGv46n09.pdf' },
    { title: 'The Channeled Scablands of Eastern Washington: The Geologic Story of the Spokane Flood', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/gip/70007447/report.pdf' },
  ],
}

const hangingValley: Entry = {
  id: 'hanging-valley',
  title: 'Hanging valleys',
  subject: 'rock',
  summary: 'Side valleys that end in the air, and why so many mountain falls start from one.',
  text: [
    {
      title: 'Two glaciers, two depths',
      text: [
        'Glaciers join one another as rivers do. A thick glacier in the main valley cuts deeper than a thin one coming in from the side. When the ice melts, the floor of the side valley is left high on the wall of the main one. Its stream has to jump.',
      ],
    },
    {
      title: 'Where to see one',
      text: [
        '[Bridalveil Fall](bridalveil) is a clear case. [Yosemite Falls](yosemite) comes from another hanging valley on the far side of the same one. [Takakkaw](takakkaw) runs off the end of a U-shaped valley fed by the Daly Glacier.',
        '[Rjukanfossen](rjukanfossen) goes over a step that glaciers cut across the valley itself. [Sutherland Falls](sutherland) spills from a bowl that ice scooped out high on a mountain wall.',
      ],
    },
    {
      title: 'Hung without ice',
      text: [
        'Other things can cut a stream off short. The [Ice Age floods](great-floods) steepened the walls of the Columbia Gorge, and side streams like the one at [Multnomah](multnomah) have fallen off the edge since. The sea did it at [Skógafoss](skogafoss) and [Seljalandsfoss](seljalandsfoss). Both drop from old sea cliffs that now stand kilometers inland.',
      ],
    },
  ],
  technical: [
    {
      title: 'How high is the step?',
      formula: 'free-fall',
      text: [
        'The height of a hanging fall shows roughly how much deeper one glacier cut than the other. At Bridalveil that is about 189 m. Without air the water would arrive after √(2 × 189 / 9.81) = 6.2 seconds at 61 m/s. The creek is small, so most of it arrives as [spray](spray) instead.',
      ],
    },
  ],
  scenes: ['Yosemite Falls', 'Sutherland Falls'],
  see: ['bridalveil', 'yosemite', 'takakkaw', 'sutherland', 'rjukanfossen', 'knickpoint'],
  sources: [
    { title: 'U-shaped valleys, fjords and hanging valleys', publisher: 'National Park Service', url: 'https://home.nps.gov/articles/ushapedvalleysfjordshangingvalleys.htm' },
    { title: 'Geology, Yosemite National Park', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/learn/nature/geology.htm' },
    { title: 'Takakkaw Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/takakkaw-falls' },
    { title: 'foss', publisher: 'Store norske leksikon', url: 'https://snl.no/foss' },
    { title: 'Sutherland Falls, Southland, New Zealand', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Sutherland-Falls-27' },
    { title: 'A Self-Guided Tour of the Geology of the Columbia River Gorge, Open File Report 2004-7', publisher: 'Washington Division of Geology and Earth Resources (copy at Washington State Digital Archives)', url: 'https://digitalarchives.wa.gov/do/3f9f3cf42d5d9798ec01a643a13f9f2c.pdf' },
    { title: 'Stjórnunar- og verndaráætlun Skógafoss', publisher: 'Environment Agency of Iceland', url: 'https://ust.is/library/Skrar/Stj%c3%b3rnunar-%20og%20verndar%c3%a1%c3%a6tlun-Sk%c3%b3gafoss.pdf' },
    { title: 'Seljalandsfoss and Gljúfrabúi', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.katlageopark.com/geosites/mainly-geology/seljalandsfoss-gljufrabui/' },
  ],
}

const travertine: Entry = {
  id: 'travertine',
  title: 'Travertine',
  subject: 'rock',
  summary: 'Falls that build themselves out of the stone dissolved in their water.',
  text: [
    {
      title: 'Stone out of water',
      text: [
        'Water with carbon dioxide in it can dissolve limestone. When it comes out into the open the gas escapes, as it does from a bottle with the top off. The water can no longer hold all of its lime, and the rest settles as new stone. The stone is called travertine or tufa.',
      ],
    },
    {
      title: 'Why it grows at the edge',
      text: [
        'Splashing lets the gas out fastest, so a small step in the bed gathers stone and becomes a bigger one. Hydrologists followed a creek in Virginia from its spring. Its water was ready to drop stone for a long way and did not. The stone began to form at the crest of a 20 m fall, and it formed fastest at the fall itself.',
        'At [Plitvice](plitvice) moss, algae and bacteria help. The barriers there gain around a centimeter a year and hold back a stair of lakes.',
      ],
    },
    {
      title: 'What a flood takes back',
      text: [
        'New stone is weak. In 1910 a flood cut a notch about 9 m deep in the lip of [Havasu Falls](havasu). In 2008 another moved the creek and left a neighboring fall dry. A study of Plitvice in 2021 found that the barriers have lately been losing more than they gain.',
      ],
    },
    {
      title: 'Elsewhere',
      text: [
        '[Kuang Si](kuang-si) in Laos pours off a mass of travertine several hundred meters wide. At [Ouzoud](ouzoud) it hangs from the walls. [Marmore](marmore) in Italy leaves a crust on everything it wets, though people led the river over that edge.',
      ],
    },
  ],
  technical: [
    {
      title: 'The chemistry',
      formula: 'travertine',
      text: [
        'Read from right to left, this is how limestone dissolves. Read from left to right, it is how travertine forms. For every 100 g of new stone, 44 g of carbon dioxide has to leave the water. The masses come from the atoms: 40 + 12 + 48 for CaCO₃ and 12 + 32 for CO₂.',
      ],
    },
    {
      title: 'How plants help, and do not',
      text: [
        'Plants in the water take up carbon dioxide, which should help the stone along. In the Virginia creek the tumbling water let out so much more that the plants made no real difference.',
      ],
    },
  ],
  scenes: ['Plitvice Lakes', 'Havasu Falls'],
  see: ['plitvice', 'havasu', 'kuang-si', 'ouzoud', 'marmore', 'white-water'],
  sources: [
    { title: 'The chemical evolution of a travertine-depositing stream', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/chemical-evolution-a-travertine-depositing-stream-geochemical-processes-and-mass' },
    { title: 'Age and growth of the tufa barriers', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/en/natural-and-cultural-heritage/natural-heritage/tufa/age-and-growth-of-the-tufa-barriers/' },
    { title: 'Hydrological System of the Plitvice Lakes: Trends and Changes in Water Levels, Inflows, and Losses (Radišić et al., 2021)', publisher: 'Hydrology (MDPI); University of Rijeka and Plitvice Lakes National Park authors', url: 'https://www.mdpi.com/2306-5338/8/4/174' },
    { title: 'Travels in Geology: Havasu Canyon: Land of blue-green water', publisher: 'EARTH Magazine (American Geosciences Institute)', url: 'https://www.earthmagazine.org/article/travels-geology-havasu-canyon-land-blue-green-water/' },
    { title: 'When the Blue-Green Waters Turn Red: Historical Flooding in Havasu Creek, Arizona (WRIR 96-4059)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/wri/1996/wri96-4059/pdf/WRIR96-4059.pdf' },
    { title: 'Inventory and Enhancement of Geological Heritage in the Ouzoud Syncline (M\'Goun UNESCO Geopark, Central High Atlas, Morocco)', publisher: 'MDPI Proceedings', url: 'https://www.mdpi.com/2504-3900/87/1/12' },
    { title: 'Distribution and Character of Karst in the Lao PDR (Acta Carsologica 38/1, 2009)', publisher: 'Acta Carsologica (Kevin Kiernan)', url: 'https://ojs.zrc-sazu.si/carsologica/article/download/137/127/266' },
    { title: 'MARMORE, Cascata delle - Enciclopedia Italiana (1934)', publisher: 'Treccani', url: 'https://www.treccani.it/enciclopedia/cascata-delle-marmore_(Enciclopedia-Italiana)/' },
  ],
}

const greatFloods: Entry = {
  id: 'great-floods',
  title: 'Great floods',
  subject: 'rock',
  summary: 'Lakes behind dams of ice, and the canyons they cut in a few days.',
  text: [
    {
      title: 'A lake that lifted its dam',
      text: [
        'Late in the last ice age a tongue of ice lay across a river valley in northern Idaho. Behind it the water rose to make Glacial Lake Missoula, which held 2,500 km³. Ice floats. When the lake was about 600 m deep at the dam, the water began to lift the ice and ran out under it. The tunnel grew until the whole lake went.',
        'Then the ice moved forward again and the lake refilled. This happened dozens of times, and probably more than a hundred.',
      ],
    },
    {
      title: 'What it did on the way',
      text: [
        'The water crossed eastern Washington, stripped the soil and tore at the lava underneath. The bare country it left is called the Channeled Scabland. [Dry Falls](dry-falls) and the canyon of [Palouse Falls](palouse) are part of it. Farther on, the floods steepened the gorge where [Multnomah](multnomah) and [Latourell](latourell) now fall.',
      ],
    },
    {
      title: 'Nobody believed it',
      text: [
        'J Harlen Bretz put the idea forward in the 1920s. A flood that size sounded like something out of legend, and he had no source for the water. Joseph Pardee knew of the old lake in Montana. The two halves of the story were accepted only after decades.',
      ],
    },
    {
      title: 'Not the only ones',
      text: [
        'The Bonneville Flood came from a huge forerunner of the Great Salt Lake. It scoured the canyon of the Snake River and left [Shoshone Falls](shoshone) in its floor. In Iceland volcanoes under the ice have sent bursts down the river of [Dettifoss](dettifoss). One of them reached 700,000 m³/s or more.',
      ],
    },
  ],
  technical: [
    {
      title: 'How long does a lake take to empty?',
      formula: 'discharge',
      text: [
        'Computer models put the peak flow in eastern Washington at 10 to 20 million m³/s. That is 250 to 500 times the Congo at [Inga](inga). At a steady 10 million, the lake would last 2.5 × 10¹² / 10⁷ = 250,000 seconds, or 2.9 days.',
        'A real flood rises and falls. In one model the water stood highest in the Pasco Basin of southern Washington 38 hours after the dam broke. The narrow Columbia Gorge held it back, and the basins above took weeks to drain.',
      ],
    },
    {
      title: 'How often',
      text: [
        'Lake muds between the flood beds are laid down in yearly pairs, which can be counted. One study found an average of 30 to 40 years between floods. A later review allows for as long as 100 years early on and only one or two at the end.',
      ],
    },
  ],
  scenes: ['Flood Stage', 'Shoshone Falls', 'Dettifoss', 'Flood by Appointment'],
  see: ['dry-falls', 'palouse', 'multnomah', 'shoshone', 'dettifoss', 'retreat'],
  sources: [
    { title: 'Case for periodic, colossal jökulhlaups from Pleistocene glacial Lake Missoula', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/publication/70012905' },
    { title: 'The Missoula and Bonneville floods: a review', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/missoula-and-bonneville-floods-a-review-ice-age-megafloods-columbia-river-basin' },
    { title: 'Simulations of cataclysmic outburst floods from Pleistocene Glacial Lake Missoula', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/simulations-cataclysmic-outburst-floods-pleistocene-glacial-lake-missoula' },
    { title: 'Ice Age Floods in Washington', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/file/8449' },
    { title: 'People - Ice Age Floods National Geologic Trail', publisher: 'National Park Service', url: 'https://www.nps.gov/iafl/learn/historyculture/people.htm' },
    { title: 'A Self-Guided Tour of the Geology of the Columbia River Gorge, Open File Report 2004-7', publisher: 'Washington Division of Geology and Earth Resources (copy at Washington State Digital Archives)', url: 'https://digitalarchives.wa.gov/do/3f9f3cf42d5d9798ec01a643a13f9f2c.pdf' },
    { title: 'Digital Geology of Idaho: the Bonneville Flood', publisher: 'Idaho State University', url: 'https://www.isu.edu/digitalgeologyidaho/bonneville/' },
    { title: 'Floods created home of Europe\'s biggest waterfall, study shows', publisher: 'University of Edinburgh release via ScienceDaily', url: 'https://www.sciencedaily.com/releases/2015/02/150209161429.htm' },
    { title: 'Great Holocene floods along Jökulsá á Fjöllum, north Iceland (Waitt, 2002)', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/publications/great-holocene-floods-along-jokulsa-a-fjollum-north-iceland' },
  ],
}

const freezing: Entry = {
  id: 'freezing',
  title: 'Frozen falls',
  subject: 'rock',
  summary: 'Cones of ice, creeks full of slush and the time Niagara went quiet.',
  text: [
    {
      title: 'From the edges in',
      text: [
        'Ice starts at the margins of a river, where the water is slow. At a fall it also starts wherever spray lands on cold rock. The strongest flow holds out longest. At [Kegon](kegon) in Japan the small side cascades often freeze into columns around the main fall.',
      ],
    },
    {
      title: 'Cones',
      text: [
        'Spray that freezes in the air piles up at the foot. At [Montmorency](montmorency) the cone is often 30 m high, and people used to slide down it. Under the Upper Fall at [Yosemite](yosemite) it can pass 90 m. [Helmcken Falls](helmcken) builds one too. Climbers have graded the ice on the wall beside it far harder than most.',
        'Yosemite has another trick. On cold spring mornings the mist freezes and drops into the creek, and the creek fills with a slush of fine crystals called frazil.',
      ],
    },
    {
      title: 'When Niagara stopped',
      text: [
        'In late March 1848 ice from Lake Erie jammed the head of the [Niagara River](niagara). For about 30 hours almost no water went over the falls. Cold did not freeze the river there. Ice blocked it.',
      ],
    },
    {
      title: 'Ice as a tool',
      text: [
        'Water swells when it freezes. In the Columbia Gorge the splash of a fall soaks into cracks in the rock, freezes and prizes blocks loose. That is how falls such as [Multnomah](multnomah) come to stand at the back of a rounded hollow.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Ice Cathedral](scene:Ice Cathedral) is frozen from the start. In [The River Stops](scene:The River Stops) the ice grows as you watch. Try the [air temperature](control:airTemp) and the [time lapse](control:iceGrowth). [Ice and thaw on the set](set-ice) explains the rest.',
      ],
    },
  ],
  technical: [
    {
      title: 'How thick does it get?',
      formula: 'ice',
      text: [
        'Forty days at −10 °C make 400 degree-days. With α = 0.015 the ice is 0.015 × √400 = 0.30 m thick. After ten days it is already half that, because the ice that has formed keeps the cold away from the water below.',
        'The value was fitted to a snowy river in northern Finland. It describes flat ice on a river. A cone fed by spray grows from the outside and does not follow it.',
      ],
    },
    {
      title: 'Why a big fall does not freeze through',
      text: [
        'A kilogram of water gives up 334 kJ as it turns to ice. To freeze a river of 1 m³/s as it goes by, the air would have to carry off 334 megawatts.',
      ],
    },
  ],
  scenes: ['Ice Cathedral', 'The River Stops', 'Under the Ice Shelf'],
  see: ['montmorency', 'yosemite', 'helmcken', 'kegon', 'niagara', 'set-ice'],
  sources: [
    { title: 'Impacts of hydro-climatically varying years on ice growth and decay in a subarctic river', publisher: 'Water', url: 'https://www.mdpi.com/2073-4441/11/10/2058' },
    { title: 'Specific heat and heat of fusion of ice', publisher: 'National Bureau of Standards', url: 'https://nvlpubs.nist.gov/nistpubs/bulletin/12/nbsbulletinv12n1p49_A2b.pdf' },
    { title: 'Chute Montmorency', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/chute-montmorency' },
    { title: 'Lower Yosemite Fall Viewing Area', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/yosemite-falls.htm' },
    { title: 'Frazil Ice', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/frazilice.htm' },
    { title: 'Helmcken Falls in its Winter Majesty', publisher: 'Wells Gray (local tourism organisation, wellsgray.ca)', url: 'https://wellsgray.ca/things-to-do/ski-snow-ice/winter-waterfalls/' },
    { title: 'Climbing Spray Ice Helmcken Falls', publisher: 'Will Gadd (climber\'s own site)', url: 'https://willgadd.com/climbing-spray-ice-helmcken-falls/' },
    { title: 'Kegon no taki Falls', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/H30-00337.html' },
    { title: 'GLYNN: Ice bridge tragedy claimed 3 lives in 1912', publisher: 'Niagara Gazette', url: 'https://www.niagara-gazette.com/news/local_news/glynn-ice-bridge-tragedy-claimed-lives-in/article_e217c71b-8cc4-580f-a377-646b64eccab9.html' },
    { title: 'Oregon Geology, vol. 46, no. 9 (field trip guide)', publisher: 'Oregon Department of Geology and Mineral Industries', url: 'https://pubs.oregon.gov/dogami/og/OGv46n09.pdf' },
    { title: 'HAER No. OR-36-I, Historic Columbia River Highway, Multnomah Falls Footbridge', publisher: 'Historic American Engineering Record (Library of Congress)', url: 'https://tile.loc.gov/storage-services/master/pnp/habshaer/or/or0300/or0369/data/or0369data.pdf' },
  ],
}

const behind: Entry = {
  id: 'behind-the-fall',
  title: 'Behind the fall',
  subject: 'rock',
  summary: 'Why there is sometimes a room behind the water, and who has been in it.',
  text: [
    {
      title: 'Why there is a space',
      text: [
        'Two things make room. The water leaves the lip with some speed and lands [a little way out](discharge). And the rock behind may be hollowed, because soft beds under a hard lip wear back first. At [Seljalandsfoss](seljalandsfoss) a layer of lava makes the lip and the softer beds below have worn into a deep hollow. At [Latourell](latourell) the cliff leans out so far that the water never touches it.',
      ],
    },
    {
      title: 'Places you can walk',
      text: [
        'The path at Seljalandsfoss goes in on one side and comes out on the other. At [Huangguoshu](huangguoshu) in China a cave 134 m long runs behind the fall, with openings that look out through the water.',
        'The roof is the danger. In September 2017 rocks of 100 kg or more came down beside the path at Seljalandsfoss, and in winter it may be closed because of ice.',
      ],
    },
    {
      title: 'The seat at Tis Issat',
      text: [
        'Jerónimo Lobo, a Jesuit in Ethiopia in the 1620s, wrote that he had sat under the arch of the [Blue Nile Falls](blue-nile) and looked out through the water at rainbows. James Bruce went there in 1770, found a deep pool right up to the rock, and called the story “a downright falsehood”. Bruce saw the river swollen with rain. How much water Lobo met is not known.',
      ],
    },
    {
      title: 'Those who live there',
      text: [
        'For [swifts](swifts) the space behind the water is a safe place to nest. The simulator has rooms of its own to look into. Try [Under the Overhang](scene:Under the Overhang).',
      ],
    },
  ],
  technical: [
    {
      title: 'How much room?',
      formula: 'reach',
      text: [
        'Water takes √(2 × 60 / 9.81) = 3.5 seconds to fall the 60 m of Seljalandsfoss. If it leaves the lip at 1 m/s it lands 3.5 m out, and at 2 m/s it lands 7 m out. Those speeds are only examples. No measurement was found. The hollow in the cliff adds to the space.',
      ],
    },
  ],
  scenes: ['Seljalandsfoss', 'Under the Overhang', 'In the White Room'],
  see: ['seljalandsfoss', 'latourell', 'huangguoshu', 'blue-nile', 'swifts', 'retreat'],
  sources: [
    { title: 'Hydraulics: flow measurement by free overfall', publisher: 'NPTEL, Indian Institute of Technology Madras', url: 'https://archive.nptel.ac.in/content/storage2/courses/105106114/pdfs/Unit10/10_2.pdf' },
    { title: 'Seljalandsfoss and Gljúfrabúi', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.katlageopark.com/geosites/mainly-geology/seljalandsfoss-gljufrabui/' },
    { title: 'Your Guide to Iceland\'s Waterfalls', publisher: 'Visit Iceland', url: 'https://www.visiticeland.com/article/iceland-waterfalls/' },
    { title: 'Gönguleiðin á bak við Seljalandsfoss lokuð vegna grjóthruns', publisher: 'DFS.is (Dagskráin, South Iceland newspaper)', url: 'https://www.dfs.is/frettir/gonguleidin-a-bak-vid-seljalandsfoss-lokud-vegna-grjothruns/' },
    { title: 'Latourell Falls, Multnomah County, Oregon', publisher: 'Northwest Waterfall Survey', url: 'https://www.waterfallsnorthwest.com/waterfall/Latourell-Falls-4061' },
    { title: 'Huangguoshu Waterfall', publisher: 'Institute of Geographic Sciences and Natural Resources Research, Chinese Academy of Sciences', url: 'http://english.igsnrr.cas.cn/ecg/naturalscenery/waterfalls/202011/t20201119_251631.html' },
    { title: '文化和旅游部数据服务栏目: 安顺市黄果树大瀑布景区', publisher: 'Ministry of Culture and Tourism of China', url: 'https://sjfw.mct.gov.cn/site/dataservice/culdetails?id=35064&curId=10' },
    { title: 'Travels to Discover the Source of the Nile, Volume III (1790), Project Gutenberg eBook 54531', publisher: 'James Bruce (primary account)', url: 'https://www.gutenberg.org/files/54531/54531-h/54531-h.htm' },
  ],
}

const knickpoint: Entry = {
  id: 'knickpoint',
  title: 'Knickpoints',
  subject: 'rock',
  summary: 'What geologists call a step in a river, and how it carries news upstream.',
  text: [
    {
      title: 'A river catching up',
      text: [
        'A knickpoint is any place where the bed of a river suddenly steepens. A waterfall is the sharpest kind. One can form when the ground at the river’s mouth drops, because the sea falls or the land shifts along a fault.',
        'The step then travels up the river. Downstream of it the river has settled to its new level. Upstream nothing has changed yet. The hills on either side feel it only once the step has gone by.',
      ],
    },
    {
      title: 'Does more water go faster?',
      text: [
        'It sounds certain that a bigger river moves its step faster, and many computer models assume it. In 2018 a team tested it with a small river in a box of artificial rock. A tenfold rise in flow made no difference. The channel grew wider, and the drag on the bed at the lip stayed much the same. Stronger rock did slow the step down.',
      ],
    },
    {
      title: 'Steps out of nothing',
      text: [
        'In another tank the water level at the outlet was lowered at a steady pace. The river did not follow smoothly. It made one step after another, at regular intervals. A stair of falls on a river need not mean a string of separate events.',
      ],
    },
  ],
  technical: [
    {
      title: 'The usual rule',
      formula: 'stream-power',
      text: [
        'The area a river drains stands in for its flow. If m were 0.5, a step below four times the area would move twice as fast. The experiment of 2018 found no change over a tenfold range of flow, which means m was close to zero there. Its authors ask for models to be checked again.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'Both experiments used even, artificial material with no joints in it. Most of the falls in this book break along joints or lie on layers of different strength.',
      ],
    },
  ],
  scenes: ['Gullfoss', 'Dettifoss'],
  see: ['retreat', 'hanging-valley', 'great-floods', 'dettifoss', 'gullfoss', 'plunge-pool'],
  sources: [
    { title: 'River self-organisation inhibits discharge control on waterfall migration', publisher: 'Scientific Reports', url: 'https://www.nature.com/articles/s41598-018-20767-6' },
    { title: 'Experimental migration of knickpoints', publisher: 'Earth Surface Dynamics', url: 'https://esurf.copernicus.org/articles/4/11/2016/' },
    { title: 'Deglaciation and formation of a knickpoint: Niagara Falls', publisher: 'Carleton College', url: 'https://serc.carleton.edu/vignettes/collection/25474.html' },
  ],
}

export const rock: readonly Entry[] = [retreat, columns, hangingValley, travertine, greatFloods, freezing, behind, knickpoint]
