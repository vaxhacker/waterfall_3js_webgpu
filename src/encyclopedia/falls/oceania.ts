import type { Fall } from '../entry'

const sutherland: Fall = {
  id: 'sutherland',
  title: 'Sutherland Falls',
  subject: 'falls',
  summary: 'Three leaps from a hanging lake in Fiordland, 580 m in all.',
  place: 'Fiordland National Park, New Zealand',
  region: 'oceania',
  at: [-44.801, 167.732],
  river: 'From Lake Quill to the Arthur River',
  height: 580,
  drop: 248,
  notes: { drop: 'The middle leap, from one database' },
  kind: 'Tiered, three leaps',
  rock: 'Gneiss, granite and diorite',
  text: [
    {
      title: 'A lake on a ledge',
      text: [
        'Lake Quill lies in a bowl that ice scooped out high on the wall. Its water drops over the rim in three leaps, one straight after another, to the valley of the Arthur River. A small glacier feeds the lake, and so does the rain. Parts of this park get 9,000 mm a year. See [Hanging valleys](hanging-valley).',
      ],
    },
    {
      title: 'Climber and lake',
      text: [
        'Donald Sutherland and John Mackay were the first Europeans to see the falls, on 10 November 1880. For a time people believed they were the highest in the world. In 1888 the government paid for a track to them from Milford Sound and sent a party to measure them. That was the start of the Milford Track. Two years later the surveyor William Quill climbed up beside the falls, and the lake is named for him.',
      ],
    },
    {
      title: 'Whose country',
      text: [
        'This is Kāi Tahu country. Their name for Fiordland is Te Rua-o-te-Moko, and for Milford Sound, Piopiotahi. In their tradition Tū Te Rakiwhānoa carved the fiords with his adze, Te Hamo, and Piopiotahi was his last and best. The New Zealand Gazetteer lists no Māori name for the falls themselves.',
      ],
    },
    {
      title: 'Along the track',
      text: [
        'The side trip from the Milford Track takes about an hour and a half there and back. Walkers may meet kea, the mountain parrot, and the endangered whio, or blue duck. The forest is southern beech and podocarps, some of them more than 800 years old.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Sutherland Falls](scene:Sutherland Falls) is an interpretation. It has drizzle, cold ridges and a gust that throws spray back into the water. It shows one leap of the three.',
      ],
    },
  ],
  scenes: ['Sutherland Falls'],
  see: ['hanging-valley', 'angel', 'measuring', 'wallaman', 'names'],
  sources: [
    { title: 'Milford Track: Fiordland National Park, Fiordland region', publisher: 'Department of Conservation (New Zealand)', url: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/fiordland/places/fiordland-national-park/things-to-do/tracks/milford-track/' },
    { title: 'Great Walks Track Guide: Milford', publisher: 'Department of Conservation (New Zealand)', url: 'https://www.doc.govt.nz/globalassets/documents/parks-and-recreation/tracks-and-walks/fiordland/milford-track-walking-guide-brochure.pdf' },
    { title: 'Our picturesque heritage: 100 years of scenery preservation in New Zealand', publisher: 'Department of Conservation (New Zealand)', url: 'https://www.doc.govt.nz/documents/science-and-technical/ourpicturesqueheritageentire.pdf' },
    { title: 'Fiordland National Park', publisher: 'Department of Conservation (New Zealand)', url: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/fiordland/places/fiordland-national-park' },
    { title: 'Nature and conservation of Fiordland National Park', publisher: 'Department of Conservation (New Zealand)', url: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/fiordland/places/fiordland-national-park/about-fiordland-national-park/nature-and-conservation/' },
    { title: 'New Zealand Gazetteer (download, entries for Sutherland Falls and Mount Mackenzie)', publisher: 'New Zealand Geographic Board (Land Information New Zealand)', url: 'https://gazetteer.linz.govt.nz/gaz.csv' },
    { title: 'Sutherland Falls, Southland, New Zealand', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Sutherland-Falls-27' },
    { title: 'Te Wahipounamu – South West New Zealand, World Heritage Datasheet', publisher: 'UNEP-WCMC', url: 'http://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/te-wahipounamu-south-west-new-zealand/' },
    { title: 'Reimagining Piopiotahi (Te Karaka)', publisher: 'Te Rūnanga o Ngāi Tahu', url: 'https://ngaitahu.iwi.nz/opportunities-and-resources/publications/te-karaka/reimagining-piopiotahi/' },
    { title: 'Haerenga: Three weeks in Te Rua o te Moko (Te Karaka)', publisher: 'Te Rūnanga o Ngāi Tahu', url: 'https://ngaitahu.iwi.nz/opportunities-and-resources/publications/te-karaka/haerengathree-weeks-te-rua-o-te-moko/' },
    { title: 'A Milford Track walk', publisher: 'Otago Daily Times', url: 'https://www.odt.co.nz/news/a-milford-track-walk-r2u7x7ex' },
    { title: 'Sutherland Falls (photograph caption in Te Ara – the Encyclopedia of New Zealand, read through DigitalNZ\'s public record API)', publisher: 'Manatū Taonga, Ministry for Culture and Heritage', url: 'https://api.digitalnz.org/v3/records.json?text=Quill+Sutherland&per_page=15' },
  ],
}

const wallaman: Fall = {
  id: 'wallaman',
  title: 'Wallaman Falls',
  subject: 'falls',
  summary: 'Australia’s highest single drop, off the edge of the tableland.',
  place: 'Girringun National Park, Queensland, Australia',
  region: 'oceania',
  at: [-18.592, 145.801],
  river: 'Stony Creek',
  height: 305,
  drop: 268,
  notes: { height: 'With the cascades above and below' },
  kind: 'Plunge',
  names: 'Understood to mean “that water”',
  text: [
    {
      title: 'The edge of the tableland',
      text: [
        'Streams have eaten back into Queensland’s high tableland from the coast and left deep gorges with falls at their heads. Stony Creek drops 268 m sheer at the end of one. It is usually called Australia’s highest single drop.',
      ],
    },
    {
      title: 'Whose country',
      text: [
        'The falls are on the traditional lands of the Warrgamay people. The name is understood to mean “that water”. The falls lie in the Wet Tropics World Heritage Area, listed in 1988.',
      ],
    },
  ],
  see: ['retreat', 'falling', 'sutherland', 'names'],
  sources: [
    { title: 'Significant Waterfalls (archived copy of 11 November 2020)', publisher: 'Geoscience Australia', url: 'https://web.archive.org/web/20201111000425/https://www.ga.gov.au/scientific-topics/national-location-information/landforms/significant-waterfalls' },
    { title: 'Wallaman Falls', publisher: 'Hinchinbrook Shire Council', url: 'https://www.hinchinbrook.qld.gov.au/The-Hinchinbrook-Way/Destinations/Wallaman-Falls' },
    { title: 'Australian Heritage Database: Wet Tropics of Queensland (place 105689)', publisher: 'Australian Government environment department', url: 'https://environment.gov.au/cgi-bin/ahdb/search.pl?mode=place_detail&place_id=105689' },
    { title: 'UNESCO open data, World Heritage List record 486: Wet Tropics of Queensland', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D486&limit=1' },
  ],
}

export const oceania: readonly Fall[] = [sutherland, wallaman]
