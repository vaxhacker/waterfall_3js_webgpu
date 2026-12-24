import type { Entry } from './entry'

const birds: Entry = {
  id: 'birds-behind-falls',
  title: 'Birds behind the water',
  subject: 'life',
  summary: 'Swifts, dippers and the art of raising one chick in a cold shower.',
  text: [
    {
      title: 'A nest you cannot walk to',
      text: [
        'A ledge behind a waterfall is dark, cold and wet all summer. It is also the one place on the cliff that nothing on four feet can reach. Several kinds of birds have taken the bargain.',
        'The strictest of them is the black swift of western North America. It lays one egg a year on a pad of moss and mud, often within reach of the spray, and nothing without wings can get at it.',
      ],
    },
    {
      title: 'The egg nobody believed in',
      text: [
        'For a long time no one knew where black swifts bred. In 1901 A. G. Vrooman was hanging on a rope down a sea cliff at Santa Cruz, California, collecting cormorant eggs, and frightened a swift off its nest. The experts did not believe the story. He needed four more years, a second nest and specimens in hand to convince them.',
        'John Muir had walked the Sierra for years by then and wrote that its waterfalls were visited by only one bird, the ouzel. He was a careful watcher, but swifts leave early and come home late. In 1927 Charles Michael reported them nesting in Yosemite.',
      ],
    },
    {
      title: 'What a swift wants',
      text: [
        'In the 1950s Owen Knorr spent his summers on ropes in the gorges of Colorado, looking for more nests. In the end he could write down the rules. There is always water, from a torrent to a trickle. The site stands high above the land around it. It cannot be reached on foot. The sun hardly ever shines on an occupied nest. And no trees stand in the way of the flight in. Where one of the five was missing, he found no swifts.',
        'At one place the nests were under the lip itself. The birds flew headlong through a thin part of the falling water to reach them, and one nest lay 20 cm from the torrent. An egg he touched while the parent was out felt cold. It hatched all the same.',
      ],
    },
    {
      title: 'One summer on camera',
      text: [
        'In 2021 Carolyn Gunn pointed a camera at a nest beside Box Canyon Falls in Ouray, Colorado, and left it running until the birds had gone. It filled 5.9 terabytes.',
        'The female arrived on 29 May at 3:45 in the morning, the male within two hours. The egg came on 24 June and hatched on 21 July. Both parents sat, the male for 49 percent of the time. At first the chick was fed day and night. After about two weeks it spent the days alone and got most of its meals in the dark. On 10 September, 51 days old, it left at a quarter past five. Its mother left 15 minutes later. That was the family’s year at home.',
      ],
    },
    {
      title: 'Eight months without landing',
      text: [
        'The swifts of Colorado spend the winter over the Amazon basin in Brazil. Researchers led from Lund in Sweden fitted some with tiny recorders and found that they do not come down once in eight and a half months.',
        'Around full moon they climb to between 2,000 and 4,000 m, it seems to hunt insects by moonlight. During one of those nights the moon was eclipsed, and all the birds with recorders dropped at the same time.',
      ],
    },
    {
      title: 'The dipper',
      text: [
        'The dipper solves the problem from the other side. It is a round songbird the size of a starling that walks and swims under water after insect larvae, using its wings, for up to 30 or 60 seconds. Its white eyelids show when it blinks. Muir called it the ouzel and said that it alone of all birds dared to enter a white torrent.',
        'Its nest is a ball of moss about 30 cm across with a door near the bottom, often on a ledge in the lighter spray. The spray keeps the moss alive, so that the house goes on growing. The birds may dip the building material in the stream before they put it in place. Norwegians call the bird fossekall, from foss, a waterfall, and chose it as their national bird in 1963.',
      ],
    },
    {
      title: 'The swifts of Iguazú',
      text: [
        'At [Iguazú](iguazu) the birds go through the curtain in crowds. The great dusky swift leaves early in the morning to feed, comes back at dusk in huge flocks and roosts behind the falls. The national park on the Argentine side has it as its emblem. In the state of São Paulo a cousin, the white-collared swift, nests in wet caves and beside waterfalls.',
      ],
    },
    {
      title: 'When the curtain fails',
      text: [
        'Canada has about 80 percent of the black swifts of North America. Their number there fell by more than half between 1973 and 2012. At Johnston Canyon in Banff the count went from between 8 and 13 pairs in 1975 to a single pair in 2013.',
        'The causes are largely unknown. Two are suspected: fewer flying insects, and less snow. A swift needs its water to run until September, and [on a warmer mountain](warming-climate) the melt ends sooner.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator has no swifts and no dippers. Its birds are macaws, and in [Macaw Crossing](scene:Macaw Crossing) they keep clear of the water. [Aviary](app:birds) makes the calls. For a look from the nest side of the curtain, try [Under the Overhang](scene:Under the Overhang).',
      ],
    },
  ],
  scenes: ['Under the Overhang', 'Macaw Crossing'],
  see: ['behind-the-fall', 'iguazu', 'spray', 'yosemite'],
  sources: [
    { title: 'The nesting distribution of the Black Swift in Colorado (Knorr, 1961)', publisher: 'The Wilson Bulletin (copy at Arctos)', url: 'https://c4-web.tacc.utexas.edu/UAF/arctos/mediaUploads/demboski/Knorr1961.pdf' },
    { title: 'A surveillance camera reveals season-long nesting activities (Gunn, 2022)', publisher: 'Journal of Field Ornithology', url: 'https://journal.afonet.org/vol93/iss4/art10/' },
    { title: 'Black swifts descended rapidly during lunar eclipse', publisher: 'Lund University', url: 'https://www.lunduniversity.lu.se/article/black-swifts-descended-rapidly-during-lunar-eclipse' },
    { title: 'Bird of the Clouds', publisher: 'Smithsonian National Zoo', url: 'https://nationalzoo.si.edu/node/9432' },
    { title: 'COSEWIC assessment and status report on the Black Swift (2015)', publisher: 'Government of Canada', url: 'https://www.canada.ca/en/environment-climate-change/services/species-risk-public-registry/cosewic-assessments-status-reports/black-swift-2015.html' },
    { title: 'John Muir, The Mountains of California (1894)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/cache/epub/10012/pg10012.txt' },
    { title: 'Black Swifts Nesting in Yosemite National Park (Michael, 1927)', publisher: 'The Condor (University of South Florida archive)', url: 'https://digitalcommons.usf.edu/condor/vol29/iss2/1' },
    { title: 'American Dipper, Rocky Mountain National Park', publisher: 'National Park Service', url: 'https://www.nps.gov/romo/learn/nature/american_dipper.htm' },
    { title: 'Fossekall', publisher: 'Store norske leksikon', url: 'https://snl.no/fossekall' },
    { title: 'Breeding biology of the White-collared Swift in southeastern Brazil (2014)', publisher: 'Revista Brasileira de Ornitologia', url: 'https://doi.org/10.1007/BF03544271' },
    { title: 'Parque Nacional Iguazú, ficha', publisher: 'Administración de Parques Nacionales, Argentina', url: 'https://argentina.gob.ar/sites/default/files/ficha_-_pn_iguazu.pdf' },
  ],
}

const moss: Entry = {
  id: 'moss-and-lichen',
  title: 'Moss and lichen in the spray',
  subject: 'life',
  summary: 'No roots, no hurry: the two oldest tenants of a wet wall.',
  text: [
    {
      title: 'Two different things',
      text: [
        'The green on the wall is moss, or its flatter cousin the liverwort. Both are plants. The grey, orange and black crusts beside it are lichens, and a lichen is not a plant at all. It is a fungus that keeps algae, or bacteria that can live on light, and is fed by them. The fungus builds the house. The lodgers pay in sugar.',
        'Neither has roots. A moss holds on to the rock with threads and drinks through its leaves. That makes a cliff in the spray better ground than a garden.',
      ],
    },
    {
      title: 'A wall with zones',
      text: [
        'Rock beside falling water is sorted into bands, like a shore. In the streams of the Polish Carpathians a survey found 94 kinds of lichen and sorted them by how long each is under water. The dark crusts sit lowest. One of them has been seen to live through four years without coming up for air.',
        'Higher up is the splash zone. In Sardinia it belongs to a large grey lichen, Lobothallia hydrocharis, which has been found on that island only. Above that come the lichens of dry rock.',
        'Moss takes the middle, where it is wet but not swept. Guy Brassard went to four falls in the interior of Labrador around 1970 and collected 130 kinds of moss within reach of the spray, 20 of them new to Labrador. In that country lichens usually have the rock to themselves. In the spray the mosses beat them.',
      ],
    },
    {
      title: 'Three square meters',
      text: [
        'Some mosses live at one waterfall and nowhere else. The Derbyshire feather-moss grows on a single shaded rock face where a stream comes out of a small cave. The main patch covers about 3 m². That and a few tufts on boulders just below are all there is in the world.',
        'Botanists have been part of its trouble. Old herbarium sheets hold longer shoots than any that grow there now, perhaps because so many collectors helped themselves. In the drought of 1996 and 1997 much of it seemed dead. When the water came back, so did the moss.',
        'Yorkshire has one too, described in 1992 from a well-known beauty spot at Ingleton. It is called Thamnobryum cataractarum, the thamnobryum of the waterfalls. It likes to sit 10 to 25 cm under fast water.',
      ],
    },
    {
      title: 'Playing dead',
      text: [
        'Many mosses can dry out until they crackle, and wait. A little water brings them round. Fog will do, or dew. That is useful at a fall that stops every August.',
        'The lower animals lend a hand as well. Moss sperm must swim to reach an egg, so a dry gap of a few centimeters is an ocean. Researchers in Lund found that springtails and mites carry it across, much as bees do for flowers, and may have been at it for longer.',
      ],
    },
    {
      title: 'How old is that grey spot?',
      text: [
        'Lichens on bare rock grow so slowly that geologists use them as clocks. The usual one is Rhizocarpon geographicum, a yellow-green crust. Measured in the Cascades it crept outward 0.1 mm a year. A relative high in the Colorado Front Range managed 0.006.',
        'So a wall that is covered in large round lichens has not been wet, scraped or broken for a very long time. The clean strip in the middle is where the water still works. Look for the line between them. It is a record of floods.',
      ],
    },
    {
      title: 'What happens when the water goes',
      text: [
        'In 1968 botanists laid out a line of 25 squares, a meter each, beside a waterfall on the Aurland river in Norway. Then the river was dammed and lost 92 percent of its water. They came back after 20 years.',
        'Close to the fall little had changed, and neither had the far end, where the spray had never been worth much. The middle had turned over. The mosses that need wet were nearly gone, and lichens and drought-proof mosses stood in their place. Spray, it turned out, had been worth more to that slope than rain.',
        'Such places are easily missed. When specialists in Norway went back to rivers that had already been surveyed for small power stations, they recorded nearly 13 times as many finds of threatened mosses and lichens as the first reports had.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Moss on the Spillway](scene:Moss on the Spillway) lets a concrete wall go green. [Four Shades of Moss](scene:Four Shades of Moss) does it with four tones. [Moss](control:mossCover) and [Lichen](control:lichen) have controls of their own for color and size, and [flood moss](control:floodMoss) grows where high water has been.',
        'The scenes grow in minutes what takes a wall decades. They do not know which plant wants which band.',
      ],
    },
  ],
  technical: [
    {
      title: 'Reading a lichen',
      text: [
        'A round lichen of 5 cm has grown 25 mm outward from its center. At 0.1 mm a year that is 250 years. At 0.17 mm, a rate from northern Labrador, it is 147. On gravestones in North Wales, where the date is cut into the rock, the same kind made 0.74 mm a year, and the spot would be 34 years old. A rate from somewhere else is worth very little.',
      ],
    },
    {
      title: 'Spray counted as rain',
      text: [
        'At Aurland the plants at the far end of the line had received less than 1,200 mm of spray a year, on top of the rain, and did not miss it. That is 3.3 mm a day. Closer in, where the spray had been heavier than this and then stopped, everything changed.',
      ],
    },
  ],
  scenes: ['Moss on the Spillway', 'Four Shades of Moss', 'Fernwater Falls'],
  see: ['spray', 'spray-garden', 'behind-the-fall', 'marmore', 'dams-and-returns'],
  sources: [
    { title: 'What is a lichen?', publisher: 'British Lichen Society', url: 'https://britishlichensociety.org.uk/learning/what-is-a-lichen' },
    { title: 'What is a bryophyte?', publisher: 'Australian National Botanic Gardens', url: 'https://www.anbg.gov.au/bryophyte/what-is-bryophyte.html' },
    { title: 'Mosses Associated with Waterfalls in Central Labrador, Canada (1972)', publisher: 'The Bryologist', url: 'https://doi.org/10.2307/3241207' },
    { title: 'Porosty w korytach potoków polskich Karpat Zachodnich (lichens of stream beds, 2020)', publisher: 'W. Szafer Institute of Botany', url: 'https://doi.org/10.35535/978-83-62975-42-6' },
    { title: 'Freshwater Lichens from Watercourses of Sardinia (2023)', publisher: 'Journal of Fungi, MDPI', url: 'https://www.mdpi.com/2309-608X/9/3/380' },
    { title: 'First records of two freshwater lichens from Bulgaria (2017)', publisher: 'Mycobiota', url: 'https://doi.org/10.12664/mycobiota.2017.07.01' },
    { title: 'British Red Data Books: mosses and liverworts', publisher: 'Joint Nature Conservation Committee', url: 'https://data.jncc.gov.uk/data/4fd803fa-312b-4d56-8127-afd2825d081e/british-red-data-books-mosses-liverworts-2004-part2.pdf' },
    { title: 'Animal-mediated fertilization in bryophytes (2012)', publisher: 'Lund University', url: 'https://lup.lub.lu.se/search/files/3342278/3359561.pdf' },
    { title: 'Lichenometric dating and the biology of the lichen genus Rhizocarpon', publisher: 'Aston University', url: 'https://publications.aston.ac.uk/id/eprint/28592/1/Lichenometry_and_the_biology_of_the_lichen_genus_rhizocarpon.pdf' },
    { title: 'Vegetation change in the spray zone of a waterfall following river regulation in Aurland (1991)', publisher: 'Regulated Rivers', url: 'https://doi.org/10.1002/rrr.3450060302' },
    { title: 'Etterundersøkelser av flora og naturtyper i elver med planlagt småkraftutbygging (2015)', publisher: 'Norwegian Water Resources and Energy Directorate, NVE', url: 'https://naturvernforbundet.no/content/uploads/2022/05/MEDIA_FILE_ID_92630__NVE-rapport-2015_102-Etterundersokelser-av-flora-og-naturtyper-i-elver-med-planlagt.pdf' },
  ],
}

const toad: Entry = {
  id: 'spray-toad',
  title: 'The toad that lived in the spray',
  subject: 'life',
  summary: 'Kihansi, Tanzania: an animal the size of a coin, a dam, and a very long rescue.',
  text: [
    {
      title: 'Half a hectare',
      text: [
        'In 1996 biologists walked into the gorge of the Kihansi in the mountains of southern Tanzania to see what a new dam would affect. In the grass below the falls, where the spray never stopped, sat a yellow toad that no one had described. It was tiny. The largest measured 2.9 cm, and the newborn ones would fit on the head of a pin.',
        'It lived in five wet meadows at the foot of the falls and nowhere else on Earth. The recent studies give the whole area as 4,700 m², which is less than a football field. Older reports say two hectares. About 20,000 toads were in there.',
        'Most toads need a pond. This one keeps its eggs inside, gives birth to finished toads and carries them on its back, so it had no use for standing water. It only needed the air to be wet, all day, every day of the year.',
      ],
    },
    {
      title: 'The tap is turned',
      text: [
        'The power station started in 1999 or 2000, depending on whom you read. By 2012 it made nearly a quarter of Tanzania’s electricity. The flow over the falls dropped by 90 percent in one account and 98 in another. The spray went with it. Within months the meadows dried, and more than half of the toads were gone.',
        'Two things were done at once. In November 2000 about 500 toads were flown to the zoos of the Bronx and Toledo in the United States. In the gorge, engineers laid pipes and put up sprinklers, fed by gravity, to rain on the slopes as the falls had done.',
      ],
    },
    {
      title: 'It worked, and then it did not',
      text: [
        'The sprinklers brought the plants back. The toads followed, and in June 2003 there were almost 18,000. A few months later there were hardly any. The last was seen in 2004, and in 2009 the species was declared extinct in the wild.',
        'For years people argued about the cause. Pesticides were named, and predators. Then two dead toads from 2003, kept in alcohol, were read with the methods used for ancient DNA. They had died of chytrid, a fungus that attacks the skin of frogs and has emptied streams on several continents. No toad collected before 2003 had it. The strain seems to have reached Africa some time in the last century.',
        'Did the dam have nothing to do with it, then? The authors do not say that. A population that has just been through a drought, living under pipes, is not in the same shape as one under a waterfall.',
      ],
    },
    {
      title: 'Learning to keep a toad',
      text: [
        'No zoo had ever kept such an animal. At the worst point 72 were left. The keepers had to work out the food, the mist and even the parasites. They did not want to get rid of all of those, because a toad that has never met any would be helpless at home.',
        'In 2010 the first hundred flew back to the university in Dar es Salaam, and in December 2012 some 2,000 were carried into the gorge. A few years later one of the funders called it a success and counted 6,200 toads.',
      ],
    },
    {
      title: 'Still trying',
      text: [
        'The later papers do not. In February 2022 a thousand toads bred in captivity were released in cages, half of them with extra food in case they could not find their own. After four months 93 percent were dead, and after six months 98. The food had made no difference. But 31 young were born in the cages, two of them grew up, and in January 2023 the one female had five babies of her own.',
        'A search of the spray meadows that December found the fungus in a third of the samples, in four of seven species of frog and toad. The other frogs seem to live with it. One spray toad was picked up alive, off a leaf, and it was clean.',
      ],
    },
    {
      title: 'What the story is about',
      text: [
        'The Kihansi toad is often told as a tale about electricity against a toad, and it is that. It also shows how small a world a waterfall can make, how completely an animal can fit it, and how hard it is to build that world again out of pipes. Similar places dry up [without anyone counting](dams-and-returns).',
      ],
    },
    {
      title: 'On the set',
      text: [
        'There are frogs in [A Quorum of Frogs](scene:A Quorum of Frogs), and [Frogs](control:frogs) puts them into other scenes. They sit on lily pads, which a spray toad would never do. To see what a dam does to a cloud of spray, lower the [flow rate](control:flow) in [Fernwater Falls](scene:Fernwater Falls) bit by bit.',
      ],
    },
  ],
  scenes: ['A Quorum of Frogs', 'Fernwater Falls'],
  see: ['spray', 'spray-garden', 'dams-and-returns', 'hydropower'],
  sources: [
    { title: 'Monitoring the Prevalence and Distribution of Chytrid Fungus in the Kihansi Spray Toad Population (2026)', publisher: 'Ecology and Evolution', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12789641/' },
    { title: 'Archival mitogenomes identify invasion by the BdCAPE lineage caused an African amphibian extinction in the wild (2024)', publisher: 'Proceedings of the Royal Society B', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11289635/' },
    { title: 'Once Extinct in the Wild, Kihansi Spray Toad Returns to Tanzania', publisher: 'Scientific American', url: 'https://blogs.scientificamerican.com/extinction-countdown/once-extinct-kihansi-spray-toad-returns/' },
    { title: 'Once-Extinct Toads Reintroduced to Wild (2012)', publisher: 'Scientific American', url: 'https://www.scientificamerican.com/article/once-extinct-toads-reintroduced-to-wild/' },
    { title: 'Conservation efforts of Kihansi spray toad: its discovery, captive breeding, extinction in the wild and re-introduction (2017)', publisher: 'Tanzania Journal of Science', url: 'https://doi.org/10.65085/2507-7961.1784' },
    { title: 'Kihansi spray toad’s journey back home', publisher: 'Global Environment Facility', url: 'https://www.thegef.org/news/kihansi-spray-toade28099s-journey-back-home' },
  ],
}

const garden: Entry = {
  id: 'spray-garden',
  title: 'Gardens in the spray',
  subject: 'life',
  summary: 'Flowers glued to the rock, ferns that never grew up, and a rain forest in a dry country.',
  text: [
    {
      title: 'A forest on borrowed water',
      text: [
        'The country around [Victoria Falls](victoria) gets 600 to 700 mm of rain a year. It is dry woodland, brown for months. Across the chasm from the falls stands a small patch of dripping forest with figs, wild dates, creepers and orchids. It lives on spray.',
        'A survey by the Zambian forester D. B. Fanshawe is quoted with 70 kinds of shrub and 170 of flowering plant. Walk a few hundred meters from the edge and you are back in the savanna. When this place was proposed as World Heritage, the assessors called the forest fragile, because everything in it depends on the river keeping up.',
      ],
    },
    {
      title: 'Meadows where trees give up',
      text: [
        'In western Norway the same water makes the opposite: it takes the forest away. Beside a high fall is often a bright green meadow with a sharp edge, and beyond the edge, trees. The Norwegians have a word for it, fosse-eng, fall meadow.',
        'A falling river drags air along and pushes it out at the foot, so a big fall makes its own wind. Heavy drops land close in, and further away it only drizzles. The plants sort themselves by that. In late autumn the spray freezes onto everything that stands up. Grass and herbs have died back by then. A young birch has not, and is broken.',
        'Summer comes late in such a meadow and stays cool. Norway thinks it may hold most of the fall meadows in Europe and lists them as near threatened, mainly because so many of its falls now run through [turbines](hydropower).',
      ],
    },
    {
      title: 'A plant that uses glue',
      text: [
        'Look closely at the rock in a tropical fall and part of what seems to be seaweed is a flowering plant. The riverweeds, Podostemaceae, are a family of some 300 species, related to St John’s wort. Most of them live only on rocks in rapids and falls. They have no use for soil. Flat green roots creep over the stone, held by hairs that give off a glue, and by a film of bacteria that is sticky too.',
        'All through the rainy season they are under fast water. When the river drops and the rock comes out into the sun, they flower at once, set seed and die. The seeds have to be on the rock before the flood returns.',
        'This makes them very local. Of the 30 species in one African group, 18 are known from a single place each, and some kinds have only ever been found at one waterfall. One species had two homes in the world. A small power station was built at one of them, on the Tshopo at Kisangani, not far from [Boyoma Falls](boyoma), and it is gone from there.',
      ],
    },
    {
      title: 'A hunter that holds on',
      text: [
        'In South American streams a bladderwort has moved in beside the riverweeds. Its relatives float in ponds and suck in water fleas with traps like tiny pumps. Utricularia neottioides holds on to bare rock in the current with claws and sticky hairs, and lets green threads trail downstream. Because hardly anyone had found a trap on it, some botanists thought it had given up meat. A closer look in 2020 found plenty.',
      ],
    },
    {
      title: 'Ferns that never grew up',
      text: [
        'A fern has two lives. The first is a scrap of green, a few cells thick, that nobody notices. The second is the fern. In most kinds the first lasts a season.',
        'The Killarney fern can stay in the first for good. Its leaves need a grotto that never dries and hardly ever freezes, such as the back of a small waterfall. The green threads of its youth get by in drier, colder and much darker holes, where for most of the day they have less than a ten-thousandth of full sunlight. They bud off copies of themselves and wait. In Scotland, at the northern edge of its range, a whole colony can be one individual.',
        'The gorges of the southern Appalachians hold ferns of this kind too, whose nearest relatives are tropical. On the wet cliffs of the Chattooga basin botanists have told nine plant communities apart, all within reach of spray.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator grows moss, vines and ferns, but no riverweed. [Through the Ferns](scene:Through the Ferns) looks at a fall from inside the greenery, and [The Emerald Window](scene:The Emerald Window) from under it. [Victoria Falls](scene:Victoria Falls) shows the cloud that waters the forest. [Vine density](control:vineDensity) does what a century of leaving things alone does.',
      ],
    },
  ],
  scenes: ['Through the Ferns', 'The Emerald Window', 'Victoria Falls'],
  see: ['moss-and-lichen', 'spray', 'spray-toad', 'victoria', 'hydropower'],
  sources: [
    { title: 'Victoria Falls / Mosi-oa-Tunya: advisory body evaluation', publisher: 'IUCN for UNESCO', url: 'https://whc.unesco.org/archive/advisory_body_evaluation/509.pdf' },
    { title: 'Rain Forest Flora of Victoria Falls', publisher: 'Siyabona Africa', url: 'https://www.siyabona.com/explore-victoria-falls-rainforest-flora.html' },
    { title: 'Faktaark: åpen naturlig fastmark (fall rocks and fall meadows, 2015)', publisher: 'Norwegian Environment Agency', url: 'https://www.miljodirektoratet.no/globalassets/alle-tema/naturkartlegging/okologisk-grunnkart/faktaark---apen-naturlig-fastmark.pdf' },
    { title: 'Evolution of unusual morphologies in Lentibulariaceae and Podostemaceae (2016)', publisher: 'Annals of Botany', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4845801/' },
    { title: 'Elevated mutation rates underlie the evolution of the aquatic plant family Podostemaceae (2022)', publisher: 'Communications Biology', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8776956/' },
    { title: 'Taxonomic revision of the threatened African genus Inversodicraea (2017)', publisher: 'Blumea, Naturalis', url: 'https://repository.naturalis.nl/pub/636690/BLUM2017062002007.pdf' },
    { title: 'Life in the Current: Anatomy and Morphology of Utricularia neottioides (2020)', publisher: 'International Journal of Molecular Sciences, MDPI', url: 'https://www.mdpi.com/1422-0067/21/12/4474' },
    { title: 'Adaptations to extreme low light in the fern Trichomanes speciosum (2000)', publisher: 'New Phytologist', url: 'https://doi.org/10.1046/j.1469-8137.2000.00772.x' },
    { title: 'Population structure and conservation biology of Trichomanes speciosum (1999)', publisher: 'Biological Journal of the Linnean Society', url: 'https://doi.org/10.1111/j.1095-8312.1999.tb01894.x' },
    { title: 'Spray Cliff Communities of the Chattooga Basin (1998)', publisher: 'Castanea', url: 'https://castaneajournal.com/article/spray-cliff-communities-of-the-chattooga-basin/' },
  ],
}

const climbers: Entry = {
  id: 'fish-that-climb',
  title: 'Fish that climb',
  subject: 'life',
  summary: 'Salmon leap. Others hang on by the lips and go up the wall.',
  text: [
    {
      title: 'Fifteen meters in ten hours',
      text: [
        'In April, when the rains end in the south of the Congo, thousands of small fish gather under the Luvilombo Falls. The falls are 15 m high. The fish are about 4 cm long. They come out of the water into the splash beside the main stream, spread their fins on the vertical rock and start to wriggle.',
        'People there have long known it. In the Sanga language the fish is called kalumbu, from a verb that means to stick. For science it was filmed between 2009 and 2020 and published in 2026 by a Congolese and Belgian team, as the first fish in Africa shown to climb a waterfall.',
        'Under its front fins it has pads with thousands of tiny hooks, each a single cell. It climbs in short bursts and spends most of the time resting. It can cross an overhang upside down. Many fall and begin again. The whole way takes nearly ten hours. Only small ones do it: a fish twice as long weighs about eight times as much, and its pads do not keep up.',
      ],
    },
    {
      title: 'Climbing with the mouth',
      text: [
        'The masters live in Hawaiʻi. The islands have five native stream fish, called ʻoʻopu. The young hatch in the streams, wash out to sea and come back as juveniles a few centimeters long. Between them and home stand the falls.',
        'There are two styles. ʻOʻopu ʻalamoʻo grips with a sucker made of its belly fins, lets go, throws itself up with a few beats of the tail and grips again. ʻOʻopu nōpili has a second sucker at the mouth, and moves the two in turn, like an inchworm. It is slow and it does not get tired. Falls of 100 m have been climbed that way.',
        'The first kind does no worse. It is found in the stream above [ʻAkaka Falls](akaka), which drops more than 130 m. A small shrimp, ʻōpae kalaʻole, gets past falls of 30 m and more. The one Hawaiian stream fish of the family that cannot climb stays near the sea.',
        'Nōpili eats by scraping algae off stones with the same movements of the jaw. Whether it learned to climb by eating or to eat by climbing has been studied with high-speed film. The answer is that one of the two was probably borrowed from the other, and nobody can tell which.',
      ],
    },
    {
      title: 'How a salmon jumps',
      text: [
        'A salmon has one way up, through the air. It was long said to jump from a standing start at the surface. When kokanee salmon were filmed under a small artificial fall whose height and flow could be changed, they did something else. They began deep, under the boil in the pool, bent into an S and came up swimming at full speed.',
        'They chose their moment as well. They jumped most where the pool was about as deep as the fall was high, and where the water came down steeply and not too fast. A fall with a shallow pool is a wall to them, even a low one.',
        'So what stops salmon is often not the height but [the pool](plunge-pool). The people who fished below [Celilo](celilo) and at Kettle Falls knew exactly where a tired fish would try again.',
      ],
    },
    {
      title: 'What a fall keeps apart',
      text: [
        'Fish that cannot climb are divided by a fall into two worlds. In Trinidad the big hunters stay below, and only guppies and one small killifish live above. The guppies upstream grow up later, get larger and have fewer, bigger young.',
        'To see whether the hunters were the cause, biologists carried guppies from below a fall to a stretch above it where there were none, and waited. In one river the males had changed after four years. In another, looked at after eleven, both sexes grew up later and larger, and the difference was inherited. Measured the way paleontologists measure it, this evolution ran at least ten thousand times faster than what is usually read from fossils.',
        'In New Zealand and Australia falls protect small native fish from trout that anglers brought in. Rangers there are now careful not to make waterfalls easier. Sometimes they build one.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'No fish climbs in the simulator. You can look at the problem from the fish’s side in [The Downstream Side](scene:The Downstream Side): turn [flow rate](control:flow) down until the wall beside the curtain is only wet, and that wet strip is the road.',
      ],
    },
  ],
  technical: [
    {
      title: 'Speed needed for a leap',
      text: [
        'Leave out drag, and a fish that reaches height h must leave the water as fast as a stone would arrive from that height: v is the root of 2gh. For 1.8 m that is 6 m/s. For 3.65 m, a figure often given as the limit for salmon, it is 8.5 m/s.',
        'Steelhead filmed in Canada left the water at 8.6 times their own length per second on average, at angles of 59 and 68 degrees. A fish 70 cm long does 6 m/s. Going up at 68 degrees, only 0.93 of that counts, and it gets to 1.6 m.',
      ],
      formula: 'free-fall',
    },
  ],
  diagram: 'pool',
  scenes: ['The Downstream Side'],
  see: ['plunge-pool', 'akaka', 'celilo', 'torrent-life', 'dams-and-returns'],
  sources: [
    { title: 'Fish climbing in the upper Congo Basin, first report for the shellear Parakneria thysi (2026)', publisher: 'Scientific Reports', url: 'https://www.nature.com/articles/s41598-026-42534-8' },
    { title: 'Shellears climb a Congo waterfall (2026)', publisher: 'NPR', url: 'https://www.npr.org/2026/04/05/nx-s1-5773315/shellear-climbing-fish-congo-waterfall' },
    { title: 'Native stream animals', publisher: 'Hawaiʻi Division of Aquatic Resources', url: 'https://dlnr.hawaii.gov/dar/habitat/about-streams/native-animals/' },
    { title: 'Lentipes concolor', publisher: 'FishBase', url: 'https://fishbase.se/summary/6343' },
    { title: 'Evolutionary novelty versus exaptation: oral kinematics in feeding versus climbing (2013)', publisher: 'PLOS ONE', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3537660/' },
    { title: 'Salmon jumping: behavior, kinematics and optimal conditions (2010)', publisher: 'Bioinspiration & Biomimetics', url: 'https://doi.org/10.1088/1748-3182/5/3/035006' },
    { title: 'Semi-Automated Inquiry of Fish Launch Angle and Speed (2023)', publisher: 'Fishes, MDPI', url: 'https://www.mdpi.com/2410-3888/8/10/476' },
    { title: 'Evaluation of the Rate of Evolution in Natural Populations of Guppies (1997)', publisher: 'Science, University of California copy', url: 'https://faculty.ucr.edu/~gupy/Reznick%20edit/Publications/Science1997.pdf' },
    { title: 'Managing Isolation: In-Stream Barriers to Exclude Introduced Trout (2025)', publisher: 'River Research and Applications', url: 'https://doi.org/10.1002/rra.4447' },
  ],
}

const torrent: Entry = {
  id: 'torrent-life',
  title: 'Living in the torrent',
  subject: 'life',
  summary: 'Suction cups with muscles, nets of silk, and a frog that shouts above human hearing.',
  text: [
    {
      title: 'A place nobody had looked',
      text: [
        'For a long time ecologists went round waterfalls. They sampled the river above and the river below, and assumed that nothing much could hold on in between. Then some of them learned to use ropes.',
        'Between 2022 and 2023 a team in Costa Rica collected from the faces of 38 waterfalls, eleven of them from a rope. They found caddisfly larvae at every single one, 10,642 animals in all. Some kinds that are rare in the country’s rivers were common on the falls. Two groups turned up only there.',
        'In the Australian Wet Tropics five falls were visited for more than a year. They held more species than bare bedrock and fewer than a stony riffle, and some that live nowhere else. The surprise was the floods. They hardly mattered. A big flood shoots out over the edge and passes in front of the wall. A drought does the damage, because an animal on a rock face has no gravel to hide in.',
      ],
    },
    {
      title: 'Six suction cups',
      text: [
        'The larva of the net-winged midge grazes on the film of algae in water that can run at 3 m/s. On its belly it has six suction cups, each worked by its own muscles. No other insect has anything like them.',
        'Larvae from mountain streams were set on a centrifuge until they slipped. On glass the best of them held 1,400 times their own weight. On rough stone, where a bathroom hook would drop off at once, they still held 240 times. Tiny spines on the disc touch down between the bumps. To walk, the larva opens a notch in the rim of a cup and lets the water in.',
      ],
    },
    {
      title: 'Fishermen and grazers',
      text: [
        'Caddis larvae do it with silk. They glue themselves down, and some spin a net and wait for the current to fill it. Blackfly larvae hang from a pad of silk and comb the water. Others wear a case. In Costa Rica the cases of animals from the spray had a shape of their own, unlike those of the same group in the river.',
        'A fall has no dead leaves to live on, since everything loose is gone in a second. In Borneo chemists traced the food by its carbon and found that it starts on the rock: a skin of algae, grazed by midges and mayflies, scraped off by floods, and caught by the filterers further down. A snail hunts them. So does the [dipper](birds-behind-falls), where there is one.',
      ],
    },
    {
      title: 'How to be heard',
      text: [
        'Falling water is loudest in the low notes. Frogs that call beside it have a problem, and three of them in Asia have moved their voices up. The concave-eared torrent frog of Huangshan in China sings partly in ultrasound, above 20,000 Hz. Only the males hear it that high. The females stop at 16,000.',
        'A frog in Borneo, Huia cavitympanum, goes further. Some of its calls are nothing but ultrasound. When these were played back beside a stream, males answered, and the people holding the loudspeaker heard only water.',
        'A small neighbor, Staurois parvus, uses its legs as well. It calls at 5,600 Hz, just clear of the roar, and then stretches a hind foot out to the side and spreads the toes. The skin between them is white. It is a wave, more or less.',
      ],
    },
    {
      title: 'The pool',
      text: [
        'Under the fall the water is full of air, never still, and often the deepest for a long way up and down. Fish that come up from below collect there because they cannot go on. Eawag, the Swiss water institute, calls the basin of the [Rhine Falls](rhine) the last stop for all migrating fish. In dry country such [a pool](plunge-pool) may be the only water left at the end of the season.',
        'How such a pool works as a whole, who eats whom and how much comes down from above, has hardly been studied. We looked and found lists, not budgets.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Crickets](app:crickets) has the night sounds of small animals and [Ripplez](app:ripplez) the surface of a pool. For the frogs’ problem, open [Falls](app:falls) on a loud scene and try to hum so that a friend can hear you. Low notes drown first.',
      ],
    },
  ],
  technical: [
    {
      title: 'What holds a larva',
      text: [
        'A suction cup does not pull. The air pushes, and at sea level it pushes with 101 kPa, about 0.1 N on every square millimeter. Under water the depth adds 10 kPa per meter. The larvae held 24 to 120 kPa when pulled straight off glass, depending on how many cups are counted as still attached. So they use most of what physics offers. One seemed to reach 228 kPa, more than a perfect vacuum gives. In air that cannot be. Under a wet seal without a single bubble it can, because water itself resists being pulled apart.',
      ],
    },
  ],
  diagram: 'pool',
  see: ['birds-behind-falls', 'fish-that-climb', 'sound', 'plunge-pool', 'moss-and-lichen'],
  sources: [
    { title: 'Waterfalls as a reservoir for caddisfly larvae (2025)', publisher: 'ZooKeys', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12712644/' },
    { title: 'Harsh habitats? Waterfalls and their faunal dynamics in tropical Australia (2016)', publisher: 'James Cook University', url: 'https://researchonline.jcu.edu.au/48340' },
    { title: 'Extreme suction attachment performance from specialised insects living in mountain streams (2021)', publisher: 'eLife', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8565926/' },
    { title: 'Macroinvertebrate trophic structure on waterfalls in Borneo (2017)', publisher: 'Marine and Freshwater Research', url: 'https://doi.org/10.1071/mf16373' },
    { title: 'Transcriptome analysis of high-frequency hearing in Odorrana tormota (2022)', publisher: 'BMC Genomics', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9004125/' },
    { title: 'Pure ultrasonic communication in an endemic Bornean frog (2009)', publisher: 'PLOS ONE', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2671607/' },
    { title: 'Multimodal communication in a noisy environment: Staurois parvus (2012)', publisher: 'PLOS ONE', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3360010/' },
    { title: 'Swim with the fish in the Rhine Falls basin (2024)', publisher: 'Eawag', url: 'https://eawag.ch/en/info/portal/news/news-detail/swim-with-the-fish-in-the-rhine-falls-basin' },
  ],
}

export const life: readonly Entry[] = [birds, moss, toad, garden, climbers, torrent]
