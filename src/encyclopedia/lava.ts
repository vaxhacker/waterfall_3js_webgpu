import type { Entry } from './entry'

const viscosity: Entry = {
  id: 'runny-or-stiff',
  title: 'Runny or stiff',
  subject: 'lava',
  summary: 'What lets one lava pour like honey while another stands up as a wall.',
  text: [
    {
      title: 'One word for very different things',
      text: [
        'Honey has a viscosity of about 10 pascal-seconds, ten thousand times that of water. Peanut butter has 250 and Silly Putty 8,000. Pitch, which shatters under a hammer, has some 230 million and still flows. A funnel of it at the University of Queensland has let go of nine drops since 1930.',
        'Melted rock covers all of that and goes on in both directions. The runniest natural melts are near 0.1 and the stiffest near 100 trillion.',
        'A single eruption can bring up very different lavas. In 2018 fissure 8 on Kīlauea poured out basalt at 64 Pa·s, about six times as thick as honey, and it ran to the sea. Fissure 17, a little to one side, brought up cooler magma that had sat in the ground for a long time, and it came out at anything up to nearly 11,000. It made half a percent of the lava and did not get far. Such numbers come [from samples and from films](studying-lava).',
      ],
    },
    {
      title: 'Chains of silica',
      text: [
        'Most of a melt is silicon and oxygen. Each silicon atom holds four oxygens. Where silica is plentiful these groups share their oxygens and link up into chains and nets, and the links have to give before anything can move.',
        'Basalt is about half silica by weight. Rhyolite has up to 77 percent. Those extra points can be worth a factor of ten billion.',
      ],
    },
    {
      title: 'Heat and water',
      text: [
        'Heat shakes the links loose. The lava of fissure 8 had its 64 Pa·s at 1,168 °C. By the same laboratory measurements it would be more than three times as stiff at 1,100.',
        'Water works better still. By the sums below, a rhyolite with 3 percent of water dissolved in it is some 15,000 times runnier than the same melt dry. Only pressure keeps the water in. As the magma rises the water comes out as bubbles, and the melt stiffens at the very moment it nears the surface. That is a good way to build a bomb.',
      ],
    },
    {
      title: 'Bubbles and crystals',
      text: [
        'Real lava is a melt with things in it. In 2024 Brenna Halverson and Alan Whittington reheated pieces of the 2018 lava with most of the bubbles still inside. At 1,115 °C they measured 167 Pa·s. Ten degrees lower there were more than twice as many crystals and the viscosity was as high as 1,800.',
        'The older way of testing, which works without bubbles, had given 14,000 at the warmer of the two. Part of the difference is the bubbles. They may keep lava runny by more than the usual models allow.',
      ],
    },
    {
      title: 'A wall that walks',
      text: [
        'Runny lava lets its gas slip out and spreads in thin sheets. Stiff lava holds on to its gas until it bursts, or it squeezes out and stays where it is.',
        'In 2011 and 2012 geologists watched rhyolite come out of Cordón Caulle in Chile, with a viscosity of about 36 billion. Its edges stood 35 m high and moved between 1.5 and 3 m a day. Then the vent ran dry, and the flow took no notice. Eight months later parts of it were still pushing forward, warm inside their own crust.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator sets its magma to 18 Pa·s, or 18,000 on a dial that counts in thousandths. That is close to honey and thinner than anything Kīlauea was measured at in 2018. Real basalt starts where the [viscosity](control:viscosity) slider ends. Open [Caldera](app:caldera) and turn it down to see what lava would do if it were water, then up again.',
      ],
    },
  ],
  technical: [
    {
      title: 'Viscosity and temperature',
      formula: 'melt',
      text: [
        'For fissure 8 the laboratory found A = −2.26, B = 2,387 and C = 854. At 1,168 °C, which is 1,441 K, this gives −2.26 + 2,387 / (1,441 − 854) = 1.81, and 10 to that power is 64 Pa·s. At 1,100 °C it gives 218.',
        'The three numbers describe the liquid alone, without crystals or bubbles.',
      ],
    },
    {
      title: 'Wet and dry',
      formula: 'melt',
      text: [
        'Daniele Giordano, James Russell and Donald Dingwell worked out how A, B and C follow from the chemistry, using 1,770 measurements. Their A is always −4.55. For a rhyolite with 75 percent silica at 850 °C the rule gives 10 to the power 9.6 when it is dry and 5.4 with 3 percent water. The difference is a factor of 10 to the power 4.2, or about 15,000.',
        'The rhyolite is a made-up average one. The sum was tested first on the example printed in their paper and gave the same result, 3.67.',
      ],
    },
    {
      title: 'Why the honey is only a comparison',
      text: [
        'Honey is a simple liquid. Lava with many crystals is not. Below a certain push it does not move at all, as ketchup does not, and stirring makes it thinner. One number at one temperature leaves that out.',
      ],
    },
  ],
  scenes: ['Caldera', 'Obsidian Forge', 'Amber Thread'],
  see: ['lava-falls', 'turning-lava', 'basalt-columns', 'falling'],
  sources: [
    { title: 'Never stick your hand into a viscous material', publisher: 'In the Company of Volcanoes (Alison Graettinger and Janine Krippner)', url: 'https://inthecompanyofvolcanoes.blogspot.com/2017/02/never-to-stick-your-hand-into-viscous.html' },
    { title: 'Explainer: the pitch drop experiment', publisher: 'University of Queensland', url: 'https://news.uq.edu.au/2014-11-10-explainer-pitch-drop-experiment' },
    { title: 'The pitch drop experiment', publisher: 'University of Queensland, School of Mathematics and Physics', url: 'https://smp.uq.edu.au/pitch-drop-experiment' },
    { title: 'Viscosity of magmatic liquids: a model', publisher: 'Earth and Planetary Science Letters (copy at the University of British Columbia)', url: 'https://www.eoas.ubc.ca/~krussell/VISCOSITY/grdViscosity_files/grdViscosityPaper.pdf' },
    { title: 'The 2018 eruption of Kīlauea: insights from liquid viscosity', publisher: 'Chemical Geology (copy at the National Science Foundation)', url: 'https://par.nsf.gov/servlets/purl/10240304' },
    { title: 'From flow to furnace: low viscosity of three-phase lavas measured at Kīlauea 2018 eruption conditions', publisher: 'Geology (copy at the National Science Foundation)', url: 'https://par.nsf.gov/servlets/purl/10621035' },
    { title: 'Exceptional mobility of an advancing rhyolitic obsidian flow at Cordón Caulle volcano in Chile', publisher: 'Nature Communications', url: 'https://www.nature.com/articles/ncomms3709' },
    { title: 'Emplacing a cooling-limited rhyolite lava flow: similarities with basaltic lava flows', publisher: 'Frontiers in Earth Science (copy at NERC)', url: 'https://nora.nerc.ac.uk/id/eprint/519622/1/feart-05-00044.pdf' },
  ],
}

const lavaFalls: Entry = {
  id: 'lava-falls',
  title: 'Lava falls',
  subject: 'lava',
  summary: 'Where melted rock has gone over the edge, how it comes down and what it leaves hanging.',
  text: [
    {
      title: 'The night of 5 August 1969',
      text: [
        'On the flank of Kīlauea there was a crater called ʻAlae. By the start of August 1969 new lava had nearly filled it. Early on the 4th its floor cracked, and in half an hour much of the lava ran away underground and left a hole about 100 m deep. The next evening at nine a high fountain at Maunaulu, 600 m off, began to fill it again.',
        'Two geologists of the Hawaiian Volcano Observatory ran for the south rim to get there before the flows. They saw rivers of lava go down the walls in a fall more than 100 m high and 300 m wide. That is taller and broader than the American Falls at [Niagara](niagara). The hot air came up so hard that they could barely stand. At a quarter to six in the morning the fountain stopped, and so did the falls.',
      ],
    },
    {
      title: 'A fall that fills its own pool',
      text: [
        'In 1972 it was lava from ʻAlae that went over an edge, and it fell twice as far. It poured again and again into the deep pit of Makaopuhi Crater, 200 m below. By August the pit was nearly full. That is the usual end. A river digs a [plunge pool](plunge-pool) under its fall. Lava buries the drop, the pool and at last itself.',
        'The sea takes longer to fill. On the last day of 2016 a shelf of new land broke off the coast of Kīlauea and laid open a tube in the cliff. For nearly three months a jet of lava 1 to 2 m wide shot out of the hole and dropped about 20 m into the water. People called it the fire hose. It ended by growing a crust, and the crust became a ramp from the hole to the shore.',
      ],
    },
    {
      title: 'Falls under a roof',
      text: [
        'Many lava falls are [out of sight](falls-out-of-sight), too. Lava runs in tubes under its own crust, and where the roof has dropped in, one can look down on them. In some old, empty tubes the falls make up between a third and half of the whole descent.',
        'Cavers read the marks in those tubes and concluded that the falls had cut their way back 10 m or more, as [water does](retreat). Then the observatory watched at least half a dozen live ones, some of them nearly every week for almost a year. Somebody lowered a hammerhead on a steel cable to take a sample, and the falls stayed where they were. What grew, at two of them, was the pool. Slow lava sits in it, melts the floor and makes the fall taller from below.',
      ],
    },
    {
      title: 'How it comes down',
      text: [
        'As fast as water. Once it is over the edge, nothing but air holds it back, and its stiffness counts for nothing. Down the 100 m into ʻAlae it needed four and a half seconds.',
        'The look is different. Water comes apart into [spray](spray). Lava hangs together in ropes and sheets, and only its skin has time to cool. By the sums below the skin of dense lava loses some 160 degrees on those 100 m, and that of frothy lava more than 300. A sheet 10 cm thick loses about 6 degrees taken as a whole, and a jet as thick as the fire hose next to nothing.',
      ],
    },
    {
      title: 'What stays on the wall',
      text: [
        'A waterfall that stops leaves a wet cliff. A lava fall leaves itself. Inside one tube the crust of a dead fall stood free as a row of pillars 3 m tall, like the folds of a curtain with the wall gone from behind it.',
        'Much larger ones are in the Grand Canyon. Between about 200,000 and 100,000 years ago lava came over the north rim between Lava Falls and Whitmore Wash and ran down to the Colorado. The black cascades are still on the wall. So are [others on Mars](other-worlds), where a flow broke through the rim of a crater in four places. The rapid called Lava Falls has nothing to do with them. It runs over the debris that came down a side canyon.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator’s rock is 6.5 m high. In [Caldera](scene:Caldera) the lava takes 1.7 seconds to come down it, half as long again as a free fall, because the simulator lets a stiff liquid come down more slowly. In [The Mountain Clears Its Throat](scene:The Mountain Clears Its Throat) it goes over two shelves. The [cooling front](control:magmaFront) decides how far it gets before plates of crust form, and [plate size](control:magmaPlate) how large they are. In that time dense lava would lose only about 115 degrees, and only from its skin.',
        'The flames are an extra. [Lava fire](control:magmaFire) burns gas in the seams and on the fall, and [flame height](control:magmaFlame) and [sparks](control:magmaSparks) go with it. Real lava glows without burning, and flames on it are rare.',
      ],
    },
  ],
  technical: [
    {
      title: 'Speed',
      formula: 'free-fall',
      text: [
        'For H = 100 m the lava lands after √(2 × 100 / 9.81) = 4.5 seconds at 44 m/s, or 159 km/h. Air slows it less than water, because without bubbles it is about two and a half times as heavy for its size.',
      ],
    },
    {
      title: 'Why stiffness does not slow it',
      text: [
        'A hanging stream pulls on itself with ρgL. For 20 m of lava at 2,600 kg/m³ that is 510,000 Pa. A liquid thread resists stretching with three times its viscosity. At 100 Pa·s, drawn out to twice its length in about a second, it pushes back with some 300 Pa. The weight wins by more than a thousand to one. The rhyolite of Cordón Caulle would be another matter. It would not fall. It would lean out and break off.',
      ],
    },
    {
      title: 'Would it coil like honey?',
      text: [
        'Honey lays itself on the toast in coils. In experiments with streams of silicone oil from holes 2 to 4 mm wide, a falling stream stopped coiling when its viscosity divided by its density was less than 0.665 × (g × H × Q²)^¼. For 1 m³/s of lava falling 20 m that limit is 0.665 × (9.81 × 20 × 1²)^¼ = 2.5 m²/s. Lava of 100 Pa·s has 100 / 2,600 = 0.04, more than sixty times too little. So a big lava fall should not coil. The rule was not tested on lava or on anything this size, and it takes no account of a skin.',
      ],
    },
    {
      title: 'Heat lost on the way',
      formula: 'glow',
      text: [
        'At 1,150 °C, which is 1,423 K, a surface with ε = 0.95 sends out 221 kW from each square meter. A sheet loses that from both faces. In 4.5 seconds this comes to 2.0 MJ for each square meter of sheet. Ten centimeters of lava at 2,600 kg/m³ and 1,200 J/(kg·K) hold 312 kJ for each degree. The answer is 6.4 degrees.',
        'The fall itself warms it by gH/c = 0.8 degrees. The figure of 6.4 is a little too large, because the skin cools first and then sends out less. Stepped through a hundred thousand moments with a conductivity of 1.5 W/(m·K), the skin goes from 1,150 to 990 °C in those 4.5 seconds and to 1,035 in the 1.7 seconds of the simulator’s fall. A millimeter further in it is still above 1,060. Lava that is mostly bubbles holds and conducts less heat, and its skin ends at about 830.',
      ],
    },
  ],
  scenes: ['The Mountain Clears Its Throat', 'Caldera', 'Fault Line'],
  see: ['runny-or-stiff', 'fire-falls', 'falling', 'plunge-pool', 'retreat', 'turning-lava'],
  sources: [
    { title: 'Lava falls at Mauna Ulu eruption, 1969', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/media/images/lava-falls-mauna-ulu-eruption-1969' },
    { title: 'Today is the 40th birthday of the wondrous Mauna Ulu eruption', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-today-40th-birthday-wondrous-mauna-ulu-eruption' },
    { title: 'Lava pours into deep pit of Makaopuhi Crater', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/media/images/lava-pours-deep-pit-makaopuhi-crater-a-fissure-system' },
    { title: 'Kīlauea Volcano’s Kamokuna ocean entry reaches its one-year anniversary', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/news/volcano-watch-kilauea-volcanos-kamokuna-ocean-entry-reaches-its-one-year-anniversary' },
    { title: 'Photo and video chronology, Kīlauea, March 16, 2017', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/news/photo-and-video-chronology-kilauea-march-16-2017' },
    { title: 'Flowing lava falls hard to observe', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/news/volcano-watch-flowing-lava-falls-hard-observe' },
    { title: 'Lava falls forming drapery', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/media/images/lava-falls-forming-drapery' },
    { title: 'A new model for Quaternary lava dams in Grand Canyon', publisher: 'Geosphere', url: 'https://doi.org/10.1130/GES01128.1' },
    { title: 'Tuweep', publisher: 'Grand Canyon National Park', url: 'https://www.nps.gov/grca/planyourvisit/tuweep.htm' },
    { title: 'M. Habibi and others, Buckling of liquid columns (2010)', publisher: 'Physical Review Letters, copy at the University of Amsterdam', url: 'https://pure.uva.nl/ws/files/1005301/87621_332175.pdf' },
    { title: 'Extensional rheometry of mobile fluids, part II', publisher: 'arXiv', url: 'https://arxiv.org/abs/2302.12411' },
  ],
}

const turning: Entry = {
  id: 'turning-lava',
  title: 'Turning lava aside',
  subject: 'lava',
  summary: 'Wet cowhides, bombs, sea water and walls: what people have tried, and what came of it.',
  text: [
    {
      title: 'Wet cowhides',
      text: [
        'On 11 March 1669 Etna opened near Nicolosi, only 800 m above the sea, and the lava made for Catania. Diego Pappalardo, a priest by one account, went out to meet it with a troop of men, fifty by another, in cowhides soaked in water. With iron bars and picks they broke through the hardened bank of the flow, and lava began to run out to the west.',
        'West was Paternò. The people of Paternò had been watching, came out in greater numbers and fought them off. The gap healed over. In the middle of April the lava came to Catania, went through a large part of it and ran on into the sea. It is the first attempt to turn a flow that anyone has a record of, and it met the main difficulty at once. Lava that spares one town has to go somewhere.',
      ],
    },
    {
      title: 'Bombs on Mauna Loa',
      text: [
        'In December 1935 a flow from Mauna Loa was coming down at about 1.6 km a day toward the river that gave Hilo its water. Thomas Jaggar, who had founded the volcano observatory, asked the Army to bomb it near the source. On the 27th biplanes dropped twenty bombs of 600 pounds each, along with twenty small ones to mark the aim.',
        'Six days later the flow was dead, and Jaggar gave the Army the credit. Harold Stearns, a geologist who had flown along on the last plane, wrote that he was sure it was a coincidence. People who went to look in the 1970s agreed with him. The eruption had been running down already. One of the marker bombs is still lying up there.',
      ],
    },
    {
      title: 'Sea water on Heimaey',
      text: [
        'On 23 January 1973 the ground split open beside the only town on the Icelandic island of Heimaey. Within weeks the lava was at the mouth of the harbor, and without its harbor the island was finished. The physicist Þorbjörn Sigurgeirsson thought that cold water could build a wall out of the lava itself. The fire brigade started with its hoses, and it helped a little.',
        'Around the end of March dozens of bigger pumps came by air from the United States. They had been made to push fuel ashore in an invasion and were long out of date, and they could throw water 100 m up. Bulldozers dragged plastic pipe out over the moving lava. An empty pipe melted, a full one did not. By July the crews had put on 6 million m³ of sea water, by their own reckoning enough to turn 4 million m³ of lava to stone. Where they pumped, it cooled 50 to 100 times as fast as it would have by itself.',
        'A fifth of the town lay under lava, and by an American count a third was destroyed. The lava had stopped about 100 m short of closing the harbor, and now it kept the storms out. Whether the water stopped it or the end of the eruption did is still argued about.',
      ],
    },
    {
      title: 'Etna again',
      text: [
        'By 1983 Sicily had pumps, dynamite and doubts. Engineers tried to blast open the bank of a flow so that it would run beside itself. The heat ruined the holes they had drilled for the charges. The channel broke before the blast, and the new opening soon closed. Boris Behncke of Italy’s volcano institute calls it a failure. J. P. Lockwood and R. Romano wrote two years later that it had gone fairly well. Behncke allows that it taught them something.',
        'In 1992 lava was coming down on Zafferana. A wall 21 m high held it for a month and was then overrun, and so were three smaller ones. Helicopters dropped blocks of concrete through a hole in the roof of the tube that fed the flow, without effect. Then, high on the mountain, men thinned the side of that tube and set off seven tonnes of explosives. Most of the lava went into a ditch dug for it. The front above the town starved and stopped. A few weeks later the eruption lost half its strength, which did no harm either.',
      ],
    },
    {
      title: 'The walls of Grindavík',
      text: [
        'Iceland practiced on a harmless eruption in 2021, with dams of whatever lay about. One of them held the lava back for 16 days. In November 2023, when the ground began to rise beside the town of Grindavík and a power station, the diggers were sent in before there was any lava to see.',
        'By 2025 the barriers were 13 km long and up to 25 m high. They are not meant to stop the lava but to lead it past. Nine eruptions came between December 2023 and July 2025. The power station has come through so far. In January 2024 one crack opened straight through a barrier and another inside it, at the edge of the town, and houses burned. No wall helps against lava from below.',
      ],
    },
    {
      title: 'Whether to try',
      text: [
        'The Hawaiian observatory has looked over the successes and found what they share. They took months of work without a break, and none of those eruptions threatened a town for more than a few months. The one that began on Kīlauea in 1983 went on until 2018.',
        'There is also the question of whether one should. To many people in Hawaiʻi lava is Pelehonuamea at work, and bombing it is an insult. The national park puts the question on its own page about 1935, and leaves it open.',
      ],
    },
  ],
  technical: [
    {
      title: 'What a ton of sea water can do',
      text: [
        'Sigurgeirsson reckoned that lava gives up 380 kilocalories for each kilogram on its way from melt to 100 °C. A kilogram of sea water at 5 °C takes up 95 to reach the boil and 539 more to become steam, 634 in all. So one kilogram of water can cool 634 / 380 = 1.7 kg of lava. Counted by volume, a cubic meter of water does for about 0.7 m³ of rock, provided all of it turns to steam.',
        'The pumps put on 6.2 million tonnes in 153 days. That is an average of 470 liters a second, and it could freeze 0.7 × 6.2 = 4.3 million m³. Heimaey put out about 250 million. The water did not cool the flow. It cooled an edge.',
      ],
    },
    {
      title: 'What a wall has to bear',
      text: [
        'If lava pushed like water, a front 20 m deep would lean on each meter of wall with ½ρgh² = ½ × 2,600 × 9.81 × 20² = 5.1 million newtons, the weight of 520 tonnes. On Heimaey a loose heap of cinders 12 m high held lava twice as tall for two weeks. The crust carries much of the load, and a sum for water puts it too high.',
      ],
    },
  ],
  scenes: ['The Red Mountain', 'Obsidian Forge'],
  see: ['lava-falls', 'runny-or-stiff', 'hydropower', 'niagara'],
  sources: [
    { title: 'Diversion of lava during the 1983 eruption of Mount Etna', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/diversion-lava-during-1983-eruption-mount-etna' },
    { title: 'The devastating power of Mount Etna', publisher: 'Apollo', url: 'https://apollo-magazine.com/sicily-fresco-mount-etna-eruption/' },
    { title: 'Mount Etna erupts, 11 March 1669', publisher: 'History.com', url: 'https://www.history.com/this-day-in-history/March-11/mount-etna-erupts' },
    { title: 'The largest eruption of Etna occurred in 1669', publisher: 'Protezione Civile, Italy', url: 'https://www.protezionecivile.gov.it/en/approfondimento/the-largest-eruption-of-etna-occurred-in-1669/' },
    { title: 'A troublemaker in heaven and on earth', publisher: 'The Irish Times', url: 'https://www.irishtimes.com/news/a-troublemaker-in-heaven-and-on-earth-1.262838' },
    { title: 'Did aerial bombing stop the 1935 Mauna Loa lava flow?', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/news/volcano-watch-did-aerial-bombing-stop-1935-mauna-loa-lava-flow' },
    { title: 'Old bombs found on Mauna Loa: the rest of the story, part 2', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/news/volcano-watch-old-bombs-found-mauna-loa-rest-story-part-2' },
    { title: '1935 eruption of Mauna Loa', publisher: 'Hawaiʻi Volcanoes National Park', url: 'https://www.nps.gov/havo/learn/nature/mauna-loa-1935.htm' },
    { title: 'Lava-cooling operations during the 1973 eruption of Eldfell volcano (Open-File Report 97-724)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/of/1997/of97-724/lavaoperations.html' },
    { title: 'Man against volcano: the eruption on Heimaey', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/gip/70039211/report.pdf' },
    { title: 'What does it take to successfully divert a lava flow?', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-what-does-it-take-successfully-divert-lava-flow' },
    { title: 'Why the U.S. once bombed an erupting volcano', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/science/article/why-the-us-once-bombed-an-erupting-volcano' },
    { title: 'Experience in diverting and containing lava flow by barriers constructed from in situ material during the 2021 Geldingadalir eruption', publisher: 'Bulletin of Volcanology', url: 'https://doi.org/10.1007/s00445-025-01806-3' },
    { title: 'The layout and elevation design of the lava barriers on the Reykjanes Peninsula', publisher: 'IAVCEI Scientific Assembly 2025', url: 'https://e5k.github.io/IAVCEI-SA2025/abstracts/6-5-5' },
    { title: 'Iceland builds defences for a future of increased volcanic activity', publisher: 'Reuters via Swissinfo', url: 'https://www.swissinfo.ch/eng/iceland-builds-defences-for-a-future-of-increased-volcanic-activity/72094896' },
    { title: '1969–1974 Maunaulu eruption', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/volcanoes/kilauea/science/1969-1974-maunaulu-eruption' },
    { title: '2025 diking events and eruptions within the Svartsengi volcanic system', publisher: 'European Geosciences Union (Icelandic Meteorological Office)', url: 'https://meetingorganizer.copernicus.org/EGU26/EGU26-6017.html' },
  ],
}

const pahoehoe: Entry = {
  id: 'pahoehoe-and-aa',
  title: 'Pāhoehoe and ʻaʻā',
  subject: 'lava',
  summary: 'The two faces of runny lava, their Hawaiian names, and a crust that gets lifted from below.',
  text: [
    {
      title: 'Two words from Hawaiʻi',
      text: [
        'Pāhoehoe is smooth. It lies in billows, folds and ropes, and new it shines like glass. ʻAʻā is a heap of rough, spiny clinker, and no friend of boots. Geologists all over the world have taken over the two Hawaiian words.',
        'Pāhoehoe seems to go back to hoe, to paddle, for the swirls a paddle leaves in water. ʻAʻā is connected with fire and burning. The names say nothing about what the lava is made of. The rock is the same, and one flow can be pāhoehoe at the top of the hill and ʻaʻā at the bottom.',
      ],
    },
    {
      title: 'Toes',
      text: [
        'A sheet of pāhoehoe moves forward by putting out toes. The crust at the front splits, a glowing bud comes out, spreads to a meter or so, darkens and stops, and then the next one breaks out beside it. When lava comes slowly the toe swells like a filling bag. When it comes faster the skin tears. Faster again, and a stiffer crust cracks and gets pushed into ropes.',
        'Heat cameras have caught the moments at which the skin changes. At about 800 °C it is still soft enough to wrinkle into ropes. At about 700 it is strong enough to hold the lava in, and then the toe begins to rise.',
      ],
    },
    {
      title: 'Lifted from below',
      text: [
        'On Kīlauea Ken Hon, Jim Kauahikaua and others watched sheets of lava arrive on flat ground 20 to 30 cm thick. Hours and days later the same sheets stood 1 to 5 m high. Nothing had flowed over them. The front had slowed, more lava kept coming in underneath, and the crust went up like the lid of a pot.',
        'Such a flow is a sandwich, with crust below, crust above and liquid between that is seldom more than 2 m deep. The upper crust grows at a known rate, so its thickness in an old flow tells how long the lava was running. People had looked at thick basalt sheets and imagined one enormous wave. Many of the sheets turn out to have been blown up slowly, and that goes for some of the [largest flows on Earth](flood-basalts).',
      ],
    },
    {
      title: 'When the skin cannot keep up',
      text: [
        'Lava becomes ʻaʻā when it is driven on after it has grown too stiff to follow. The crust is torn faster than it can heal, clots form, the pieces grind against each other, and the flow carries a load of rubble on its back. Donald Peterson and Robert Tilling worked out in 1980 that two things decide it together. Very fluid lava has to be pulled about violently before it turns. Stiff lava turns with hardly a push.',
        'Crystals do much of the stiffening. In an open channel on Kīlauea in 1997 the lava cooled by 12 to 14 degrees in its first 2 km, and crystals formed so fast that within an hour they would have filled a fifth to a half of it. That is why ʻaʻā usually starts some way from the vent, and why eruptions with a high output make so much of it.',
      ],
    },
    {
      title: 'The road back',
      text: [
        'For decades the books said that the change goes one way only. Gordon Macdonald wrote in 1953 that ʻaʻā turning into pāhoehoe “has never been observed”.',
        'Hon, Cheryl Gansecki and Kauahikaua saw it over and over at Puʻu ʻŌʻō. ʻAʻā came down a steep slope, reached the flat, slowed, and went on as pāhoehoe. Earlier geologists had missed it because there was no road to the right place, and because the next pāhoehoe soon covers the evidence. The three suggest keeping both words for the crust and calling the liquid just lava, since it may still become either.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator draws a crust in plates that ride along on the lava with glowing seams between them. [Cooling crust](control:crust) sets how much of the surface is covered, and [plate size](control:magmaPlate) whether it looks like broken toffee or paving. In [Caldera](app:caldera) both are close at hand. There are no toes, and nothing swells. The lava leaves the picture before it could pile up.',
      ],
    },
  ],
  technical: [
    {
      title: 'A crust that grows with the root of time',
      formula: 'crust',
      text: [
        'The heat has to get out through the crust, and the thicker the crust, the slower that goes. So the thickness grows with the square root of time. The factor 0.078 was measured on a lava lake and serves for basalt under open sky. Ten centimeters take 1.6 hours, a meter 6.9 days, two meters 27 days and four meters 110 days.',
        'The lower crust grows about 70 percent as fast, because the ground is already warm. A sheet 5 m thick with 2.4 m of upper crust was fed for some 40 days, and at the end it had 5 − 1.7 × 2.4 = 0.9 m of liquid inside.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'Rain, wet ground and bubbles all change the factor. Frothy crust insulates better and grows more slowly.',
      ],
    },
  ],
  scenes: ['Caldera', 'Black Transit'],
  see: ['lava-rivers', 'lava-cooling', 'runny-or-stiff', 'basalt-columns'],
  sources: [
    { title: 'Lava flow forms', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/000/lava-flow-forms.htm' },
    { title: 'Pahoehoe', publisher: 'Dictionary.com', url: 'https://www.dictionary.com/browse/pahoehoe' },
    { title: 'A century of studying effusive eruptions in Hawaiʻi (Professional Paper 1801, chapter 9)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/1801/downloads/pp1801_Chap9_Cashman.pdf' },
    { title: 'Emplacement and inflation of pahoehoe sheet flows', publisher: 'Geological Society of America Bulletin', url: 'https://pubs.usgs.gov/publication/70017862' },
    { title: 'The emplacement of pahoehoe toes', publisher: 'Bulletin of Volcanology', url: 'https://pubs.usgs.gov/publication/70200852' },
    { title: 'Transition of basaltic lava from pahoehoe to aa', publisher: 'Journal of Volcanology and Geothermal Research', url: 'https://pubs.usgs.gov/publication/70012218' },
    { title: 'Cooling and crystallization of lava in open channels, and the transition of pāhoehoe lava to ʻaʻā', publisher: 'Bulletin of Volcanology (copy at the University of Oregon)', url: 'https://pages.uoregon.edu/cashman/pdfs/Cashmanetal1999.pdf' },
    { title: 'The transition from ʻaʻā to pāhoehoe crust on flows emplaced during the Puʻu ʻŌʻō-Kūpaianaha eruption (Professional Paper 1676)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/pp1676/pp1676_05.pdf' },
  ],
}

const rivers: Entry = {
  id: 'lava-rivers',
  title: 'Rivers of lava',
  subject: 'lava',
  summary: 'Channels with banks of their own making, roofs that grow over them, and how fast it all goes.',
  text: [
    {
      title: 'Banks of its own making',
      text: [
        'Lava starts out of a crack as a broad sheet. Within a few hundred meters it has drawn itself together into a channel. The edges move slowest, so they set first, and rubble and overflow pile up on them. Fissure 8 on Kīlauea ended up running in 2018 between walls that stood as much as 15 m above the land around it.',
        'A river gathers water on its way and grows. A river of lava does the opposite. It leaves lava on its banks, splits into arms and loses its bubbles. On 4 April 1984 five times as much was moving near the vent of Mauna Loa as passed through the same channel 15 to 20 km further down.',
      ],
    },
    {
      title: 'How fast',
      text: [
        'The front of a flow and the river behind it are two different speeds. In June 1950 a flow from Mauna Loa covered the 24 km from vent to sea in less than 3 hours, crossing a highway and part of the village of Hoʻokena-mauka. That is at least 8 km/h, a run for most people, and it was past midnight when it reached the road. Everyone got away. In the channels behind the front the lava did more than 50 km/h where it dropped over cascades, with standing waves 3.6 m high below them.',
        'Fissure 8 left its cone at 21 to 26 km/h. Usually the front of a flow is much slower than a person walking, and what it takes is houses.',
      ],
    },
    {
      title: 'The flow that was faster than people',
      text: [
        'Nyiragongo in the Congo holds a lake of lava with very little silica in it, and few lavas are as fluid. On 10 January 1977 the mountain split and the lake emptied through its flanks in less than an hour. The lava went through villages at up to 60 km/h, by the estimates of people who saw it.',
        'How many died is not known. The United States Geological Survey writes of at least 70. National Geographic has 600 to 2,000. When the volcano split again in 2002, the lava ran through the middle of the city of Goma and into Lake Kivu. For that day the two give about 50 and about 250.',
      ],
    },
    {
      title: 'Rapids',
      text: [
        'In 1897 and again in 1927 geologists put lava streams into the formulas used for rivers, and found lava only 10 to 60 times as thick as water. They were wrong by a factor of thousands. River formulas are made for water that tumbles over itself, and lava slides in smooth layers.',
        'In one place the comparison holds. Below the vent of fissure 8 the surface stood in trains of waves that kept their place, just as water does in [rapids](white-water). Hannah Dietterich, a volcanologist, and Gordon Grant, who studies rivers, compared the two with colleagues. In both, the waves appear when the flow moves as fast as a wave can travel on it, and their spacing gives the depth. Nobody can put a pole into a lava river, so this is worth having.',
      ],
    },
    {
      title: 'Under a roof',
      text: [
        'If the supply stays steady the crust grows in from the banks until it meets, and the river goes on in the dark. Titus Coan, a missionary, understood in the nineteenth century what this is good for. Under its roof the lava keeps warm. In the tubes of Kīlauea it loses about 0.6 degrees per kilometer, and it has come out at the sea still at 1,140 °C.',
        'The floor suffers. In one tube the stream sank by 10 cm a day for months as the hot lava melted its bed. When the supply stops, the tube drains and leaves a cave. Kazumura Cave on Kīlauea has more than 65 km of passages and descends 1,100 m. No longer lava cave is known.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The rivers in [The Red Mountain](scene:The Red Mountain) and [Black Transit](scene:Black Transit) run fast, as lava does close to its vent. Their speed comes from the [flow](control:flow) and from [gravity](control:gravity). A stiffer liquid changes how the surface folds and breaks, and it does not make a channel fill up as it would outdoors.',
      ],
    },
  ],
  technical: [
    {
      title: 'Lava on a slope',
      formula: 'lava-slope',
      text: [
        'Harold Jeffreys gave this rule for thin streams in 1925, and volcanologists still begin with it. Take lava 1 m deep on a slope of 5 degrees, with bubbles enough to weigh 1,500 kg/m³ and a viscosity of 100 Pa·s. The mean speed is 1,500 × 9.81 × 1² × 0.087 / (3 × 100) = 4.3 m/s, about 15 km/h. Two meters deep, it would go four times as fast.',
        'Put water into the same formula and it promises 285 km/s. Water that deep breaks into eddies long before, and they hold it back.',
      ],
    },
    {
      title: 'Depth from standing waves',
      formula: 'froude',
      text: [
        'The waves stand where F is about 1. Lava that goes 24 km/h, or 6.7 m/s, under such waves must be 6.7² / 9.81 = 4.5 m deep. The sum contains neither the viscosity nor the density, and that is why it works for both liquids.',
      ],
    },
  ],
  scenes: ['The Red Mountain', 'Black Transit', 'Fault Line'],
  see: ['pahoehoe-and-aa', 'lava-falls', 'runny-or-stiff', 'white-water', 'turning-lava'],
  sources: [
    { title: 'A century of studying effusive eruptions in Hawaiʻi (Professional Paper 1801, chapter 9)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/1801/downloads/pp1801_Chap9_Cashman.pdf' },
    { title: '1950: Mauna Loa’s fastest, high-volume eruption', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/volcanoes/mauna-loa/science/1950-mauna-loas-fastest-high-volume-eruption' },
    { title: '1950 eruption of Mauna Loa', publisher: 'Hawaiʻi Volcanoes National Park', url: 'https://www.nps.gov/havo/learn/nature/mauna-loa-1950.htm' },
    { title: 'Photo and video chronology, Kīlauea, July 18, 2018', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/volcanoes/kilauea/news/photo-and-video-chronology-kilauea-july-18-2018' },
    { title: 'Central African metropolis again threatened by looming volcanic activity', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-central-african-metropolis-again-threatened-looming-volcanic' },
    { title: 'How fast does lava flow?', publisher: 'Volcano World, Oregon State University', url: 'https://volcano.oregonstate.edu/faq/how-fast-does-lava-flow' },
    { title: 'Mount Nyiragongo just erupted. Here’s why it’s one of Africa’s most dangerous volcanoes', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/science/article/mount-nyiragongo-just-erupted-why-its-one-of-africas-most-dangerous-volcanoes' },
    { title: 'Can lava flow like water? Assessing applications of critical flow theory to channelized basaltic lava flows', publisher: 'Journal of Geophysical Research (copy at the Forest Service)', url: 'https://research.fs.usda.gov/download/treesearch/65445.pdf' },
    { title: 'How hot is a Hawaiian volcano?', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/faqs/how-hot-a-hawaiian-volcano' },
    { title: 'Lava tubes', publisher: 'Hawaiʻi Volcanoes National Park', url: 'https://www.nps.gov/havo/learn/nature/lava-tubes.htm' },
    { title: 'Longest lava cave', publisher: 'Guinness World Records', url: 'https://www.guinnessworldrecords.com/world-records/66733-longest-lava-cave' },
  ],
}

const cooling: Entry = {
  id: 'lava-cooling',
  title: 'How lava cools',
  subject: 'lava',
  summary: 'Dark in seconds, hard in days, and warm inside for as long as a person’s working life.',
  text: [
    {
      title: 'Reading the color',
      text: [
        'Yellow lava has 1,000 to 1,200 °C, orange 800 to 1,000 and red 600 to 800. Somewhere near 500 the glow goes out, and the rock looks black, which does not mean that it is cold. The scale is rough, but a practiced eye can work with it.',
        'The surface moves down the scale at great speed. When fresh lava first meets the air, its skin loses hundreds of degrees in a second.',
      ],
    },
    {
      title: 'The skin that saves the rest',
      text: [
        'A hot surface sends out heat with the fourth power of its temperature. At 1,150 °C a square meter gives off as much as a hundred electric kettles. At 500 °C it gives off a twelfth of that. So the skin ruins its own business by doing it well. It turns dark, and from then on the heat must come through solid rock, which conducts it badly.',
        'The men who worked on Heimaey reckoned that a slab only 10 m thick stays hot for years. Nothing speeds it up much but cracks with water in them.',
      ],
    },
    {
      title: 'The lake that took 35 years',
      text: [
        'In late 1959 fountains filled the crater of Kīlauea Iki with a lake of lava about 120 m deep. A skin grew over it at once, and geologists went out on it with a drill. By September 1960 the rock had gone solid down to 6.8 m, by June 1962 to 13 m. In 1981 there was still a mush of crystals and melt below some 60 m.',
        'The last of it probably set around 1995. By the end of 2002 the middle had, by calculation, cooled below 500 degrees and stopped glowing, with nobody there to see it. Hikers cross the lake every day now. After rain, steam comes up through the cracks.',
      ],
    },
    {
      title: 'A town heated by its own disaster',
      text: [
        'After the eruption of 1973 the people of Heimaey went home to a town with a mountain of hot rock beside it. They sprayed water into the lava and used the steam to warm water for the radiators. By 1983 the plant delivered 5 megawatts, and more than half of the buildings in the town were heated by the lava that had tried to [bury them](turning-lava).',
      ],
    },
    {
      title: 'Glass or crystal',
      text: [
        'Crystals need time. Lava that is chilled in the air or in water has none, and sets as glass. Cool, sticky, silica-rich lava can do it even in a thick flow, and that is obsidian. In an ordinary basalt flow the crystals get to a millimeter or less. Large bodies of magma that cool deep underground take so long that their crystals reach 5 mm and more.',
        'Cold rock takes up less space than hot rock, so the flow cracks as it cools, from the top and the bottom toward the middle. Where that happens evenly it leaves [columns](basalt-columns).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Lava heat](control:magmaHeat) moves the color up and down the same scale, and the [cooling front](control:magmaFront) sets how far the lava gets before it darkens. The [heat pulse](control:magmaPulse) sends brighter batches down the fall, as in [The Mountain Clears Its Throat](scene:The Mountain Clears Its Throat). Everything happens faster than in nature and stops there. No scene waits 35 years.',
      ],
    },
  ],
  technical: [
    {
      title: 'What a glowing surface gives off',
      formula: 'glow',
      text: [
        'With ε = 0.95 a surface at 1,150 °C, or 1,423 K, sends out 221 kW from each square meter. At 1,000 °C it is 142 kW, at 800 °C 71, at 500 °C 19 and at 200 °C not quite 3.',
      ],
    },
    {
      title: 'The square root, tested on a lake',
      formula: 'crust',
      text: [
        'The rule for the crust of a flow can be tried on Kīlauea Iki, counting from the end of the eruption in December 1959. For September 1960 it gives 6.3 m, and the drill found 6.8. For June 1962 it gives 11.5, and the drill found 13. For 1981 it gives 34, and by then it was close to 60.',
        'So the rule is good for a few years and then falls behind. It lets heat out by conduction through a dry lid. The real lake was also cooling from below, and the rain was finding its way down the cracks.',
      ],
    },
  ],
  scenes: ['The Mountain Clears Its Throat', 'The Bell Foundry', 'Caldera'],
  see: ['basalt-columns', 'pahoehoe-and-aa', 'turning-lava', 'lava-lakes'],
  sources: [
    { title: 'How hot is a Hawaiian volcano?', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/faqs/how-hot-a-hawaiian-volcano' },
    { title: 'Remotely measuring the temperature of Kīlauea lava', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/news/volcano-watch-remotely-measuring-temperature-kilauea-lava' },
    { title: 'Kīlauea Iki’s lava lake has finally crystallized', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-kilauea-ikis-lava-lake-has-finally-crystallized' },
    { title: 'Lava-cooling operations during the 1973 eruption of Eldfell volcano (Open-File Report 97-724)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/of/1997/0724/report.pdf' },
    { title: 'Grain size and cooling rate', publisher: 'Geological Society of London', url: 'https://www.geolsoc.org.uk/ks3/gsl/education/resources/rockcycle/page3596.html' },
    { title: 'Extrusive cooling', publisher: 'Encyclopedia.com', url: 'https://www.encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/extrusive-cooling' },
    { title: 'A century of studying effusive eruptions in Hawaiʻi (Professional Paper 1801, chapter 9)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/1801/downloads/pp1801_Chap9_Cashman.pdf' },
  ],
}

const lakes: Entry = {
  id: 'lava-lakes',
  title: 'Lava lakes',
  subject: 'lava',
  summary: 'Open rock at the top of a volcano that stays liquid for years, because it never stands still.',
  text: [
    {
      title: 'Two kinds of lake',
      text: [
        'Lava can run into a hole and stay there. That is a pool, and it sets from the top down like [Kīlauea Iki](lava-cooling). A true lava lake sits on its own vent. Fresh lava comes up in one place, spreads out, and sinks again in another, and the traffic keeps the whole thing liquid.',
        'Few volcanoes manage it. A survey published in 2019 counted seven such lakes on the whole planet. Erebus in Antarctica has had one since at least 1972, and perhaps since 1841. Erta Ale in Ethiopia has had one since at least 1967. Others were at Masaya in Nicaragua, Villarrica in Chile, Marum in Vanuatu, Nyiragongo in the Congo and Kīlauea.',
      ],
    },
    {
      title: 'What keeps it going',
      text: [
        'Gas does. Magma full of bubbles is light and rises. At the surface the bubbles escape, the lava cools a little, grows heavier and goes back down the same pipe. The crust rides on the current in black plates, with glowing lines between them where they part.',
        'The lake of Mauna Ulu did this so neatly in 1971 that Wendell Duffield filmed it and wrote it up as a working model of plate tectonics. There were plates a few meters across and a few centimeters thick. They spread from each other, slid along each other and dived under each other, all within an afternoon. Geologists had been arguing about the same movements on the scale of oceans.',
      ],
    },
    {
      title: 'Breathing',
      text: [
        'Some lakes rise and fall. At Kīlauea bubbles collected under the crust, and the surface went up by as much as 20 m while the spattering died down. Then it broke, the gas came out with a great deal of spatter, and the lake dropped back. This is called gas pistoning.',
        'Where a lake spatters all the time, one would look for the spring. It is usually the drain. For a quarter of a century a small fountain called Old Faithful played in Halemaʻumaʻu, 9 to 15 m high and every 40 seconds or so. Thomas Jaggar suspected as early as the 1910s that it stood over a sinkhole, and observations of the later lake have borne this out.',
      ],
    },
    {
      title: 'A hundred years in Halemaʻumaʻu',
      text: [
        'From 1823 to 1924 there was nearly always a lake at the summit of Kīlauea. Jaggar mapped its coves, bays and inlets, and drew crags of old crust that stood 30 m out of the surface. Guests at the hotel on the rim could hear it splash. Tourists scorched postcards at a hot crack that went by the name of Postal Rift, until lava came out of the crack in 1919.',
        'The lake returned in March 2008 and stayed for ten years. By 2018 it measured 280 by 200 m and was one of the two largest on Earth. In early May of that year the magma found a way out through the flank of the mountain. Within days the lake had sunk out of sight, and then [the floor followed it](under-the-volcano).',
      ],
    },
    {
      title: 'The friar and the gold',
      text: [
        'The Spaniards in Nicaragua thought that the lake in Masaya might be molten gold. In April 1538 Fray Blas del Castillo had himself let down into the crater in a rope sling, with an iron helmet, a hammer, a wooden cross and a gourd of wine. At the end of the month he went again in a party of seven, and the governor came to watch. They let an iron pot down into the melt on a chain. Twice it brought up nothing and once it came up full of slag. The fourth time it stuck, and a good length of chain stayed down there with it. The governor would not let them go on. We have this from Gonzalo Fernández de Oviedo, who had been at the rim himself some years before.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'There is no lava lake in the simulator. The pool below the fall is the nearest thing to one, and its [crust](control:crust) drifts away from the point where the fall comes in, as it would from a rising current. [Furnace of Stars](scene:Furnace of Stars) shows it well.',
      ],
    },
  ],
  technical: [
    {
      title: 'The price of staying open',
      formula: 'glow',
      text: [
        'Suppose the crust of the Kīlauea lake had 300 °C on average. Then every square meter sent out 5.8 kW, and the 42,000 m² together some 240 megawatts, day and night.',
        'Lava gives up about 1,200 joules per kilogram for each degree. If it cooled by 50 degrees on its way through the lake, 4 tonnes had to pass every second, or 1.6 m³. All of Kīlauea receives about 0.1 km³ of magma a year, which makes 3.2 m³ a second. So a lake the size of six football fields would have used up half the supply of the volcano and would soon have filled the crater. It did not, and that is the proof that the lava goes back down.',
      ],
    },
    {
      title: 'What is guessed here',
      text: [
        'The 300 and the 50 degrees are round figures for the sum and not measurements. Wind takes heat away as well, and crystals that form in the lava give some back.',
      ],
    },
  ],
  scenes: ['Furnace of Stars', 'Caldera'],
  see: ['fire-fountains', 'lava-cooling', 'under-the-volcano', 'pahoehoe-and-aa'],
  sources: [
    { title: 'Earth has just a handful of long-lived lava lakes', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-earth-has-just-a-handful-long-lived-lava-lakes' },
    { title: 'A global synthesis of lava lake dynamics', publisher: 'Journal of Volcanology and Geothermal Research', url: 'https://www.usgs.gov/publications/a-global-synthesis-lava-lake-dynamics' },
    { title: 'Eruptions of Hawaiian volcanoes: lava lakes', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/gip/hawaii/page33.html' },
    { title: 'The notion of mantle plumes', publisher: 'Earth Magazine', url: 'https://www.earthmagazine.org/article/geologic-column-notion-mantle-plumes/' },
    { title: 'Chronology of Kīlauea’s summit eruption, 2008–2018', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/volcanoes/kilauea/science/chronology-kilaueas-summit-eruption-2008-2018' },
    { title: 'Kīlauea’s 2008–2018 summit lava lake: chronology and eruption insights', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/kilaueas-2008-2018-summit-lava-lake-chronology-and-eruption-insights' },
    { title: 'Kīlauea volcano’s Old Faithful, a thing of the past', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/news/volcano-watch-kilauea-volcanos-old-faithful-a-thing-past' },
    { title: 'Halemaʻumaʻu lava lake of old', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-halemaumau-lava-lake-old' },
    { title: 'The overflows of Halemaʻumaʻu crater', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-overflows-halemaumau-crater' },
    { title: 'Crónicas de viajeros: Nicaragua, volumen I (Oviedo on Masaya, in Spanish)', publisher: 'Libro Libre, edited by Jaime Incer (copy at the Enrique Bolaños library)', url: 'https://www.enriquebolanos.org/media/publicacion/LL_CronicasviajerosNicaraguaVolIJaimeIncer.pdf' },
    { title: 'Hubert Howe Bancroft: History of Central America, volume 2', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/cache/epub/58669/pg58669-images.html' },
  ],
}

const fountains: Entry = {
  id: 'fire-fountains',
  title: 'Fire fountains',
  subject: 'lava',
  summary: 'Lava thrown hundreds of meters up by its own gas, and the hair, tears and foam that come down.',
  text: [
    {
      title: 'A shaken bottle',
      text: [
        'Deep down, water, carbon dioxide and sulfur are dissolved in the melt. On the way up the pressure drops and they come out as bubbles, as they do when a bottle of soda is opened. The bubbles grow, the foam takes up more and more room, and it can only go upward. By the usual rule it tears into clots when about three quarters of it is gas, and out of the ground comes a fountain.',
        'It comes down to speed. If the magma rises slowly the bubbles escape ahead of it and the lava just runs out. If it rises fast they have to travel together. The same volcano does both.',
      ],
    },
    {
      title: 'Curtains',
      text: [
        'An eruption in Hawaiʻi often begins with a crack, and lava plays from it along its whole length in a row of low fountains. That is a curtain of fire. The ones at the summit of Kīlauea in 1971 stood 15 to 30 m high. Most of the crack soon falls silent. In 1969 a line of fissures 4 km long came down to one vent, and a new mountain, Mauna Ulu, grew over it.',
      ],
    },
    {
      title: 'How high',
      text: [
        'In December 1959 a fountain at Kīlauea Iki went from 15 m to 580 m in 12 minutes. The observers called it awesome and terrifying, and the rangers wondered whether to move out of their houses.',
        'A booklet of the United States Geological Survey calls it the highest ever seen anywhere. Other volcanoes object. Izu-Oshima in Japan is credited with 1,600 m in 1986, and Boris Behncke of the observatory on Etna reported 2,000 m there in 1999. Vesuvius is supposed to have reached 3 km in 1779. Where a fountain ends and a cloud of cinders begins is a matter of opinion, so the record has several holders.',
      ],
    },
    {
      title: 'By appointment',
      text: [
        'Since 23 December 2024 Kīlauea has put on fountains at intervals. An episode lasts from a few hours to a day or two, then nothing happens for one to three weeks while the magma chamber fills up again. The swelling of the ground gives the next one away, so the observatory can publish a forecast. In the first year they reached 480 m. The 58th ended before dawn on 14 December 2026.',
        'On 6 December 2025 one of the vents changed shape during a fountain, and the jet leaned over to the south. A camera 630 m off went on filming until it was hit. It now lies under 10 m of cinders.',
      ],
    },
    {
      title: 'Hair, tears and lace',
      text: [
        'Small drops of lava that set in flight are called Pele’s tears, after [Pelehonuamea](pelehonuamea). If two clots pull apart and the lava between them has just the right stiffness, it draws out into a thread of glass, and that is Pele’s hair. The threads can be longer than a meter and thinner than a tenth of a millimeter. The wind takes them for kilometers, and they get into skin and eyes. The museum in Hawaiʻi Volcanoes National Park has a bird’s nest built of them.',
        'The highest fountains make reticulite, a froth in which the walls of the bubbles have burst and only the edges are left. James Dana, who saw it on Kīlauea in 1887, called it thread-lace scoria. A sample can be 97 percent nothing.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'On the set lava comes over a lip and falls. It does not fountain. The nearest thing to it is [Lava fire](control:magmaFire), which puts flames along the fall. [Flame height](control:magmaFlame) goes up to 2.5 m, and the [sparks](control:magmaSparks) go with the wind. All the lava scenes come with the fire turned off. Real basalt hardly burns, and the glow is only heat, so call it a stage effect.',
      ],
    },
  ],
  technical: [
    {
      title: 'How fast it left',
      formula: 'free-fall',
      text: [
        'A clot heavy enough to ignore the air goes up as it comes down. To reach 580 m it has to leave the vent at √(2 × 9.81 × 580) = 107 m/s, or 384 km/h. It needs 11 seconds to the top and 11 back. For 1,600 m it takes 177 m/s, about half the speed of sound.',
        'Small and frothy pieces are stopped by the air much sooner. They are carried up by the gas and the heat, and come down where the wind likes.',
      ],
    },
    {
      title: 'The room that bubbles need',
      text: [
        'If a liter of melt becomes foam that is 75 percent gas, the foam fills 1 / (1 − 0.75) = 4 liters. At 97 percent it fills 33. A piece of reticulite the size of a liter carton holds 30 milliliters of glass, two tablespoons.',
      ],
    },
  ],
  scenes: ['Bass Fissure', 'Caldera', 'Hotline 2400'],
  see: ['lava-lakes', 'pelehonuamea', 'where-magma-comes-from', 'near-lava'],
  sources: [
    { title: 'The dynamics of Hawaiian-style eruptions: a century of study (Professional Paper 1801, chapter 8)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/1801/downloads/pp1801_Chap8_Mangan.pdf' },
    { title: 'When have lava fountains formed at Kīlauea and what are their hazards?', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-when-have-lava-fountains-formed-kilauea-and-what-are-their' },
    { title: 'Eruptions of Hawaiian volcanoes: fountains', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/gip/hawaii/page28.html' },
    { title: '1969–1974 Maunaulu eruption', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/volcanoes/kilauea/science/1969-1974-maunaulu-eruption' },
    { title: 'Highest lava fountain during eruption of Kīlauea Iki', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/media/images/highest-lava-fountain-during-eruption-kilauea-iki-kilauea' },
    { title: 'Stunning lava fountains from Italy’s Etna', publisher: 'Discover Magazine', url: 'https://www.discovermagazine.com/stunning-lava-fountains-from-italys-etna-7222' },
    { title: 'One year of Kīlauea’s episodic summit fountaining', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-one-year-kilaueas-episodic-summit-fountaining-highlighting' },
    { title: 'Kīlauea summit eruption, episode 58', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/photo-video-chronology-kilauea-summit-eruption-episode-58' },
    { title: 'Hauʻoli Makahiki Hou: a round-up of fireworks from Kīlauea’s fountains', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-hauoli-makahiki-hou-a-round-fireworks-kilaueas-fountains' },
    { title: 'Pele’s hairs, a beautiful hazard on the Island of Hawaiʻi', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-peles-hairs-a-beautiful-hazard-island-hawaii' },
    { title: 'Pele’s hair', publisher: 'Hawaiʻi Volcanoes National Park', url: 'https://www.nps.gov/havo/learn/nature/peles-hair.htm' },
  ],
}

const intoWater: Entry = {
  id: 'lava-into-water',
  title: 'Lava into water',
  subject: 'lava',
  summary: 'Quiet pillows in the deep, explosions in the surf, and new land that is best not stood on.',
  text: [
    {
      title: 'Pillows',
      text: [
        'Most of the lava on Earth comes out under the sea, where nobody is looking. It lies there in rounded lumps the size and shape of pillows, packed on top of each other. James Moore, who studied them, thought that pillow lava is probably the commonest volcanic rock there is.',
        'For a long time nobody had seen one form. Then lava from Mauna Ulu reached the sea, and between 1969 and 1971 Moore and his colleagues dived beside it. (One Geological Survey booklet has the first sighting in 1970, another paper in 1971.) Tongues of lava ran down the slope inside black glass, roaring. A crack would open, bright orange, and a bud would swell out of it, grow a skin and stop. There was hardly any steam. A little way from the tongue the water was only 2.5 degrees warmer than the rest of the sea.',
      ],
    },
    {
      title: 'Where it goes wrong',
      text: [
        'At the shore it is a different matter. When waves break over an open stream of lava, part of the water flashes to steam and throws up jets of black glass and spatter. If water gets into a tube it blows bubbles, and they burst into thin sheets of glass called limu o Pele. The worst is a collapse, when the sea falls on red-hot rock all at once and flings blocks inland.',
        'It need not happen. In 1950 whole rivers of lava from Mauna Loa went into the ocean with a modest cloud and no bangs. Those of 1840, 1868 and 1919 exploded and built hills of cinders on the beach.',
        'On 16 July 2018 a boat full of people was watching the lava from Kīlauea arrive when something went off under water. Lumps of lava the size of basketballs came through the roof, and 23 people were hurt. The observatory was fairly certain that lava had heated seawater, and could not say more than that.',
      ],
    },
    {
      title: 'Land on loan',
      text: [
        'Lava that shatters in the surf makes a steep pile of sand and rubble, and more lava flows out over the top of it. The result is a delta. It looks like solid ground and has nothing solid under it. Kīlauea made dozens of them after 1983 and added some 180 hectares to the island.',
        'Sooner or later the front slides away. On the last day of 2016 most of the delta at Kamokuna went into the sea piece by piece within a few hours, and took part of the cliff and of the viewing area with it, 10 hectares in all. Afterwards the lava came out of the cut tube as a [fall 21 m high](lava-falls). On an earlier delta, in April 1993, one person went into the sea with the ground they stood on.',
      ],
    },
    {
      title: 'Laze',
      text: [
        'The white cloud where lava enters the sea is no ordinary steam. Boiling seawater leaves hydrochloric acid in it, along with fine splinters of glass. At the observatory they call it laze. It scalds, and in the lungs it can kill.',
      ],
    },
    {
      title: 'An island',
      text: [
        'In November 1963 the crew of an Icelandic fishing boat saw black jets coming up out of the sea. NASA has it on the 14th, the Hawaiian observatory on the 13th. A volcano had grown up from the bottom, 130 m down, and was about to break the surface.',
        'As long as seawater could reach the vent, Surtsey exploded. When the ring of ash had closed and kept the water out, lava began to flow, and its hard cover is what has kept the island there. It had 2.7 km² when the eruption ended in 1967. The waves have been taking it back since. NASA gives it another hundred years. The people who survey it on the spot expect the lava to be gone by then, and a core of hardened ash to stand for centuries after that.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'In the lava scenes the pool is lava too, so nothing explodes. [Steam](control:steam) can be added to any fall, and over hot rock it looks at home. For an idea of the quantities see the sums below, and then turn it down again.',
      ],
    },
  ],
  technical: [
    {
      title: 'How much steam',
      text: [
        'A kilogram of lava that cools from 1,140 to 20 °C gives off 1,200 × 1,120 = 1.3 million joules. To heat a kilogram of water by 75 degrees and boil it takes 2.6 million. So a kilogram of lava can boil half a kilogram of water, if none of the heat goes elsewhere.',
        'A kilogram of steam at 100 °C takes up 1.7 m³. One cubic meter of lava could make 2,300 m³ of steam. That is the explosion. It only happens if the two are mixed fast and finely. Usually a crust and a film of steam keep them apart, and the heat trickles out.',
      ],
    },
    {
      title: 'Why the deep sea is quiet',
      text: [
        'Every 10 m of water add about one atmosphere. At 500 m the pressure is 51 times that at the surface, and steam can swell only to about a fiftieth of the volume. What would be 1,700 liters at the beach is some 33 down there. Hence the pillows.',
      ],
    },
  ],
  scenes: ['The Mountain Clears Its Throat', 'Kiln Run'],
  see: ['lava-falls', 'lava-under-ice', 'turning-lava', 'near-lava'],
  sources: [
    { title: 'Mechanism of formation of pillow lava', publisher: 'American Scientist (James G. Moore)', url: 'https://pubs.usgs.gov/publication/70207937' },
    { title: 'Flow of lava into the sea, 1969–1971, Kilauea Volcano, Hawaii', publisher: 'Geological Society of America Bulletin', url: 'https://pubs.usgs.gov/publication/70207922' },
    { title: 'Eruptions of Hawaiian volcanoes: pillow lava', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/gip/hawaii/page39.html' },
    { title: 'A century of studying effusive eruptions in Hawaiʻi (Professional Paper 1801, chapter 9)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/1801/downloads/pp1801_Chap9_Cashman.pdf' },
    { title: 'The mixture of lava and seawater creates an explosive hazard', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-mixture-lava-and-seawater-creates-explosive-hazard' },
    { title: 'Preliminary analysis of hazards at the Kamokuna ocean entry', publisher: 'Hawaiian Volcano Observatory', url: 'https://volcanoes.usgs.gov/vsc/file_mngr/file-188/Kamokuna%20Ocean%20Entry_March%2029_2017_final.pdf' },
    { title: 'Ocean lava explosion injures 23 passengers on tour boat', publisher: 'Hawaiʻi Department of Land and Natural Resources', url: 'https://dlnr.hawaii.gov/docare/news/nr18-140d/' },
    { title: 'The infant island of Surtsey, Iceland', publisher: 'NASA Earth Observatory', url: 'https://science.nasa.gov/earth/earth-observatory/the-infant-island-of-surtsey-iceland-4499/' },
    { title: 'Erosion and sedimentation in Surtsey island quantified from new DEMs', publisher: 'Surtsey Research', url: 'https://surtsey.is/wp-content/uploads/2020/06/Surtsey-2020_14_63-77_GEOLOGY_Erosion-and-sedimentation-in-Surtsey.pdf' },
    { title: 'Surtsey and the birth of new islands', publisher: 'EarthSky', url: 'https://earthsky.org/earth/surtsey-and-the-birth-of-new-islands/' },
  ],
}

const underIce: Entry = {
  id: 'lava-under-ice',
  title: 'Lava under ice',
  subject: 'lava',
  summary: 'Volcanoes that melt their way up through a glacier, and the floods that come out at the other end.',
  text: [
    {
      title: 'Gjálp, 1996',
      text: [
        'On 30 September 1996 a crack opened below Vatnajökull, the largest glacier in Iceland, under 500 to 750 m of ice. For 13 days the eruption melted ice, and geologists could measure what they had until then only guessed at. In the end 3 km³ was gone. The surface sank in over the fissure and tore open in crevasses, and the rest of the glacier stayed as it was.',
        'The water had only 15 to 20 degrees. It ran under the ice into Grímsvötn, a lake that lies in the crater of another volcano with a lid of ice 250 m thick on it, and there it collected for five weeks.',
      ],
    },
    {
      title: 'The day the bridge went',
      text: [
        'On the evening of 4 November the lake lifted the ice that held it. The water needed ten and a half hours for the 50 km beneath the glacier. At eight the next morning all was quiet on the plain. Within two hours the river had grown almost a hundredfold. Before midnight some 45,000 m³ were going by every second, hundreds of times what goes over [Dettifoss](dettifoss).',
        'The flood brought icebergs. One bridge disappeared, and of the long one over the Skeiðará an American caption says that it was carried away, while the bulletin from Iceland says that it was badly damaged and still standing. At least 10 km of road were gone. The lake had fallen by 175 m.',
        'Icelanders call such a flood a jökulhlaup, a glacier burst, and geologists everywhere have borrowed the word. Grímsvötn sends one every one to ten years.',
      ],
    },
    {
      title: 'Katla, 1918',
      text: [
        'Katla lies under another ice cap farther south. On 12 October 1918 it broke through, and the flood that came down across the plain has been put at more than 300,000 m³ a second, with 25,000 tonnes of ice in every second of it. That is a reconstruction from the marks it left. If it is right, it was six or seven times the flood of 1996. The [greatest floods of the ice age](megafloods), let out by dams of ice, were far bigger still.',
      ],
    },
    {
      title: 'Table mountains',
      text: [
        'An eruption under thick ice stands in a lake of its own making. The lava turns to pillows and then, as the mountain grows into shallower water, to glassy rubble. The ice around it keeps the sides steep. If the top gets clear of the water, ordinary lava flows spread over it and make a flat lid. When the ice age ends, a mountain is left in the open that looks like a table with a cloth on it.',
        'Such a mountain is called a tuya. In British Columbia a park, Tuya Mountains, was made to protect one. Herðubreið in Iceland is known as the queen of that country’s mountains. One in the Togiak Valley in Alaska covers about 15 km², and where its pillows end one can still read how high the lake in the ice stood.',
      ],
    },
    {
      title: 'Lava on snow',
      text: [
        'On top of snow, lava is oddly harmless. At Tolbachik in Kamchatka in 2013 ʻaʻā rolled over the snow like a caterpillar track, laid down its own rubble in front and hardly made any steam. Pāhoehoe did worse. It burrowed into the snow, and the meltwater ran down into the cracks and burst it.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'You can have [ice](freezing) in the simulator and you can have lava, but no scene has both. [Under the Ice Shelf](scene:Under the Ice Shelf) shows what a river looks like that has been let out from below a glacier. At its height the flood of 1996 was some two thousand times what the [flow control](control:flow) offers.',
      ],
    },
  ],
  technical: [
    {
      title: 'Ice for lava',
      text: [
        'Melting a kilogram of ice takes 334,000 joules. A kilogram of lava that cools from 1,150 to 0 °C gives off about 1.4 million. That would do for 4 kg of ice. If the meltwater leaves with 17 degrees, it comes to 3.4. Haukur Tómasson, who worked on Katla, reckoned with 3.5.',
        'At Gjálp 3 km³ of ice, or 2.75 billion tonnes, had to be melted. By that rule it took 790 million tonnes of magma, about 0.3 km³. Spread over 13 days the ice took up 820 gigawatts. Lava that forms a crust could never have passed on so much. The magma must have been shattered to glass as it came out.',
      ],
    },
    {
      title: 'How the lake gets out',
      text: [
        'What holds the lake is the weight of the ice around it. Ice is lighter than water, so when the lake stands about nine tenths as high as that ice is thick, it can lift it. In Grímsvötn this usually takes a rise of 80 to 110 m. Then the water gets out along the bed. In 1996 it had 8 degrees, enough to melt itself a tunnel 6 km long, whose roof later fell in.',
      ],
    },
  ],
  scenes: ['Under the Ice Shelf', 'Dettifoss'],
  see: ['dettifoss', 'lava-into-water', 'freezing', 'lava-dams'],
  sources: [
    { title: 'Ice–volcano interaction of the 1996 Gjálp subglacial eruption, Vatnajökull, Iceland', publisher: 'Nature (abstract at RePEc)', url: 'https://ideas.repec.org/a/nat/nature/v389y1997i6654d10.1038_40122.html' },
    { title: 'Glacier–volcano interactions deduced by SAR interferometry', publisher: 'Journal of Glaciology', url: 'https://www.cambridge.org/core/journals/journal-of-glaciology/article/glaciervolcano-interactions-deduced-by-sar-interferometry/847378B0EB5F48B6EF3A1C950BB2CD92' },
    { title: 'Jökulhlaup on Skeiðarársandur from the Grímsvötn caldera', publisher: 'Nordic Volcanological Institute (copy at Michigan Tech)', url: 'https://www.geo.mtu.edu/volcanoes/iceland/vatnajokull/nvi/update9.html' },
    { title: 'Vatnajökull jökulhlaup', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/media/images/vatnajokull-jokulhlaup' },
    { title: 'The jökulhlaup from Katla in 1918', publisher: 'Annals of Glaciology', url: 'https://www.cambridge.org/core/journals/annals-of-glaciology/article/jokulhlaup-from-katla-in-1918/6209392C96BF5A987B1E2E697B044C3E' },
    { title: 'A tuya in Togiak Valley, southwest Alaska', publisher: 'Journal of Research of the United States Geological Survey', url: 'https://www.usgs.gov/publications/a-tuya-togiak-valley-southwest-alaska' },
    { title: 'Tuya Mountains Park', publisher: 'BC Parks', url: 'https://bcparks.ca/tuya-mountains-park/' },
    { title: 'Guide to Herðubreið', publisher: 'Perlan, Reykjavík', url: 'https://perlan.is/articles/herdubreid-iceland' },
    { title: 'Propagation style controls lava–snow interactions', publisher: 'Nature Communications', url: 'https://www.nature.com/articles/ncomms6666' },
  ],
}

const dams: Entry = {
  id: 'lava-dams',
  title: 'Lava dams and upside-down valleys',
  subject: 'lava',
  summary: 'What rivers do when lava fills their bed: lakes, new waterfalls, and hills that used to be valleys.',
  text: [
    {
      title: 'Powell’s guess',
      text: [
        'On 25 August 1869 John Wesley Powell drifted through the lower Grand Canyon in his boat and saw what was left of a great body of lava. “What a conflict of water and fire there must have been here!” he wrote. “Just imagine a river of molten rock running down a river of melted snow.”',
        'He had it right. Volcanoes on the north rim sent lava over the edge again and again between about 850,000 and 100,000 years ago, and it closed the canyon. In 1994 Kenneth Hamblin counted 13 dams, the highest some 600 m. A newer study by Ryan Crow and colleagues finds 17 and revises most of the order.',
      ],
    },
    {
      title: 'Lakes, for a while',
      text: [
        'A small dam from a single flow was a matter of days. Then the Colorado backed up behind it. Hamblin worked out that the highest dam could have made a lake reaching into Utah, that it would have filled in a few decades, and that the river then went over the end of the lava in falls that may have been hundreds of meters high. Such a [fall eats its way back](retreat) until there is no dam left.',
        'The great lakes are in doubt. Some of the dams probably leaked, and deposits that had been taken for lake beds turned out to be the work of springs. In the account of Crow’s group the upstream ends of the dams were unstable and failed fast. The parts farther down the canyon held better, and the river took them apart in anything from tens of years to thousands.',
      ],
    },
    {
      title: 'What the lava did to the Tseax',
      text: [
        'Around 1700 a volcano broke out in the country of the Nisg̱a’a in what is now British Columbia. In their language it is Wil Ksi Baxhl Mihl. The lava came down a side valley, dammed the Tseax River and spread over the floor of the Nass Valley, where it pushed the big river over to the other side. It buried three villages, Laxksiluux, Laxksiwihlgest and Ts’oohlts’ap. As many as 2,000 people died, which makes it the deadliest eruption in Canada.',
        'The Nisg̱a’a have kept the account in their Adaawaḵ, their oral histories. Volcanologists have since worked through the parts that were written down, and found the order of events in them. People saw the flames coming “in huge swift currents”. Fumes ran ahead, “and those who smelled them were smothered”. The river came back only after a few years, at the place where it had been blocked. There are other accounts, and the scientists write that these are only for the Nisg̱a’a to tell. The lake behind the dam is still there. It is called Sii T’ax, or Lava Lake.',
      ],
    },
    {
      title: 'Falls made by lava',
      text: [
        'In central Oregon a flow from Lava Butte ran into the Deschutes River about 7,000 years ago. It blocked the bed in some places and shoved the river west in others, and the Deschutes now goes round the edge of it over Benham, Dillon and Lava Island Falls.',
        'Across the mountains the McKenzie rises in Clear Lake, which lies behind a lava dam, and drops over two tongues of the same group of flows as Sahalie and Koosah Falls. Part of the river goes through the rock and not over it. One spring below the falls comes out at 4.7 °C and is called Ice Cap.',
      ],
    },
    {
      title: 'Valleys turned upside down',
      text: [
        'Lava looks for the lowest ground, so it fills valleys. Basalt is tougher than most of what lies beside it. Give the rain a million years, and the old hills are gone and the lava stands up as a long, winding ridge, with the bed of the river still under it. Black Mesa in Arizona is 18 km long, less than 1.3 km wide, and has the slope of the stream it buried.',
        'There are many such ridges, on Mars too. The best known is Table Mountain on the Stanislaus River in California, and it is in dispute. A study of 2022 went through its cross-sections and found that the lava did flow down a channel, but one cut into loose older deposits. The famous drawing of 1865, copied ever since, does not show the ground as it is.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'Several of the simulator’s falls run over old lava, [Latourell Falls](scene:Latourell Falls) and [Under the Overhang](scene:Under the Overhang) among them. The rock stays put. A simulated river never cuts through its dam, however long it runs.',
      ],
    },
  ],
  technical: [
    {
      title: 'Checking a story with a sum',
      text: [
        'The first and fastest part of the Tseax lava came to 0.20 km³. The authors estimate that it poured out at 800 to 1,000 m³ a second. That takes between 56 and 69 hours, two to three days, in good agreement with their figure of one to three days for the time in which the villages were overrun.',
      ],
    },
    {
      title: 'A stream bed under a mountain',
      text: [
        'The slope of Black Mesa is 0.0136, or 13.6 m in every kilometer. Over 18 km it falls 240 m. That was the gradient of a brisk mountain stream, and it can be measured today along the top of a hill.',
      ],
    },
  ],
  scenes: ['Latourell Falls', 'Under the Overhang', 'Fault Line'],
  see: ['how-long-a-fall-lives', 'retreat', 'lava-falls', 'basalt-columns', 'knickpoint', 'dry-falls', 'flood-basalts'],
  sources: [
    { title: 'Demise of the dams: the construction, destruction and legacy of late Cenozoic volcanism in the western Grand Canyon', publisher: 'University of California, Davis', url: 'https://cwseducation.ucdavis.edu/sites/g/files/dgvnsk9956/files/classes/files/Chapter%207%3A%20Demise%20of%20the%20Dams%3A%20the%20Construction%2C%20Destruction%2C%20and%20Legacy%20of%20Late%20Cenozoic%20Volcanism%20in%20the%20Western%20Grand%20Canyon.pdf' },
    { title: 'A new model for Quaternary lava dams in Grand Canyon', publisher: 'Geosphere', url: 'https://doi.org/10.1130/GES01128.1' },
    { title: 'K–Ar ages of Pleistocene lava dams in the Grand Canyon in Arizona', publisher: 'Proceedings of the National Academy of Sciences', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC21407/' },
    { title: 'Chronology and eruption dynamics of the historic ∼1700 CE eruption of Tseax volcano', publisher: 'Frontiers in Earth Science', url: 'https://www.frontiersin.org/journals/earth-science/articles/10.3389/feart.2022.910451/full' },
    { title: 'Oral history and geology date Canada’s deadliest volcanic eruption', publisher: 'Canadian Science Publishing', url: 'https://blog.cdnsciencepub.com/oral-history-and-geology-date-canadas-deadliest-volcanic-eruption/' },
    { title: 'Volcanology, geomorphology and hydrogeology of the Cascade Range, Oregon', publisher: 'Geological Society of America (copy at the Forest Service)', url: 'https://research.fs.usda.gov/download/treesearch/39903.pdf' },
    { title: 'Lava Butte lava flow (Open-File Report O-11-04)', publisher: 'Oregon Department of Geology and Mineral Industries', url: 'https://pubs.oregon.gov/dogami/ofr/O-11-04.pdf' },
    { title: 'Inverted topography on the northern edge of the Springerville volcanic field', publisher: 'Arizona Geological Survey', url: 'https://azgs.arizona.edu/inverted-topography-northern-edge-springerville-volcanic-field-arizona' },
    { title: 'Resistant lava and erosion', publisher: 'Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/images/pia23230-resistant-lava-and-erosion' },
    { title: 'Evaluating the role of topographic inversion in the formation of the Stanislaus Table Mountains', publisher: 'Geological Society of America Bulletin (abstract at San José State University)', url: 'https://scholarworks.sjsu.edu/faculty_rsca/3778' },
  ],
}

const magma: Entry = {
  id: 'where-magma-comes-from',
  title: 'Where magma comes from',
  subject: 'lava',
  summary: 'Rock melts when it rises or gets wet, a tenth of it at a time, and then it is off.',
  text: [
    {
      title: 'A solid Earth',
      text: [
        'There is no sea of lava under our feet. The rock below the crust is hot enough to melt at the surface and stays solid all the same, because the pressure is too high. Magma is an exception that needs a reason. Melted rock is called magma as long as it is underground, and lava from the moment it comes out.',
      ],
    },
    {
      title: 'Melting without heat',
      text: [
        'The commonest way to melt rock is to take the weight off. Where two plates of the ocean floor move apart, hot rock wells up from below. It hardly cools on the way, the pressure drops, and at some depth it starts to melt. The same happens under Hawaiʻi and Iceland, where something keeps pushing hot rock upward.',
        'The second way is water. Where the ocean floor slides under a continent it takes water down with it. The water gets into the hot rock above and lowers its melting point. The Cascades in Oregon stand above such a place.',
        'Actual heating comes third. When hot magma from below arrives in the crust, it melts some of the rock around it, because that rock gives in at lower temperatures.',
      ],
    },
    {
      title: 'A tenth of it',
      text: [
        'Usually only about 10 percent of the rock melts, and it is not a fair sample. The parts richest in silica go first. So the melt is always richer in silica than the rock it came out of. If it melts its way into the crust, it takes the richest parts there as well, and gets [stiffer](runny-or-stiff) with each helping.',
        'A few billion years ago, when the Earth was hotter, half of the rock could melt in one go. That gave [a lava nobody has ever seen flow](strange-lavas).',
      ],
    },
    {
      title: 'Up',
      text: [
        'The melt is lighter than the rock it leaves, so it rises, and it can wedge open the cracks it rises through.',
        'Crystals in the lava keep time. If their surroundings change on the way, their rims begin to change too, at a known rate. Crystals from an Icelandic eruption 10,000 years ago say that the magma had waited 1,000 years at a depth of 24 km and then came up in as little as four days. A Scottish lava brought up lumps of heavy mantle rock from at least 75 km down. Frank Spera worked out that the trip took four to eight hours. That makes 2 to 5 m/s, a jog or a run.',
      ],
    },
    {
      title: 'Hawaiʻi and the argument',
      text: [
        'Kīlauea receives about 0.1 km³ of magma a year. The islands get older toward the northwest. The people who settled them had noticed that long before J. Tuzo Wilson proposed in 1963 that the ocean floor is moving over a fixed hot spot. In the oral histories the volcano deity [Pelehonuamea](pelehonuamea) travels the same way, from the old islands to the young one.',
        'Most geologists put a plume under the hot spot, a column of hot rock from deep in the mantle. Others say that it fails to explain much of what is measured. Pictures made with earthquake waves speak for a deep source, and the argument goes on.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator’s lava comes out of nowhere at the top of the picture. [Lava heat](control:magmaHeat) stands for everything in this article. Magma loses heat on the way, so if you turn it up you are asking for a short journey.',
      ],
    },
  ],
  technical: [
    {
      title: 'Speed in a crack',
      text: [
        'A crack of width w filled with melt that is lighter than the rock by Δρ carries it up at w²Δρg / (12μ). This is the rule for [lava on a slope](lava-rivers), stood upright and given a second wall. Take a crack half a meter wide, a difference of 300 kg/m³ and 50 Pa·s. Then 0.25 × 300 × 9.81 / 600 = 1.2 m/s, and 60 km take 14 hours.',
      ],
    },
    {
      title: 'Why it must hurry',
      formula: 'crust',
      text: [
        'The walls are cold, and lava sets on them. Half a meter of standing melt freezes from both sides at once, 25 cm each. With the rule for open lava that takes (0.25 / 0.078)² = 10 hours. Against rock instead of air it takes longer, and as long as fresh hot melt streams past, the walls can be kept open. A crack that stalls is lost. What it leaves in the ground is a [dike](under-the-volcano).',
      ],
    },
  ],
  scenes: ['Caldera', 'Bass Fissure'],
  see: ['under-the-volcano', 'runny-or-stiff', 'fire-fountains', 'strange-lavas'],
  sources: [
    { title: 'Magma and magma formation', publisher: 'Physical Geology, Lumen Learning', url: 'https://courses.lumenlearning.com/suny-purchase-physicalgeology/chapter/3-2-magma-and-magma-formation/' },
    { title: 'Making magma: how to melt rocks', publisher: 'Introduction to Planetary Geology, City University of New York', url: 'https://pressbooks.cuny.edu/introplanetarygeology/?p=515' },
    { title: 'Crystal clocks serve as stopwatch for magma storage and travel times', publisher: 'Eos, American Geophysical Union', url: 'https://eos.org/articles/crystal-clocks-serve-as-stopwatch-for-magma-storage-and-travel-times' },
    { title: 'Carbon dioxide in petrogenesis III: role of volatiles in the ascent of alkaline magma', publisher: 'Contributions to Mineralogy and Petrology (copy at the University of California, Santa Barbara)', url: 'https://magma.geol.ucsb.edu/papers/Spera-16.pdf' },
    { title: 'Magma supply, storage, and transport at shield-stage Hawaiian volcanoes (Professional Paper 1801, chapter 5)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/1801/downloads/pp1801_Chap5_Poland.pdf' },
    { title: 'Hotspots: mantle thermal plumes', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/gip/dynamic/hotspots.html' },
    { title: 'Subduction of the Juan de Fuca plate beneath the North American plate', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/media/images/subduction-juan-de-fuca-plate-beneath-north-american-pla' },
    { title: 'The lava that doesn’t erupt anymore', publisher: 'Discover Magazine', url: 'https://www.discovermagazine.com/the-lava-that-doesnt-erupt-anymore-6679' },
    { title: 'What is the difference between “magma” and “lava”?', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/faqs/what-difference-between-magma-and-lava' },
  ],
}

const under: Entry = {
  id: 'under-the-volcano',
  title: 'Under the volcano',
  subject: 'lava',
  summary: 'Chambers full of slush, sheets of magma that never see daylight, and mountains that fall in.',
  text: [
    {
      title: 'Not a tank',
      text: [
        'In the drawings there is a cave full of liquid under every volcano. Nobody has ever found one. What lies there is more likely a mush of crystals with a little melt between them, like wet sand. Matthew Jackson and colleagues showed with models in 2018 how that can still erupt. The melt is lighter than the crystals, so it works its way up through them and collects.',
        'Kīlauea stores its magma at two levels, 1 to 2 km and 3 to 5 km down. Small eruptions draw on the upper one, and the large ones on the lower.',
      ],
    },
    {
      title: 'Hitting it by accident',
      text: [
        'In June 2009 a crew was drilling for hot water at Krafla in Iceland. At 2,100 m the bit went into melted rock at 900 to 1,000 °C, and nobody had expected any there. Even the experts cannot agree how rare that is. Wilfred Elders, who worked on the well, called it the second time ever, after one in Hawaiʻi in 2007. Peter Schiffman, who worked on it too, counted three, with Hawaiʻi in 2005 and an Icelandic well that had thrown magma out of the top in 1977.',
        'They made the best of it. For two years the well gave steam, at times at more than 450 °C, and Elders called it the hottest in the world. Then some of the equipment at the top had to be replaced and it was shut.',
      ],
    },
    {
      title: 'Dikes',
      text: [
        'Magma travels in sheets. If a sheet stands upright and cuts across the layers it is called a dike. On 10 November 2023 one opened under the Icelandic town of Grindavík, 15 km long, from 1 to 5 km down and up to 8 m wide. Most of it was done in six hours. At the peak 7,400 m³ of magma went into it every second, more than twice the water that goes over [Niagara](niagara) on a summer day. The ground cracked and the town was evacuated the same day. None of that magma came to the surface. Smaller dikes in December and January did reach it, and the lava did the town more damage.',
        'Most magma never arrives. In April 2025 a dike 20 km long took in some 100 million m³ in the same place. The eruption lasted seven hours and brought out 0.3 million.',
      ],
    },
    {
      title: 'Sills',
      text: [
        'Between flat layers of rock magma can spread sideways, and that makes a sill. One of them, or a family of them, lies under 4,500 km² of northern England. It is up to 70 m thick and 295 million years old, and it baked the limestone beside it into a crumbly marble called sugar limestone. The rock is known as whin. Some say that comes from the gorse that grows on it, and some that it is the noise a splinter makes as it flies past the ear. The Romans ran Hadrian’s Wall along the top of the Whin Sill and built it of sandstone, since the whin could not be cut into blocks. At [High Force](high-force) the Tees falls over it. So a good English waterfall owes its lip to magma that never became lava.',
      ],
    },
    {
      title: 'The floor goes',
      text: [
        'When magma leaves faster than it is replaced, there is nothing left to hold the roof. In 2018 the lava that poured out far down the flank of Kīlauea was missing under the summit. Between May and August the floor of the crater dropped 62 times, several meters each time and with a jolt of about magnitude 5. In the end it lay more than 500 m deeper. A few hours after each drop the lava at the far end ran faster.',
        'Such a hole is a caldera. The one that was there before it goes back to about 1500, and Hawaiian chants [had described how it came about](pelehonuamea) long before geologists worked it out.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The app named [Caldera](app:caldera) is a panel for lava, and no floor falls in. [Fissure width](control:magmaFracture) opens the cracks between the plates of crust. [Bass Fissure](scene:Bass Fissure) comes closest to the feeling of standing above something that is on the move.',
      ],
    },
  ],
  technical: [
    {
      title: 'Filling the Grindavík dike',
      text: [
        'A sheet 15 km long and 4 km high holds 60 million m³ for every meter of width. At the highest rate, 7,400 m³/s, six hours bring 160 million. That would be a mean width of 2.7 m, which goes together well with 8 m at the widest place.',
      ],
    },
    {
      title: 'Two books that do not balance',
      text: [
        'The hole at the summit of Kīlauea measured about 0.8 km³. A paper of 2019 in Science gives the same volume for the lava on the flank. The observatory’s later account has 1.5 km³ of lava, nearly twice as much. The first lava to come out had been sitting in the flank for decades, which would make up a little of the difference.',
      ],
    },
  ],
  scenes: ['Bass Fissure', 'Fault Line'],
  see: ['where-magma-comes-from', 'lava-lakes', 'high-force', 'turning-lava', 'pelehonuamea'],
  sources: [
    { title: 'Volcanoes fed by ‘mush’ reservoirs rather than molten magma chambers', publisher: 'Imperial College London', url: 'https://www.imperial.ac.uk/news/189371/volcanoes-mush-reservoirs-rather-than-molten/' },
    { title: 'All in a day’s work: determining magma storage depths at Kīlauea', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-all-a-days-work-determining-magma-storage-depths-kilauea' },
    { title: 'Scientists’ drill hits magma: only third time on record', publisher: 'University of California, Davis', url: 'https://www.ucdavis.edu/news/scientists-drill-hits-magma-only-third-time-record' },
    { title: 'Icelandic drilling project opens door to volcano-powered electricity', publisher: 'ScienceDaily (University of California, Riverside)', url: 'https://www.sciencedaily.com/releases/2014/01/140123133217.htm' },
    { title: 'New understanding of ultra-rapid formation of magma-filled cracks in the Earth', publisher: 'Icelandic Meteorological Office', url: 'https://en.vedur.is/about-imo/news/new-understanding-of-ultra-rapid-formation-of-magma-filled-cracks-in-the-earth' },
    { title: 'Ultra-fast magma flow into dike below Grindavík, Iceland', publisher: 'American Association for the Advancement of Science (EurekAlert)', url: 'https://www.eurekalert.org/news-releases/1033322' },
    { title: '2025 diking events and eruptions within the Svartsengi volcanic system', publisher: 'European Geosciences Union', url: 'https://meetingorganizer.copernicus.org/EGU26/EGU26-6017.html' },
    { title: 'Upper Teesdale', publisher: 'Geological Society of London', url: 'https://www.geolsoc.org.uk/science-and-policy/100-great-geosites/landscape/upper-teesdale/' },
    { title: 'Hadrian’s Wall and the Great Whin Sill', publisher: 'Geological Society of London', url: 'https://www.geolsoc.org.uk/GeositesHadrian' },
    { title: 'The 2018 rift eruption and summit collapse of Kīlauea Volcano', publisher: 'Science', url: 'https://pubs.usgs.gov/publication/70203484' },
    { title: 'Hawaiian oral tradition describes formation of Kīlauea’s caldera', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-hawaiian-oral-tradition-describes-formation-kilaueas-caldera' },
    { title: '2018 lower East Rift Zone eruption and summit collapse', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/volcanoes/kilauea/science/2018-lower-east-rift-zone-eruption-and-summit-collapse' },
  ],
}

const floods: Entry = {
  id: 'flood-basalts',
  title: 'Laki and the great flows',
  subject: 'lava',
  summary: 'Laki, Eldgjá, the Columbia River and Siberia: lava by the thousand cubic kilometers.',
  text: [
    {
      title: 'More poison than words can describe',
      text: [
        'On 8 June 1783 the ground opened in the south of Iceland along a line 27 km long. In eight months the Laki fissure gave some 14 to 15 km³ of lava. It covered 565 km² and two churches, and it ruined more than 30 farms. The lava itself killed nobody. What came with it was worse.',
        'A pastor, Jón Steingrímsson, wrote that “more poison fell from the sky than words can describe”. The ash was full of fluorine. It fell on the grass, about half of the livestock died, and then the people starved. It is often said that a quarter or a third of them died. In 2024 Claudia Wieners and Guðmundur Hálfdanarson went through the numbers again. There were 49,609 Icelanders at the beginning of 1783 and 40,381 three years later, almost a fifth fewer, and part of that is children who were not born. They also looked for people killed directly by the poison and found only weak evidence. Hunger and disease were enough.',
      ],
    },
    {
      title: 'The poem',
      text: [
        'Eldgjá, not far from there, was larger still, with about 20 km³. It began in the spring of 939, a lifetime after the first settlers had landed, and no report of it has come down from Iceland itself. Clive Oppenheimer and colleagues think that there is one in disguise. In Vǫluspá, the poem about the end of the old gods, the sun turns black, the land sinks into the sea and flame reaches up to heaven. Two generations later Iceland was Christian. Others have since found ash from at least two more Icelandic volcanoes in the Greenland ice of those years, so Eldgjá may not deserve all the blame for the cold summer of 940.',
      ],
    },
    {
      title: 'The Columbia',
      text: [
        'The [walls of the Columbia Gorge](multnomah), of [Palouse Falls](palouse) and of [Dry Falls](dry-falls) are the edges of something bigger. Some 350 flows covered 210,000 km² of Washington, Oregon and Idaho, most of them between 17 and 15 million years ago. Together they hold 210,000 km³. The two numbers happen to be the same, so spread out evenly the lava would be 1 km deep. Some flows followed the old Columbia River through the mountains and reached the Pacific, more than 600 km from their vents.',
        'How does lava get that far before it sets? For a long time the answer was speed, a flood of lava that was over in days or weeks. Then Stephen Self, Thorvaldur Thordarson and others found the same marks in them that they had seen [on Kīlauea](pahoehoe-and-aa), and took the opposite view. The flows had a roof. They were fed from below and swelled up over years. One study gives at least 8 years for one of these flow fields, 17 for a second and 19 for a third, and a review of 2014 speaks of years to decades.',
      ],
    },
    {
      title: 'A thousand kilometers',
      text: [
        'The longest flows on Earth may be in India. Lava at Rajahmundry near the east coast matches that of the Deccan Traps on the other side of the country, and if it is the end of the same flows, they ran for about 1,000 km. The Deccan Traps are among the suspects in the extinction 66 million years ago that finished off the dinosaurs.',
      ],
    },
    {
      title: 'Siberia',
      text: [
        'The Siberian Traps are the largest on land in the last 540 million years, some 3 million km³ counting what stayed underground. They came out 252 million years ago, at the time when nine tenths of the species in the sea and three quarters of those on land died. Seth Burgess and Samuel Bowring dated both in 2015. Two thirds of the lava came in the 300,000 years before the extinction and during it, and the dying itself took 60,000 years or so at most. Gas is the main suspect again. Much of it may have come out of the ground, where magma spread through layers of coal, limestone and salt and cooked them.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Water flow](control:flow) goes up to 24 m³ a second, and [Caldera](scene:Caldera) sends 16 m³ of lava over its edge. At 24 the simulator would need about 19 years to match Laki. For the Columbia basalts it would have to stay on for 280,000.',
      ],
    },
  ],
  technical: [
    {
      title: 'Large, and not fast',
      text: [
        'Laki: 14.7 km³ in eight months is 14.7 billion m³ in 21 million seconds, 700 m³ a second on average, about twice the [Rhine Falls](rhine). The Palouse Falls flow field is 190 km³. In its 19.3 years it needed only 310 m³ a second. That is less than the Rhine Falls, day and night for a generation.',
        'Nearly all of the Columbia group, 95 percent, came in some 760,000 years. That is 0.26 km³ a year, or 8 m³ a second. A model of 2023 allows for 0.2 to 0.9 km³. A small river can do it, if it never stops.',
      ],
    },
    {
      title: 'Where the years come from',
      formula: 'crust',
      text: [
        'The upper crust of a swelling flow thickens with the root of the time it is fed. For 25 m the rule gives (25 / 0.078)² = 103,000 hours, close to 12 years. The figures of 8 to 19 years above are of the same order, and they are minimums.',
      ],
    },
  ],
  scenes: ['Latourell Falls', 'Multnomah Falls', 'Caldera'],
  see: ['pahoehoe-and-aa', 'basalt-columns', 'dry-falls', 'palouse', 'near-lava'],
  sources: [
    { title: '“More poison than words can describe”: what did people die of after the 1783 Laki eruption in Iceland?', publisher: 'Natural Hazards and Earth System Sciences', url: 'https://nhess.copernicus.org/articles/24/2971/2024/' },
    { title: 'Laki fissure eruption, 1783', publisher: 'University of Rhode Island', url: 'https://volcano.uri.edu/lava/LakiEruption/Lakierupt.html' },
    { title: '8 June, 1783: how the “Laki-eruptions” changed history', publisher: 'Scientific American', url: 'https://www.scientificamerican.com/blog/history-of-geology/8-june-1783-how-the-laki-eruptions-changed-history/' },
    { title: 'Volcanic eruption influenced Iceland’s conversion to Christianity', publisher: 'University of Cambridge', url: 'https://www.cam.ac.uk/research/news/volcanic-eruption-influenced-icelands-conversion-to-christianity' },
    { title: 'High-resolution ice-core analyses identify the Eldgjá eruption and a cluster of Icelandic and trans-continental tephras between 936 and 943 CE', publisher: 'Journal of Geophysical Research (copy at the National Science Foundation)', url: 'https://par.nsf.gov/servlets/purl/10566101' },
    { title: 'Eruption history of the Columbia River Basalt Group constrained by high-precision U-Pb and ⁴⁰Ar/³⁹Ar geochronology', publisher: 'Earth and Planetary Science Letters (copy at the National Science Foundation)', url: 'https://par.nsf.gov/servlets/purl/10471412' },
    { title: 'Columbia River basalts erupted faster than thought', publisher: 'Earth Magazine', url: 'https://www.earthmagazine.org/article/columbia-river-basalts-erupted-faster-thought/' },
    { title: 'The Columbia River Basalt Group: from the gorge to the sea', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/columbia-river-basalt-group-gorge-sea' },
    { title: 'Oregon: a geologic history, unit 8. Columbia River Basalt', publisher: 'Oregon Department of Geology and Mineral Industries', url: 'https://pubs.oregon.gov/dogami/ims/ims-028/unit08.htm' },
    { title: 'A new model for the emplacement of Columbia River basalts as large, inflated pahoehoe lava flow fields', publisher: 'Geophysical Research Letters', url: 'https://www.usgs.gov/publications/a-new-model-emplacement-columbia-river-basalts-large-inflated-pahoehoe-lava-flow' },
    { title: 'Architecture and emplacement of flood basalt flow fields: case studies from the Columbia River Basalt Group', publisher: 'British Geological Survey (abstract at the NERC Open Research Archive)', url: 'https://nora.nerc.ac.uk/id/eprint/500328/' },
    { title: 'Emplacement characteristics, time scales, and volcanic gas release rates of continental flood basalt eruptions on Earth', publisher: 'Geological Society of America (copy at the University of Leeds)', url: 'https://eprints.whiterose.ac.uk/id/eprint/80399/8/Self%20et%20al%2C%202014%2C%20GSA%2C%20CFB_volcanism.pdf' },
    { title: 'Correlation of the Deccan and Rajahmundry Trap lavas: are these the longest and largest lava flows on Earth?', publisher: 'Journal of Volcanology and Geothermal Research', url: 'https://www.usgs.gov/publications/correlation-deccan-and-rajahmundry-trap-lavas-are-these-longest-and-largest-lava-flows' },
    { title: 'High-precision geochronology confirms voluminous magmatism before, during, and after Earth’s most severe extinction', publisher: 'Science Advances', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4643808/' },
  ],
}

const strange: Entry = {
  id: 'strange-lavas',
  title: 'Strange lavas',
  subject: 'lava',
  summary: 'Black lava made of washing soda, blue fire, rivers of sulfur and a lava that has died out.',
  text: [
    {
      title: 'The coolest one',
      text: [
        'Ol Doinyo Lengai stands beside Lake Natron in Tanzania. To the Maasai it is the Mountain of God, the place where Engai lives, who gives rain and life. In famine or conflict the elders lead their people there to ask for protection. In 2007 it exploded and went on into the next year. The elders took a fat, healthy bull to it, and after that, they reported, the eruptions stopped.',
        'It is the only active volcano known to erupt lava with next to no silica. Its lava is carbonate of sodium and calcium, something between washing soda and chalk. It comes out at 500 to 600 °C, half the temperature of basalt. By day it does not glow at all and looks like black oil or brown foam. At night there is a dull orange. In the damp air the black rock turns white within days, and in rain at once.',
        'It is often said to be as thin as water. Gill Norton and Harry Pinkerton measured lava from 1988 and got 1 to 5 Pa·s in the field for lava with few crystals and little gas, a bit thinner than [honey](runny-or-stiff), and 120 when it was full of crystals and bubbles. One sample, melt that had been squeezed out of the front of a dead flow, went down to 0.018, and that is still 18 times water. All the same no lava on Earth is more fluid, and it can outrun a person.',
      ],
    },
    {
      title: 'The extinct one',
      text: [
        'In 1969 the brothers Richard and Morris Viljoen described a rock from the Komati River in South Africa that had been lava and had the wrong recipe, with at least twice the magnesium of ordinary basalt. To make such a melt takes 1,600 to 1,900 °C by the usual estimate, where the basalt of today’s ocean floor needs 1,250 to 1,350. The rocks by the Komati are 3.5 billion years old. The youngest known are about 90 million, on Gorgona Island off Colombia. The Earth has cooled since, and probably cannot make it any more.',
        'Herbert Huppert, Stephen Sparks and colleagues worked out in 1984 how it must have moved. It did not slide along in layers as lava does now. It tumbled like a river in flood, melted the ground it ran over and cut itself deep channels. The nickel ore found in some of them may come from sulfur it picked up on the way.',
      ],
    },
    {
      title: 'Sulfur',
      text: [
        'Sulfur melts at 115 °C, so a volcano can do it on the side. On the Shiretoko Peninsula in Hokkaido a crater has thrown out molten sulfur and hot water in four eruptions since 1857. In 1935 and 1936 it gave 200,000 tonnes of sulfur. It ran down the Kamuiwakka River into the sea and left the river and the beach yellow.',
      ],
    },
    {
      title: 'Blue fire',
      text: [
        'Photographs from Kawah Ijen on Java show what look like streams of blue lava. They are flames. Gas rich in sulfur comes out of cracks at up to 600 °C, catches fire in the air and burns as high as 5 m. Some of the sulfur turns liquid and goes on burning as it runs downhill. It burns day and night, but by day nobody can see it. Miners break up the cooled sulfur nearby and carry it off the mountain on their backs, 80 to 100 kg at a time.',
        'The blue flames in the roads on Kīlauea in 2018 were something else. Plants buried by the lava had given off [methane](near-lava).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[The Blue Part of the Flame](scene:The Blue Part of the Flame) is the simulator’s version of Ijen, and it pours the blue lava that the photographs only seem to show. For something like Lengai, start from [Caldera](app:caldera), turn [Lava heat](control:magmaHeat) all the way down and make the lava as runny as the [viscosity](control:viscosity) slider allows.',
      ],
    },
  ],
  technical: [
    {
      title: 'Soda against basalt',
      formula: 'lava-slope',
      text: [
        'Give two streams the same depth of 5 cm, the same slope of 5 degrees and, to keep it simple, the same density of 2,000 kg/m³. With 1 Pa·s the soda lava runs at 2,000 × 9.81 × 0.0025 × 0.087 / 3 = 1.4 m/s, a brisk walk. Basalt from fissure 8 on Kīlauea, with its 64 Pa·s, manages 2 cm a second.',
        'To keep up, the basalt has to be eight times as deep, since the depth counts squared. In deep channels it is, and then it runs too.',
      ],
    },
    {
      title: 'Where the smooth flow ends',
      text: [
        'Whether a liquid slides or tumbles is decided by its density times speed times depth, divided by the viscosity. Below about 500 it slides, and above 2,000 or so it tumbles. The stream of soda lava above has 2,000 × 1.4 × 0.05 / 1 = 140. Suppose komatiite was equally thin. Then a stream of it 5 m deep, at 5 m/s and 2,800 kg/m³, has 70,000.',
      ],
    },
  ],
  scenes: ['The Blue Part of the Flame', 'Venus · Sulfur Sky'],
  see: ['runny-or-stiff', 'lava-rivers', 'lava-worlds', 'near-lava'],
  sources: [
    { title: 'Plume from Ol Doinyo Lengai, Tanzania', publisher: 'NASA Earth Observatory', url: 'https://science.nasa.gov/earth/earth-observatory/plume-from-ol-doinyo-lengai-tanzania-8053/' },
    { title: 'Ol Doinyo Lengai: where the earth’s coolest lava defies volcanic logic', publisher: 'The Citizen, Tanzania', url: 'https://www.thecitizen.co.tz/tanzania/magazines/sound-living/ol-doinyo-lengai-where-the-earth-s-coolest-lava-defies-volcanic-logic-5214666' },
    { title: 'Ol Doinyo Lengai, the mountain of God', publisher: 'Frederick Belton', url: 'https://oldoinyolengai.pbworks.com/' },
    { title: 'Rheological properties of natrocarbonatite lavas from Oldoinyo Lengai, Tanzania', publisher: 'European Journal of Mineralogy', url: 'https://www.schweizerbart.de/papers/ejm/detail/9/83337/Rheological_properties_of_natrocarbonatite_lavas_from_Oldoinyo_Lengai_Tanzania' },
    { title: 'Komatiites', publisher: 'Alex Strekeisen', url: 'https://www.alexstrekeisen.it/english/vulc/komatiites.php' },
    { title: 'The lava that doesn’t erupt anymore', publisher: 'Discover Magazine', url: 'https://www.discovermagazine.com/the-lava-that-doesnt-erupt-anymore-6679' },
    { title: 'Emplacement and cooling of komatiite lavas', publisher: 'Nature', url: 'https://www.nature.com/articles/309019a0' },
    { title: 'Can lava flow like water? Assessing applications of critical flow theory to channelized basaltic lava flows', publisher: 'Journal of Geophysical Research (copy at the Forest Service)', url: 'https://research.fs.usda.gov/download/treesearch/65445.pdf' },
    { title: 'Shiretoko-Iozan', publisher: 'Japan Meteorological Agency', url: 'https://www.data.jma.go.jp/vois/data/filing/souran_eng/volcanoes/001_shiretoko-iozan.pdf' },
    { title: 'Stunning electric-blue flames erupt from volcanoes', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/science/article/140130-kawah-ijen-blue-flame-volcanoes-sulfur-indonesia-pictures' },
    { title: 'Why blue flames are now burning at Kilauea', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/science/article/kilauea-volcano-blue-flames-methane-science' },
  ],
}

const worlds: Entry = {
  id: 'lava-worlds',
  title: 'Lava on other worlds',
  subject: 'lava',
  summary: 'Io’s lava lakes, a channel on Venus longer than the Nile, and a flood on Mars.',
  text: [
    {
      title: 'Io',
      text: [
        'Jupiter’s moon Io is about as large as our Moon and the most volcanic place we know. Jupiter and the neighboring moons pull and squeeze it all the time, and the kneading melts it from within.',
        'The Juno spacecraft flew past several times in 2023 and 2024, twice as close as 1,500 km, and looked into its lava lakes. Many seem to wear a lid of crust, with a thin glowing ring where it breaks against the walls. The [lava lakes](lava-lakes) of Hawaiʻi have the same ring, but Loki Patera on Io is 200 km long. In December 2024 Juno found a hot patch of 100,000 km², larger than Lake Superior, that gave off more than 80 trillion watts. NASA put that at six times all the world’s power stations. The longest lava flow known to be running anywhere in 1999 was here too. It came from a vent called Amirani and was over 250 km long.',
      ],
    },
    {
      title: 'Venus',
      text: [
        'In 1991 radar pictures from the Magellan spacecraft showed a channel that crosses the plains of Venus for 6,800 km. That is longer than the Nile, and it is hardly ever more or less than 1.8 km wide. Water cannot have cut it, because the surface is at 460 °C. Steve Saunders of the project doubted ordinary lava too, since lava would set long before the end. The liquid may have been something that is close to its melting point at the temperature of the air there. Some now think of carbonatite, a cousin of the [black lava of Lengai](strange-lavas). The channel is called Baltis Vallis, and nobody knows for certain.',
        'Venus may be erupting now. In 2023 Robert Herrick, going through the old Magellan pictures, found a vent on the volcano Maat Mons that had doubled in size between February and October 1991 and seemed to be full of lava.',
      ],
    },
    {
      title: 'The Moon',
      text: [
        'The dark patches that make the face in the Moon are lava, which filled the holes left by great impacts. The oldest of it has lain there for 4.2 billion years and the youngest for 1.2 billion. In 1971 the crew of Apollo 15 landed beside Hadley Rille, a winding valley more than 120 km long and 300 to 400 m deep. It is thought to be a lava channel, though the details are still argued over.',
        'In 1972 Harrison Schmitt of Apollo 17 noticed a patch of orange ground near the landing site. It was glass, in beads less than a tenth of a millimeter across, the spray of a [fire fountain](fire-fountains) 3.64 billion years old.',
        'The orbiter that maps the Moon has found more than 200 pits. About 16 are probably holes in the roofs of [lava tubes](lava-rivers). In the shade of such pits it is always about 17 °C, so people have begun to think of moving in.',
      ],
    },
    {
      title: 'Mars',
      text: [
        'Olympus Mons, the highest volcano known, is 22 km high and has a crater 3 km deep at the top. The youngest great flood of lava on Mars came out elsewhere, at a run. In Athabasca Valles 5,000 to 7,500 km³ came out in one eruption and covered 250,000 km². In places the flow was more than 100 m deep. Windy Jaeger and colleagues worked out that it was over in a matter of weeks and that it tumbled as it went, as water does.',
        'Mars also has [lava falls](lava-falls), where a flow came over the rim of a crater in four places. They set as they were and are still hanging there, and they have their place among the [falls on other worlds](other-worlds).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Venus · Sulfur Sky](scene:Venus · Sulfur Sky) has the right [gravity](control:gravity), 8.87. [Black Transit](scene:Black Transit) is set to 2.46, somewhere between Io and Mars, where any fall takes twice as long as on Earth. Try 1.8 for Io and 3.7 for Mars. Under low gravity the fall leans out farther and lands softer. The sky, the air and the cold are up to you.',
      ],
    },
  ],
  technical: [
    {
      title: 'Fountains in low gravity',
      formula: 'free-fall',
      text: [
        'Lava that leaves the vent at the same speed rises higher where gravity is weaker, in exact proportion. The 580 m of [Kīlauea Iki](fire-fountains) would become 1.5 km on Mars, 3.2 km on Io and 3.5 km on the Moon, where there is no air in the way either. Down a slope it is the other way round. There lava of the same depth runs at 38 percent of its speed on Earth if it is on Mars, and at 17 percent on the Moon.',
      ],
    },
    {
      title: 'Athabasca by the second',
      text: [
        'If 6,000 km³ came out in four weeks, that is 2.5 million m³ every second. The [Laki](flood-basalts) eruption had an average of 700.',
      ],
    },
    {
      title: 'How hot is a hot patch?',
      formula: 'glow',
      text: [
        '80 trillion watts from 100,000 km² are 800 W for each square meter. A black surface gives that off at 345 K, or 72 °C. So the patch cannot be a sea of fresh lava. Lava at 1,130 °C gives off 207,000 W per square meter, and four thousandths of the area would do for the whole amount. The rest is dark crust.',
      ],
    },
  ],
  scenes: ['Venus · Sulfur Sky', 'Black Transit'],
  see: ['lava-lakes', 'fire-fountains', 'lava-falls', 'strange-lavas', 'flood-basalts'],
  sources: [
    { title: 'NASA’s Juno gets a close-up look at lava lakes on Jupiter’s moon Io', publisher: 'NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/news/nasas-juno-gets-a-close-up-look-at-lava-lakes-on-jupiters-moon-io/' },
    { title: 'NASA’s Juno gives aerial views of mountain, lava lake on Io', publisher: 'NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/news/nasas-juno-gives-aerial-views-of-mountain-lava-lake-on-io/' },
    { title: 'NASA Juno mission spots most powerful volcanic activity on Io to date', publisher: 'NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/news/nasa-juno-mission-spots-most-powerful-volcanic-activity-on-io-to-date/' },
    { title: 'Amirani-Maui: longest known active lava flow in the solar system', publisher: 'NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/images/pia02506-amirani-maui-longest-known-active-lava-flow-in-the-solar-system/' },
    { title: 'Longest channel in the solar system discovered', publisher: 'NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/news/longest-channel-in-the-solar-system-discovered/' },
    { title: 'Formation of lava channels on Venus', publisher: 'Europlanet Science Congress', url: 'https://meetingorganizer.copernicus.org/EPSC-DPS2025/EPSC-DPS2025-1203.html' },
    { title: 'NASA’s Magellan data reveals volcanic activity on Venus', publisher: 'NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/news/nasas-magellan-data-reveals-volcanic-activity-on-venus/' },
    { title: 'Planetary fact sheet', publisher: 'NASA Space Science Data Coordinated Archive', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' },
    { title: 'Moon composition', publisher: 'NASA', url: 'https://science.nasa.gov/moon/composition/' },
    { title: 'Hadley Rille on the Moon, seen by SMART-1', publisher: 'European Space Agency', url: 'https://www.esa.int/media/hadley-rille-on-the-moon-seen-by-smart-1' },
    { title: 'Hadley Rille on the Moon', publisher: 'German Aerospace Center', url: 'https://www.dlr.de/en/images/moon-special/hadley-rille-on-the-moon' },
    { title: 'Strange orange soil on the Moon', publisher: 'NASA', url: 'https://science.nasa.gov/image-article/apod-2001-may-23-strange-orange-soil-on-the-moon/' },
    { title: 'NASA’s LRO finds lunar pits harbor comfortable temperatures', publisher: 'NASA', url: 'https://www.nasa.gov/solar-system/nasas-lro-finds-lunar-pits-harbor-comfortable-temperatures/' },
    { title: 'Olympus Mons, the caldera in close-up', publisher: 'European Space Agency', url: 'https://www.esa.int/Science_Exploration/Space_Science/Mars_Express/Olympus_Mons_-_the_caldera_in_close-up' },
    { title: 'Emplacement of the youngest flood lava on Mars: a short, turbulent story', publisher: 'Icarus', url: 'https://pubs.usgs.gov/publication/70034217' },
    { title: 'Turbulent lava flow in Mars’ Athabasca Valles', publisher: 'NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/images/pia12488-turbulent-lava-flow-in-mars-athabasca-valles/' },
    { title: 'The Niagara Falls of Mars', publisher: 'HiRISE, University of Arizona', url: 'https://hirise.lpl.arizona.edu/ESP_050406_1585' },
  ],
}

const pele: Entry = {
  id: 'pelehonuamea',
  title: 'Pelehonuamea',
  subject: 'lava',
  summary: 'The Hawaiian deity of the volcano, her laws, and chants that remember eruptions.',
  text: [
    {
      title: 'The name',
      text: [
        'Hawaiians know the volcano as Pelehonuamea, or Pele. Pualani Kanakaʻole Kanahele, whose family has kept the chants and dances of Pele for generations, took the name apart in a talk in 2013. Pele is magma and lava. Honua is the earth. Mea is a red thing. So in this way of speaking lava does not belong to Pele or come from Pele. It is Pele.',
        'The story of Pele, Kanahele told an audience with many geologists in it, “is not just a cute story for us Hawaiians”. The chants are shortened records of what happened, made by people who watched eruptions for generations and had names for what they saw. Most of what follows comes from that talk.',
      ],
    },
    {
      title: 'Birth and voyage',
      text: [
        'One genealogy has Pele born to Haumea, one of fourteen brothers and sisters, each from a different part of the body. Others come from the chest, the knees or the fingers. Pele comes from the usual place, from the inside out, as lava does. In another genealogy the parents are Kaikahinaliʻi, the tsunami, and Kānehoʻālani, the sun.',
        'The family came by canoe from Kahiki, far to the south. Pele looked for a home from island to island, from the northwest to the southeast, pursued by an older sister, Nāmakaokahaʻi, who is the sea. Each island is older and more worn than the next. [Geologists arrived at the same order](where-magma-comes-from) a good deal later.',
      ],
    },
    {
      title: 'The laws',
      text: [
        'The people who watched the eruptions stated what they had learned as laws, kānāwai. Hoʻokikī is the law of continuous flow. Volcanoes must erupt, since they build the islands and islanders need islands. Kua ʻā is the law of the burning back. Where there is steam or a smell of sulfur the land is hot and lava will come again. Kanahele put it in modern terms. Don’t build a subdivision there, “because the subdivision will be very temporary”. Kai ʻokia, the law of the sea that separates, is about boundaries. Kīhoʻihoʻi is the law of quick restoration. As soon as the ground cools, things grow.',
        'That growth has a name too. Hiʻiaka, the youngest sister, heals the land that Pele has covered. First come lichens, then ferns and ʻōhiʻa trees, and in the end a forest.',
      ],
    },
    {
      title: 'Records',
      text: [
        'Hulihia is the name for a family of chants about upheaval. They go through an eruption step by step, with the glow, the thunder, the flying rocks and the lava. Kūlia chants are their opposite and are sung for healing.',
        'Some can be checked against the ground. In one long story Hiʻiaka is sent to Kauaʻi to fetch Lohiʻau, and Pele promises to spare Hiʻiaka’s forest in Puna meanwhile. It takes too long, and the forest burns. Back at Kīlauea, Pele kills Lohiʻau and throws the body into the crater. Hiʻiaka digs for it, so deep that there are warnings of water coming in. In the 15th century there was an eruption that lasted some 60 years and buried the forests of Puna, and right after it, around 1500, the summit of Kīlauea [fell in](under-the-volcano). In 2006, when geologists had just worked that out, the observatory admitted that it could have been known a hundred years earlier if they had been willing to believe the chants.',
        'In 2024 Bobby Camara, Kanahele and Swanson went a step further. A chant that begins “Kua loloa” gives the places which the great flow passed. They match the map, and so the three suggest calling the flow Kualoloa.',
      ],
    },
    {
      title: 'Visitors',
      text: [
        'The first missionaries were brought to Kīlauea in 1823 by Hawaiian travelers, who told them how to behave there. The visitors dismissed that as superstition and set about stamping it out. In 1824 the chiefess Kapiʻolani renounced Pele at the edge of the crater and ate ʻōhelo berries there without offering any first. It is still held proper to offer them. The berries are among the first plants to grow on new lava.',
      ],
    },
    {
      title: 'Hilo, 1881',
      text: [
        'In November 1880 Mauna Loa opened, and by the following summer the lava was at the edge of Hilo. People turned to Ruth Keʻelikōlani, a descendant of Kamehameha I who had kept many of the old rites and owned more than 1,400 km² of the kingdom. In August 1881 she went to the front of the flow, chanted, and gave Pele red silk handkerchiefs, brandy and a lock of her own hair. She spent the night beside the lava. It stopped. By one account that was at dawn, a yard from where she slept. The National Park Service writes only that it “soon ceased”. In 2026 a hula hālau in Hilo danced for her 200th birthday with red handkerchiefs.',
      ],
    },
    {
      title: 'Words that traveled',
      text: [
        'Geologists all over the world write [pāhoehoe and ʻaʻā](pahoehoe-and-aa), and speak of [Pele’s hair and Pele’s tears](fire-fountains). The haze of an eruption is uahi a Pele, the smoke of Pele. The vent of 2018 that was fissure 8 on the scientists’ list now has a Hawaiian name, Ahuʻailāʻau.',
        'Asked whether people in former times had tried to turn the lava away from their villages, Kanahele said no. “Pele could go wherever Pele wanted to go.” But there are stories of homes that the lava went around, because someone there had shared breadfruit with an old woman nobody knew. [Others have tried walls](turning-lava).',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The lava scenes in the simulator are invented places, and there are no chants in them. To hear those, look for people who know them.',
      ],
    },
  ],
  scenes: ['Caldera'],
  see: ['under-the-volcano', 'pahoehoe-and-aa', 'turning-lava', 'fire-fountains'],
  sources: [
    { title: 'Conversing with Pelehonuamea: a workshop combining 1,000+ years of traditional Hawaiian knowledge with 200 years of scientific thought on Kīlauea volcanism', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/of/2017/1043/ofr20171043.pdf' },
    { title: 'ʻAilāʻau or Kualoloa? Hawaiian chants suggest lava flow name change', publisher: 'Hawaiian Volcano Observatory (Bobby Camara, Pualani Kanakaʻole Kanahele, Donald Swanson)', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-ailaau-or-kualoloa-hawaiian-chants-suggest-lava-flow-name' },
    { title: 'Hawaiian oral tradition describes formation of Kīlauea’s caldera', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-hawaiian-oral-tradition-describes-formation-kilaueas-caldera' },
    { title: 'Princess Luka (Ruth) Keʻelikōlani', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/000/princess-luka-ruth-ke-elikolani.htm' },
    { title: 'Hālau honors 200th birthday of Ruth Keʻelikōlani', publisher: 'University of Hawaiʻi at Hilo', url: 'https://hilo.hawaii.edu/chancellor/stories/2026/03/06/halau-honors-200th-birthday-of-ruth-keelikolani/' },
    { title: 'Shrubs and bushes', publisher: 'National Park Service, Hawaiʻi Volcanoes', url: 'https://www.nps.gov/havo/learn/nature/shrubs-and-bushes.htm' },
    { title: 'Dynamics and evolution of the Kīlauea lower East Rift Zone 2018 fissure 8 lava flow', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/dynamics-and-evolution-kilauea-lower-east-rift-zone-2018-fissure-8-lava-flow-and' },
  ],
}

const dangers: Entry = {
  id: 'near-lava',
  title: 'What kills near lava',
  subject: 'lava',
  summary: 'Seldom the lava itself. Gas in hollows, blasts, steam at the shore, and curiosity.',
  text: [
    {
      title: 'The slow part',
      text: [
        'Volcanoes have killed about 280,000 people since 1500. Avalanches of hot ash and gas, mudflows, tsunamis and falling ash did most of it. Lava did very little, because one can usually walk away from it. [Nyiragongo](lava-rivers) is the exception everybody quotes.',
        'Even there it was often something else. When the lava went through Goma in 2002, most of the 140 to 160 dead counted in one study had choked on carbon dioxide or were caught when a petrol station blew up. Other counts for that eruption run from about 50 to 250.',
      ],
    },
    {
      title: 'Heavy air',
      text: [
        'Magma gives off carbon dioxide, and so does the ground around it, sometimes for years. The gas is half as heavy again as air. It runs downhill and collects in cellars and hollows, where it has no color and no warning smell. Around Goma such places are called mazuku, evil winds. During the eruption of 2002 some of them held 90 percent.',
        'At 10 percent a person passes out within a quarter of an hour. At more than 25 it takes a few breaths. A gas mask is of little use, since there is not enough oxygen left to breathe. In Indonesia in 1979 a cloud from the Dieng Plateau caught some 142 villagers on the path while they were fleeing from an eruption, and then a few who came to fetch them. On [Heimaey](turning-lava) in 1973 the gas killed one person.',
      ],
    },
    {
      title: 'Ground that goes off',
      text: [
        'When lava covers a forest, the plants under it are roasted without air. They give off methane, hydrogen and carbon monoxide, as wood does in a charcoal kiln. The gas creeps through cracks and old tubes. Mixed with air at 5 to 15 percent it explodes, sometimes tens of meters ahead of the lava, and has thrown blocks up to a meter across. Where it leaks out quietly it burns with [a blue flame](strange-lavas).',
      ],
    },
    {
      title: 'The shore',
      text: [
        'Where [lava enters the sea](lava-into-water) the steam is full of hydrochloric acid and splinters of glass. In 2000 two hikers were found dead near such a place on Kīlauea, in an area that had been closed. They had breathed the steam. The new land there can also break off without notice, and then hot rocks fly.',
      ],
    },
    {
      title: 'Those who come to look',
      text: [
        'Sarah Brown and colleagues at Bristol sorted the victims of five centuries by what they were doing there. Most lived near the volcano. But 561 were tourists, and most of those died in small eruptions or none at all, within 5 km of the volcano. 67 were scientists, or people helping them, and more than 70 percent of those died within a kilometer of the summit. That is the price of the numbers in these articles.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The camera in the simulator can go closer to a lava fall than anybody should to a real one. [Kiln Run](scene:Kiln Run) and [Hotline 2400](scene:Hotline 2400) are good for it. None of the things in this article will happen to you there.',
      ],
    },
  ],
  technical: [
    {
      title: 'How close is too close?',
      formula: 'glow',
      text: [
        'Firefighters reckon with pain in seconds when the heat on the skin reaches 3 to 5 kW per square meter. A sunny day gives about 1. Take a long flow front 2 m high. If all of it were at 1,000 °C it would give off 141 kW per square meter, and at 35 m from it one would still get 4. With a crust at 500 °C it gives off only 19, and one can stand 4.5 m away. This is why people can walk up to a slow, crusted [toe](pahoehoe-and-aa) with a hammer, and not to an open channel.',
      ],
    },
    {
      title: 'Why carbon dioxide sinks',
      text: [
        'At the same temperature and pressure equal volumes of gas hold equal numbers of molecules. One of carbon dioxide weighs 44 units and air 29 on average, so the gas is 44 / 29 = 1.52 times as heavy. If it is hot it can rise at first. It has to be above some 170 °C to be lighter than air at 20.',
      ],
    },
  ],
  scenes: ['Kiln Run', 'Hotline 2400'],
  see: ['lava-into-water', 'lava-rivers', 'studying-lava'],
  sources: [
    { title: 'New study analyses volcanic fatalities in more detail than ever before', publisher: 'University of Bristol', url: 'https://www.bristol.ac.uk/news/2017/october/volcanic-fatalities.html' },
    { title: 'An introduction to global volcanic hazard and risk', publisher: 'Cambridge University Press (copy at the University of East Anglia)', url: 'https://ueaeprints.uea.ac.uk/70192/1/Published_Version.pdf' },
    { title: 'Carbon dioxide', publisher: 'International Volcanic Health Hazard Network', url: 'https://www.ivhhn.org/information/information-different-volcanic-gases/carbon-dioxide' },
    { title: 'Molten lava plus vegetation can create hazardous explosions', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-molten-lava-plus-vegetation-can-create-hazardous-explosions' },
    { title: 'Death happens: respect coastal entry hazards and stay alive', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-death-happens-respect-coastal-entry-hazards-and-stay-alive' },
    { title: 'Lava flows destroy everything in their path', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/programs/VHP/lava-flows-destroy-everything-their-path' },
    { title: 'Fire dynamics', publisher: 'National Institute of Standards and Technology', url: 'https://www.nist.gov/el/fire-research-division-73300/firegov-fire-service/fire-dynamics' },
  ],
}

const study: Entry = {
  id: 'studying-lava',
  title: 'How lava is studied',
  subject: 'lava',
  summary: 'A cable over a crater, a hammer and a bucket, and lava poured to order in Syracuse.',
  text: [
    {
      title: 'A cable across the crater',
      text: [
        'In 1911 Frank Perret and E. S. Shepherd wanted to know how hot lava is. In the middle of the lake in Halemaʻumaʻu on Kīlauea was a fountain that had gone off once or twice a minute for years, and people called it Old Faithful. They stretched a cable right across the crater and let an instrument down into the fountain. After several failures one came back with 1,010 °C.',
        'It is a good number and probably a bit low. Probes pushed into vents since then say 1,110 to 1,150.',
      ],
    },
    {
      title: 'The gas that Jaggar did not believe',
      text: [
        'Thomas Jaggar founded the observatory at Kīlauea. In December 1912 Shepherd, H. O. Wood and the guide Alex Lancaster climbed down rope ladders to the crater floor, in masks, to fill glass tubes with gas at a burning vent, while Jaggar saw to the ropes. There was water in the gas. Shepherd concluded that it belonged to the lava as much as the sulfur did. This was one of the first results of the new observatory, and its founder never accepted it. Shepherd was right.',
      ],
    },
    {
      title: 'Hammer and bucket',
      text: [
        'The main tools are still a rock hammer and a bucket of water. The geologist walks up in thick gloves and a balaclava, takes a lump out of a glowing toe and drops it in the water. The sudden cold stops the crystals from growing. What was liquid becomes glass, and the glass can be read later. The more magnesium it has, the hotter it was, so a laboratory can tell the temperature of a lava that has long been cold. Kīlauea came up at 1,159 to 1,165 °C in the spring of 2018 in this way of counting.',
        'The silver suits of the photographs are for the days when that is not enough. Katia Krafft stood in one before a curtain of fire at Krafla in 1984. Katia and Maurice Krafft filmed eruptions from close by, at first mostly the quiet kind, with lava. An explosive one in Japan killed them and 41 others in 1991.',
      ],
    },
    {
      title: 'From a distance',
      text: [
        'Most of it can now be done from farther off. Satellites see the heat of a flow, some of them every quarter of an hour, and from that one can estimate how much lava is coming out. Heat cameras show how fast a new skin cools. In 2018 the speed of the river from fissure 8 was read from more than 200 films taken from the air. The height of a fountain is counted in the pixels of cameras that take a picture every minute.',
      ],
    },
    {
      title: 'Making it at home',
      text: [
        'At Syracuse University in New York State the sculptor Bob Wysocki and the geologist Jeff Karson have been melting old basalt in a furnace since 2010 and pouring it out of doors, in a part of the world that has no volcano of its own. They have done it nearly a thousand times. They change one thing at a time and see what shape the flow takes. In 2015 they poured it on blocks of ice, and it blew thin bubbles of glass just as lava had done on a glacier in Iceland in 2010. School classes and the public can come and watch.',
        'For some questions the kitchen is enough. How crystals grow in lava has been taught with fudge.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator is a model of this kind too. It keeps the weight of lava, 2,650 kg/m³, a stiffness of 18 Pa·s, a fall that quickens with [gravity](control:gravity), a skin that breaks into [plates](control:magmaPlate), and the order of the colors. It leaves out most of the rest. Its lava builds no banks, grows no crystals and never stops. If you want to find something out about lava, take the bucket.',
      ],
    },
  ],
  technical: [
    {
      title: 'Viscosity from a film',
      formula: 'lava-slope',
      text: [
        'If the speed, the depth and the slope of a stream are known, the rule for [flow on a slope](lava-rivers) can be turned round to give the viscosity. A stream 2 m deep, 1,500 kg/m³, on a slope of 2 degrees and running at 2 m/s has 1,500 × 9.81 × 4 × 0.035 / (3 × 2) = 340 Pa·s.',
        'It took a while to find the right rule. The first attempts in Hawaiʻi used one made for rivers, and [it was wrong by a factor of thousands](lava-rivers).',
      ],
    },
    {
      title: 'Why the instruments read low',
      formula: 'glow',
      text: [
        'A thermometer that works from the glow takes the surface for perfectly black. Lava gives off about 95 percent of that. The temperature goes with the fourth root, so 1,168 °C is read as 1,441 × 0.95^¼ = 1,423 K, or 1,150 °C. That is 18 degrees too low, before counting any skin or fume in the way. Hawaiian geologists had a rule of thumb that the readings were 20 to 30 too low.',
      ],
    },
  ],
  scenes: ['Kiln Run', 'The Bell Foundry'],
  see: ['runny-or-stiff', 'lava-cooling', 'measuring', 'near-lava'],
  sources: [
    { title: 'Kīlauea Volcano’s “Old Faithful”, a thing of the past', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/news/volcano-watch-kilauea-volcanos-old-faithful-a-thing-past' },
    { title: 'Jaggar achieves significant science in HVO’s first year', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-jaggar-achieves-significant-science-hvos-first-year-great' },
    { title: 'A century of studying effusive eruptions in Hawaiʻi (Professional Paper 1801, chapter 9)', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/pp/1801/downloads/pp1801_Chap9_Cashman.pdf' },
    { title: 'Taking Kīlauea’s temperature', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-taking-kilaueas-temperature' },
    { title: 'Such great heights: measuring Kīlauea’s lava fountains', publisher: 'Hawaiian Volcano Observatory', url: 'https://www.usgs.gov/observatories/hvo/news/volcano-watch-such-great-heights-measuring-kilaueas-lava-fountains' },
    { title: 'Geologist collecting a sample in balaclava and gloves', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/media/images/geologist-wearing-a-balaclava-and-thick-gloves-guard-against' },
    { title: 'She fell in love with the majesty of volcanoes, and changed how science sees them', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/premium/article/fire-of-love-documentary-volcano-volcanologist-katia-krafft' },
    { title: 'Dynamics and evolution of the Kīlauea lower East Rift Zone 2018 fissure 8 lava flow', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/dynamics-and-evolution-kilauea-lower-east-rift-zone-2018-fissure-8-lava-flow-and' },
    { title: 'The Syracuse University Lava Project', publisher: 'Syracuse University', url: 'https://lavaproject.syr.edu/' },
    { title: 'Homemade lava flows fuse science with art', publisher: 'Eos, American Geophysical Union', url: 'https://eos.org/articles/homemade-lava-flows-fuse-science-with-art-on-video' },
  ],
}

export const lava: readonly Entry[] = [
  magma, viscosity, under, pahoehoe, rivers, lavaFalls, lakes, fountains, intoWater, underIce, dams, cooling, floods, strange, worlds, pele, dangers, turning, study,
]
