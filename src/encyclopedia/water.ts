import type { Entry } from './entry'
import { sunlight } from './sunlight'

const falling: Entry = {
  id: 'falling',
  title: 'Falling water',
  subject: 'water',
  summary: 'How long water takes to come down, how hard it lands, and what the air does to it.',
  text: [
    {
      title: 'Faster all the way down',
      text: [
        'Every second a falling thing gains another 9.8 m/s. With no air in the way, water off the 51 m [Horseshoe Falls](niagara) would land after 3.2 seconds at 114 km/h. Off [Kaieteur](kaieteur), 226 m high, it would take 6.8 seconds and land at 240. Weight makes no difference. A stone and a river would come down side by side.',
        'With air it is another matter.',
      ],
    },
    {
      title: 'Clay balls from a tower',
      text: [
        'In the 1640s Giovanni Battista Riccioli timed balls of clay from the Asinelli Tower in Bologna with a pendulum. A ball fell 10 Roman feet in five beats, 40 in ten and 90 in fifteen. The distance grew as the square of the time, just as Galileo had said. The figure for gravity came out 5 to 9 percent off, depending on how long a Roman foot is taken to be.',
        'Then pairs were dropped: a solid ball and one of the same size with a hollow inside, half as heavy. The solid one burst on the pavement while the other was still at least 15 feet up. So much for a stone and a river. As soon as there is air, size and weight count, and for water that is the part that matters.',
      ],
    },
    {
      title: 'What the air does to a drop',
      text: [
        'The push of the air grows with the square of the speed, and a small drop has little weight for the area it shows to the air. Within a few meters it reaches a steady speed and gains no more. A 1 mm drop settles at about 4 m/s. The largest raindrops reach about 10.',
        'Bigger ones do not last. High-speed film shows how the wind of its own fall presses a big drop flat, blows it up like a bag and bursts it, all in less than a tenth of a second.',
        'So a high, thin fall does not land like a hammer. A 3 mm drop would take 102 seconds to come down the 807 m plunge of [Angel Falls](angel). Without air it would take 13. The [Staubbach](staubbach) breaks into [spray](spray), and the wind often carries it away.',
      ],
    },
    {
      title: 'Why a big river lands hard',
      text: [
        'Size is what beats the air. A lump of water 10 cm across could reach nearly 40 m/s if it held together. Left alone, it does not. In Tomsk balloons of water 5 to 10 cm across were hung 3 m up, pricked with a needle and filmed at high speed. The bare ball of water went flat as a pancake. Then bubbles swelled up in it and burst, and it came apart into drops and lumps of 1 to 3 cm.',
        'In a thick sheet the outside breaks up first and takes the wind, and the middle keeps more of its speed. That is how a great river comes to dive into its [plunge pool](plunge-pool).',
        'In between, water does something that neither a drop nor a stone does. It bunches into heads with tails, which overtake the thin water ahead of them. That has an article of its own: [surges, comets and arrowheads](surges).',
      ],
    },
    {
      title: 'Joule’s cascade',
      text: [
        'Falling water has to give up its energy at the foot. It goes into churning, a little sound, and in the end heat. In 1845 James Joule had just measured how much heat a given amount of work makes. By his sum the Niagara River should come out about a fifth of a degree Fahrenheit warmer at the foot.',
        'He was right about the sum. A thermometer will hardly show it, though. The air at the foot of a fall is a little warmer anyway, and the spray cools as it evaporates, by more than the effect itself.',
        'A turbine gets in first and takes the energy as [electricity](hydropower).',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The diagram above lets two pieces of water go together, one in a vacuum and one in air. On the set, [Height to suggest](control:realHeight) is the control that makes a small picture look like a high fall. It slows the whole sheet, because that is what [height looks like](fire-falls) from a distance.',
      ],
    },
  ],
  technical: [
    {
      title: 'With no air',
      formula: 'free-fall',
      text: [
        'The water starts from rest and nothing slows it. For H = 51 m, v = √(2 × 9.81 × 51) = 31.6 m/s and t = √(2 × 51 / 9.81) = 3.2 s. This is the upper limit for water that starts from rest. Mass has canceled out.',
      ],
    },
    {
      title: 'A single drop',
      formula: 'drop-speed',
      text: [
        'David Atlas and others fitted this curve in 1973 to drops timed in a laboratory in 1949. A 1 mm drop gives 9.65 − 10.3 × e^−0.6 = 4.0 m/s, and a 3 mm drop 7.9. The diagram stops at 6 mm, which is our own limit for a drop that lasts.',
        'A 3 mm drop is within 5 percent of its steady speed after 7.5 m. From there on height adds time and no speed.',
      ],
    },
    {
      title: 'A lump of water',
      formula: 'drag',
      text: [
        'Above 6 mm the diagram treats the water as a loose lump with a drag coefficient of 0.75. That value was chosen to meet the drop curve and is not a measurement. A lump 0.1 m across gives √(4 × 1,000 × 9.81 × 0.1 / (3 × 1.2 × 0.75)) = 38 m/s.',
      ],
    },
    {
      title: 'Joule’s sum',
      text: [
        'The warming is ΔT = g × H / c, with c = 4,186 J/kg per degree for water. For 51 m that is 9.81 × 51 / 4,186 = 0.12 °C. Joule took 160 feet and his own value for heat and came to a fifth of a degree Fahrenheit, which is 0.11 °C. For 100 m it is 0.23. Air sinking through the same 51 m warms by up to 0.5 °C, four times as much.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'Drops split and join on the way down. A big fall drags air with it, so drops inside it meet less wind than a drop alone. The water leaves the lip with some speed of its own, and thin mountain air holds it back less. Nothing here says when a sheet breaks up. No measured rule was found that fits falls of all sizes.',
      ],
    },
  ],
  diagram: 'falling',
  scenes: ['Angel Falls', 'Lunar Falls'],
  see: ['surges', 'spray', 'plunge-pool', 'measuring', 'other-worlds', 'staubbach'],
  sources: [
    { title: 'Doubting, Testing, and Confirming Galileo: Riccioli’s experiments, 1651 (translation)', publisher: 'arXiv', url: 'https://arxiv.org/pdf/1204.3267' },
    { title: 'Beyond Galileo: Riccioli’s experiments regarding falling bodies and air drag (translation)', publisher: 'arXiv', url: 'https://arxiv.org/pdf/1205.4663' },
    { title: 'J. P. Joule: On the existence of an equivalent relation between heat and mechanical power (1845)', publisher: 'ChemTeam', url: 'https://chemteam.info/Chem-History/Joule-Heat-1845.html' },
    { title: 'Joule’s waterfall measurements: a great story, but… (2010)', publisher: 'American Journal of Physics, University of Rochester copy', url: 'https://www.pas.rochester.edu/~tim/study/assumptions%20in%20science%20AmJPhys.pdf' },
    { title: 'How fast do raindrops fall?', publisher: 'NASA Global Precipitation Measurement Mission', url: 'https://gpm.nasa.gov/resources/faq/how-fast-do-raindrops-fall' },
    { title: 'How raindrops fall (2009)', publisher: 'Nature', url: 'https://www.nature.com/articles/news.2009.705' },
    { title: 'Trickle-down theory: how raindrops form', publisher: 'Scientific American', url: 'https://www.scientificamerican.com/article/raindrop-size-physics/' },
    { title: 'Features of the transformation of small water droplets and large water bombs in free fall (2015)', publisher: 'MATEC Web of Conferences, copy at Tomsk Polytechnic University', url: 'https://earchive.tpu.ru/jspui/bitstream/11683/15376/1/matecconf_tsotr_20152301034.pdf' },
    { title: 'Raindrop fall velocities from an optical array probe and 2-D video disdrometer', publisher: 'Atmospheric Measurement Techniques', url: 'https://amt.copernicus.org/articles/11/1377/2018/' },
    { title: 'A phenomenological relationship between vertical air motion and disdrometer derived A-b coefficients (prints the Atlas 1973 fit)', publisher: 'arXiv', url: 'https://arxiv.org/abs/1707.05225' },
  ],
}

const discharge: Entry = {
  id: 'discharge',
  title: 'How much water',
  subject: 'water',
  summary: 'Width, depth and speed make a river’s flow. The edge of a fall changes all three.',
  text: [
    {
      title: 'One second of river',
      text: [
        'Flow is the volume of water that goes by in a second. Multiply the width of a river by its depth and its speed. The [Rhine Falls](rhine) are 150 m wide. At the average flow of 366 m³/s the sums below put the water at the edge about 0.6 m deep, moving at 4 m/s.',
        'Held as a single cube, one second of the Rhine would stand 7.2 m high. One second of the Niagara River would stand 18 m, and the Congo at [Inga](inga) 34.',
      ],
    },
    {
      title: 'The third number',
      text: [
        'Width and depth are easy to see, and for most of history people forgot the speed. Benedetto Castelli, a pupil of Galileo, put it in order in a book of 1628. Along one river the cross-section times the speed is the same everywhere. Where the bed is narrow the water has to run faster.',
        'The speed has to be measured below the surface too, and not only where a float goes by. A bent tube with its mouth upstream will do it. The water stands higher in the tube than in the river, and the difference gives the speed at the mouth of the tube, at any depth. Henri Pitot first pushed one into the Seine in 1732.',
      ],
    },
    {
      title: 'How it is done now',
      text: [
        'Hydrologists divide the river into 25 or 30 strips from bank to bank and measure depth and speed in each, with a little propeller or with sound that echoes off the grit in the water. They do that at high water and low. After that a gauge only has to read the height of the surface, and a table turns height into flow.',
        'On the Niagara River such measurements began in 1897, from a railway bridge at Buffalo.',
        'Many falls have no gauge near them. Where a figure here comes from another place or a short record, the note beside it says so. It also matters which number is meant. The mean over many years, the mean of the wettest month and the highest flood are three different things, and lists of the greatest falls mix them freely.',
      ],
    },
    {
      title: 'What the edge does',
      text: [
        'A river that is about to go over an edge speeds up and gets thinner. There is nothing downstream to hold it. At the lip it runs at about seven tenths of the depth it had a little way back.',
        'That is why the brink of a great fall is so much less deep than people think. The Horseshoe is less than a meter deep on average, with much more in the bend and much less at the sides. In the 1950s there was so little left over at the sides, after the power stations had taken their part, that the two countries filled in the ends and made the crest 108 m (355 feet) shorter.',
        'Where the banks squeeze a river it must run deeper or faster, or both. The Nile goes through a gap 6 to 8 m wide at [Murchison Falls](murchison).',
      ],
    },
    {
      title: 'How far out it lands',
      text: [
        'Water that leaves the lip quickly lands farther from the cliff. By the sums below, water leaving the Horseshoe on a summer day comes down some 15 m out. That is one reason there can be open air [behind a fall](behind-the-fall).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Flow rate](control:flow) goes from a few threads to a flood. Watch the lip in [Clear Over the Lip](scene:Clear Over the Lip) while you turn it up: first the gaps close, then the sheet thickens, and only then does it reach farther out. In [HEADWORKS](app:headworks) you sit at the gates of a whole valley.',
      ],
    },
  ],
  technical: [
    {
      title: 'Flow',
      formula: 'discharge',
      text: [
        'For the Rhine Falls 150 m × 0.61 m × 4.0 m/s = 366 m³/s. The bed is taken as a plain rectangle and the depth and speed as averages. They come from the rule under the next heading and were not measured.',
      ],
    },
    {
      title: 'Depth at the edge',
      formula: 'critical-depth',
      text: [
        'A calm river passes through one particular depth just before a free edge, where its flow carries the least energy. Hunter Rouse measured the depth at the edge itself in the 1930s and found 0.715 of that.',
        'The figure is for a smooth, nearly level channel that ends in a free fall. The drop should be more than 0.6 of the critical depth and the channel at least 3 critical depths wide. Close to the banks the water at the edge is a little deeper than in the middle.',
        'Take 90 percent of the daytime treaty flow over the 670 m crest of the Horseshoe: q = 0.90 × 2,832 / 670 = 3.80 m²/s. Then the critical depth is (3.80² / 9.81)^⅓ = 1.14 m, the edge depth 0.81 m and the speed there 4.7 m/s.',
      ],
    },
    {
      title: 'Where it lands',
      formula: 'reach',
      text: [
        'Leaving level at 4.7 m/s from 51 m up, the water travels 4.7 × 3.2 = 15 m outward. For the mean flow of [Victoria Falls](victoria) the same steps give an edge 0.26 m deep, 2.6 m/s and about 12 m.',
      ],
    },
    {
      title: 'Measuring with a fall',
      text: [
        'The rule can be turned around. If a small fall drops freely from a level edge, its depth at the lip gives the flow with no propeller at all: q = √(9.81 × (d / 0.715)³). A stream 2 m wide that is 10 cm deep at the brink carries 2 × √(9.81 × 0.14³) = 0.33 m³/s.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'Real edges are rough, curved and broken by rocks, so the depth changes from meter to meter. A steep river that already outruns its own waves does not pass through the critical depth at the lip. The speed is taken as level, with no air drag on the way down.',
      ],
    },
  ],
  diagram: 'channel',
  scenes: ['Rhine Falls', 'Clear Over the Lip', 'Flood Stage'],
  see: ['seasons', 'hydropower', 'plunge-pool', 'white-water', 'measuring', 'inga'],
  sources: [
    { title: 'Benedetto Castelli, scientist of the day', publisher: 'Linda Hall Library', url: 'https://www.lindahall.org/about/news/scientist-of-the-day/benedetto-castelli' },
    { title: 'Pitot, Henri', publisher: 'Complete Dictionary of Scientific Biography, Encyclopedia.com', url: 'https://encyclopedia.com/science/dictionaries-thesauruses-pictures-and-press-releases/pitot-henri' },
    { title: 'How streamflow is measured', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/special-topics/water-science-school/science/how-streamflow-measured' },
    { title: 'Drainage of the Niagara River', publisher: 'Niagara Falls Info', url: 'https://niagarafallsinfo.com/niagara-falls-history/niagara-falls-geology/niagara-geological-areas/drianage-of-the-niagara-river' },
    { title: 'Hydraulics: flow measurement by free overfall', publisher: 'NPTEL, Indian Institute of Technology Madras', url: 'https://archive.nptel.ac.in/content/storage2/courses/105106114/pdfs/Unit10/10_2.pdf' },
    { title: 'Hydraulics: end depth in a free overfall', publisher: 'NPTEL, Indian Institute of Technology Madras', url: 'https://archive.nptel.ac.in/content/storage2/courses/105106114/pdfs/Unit14/14_2f.pdf' },
    { title: 'The 1950 Niagara Treaty', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/nbc/watershed/faq/2' },
    { title: 'The Niagara telecolorimeter (2018)', publisher: 'Environment & Society Portal, Rachel Carson Center', url: 'https://www.environmentandsociety.org/node/8492' },
    { title: 'Niagara Falls', publisher: 'The Canadian Encyclopedia', url: 'https://www.thecanadianencyclopedia.ca/en/article/niagara-falls' },
    { title: 'Assessment of source regions of the Zambezi River (2025)', publisher: 'Hydrology and Earth System Sciences (Copernicus)', url: 'https://hess.copernicus.org/articles/29/4557/2025/' },
    { title: 'Murchison Falls National Park', publisher: 'Uganda Wildlife Authority', url: 'https://ugandawildlife.org/national-parks/murchison-falls-national-park/' },
    { title: 'Rhine Falls', publisher: 'Rheinfall Schaffhausen', url: 'https://www.rheinfall.ch/en/' },
    { title: 'Abfluss Rhein - Neuhausen, Flurlingerbrücke 2288 (Jahrestabelle 2020)', publisher: 'Bundesamt für Umwelt (Swiss Federal Office for the Environment)', url: 'https://www.hydrodaten.admin.ch/documents/Jahrestabellen/2288Q_20.pdf' },
  ],
}

const plungePool: Entry = {
  id: 'plunge-pool',
  title: 'Plunge pools',
  subject: 'water',
  summary: 'The hole a waterfall digs for itself, and the water that keeps it clear.',
  text: [
    {
      title: 'A pit under the water',
      text: [
        'At the foot of many falls the rock is scooped out into a pool much deeper than the river that leaves it. The water strikes hard enough to break the bed and roll the pieces about. Stones that stay in the pit grind it deeper.',
        'At the [Horseshoe Falls](niagara) nobody has measured the bottom well. In 1890 the geologist G. K. Gilbert guessed at more than 60 m, which is deeper than the drop above it. The pool under [Nachi](nachi) is about 10 m deep.',
      ],
    },
    {
      title: 'The hole at Kariba',
      text: [
        'For a pool with a birthday, go to the Zambezi below [Victoria Falls](victoria). When Lake Kariba is too full, six gates in the dam let the flood out in free jets, which fall some 90 m. The long spills of the first decades made a hole with steep sides, its floor 70 m below the old river bed. The rock is hard, sound gneiss.',
        'The hole was also eating its way back toward the dam. So the pool was made larger on purpose, mostly downstream, to give the water more room to tire itself out. The excavation was finished in 2024.',
      ],
    },
    {
      title: 'Down, along and up again',
      text: [
        'The sheet dives in, drags the pool water along with it and slows. It turns along the bed and rises away from the cliff in a boil. Some of the water runs back along the surface toward the fall and goes round again.',
        'The rising water is thick with bubbles. It looks solid and white and is lighter than the calm water beyond. Whatever floats lies lower in it, and the return current carries it back to the fall.',
      ],
    },
    {
      title: 'Air that goes under',
      text: [
        'Water needs some speed before it takes any air down with it. In laboratories very smooth jets pulled their first bubbles under at about 3.5 m/s, and rough ones at 0.8, a speed that water has after falling 3 cm. After a longer drop the surface is all folds, and the pool swallows the air that lies in them. Near Grenoble jets up to 21 cm thick were let fall as much as 9 m. At most such a jet takes down about three times its own volume of air. The bubbles measured 3 to 4 mm on average.',
        'A higher fall does not always send its bubbles deeper. Of two thin laboratory jets that struck with the same push, the one with the longer drop carried in more air, and all that air lifted the cloud back up. We found no such measurements from under a great fall.',
      ],
    },
    {
      title: 'A waterfall over plastic foam',
      text: [
        'Rock is too slow for a laboratory. So at Caltech a small waterfall with gravel in it was let fall onto a block of hard foam, and the pump was stopped now and then to measure the hole. It went down about ten times as fast as it went sideways. Then it was so deep that the jet could no longer lift the gravel out. A layer of stones settled on the floor and shielded it.',
        'Gilbert had taught everybody that a fall undercuts the wall behind it until the top breaks off. In this uniform “rock” the back wall was not undercut at all. The authors think that many falls without a [hard cap on soft layers](retreat) move upstream in another way: they drill a pool, abandon it, and start the next one a little higher.',
      ],
    },
    {
      title: 'Full one year, empty the next',
      text: [
        'A pool is not always deep. A rule drawn from a survey of 75 falls describes it. After a wildfire the slopes let go of their sand, and the pools can fill to the brim with it. A modest flood brings in more than the jet can throw out. Only a big one, of a kind that comes less than once in ten years, sweeps the floor clean, and only then is the rock hit again.',
        'So a fall that wears its bed does it in fits and starts.',
      ],
    },
    {
      title: 'The deeper, the gentler',
      text: [
        'The jet loses speed as it goes down. A pool can dig only until the flow at the bottom is too weak to shift the stones that lie there. After that the bed is safe until the next big flood.',
        'A fall that lands on a heap of its own boulders has no pool to speak of. The American Falls beside the Horseshoe is one. The heap takes the blow, and the cliff behind it wears more slowly.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'In [The Downstream Side](scene:The Downstream Side) you can watch the boil and the white water sliding back. The diagram under this article lets you change the fall and the depth, and shows which stones stay put.',
      ],
    },
  ],
  technical: [
    {
      title: 'A sheet slowing down',
      formula: 'jet',
      text: [
        'The fall is treated as a flat jet from a slot. Its core keeps its speed for a depth of 5.2 thicknesses. Below that it drags in the pool around it, and its speed falls as one over the square root of the depth. The figures come from laboratory jets collected by the Bureau of Reclamation.',
        'With the flow averaged along the crest of the Horseshoe, the sheet strikes at 31.6 m/s and is 3.80 / 31.6 = 0.120 m thick, counted as solid water. At 30 m down it still moves at 31.6 × √(5.2 × 0.120 / 30) = 4.6 m/s.',
      ],
    },
    {
      title: 'The largest stone it can move',
      formula: 'stone',
      text: [
        'This is Isbash’s rule for loose stone in rough water. Engineers use it the other way round, to choose stone that will stay put. At 4.6 m/s it gives 0.88 m. At 60 m down the speed is 3.2 m/s and the stone 0.43 m.',
      ],
    },
    {
      title: 'What the tanks showed',
      text: [
        'The limits of 3.5 and 0.8 m/s come from several laboratories, most of them with round jets. By v² / 2g they belong to falls of 62 and 3 cm. A sheet 12 mm thick and 27 cm wide took its first air between 1.1 and 2.0 m/s. The authors warn that the first bubble has no sharp limit.',
        'The three volumes of air are for a jet with a deeply folded surface that is still in one piece. For one with air already inside it the limit is about two. Jets that had broken up were left out, and most natural falls would be among those. Just under the surface as much as 69 percent of the mixture was air.',
        'The jets with the same push were 3 to 10 mm thick, and their clouds of bubbles at most 45 cm deep. Bubbles larger than 1 mm rise at about 22 cm/s, so they escape where the water going down has slowed to that.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'Real falls arrive broken and full of air, and they slow sooner than a clean jet. The speeds here are upper limits. The laboratory jets were followed to about 100 thicknesses, and these sums go deeper. The diagram begins with a pool 14 m deep under the Horseshoe. That is an assumption and not a sounding.',
        'Nor do the sums know anything about cracks. At Kariba the water did not grind the gneiss away grain by grain. Pressure got into the joints and lifted blocks out.',
      ],
    },
  ],
  diagram: 'pool',
  scenes: ['In the White Room', 'The Downstream Side'],
  see: ['retreat', 'behind-the-fall', 'falling', 'white-water', 'knickpoint'],
  sources: [
    { title: 'Self-formed waterfall plunge pools in homogeneous rock (2017)', publisher: 'Geophysical Research Letters, copy at Caltech', url: 'https://lamb.caltech.edu/documents/19674/Scheingross_et_al-2017-GRL.pdf' },
    { title: 'What causes pools below waterfalls to periodically fill with sediment? (2021)', publisher: 'Geological Society of America, on ScienceDaily', url: 'https://sciencedaily.com/releases/2021/05/210519163612.htm' },
    { title: 'Hydraulic modelling of the Kariba Dam plunge pool', publisher: 'EPFL Lausanne', url: 'https://www.epfl.ch/labs/lch/wp-content/uploads/2018/11/Hydraulic-Modelling-of-the-Kariba-Dam-Plunge.-Determination-of-the-optimum-pool-profile.pdf' },
    { title: 'Kariba Dam rehabilitation project', publisher: 'European Union, delegation to Zambia', url: 'https://eeas.europa.eu/delegations/zambia/kariba-dam-rehabilitation-project-kdrp_en' },
    { title: '那智の滝', publisher: 'Wakayama Prefecture', url: 'https://www.pref.wakayama.lg.jp/prefg/081300/d00215008.html' },
    { title: 'Impinging jets, REC-ERC-80-8', publisher: 'United States Bureau of Reclamation', url: 'https://www.usbr.gov/tsc/techreferences/rec/REC-ERC-80-08.pdf' },
    { title: 'P. D. Cummings and H. Chanson, An experimental study of individual air bubble entrainment at a planar plunging jet (1999)', publisher: 'Chemical Engineering Research and Design, copy at the University of Queensland', url: 'https://staff.civil.uq.edu.au/h.chanson/reprints/ichem99.pdf' },
    { title: 'Air entrainment by turbulent plunging jets: effect of jet roughness revisited (2024)', publisher: 'Université Grenoble Alpes, on arXiv', url: 'https://arxiv.org/pdf/2411.05426' },
    { title: 'Liquid inertia versus bubble cloud buoyancy in circular plunging jet experiments (2023)', publisher: 'Journal of Fluid Mechanics, on arXiv', url: 'https://arxiv.org/pdf/2311.17572' },
    { title: 'Stone sizing criteria, Technical Supplement 14C', publisher: 'United States Department of Agriculture', url: 'https://directives.nrcs.usda.gov/sites/default/files2/1712931137/7360.pdf' },
    { title: 'Stability analysis of waterfall cliff face at Niagara Falls', publisher: 'University of Tsukuba', url: 'https://tsukuba.repo.nii.ac.jp/record/21252/files/EG_116-1.pdf' },
    { title: 'Rate of recession of Niagara Falls, Bulletin 306', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/bul/0306/report.pdf' },
    { title: 'Nachi Waterfall and Hiro-jinja Shrine', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/R2-00210.html' },
    { title: 'Preservation and Enhancement of the American Falls at Niagara (IJC report)', publisher: 'International Joint Commission', url: 'https://legacyfiles.ijc.org/publications/N7.pdf' },
  ],
}

const sprayBow: Entry = {
  id: 'spray-bow',
  title: 'The bow in the spray',
  subject: 'water',
  summary: 'Where to stand, when to come, and why the ring always lies 42 degrees out.',
  text: [
    {
      title: 'Put the sun behind you',
      text: [
        'Every drop sends sunlight back toward the sun in a cone. The edge of the cone is bright, and it lies 42 degrees out for red light and a little less for violet. You see a color wherever a drop sits at the right angle from the line that runs from the sun through your head and on past your shadow. Those drops make a ring around the shadow.',
        'So a bow has no place of its own. Two people side by side see two bows, made by different drops. Walk along the rail and yours walks with you.',
      ],
    },
    {
      title: 'Low sun, high bow',
      text: [
        'The top of the bow stands at 42 degrees less the height of the sun. In the morning or late afternoon it arches high over the pool. With the sun more than 42 degrees up it drops below the level of your eyes. Someone on the rim of a gorge can still look down on it.',
        'David Livingstone did, in November 1855. He looked over the edge of [Victoria Falls](victoria) at noon with the sun straight overhead, when no rainbow can stand in the sky. Below him on the white cloud were two bright ones.',
        'Rain makes a bow for a few minutes. A waterfall can make one on any sunny day, at hours that shift slowly with the season. [Skógafoss](skogafoss) and [Gullfoss](gullfoss) are known for theirs.',
      ],
    },
    {
      title: 'The second bow',
      text: [
        'Light that bounces twice inside the drop makes a wider and much fainter bow, about 51 degrees out, with its colors the other way round. The sky between the two looks darker, because no drop there sends light to you in one bounce or two.',
      ],
    },
    {
      title: 'Why the light piles up',
      text: [
        'The light goes into the single drop, is reflected inside and comes out again. In 1637 Descartes worked out ray after ray through one round drop and saw them crowd together near 42 degrees. The sum under this article is still his. The faint extra stripes that sometimes stand inside the bow are not in it. They come from light being a wave, as Thomas Young showed in 1803.',
      ],
    },
    {
      title: 'By moonlight',
      text: [
        'A bright moon can make one too, a moonbow, as it does at [Cumberland Falls](cumberland) and Victoria Falls. John Muir saw it on the Upper [Yosemite](yosemite) Fall. He gave the bow a span of 500 feet and saw the second one as well.',
        'It takes a clear sky, true darkness, a moon that has cleared the cliffs, and the right angle. In 2005 astronomers measured the cliffs of Yosemite against the stars and wrote a program that gives the hours in advance.',
        'Expect gray. At that light the eye hardly sees color. A camera on a long exposure does.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'In [The Sun at Your Back](scene:The Sun at Your Back) the simulator puts the sun behind the camera. Change the [height of the sun](control:elevation) and watch the bow rise or sink. Under the diagram a button loads the scene with the sun at the angle you chose. [Double Rainbow All the Way](scene:Double Rainbow All the Way) has both bows, and [Moon Crossing the Spray](scene:Moon Crossing the Spray) shows a moonbow. For what sunset does to a fall, see [tricks of light](fire-falls).',
      ],
    },
  ],
  technical: [
    {
      title: 'Through one drop',
      formula: 'bow',
      text: [
        'A ray bends as it goes in, bounces off the back and bends again on the way out. Move the ray away from the middle of the drop and the returned light swings out, stops and swings back. Light piles up at the turning point, and that is the bow.',
        'For red light the index of water is 1.3312. The turning point comes at i = 59.52 degrees and r = 40.34, so θ = 4 × 40.34 − 2 × 59.52 = 42.3 degrees. For violet, with an index of 1.3424, it is 40.7.',
      ],
    },
    {
      title: 'Two bounces',
      text: [
        'With a second bounce the same reasoning gives 50.4 degrees for red and 53.3 for violet. The World Meteorological Organization prints 51 and 54.',
      ],
    },
    {
      title: 'How big it looks',
      text: [
        'The ring grows with the distance of the drops. Stand 100 m from Skógafoss with the sun behind you, 20 degrees up. The top of the bow is 42.3 − 20 = 22.3 degrees high, and on the fall that is 100 × tan 22.3° = 41 m up, about two thirds of the way to the lip. Walk closer and it slides down the water.',
        'Muir’s 500 feet can be turned around in the same way. If that was the full width of the ring, the drops were on average 76 / tan 42.3° = 84 m in front of him. He was standing in the right place to get wet.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'The drops are taken as round and far larger than a wavelength of light. In very fine mist the colors overlap and the bow turns broad and pale, as in [The White Bow](scene:The White Bow). The sun is taken as a point. It is really half a degree across, which softens every edge.',
      ],
    },
  ],
  diagram: 'bow',
  scenes: ['The Sun at Your Back', 'Double Rainbow All the Way', 'The White Bow'],
  see: ['spray', 'fire-falls', 'skogafoss', 'gullfoss', 'cumberland', 'victoria'],
  sources: [
    { title: 'How do rainbows form?', publisher: 'United States National Weather Service', url: 'https://www.weather.gov/fgz/Rainbow' },
    { title: 'International Cloud Atlas: primary rainbow', publisher: 'World Meteorological Organization', url: 'https://cloudatlas.wmo.int/en/primary-rainbow.html' },
    { title: 'International Cloud Atlas: secondary bow', publisher: 'World Meteorological Organization', url: 'https://cloudatlas.wmo.int/en/secondary-bow.html' },
    { title: 'Refractive index of water and steam', publisher: 'Journal of Physical and Chemical Reference Data', url: 'https://srd.nist.gov/jpcrdreprint/1.555859.pdf' },
    { title: 'Rainbows', publisher: 'HyperPhysics, Georgia State University', url: 'https://hyperphysics.gsu.edu/hbase/atmos/rbowpri.html' },
    { title: 'Deconstructing rainbows', publisher: 'Physics World', url: 'https://physicsworld.com/a/deconstructing-rainbows/' },
    { title: 'David Livingstone, Missionary Travels and Researches in South Africa (1857)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/1039' },
    { title: 'John Muir, The Yosemite (1912)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/7091' },
    { title: 'Finding moonbows in Yosemite', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/travel/article/finding-moonbows-yosemite' },
    { title: 'Moonbow', publisher: 'Atmospheric Optics', url: 'https://atoptics.co.uk/rainbows/moonbow.htm' },
    { title: 'Cumberland Falls Moonbow', publisher: 'Kentucky Historical Society (ExploreKYHistory)', url: 'https://explorekyhistory.ky.gov/items/show/727' },
    { title: 'Zambezi and Victoria Falls National Parks General Management Plan (April 2024)', publisher: 'Zimbabwe Parks and Wildlife Management Authority', url: 'https://www.zimparks.org.zw/media/2024/07/Zambezi-Victoria-Falls-GMP_April_2024-Final.pdf' },
  ],
}

const spray: Entry = {
  id: 'spray',
  title: 'Spray and mist',
  subject: 'water',
  summary: 'What leaves a waterfall on the air: drops, wind and a faint electric charge.',
  text: [
    {
      title: 'From sheet to smoke',
      text: [
        'A sheet of water stretches as it falls and speeds up. It tears into ropes and lumps, and the air strips drops from their edges. More is thrown up where it lands. The large drops fall back within meters. The finest hang in the air and go where the wind goes.',
        'The cloud over [Victoria Falls](victoria) can rise 500 m and be seen from more than 20 km away. When the creek is low, the wind pushes [Bridalveil Fall](bridalveil) sideways and lifts some of it back up, and it may never reach the rocks straight below.',
      ],
    },
    {
      title: 'How far the splash goes',
      text: [
        'Most of what is thrown up stays low. In a laboratory in Chongqing a sheet of water fell 3 to 6 m into a pool, and the splash was caught in rain gauges. At the worst spot, 20 cm above the pool, it rained at the rate of 2 m an hour. At 50 cm it was a fourteenth of that.',
        'Speed counts for most. At one gauge a quarter more speed brought nearly ten times the rain. Depth softens it: farther out, a pool three times as deep cut the rain to a third.',
        'The finest droplets cannot be thrown at all. One of a tenth of a millimeter, shot out at 10 m/s, is stopped by the air within 30 cm. When a cloud stands high above a fall, moving air has carried it there.',
      ],
    },
    {
      title: 'Where the charge comes from',
      text: [
        'The air near a waterfall is charged with negative electricity. At the Gartl fall in the Austrian Alps up to 60,000 negative ions were counted in a cubic centimeter of air, 120 times the level away from the water.',
        'Philipp Lenard took an electroscope to ten big falls in the Alps and many small ones. At the noisy ones the leaves of the instrument flew apart until they hit the case. Smooth water did nothing.',
        'In gorges such as the Liechtensteinklamm, 200 m deep, with walls that nearly touch overhead, the electric field of the Earth cannot reach. The effect was just as strong. So the water was doing it by itself.',
        'His paper of 1892 says where it happens. Falling through the air does nothing. Rubbing on the rock does next to nothing. The charge appears at the foot, where drops hit water or wet stone. The water keeps the positive part and carries it into the ground, and the air goes off with the negative.',
      ],
    },
    {
      title: 'The mystery of the Niagara mist',
      text: [
        'Around 2004 visitors to [Niagara](niagara) complained that they saw fog and no waterfall. The blame fell on the new hotel towers on the Canadian side, and a test in a wind tunnel seemed to prove it.',
        'Marcus Bursik in Buffalo studies volcanoes, and he treated the mist as he would an eruption: warm, wet air that rises as long as it is lighter than the air around it. The plume was measured against a lookout tower on different days. What counted was how much warmer the river was than the air. In late autumn, with water at 15 °C and air near freezing, it goes up highest. The hotels were probably innocent.',
      ],
    },
    {
      title: 'What it does to the ground',
      text: [
        'Spray waters a strip of land that may be far wetter than the country around it. At Victoria Falls it keeps a narrow rainforest alive. In Norway the wind and the frozen drops keep the forest out and leave a meadow. In frost the same drops build [cones of ice](freezing).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Inside the Plume](scene:Inside the Plume) puts you in it. Turn the [crosswind](control:wind) and look at which part of the fall moves first: the edges and the thin places, never the core. In [Seljalandsfoss](scene:Seljalandsfoss) the wind has the whole fall in its hands.',
      ],
    },
  ],
  technical: [
    {
      title: 'How long a drop stays up',
      formula: 'drop-speed',
      text: [
        'A 1 mm drop falls at 4.0 m/s in still air. A breeze that rises faster than that carries it upward. A 5 mm drop needs 9.1 m/s. The formula was fitted to drops timed in a laboratory. It should not be used for mist finer than about 0.3 mm, and near 0.1 mm it gives nonsense. The drops themselves were timed at 1.17 m/s for 0.3 mm, 0.72 for 0.2 and 0.27 for 0.1.',
      ],
    },
    {
      title: 'How far a droplet can be thrown',
      text: [
        'If the drag grows in step with the speed, a droplet stops after its starting speed times its steady falling speed, divided by g. For 0.1 mm at 10 m/s that is 10 × 0.27 / 9.81 = 0.28 m. At such a speed the real drag is stronger, so it gets less far.',
      ],
    },
    {
      title: 'How far it drifts',
      text: [
        'Throw drops 30 m up in a steady wind of 5 m/s and let them come down. The 5 mm drop lands 30 / 9.1 × 5 = 16 m away, the 1 mm drop 37 m, and one of 0.3 mm, at the measured 1.17 m/s, 128 m. That is why the plants around a fall stand in belts: the wind sorts the drops by size.',
        'The real belt is wider for the fine drops, because the air near a big fall rises and swirls, and narrower on a dry day, when they evaporate on the way.',
      ],
    },
  ],
  scenes: ['Inside the Plume', 'Yosemite Falls', 'Seljalandsfoss'],
  see: ['sun-shafts', 'spray-bow', 'white-water', 'krimml', 'freezing', 'victoria', 'bridalveil'],
  sources: [
    { title: 'P. Lenard, Ueber die Electricität der Wasserfälle (1892)', publisher: 'Annalen der Physik, copy at Zenodo', url: 'https://zenodo.org/records/1587780' },
    { title: 'Characterization of ions at Alpine waterfalls', publisher: 'Atmospheric Chemistry and Physics', url: 'https://acp.copernicus.org/articles/12/3687/2012/acp-12-3687-2012.pdf' },
    { title: 'Temperatures, not hotels, likely alter Niagara Falls’ mist (2006)', publisher: 'University at Buffalo, on ScienceDaily', url: 'https://www.sciencedaily.com/releases/2006/04/060415110854.htm' },
    { title: 'A phenomenological relationship between vertical air motion and disdrometer derived A-b coefficients (prints the Atlas 1973 fit)', publisher: 'arXiv', url: 'https://arxiv.org/abs/1707.05225' },
    { title: 'How fast do raindrops fall?', publisher: 'NASA Global Precipitation Measurement Mission', url: 'https://gpm.nasa.gov/resources/faq/how-fast-do-raindrops-fall' },
    { title: 'Rain scavenging studies, progress report 7 (1970; prints the Gunn and Kinzer fall speeds of 1949)', publisher: 'University of Michigan, at the UNT Digital Library', url: 'https://digital.library.unt.edu/ark:/67531/metadc866998/m2/1/high_res_d/4068366.pdf' },
    { title: 'Spatial distribution characteristics of splashing rainfall caused by nappe flow impingement on a plunge pool (2023)', publisher: 'Frontiers in Environmental Science', url: 'https://www.frontiersin.org/journals/environmental-science/articles/10.3389/fenvs.2023.1096960/pdf' },
    { title: 'Zambezi and Victoria Falls National Parks General Management Plan (April 2024)', publisher: 'Zimbabwe Parks and Wildlife Management Authority', url: 'https://www.zimparks.org.zw/media/2024/07/Zambezi-Victoria-Falls-GMP_April_2024-Final.pdf' },
    { title: 'Guide to Victoria Falls National Park', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/travel/article/everything-you-need-to-know-victoria-falls-national-park-zimbabwe' },
    { title: 'Bridalveil Fall Viewing Area', publisher: 'National Park Service', url: 'https://www.nps.gov/places/000/bridalveil-fall.htm' },
  ],
}

const seasons: Entry = {
  id: 'seasons',
  title: 'A year of water',
  subject: 'water',
  summary: 'The same fall can thunder in May and be a wet stain in September.',
  text: [
    {
      title: 'Snow, rain or a lake',
      text: [
        'What a fall does through the year depends on what stands behind it. A river fed by snow rises when the snow melts. A river fed by rain follows the rains. A river that leaves a large lake changes much less, and one that drains several hardly at all.',
        'The diagram sets three gauged rivers side by side. At Happy Isles in Yosemite the Merced carries 38 times as much water in May as in September. The Rhine above the [Rhine Falls](rhine) carries about twice as much in June as in February. The busiest month on the [Niagara River](niagara) beats the quietest by 9 percent.',
      ],
    },
    {
      title: 'The river has a clock too',
      text: [
        'In spring the Merced also rises and falls once a day. The sun melts snow in the afternoon, high up, and the water has to walk. It gets to Yosemite Valley between eleven at night and three in the morning. So the loudest hour of the falls is one when nearly everybody is asleep.',
        'The rangers read the clock backward. As the lower snow goes, the water comes from farther up and arrives later. When the peak comes after three in the morning and it is only spring, there is not much snow left, and a dry summer is on its way.',
      ],
    },
    {
      title: 'A flood that takes a month',
      text: [
        'The rain that feeds [Victoria Falls](victoria) comes down mostly in Angola, hundreds of kilometers to the northwest. On 6 April 2020 the crest of a flood passed the gauge at Chavuma, where the Zambezi comes back into Zambia, with 5,825 m³/s. It reached the falls 27 days later and had shrunk to 4,568. In between lies a plain that the river covers every year like a shallow lake, and that takes its time to drain.',
        'That is why the falls are at their fullest in April and May, under a blue sky, when the rains are over. It also shows how little a mean is worth. On the same day in May a year before, 1,136 m³/s had gone over the edge, a quarter as much.',
      ],
    },
    {
      title: 'The biggest day is out of season',
      text: [
        'The highest water ever measured in Yosemite Valley did not come in May. It came on 2 January 1997, when warm rain fell on snow. Floods like that do more to a waterfall than years of ordinary springs. They [empty the pool](plunge-pool) and carry off the blocks at the foot, and the [cliff moves on](retreat).',
      ],
    },
    {
      title: 'When to go',
      text: [
        '[Yosemite Falls](yosemite) is at its best in spring and often a trickle by August. [Victoria Falls](victoria) peaks from March to May and thins to separate falls by October. [Jog](jog) wants the monsoon. [Dettifoss](dettifoss) runs hardest in August, when the glacier behind it is melting fastest.',
      ],
    },
    {
      title: 'Falls on a switch',
      text: [
        'At some falls a timetable matters more than the weather. The water of [Marmore](marmore) is let out of its pipes at set hours, after a sound signal. [Rjukanfossen](rjukanfossen) is let loose only now and then. At [Niagara](niagara) a treaty sets one flow for summer days and another for the rest. What the turbines take is in [power from a fall](hydropower).',
      ],
    },
    {
      title: 'A calendar that moves',
      text: [
        'All these months are means of the past. Where snow turns into rain, the peak comes earlier and the dry end of the summer gets longer. What has been measured so far is in [waterfalls in a warming climate](warming-climate).',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator has no calendar, but it has all the parts. [Yosemite Falls](scene:Yosemite Falls) with [Flow rate](control:flow) far down is August. [Flood Stage](scene:Flood Stage) is January 1997. In [Flood Memory](app:flood) a flood leaves its mark on the moss, which is how you read last spring on a real cliff.',
      ],
    },
  ],
  technical: [
    {
      title: 'Comparing rivers of any size',
      formula: 'discharge',
      text: [
        'The chart divides each month by the river’s own yearly mean, so that 100 percent is an average month. For the Merced in May, 36.79 / 10.585 = 3.48, or 348 percent. April to July together bring 81 percent of the year’s water.',
        'The months are means over 62 years for the Rhine and 30 for the others. One day can be far from either. The Rhine reached 1,173 m³/s in May 1999, more than twice an average June.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'The gauges stand near the falls and not on the lip. The Niagara gauge reads the river before the power stations take their share. Months are counted as equal in length, which moves the mean by well under one percent.',
      ],
    },
  ],
  diagram: 'year',
  scenes: ['Yosemite Falls', 'Jog Falls', 'Flood Stage'],
  see: ['warming-climate', 'discharge', 'hydropower', 'freezing', 'yosemite', 'rhine'],
  sources: [
    { title: 'The 1950 Niagara Treaty', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/nbc/watershed/faq/2' },
    { title: 'Discharge of the Rhine at Neuhausen, yearbook table', publisher: 'Swiss Federal Office for the Environment', url: 'https://www.hydrodaten.admin.ch/documents/Jahrestabellen/2288Q_20.pdf' },
    { title: 'Merced River at Happy Isles Bridge, gauge 11264500', publisher: 'United States Geological Survey', url: 'https://waterdata.usgs.gov/monitoring-location/USGS-11264500/' },
    { title: 'Niagara River at Buffalo, gauge 04216000', publisher: 'United States Geological Survey', url: 'https://waterdata.usgs.gov/monitoring-location/USGS-04216000/' },
    { title: 'Waterfalls in Yosemite', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/waterfalls.htm' },
    { title: 'Rollercoaster rivers', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/blogs/Rollercoaster-Rivers.htm' },
    { title: 'Spring flooding, Yosemite', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/learn/nature/flooding.htm' },
    { title: 'River flows at Victoria Falls and Chavuma', publisher: 'Zambezi River Authority', url: 'https://zambezira.org/node/753' },
    { title: 'Zambezi and Victoria Falls National Parks General Management Plan (April 2024)', publisher: 'Zimbabwe Parks and Wildlife Management Authority', url: 'https://www.zimparks.org.zw/media/2024/07/Zambezi-Victoria-Falls-GMP_April_2024-Final.pdf' },
    { title: 'Dettifoss - Vatnajökull National Park', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/jokulsargljufur/dettifoss' },
    { title: 'Orari e aperture (Cascata delle Marmore, official site)', publisher: 'Cascata delle Marmore official site (Comune di Terni concession)', url: 'https://cascatadellemarmore.info/orari-e-aperture/' },
  ],
}

const sound: Entry = {
  id: 'sound',
  title: 'The sound of a fall',
  subject: 'water',
  summary: 'Bubbles ring in the pool, and the biggest falls also make sound too low to hear.',
  text: [
    {
      title: 'Bubbles sing',
      text: [
        'Let a drop fall into still water. The splash itself makes little noise. What you hear is a pocket of air caught under the surface, which squeezes and swells very fast and rings. Marcel Minnaert worked out its pitch in 1933. In 2018 engineers filmed and recorded a dripping tap, and the plink was the bubble.',
        'A waterfall drives air into its [pool](plunge-pool) in bubbles of every size at once, so every pitch sounds together. The result is a hiss from the small ones and a rumble from the large.',
      ],
    },
    {
      title: 'C major with an F in it',
      text: [
        'In 1874 the Swiss geologist Albert Heim reported what trained musicians had written down at waterfalls in the Alps. At one fall after another it was the same: the chord of C, E and G, and with it an F that does not belong. The tones were clearest where the water crashed freely into a pool. A stream that only rushed along had none.',
        'It may be true, or a steady roar may be a place where an ear hears what it brought along. We found nobody who has gone back with a microphone.',
      ],
    },
    {
      title: 'Rattling windows',
      text: [
        'In the 1840s there were dams in Ohio, Connecticut and Massachusetts that annoyed the neighbors. When the water came over at a certain height, in one unbroken sheet, windows and doors shook in houses up to 2.5 miles away. A gentle breeze made it worse and a strong wind stopped it. Elias Loomis collected six cases in 1843 and estimated the beats. A long dam shook slowly and a short one fast, about as an organ pipe of that length would, lying on its side.',
        'A few obstacles on the crest, which broke the curtain up, were enough to spoil it.',
        'Engineers in Liège have built such a weir at full size, 3.5 m wide with a drop of 3 m. At low flows the sheet comes down with bands across it and hums between 30 and 50 beats a second. It has been compared to a helicopter and to an amplified bass. They laid a thick mat of synthetic horsehair where the water landed, and the hum stayed the same. So it is the sheet that beats the air, and not the landing. Air shut in behind the sheet makes it louder and steadier but is not needed. What starts it was still being studied in 2018.',
      ],
    },
    {
      title: 'Below hearing',
      text: [
        'Large falls make infrasound, waves too slow for the ear. In the 1960s John Rinehart measured how the ground trembles beside falls of different height. The taller the fall, the slower the tremble. It fits a simple idea: the noise of the landing runs up to the lip, nudges the water there, and that water brings the nudge down again. The Lower Falls of the [Yellowstone](yellowstone-lower) are felt by instruments at about 2 beats a second, up to 6 km off, and the strength follows the flow of the river closely.',
        'Researchers recorded the San Rafael, a fall of 144 to 150 m in Ecuador that [stopped flowing in 2020](how-long-a-fall-lives). Between 0.5 and 4.5 cycles a second, most of what they picked up was the fall. The sound grew stronger at times, which they took for high water. Its pitch stayed where it was. [Shoshone Falls](shoshone) has been recorded too.',
        'On 16 June 2009 instruments stood 500 m from [Niagara](niagara) for four minutes. The pressure went up and down by more than 100 pascals, 5 to 20 times a second. In the range that we can hear, that would hurt. By the sums below, about a tenth of a pascal would be left 400 km away.',
        'People who stand near [Dettifoss](dettifoss) report feeling it in the rock.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator makes a low roar, a hiss of spray and single bubbles that ring, and [Falls](app:falls) balances the three. A field recording of water can run beneath them. [Field recorder](app:field) picks which.',
      ],
    },
  ],
  technical: [
    {
      title: 'The pitch of a bubble',
      formula: 'bubble',
      text: [
        'At the surface the formula comes to 3.28 m/s divided by the radius. A bubble of 1 mm radius rings at about 3,300 Hz and one of 1 cm at 330. In the 2018 tests the three larger bubbles agreed within 10 percent. Two very small ones did not.',
        'A single bubble that rang at 4.5 Hz would need a radius of 0.73 m. Whether the low sound of a great fall comes from such pockets or from the sheet beating on the pool is not settled by the sources used here.',
      ],
    },
    {
      title: 'The dam as an organ pipe',
      text: [
        'A pipe open at both ends sounds at the speed of sound divided by twice its length. For the dam of 100 feet at East Windsor that is 340 / (2 × 30.5) = 5.6 Hz, and people had counted about 5. For the 450 feet at Springfield it is 1.2, and they had estimated 1.',
      ],
    },
    {
      title: 'Height and tremble',
      text: [
        'Rinehart’s falls lie near a line where the beats per second are the speed of sound divided by the height. For the 145 m of the San Rafael that makes 340 / 145 = 2.3 Hz, and 2 to 3 were recorded. For the 51 m of Niagara it makes 6.7, inside the range of 5 to 20. For the Lower Falls of the Yellowstone, 94 m, it makes 3.6 where about 2 were measured. As a rule of thumb it holds, and as a law it does not.',
      ],
    },
    {
      title: 'How far the sound carries',
      text: [
        'Sound that spreads evenly loses pressure in proportion to distance. From 100 Pa at 0.5 km, 100 × 0.5 / 400 = 0.13 Pa is left at 400 km. The sum takes no account of hills, wind or the bending of sound in the air. In a standard atmosphere the sound is bent upward and leaves a zone of silence from about 20 to 200 km.',
      ],
    },
  ],
  scenes: ['In the White Room', 'Dettifoss'],
  see: ['plunge-pool', 'white-water', 'how-long-a-fall-lives', 'dettifoss', 'shoshone', 'yellowstone-lower'],
  sources: [
    { title: 'The sound produced by a dripping tap is driven by resonant oscillations of an entrapped air bubble', publisher: 'Scientific Reports', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC6014985/' },
    { title: 'A. J. Bedard, Waterfall low-frequency vibrations and infrasound: implications for avian migration and hazard detection', publisher: 'NOAA Institutional Repository', url: 'https://repository.library.noaa.gov/view/noaa/44367/noaa_44367_DS1.pdf' },
    { title: 'Nappe oscillations on free-overfall structures: experimental analysis (2018)', publisher: 'Journal of Hydraulic Engineering, copy at the University of Liège', url: 'https://orbi.uliege.be/bitstream/2268/238862/1/Lodomez%20et%20al.%202018-%20Nappe%20oscillations%20on%20free%20overfall%20structures%20an%20experimental%20study.pdf' },
    { title: 'Seismic energy from waterfalls in Yellowstone National Park (2014)', publisher: 'American Geophysical Union', url: 'https://agu.confex.com/agu/fm14/webprogram/Paper25596.html' },
    { title: 'Acoustics as a tool for detecting and inferring streamflow', publisher: 'Boise State University and Sandia National Laboratories', url: 'https://www.osti.gov/servlets/purl/1643402' },
    { title: 'The disappearance of Ecuador’s tallest waterfall', publisher: 'NASA Earth Observatory', url: 'https://science.nasa.gov/earth/earth-observatory/the-disappearance-of-ecuadors-tallest-waterfall-146502/' },
    { title: 'Infrasound from Shoshone Falls, Idaho', publisher: 'Boise State University', url: 'https://scholarworks.boisestate.edu/fluvial_data/9' },
    { title: 'Waterfall phenomena (on Heim’s tones, 1874)', publisher: 'Science Frontiers', url: 'https://www.science-frontiers.com/sf119/sf119p12.htm' },
    { title: 'Musical tones of waterfalls', publisher: 'Weird Universe', url: 'https://www.weirduniverse.net/blog/comments/musical_tones_of_waterfalls' },
    { title: 'The Diamond Circle in North Iceland', publisher: 'Visit Iceland', url: 'https://www.visiticeland.com/article/diamond-circle/' },
  ],
}

const whiteWater: Entry = {
  id: 'white-water',
  title: 'Why falling water is white',
  subject: 'water',
  summary: 'Clear water turns white when it is full of surfaces.',
  text: [
    {
      title: 'Too many mirrors',
      text: [
        'A calm river is dark or blue, because light either goes in or bounces off one smooth surface. Break the water up and every bubble and drop is a mirror of its own. Light meets thousands of them, is turned at each one and comes back out in all directions. All colors come back together, and that looks white. Clouds, snow and the head on a glass of beer are white for the same reason.',
        'There is no white stuff in it. Let the foam stand for a minute and you have a bucket of plain water.',
      ],
    },
    {
      title: 'Not as white as it looks',
      text: [
        'The snow of Antarctica sends back nearly all the light that falls on it. Thick, fresh foam at sea sends back about half, and a thin patch less than a fifth. Foam looks so white because the water beside it is so dark. The foam was measured in Long Island Sound. We found no figures from a waterfall.',
        'Mist does worse. A small drop turns most of the light only a little and lets it go on its way. So a cloud of spray can hide the cliff behind it and still look gray, and a thin veil of it lights up when you look toward the sun.',
        'Bubbles driven deep send their light back through the water, and it comes out tinted. In the Sound they looked green.',
      ],
    },
    {
      title: 'Foam that stays',
      text: [
        'In a tank of filtered water most bubbles 4 mm across burst about 2 seconds after they came up, and the longest lasted some 10. Rafts of foam that turn in an eddy below a fall have help. Rotting leaves and wood give off compounds that work like soap, and with them the bubbles last. The foam gathers in lines where slow water meets fast, and turns brownish with age. It need not mean that somebody has spilled something.',
      ],
    },
    {
      title: 'Wet rock is dark',
      text: [
        'The same water that turns white in the air darkens whatever it lands on. For wet sand there are two explanations. Water between the grains makes each grain less of a mirror, so the light gets in deeper before it finds a way out. And some of the light on its way out is turned back at the skin of the water and has to try again. Each time a little more is lost. When it was measured, neither was enough alone.',
        'Black volcanic sand from Hawaii lost a third of the little light it gave back. A black sand with smooth, shiny grains hardly changed. Those were trays of sand. We found no such measurements from a cliff.',
      ],
    },
    {
      title: 'A dinner plate in the sea',
      text: [
        'In December 1870 the physicist John Tyndall had a white dinner plate weighted with lead and thrown overboard on a line. As it sank it turned green, and greener the deeper it got, even in water that looked like ink.',
        'That is how colored water works. The water takes the red out of the light. Something white has to send the rest back, or you see only darkness. In a wave it is the foam at the crest that lights the green glass underneath it.',
        'Two years later he stood at [Niagara](niagara). On the thin American side the river burst into foam at the ledge. At the Horseshoe it was deep, bent over in one piece and fell as a layer “of the most vivid green”.',
      ],
    },
    {
      title: 'An instrument for the right green',
      text: [
        'That green nearly became a matter of state. In the 1920s power companies wanted more of the Niagara, and a board of both countries had to find out how much water could go before the fall looked wrong. The physicist A. B. Clark built them a telecolorimeter, a sort of surveyor’s telescope for comparing the color of the curtain from point to point.',
        'The result was a number. At least 1.5 m (5 feet) of water at the edge, going no faster than 4.6 m (15 feet) a second, would keep the greenish blue. With less it goes white too soon. The treaty of 1950 let most of the river go, and [the edge was rebuilt](discharge) so that what remained would still pass for Niagara.',
      ],
    },
    {
      title: 'Where the white begins',
      text: [
        'On the smooth slope of a dam you can see the line. The water slides over the top like glass. Along the bed it rubs, and a turbulent layer grows upward from there. Where that layer reaches the surface, all at once the whole width is white. Engineers call the line the inception point and care about it a good deal, because air in the water protects the concrete.',
        'In a free fall there is no bed. The turbulence that the river brings with it roughens both faces of the sheet, and air eats its way in from the front and the back. A thick, calm river stays green longest. A shallow one that has just come down a rapid is white before it leaves the edge. After that it breaks into [surges](surges).',
      ],
    },
    {
      title: 'Colors of its own',
      text: [
        'The river going over the Lower Falls of the [Yellowstone](yellowstone-lower) keeps a green stripe where a notch in the lip holds the water deep.',
        'Water also carries color with it. Silt and rotted plants turn it brown or green. The river at [Dettifoss](dettifoss) is gray with ground-up rock. The pools of [Havasu](havasu) are blue-green. Dissolved minerals and [travertine](travertine) send that color back. For a river that is blue without any pigment, see [tricks of light](fire-falls).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Foam](control:foam) sets how much white the simulator draws, and [air between drops](control:realAir) how soon the sheet is eaten through. [Clear Over the Lip](scene:Clear Over the Lip) shows the crest, where the water is still in one piece. Turn both down and you have Clark’s problem in front of you: a fall can have too little white in it, too.',
      ],
    },
  ],
  technical: [
    {
      title: 'Counting surfaces',
      text: [
        'Light that meets water head on loses about 2 percent at the surface. From air into water that is ((1.333 − 1) / (1.333 + 1))² = 0.020. A ray that crosses 100 surfaces keeps 0.98^100 = 13 percent of itself on its first path. The rest has been turned aside, and hardly any of it is absorbed.',
        'At a slant a surface usually returns more than that, so as a rule less than 13 percent is left.',
      ],
    },
    {
      title: 'Hidden, but gray',
      text: [
        'Count how often, on average, light would be turned aside on its way straight through a cloud and call the number τ. The part that comes straight through is e^−τ. A cloud of small drops that swallows nothing, over dark ground, sends back about τ / (13 + τ).',
        'With τ = 3 only 5 percent gets straight through, and what lies behind is as good as gone. Yet the cloud sends back only 3 / 16 = 19 percent. To return half the light it needs τ = 13. The 13 is for the drops of a cloud in the sky and will be a little different for spray.',
      ],
    },
    {
      title: 'Foam in figures',
      text: [
        'In Long Island Sound the thickest foam returned about 50 percent of visible light, whitecaps 40 on average and thin foam 18. Older studies range from 40 to 75. The Antarctic snow returned 96 to 99.',
      ],
    },
    {
      title: 'The board’s five feet',
      text: [
        'Depth times speed is the flow over each meter of the edge: 1.52 m × 4.57 m/s = 7.0 m²/s. Today’s summer flow, spread evenly over the Horseshoe, is 3.8. So the green can only live in the middle of the bend, where the river is deeper than its average, and that is where you see it.',
      ],
    },
  ],
  scenes: ['Clear Over the Lip', 'In the White Room', 'Havasu Falls'],
  see: ['surges', 'fire-falls', 'spray', 'discharge', 'dettifoss', 'havasu'],
  sources: [
    { title: 'Why do breaking waves appear white?', publisher: 'Hong Kong Observatory', url: 'https://www.hko.gov.hk/en/education/earth-science/optical-phenomena/00361-why-do-breaking-waves-appear-white.html' },
    { title: 'John Tyndall, Fragments of Science', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/24527' },
    { title: 'The Niagara telecolorimeter (2018)', publisher: 'Environment & Society Portal, Rachel Carson Center', url: 'https://www.environmentandsociety.org/node/8492' },
    { title: 'Self-aeration on chute and stepped spillways', publisher: 'University of Queensland', url: 'https://staff.civil.uq.edu.au/h.chanson/self_aer.html' },
    { title: 'The colour of a waterfall', publisher: 'Scottish Wildlife Trust', url: 'https://scottishwildlifetrust.org.uk/2019/06/the-colour-of-a-waterfall/' },
    { title: 'H. M. Dierssen, Hyperspectral measurements, parameterizations, and atmospheric correction of whitecaps and foam (2019)', publisher: 'Frontiers in Earth Science', url: 'https://www.frontiersin.org/articles/10.3389/feart.2019.00014/full' },
    { title: 'S. G. Warren, Optical properties of ice and snow (2019)', publisher: 'Philosophical Transactions of the Royal Society A, copy at the University of Utah', url: 'https://www.math.utah.edu/~golden/resources/anthony_jajeh/Warren_Optical_Props_ice_and_snow_Phil_trans_2018.pdf' },
    { title: 'Radiative transfer revisited: two-stream models (lecture notes AT622)', publisher: 'Colorado State University', url: 'https://reef.atmos.colostate.edu/~odell/AT622/stephens_notes/AT622_section15.pdf' },
    { title: 'Effects of salinity on surface lifetime of large individual bubbles (2017)', publisher: 'Journal of Marine Science and Engineering, copy at the University of Delaware', url: 'https://publicutility.ceoe.udel.edu/envfluids/assets/pdf/2017jmse.pdf' },
    { title: 'Foam and foam lines', publisher: 'Environment Protection Authority Tasmania', url: 'https://epa.tas.gov.au/environment/water/water-topics/foam-and-foam-lines' },
    { title: 'H. Zhang and K. J. Voss, Bidirectional reflectance study on dry, wet, and submerged particulate layers (2006)', publisher: 'Applied Optics, copy at the University of Miami', url: 'https://web3.physics.miami.edu/~voss/ken/RefPapers/056_ZV_AO_2006.pdf' },
    { title: 'Water color', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/special-topics/water-science-school/science/water-color' },
    { title: 'Canyon Village and the Grand Canyon', publisher: 'National Park Service', url: 'https://www.nps.gov/yell/planyourvisit/canyonplan.htm' },
    { title: 'Havasupai Falls', publisher: 'Arizona Geological Survey', url: 'https://azgs.arizona.edu/havasupai-falls' },
    { title: 'Dettifoss - Vatnajökull National Park', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/en/areas/jokulsargljufur/dettifoss' },
  ],
}

const measuring: Entry = {
  id: 'measuring',
  title: 'How falls are measured',
  subject: 'water',
  summary: 'Why two honest people can give one waterfall two heights.',
  text: [
    {
      title: 'They shrink when you get closer',
      text: [
        'An early book gave the height of [Niagara](niagara) as 600 feet. By 1750 people with instruments had found it to be exactly 137. Those were French feet and make 44.5 m. Today’s sources say 51 to 54.',
        'In 1880 a waterfall of 4,000 to 5,000 feet was reported from the bush in New Zealand. The chief surveyor went in 1888 and brought back 1,904 feet, or 580 m, for all three leaps, and that has stood ever since. It is still one of the [highest falls](sutherland) there are.',
        '[Victoria Falls](victoria) went wrong the other way. In 1855 David Livingstone judged the drop to be about 100 feet. He came back five years later and let down a line with a few bullets on the end. It went 310 feet and stuck on a ledge, some 50 above the water. He had been out by more than three times.',
      ],
    },
    {
      title: 'Where does it start and stop?',
      text: [
        'A height needs a top and a bottom. Many falls have several steps with steep water between them. One person counts the single longest drop. Another counts from the first step to the last. The list of the world’s highest falls changes with the rule.',
        '[Angel Falls](angel) is given as 979 m, of which 807 are one plunge. [Tugela](tugela) is given as 948 or 983 in all, but its longest leap is about 411. [Yosemite](yosemite) is given as 740 with the cascades between its two big drops.',
      ],
    },
    {
      title: 'Line, barometer, theodolite',
      text: [
        'You can let down a line, as Livingstone did. You can carry a barometer from the foot to the top, because the air presses less the higher you are. Or you can measure angles from a known distance and work out the rest.',
        'The barometer is light and tells small lies. In August 1810 the geologist Jens Esmark took one to [Rjukanfossen](rjukanfossen), with a sextant and a telescope four feet long. He made the fall 271 m high. It is 104. The place he had picked for his readings lay 100 m too low, which explains most of it, and for years Norway had the highest waterfall in the world.',
        'Angles are heavier work. [Angel Falls](angel) was measured with a theodolite on 12 May 1949, along a line of sight that a group of Pemón had helped to cut through the forest. The two numbers above come from the engineer, Perry Lowrey. Hardly anyone has checked them.',
        'In 2016 Czech surveyors measured Tugela and announced 35 m more than the books give. That would put it 4 m ahead of Angel. By their account the older figures came from altimeters, read above and below and subtracted.',
      ],
    },
    {
      title: 'A mistake can last',
      text: [
        'Numbers are copied more often than they are measured. [Kaieteur](kaieteur) is often credited with an average flow that its own park calls a maximum. A figure in feet is rounded into meters, then turned back into feet and rounded again. The more precise it looks, the less likely it is that anyone stood there with a tape.',
      ],
    },
    {
      title: 'How this book does it',
      text: [
        'Height runs from the lip to the foot, all steps together. The longest single drop is given apart where a fall has more than one. When good sources differ, you see both ends of the range and a note. When none could be found, the figure is left out.',
        'No ranks are given. A ranking is only as good as the worst number in it. For the same reason the bars on the To scale page show ranges.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The water carries its own ruler. It needs 2 seconds for the first 20 m and 3.5 for 60, so the time that a [surge](surges) takes from lip to pool tells you what height the eye believes in. [Height to suggest](control:realHeight) is that trick in a slider. Set [Skógafoss](scene:Skógafoss) to 20 m and then to 100, and watch what the longer fall does to the size of the cliff.',
      ],
    },
  ],
  technical: [
    {
      title: 'Height from two angles',
      formula: 'sight',
      text: [
        'Stand 1,000 m from a fall, level with its foot. If the lip stands at 38.9 degrees, the fall is 1,000 × tan 38.9° = 807 m high. An error of a tenth of a degree is worth about 3 m. An error of 10 m in the distance is worth 8.',
        'The sum is least sensitive to the angle when the lip stands at about 45 degrees. Much closer in or much farther off, the same small error counts for more. From far off the distance is also harder to know.',
      ],
    },
    {
      title: 'Height from the air',
      text: [
        'Near sea level a cubic meter of air weighs about 1.2 kg. Climb one meter and the pressure falls by 1.2 × 9.81 = 11.8 Pa, so a hectopascal is worth 100 / 11.8 = 8.5 m. If the weather shifts by 2 hPa while you are on your way up, your waterfall has grown or shrunk by 17 m.',
        'A careful surveyor leaves a second barometer at the foot with someone who writes it down every quarter of an hour. A tired one does not.',
      ],
    },
  ],
  scenes: ['Angel Falls', 'Tugela Falls', 'Sutherland Falls', 'Skógafoss'],
  see: ['angel', 'tugela', 'sutherland', 'rjukanfossen', 'kinds', 'falling'],
  sources: [
    { title: 'Peter Kalm on Niagara (1750), in Historical accounts', publisher: 'Niagara Frontier', url: 'https://www.niagarafrontier.com/accounts.html' },
    { title: 'Donald Sutherland and the falls, item details', publisher: 'Museum of New Zealand Te Papa Tongarewa', url: 'https://collections.tepapa.govt.nz/object/23968' },
    { title: 'David and Charles Livingstone, Narrative of an Expedition to the Zambesi (1865)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/2519' },
    { title: 'Feirer 200 år med norsk turisme', publisher: 'NRK', url: 'https://www.nrk.no/vestfoldogtelemark/feirer-200-ar-med-norsk-turisme-1.7234560' },
    { title: 'Rjukanfossen (Tinn)', publisher: 'Store norske leksikon', url: 'https://snl.no/Rjukanfossen_-_Tinn' },
    { title: 'Apollon 2/2023 (research magazine)', publisher: 'University of Oslo', url: 'https://www.uio.no/forskning/forskningsnytt/apollon/om/utgaver/pdf/apollon-2023-utgave2.pdf' },
    { title: 'The first expedition to Angel Falls: history and feat', publisher: 'Meer', url: 'https://www.meer.com/en/81030-the-first-expedition-to-angel-falls-history-and-feat' },
    { title: 'Největší vodopád světa není v Americe, ale v Africe, odhalili čeští vědci (12 December 2016)', publisher: 'Czech Television (ČT24)', url: 'https://ct24.ceskatelevize.cz/clanek/veda/nejvetsi-vodopad-sveta-neni-v-americe-ale-v-africe-odhalili-cesti-vedci-104609' },
    { title: 'Tugela River, KwaZulu-Natal', publisher: 'South African Tourism', url: 'https://www.southafrica.net/gl/en/travel/article/tugela-river-kwazulu-natal' },
    { title: 'Waterfalls, Yosemite National Park', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/waterfalls.htm' },
    { title: 'Kaieteur National Park', publisher: 'Protected Areas Commission, Guyana', url: 'https://www.pac.gov.gy/kaieteur-national-park/' },
  ],
}

const kinds: Entry = {
  id: 'kinds',
  title: 'Kinds of waterfall',
  subject: 'water',
  summary: 'What counts as a waterfall, and the words people use for the different shapes.',
  text: [
    {
      title: 'No official list',
      text: [
        'A waterfall is a river going steeply over a ledge. How steep and how high is up to whoever is counting. National Geographic says outright that there is no standard way to sort them.',
        'Geomorphologists have tried for a firm rule. One of 1968 asks for a “very steep, commonly vertical fall of some magnitude”. One of 2000 is stricter: there must be a clear lip, and the foot may lie no farther out than a quarter of the height. A long slide down a slope is out. So are the great rapids of the [Congo](inga), which lead most lists by volume.',
      ],
    },
    {
      title: 'By shape',
      text: [
        'A plunge leaves the rock and drops through open air, like [Skógafoss](skogafoss) or [Kaieteur](kaieteur). A horsetail stays in touch with the rock most of the way. A fan spreads as it comes down. A punchbowl shoots into a round, wide pool.',
        'A block, or curtain, is a wide river going over a wide edge. [Niagara](niagara) and [Victoria Falls](victoria) are the famous ones. A segmented fall is split by rock into separate streams. [Iguazú](iguazu) has 150 to 300, depending on the river.',
        'A cascade runs down a stair of small steps. A tiered fall comes down in a few big ones, as [Yosemite](yosemite) does. A chute squeezes through a gap. [Murchison Falls](murchison) is one.',
        'The same fall can change its kind with the season. A plunge in May may be a horsetail in September, when there is no longer enough water to carry it clear of the rock.',
      ],
    },
    {
      title: 'By how it was made',
      text: [
        'A geologist would rather ask why there is a step at all. Hard rock may [lie on soft](retreat), as at Niagara. A glacier may have left a side valley [hanging](hanging-valley). A [flood](megafloods) may have torn the river bed away. Lava may have filled a valley. Water full of lime can even [build the step itself](travertine).',
        'In 2020 the geographer Andrew Goudie listed 50 falls of more than 165 m with their settings. The list is not complete, but it leans one way: 28 stand where glaciers have been, and 15 where a river runs off the edge of a high plateau. If you want a high waterfall, look for old ice or an old plain with a broken edge.',
      ],
    },
    {
      title: 'By how it looks to you',
      text: [
        'In 1993 Gregory Plumb, a geographer in Tennessee, put a number on the impression. His scale starts from the height, adds something for the width, and corrects for the amount of water and for how upright the rock is. Ten points more means twice the waterfall. He added that it was not meant for engineers.',
        'It shares one good idea with the scale for noise. We do not see twenty meters more in the same way on a fall of 30 m and on one of 300.',
      ],
    },
    {
      title: 'Words for them',
      text: [
        'In the north of England a waterfall is a force, and that has nothing to do with strength. The Vikings called it a fors, and [High Force](high-force) is the same word as the foss in Skógafoss. A spout is what it sounds like, and a snout is a nose. In Welsh a waterfall is a rhaeadr, and a pistyll is a spout or, once more, a waterfall. Pistyll Rhaeadr, in the hills of mid Wales, has it both ways.',
      ],
    },
    {
      title: 'Odd ones',
      text: [
        '[Dry Falls](dry-falls) has had no water since the Ice Age. [Trümmelbach](trummelbach) is inside a mountain. [Blood Falls](blood-falls) is salty water that seeps from a glacier and rusts. In the [Denmark Strait](denmark-strait) cold seawater slides under warmer water to a depth of about 3,500 m, and nothing shows at the surface. [Guaíra](guaira) and [Celilo](celilo) lie under reservoirs. More of this sort are in [waterfalls out of sight](falls-out-of-sight), and the strangest are [on other worlds](other-worlds).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Skógafoss](scene:Skógafoss) is the plunge, [Iguazú Falls](scene:Iguazú Falls) the segmented one, [Yosemite Falls](scene:Yosemite Falls) the tiers and [Plitvice Lakes](scene:Plitvice Lakes) the steps that build themselves. In [Falls](app:falls) you can go through them side by side.',
      ],
    },
  ],
  scenes: ['Skógafoss', 'Iguazú Falls', 'Yosemite Falls', 'Plitvice Lakes'],
  see: ['measuring', 'retreat', 'hanging-valley', 'travertine', 'falls-out-of-sight', 'other-worlds'],
  sources: [
    { title: 'Waterfall', publisher: 'National Geographic Education', url: 'https://education.nationalgeographic.org/resource/waterfall/' },
    { title: 'A. S. Goudie, Waterfalls: forms, distribution, processes and rates of recession (2020)', publisher: 'Quaestiones Geographicae', url: 'https://sciendo.com/pdf/10.2478/quageo-2020-0005' },
    { title: 'G. A. Plumb, A scale for comparing the visual magnitude of waterfalls (1993)', publisher: 'East Tennessee State University', url: 'https://dc.etsu.edu/etsu-works/11659' },
    { title: 'Glossary of Welsh place-name elements', publisher: 'Royal Commission on the Ancient and Historical Monuments of Wales', url: 'https://placenameswales.esdm.co.uk/geirfa?search=R' },
    { title: 'The varying names for a waterfall in the UK', publisher: 'BaldHiker', url: 'https://www.baldhiker.com/?p=42610' },
    { title: 'Iguazú National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/iguazu-national-park/' },
    { title: 'Where is Earth\'s largest waterfall?', publisher: 'NOAA National Ocean Service', url: 'https://oceanservice.noaa.gov/facts/largest-waterfall.html' },
    { title: 'Researchers solve the century-old mystery of Blood Falls', publisher: 'University of Alaska Fairbanks', url: 'https://www.uaf.edu/news/archives/news-archives-2010-2021/researchers-solve-the-100-year-old-mystery-of-blood-falls.php' },
    { title: 'Trümmelbach Waterfalls', publisher: 'Jungfrau Region Tourismus', url: 'https://jungfrauregion.swiss/en/summer/see-and-do/excursions/trip-destinations/truemmelbach-waterfalls/' },
    { title: 'Sun Lakes-Dry Falls State Park', publisher: 'National Park Service', url: 'https://www.nps.gov/places/sun-lakes-dry-falls-state-park.htm' },
  ],
}

const hydropower: Entry = {
  id: 'hydropower',
  title: 'Power from a fall',
  subject: 'water',
  summary: 'How falling water becomes electricity, and what is left to look at afterward.',
  text: [
    {
      title: 'Water times height',
      text: [
        'A turbine takes the energy that a river would otherwise spend on churning and noise. Two things count. One is how much water goes through in a second. The other is how far it comes down, which engineers call the head. One cubic meter a second falling 100 m gives nearly 0.9 megawatts.',
        'Twice the height is worth as much as twice the water. A small stream off a mountain can do the work of a river on a plain. At Bieudron in the Swiss Alps water comes down a pipe from 1,883 m up, the greatest head in use. Less than 75 m³ a second would run its 1,200 megawatts. The [Rhine Falls](rhine) have five times that water and 23 m, and would give 74.',
      ],
    },
    {
      title: 'Around the fall, not over it',
      text: [
        'A power plant needs the drop and not the view. Water is taken from the river above the lip and led down through a pipe or a tunnel. Whatever goes that way no longer goes over the edge.',
        '[Churchill Falls](churchill) shrank to a trickle in 1971. The mean flow over the [Blue Nile Falls](blue-nile) went from about 128 m³/s to about 41 when a second plant opened. At [Marmore](marmore) the river is let back over the edge at set hours.',
      ],
    },
    {
      title: 'A wheel the size of a plate',
      text: [
        'The old wooden wheels could use a drop of a few meters. A mill at the foot of a high fall stood beside more power than it could touch. Benoît Fourneyron let the water in at the middle of a small closed wheel and threw it out through curved blades at the rim.',
        'In 1837 one was put under a head of 108 m in the Black Forest. The wheel was 33 cm across, no larger than a big dinner plate. It ran at 2,300 turns a minute and gave 30 horsepower by one account and 60 by another. The bearings could not stand it for long. The first big machines at [Niagara](niagara) in 1895 were of the same kind.',
      ],
    },
    {
      title: 'Three wheels',
      text: [
        'The Francis turbine of 1849 works from the outside in. Water comes in around the rim, pushes past fixed blades and leaves by the middle. It is still one of the commonest.',
        'Pelton’s wheel of the 1870s came out of the American gold mines and is for great heights. Jets of water strike a ring of buckets in the open air. The three at Bieudron make 400 megawatts each.',
        'Kaplan’s wheel of the 1910s looks like the propeller of a ship with blades that turn on their own roots. It suits a big river and a small drop.',
      ],
    },
    {
      title: 'A waterfall by wire',
      text: [
        'At first the power of a fall was good only for whatever stood next to it. In 1891 a wire on poles carried it from the Neckar at Lauffen to an exhibition in Frankfurt, 175 km away. Three quarters came out at the other end.',
        'There it ran a pump, and the pump ran a waterfall. So water that had fallen at Lauffen fell again in Frankfurt, by wire. After that a waterfall far from anywhere was suddenly worth a pipe.',
      ],
    },
    {
      title: 'Under the falls',
      text: [
        'At [Snoqualmie](snoqualmie) in 1899 engineers put the whole plant in a chamber cut in the rock under the falls. The [Congo at Inga](inga) has more water than any other fall in this book except the one [under the sea](denmark-strait). Its two plants came in 1972 and 1982 and use a small part of it.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Turbine House](scene:Turbine House) and [Flood Control Room](scene:Flood Control Room) are invented places, with real water. The simulator does not work out their power. The diagram here does. In [HEADWORKS](app:headworks) you decide what goes to the wheel and what goes over the edge.',
      ],
    },
  ],
  technical: [
    {
      title: 'The sum',
      formula: 'power',
      text: [
        'Churchill Falls has a head of 312.4 m and an average flow of 1,387.5 m³/s. At 90 percent that is 0.9 × 1,000 × 9.81 × 1,387.5 × 312.4 = 3,830 MW. The station is rated at 5,428 MW. It is built to take more than the average when power is wanted, and it stores water when it is not.',
        'The big power stations on the Niagara stand several kilometers below the falls, and the water of the American one drops about 93 m. At that figure and 90 percent, the whole river, 5,700 m³/s, would give 4,680 MW. A [treaty](niagara) keeps a good part of it on the falls.',
      ],
    },
    {
      title: 'How fast the little wheel had to turn',
      text: [
        'Water that has fallen 108 m comes in at √(2 × 9.81 × 108) = 46 m/s if nothing slows it. The rim of a wheel 33 cm across that turns 2,300 times a minute moves at π × 0.33 × 2,300 / 60 = 40 m/s, nearly as fast. That is what a turbine is for. It lets the water leave with little speed left.',
        'At 80 percent, 30 horsepower from that height need only 26 liters a second.',
      ],
    },
    {
      title: 'Which turbine?',
      text: [
        'The diagram changes from Kaplan to Francis at 40 m and from Francis to Pelton at 400 m. Real choices overlap widely and depend on the flow as well as the head.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'Water rubs against the walls of its pipes and loses some of its head before it arrives. A river does not run at its average all year. The sum also says nothing of what a reservoir covers.',
      ],
    },
  ],
  diagram: 'power',
  scenes: ['Turbine House', 'Flood Control Room', 'The All-Night Substation'],
  see: ['discharge', 'seasons', 'churchill', 'niagara', 'marmore', 'inga'],
  sources: [
    { title: 'P.-L. Viollet, From the water wheel to turbines and hydroelectricity (2017)', publisher: 'Comptes Rendus Mécanique, Académie des sciences', url: 'https://comptes-rendus.academie-sciences.fr/mecanique/item/10.1016/j.crme.2017.05.016.pdf' },
    { title: 'Centenary of the water turbine (1927)', publisher: 'Grace’s Guide', url: 'https://www.gracesguide.co.uk/Centenary_of_the_Water_Turbine_(1927)' },
    { title: 'Lauffen to Frankfurt 1891', publisher: 'Edison Tech Center', url: 'https://edisontechcenter.org/LauffenFrankfurt.html' },
    { title: 'Hydroelectric power', publisher: 'United States Bureau of Reclamation', url: 'https://www.usbr.gov/power/edu/pamphlet.pdf' },
    { title: 'Types of hydropower turbines', publisher: 'United States Department of Energy', url: 'https://www.energy.gov/cmei/water/types-hydropower-turbines' },
    { title: 'Types of turbines', publisher: 'Hydro-Québec', url: 'https://hydroquebec.com/learning/hydroelectricite/types-turbines.html' },
    { title: 'Churchill Falls: engineering and specifications', publisher: 'IEEE Canada', url: 'https://ewh.ieee.org/reg/7/millennium/churchill/cf_engineering.html' },
    { title: 'Power plant profile: Robert Moses Niagara', publisher: 'Power Technology', url: 'https://www.power-technology.com/marketdata/power-plant-profile-robert-moses-niagara-us/' },
    { title: 'Evaluation of Current and Future Water Resources Development in the Lake Tana Basin, Ethiopia (IWMI Research Report 134)', publisher: 'International Water Management Institute', url: 'https://assets.publishing.service.gov.uk/media/57a08b3340f0b64974000a20/RR134.pdf' },
    { title: 'Snoqualmie Falls generators begin producing electricity on July 31, 1899.', publisher: 'HistoryLink.org, Online Encyclopedia of Washington State History', url: 'https://www.historylink.org/File/3533' },
    { title: 'Questions and answers on World Bank support for the Grand Inga development programme (2024)', publisher: 'World Bank', url: 'https://www.worldbank.org/en/news/factsheet/2024/10/09/questions-and-answers-on-world-bank-support-for-the-democratic-republic-of-congos-afe-drc-grand-inga-development-program' },
  ],
}

const surges: Entry = {
  id: 'surges',
  title: 'Surges, comets and arrowheads',
  subject: 'water',
  summary: 'Tall falls come down in heavy pieces with ragged tails, one above another.',
  text: [
    {
      title: 'Pick one and follow it',
      text: [
        'Stand well back from a tall fall and let your eye drop with the water. The curtain turns out to be made of separate pieces. Each has a dense white front, often pointed, and trails a thinner tail. Another follows above it, and another above that.',
        'No single name has stuck. People have called them comets, rockets, cones and arrowheads. This book calls them surges.',
      ],
    },
    {
      title: 'Livingstone’s comets',
      text: [
        'David Livingstone looked into the chasm at [Victoria Falls](victoria) in 1855. He wrote that the water broke into “pieces of water, all rushing on in the same direction”, each throwing off rays of foam like steel burning in oxygen. The white sheet looked to him like “myriads of small comets”. He added that he had never seen anyone else mention it.',
        'John Muir did, in Yosemite. He put the change two or three hundred feet below the brow and described the heads as nearly solid water, white as pressed snow, with the tail worn off them by the air. One night he crept behind the [upper fall](yosemite) to see the moon through it. The wind let the water swing back, and what had looked thin and harmless from below hit his shoulders like gravel and big hailstones.',
      ],
    },
    {
      title: 'Cones and bands',
      text: [
        'The geographer Vaughan Cornish took his notebook to the falls of the Bernese Oberland in the summers of 1904 and 1905. On the Tschingelbach he found the cones very perfect. A year later the same fall came down in bands right across, because the water above it was sliding over a steep rock face in waves.',
        'At Isetwald, on the Lake of Brienz, he saw that the cones left the top close together and were far apart lower down. He saw the same cones in the snow of avalanches that jumped the cliffs of the Eiger. At Niagara they were plain in the thin American Falls, while the thick green water of the Horseshoe held together much better.',
        'He also put his hand into a small cascade. It felt “a succession of sharp buffets”.',
      ],
    },
    {
      title: 'Why a sheet comes apart',
      text: [
        'Falling water speeds up, so what is ahead keeps running away from what is behind. The sheet has to stretch, and it gets thinner until it tears. Cornish thought this mattered more than the rubbing of the air. The air then does the trimming. It holds back the edges and the small drops and leaves the heavy middle in front, and that draws the point.',
        'Laboratories have measured the tearing over weirs up to 2 m high. Once a sheet has fallen about 15 times the depth of the water behind the crest, air has worked its way right through it and the solid core is nearly gone. Close to the crest more of it gets in from underneath than from above. By 18 times, half of what comes down is air. Past 33 there is no part of the sheet left that is as much as half water.',
        'For the summer daytime flow over the [Horseshoe](niagara) that first limit would lie about 26 m down, half the height. The weirs were far smaller than Niagara, so take it as a hint.',
        'What is torn stays torn. Surface tension pulls the ragged edges back. A small hole can still close, but one that is wide compared with the thickness of the sheet only grows.',
      ],
    },
    {
      title: 'When the river is already beating',
      text: [
        'Some surges are made before the edge. Thin, fast water on a steep, smooth bed cannot stay level. It gathers into steps that run downhill, called roll waves. You can see them where a pavement is washed down with a hose.',
        'Cornish timed them in a stone channel at Merligen, on Lake Thun. It was 415 m long and dropped at least 1 m in 14. The water went in with no regular beat, 5 to 9 cm deep. It came out in waves 20 m apart, 20 cm deep at the crest and 4 cm between. The bigger waves ran faster, caught the smaller ones and swallowed them.',
        'Rough, slow rivers do not do this. A waterfall below a calm pool has to make its own surges.',
      ],
    },
    {
      title: 'Do they overtake?',
      text: [
        'Two equal lumps never do. They fall by the same rule, and the one that left first stays first. A heavy lump does pass what the air has slowed. It runs through the spray and the thin water of the surge before it, which is one reason the fronts look so crisp against what lies behind them.',
        'The bottom of the fall gets the beat. John Tyndall, who had himself taken under Niagara in 1872, said that the water ends in “periodic gushes”. Basil Hall stood behind the Horseshoe in 1827 with a barometer, and the mercury shivered by about a millimeter all the time.',
      ],
    },
    {
      title: 'What nobody has measured',
      text: [
        'Roll waves have a large literature, and so do the sheets that fall from dams. For the comets of a natural fall, two searches made for this book found nothing newer than Cornish. How often they come, how large they grow and what sets the size still seem to be open questions.',
        'So we counted. In a clip of [Skógafoss](skogafoss) lasting not quite six seconds, a clear front passes every 0.7 to 0.9 seconds and a heavy one about every 2. Few show in the first third of the drop. Below that there are four or five, one above another, down to the mist. One clip from one day proves little, but anyone with a phone can add to it.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Skógafoss](scene:Skógafoss) has them, with [Height to suggest](control:realHeight) at 60 m and [Surges](control:realSurges) all the way up. [Surge size](control:surgeSize) and [Surge pace](control:surgeRate) change what comes over the lip. In most scenes surges start at zero, and a fall of a few meters has none. Slow the scene down in [Time scale](app:speed) and follow one to the pool.',
      ],
    },
  ],
  technical: [
    {
      title: 'How the gap grows',
      formula: 'gap',
      text: [
        'Two lumps leave the lip half a second apart and fall 60 m with nothing to slow them. When the first one lands it has been falling for 3.50 s. The second is then 9.81 × 3.50 × 0.5 − 9.81 × 0.5² / 2 = 15.9 m behind. At the start the gap was only 1.2 m.',
        'The second still lands exactly half a second later. The distance between surges grows on the way down, and the beat stays the same.',
      ],
    },
    {
      title: 'What drag does to the order',
      text: [
        'On its own, a drop of 3 mm settles at 7.9 m/s. A lump of water 10 cm across, if it held together, would head for 38 m/s. Over the 436 m of the upper fall in Yosemite the lump needs 14 s and the drop 55 s. With no air both would take 9.4 s.',
        'In a crowded curtain the drops are dragged down by the air around them, which is falling too. The difference is smaller there.',
      ],
    },
    {
      title: 'How fast a hole opens',
      text: [
        'The edge of a thin sheet draws back at √(2σ / (ρ × d)), where σ is the surface tension, 0.073 N/m for water at room temperature, and d the thickness. For a sheet 1 cm thick that is √(2 × 0.073 / (1,000 × 0.01)) = 0.12 m/s, and for one of 1 mm 0.38 m/s. Beside water that comes down at 10 or 20 m/s this is slow. It is quick only where the sheet is already very thin.',
      ],
    },
    {
      title: 'When roll waves start',
      formula: 'froude',
      text: [
        'Theory for a wide channel says that a steady flow breaks into roll waves once F is above 2. For turbulent water in wide channels the United States Geological Survey gives about 1.6 as a guide. At Merligen the water ran at about 3 m/s and was 5 cm deep where it went in, so F = 3.05 / √(9.81 × 0.051) = 4.3.',
        'The bed must also be long enough for the waves to grow. That is why they show on spillways and conduits more than on a ledge.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'The sums treat each lump as a ball that keeps its size. Real ones lose water all the way down. The limits of 15, 18 and 33 come from even sheets over sharp weirs in still air, not from a rough river edge with wind.',
      ],
    },
  ],
  diagram: 'falling',
  scenes: ['Skógafoss', 'Yosemite Falls', 'Victoria Falls'],
  see: ['falling', 'skogafoss', 'yosemite', 'white-water', 'spray', 'behind-the-fall'],
  sources: [
    { title: 'Vaughan Cornish, Waves of the Sea and Other Water Waves (1910)', publisher: 'T. Fisher Unwin (scan at the Internet Archive)', url: 'https://archive.org/details/wavesofseaotherw00cornuoft' },
    { title: 'David Livingstone, Missionary Travels and Researches in South Africa (1857)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/cache/epub/1039/pg1039.txt' },
    { title: 'John Muir, The Yosemite (1912)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/cache/epub/7091/pg7091.txt' },
    { title: 'John Tyndall, Niagara, in Fragments of Science', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/cache/epub/24527/pg24527.txt' },
    { title: 'Basil Hall, Travels in North America, volume 1 (1829)', publisher: 'Internet Archive', url: 'https://archive.org/details/travelsinnortham01hall' },
    { title: 'Air–Water Properties in Rectangular Free-Falling Jets (2021)', publisher: 'Water, MDPI', url: 'https://www.mdpi.com/2073-4441/13/11/1593' },
    { title: 'Experimental characterization of air entrainment in rectangular free falling jets (2020)', publisher: 'Water, MDPI', url: 'https://www.mdpi.com/2073-4441/12/6/1773' },
    { title: 'N. Savva and J. W. M. Bush, Viscous sheet retraction (2009)', publisher: 'Journal of Fluid Mechanics, copy at MIT', url: 'https://thales.mit.edu/bush/wp-content/uploads/2012/09/savva_JFM.pdf' },
    { title: 'Nonlinear evolution of small disturbances into roll waves in an inclined open channel (1992)', publisher: 'Journal of Fluid Mechanics', url: 'https://doi.org/10.1017/s0022112092002830' },
    { title: 'Free-surface instability correlations, Water-Supply Paper 1592-C', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/wsp/1592c-d/report.pdf' },
    { title: 'The Kumatologist: Vaughan Cornish’s Wave Studies', publisher: 'The Public Domain Review', url: 'https://publicdomainreview.org/collection/cornish-waves' },
    { title: 'Skógafoss waterfall in Iceland, video by Alexander Grebenkov (CC BY 3.0)', publisher: 'Wikimedia Commons', url: 'https://commons.wikimedia.org/wiki/File:Sk%C3%B3gafoss_waterfall_in_Iceland.webm' },
  ],
}

const warming: Entry = {
  id: 'warming-climate',
  title: 'Waterfalls in a warming climate',
  subject: 'water',
  summary: 'Same cliffs, other timetables: what has been measured, and what is only expected.',
  text: [
    {
      title: 'A fall is a messenger',
      text: [
        'A waterfall makes no water. It shows what the country above it has to spare that day. When the weather changes over decades, the cliff stays where it is and the calendar moves. That is easy to say and hard to prove for any single fall, because good years and bad years lie so far apart. Most falls have no gauge at all.',
      ],
    },
    {
      title: 'Snow that comes as rain',
      text: [
        '[Yosemite Falls](yosemite) lives almost entirely on melting snow. It peaks in late spring, when as much as 26 m³ of water a second goes over, and most years it is dry by late summer. The park’s hydrologists expect this calendar to slide. Where it is warmer, more of the winter falls as rain and runs off at once, and what snow there is melts sooner.',
        'If that goes on, a visitor may one day find the great show in winter and a bare wall at midsummer. The total over the year need not change much. What goes is the store.',
      ],
    },
    {
      title: 'Ice: more first, then less',
      text: [
        'A river under a glacier does something that surprises people. As the ice melts faster the river rises, for decades. Then there is less ice to melt, and it sinks. The turning point is called peak water. Matthias Huss and Regine Hock worked it out for 56 large river basins in 2018. In almost half of them the top has already been passed, above all where the glaciers are small.',
        'The falls of [Trümmelbach](trummelbach) are inside a mountain and carry the melt of the Jungfrau’s glaciers. For them too a hot summer means more water, until there is not enough ice left to give it.',
        'Retreating ice also makes waterfalls. It leaves polished steps and hollows, and the melt runs over them. In the Swiss Alps nearly 1,200 new lakes have appeared since 1850 where there used to be glacier. Nobody seems to have counted the falls.',
      ],
    },
    {
      title: 'The year Victoria Falls was a cliff',
      text: [
        'In November 2019 photographs of a dry black wall went round the world with the headline that climate change had switched off [Victoria Falls](victoria). It is more interesting than that. The falls shrink to a shadow every October and November, just before the rains. But that year was very low, below the old record of 1995 according to one researcher who follows it.',
        'Kaitano Dube had looked at forty years of weather there. The yearly rainfall had not changed in any way that statistics could confirm. The rains had started to come later, though, and October days had become nearly 4 degrees hotter. The dry season was longer and thirstier. A flow specialist asked at the time said that one bad year proves nothing, and that if they kept coming you could begin to say so. In 2024, after another El Niño, the flow of April was the lowest for that month on the chart.',
      ],
    },
    {
      title: 'And too much',
      text: [
        'Warm air holds more water, and gives it back in larger portions. [Iguazú](iguazu) normally carries 1.5 million liters a second. On one day in October 2023 it was 24 million, and in October 2026 nearly 16 million, with walkways closed both times. The record is still from 2014, 46 to 47 million.',
        'Whether a given flood was made worse by the warming takes a separate study each time. Scientists blamed an unusually strong El Niño for the rains of 2026.',
      ],
    },
    {
      title: 'Thin ice',
      text: [
        'The best records of [frozen falls](freezing) are the ones that ice climbers keep. In New Hampshire twenty winters of weekly photographs and reports were compared with the temperature. The season for one classic route lasted 97 days on average. If emissions stay very high, the models leave 30 of them by the end of the century. If they come down, 64.',
      ],
    },
    {
      title: 'What is not known',
      text: [
        'We found no survey of how the world’s waterfalls as a group have changed. There is good work on snow, glaciers and rivers, and careful work at a few famous falls.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'Try a year in two minutes. Open [Yosemite Falls](scene:Yosemite Falls) and bring [flow rate](control:flow) down from full to nothing, then turn [air temperature](control:airTemp) and [ice growth](control:iceGrowth) on it. [The Melt Line](scene:The Melt Line) and [First Snow](scene:First Snow) stand on the border that is moving.',
      ],
    },
  ],
  technical: [
    {
      title: 'Counting cold days',
      text: [
        'The New Hampshire study fitted a straight line between the number of days that stay below 0 °C and the length of the ice season, and fed it with 29 climate models. From 97 days the season falls to 70 by the middle of the century on the high path and to 76 on the middle one. The authors warn that length is not quality. How thick the ice gets depends on how cold the days are, and not only on how many there are.',
      ],
    },
  ],
  diagram: 'year',
  scenes: ['Yosemite Falls', 'The Melt Line', 'First Snow'],
  see: ['seasons', 'freezing', 'victoria', 'yosemite', 'trummelbach', 'iguazu'],
  sources: [
    { title: 'Climate Change: Snowpack and Waterfalls', publisher: 'Yosemite National Park, U.S. National Park Service', url: 'https://www.nps.gov/yose/learn/nature/ccsnowpack.htm' },
    { title: 'Declining glaciers may affect water availability this century (2018)', publisher: 'University of Alaska Fairbanks', url: 'https://uaf.edu/news/archives/news-archives-2010-2021/declining-glaciers-may-affect-water-availability-this-century.php' },
    { title: 'Global-scale hydrological response to future glacier mass loss (2018)', publisher: 'Nature Climate Change', url: 'https://doi.org/10.1038/s41558-017-0049-x' },
    { title: 'Nearly 1,200 new glacial lakes discovered (2021)', publisher: 'Eawag', url: 'https://www.eawag.ch/en/news-agenda/news-portal/news-detail/1200-new-glacial-lakes-discovered/' },
    { title: 'Drought at Victoria Falls: a climate story with a twist (2019)', publisher: 'Weather Underground', url: 'https://www.wunderground.com/cat6/Drought-Victoria-Falls-Climate-Story-Twist' },
    { title: 'El Niño’s Implications for the Victoria Falls Resort (2024)', publisher: 'Sustainability, MDPI', url: 'https://www.mdpi.com/2071-1050/16/12/5087' },
    { title: 'Victoria Falls dries drastically after worst drought in a century (2019)', publisher: 'World Economic Forum', url: 'https://www.weforum.org/stories/2019/12/victoria-falls-dries-drastically-after-worst-drought-in-a-century/' },
    { title: 'Storms swell Iguazú waterfalls to near-decade-high flow (2023)', publisher: 'Buenos Aires Times', url: 'https://www.batimes.com.ar/news/argentina/storms-swell-iguazu-waterfalls-to-near-decade-high-flow.phtml' },
    { title: 'Vazão das Cataratas do Iguaçu chega a 13 milhões de litros por segundo (2026)', publisher: 'Agência Brasil', url: 'https://agenciabrasil.ebc.com.br/radioagencia-nacional/meio-ambiente/audio/2026-10/vazao-das-cataratas-do-iguacu-chega-13-milhoes-de-litros-por-segundo' },
    { title: 'Greetings from the Brazil-Argentina border (2026)', publisher: 'NPR Illinois', url: 'https://www.nprillinois.org/2026-10-22/greetings-from-the-brazil-argentina-border-where-waterfalls-are-flowing-at-near-record-rates' },
    { title: 'Implications of warming winters for ice climbing guides (2023)', publisher: 'Frontiers in Human Dynamics, NSF copy', url: 'https://par.nsf.gov/servlets/purl/10436490' },
  ],
}

const lightTricks: Entry = {
  id: 'fire-falls',
  title: 'Tricks of light',
  subject: 'water',
  summary: 'Water like lava, rocks that rise and a river dyed by nothing.',
  text: [
    {
      title: 'Water like lava',
      text: [
        'On a few evenings in February [Horsetail Fall](horsetail-yosemite) in Yosemite can glow like lava. A color photograph by Galen Rowell made it famous in 1973.',
        'Three things have to be right. In the second half of February the sun sets in just the direction from which it can graze the east shoulder of El Capitan. The wall behind has to be in shadow already, because the glow is mostly contrast. And there has to be water, which comes from a tiny patch of snow above. In some years it all fits on one or two evenings.',
        'The sun passes through the same place again around 20 October. The light is right then too. As a rule the fall is dry.',
      ],
    },
    {
      title: 'Rocks that climb',
      text: [
        'Look hard at one spot in a fall for half a minute, then at the rock beside it. The rock rises. Robert Addams noticed it at the Falls of Foyers on Loch Ness and published it in 1834. It is known as the waterfall illusion.',
        'The cause lies behind the eye. The nerve cells that report downward motion tire of it, and for some seconds the ones that report upward motion outvote them.',
      ],
    },
    {
      title: 'Why great falls fall slowly',
      text: [
        'A high fall seen from far away seems to float down. It is a matter of angles. Water at 30 m/s seen from 100 m sweeps across 17 degrees of the view in the first second. From 2 km it is less than one degree, about twice the width of the moon. The eye reads slow. In a picture this is the surest sign of size: speed the water up, and a cliff of 300 m shrinks to a garden wall.',
      ],
    },
    {
      title: 'The silk in photographs',
      text: [
        'No eye sees the smooth white veil of the calendars. The camera makes it by keeping its eye open. Water at 20 m/s moves 4 cm in a five-hundredth of a second and is caught as lumps and drops. In a fifth of a second it draws a streak 4 m long.',
      ],
    },
    {
      title: 'Seeing clear water',
      text: [
        'A thin film running over rock has next to no color of its own. What gives it away is that the stones behind it wobble. Researchers in Japan showed people pictures that were bent as water bends them and had nothing else of water in them. A single still did not look like water. Set in motion, it looked like a clear liquid at once, even when the wobble was made up at random. A wobble of 3 to 10 times a second counted for most.',
      ],
    },
    {
      title: 'Colors that are not dye',
      text: [
        'Pure water is very slightly blue, since it swallows a little of the red. It takes meters of it to show, so a thin sheet has no color and a deep brink like the [Horseshoe](niagara) has one. Algae and fine rock dust push it toward green. Bubbles hide all of that: they scatter every color alike, and [the water turns white](white-water).',
        'In Costa Rica two clear streams meet and turn bright blue. The place is called El Teñidero, the dye works. In 2013 chemists found no colored substance in the Río Celeste at all. When the sour stream meets the neutral one, particles of about half a thousandth of a millimeter form, and those scatter the blue part of daylight. The river keeps the color for 14 km and over a waterfall. In a bottle it is gone. In 2023 biologists added that bacteria in the sour stream make the acid.',
        '[Blood Falls](blood-falls) in Antarctica is the opposite case. That red is real stuff: iron, rusting as it meets the air.',
      ],
    },
    {
      title: 'Falling upward',
      text: [
        'On 21 October 2014 the tail of a hurricane blew the River Kinder back up onto its moor in Derbyshire. It was not the first time that the Kinder Downfall had fallen upward. There is no trick in it. A storm wind that hits a cliff has only one way to go, and drops that fall at 4 to 9 m/s through air that rises faster than that go along.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'Turn [Golden Hour](scene:Golden Hour) into your own February evening: lower [the sun](control:elevation) until only the water is lit, and shift [its direction](control:sun). For the climbing rocks, stare at the middle of [Angel Falls](scene:Angel Falls) for half a minute and then stop time with [the speed control](app:speed). [The bow](spray-bow) has its own article, and so has [the moon’s](cumberland).',
      ],
    },
  ],
  technical: [
    {
      title: 'The same sun twice',
      text: [
        'Where the sun sets depends on its declination, δ = −23.44° × cos(360° × (N + 10) / 365), with N the day of the year. On 22 February N is 53 and δ is −11.0 degrees. The other day with that value is N = 292, 19 October. The formula treats the orbit as a circle, which costs a day or two.',
        'A direction to the sun is good for about a week, because δ changes by a third of a degree a day at that season.',
      ],
    },
  ],
  diagram: 'bow',
  scenes: ['Golden Hour', 'Angel Falls'],
  see: ['horsetail-yosemite', 'spray-bow', 'blood-falls', 'white-water', 'yosemite'],
  sources: [
    { title: 'Horsetail Fall', publisher: 'U.S. National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/horsetailfall.htm' },
    { title: 'Horsetail Fall (park blog, 2013)', publisher: 'U.S. National Park Service', url: 'https://www.nps.gov/yose/blogs/horsetail-fall.htm' },
    { title: 'Yosemite’s sunlit waterfall looks like glowing lava (2016)', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/photography/article/160219-yosemite-firefall-waterfall-sunset-pictures-nature' },
    { title: 'Falling Water, Rising Rocks, 1834', publisher: 'The Scientist', url: 'https://www.the-scientist.com/falling-water-rising-rocks-1834-69225' },
    { title: 'Waterfall illusion: still objects seem to move', publisher: 'EarthSky', url: 'https://earthsky.org/human-world/waterfall-optical-illusion-brain/' },
    { title: 'T. Kawabe, K. Maruya and S. Nishida, Perceptual transparency from image deformation (2015)', publisher: 'Proceedings of the National Academy of Sciences', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4547276' },
    { title: 'Why is the ocean blue?', publisher: 'WebExhibits, Causes of Color', url: 'https://www.webexhibits.org/causesofcolor/5B.html' },
    { title: 'Scattering of light by particles produces the color of Río Celeste (2013)', publisher: 'PLOS ONE', url: 'https://doi.org/10.1371/journal.pone.0075165' },
    { title: 'Out of the blue: the sudden color shift of a tropical river (2023)', publisher: 'Environmental Microbiome', url: 'https://doi.org/10.1186/s40793-023-00464-2' },
    { title: 'Video shows waterfall blown upwards by high winds (2014)', publisher: 'ITV News', url: 'https://itv.com/news/2014-10-21/video-shows-waterfall-blown-upwards-by-high-winds' },
  ],
}

export const water: readonly Entry[] = [falling, discharge, plungePool, sprayBow, spray, seasons, sound, whiteWater, measuring, kinds, hydropower, surges, warming, lightTricks, ...sunlight]
