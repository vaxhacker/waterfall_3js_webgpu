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
      title: 'Who noticed',
      text: [
        'Louis Hennepin, a priest, saw Niagara in 1678, and the plate in his book shows three falls. The third was small and shot out sideways past a jutting rock. Pehr Kalm, a Swedish botanist, had a letter about the falls printed in 1751. He marked the same spot and wrote that a rock had stood there and turned the water. It was gone. In 73 years the edge had changed, and there were two pictures to prove it.',
        'In 1827 Captain Basil Hall met a man who had lived there for 36 years and had seen the Horseshoe go back forty or fifty yards. Robert Bakewell worked out about a yard a year. Then came Charles Lyell, the most famous geologist of his day, who visited in 1841. He thought a foot a year “a much more probable conjecture” and arrived at 35,000 years for the gorge.',
        'The yard was nearer. The map that settled it was begun in 1841 by James Hall, the state geologist, who had stone markers set so that later surveyors could start from the same points. G. K. Gilbert compared it with a map of 1905 and found 1.5 m a year, give or take 0.3. Over the whole gorge, 11 km in 12,000 years comes to 92 cm a year. That is Bakewell’s yard.',
      ],
    },
    {
      title: 'Hard rock on soft',
      text: [
        'The schoolbook picture comes from Niagara. A thick cap of hard dolostone lies on soft shale. The shale wears back first and leaves the cap hanging over a notch, until the cap breaks and falls. [High Force](high-force) and [Hukou](hukou) work in the same way.',
        'The picture may be wrong about the breaking. Yuichi Hayakawa and Yukinori Matsukura worked out how far the cap at the Horseshoe could hang before its own weight snapped it. For rock with joints in it they got 20 to 44 m, and for weathered rock as little as 14. The notch there is no deeper than about 10. They think the face loses one block after another and hardly ever a great slab. The diagram lets you run it both ways.',
        'Blocks can be large enough. In October 1986 a piece of the cliff about 30 m wide and 20 m high came away at [Kegon](kegon) in Japan, and the lip moved back several meters in one go. Before that the river dropped clear to the bottom. Since then it has struck a ledge halfway down.',
      ],
    },
    {
      title: 'Rock without a cap',
      text: [
        'Plenty of falls stand in rock that is the same from top to bottom. There is nothing soft to undercut, and still they move. Joel Scheingross and Michael Lamb let water and gravel fall on artificial rock in a laboratory. The gravel drilled a [pool](plunge-pool), fast at first and then ever slower as the pool grew deep and filled with stones. A river can climb by drilling one such pit after another, with no overhang at all.',
      ],
    },
    {
      title: 'Fast and slow',
      text: [
        'Andrew Goudie gathered the measured rates in 2020. A few centimeters a year is usual. One fall in the Golan Heights manages 0.7 mm. In Taiwan, steps thrown up by the earthquake of 1999 ran back between 3 and 220 m a year.',
        'One fall has changed pace as well. Shells from the Niagara gorge suggest that it moved very slowly from about 10,500 to 5,500 years ago. In that time the upper Great Lakes drained to the sea by another way and the river was small. Today power stations take much of the water, and the figure is down to about 10 cm a year.',
      ],
    },
    {
      title: 'A painter as a witness',
      text: [
        'In 1476 the ink painter Sesshū drew the Chinda falls on the island of Kyushu. A geographer used a copy of the picture, together with old maps and surveys, to follow the larger fall through 500 years. Up to 1799 it went back less than 70 cm a year. From then until 1952 it made 0.6 to 1.6 m. Over 90,000 years the mean was 36 cm. Nothing in the record of floods explained the change.',
      ],
    },
    {
      title: 'All at once',
      text: [
        'Some falls do most of their moving in a few days. The canyon below [Dettifoss](dettifoss) was cut mainly by three great floods, which drove the falls back as much as 2 km at a time. [Dry Falls](dry-falls) went 32 km in the Ice Age floods.',
        'A few go the other way. Where water lays down [travertine](travertine), the step builds up.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Niagara · Horseshoe Falls](scene:Niagara · Horseshoe Falls) keeps the bend in the crest. In [Under the Overhang](scene:Under the Overhang) the camera stands where soft rock would have been.',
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
        'The ages are radiocarbon years. In calendar years they are older. The distances up to the Whirlpool are 2.8, 4 and 5 km. They were measured on a map for this diagram and are not published figures.',
      ],
    },
    {
      title: 'What a mean can hide',
      text: [
        'Lyell’s foot a year gives 11,000 / 0.305 = 36,000 years, and Gilbert’s 1.5 m gives 7,300. The gorge took about 12,000. Neither rate was wrong by much for its own century. Both were stretched over a time in which the river had been small for thousands of years.',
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
  see: ['niagara', 'plunge-pool', 'knickpoint', 'behind-the-fall', 'high-force', 'dry-falls'],
  sources: [
    { title: 'Stability analysis of waterfall cliff face at Niagara Falls', publisher: 'University of Tsukuba', url: 'https://tsukuba.repo.nii.ac.jp/record/21252/files/EG_116-1.pdf' },
    { title: 'Rate of recession of Niagara Falls, Bulletin 306', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/bul/0306/report.pdf' },
    { title: 'Charles Lyell, Travels in North America, 1841–2 (1845)', publisher: 'Wiley and Putnam (scan at the Internet Archive)', url: 'https://archive.org/details/cihm_36640' },
    { title: 'Waterfalls: Forms, Distribution, Processes and Rates of Recession (Goudie, 2020)', publisher: 'Quaestiones Geographicae', url: 'https://sciendo.com/pdf/10.2478/quageo-2020-0005' },
    { title: 'Postglacial recession of Niagara Falls in relation to the Great Lakes', publisher: 'Quaternary Research', url: 'https://www.cambridge.org/core/journals/quaternary-research/article/postglacial-recession-of-niagara-falls-in-relation-to-the-great-lakes/FC56A16E640A0849212C198B9EAB4286' },
    { title: 'Niagara Falls is Moving', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/niagara-falls-moving' },
    { title: 'Stability Analysis of Cliff Face around Kegon Falls in Nikko', publisher: 'International Journal of Geosciences', url: 'https://www.scirp.org/journal/PaperDownload.aspx?paperID=36028' },
    { title: 'A Mechanistic Model of Waterfall Plunge Pool Erosion into Bedrock', publisher: 'Journal of Geophysical Research: Earth Surface', url: 'https://doi.org/10.1002/2017jf004195' },
    { title: '沈堕滝（雄滝）の後退速度 (recession of Chinda Falls, 2021)', publisher: 'Geographical Review of Japan', url: 'https://www.jstage.jst.go.jp/article/grj/94/2/94_45/_pdf' },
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
      title: 'Giants, chisels, salt water',
      text: [
        'The Giant’s Causeway in Ireland has about 40,000 columns. People there say that Fionn mac Cumhaill laid it to walk over to Scotland and settle a quarrel. The first letter about it reached the Royal Society in London in 1693, from somebody who had not been there himself. A year later the physician Thomas Molyneux insisted that it was no work of people at all, and blamed the name for the confusion.',
        'What nature had made it from was the next question. For most of the 18th century learned opinion held that basalt was laid down in water, like chalk or salt. Then Nicolas Desmarest began in 1763 to map the hills of the Auvergne in France, where nobody had ever recorded an eruption. He found columns everywhere and followed the flows back to old craters. In 1771 he put his map before the Academy in Paris. Basalt is lava, and so there had been volcanoes in the middle of quiet France.',
      ],
    },
    {
      title: 'How hot is a crack?',
      text: [
        'Nobody has watched columns form, since it goes on under meters of glowing crust. In 2018 a group in Liverpool heated rods of basalt from Eyjafjallajökull in Iceland, locked both ends so that they could not shrink, and let them cool. The lava sets at 980 °C. The rods snapped between 890 and 840. So the rock was already solid when it broke, and once it had, water could run through it a great deal more easily.',
      ],
    },
    {
      title: 'Slow cooling, thick columns',
      text: [
        'Quick cracks make thin columns and slow cracks thick ones. Lucas Goehring, L. Mahadevan and Stephen Morris measured columns in Washington, British Columbia and on the island of Staffa, and they grew their own in the laboratory. A thick cake of wet cornstarch splits into columns as it dries. The same rule fits the lava and the starch.',
        'You can do this at home. Stir equal weights of cornstarch and water together, pour the mixture a few centimeters deep into a glass dish and leave it under a hot lamp for up to a week. Break the cake and look at the lower part. The columns are a few millimeters wide.',
        'Deep in a flow, water does much of the cooling. It seeps down the cracks, boils and carries the heat away.',
      ],
    },
    {
      title: 'Columns and waterfalls',
      text: [
        '[Svartifoss](svartifoss) falls in front of a dark curtain of columns, and [Latourell](latourell) drops past a wall of them. The cracks are also the weak places in the rock. At [Dry Falls](dry-falls) the [Ice Age floods](megafloods) pulled out block after block along them.',
        'Such a fall can move upstream without being undercut. The river only has to push the front row of columns over, and behind it stands the next row, as straight as the first. Two geologists tried this in a flume with stacked bricks. That is their explanation for canyons in the basalt of the Northwest that end in a sheer, curved wall. It is a different way to travel from the one at [Niagara](retreat).',
      ],
    },
    {
      title: 'On the set',
      text: [
        'Many scenes in the simulator stand on basalt columns. [Latourell Falls](scene:Latourell Falls) is the nearest to a real place. In [Hailstone](scene:Hailstone) the columns stand like black pillars in a storm. The diagram under this article grows a net of its own and tells you how fast its cracks would have had to go.',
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
      title: 'Tipping one over',
      text: [
        'Take a column 1 m wide and 5 m high at the edge of a fall. It weighs 2,800 × 9.81 × 5 = 137,000 N, and to tip it over its front foot something has to supply 137,000 × 0.5 = 69,000 N m. Now let water stand in the crack behind it. Water y meters deep pushes with a turning moment of 9,810 × y³ / 6. At 3.5 m the two are equal.',
        'So a crack two thirds full is enough, if the column stands free and the pool in front does not hold it up. Real columns are wedged among their neighbors, and that is what keeps the cliff there.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'The speed is taken as steady. Near the top and bottom of a real flow the cracks start fast and slow down, so the columns there grow wider away from the surface that cooled. The diagram draws a tidy net of six-sided cells. Real nets are less regular.',
      ],
    },
  ],
  diagram: 'columns',
  scenes: ['Latourell Falls', 'Hailstone', 'First Snow'],
  see: ['svartifoss', 'latourell', 'megafloods', 'dry-falls', 'palouse', 'retreat'],
  sources: [
    { title: 'Nonequilibrium scale selection mechanism for columnar jointing', publisher: 'Proceedings of the National Academy of Sciences', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2615021/' },
    { title: 'An experimental investigation of the scaling of columnar joints (2006)', publisher: 'arXiv', url: 'https://arxiv.org/abs/cond-mat/0606221' },
    { title: 'Disclosing the temperature of columnar jointing in lavas (2018)', publisher: 'Nature Communications', url: 'https://www.nature.com/articles/s41467-018-03842-4' },
    { title: 'Standing on the boulders of giants', publisher: 'The Royal Society', url: 'https://royalsociety.org/blog/2021/02/standing-on-the-boulders-of-giants' },
    { title: 'Nicolas Desmarest, scientist of the day', publisher: 'Linda Hall Library', url: 'https://www.lindahall.org/about/news/scientist-of-the-day/nicolas-desmarest' },
    { title: 'M. P. Lamb and W. E. Dietrich, The persistence of waterfalls in fractured rock (2009)', publisher: 'GSA Bulletin, copy at Caltech', url: 'https://lamb.caltech.edu/documents/19602/Lamb_Dietrich_GSA_2009.pdf' },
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
        'Glaciers join one another as rivers do. Their surfaces meet at one level, and their floors do not. A thick glacier in the main valley cuts deeper than a thin one coming in from the side. When the ice melts, the floor of the side valley is left high on the wall of the main one. Its stream has to jump.',
        'In 1802 John Playfair of Edinburgh pointed out how well the branches of a river fit together. None of them joins the main valley too high or too low. That would be “infinitely improbable”, he wrote, unless every stream had cut its own valley. It was a fine argument, and the mountains were full of places where it failed. For the next 30 or 40 years the people who did not believe in rivers held those hanging valleys against it.',
      ],
    },
    {
      title: 'The professor and the shepherd',
      text: [
        'In the 1860s Josiah Whitney, the state geologist of California, asked himself how a valley like Yosemite could have such upright walls and so little rubble. His answer was that the bottom had dropped out. It “sank down to an unknown depth”, he wrote, when the support under it was withdrawn.',
        'John Muir had come to the mountains as a shepherd. He found scratches in the granite, and said that ice had filled the valley nearly to the brim. Whitney called it a theory based on entire ignorance and said that one more absurd had never been advanced. Muir went and looked for the evidence, and found the remains of moraines under the trees.',
        'He was right about the ice. But in those years geologists were still fighting over whether a glacier could cut much rock at all. W. J. McGee explained in 1883 how ice makes a hanging valley, and hardly anybody took notice. The idea became common property only when William Morris Davis and Grove Karl Gilbert took it up around 1900.',
      ],
    },
    {
      title: 'Both of them were partly wrong',
      text: [
        'François Matthes mapped Yosemite for the Geological Survey and published in 1930 what he had found. The side valleys hang at three different heights. Only the lowest set, with the last gulch of [Bridalveil Creek](bridalveil), was left behind by the glaciers. The other two are older. The range had been lifted twice, each time the Merced had cut down fast, and the small streams could not keep up. The valley of [Yosemite Creek](yosemite) belongs to the highest set. So by his account that stream was already coming down a steep step before there was any ice. The park still tells it the short way, with glaciers for all of them.',
        'How old all that is stayed an open question. In 2022 a group from Berkeley worked out from helium in the granite when it had come near the surface. Most of the depth is younger than ten million years, and probably younger than five. Rivers began it and glaciers, from about two and a half million years ago, finished it. The rock floor lies as much as 600 m below the meadows, under sediment. If you could dig it out, every fall in the valley would be that much higher.',
      ],
    },
    {
      title: 'Elsewhere with ice',
      text: [
        '[Takakkaw](takakkaw) runs off the end of a U-shaped valley fed by the Daly Glacier. [Rjukanfossen](rjukanfossen) goes over a step that glaciers cut across the valley itself. [Sutherland Falls](sutherland) spills from a bowl that ice scooped out high on a mountain wall. In Norway the sea has come into the main valleys, and a side valley can hang above a fjord. Some of the fjords hang too. The Ulvikfjord hangs above the Osafjord, and the Osafjord above the Hardangerfjord, with both steps under water.',
      ],
    },
    {
      title: 'Hung without ice',
      text: [
        'Other things can cut a stream off short. Ice Age [floods](megafloods) steepened the walls of the Columbia Gorge, and side streams like the one at [Multnomah](multnomah) have fallen off the edge since. The sea did it at [Skógafoss](skogafoss) and [Seljalandsfoss](seljalandsfoss). Both drop from old sea cliffs that now stand kilometers inland.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Yosemite Falls](scene:Yosemite Falls) and [Sutherland Falls](scene:Sutherland Falls) both start from a hanging valley. You see the edge and never the valley behind it, which is also how it is when you stand on the floor and look up.',
      ],
    },
  ],
  technical: [
    {
      title: 'Why the small one hangs',
      text: [
        'Take two glaciers that flow at the same speed, and let the side one bring a tenth of the ice. Then its cross-section is a tenth of the other. If both have the same shape, its depth is √0.1 = 0.32 of the main one. Where the main ice is 600 m deep the side ice is 190, and with their surfaces level the two floors are 410 m apart.',
        'Real glaciers do not all flow at the same speed, and the rock is not everywhere equally hard. The sum shows only that a step of hundreds of meters needs nothing special.',
      ],
    },
    {
      title: 'How high is the step?',
      formula: 'free-fall',
      text: [
        'The height of a hanging fall shows roughly how much deeper the main valley was cut than the side one. At Bridalveil that is at least 189 m, because the main floor is partly filled with sediment. Without air the water would arrive after √(2 × 189 / 9.81) = 6.2 seconds at 61 m/s. When the creek is low, most of it arrives as [spray](spray) instead.',
      ],
    },
  ],
  scenes: ['Yosemite Falls', 'Sutherland Falls'],
  see: ['bridalveil', 'yosemite', 'takakkaw', 'sutherland', 'rjukanfossen', 'knickpoint'],
  sources: [
    { title: 'Geologic History of the Yosemite Valley (Professional Paper 160, F. E. Matthes, 1930), abstract', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/publication/pp160' },
    { title: 'J. Playfair, Illustrations of the Huttonian Theory (1802), excerpt', publisher: 'Today in Science History', url: 'https://todayinsci.com/P/Playfair_John/PlayfairJohn-IllustrationsOfTheHuttonianTheory.htm' },
    { title: 'Valley erosion: how rivers and glaciers were argued over', publisher: 'SHiPS Resource Center', url: 'https://www.shipseducation.net/glaciers/ValleyErosion.htm' },
    { title: 'The scientist and the shepherd', publisher: 'H. W. Brands, A User’s Guide to History', url: 'https://hwbrands.substack.com/p/the-scientist-and-the-shepherd' },
    { title: 'Josiah D. Whitney, scientist of the day', publisher: 'Linda Hall Library', url: 'https://www.lindahall.org/about/news/scientist-of-the-day/josiah-d-whitney/' },
    { title: 'How old is Yosemite Valley? (2022)', publisher: 'University of California, Berkeley', url: 'https://news.berkeley.edu/2022/10/20/how-old-is-yosemite-valley/' },
    { title: 'Early discoverers XXXVI: W. J. McGee on glacial erosion laws', publisher: 'Journal of Glaciology, Cambridge University Press', url: 'https://resolve.cambridge.org/core/product/603BF053C039AAB2AE4203B9146412CE/core-reader' },
    { title: 'Geology, Yosemite National Park', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/learn/nature/geology.htm' },
    { title: 'U-shaped valleys, fjords and hanging valleys', publisher: 'National Park Service', url: 'https://www.nps.gov/articles/ushapedvalleysfjordshangingvalleys.htm' },
    { title: 'Takakkaw Falls', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/takakkaw-falls' },
    { title: 'foss', publisher: 'Store norske leksikon', url: 'https://snl.no/foss' },
    { title: 'The Hardangerfjord: geology and landscape', publisher: 'Fjords.com', url: 'https://www.fjords.com/en/western-norwegian-fjords/fjord-guide/hardangerfjord/hardangerfjord-geology' },
    { title: 'Sutherland Falls, Southland, New Zealand', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Sutherland-Falls-27' },
    { title: 'A Self-Guided Tour of the Geology of the Columbia River Gorge, Open File Report 2004-7', publisher: 'Washington Division of Geology and Earth Resources (copy at Washington State Digital Archives)', url: 'https://digitalarchives.wa.gov/do/3f9f3cf42d5d9798ec01a643a13f9f2c.pdf' },
    { title: 'Stjórnunar- og verndaráætlun Skógafoss', publisher: 'Environment Agency of Iceland', url: 'https://ust.is/library/Skrar/Stj%c3%b3rnunar-%20og%20verndar%c3%a1%c3%a6tlun-Sk%c3%b3gafoss.pdf' },
    { title: 'Seljalandsfoss and Gljúfrabúi', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.katlageopark.com/geosites/mainly-geology/seljalandsfoss-gljufrabui/' },
  ],
}

const travertine: Entry = {
  id: 'travertine',
  title: 'Falls that grow',
  subject: 'rock',
  summary: 'Falls that build themselves out of the stone dissolved in their water.',
  text: [
    {
      title: 'Stone out of water',
      text: [
        'Water with carbon dioxide in it can dissolve limestone. When it comes out into the open the gas escapes, as it does from a bottle with the top off. The water can no longer hold all of its lime, and the rest settles as new stone. The stone is called travertine or tufa.',
        'So these falls do the reverse of all the others. Niagara [wears its edge back](retreat). A travertine fall builds its edge up and forward, and the more water comes down the better it does, until there is too much.',
      ],
    },
    {
      title: 'Pliny’s wood and Davy’s stick',
      text: [
        'The Romans knew that it happened. Pliny wrote that wood thrown into Lake Velinus gets a crust of stone. The lake lay behind the edge where the [Marmore](marmore) now comes down, and that edge is a plate of travertine.',
        'Humphry Davy, the chemist, worked out why. He fell ill in 1826 and went to Italy. He gave a traveler in his last book the explanation that is still used: carbonic acid has dissolved the lime underground, it goes off into the air, and marble is thrown down. The same book tells of a stick that was fixed in a warm lake below Tivoli one May. In the April after the crust on it was several inches thick, and it took a pointed hammer to break it. The top of the crust was light tufa mixed with water weed. Farther down it was solid stone, with holes where the weed had rotted out.',
      ],
    },
    {
      title: 'Why it grows at the edge',
      text: [
        'Splashing lets the gas out fastest, so a small step in the bed gathers stone and becomes a bigger one. Hydrologists followed a creek in Virginia from its spring. Its water was ready to drop stone for a long way and did not. The stone began to form at the crest of a 20 m fall, and it formed fastest at the fall itself.',
        'That fall has had a hard life. Thomas Jefferson described it in 1781 and put it at 200 feet, or 61 m. From 1914 people ground its travertine into fertilizer, and to get at the stone they moved the waterfall. It is 24 m high now.',
      ],
    },
    {
      title: 'Drowned from below',
      text: [
        'At [Plitvice](plitvice) [moss](moss-and-lichen), algae and bacteria help. Crystals stick to the slime that the algae and bacteria make. The moss goes on growing at the top and is stone at the bottom. The barriers there are 6,000 to 7,000 years old, have grown by around a centimeter a year and hold back a stair of lakes.',
        'They do not all grow at one speed. If a barrier downstream is quicker than the next one up, its lake rises until it covers the other fall altogether. On the bottom of the Kozjak, the largest lake, stands a wall that used to have a waterfall about 40 m high. The park says it went under some 400 years ago. Before that there were two lakes.',
      ],
    },
    {
      title: 'A creek that came back',
      text: [
        'Fossil Creek in Arizona was famous for its travertine dams until 1909, when a power company built a dam of its own and led nearly all of the water away. On 18 June 2005 the water was turned back on. Geologists set 252 small magnets into the young dams and measured from outside, by the weakening of the field, how deep they were being buried. The dams rose by more than 2 cm a year on average.',
        'They rose fastest near the springs, where the water was richest, and in the season when algae bloomed. Then floods came and took a good deal of it away again.',
      ],
    },
    {
      title: 'What a flood takes back',
      text: [
        'New stone is weak. In 1910 a flood cut a notch about 9 m deep in the lip of [Havasu Falls](havasu). In 2008 another moved the creek and left a neighboring fall dry. A study in 2021 found signs that at two of the Plitvice lakes the barriers have lately been wearing down.',
      ],
    },
    {
      title: 'Elsewhere',
      text: [
        '[Kuang Si](kuang-si) in Laos pours off a mass of travertine several hundred meters wide. At [Ouzoud](ouzoud) it hangs from the walls. [Marmore](marmore) in Italy leaves crusts on the sides of the fall, though people led the river over that edge.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Plitvice Lakes](scene:Plitvice Lakes) and [Havasu Falls](scene:Havasu Falls) both show falls of this kind. The simulator has the color and the moss. Its rock does not grow, however long you leave it running.',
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
      title: 'Twelve tonnes a day',
      text: [
        'Chemists reckoned from samples of the water that Fossil Creek, when it was let run for a short time, laid down 12 tonnes of stone a day along 6.7 km. The springs give 1,200 liters a second, which is 104 million liters a day. So each liter leaves 12,000,000 / 104,000,000 = 0.12 g behind, hardly enough to see in a spoon. With it go 12 × 0.44 = 5.3 tonnes of carbon dioxide a day.',
      ],
    },
    {
      title: 'Drowning a waterfall',
      text: [
        'Lately the barrier at the end of the Kozjak has been growing by 5.6 mm a year. To drown 40 m at that rate takes 40,000 / 5.6 = 7,100 years, which is about the age of the barriers. In 400 years it makes only 2.2 m. If the growth was steady, the fall in the lake got shorter through all of its life, and what disappeared 400 years ago was the last of it.',
      ],
    },
    {
      title: 'How plants help, and do not',
      text: [
        'Plants in the water take up carbon dioxide, which should help the stone along. In the Virginia creek the tumbling water let out so much more that the plants made no real difference. At Fossil Creek it was the other way about. There the growth went with the algae better than with the speed of the water. The two creeks may simply differ.',
      ],
    },
  ],
  scenes: ['Plitvice Lakes', 'Havasu Falls'],
  see: ['plitvice', 'havasu', 'kuang-si', 'ouzoud', 'marmore', 'moss-and-lichen', 'white-water'],
  sources: [
    { title: 'The chemical evolution of a travertine-depositing stream', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/publications/chemical-evolution-a-travertine-depositing-stream-geochemical-processes-and-mass' },
    { title: 'B. M. Fuller and others, Regrowth of travertine step-pool morphology after dam decommissioning, Fossil Creek, Arizona', publisher: 'Geomorphology, copy at Northern Arizona University', url: 'https://ecoss.nau.edu/wp-content/uploads/2016/04/Fuller-et-al-2011-Geomorphology.pdf' },
    { title: 'The Natural History of Pliny, book 2 (Bostock and Riley)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/cache/epub/57493/pg57493.txt' },
    { title: 'Humphry Davy, Consolations in Travel (1830)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/cache/epub/17882/pg17882.txt' },
    { title: 'Falling Spring Falls', publisher: 'Virginia Department of Conservation and Recreation', url: 'https://dcr.virginia.gov/state-parks/falling-springs-falls' },
    { title: 'How tufa is formed', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/en/natural-and-cultural-heritage/natural-heritage/tufa/how-tufa-is-formed/' },
    { title: 'Age and growth of the tufa barriers', publisher: 'Plitvice Lakes National Park', url: 'https://np-plitvicka-jezera.hr/en/natural-and-cultural-heritage/natural-heritage/tufa/age-and-growth-of-the-tufa-barriers/' },
    { title: 'Hydrological System of the Plitvice Lakes: Trends and Changes in Water Levels, Inflows, and Losses (Radišić et al., 2021)', publisher: 'Hydrology (MDPI); University of Rijeka and Plitvice Lakes National Park authors', url: 'https://www.mdpi.com/2306-5338/8/4/174' },
    { title: 'Travels in Geology: Havasu Canyon: Land of blue-green water', publisher: 'EARTH Magazine (American Geosciences Institute)', url: 'https://www.earthmagazine.org/article/travels-geology-havasu-canyon-land-blue-green-water/' },
    { title: 'When the Blue-Green Waters Turn Red: Historical Flooding in Havasu Creek, Arizona (WRIR 96-4059)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/wri/1996/wri96-4059/pdf/WRIR96-4059.pdf' },
    { title: 'Inventory and Enhancement of Geological Heritage in the Ouzoud Syncline (M\'Goun UNESCO Geopark, Central High Atlas, Morocco)', publisher: 'MDPI Proceedings', url: 'https://www.mdpi.com/2504-3900/87/1/12' },
    { title: 'Distribution and Character of Karst in the Lao PDR (Acta Carsologica 38/1, 2009)', publisher: 'Acta Carsologica (Kevin Kiernan)', url: 'https://ojs.zrc-sazu.si/carsologica/article/download/137/127/266' },
    { title: 'MARMORE, Cascata delle - Enciclopedia Italiana (1934)', publisher: 'Treccani', url: 'https://www.treccani.it/enciclopedia/cascata-delle-marmore_(Enciclopedia-Italiana)/' },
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
        'A frozen fall is seldom one block. It begins as hundreds of icicles that grow side by side until they touch. In Québec a group of researchers scanned a 45 m fall with a laser through the winter of 2010 to 2011. In the first weeks the air did the work, blowing around the falling drops, and the colder it was the faster the ice grew. Then the ice closed over the whole face. From then on the water ran behind its own wall, out of reach of the wind, and the wall grew ever more slowly.',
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
        'In late March 1848 wind and ice from Lake Erie jammed the head of the [Niagara River](niagara). For about 30 hours almost no water went over the falls. Cold did not freeze the river there. Ice blocked it.',
        'The mills stopped, and the churches filled with people who took it for the end of the world. Thomas Clark Street, who sat in parliament for the county, walked out along the dry lip on the Canadian side, almost a third of the way to Goat Island. The captain of the Maid of the Mist offered a reward to anyone who would go down and clear the rocks out of his boat’s way, and all day on the 31st there was blasting. At Chippawa villagers found muskets, bayonets and swords in the bed of the river. They were probably left from the battle of Lundy’s Lane, 34 years before.',
        'That night the wind turned and the river came back. The Reverend Thomas Brock Fuller collected signed statements from people who had seen it, because he expected that nobody would believe them later.',
      ],
    },
    {
      title: 'Climbers and thermometers',
      text: [
        'You would think that the colder it is, the safer the ice. Three climbing falls in the Alps say otherwise. Glaciologists and mountain guides froze pressure sensors into them and pointed cameras at them for two winters. One free-standing pillar collapsed after the air had gone from 1 °C to −13 within 24 hours. Ice shrinks when it is chilled, and a pillar that is fast at both ends cannot shrink. It cracks across.',
        'Will Gadd climbed the frozen edge of the great fall at Niagara on 26 January 2015, beside water that was not frozen at all. In Ouray, Colorado, climbers found their falls below an old pipeline that leaked. In 1994 the gorge became a park. It pays an ice farmer, whose crop is frozen waterfalls.',
      ],
    },
    {
      title: 'Ice as a tool',
      text: [
        'Water swells when it freezes. In the Columbia Gorge the splash of a fall soaks into cracks in the rock, freezes and prizes pieces loose. That is how falls such as [Multnomah](multnomah) come to stand at the back of a rounded hollow.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Ice Cathedral](scene:Ice Cathedral) is frozen from the start. In [The River Stops](scene:The River Stops) the ice grows as you watch. Try the [air temperature](control:airTemp) and the [time lapse](control:iceGrowth). [Icicle](app:icicle) is an app about a single one.',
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
        'The fall in Québec is a small one, about 14 liters a second in winter. In the 124 days from 26 November to 30 March some 150,000 m³ came down it, and the ice at the end measured 231 m³, or 212 tonnes. Even there only about one part in 700 had stayed on the wall.',
      ],
    },
    {
      title: 'What snaps a pillar',
      text: [
        'A pillar 15 m high that hangs from its top pulls on the ice there with about 45 kPa, and a climber adds next to nothing. Ice can take around 1,000. Weight is not what breaks it. If the ends are held, a chill of 10 °C could put it under some 5,000 kPa. That figure supposes the cold goes through it at once, which it never does. It is still clear which of the two to be afraid of.',
      ],
    },
  ],
  scenes: ['Ice Cathedral', 'The River Stops', 'Under the Ice Shelf'],
  see: ['montmorency', 'yosemite', 'helmcken', 'niagara', 'kegon', 'warming-climate'],
  sources: [
    { title: 'Ice cascade growth and decay: a thermodynamic approach (2013)', publisher: 'Journal of Glaciology, Cambridge University Press', url: 'https://www.cambridge.org/core/product/271F447D2A799666FAE9A272ECC3D58F/core-reader' },
    { title: 'Waterfall ice: mechanical stability of vertical structures (2011)', publisher: 'Journal of Glaciology, Cambridge University Press', url: 'https://resolve.cambridge.org/core/product/BA97B8E2B265C97A5EE9531506CE4F58/core-reader' },
    { title: 'Throwback Thursday: the day Niagara Falls ran dry', publisher: 'Canadian Geographic', url: 'https://canadiangeographic.ca/article/throwback-thursday-day-niagara-falls-ran-dry' },
    { title: 'Will Gadd ice climbs the first ascent of Niagara', publisher: 'The Spokesman-Review', url: 'https://www.spokesman.com/stories/2015/feb/05/will-gadd-ice-climbs-the-first-ascent-of-niagara' },
    { title: 'The history of the Ouray Ice Park', publisher: 'Ouray Ice Park', url: 'https://ourayicepark.com/history' },
    { title: 'Impacts of hydro-climatically varying years on ice growth and decay in a subarctic river', publisher: 'Water', url: 'https://www.mdpi.com/2073-4441/11/10/2058' },
    { title: 'Specific heat and heat of fusion of ice', publisher: 'National Bureau of Standards', url: 'https://nvlpubs.nist.gov/nistpubs/bulletin/12/nbsbulletinv12n1p49_A2b.pdf' },
    { title: 'Chute Montmorency', publisher: 'The Canadian Encyclopedia', url: 'https://thecanadianencyclopedia.ca/en/article/chute-montmorency' },
    { title: 'Lower Yosemite Fall Viewing Area', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/yosemite-falls.htm' },
    { title: 'Frazil Ice', publisher: 'US National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/frazilice.htm' },
    { title: 'Helmcken Falls in its Winter Majesty', publisher: 'Wells Gray (local tourism organisation, wellsgray.ca)', url: 'https://wellsgray.ca/things-to-do/ski-snow-ice/winter-waterfalls/' },
    { title: 'Climbing Spray Ice Helmcken Falls', publisher: 'Will Gadd (climber\'s own site)', url: 'https://willgadd.com/climbing-spray-ice-helmcken-falls/' },
    { title: 'Kegon no taki Falls', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/H30-00337.html' },
    { title: 'GLYNN: Ice bridge tragedy claimed 3 lives in 1912', publisher: 'Niagara Gazette', url: 'https://www.niagara-gazette.com/news/local_news/glynn-ice-bridge-tragedy-claimed-lives-in/article_e217c71b-8cc4-580f-a377-646b64eccab9.html' },
    { title: 'History of Niagara Falls', publisher: 'City of Niagara Falls, Ontario', url: 'https://niagarafalls.ca/recreation-culture-and-community/history-and-heritage/history-of-niagara-falls/' },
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
        'Two things make room. The water leaves the lip with some speed and lands a little way out. And the rock behind may be hollowed, because soft beds under a hard lip wear back first. At [Seljalandsfoss](seljalandsfoss) a layer of lava makes the lip, and the cliff below it is undercut. At [Latourell](latourell) the rock is cut back into a deep recess, and the water drops clear of it.',
      ],
    },
    {
      title: 'What it is like',
      text: [
        'Captain Basil Hall of the Royal Navy went behind the Horseshoe at [Niagara](niagara) three times in July 1827. The second time he took a barometer. People had told him that it was hard to breathe in there, and they disagreed about the reason. Some said that the falling water left too little air, others that it pressed in too much.',
        'He found a green light and a wind that blew first one way and then the other and threw the water about in spirals, up to the roof 30 m overhead. The mercury stood within a millimeter of where it stood outside. The trouble, he wrote, was “too much water; not too much air”. Nobody could breathe in comfort with half a dozen fire engines playing in his face.',
        'John Tyndall, the physicist, went in under the same fall from the other side in 1872, with a guide named Thomas Conroy. A side stream knocked Tyndall over on the way. The noise at the foot was like whips cracking without end, he said, with a deep roar under it. But if you stood in the lee of a big man and looked straight up, you could see the green edge of the river bending over.',
      ],
    },
    {
      title: 'The falls seen from behind',
      text: [
        'Near Nikkō in Japan is a fall whose name says what to do. Urami means to see from behind. The poet Bashō climbed up to it in 1689 and wrote that he had been shut in for a while at the waterfall, as summer began. Monks shut themselves in with their books at just that season. A storm in September 1902 brought down the rock above the fall, and the path has been closed since. The name has stayed. The word can also mean a grudge.',
      ],
    },
    {
      title: 'Places you can walk',
      text: [
        'The path at Seljalandsfoss goes in on one side and comes out on the other. At [Huangguoshu](huangguoshu) in China a cave 134 m long runs behind the fall, with openings that look out through the water. The river did not dig that one. Dripping water full of lime built curtains of [stone](travertine) out in front of the cliff, and the cave is what was left between.',
        'The roof is the danger. In September 2017 rocks of 100 kg or more came down beside the path at Seljalandsfoss, and in winter it may be closed because of ice.',
      ],
    },
    {
      title: 'The Cave of the Winds',
      text: [
        'On 15 July 1834 George Sims and Berry White got in behind the Bridal Veil, the smallest of the falls at Niagara, and named the place Aeolus’s Cave, after the Greek keeper of the winds. As the Cave of the Winds it was 40 m high and 30 m wide, and by 1879 people paid a dollar to go through. In September 1920 part of the ceiling fell and killed three visitors.',
        'More rock came down in 1954, and the rest was blown up as too dangerous. The attraction is still open and still has the name. You now walk on wooden decks in front of the fall. There is no cave.',
      ],
    },
    {
      title: 'The seat at Tis Issat',
      text: [
        'Jerónimo Lobo, a Jesuit in Ethiopia in the 1620s, wrote that he had sat under the arch of the [Blue Nile Falls](blue-nile) and looked out through the water at rainbows. James Bruce went there in 1770, found a deep pool right up to the rock, and called the story “a downright falsehood”. Bruce saw the river swollen with rain. How much water Lobo met is not known.',
      ],
    },
    {
      title: 'Who lives there',
      text: [
        'For [swifts](birds-behind-falls) the room behind the water is a nursery. Rick Hill, a Tuscarora elder, tells a story that he had from the Seneca chief Corbett Sundown, in which the Thunder Beings live behind Niagara and save a young woman who has gone over in her canoe.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator has rooms of its own to look into. Try [Under the Overhang](scene:Under the Overhang), where you stand inside and look out, or [In the White Room](scene:In the White Room). Turn up the [wind](control:wind) and see where the water goes.',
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
    {
      title: 'Hall’s barometer',
      text: [
        'The mercury behind the Horseshoe shook by about 0.04 inches, or 1 mm. That is a pressure of 135 pascals, a little over one part in a thousand of the air outside. You go through as much when you walk down three or four floors, which is 135 / (1.2 × 9.81) = 11 m of air. The air behind the fall was neither thin nor squeezed. It was only wet.',
      ],
    },
  ],
  scenes: ['Seljalandsfoss', 'Under the Overhang', 'In the White Room'],
  see: ['birds-behind-falls', 'seljalandsfoss', 'latourell', 'huangguoshu', 'blue-nile', 'retreat'],
  sources: [
    { title: 'Basil Hall, Travels in North America, volume 1 (1829)', publisher: 'Internet Archive', url: 'https://archive.org/details/travelsinnortham01hall' },
    { title: 'John Tyndall, Fragments of Science, volume 1 (1879)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/ebooks/24527' },
    { title: 'Unmapped: Niagara Falls history (with Rick Hill)', publisher: 'CBC Radio', url: 'https://www.cbc.ca/radio/unreserved/unmapped-niagara-falls-history-1.7175230' },
    { title: 'Urami Falls', publisher: 'Tochigi travel guide, MyTabi', url: 'https://tochigi-en.mytabi.net/uramitaki-waterfall.php' },
    { title: 'Notes on Bashō’s Oku no Hosomichi', publisher: 'Terebess Asia Online', url: 'https://terebess.hu/english/haiku/notes.html' },
    { title: 'Cave of the Winds', publisher: 'Showcaves.com', url: 'https://showcaves.com/english/usa/showcaves/CaveOfTheWinds.html' },
    { title: 'Cave of the Winds', publisher: 'Niagara Frontier', url: 'https://niagarafrontier.com/winds.html' },
    { title: '黄果树瀑布 (the cave of lime curtains, 2023)', publisher: 'China Daily', url: 'https://cn.chinadaily.com.cn/a/202304/03/WS642a7d47a3102ada8b236939.html' },
    { title: 'Hydraulics: flow measurement by free overfall', publisher: 'NPTEL, Indian Institute of Technology Madras', url: 'https://archive.nptel.ac.in/content/storage2/courses/105106114/pdfs/Unit10/10_2.pdf' },
    { title: 'Seljalandsfoss and Gljúfrabúi', publisher: 'Katla UNESCO Global Geopark', url: 'https://www.katlageopark.com/geosites/mainly-geology/seljalandsfoss-gljufrabui/' },
    { title: 'Your Guide to Iceland\'s Waterfalls', publisher: 'Visit Iceland', url: 'https://www.visiticeland.com/article/iceland-waterfalls/' },
    { title: 'Gönguleiðin á bak við Seljalandsfoss lokuð vegna grjóthruns', publisher: 'DFS.is (Dagskráin, South Iceland newspaper)', url: 'https://www.dfs.is/frettir/gonguleidin-a-bak-vid-seljalandsfoss-lokud-vegna-grjothruns/' },
    { title: 'Latourell Falls, Multnomah County, Oregon', publisher: 'Northwest Waterfall Survey', url: 'https://www.waterfallsnorthwest.com/waterfall/Latourell-Falls-4061' },
    { title: 'National Historic Landmark nomination: Columbia River Highway', publisher: 'National Park Service', url: 'https://npgallery.nps.gov/GetAsset/51ba64ac-e576-44cf-b3a4-11ce51588267' },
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
        'A knickpoint is any place where the bed of a river suddenly steepens. A waterfall is the sharpest kind. One can form when the level a river runs down to drops, because the sea falls or the land shifts along a fault.',
        'The step then travels up the river. Downstream of it the river has settled to its new level. Upstream nothing has changed yet. The hills on either side feel it only once the step has gone by. If you stand at such a fall you have the present on one side and the past on the other.',
      ],
    },
    {
      title: '236 waterfalls from one cause',
      text: [
        'On the North Island of New Zealand the Waipaoa began to cut down about 18,000 years ago, when the climate changed. It went 50 to 100 m deeper. Every stream that ran into it was left with a step at its mouth, and the steps set off uphill.',
        'Benjamin Crosby and Kelin Whipple went to look for them and counted 236. They are strung through the branches like people who have been walking since the same morning. In the big streams they have got far. Seven in ten are up in the smallest valleys, where less than a square kilometer drains to them. There a brook has too little water to push on, and some may have stopped for good.',
      ],
    },
    {
      title: 'The canyon under Cairo',
      text: [
        'The greatest case is out of sight. Nearly six million years ago the Mediterranean was cut off from the Atlantic, and its level fell. The rivers around it found their mouths hanging in the air. The Nile cut its way down and back into Africa. When the ocean [came in again](megafloods), the canyon filled with sea and then with mud. Its floor lies about 1,500 m below the streets of Cairo and 3,000 m below the coast.',
        'How far inland it got is disputed. In a buried channel near Aswan, 1,000 km farther south, there were the shells of tiny crustaceans that seemed to show the sea had once reached that place. On a second look they may only have been washed out of older rock. A study of 2022 also doubts the size of the drop. It makes it 600 m and not two kilometers or more.',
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
        'In 2019 Joel Scheingross and his colleagues went further and changed nothing at all. They tilted a flume more than 7 m long, lined it with hard foam and let water and gravel run down at a constant rate. The bed wore into humps and hollows. Then one hollow caught gravel, which protected its floor, and the next one below went on getting deeper. After about two hours the slope between them was so steep that the water left the bed and fell. No earthquake, no glacier and no hard layer had been needed.',
        'That is awkward. Geologists read waterfalls as the marks of something that happened. Some of them may be marks of nothing. The authors suspect the small falls on Bridalveil Creek, above [the famous one](bridalveil).',
      ],
    },
    {
      title: 'How to tell whether it moves',
      text: [
        'Some steps stay put. They sit on a hard band, on a fault or on boulders that a side stream keeps bringing. The rapids of the Colorado in the Grand Canyon are of that sort.',
        'A step that has traveled leaves tracks. Look downstream for old riverbeds, now dry terraces, that run level with the lip. Look at the side streams. If each of them has a fall of about the same height, something has gone by. [Niagara](retreat) is a traveler. [How long a fall lives](how-long-a-fall-lives) follows some others to the end.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Gullfoss](scene:Gullfoss) and [Dettifoss](scene:Dettifoss) both stand at the head of a canyon that they made. In the diagram of [retreat](retreat) you can send a step upstream yourself.',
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
      title: 'Why the steps pile up in small valleys',
      text: [
        'Take m = 0.5 and let a step go 1 m a year where 100 km² drain to it. At 1 km² it does √(1 / 100) = 0.1 m a year. At a tenth of a square kilometer it does 3 cm, and needs 30,000 years for the last kilometer. Steps that started together will bunch in the headwaters.',
        'Crosby and Whipple tried this rule on their 236. They also tried another, by which a step simply stops where the stream gets too small to cut. Both put about seven in ten of the falls where they are. The map alone cannot say which one is right.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'All these experiments used even, artificial material with no joints in it. Most of the falls in this book break along joints or lie on layers of different strength.',
      ],
    },
  ],
  scenes: ['Gullfoss', 'Dettifoss'],
  see: ['retreat', 'how-long-a-fall-lives', 'hanging-valley', 'megafloods', 'dettifoss', 'gullfoss', 'plunge-pool'],
  sources: [
    { title: 'B. T. Crosby and K. X. Whipple, The role of knickpoints in the Waipaoa River (2004)', publisher: 'Geological Society of America', url: 'https://gsa.confex.com/gsa/2004AM/webprogram/Paper80106.html' },
    { title: 'River knickpoints: distinguishing between mobile and fixed steps', publisher: 'Carleton College', url: 'https://serc.carleton.edu/vignettes/collection/25558.html' },
    { title: 'Limited Mediterranean sea-level drop during the Messinian salinity crisis inferred from the buried Nile canyon (2022)', publisher: 'Communications Earth & Environment', url: 'https://www.nature.com/articles/s43247-022-00540-4' },
    { title: 'Some waterfalls may be self-made', publisher: 'Eos, American Geophysical Union', url: 'https://eos.org/articles/some-waterfalls-may-be-self-made' },
    { title: 'Self-formed bedrock waterfalls (Nature, 2019)', publisher: 'Copy at Oregon State University', url: 'https://wpg.forestry.oregonstate.edu/sites/default/files/seminars/scheingross_etal_2019_self-formed_waterfalls.pdf' },
    { title: 'River self-organisation inhibits discharge control on waterfall migration', publisher: 'Scientific Reports', url: 'https://www.nature.com/articles/s41598-018-20767-6' },
    { title: 'Experimental migration of knickpoints', publisher: 'Earth Surface Dynamics', url: 'https://esurf.copernicus.org/articles/4/11/2016/' },
    { title: 'Deglaciation and formation of a knickpoint: Niagara Falls', publisher: 'Carleton College', url: 'https://serc.carleton.edu/vignettes/collection/25474.html' },
  ],
}

const megafloods: Entry = {
  id: 'megafloods',
  title: 'Megafloods and the greatest falls',
  subject: 'rock',
  summary: 'The largest falls there ever were lasted for days, and one man was laughed at for saying so.',
  text: [
    {
      title: 'A map in Seattle',
      text: [
        'In 1909 a high school teacher of science looked at a new map of eastern Washington and saw a waterfall on it. It was bigger than Niagara, and no river led to it. He asked the geologists at the university. They had no answer. The teacher, Harley Bretz, went off to become a geologist himself, and came back in 1922 under the name of J Harlen Bretz.',
        'What he found covers 30,000 km². There are canyons that nothing flows through, holes drilled into basalt, bars of gravel tens of meters high, and hundreds of dry cliffs with a plunge pool at the foot. In 1923 he wrote that only one thing could have done it: a flood across the whole country, over in days.',
      ],
    },
    {
      title: 'Forty years of no',
      text: [
        'Geology had spent a century getting rid of sudden catastrophes. In 1927 Bretz was invited to Washington, D.C., to explain himself in front of the leading men of the field, none of whom had been there. They called the idea preposterous and incompetent. His weak point was a fair question: where did the water come from?',
        'Joseph Pardee of the Geological Survey could have told them. He had known since 1910 of the shorelines of a huge ice age lake above Missoula in Montana. In the early 1940s he described ripple marks on its floor. They look like the ripples on a beach and are 10 to 15 m high. The lake had held 2,500 km³ behind a dam of ice, and the ice had failed.',
        'The last doubters gave up in the 1970s, when satellites showed the channels in one picture. In 1979, two years before his death, Bretz was given the Penrose Medal of the Geological Society of America.',
      ],
    },
    {
      title: 'A waterfall that hardly showed',
      text: [
        'The greatest cliff on that map is [Dry Falls](dry-falls), 120 m high. At the height of a flood you would have seen no waterfall there. The water stood so deep on both sides that the drop was a dent in the surface. Only as it sank did a fall appear, twice as high as Niagara and five times as wide.',
        'The work was done from below, by plucking. [Basalt](basalt-columns) comes ready cut, and fast water tips the columns out one by one. The falls walked 30 km upstream like that and stopped where the last flood left them. There were dozens of floods, perhaps more than a hundred. The [Palouse River](palouse) still uses one of the cliffs.',
      ],
    },
    {
      title: 'How big, then?',
      text: [
        'The largest flood is put at about 20 million m³ of water a second near the broken dam, and at 10 million or so where it squeezed through the Columbia Gorge. The first figure is 3,500 Niagaras, before the power stations took their share.',
        'Such figures assume that the canyons were full to the brim, and that is where the argument has moved to. In 2016 Isaac Larsen and Michael Lamb worked out what it takes to pluck blocks in Moses Coulee and got floods five to ten times smaller, less than 76 m deep, many of them, one after the other. A canyon full of water needs a bigger flood each time it has become deeper. Bretz was right about the floods. He may have been a little generous with the water.',
      ],
    },
    {
      title: 'The fall into an empty sea',
      text: [
        'Six million years ago the Mediterranean was cut off from the Atlantic and largely dried up, leaving vast beds of salt. Then, 5.33 million years ago, the ocean broke in at Gibraltar. In 2009 Daniel García-Castellanos and colleagues argued that a trickle had cut its own channel deeper until it ran at 100 million m³/s, and that nine tenths of the sea came in within two years. The level would have risen by up to 10 m a day.',
        'The water filled the western basin first and then spilled over a sill near Sicily. There, in 2018, Aaron Micallef’s group found a canyon in the sea floor and a mass of debris below it. If they are right the flood went down the Malta Escarpment in a fall 1,500 m high. That would be the greatest waterfall we have any trace of. In 2025 the same people described 300 ridges on land in Sicily, all combed in one direction.',
        'Not everybody is convinced. One geochemist told Eos in 2020 that the field was drifting toward a sea that never dried up completely. García-Castellanos agreed that each piece of evidence could be read another way.',
      ],
    },
    {
      title: 'How Britain became an island',
      text: [
        'Until about 450,000 years ago a ridge of chalk ran from Dover to Calais. Behind it, where the North Sea is, an ice sheet had dammed a lake. Surveys for the Channel Tunnel in the 1960s and 1970s turned up something odd: seven deep pits in the rock of the sea floor, filled with gravel and sand. In 2017 Sanjeev Gupta and his colleagues concluded that they are plunge pools. The lake had come over the ridge in a row of waterfalls 7 km long, and drilled up to 90 m into the bedrock. A second flood, much later, finished the job.',
      ],
    },
    {
      title: 'It still happens',
      text: [
        'Volcanoes under glaciers do the same on a smaller scale. The canyon below [Dettifoss](dettifoss) in Iceland was cut mostly in three bouts, about 9,000, 5,000 and 2,000 years ago. [Shoshone Falls](shoshone) in Idaho was reshaped when a lake in Utah ran over, about 18,000 years ago.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[The Lost Spillway](scene:Grand Canyon · The Lost Spillway) is a fall of this family. No real one stood there. In [Flood Stage](scene:Flood Stage) and with [the flow](control:flow) at its limit you can see how a drop begins to drown. [Flood Memory](app:flood) keeps a flood going round after round, which is more or less what the ice did.',
      ],
    },
  ],
  technical: [
    {
      title: 'Two checks',
      text: [
        'A lake of 2,500 km³ that empties at a steady 20 million m³/s is gone in 35 hours. The peak did not last, so the two or three days in the books are sensible.',
        'For the Mediterranean, 100 million m³/s is 8,640 km³ a day. To raise the water by 10 m a day the surface has to be 864,000 km² or less. A sea that had shrunk far below its present shores could have been that small, and as it filled and spread the rise had to slow down.',
      ],
    },
    {
      title: 'Brim or threshold',
      text: [
        'The older method takes the high-water marks on the rim and the canyon of today and asks what flow fills it. The newer one starts from the block. A column slides or topples when the drag of the water, τ = ρ × g × depth × slope, passes a limit set by its size and joints. If the canyon was cut by many floods, the highest marks belong to an early one that ran over ground which is no longer there.',
      ],
    },
  ],
  diagram: 'retreat',
  scenes: ['Grand Canyon · The Lost Spillway', 'Flood Stage', 'Dettifoss'],
  see: ['dry-falls', 'palouse', 'dettifoss', 'shoshone', 'retreat', 'plunge-pool'],
  sources: [
    { title: 'How did the Channeled Scablands form?', publisher: 'U.S. Fish and Wildlife Service', url: 'https://www.fws.gov/story/how-did-channeled-scablands-form' },
    { title: 'The Missoula and Bonneville floods: a review (2020)', publisher: 'U.S. Geological Survey, Earth-Science Reviews', url: 'https://pubs.usgs.gov/publication/70217223' },
    { title: 'Number and size of last-glacial Missoula floods in the Columbia River valley (2003)', publisher: 'Geological Society of America Bulletin, USGS record', url: 'https://pubs.usgs.gov/publication/70026024' },
    { title: 'Ice Age Floods in Washington', publisher: 'HistoryLink.org', url: 'https://historylink.org/File/8449' },
    { title: 'Small floods can carve big canyons', publisher: 'EARTH Magazine, American Geosciences Institute', url: 'https://www.earthmagazine.org/article/small-floods-can-carve-big-canyons/' },
    { title: 'Catastrophic flood of the Mediterranean after the Messinian salinity crisis (2009)', publisher: 'Nature', url: 'https://doi.org/10.1038/nature08555' },
    { title: 'A Megaflood-Powered Mile-High Waterfall Refilled the Mediterranean (2018)', publisher: 'Scientific American', url: 'https://www.scientificamerican.com/article/a-megaflood-powered-mile-high-waterfall-refilled-the-mediterranean-video/' },
    { title: 'New evidence suggests megaflood refilled the Mediterranean Sea (2025)', publisher: 'University of Southampton', url: 'https://www.southampton.ac.uk/news/2025/01/new-evidence-suggests-megaflood-refilled-the-mediterranean-sea-five-million-years-ago.page' },
    { title: 'Sediments may support the Mediterranean megaflood hypothesis', publisher: 'Eos, American Geophysical Union', url: 'https://eos.org/articles/sediments-may-support-the-mediterranean-megaflood-hypothesis' },
    { title: 'Two-stage opening of the Dover Strait and the origin of island Britain (2017)', publisher: 'Nature Communications', url: 'https://www.nature.com/articles/ncomms15101' },
    { title: 'Erosion during extreme flood events dominates Holocene canyon evolution in northeast Iceland (2015)', publisher: 'PNAS', url: 'https://doi.org/10.1073/pnas.1415443112' },
  ],
}

const outOfSight: Entry = {
  id: 'falls-out-of-sight',
  title: 'Waterfalls out of sight',
  subject: 'rock',
  summary: 'In caves, through ice sheets and on the sea floor, where nobody stands at the rail.',
  text: [
    {
      title: 'By telephone into the cascade',
      text: [
        'On 1 August 1895 Édouard-Alfred Martel sat on a wooden bar at the edge of a hole in a Yorkshire moor with a telephone, some candles and a flask of rum. A stream called Fell Beck drops into the hole, which is named Gaping Gill. He had come from France to be the first at the bottom. His wife was at the other end of the line, because nobody else there knew how to work a telephone.',
        'A trench had led most of the beck away. What was left came down on his head, and twice the men above stopped the rope while he hung in the middle of it. At 70 m the walls vanished. He hung from the ceiling of a hall and saw daylight on a floor of sand and pebbles, 25 m further down.',
        'It is about 98 m from the moor to that floor, and the beck falls it in one jump. It is often called the highest unbroken waterfall in Britain. Hardly anyone would guess it from above.',
      ],
    },
    {
      title: 'Why caves have so many',
      text: [
        'Limestone dissolves. Rain that seeps along a crack widens it into a shaft, and a stream on the surface sooner or later finds the shaft. Inside the mountain the water drops wherever a vertical crack takes over from a level bed, so a deep cave is a staircase. Nothing has to be hard or soft for that, which is what a fall in the open [usually needs](retreat).',
        'The falls of [Trümmelbach](trummelbach) are on the way from one kind to the other: ten of them in a slot so narrow that they are nearly a cave. In Tennessee Leo Lambert found a 44 m fall in 1928 while he was digging a lift shaft to another cave. He named it after his wife Ruby and sold tickets. A higher one, 77 m, is shown at the Grotte aux Fées in Switzerland.',
      ],
    },
    {
      title: 'The Devil’s Kettle',
      text: [
        'On the Brule River in Minnesota a rock splits the stream. One half goes over a normal fall of 15 m. The other half drops into a pothole and is not seen again. For decades visitors threw sticks into the hole and watched for them downstream, in vain. People talked of a secret tunnel to Lake Superior.',
        'In the fall of 2016 two hydrologists measured the river above the fall and again a few hundred meters below. They got 123 cubic feet a second and 121, which is the same number within the error of the instrument. The water comes back up in the bed of the river. The sticks are probably held down and ground up in the pothole. What the devil had was half a river for a very short time.',
      ],
    },
    {
      title: 'Through a kilometer of ice',
      text: [
        'On Greenland’s ice sheet summer meltwater collects in blue lakes. Where it finds a crack it pours down a shaft in the ice, which is called a moulin, French for mill. On 29 July 2006 instruments left at the edge of one such lake, 5.6 km² in size, saw it go. The bed split and the whole lake drained through 980 m of ice in about an hour and a half. The mean flow was 8,700 m³/s, more than three times what goes over [Niagara](niagara) on a summer day.',
        'Nobody was there. When the researchers came back they found the basin dry and a block of ice 750 m wide pushed up out of its floor. Their instruments had recorded how the ice sheet, a kilometer thick, was lifted by more than a meter as the water ran in below.',
        'In Antarctica a river of meltwater runs across the Nansen Ice Shelf and falls into the sea over an edge of ice 130 m wide. It can get rid of a year’s melt in a week. It leaves nothing on the rock, since there is none.',
      ],
    },
    {
      title: 'Down there',
      text: [
        'The largest fall on Earth is in the sea between Greenland and Iceland, cold water under warm, and has [its own article](denmark-strait).',
        'Another kind was mapped with sonar year after year only lately. Currents heavy with mud and sand run down the floor of Bute Inlet in British Columbia. They carve channels with cliffs in them, 5 to 30 m high, and the cliffs move upstream like any fall: 100 to 450 m in a year. [Niagara](niagara) in its best centuries made one or two. The bed is loose sand, and that makes the difference.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Under the Ice Shelf](scene:Under the Ice Shelf) and [The Black Lead](scene:Antarctica · The Black Lead) are about the light of such places. For a shaft, start from [Under the Overhang](scene:Under the Overhang), set [the sun](control:elevation) to nearly overhead and turn the plants off. The water in a cave has no color that you did not bring with you.',
      ],
    },
  ],
  technical: [
    {
      title: 'Ten seconds',
      formula: 'drop-speed',
      text: [
        'A stone would fall the 98 m of Gaping Gill in 4.5 s in empty space and arrive at 44 m/s. Drops of 5 mm need about 11 s and arrive at 9 m/s. Martel took 23 minutes, stops included.',
      ],
    },
    {
      title: 'How water gets through a cold ice sheet',
      text: [
        'A crack full of air closes under the weight of the ice around it. Water is denser than ice, 1,000 kg/m³ against 917. So a crack that is kept full of water is pushed open harder the deeper it gets, and it goes on until it meets the bed or the water runs out. That takes a lake. After that the flow melts itself a round shaft.',
      ],
    },
  ],
  diagram: 'retreat',
  scenes: ['Under the Ice Shelf', 'Antarctica · The Black Lead', 'Under the Overhang'],
  see: ['trummelbach', 'denmark-strait', 'blood-falls', 'behind-the-fall', 'freezing'],
  sources: [
    { title: 'Édouard-Alfred Martel on the first descent of Gaping Ghyll (translation, 2014)', publisher: 'Craven Pothole Club Record, Yorkshire Ramblers’ Club copy', url: 'https://www.yrc.org.uk/wp-content/uploads/2020/05/CPC-Record-2014-116-20-27-EA-Martel-translation.pdf' },
    { title: 'Gaping Gill', publisher: 'The Geological Society of London', url: 'https://geolsoc.org.uk/GeositesGapingGill' },
    { title: 'Biggest underground waterfalls', publisher: 'Showcaves of the World', url: 'https://www.showcaves.com/english/explain/Statistics/Waterfalls.html' },
    { title: 'Ruby Falls and its glass elevator', publisher: 'My Modern Met', url: 'https://mymodernmet.com/ruby-falls-elevator/' },
    { title: 'The Devil’s Kettle mystery (2017)', publisher: 'Minnesota Department of Natural Resources', url: 'https://dnr.state.mn.us/mcvmagazine/issues/2017/mar-apr/devils-kettle-mystery.html' },
    { title: 'Fracture propagation to the base of the Greenland Ice Sheet during supraglacial lake drainage (2008)', publisher: 'Science, University of Oregon copy', url: 'https://darkwing.uoregon.edu/~rempel/das_fracture_science2008.pdf' },
    { title: 'Antarctic ice shelf potentially stabilized by export of meltwater in surface river (2017)', publisher: 'Nature', url: 'https://www.nature.com/articles/nature22048' },
    { title: 'Water is streaming across Antarctica (2017)', publisher: 'Columbia University', url: 'https://blogs.ei.columbia.edu/2017/04/19/water-is-streaming-across-antarctica/' },
    { title: 'Rapidly-migrating and internally-generated knickpoints can control submarine channel evolution (2020)', publisher: 'Nature Communications', url: 'https://www.nature.com/articles/s41467-020-16861-x' },
  ],
}

const otherWorlds: Entry = {
  id: 'other-worlds',
  title: 'Waterfalls on other worlds',
  subject: 'rock',
  summary: 'Dry ones on Mars, likely ones on Titan, and a cliff with a fall of twelve minutes.',
  text: [
    {
      title: 'What a waterfall needs',
      text: [
        'Something liquid, a slope, and air enough that the liquid neither boils nor freezes on the way. Earth has all three. Mars had them once. Titan, a moon of Saturn, has them today, only the liquid is methane at −179 °C. That makes three places that we know of. Nobody has ever seen a waterfall in motion anywhere but here.',
      ],
    },
    {
      title: 'The dry falls of Mars',
      text: [
        'When Mariner 9 sent pictures of Mars in the early 1970s, geologists saw a landscape that some of them knew from the state of Washington: long grooves, streamlined islands, channels that begin at full width. Bretz’s [scablands](megafloods) had just become respectable, in good time.',
        'The largest of those channels is Kasei Valles, 2,400 km long. In its southern arm are two dry cataracts, 400 to 500 m high, with a lip that can be followed for more than 100 km. [Dry Falls](dry-falls), the great one in Washington, is 120 m high and 5 km long. The Martian pair walked upstream for 150 to 250 km while the floods lasted. The rock is basalt there too, and it was plucked block by block.',
        'Water did not do all of it. Lava has run through the same valley, and which of the two cut what is still argued over.',
      ],
    },
    {
      title: 'The Niagara of Mars is made of lava',
      text: [
        'West of the great Tharsis volcanoes a flow of lava came up against the wall of a crater 30 km across. It rose until it found four low places in the rim and poured down inside over the terraces, in steps. Then it froze. A camera in orbit photographed it in 2017, and its team called it the Niagara Falls of Mars. It was never wet.',
      ],
    },
    {
      title: 'Titan: methane in slow motion',
      text: [
        'It rains on Titan, rivers run, and there are seas. In 2013 the Cassini probe pointed its radar straight down at a river called Vid Flumina and found canyons 240 to 570 m deep, with walls steeper than 40 degrees and a floor as smooth as a mirror. That was liquid. Some of the side valleys lie tens of meters higher than the main one. On Earth a [valley left hanging](hanging-valley) like that ends in a waterfall.',
        'Whether one is running there nobody knows. No picture shows it. If there is one, we know roughly what it does. Gravity on Titan is a seventh of ours and the air is thicker. The largest raindrops, over 9 mm across, come down at 1.6 m/s, the pace of a person walking. The spray of a fall 100 m high would be on its way for a whole minute.',
      ],
    },
    {
      title: 'The highest cliff',
      text: [
        'Miranda, a small moon of Uranus, has a cliff named Verona Rupes. From the few pictures there are, its height is put at 20 km, ten times the depth of the Grand Canyon. The moon pulls so weakly that a fall from the top would take twelve minutes and end at 200 km/h. As far as anyone can tell nothing has ever poured over it.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator has a control for [gravity](control:gravity), and it is worth ten minutes. Set it to 3.7 for Mars and 1.35 for Titan and leave everything else alone. Several scenes begin off Earth: [First Rain](scene:Valles Marineris · First Rain), [Rust Tide](scene:Mars · Rust Tide), [Methane Sea](scene:Nix • Methane Sea) and [Saffron Moon](scene:Saffron Moon), which has Titan’s gravity and its rain. All of them are invented.',
      ],
    },
  ],
  technical: [
    {
      title: 'The same 100 m three times',
      formula: 'free-fall',
      text: [
        'Without air, water that drops 100 m arrives after √(2h/g) seconds at √(2gh). On Earth that is 4.5 s and 44 m/s. On Mars, with g = 3.7 m/s², it is 7.3 s and 27 m/s. On Titan, with g = 1.35, it is 12 s and 16 m/s.',
        'With air the drops never get that far. On Titan they reach their 1.6 m/s within a second or two and take 63 s. The Mars of today has almost no air to hold them back, and too little to keep water liquid for long.',
      ],
    },
    {
      title: 'What does not change',
      text: [
        'The depth at which a river is critical at the brink, (q² / g) to the power of a third, grows as gravity falls. The same river per meter of width is 1.4 times deeper on Mars and 1.9 times deeper on Titan, and slower to match. The Froude number at the brink stays 1.',
      ],
    },
  ],
  diagram: 'falling',
  scenes: ['Valles Marineris · First Rain', 'Mars · Rust Tide', 'Nix • Methane Sea', 'Saffron Moon'],
  see: ['megafloods', 'dry-falls', 'falling', 'hanging-valley', 'denmark-strait'],
  sources: [
    { title: 'The Cataracts of Kasei', publisher: 'Arizona State University, Mars Odyssey THEMIS', url: 'https://themis.asu.edu/node/5672' },
    { title: 'The Niagara Falls of Mars (2017)', publisher: 'NASA', url: 'https://www.nasa.gov/image-article/niagara-falls-of-mars/' },
    { title: 'Kasei Valles', publisher: 'NASA Photojournal', url: 'https://science.nasa.gov/photojournal/pj-kasei-valles-13' },
    { title: 'Cassini finds flooded canyons on Titan (2016)', publisher: 'NASA Astrobiology', url: 'https://astrobiology.nasa.gov/news/cassini-finds-flooded-canyons-on-titan/' },
    { title: 'Titan: facts', publisher: 'NASA Science', url: 'https://science.nasa.gov/saturn/moons/titan/facts/' },
    { title: 'The life, death and afterlife of a raindrop on Titan (1993)', publisher: 'Planetary and Space Science', url: 'https://doi.org/10.1016/0032-0633(93)90048-7' },
    { title: 'Raindrops on Titan (1995)', publisher: 'Advances in Space Research, University of Kent', url: 'https://kar.kent.ac.uk/19865/' },
    { title: 'The physics of falling raindrops in diverse planetary atmospheres (2021)', publisher: 'Journal of Geophysical Research: Planets, arXiv', url: 'https://arxiv.org/pdf/2102.09570' },
    { title: 'Verona Rupes: tallest known cliff in the solar system', publisher: 'NASA, Astronomy Picture of the Day', url: 'https://apod.nasa.gov/apod/ap201129.html' },
    { title: 'Mars Fact Sheet', publisher: 'NASA Space Science Data Coordinated Archive', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/marsfact.html' },
  ],
}

const lifeOfAFall: Entry = {
  id: 'how-long-a-fall-lives',
  title: 'How long a fall lives',
  subject: 'rock',
  summary: 'Some are born in a minute and gone in ten years. Some outlast an ice age.',
  text: [
    {
      title: 'Born in seconds',
      text: [
        'On 21 September 1999 an earthquake tore through central Taiwan and lifted one side of a fault, in one place by about 10 m. Where the fault crossed a river there was suddenly a waterfall.',
        'Most falls had a slower birth, but it is the same idea. Somewhere a river was given a step to deal with. The ground broke, or a [glacier dug the main valley deeper](hanging-valley) than the side valley, or lava dammed the river, or the sea ate the coast back and left the stream in the air. A river hates steps. From that day it works at getting rid of this one.',
      ],
    },
    {
      title: 'A short life in Taiwan',
      text: [
        'On the Tachia, the largest of those rivers, the new fall crept back 3 m a year at first. After 2005 it ran, at 220 m a year. On the Daan nothing much happened for some years, and then the river sawed a gorge a kilometer long and up to 17 m deep through the lifted rock in less than ten.',
        'Kristen Cook and her colleagues watched it with cameras and lasers, and saw what comes after a gorge. The river upstream is broad, wild and full of gravel. It planes the walls off from the top end, 17 m a year. In 50 to 100 years there will be a flat riverbed again and no sign that anything was ever there. Earthquakes of that size come to the place every 300 to 500 years, so there must have been other falls before this one.',
      ],
    },
    {
      title: 'A long one in Hawaiʻi',
      text: [
        'On the island of Kauaʻi the sea stood higher 120,000 years ago, in the last warm time before ours. It cut the coast back and left a stream hanging over a cliff. That fall is still there. It is only 4 km inland. A team around Benjamin Mackey dated the surfaces that it left beside the stream: oldest at the coast, less than 10,000 years next to the fall. It has walked 33 mm a year.',
        'So a fall can outlast an ice age, provided it keeps moving through the same kind of rock. Its height is handed on from place to place like a wave. Not one stone of the first cliff is left.',
      ],
    },
    {
      title: 'Ways to die',
      text: [
        'Falls wear down. If the rock is weak all through, the edge is rounded off and the step becomes a rapid. They run out of rock: a hard layer that slopes down upstream gets thinner in the face with every meter, until there is no cap left. They fill up from below. The heap of blocks at the foot of the [American Falls](niagara) reaches halfway up in places, and in the 1960s people feared that it would end as a rapid. The river was turned off in 1969 to look into it. The commission’s verdict was to leave the rocks where they are, because they probably hold the cliff up.',
        'They are robbed, when a neighboring river cuts back faster and takes the water. Niagara did that to itself: since the island split the river, the Horseshoe has gone ahead and the smaller fall is left at the side. Or people [switch them off or drown them](dams-and-returns), as at [Guaíra](guaira), which is the quickest way and the only one with a date.',
      ],
    },
    {
      title: 'The second of February',
      text: [
        'Nature managed a date once, too. San Rafael in Ecuador was the highest fall in the country, 144 m, over an old lava flow that had dammed the Coca River. For months a hole had been growing in the riverbed just above the lip. On 2 February 2020 the whole river went down it and came out below, and the great fall was dry.',
        'What followed was worse. Without the dam of lava the river was free to cut into everything that had piled up behind it, and it did, for almost 13 km in three years, taking roads, houses and pipelines with it. It carried off 500 million tonnes. The intake of the country’s largest power station is a few kilometers further up. Some researchers suspect that the station had a part in the collapse, others think that it was natural.',
      ],
    },
    {
      title: 'What about Niagara?',
      text: [
        'You will read that it reaches Lake Erie in so and so many thousand years and is then over. Take such numbers lightly. In the past the fall has gone at anything from 24 cm to 1.5 m a year. Now that much of the water goes through turbines it does about 10 cm. The date depends mainly on how much of the river we leave in it.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The diagram above moves [Niagara](retreat) back through its gorge. A scene stands still, but you can put two ages side by side: [Dettifoss](scene:Dettifoss), young and sharp, and [Rhine Falls](scene:Rhine Falls), of which the river has left a stack of rock in the middle and white water on both sides.',
      ],
    },
  ],
  technical: [
    {
      title: 'Lifetimes',
      text: [
        'If a fall keeps its height, its life is the distance it can go divided by its speed. The Kauaʻi fall has done 4,000 m in 120,000 years, 33 mm a year. Its valley goes on, so there is no end in sight. A fall 10 m high in the soft sandstone of Taiwan with a few kilometers of raised ground before it and 220 m a year has ten or twenty years.',
        'The speed goes up with the water that arrives and down with the strength and height of the rock, and it depends on the stones in the river. A model that fits falls in many countries came out far too slow for Taiwan. Its authors put that down to the gravel.',
      ],
    },
  ],
  diagram: 'retreat',
  scenes: ['Dettifoss', 'Rhine Falls', 'Niagara · Horseshoe Falls'],
  see: ['retreat', 'knickpoint', 'megafloods', 'hanging-valley', 'dams-and-returns', 'guaira'],
  sources: [
    { title: 'Decadal changes in fault-scarp knickpoints following the 1999 Chi-Chi earthquake (2010)', publisher: 'European Geosciences Union', url: 'https://meetingorganizer.copernicus.org/EGU2010/EGU2010-3063-1.pdf' },
    { title: 'Gorges are eradicated by downstream sweep erosion (2014)', publisher: 'GFZ German Research Centre for Geosciences', url: 'https://www.gfz.de/en/press/news/details/gorges-are-eradicated-by-downstream-sweep-erosion' },
    { title: 'Knickpoint formation, rapid propagation, and landscape response: Kauaʻi, Hawaiʻi (2014)', publisher: 'Geological Society of America Bulletin, Caltech copy', url: 'https://lamb.caltech.edu/documents/19638/Mackey_etal_GSAB_2014.pdf' },
    { title: 'Major fluvial erosion and a 500-Mt sediment pulse triggered by lava-dam failure, Río Coca (2024)', publisher: 'U.S. Geological Survey', url: 'https://pubs.usgs.gov/publication/70252027' },
    { title: 'Scientists assess unusual river erosion disaster in the Ecuadorian Amazon (2023)', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/centers/pcmsc/news/federal-scientists-assess-unusual-river-erosion-disaster-ecuadorian-amazon' },
    { title: 'The disappearance of Ecuador’s tallest waterfall (2020)', publisher: 'NASA Earth Observatory', url: 'https://earthobservatory.nasa.gov/images/146502/the-disappearance-of-ecuadors-tallest-waterfall' },
    { title: 'When Niagara Falls was dewatered (1969)', publisher: 'History', url: 'https://www.history.com/articles/niagara-falls-dewatering-1969' },
    { title: 'Niagara Falls is Moving', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/niagara-falls-moving' },
  ],
}

export const rock: readonly Entry[] = [retreat, columns, hangingValley, travertine, freezing, behind, knickpoint, megafloods, outOfSight, otherWorlds, lifeOfAFall]
