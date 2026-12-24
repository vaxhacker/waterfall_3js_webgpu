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
        'The causes are largely unknown. Two are suspected: fewer flying insects, and less snow. A swift needs its water to run until September, and in a [warmer mountain](warming-climate) the melt ends sooner.',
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

export const life: readonly Entry[] = [birds]
