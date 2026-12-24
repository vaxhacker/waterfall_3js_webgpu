import { feet, type Fall } from '../entry'

const sutherland: Fall = {
  id: 'sutherland',
  title: 'Sutherland Falls',
  subject: 'falls',
  summary: 'Three leaps from a hanging lake in Fiordland, 580 m in all.',
  place: 'Fiordland National Park, New Zealand',
  region: 'oceania',
  at: [-44.801, 167.732],
  river: 'From Lake Quill to the Arthur River',
  height: feet(1904),
  drop: feet(815),
  notes: { drop: 'The upper leap, by the survey of 1888. A database puts the same figure in the middle.' },
  kind: 'Tiered, three leaps',
  rock: 'Gneiss, granite and diorite',
  text: [
    {
      title: 'A lake on a ledge',
      text: [
        'Lake Quill lies in a bowl that ice scooped out high on the wall. A small glacier drains into it, and so does the rain, up to 9,000 mm a year in this park. The way out is a slot in the rock about 90 m long and under 4 m wide at the bottom. From there the water goes over in three leaps, one straight after another: 248 m, 229 m and 103 m. Below runs the Arthur River, which Ngāi Tahu call Te Awa o Hine. See [Hanging valleys](hanging-valley).',
        'The rock is gneiss, granite and diorite, some of the hardest there is, so the shape the ice left is still sharp. The gneiss first rose about 350 million years ago. The valleys are much younger, the work of the last ice ages.',
      ],
    },
    {
      title: 'Carved from south to north',
      text: [
        'This is Kāi Tahu country, and they call it Te Rua-o-te-Moko. In their account the land was cut by Tū Te Rakiwhānoa, a master carver, with an adze named Te Hamo. He began at the southern end and got better as he worked north. The last fiord was his best, and that is Piopiotahi, Milford Sound. The trails and camps of his descendants were here long before any prospector. No Māori name for the falls themselves is recorded in the New Zealand Gazetteer.',
      ],
    },
    {
      title: 'Five thousand feet, then 1,904',
      text: [
        'Donald Sutherland was looking for gold. On 10 November 1880 he and John Mackay became the first Europeans to see the falls. He put them at 4,000 to 5,000 feet, and people took it for a traveler’s tale. Then others saw them too, and the rumor grew that the highest waterfall in the world stood behind Milford Sound.',
        'In 1888 Otago’s chief surveyor, C. W. Adams, went to settle it. His men cut sight lines through the bush. On the last days of the work breakfast was a small plateful of porridge and lunch was broken biscuit. The answer was 1,904 feet, 580 m, and it still stands. Two firms of photographers had come along, and Adams did not enjoy their company. In the group portrait he sits in the boat with his head on his hand. One of the assistants wrote that between exposures “a chorus of slaps” went up. That was the sandflies.',
        'What pleased Adams was the [bow](spray-bow). Close to the pool it was almost a full circle, and it shrank as he walked into it, until it hung in front of his face, a ring a yard across.',
      ],
    },
    {
      title: 'Quill goes up',
      text: [
        'On 9 March 1890, a Sunday, a young surveyor left his hut after breakfast with a billhook, an alpenstock, a rope and a piece of calico with his name on it. William Quill climbed the wall beside the falls in three and a half hours. He reported smooth granite, scrub he had to creep through, and spray that came down like rain. At the foot of the upper leap he found something no one could have seen from below. The water does not jump again at once. It runs some 40 m down a chute first.',
        'From the top he saw a lake about a mile wide, and it has his name now. He planted the calico and was back down in two and a half hours “without a scratch or bruise”. Ten months later he went alone to look over the edge of Gertrude Saddle, a few valleys away, and did not come back. His two brothers searched for 42 days.',
      ],
    },
    {
      title: 'The track',
      text: [
        'The track cut for the surveyors and the first tourists became the Milford Track. Since 1889 people have been guided along it. The falls are a side trip of an hour and a half there and back, on the third day. Along the rivers lives the whio, the blue duck, whose drake whistles its Māori name. The kea, a mountain parrot, will entertain you while another kea opens your pack.',
        'The title of highest in the world is long gone, to [Angel Falls](angel) among many. Even highest in New Zealand is disputed. Browne Falls, also in Fiordland, is claimed as taller. Whether it counts depends on how steep a fall has to be. See [Measuring a waterfall](measuring).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Sutherland Falls](scene:Sutherland Falls) is an interpretation. The scene has drizzle, cold ridges and one leap of the three. Turn up [Gust](control:gust) and the wind lifts the spray and throws it back into the water, the thing that made Quill keep his distance. Turn it off, bring out the [sun](control:sun) behind you, and look for Adams’s ring.',
      ],
    },
  ],
  technical: [
    {
      title: 'Three small falls or one big one',
      formula: 'free-fall',
      text: [
        'Without air, water would reach the foot of a 580 m drop after 10.9 s, at 384 km/h. But it stops twice. The upper leap alone takes 7.1 s and ends at 251 km/h, the middle one 6.8 s and 241 km/h, the lower one 4.6 s and 162 km/h. That is 18.5 s in all, with the chute not counted. Real water breaks into drops and is slower, as [Falling water](falling) explains.',
        'Quill guessed that the chute drops one foot in sixteen. Over 40 m that is 2.5 m. Next to 580 it is nothing, but it is why a purist can count three waterfalls here.',
      ],
    },
  ],
  scenes: ['Sutherland Falls'],
  see: ['hanging-valley', 'angel', 'measuring', 'wallaman'],
  sources: [
    { title: 'Milford Track: Fiordland National Park, Fiordland region', publisher: 'Department of Conservation (New Zealand)', url: 'https://www.doc.govt.nz/parks-and-recreation/places-to-go/fiordland/places/fiordland-national-park/things-to-do/tracks/milford-track/' },
    { title: 'Our picturesque heritage: 100 years of scenery preservation in New Zealand', publisher: 'Department of Conservation (New Zealand)', url: 'https://www.doc.govt.nz/documents/science-and-technical/ourpicturesqueheritageentire.pdf' },
    { title: 'New Zealand Gazetteer (download, entries for Sutherland Falls and Mount Mackenzie)', publisher: 'New Zealand Geographic Board (Land Information New Zealand)', url: 'https://gazetteer.linz.govt.nz/gaz.csv' },
    { title: 'Sutherland Falls, Southland, New Zealand', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Sutherland-Falls-27' },
    { title: 'Te Wahipounamu – South West New Zealand, World Heritage Datasheet', publisher: 'UNEP-WCMC', url: 'http://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/te-wahipounamu-south-west-new-zealand/' },
    { title: 'Reimagining Piopiotahi (Te Karaka)', publisher: 'Te Rūnanga o Ngāi Tahu', url: 'https://ngaitahu.iwi.nz/opportunities-and-resources/publications/te-karaka/reimagining-piopiotahi/' },
    { title: 'Great Walks Track Guide: Milford', publisher: 'Department of Conservation (New Zealand)', url: 'https://www.doc.govt.nz/globalassets/documents/parks-and-recreation/tracks-and-walks/fiordland/milford-track-walking-guide-brochure.pdf' },
    { title: 'Haerenga: Three weeks in Te Rua-o-te-Moko (Te Karaka)', publisher: 'Te Rūnanga o Ngāi Tahu', url: 'https://ngaitahu.iwi.nz/opportunities-and-resources/publications/te-karaka/haerengathree-weeks-te-rua-o-te-moko/' },
    { title: 'The Sutherland Fall Expedition, Milford Sound, October 1888', publisher: 'Museum of New Zealand Te Papa Tongarewa', url: 'https://collections.tepapa.govt.nz/object/23968' },
    { title: 'Return of the explorers (Otago Daily Times, 31 October 1888)', publisher: 'National Library of New Zealand, via DigitalNZ', url: 'https://digitalnz.org/records/23921389' },
    { title: 'Sutherland Waterfall, with Quill’s letter to Adams (Star, 9 March 1903)', publisher: 'National Library of New Zealand, via DigitalNZ', url: 'https://digitalnz.org/records/15525981' },
    { title: 'The fate of Mr William Quill (Otago Witness, 26 March 1891)', publisher: 'National Library of New Zealand, via DigitalNZ', url: 'https://digitalnz.org/records/9571656' },
    { title: 'A Milford Track walk', publisher: 'Otago Daily Times', url: 'https://www.odt.co.nz/news/a-milford-track-walk-r2u7x7ex' },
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
  drop: [268, 278],
  notes: { height: 'With the cascades above and below', drop: 'The national survey and the council give 268 m, the federal heritage listing 278.' },
  kind: 'Plunge',
  names: 'Understood to mean “that water”',
  text: [
    {
      title: 'An edge that walks inland',
      text: [
        'When the eastern side of Australia broke away and the sea came in, a steep new edge was left on the land. Short, steep rivers went to work on it. Bit by bit the edge moved west as a long escarpment, and the coastal plain and the shelf under the Coral Sea are what it left behind. That took about 50 million years.',
        'The big rivers cut back faster than the edge between them. The Herbert River, a short way off, has eaten a long gorge into the tableland, and small streams end where the gorges begin. Stony Creek is one of them. It comes to the rim and drops 268 m in one piece. A [hanging valley](hanging-valley) usually needs a glacier. A river that outruns its neighbors will do as well.',
      ],
    },
    {
      title: '268, 278 or 305',
      text: [
        'The council and the national survey give the leap 268 m, the federal heritage listing 278 m. With the cascades above and below, the survey counts 305 m.',
        'The title at stake is Australia’s highest waterfall. Wollomombi Falls in New South Wales is the rival. One database adds the cascades above Wollomombi to its height and refuses to add the ones below Wallaman, because they are too far downstream. So one fall wins or the other, and no water has moved. For a single drop nobody argues: it is Wallaman. The survey goes on to quote those who point across the Tasman Sea to Browne Falls, said to be 836 m, whenever an Australian says “highest in the Southern Hemisphere”. See [Measuring a waterfall](measuring).',
      ],
    },
    {
      title: 'Whose country',
      text: [
        'The falls are on the traditional lands of the Warrgamay people, also written Warrgamaygan. The council says that the name is understood to mean “that water”. The Warrgamay are one of nine groups in the Girringun Aboriginal Corporation, founded in 1996. It is named for Girringun, the ancestral creator of the Warrgamay and three of the other peoples, who gave the laws of marriage and hunting. The national park has the same name. Girringun Rangers help to keep the walking tracks at the falls.',
        'People lived in the rainforest of this coast all year round, at least for the last 5,000 years. Much of what they ate is poisonous. They knew at least 14 such plants, and how to grind, wash and cook each until it was food. The Wet Tropics joined the World Heritage List in 1988 for their nature. Australia’s own heritage list names the skill with poison as well.',
      ],
    },
    {
      title: 'Wet and dry',
      text: [
        'The creek never stops, but from November to April it is another creek. That is the rainy season, and the road can flood. The dry months give a thin fall and a clear view of the wall behind it. The council advises the morning, when the sun comes in and there is a [bow](spray-bow) in the spray.',
      ],
    },
  ],
  technical: [
    {
      title: 'How long the water is in the air',
      formula: 'drag',
      text: [
        'In a vacuum 268 m takes 7.4 s, and the water would land at 261 km/h. The other figure, 278 m, adds a tenth of a second. A drop 5 mm across cannot do that. Air holds it to about 9 m/s, and at that speed the way down takes 30 s. A real fall lies between the two. In the wet season a thick jet drags its own air along and comes down fast. In the dry months the creek has broken into drops long before the pool, and the wind decides where they land.',
      ],
    },
  ],
  see: ['sutherland', 'hanging-valley', 'measuring', 'retreat', 'akaka'],
  sources: [
    { title: 'Significant Waterfalls (archived copy of 11 November 2020)', publisher: 'Geoscience Australia', url: 'https://web.archive.org/web/20201111000425/https://www.ga.gov.au/scientific-topics/national-location-information/landforms/significant-waterfalls' },
    { title: 'Wallaman Falls', publisher: 'Hinchinbrook Shire Council', url: 'https://www.hinchinbrook.qld.gov.au/The-Hinchinbrook-Way/Destinations/Wallaman-Falls' },
    { title: 'Australian Heritage Database: Wet Tropics of Queensland (place 105689)', publisher: 'Australian Government environment department', url: 'https://environment.gov.au/cgi-bin/ahdb/search.pl?mode=place_detail&place_id=105689' },
    { title: 'UNESCO open data, World Heritage List record 486: Wet Tropics of Queensland', publisher: 'UNESCO', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D486&limit=1' },
    { title: 'Mountains, coast and shelf: history of erosion (W. Willmott and R. J. Beaman, 2008)', publisher: 'Deepreef Explorer', url: 'https://www.deepreef.org/wp-content/uploads/2008/01/MountainsCoasts2008.pdf' },
    { title: 'Spotlight on: Girringun Aboriginal Corporation', publisher: 'Office of the Registrar of Indigenous Corporations', url: 'https://www.oric.gov.au/publications/spotlight/girringun-aboriginal-corporation' },
    { title: 'Indigenous Land and Sea Rangers: Cardwell', publisher: 'Queensland Government', url: 'https://www.qld.gov.au/environment/plants-animals/conservation/community/land-sea-rangers/locations/cardwell' },
  ],
}

export const oceania: readonly Fall[] = [sutherland, wallaman]
