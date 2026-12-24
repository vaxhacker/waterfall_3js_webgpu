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
  see: ['sutherland', 'hanging-valley', 'measuring', 'retreat', 'akaka', 'jim-jim'],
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

const horizontalFalls: Fall = {
  id: 'horizontal-falls',
  title: 'Horizontal Falls (Garaan-ngaddim)',
  subject: 'falls',
  summary: 'A waterfall made of tide, which lies on its side and turns around every six hours.',
  place: 'Talbot Bay, Kimberley, Western Australia',
  region: 'oceania',
  at: [-16.38, 123.959],
  river: 'The Indian Ocean',
  height: 4,
  width: [6, 24],
  notes: { height: 'The most the sea stands higher on one side than on the other.', width: 'Two gaps. The state gives 24 and 6 m, the ship inspectors measured the narrow one at 7.5.' },
  kind: 'Tidal channel, two gaps',
  rock: 'Sandstone',
  names: 'Garaan-ngaddim, in the language of the Dambeemangarddee',
  text: [
    {
      title: 'A waterfall without a river',
      text: [
        'The tide on this coast goes up and down by as much as 11 m. Behind Talbot Bay lie two more bays, one behind the other, and the only way into each is a slot in a ridge of rock. The outer slot is some 24 m wide, the inner one six or seven. The sea outside rises faster than the water can get in through the slots. So it stands higher outside than inside, by up to 4 m, and pours through the gap like a river over a step. Six hours later the bays are full, the sea has dropped away, and it all comes out again the other way.',
        'It runs both ways twice a day, and for a while around each high and low water it does not run at all. No other fall in this book keeps a timetable that you can look up a year ahead. The app [orrery](app:orrery) has the moon that sets it.',
      ],
    },
    {
      title: 'Rock on edge',
      text: [
        'The sandstone here was laid down flat some 1,800 million years ago. About 540 million years ago the land was squeezed into folds, and at the falls the layers were tipped by 85 degrees. They stand like books on a shelf. The hard books are ridges now. The soft ones between them, old lava and siltstone, have been worn out and are the bays.',
        'It was a creek that cut the slots. It ran out to sea along cracks through the ridges, at a time when the shore was many tens of kilometers farther west. When the sea came up it drowned the creek and took over its gaps.',
      ],
    },
    {
      title: 'What the owners say',
      text: [
        'This is the country of the Dambeemangarddee. On the page of their corporation they tell visitors that Woongudd, the snake, shaped the place as it traveled through, and that you can see its scales in the rocks. “The Woongudd is the whirlpools at Garaan-ngaddim,” they write. “Woongudd is moving and creating when the salt waters are moving. When the tide slows, Woongudd is at rest.” Their old people went through the gaps only for a reason and at the right time, at neap tides, when the water is smooth. They ask you to be quiet there.',
        'What the tours sold was a ride through the gaps in a speedboat, and the more tide the better. The state’s own advice to skippers says that anyone thrown out will probably be held under, and that a rescue is unlikely to work. On 27 May 2022 a boat with 27 people on board hit the rock in the narrow gap at high speed, and many were badly hurt. The skipper and the company were convicted and fined in January 2025. The elders asked for an end to it in 2023. Visitors are welcome, they said, if it is done the right way. In April 2026 the state let the licensed boats go on through the wide gap until the end of the 2028 season. By then there are to be tours led by Dambimangari guides.',
      ],
    },
  ],
  technical: [
    {
      title: 'Four meters of sea',
      formula: 'drop-speed',
      text: [
        'A step of 4 m gives water a speed of 8.9 m/s, or 32 km/h, whether it falls straight down or slides through a gap. That is the reason why it looks like a waterfall.',
        'It does not take much of a delay to get there. A tide of 11 m that takes a little over six hours to rise goes up fastest halfway, by almost 2.8 m an hour. The bay behind only has to lag by an hour and a half.',
      ],
    },
  ],
  see: ['lobe', 'denmark-strait', 'white-water', 'falling', 'epupa', 'wallaman'],
  sources: [
    { title: 'Aardbulardoo ngayeye Garaan-ngaddim', publisher: 'Dambimangari Aboriginal Corporation', url: 'https://dambimangari.com.au/horizontal-falls/' },
    { title: 'Lalang-gaddam Marine Park, visitor guide', publisher: 'Department of Biodiversity, Conservation and Attractions, Western Australia', url: 'https://exploreparks.dbca.wa.gov.au/media/6226/download' },
    { title: 'Traditional Owner-led tourism championed at Garaan-ngaddim (14 April 2026)', publisher: 'Government of Western Australia', url: 'https://www.wa.gov.au/government/media-statements/Cook%20Labor%20Government/Traditional-Owner-led-tourism-championed-at-Garaan-ngaddim-20260414' },
    { title: 'Fact sheet: Talbot Bay', publisher: 'Department of Primary Industries and Regional Development, Western Australia', url: 'https://marinewaters.fish.wa.gov.au/resource/fact-sheet-talbot-bay/' },
    { title: 'Guilty pleas and convictions for master and company of Horizontal Falls boat crash (2025)', publisher: 'Australian Maritime Safety Authority', url: 'https://media.amsa.gov.au/media-release/guilty-pleas-and-convictions-master-and-company-horizontal-falls-boat-crash' },
    { title: 'Move to ban boats passing through Aussie tourist attraction (30 October 2023)', publisher: 'Yahoo News Australia', url: 'https://au.news.yahoo.com/move-to-ban-boats-passing-through-aussie-tourist-attraction-054152727.html' },
    { title: 'Boating guide: Horizontal Falls (2023)', publisher: 'Department of Transport, Western Australia', url: 'https://www.transport.wa.gov.au/mediaFiles/marine/MAC_G_Boating_Horizonal_Falls.pdf' },
    { title: 'Brief geology of Talbot Bay and Horizontal Falls', publisher: 'Go Horizontal Falls Tours', url: 'https://gohorizontalfallstours.com.au/?p=16143' },
  ],
}

const jimJim: Fall = {
  id: 'jim-jim',
  title: 'Jim Jim Falls',
  subject: 'falls',
  summary: 'Kakadu’s highest fall, which you can reach only when it has almost stopped.',
  place: 'Kakadu National Park, Northern Territory, Australia',
  region: 'oceania',
  at: [-13.2725, 132.8397],
  river: 'Jim Jim Creek',
  height: 200,
  kind: 'Plunge',
  rock: 'Sandstone',
  names: 'From andjimdjim, the water pandanus along the creek',
  text: [
    {
      title: 'Half a year each',
      text: [
        'When the falls run, nobody can get there. When the road opens, they stop. That is the whole difficulty with Jim Jim. They begin with the rains of the tropical summer, when the plain below goes under water, and for months the only people who see them are those who pay for a flight. Around the middle of July the creek gives out. Then you can drive 50 km of track, climb over boulders through the forest and stand at a deep pool, with cliffs of 200 m all around and a trickle where the falls were.',
        'Before anyone may swim, rangers check the pool for crocodiles, which can come up with the flood. That usually takes until June or July.',
      ],
    },
    {
      title: 'An old coast',
      text: [
        'The wall is the edge of the Arnhem Land plateau. Its rock is sand that a huge river left behind some 1,700 million years ago. 140 million years ago there was a shallow sea in front of it. Then the plain was sea floor and this was the cliff that the waves broke on. The sea left. The cliff is still there.',
        'The trees in the gorge are anbinik, the giants of the stone country. The rainbow pitta lives in their shade and the white-lined honeyeater in their crowns. Water monitors chase fish in the creek and then lie on a boulder in the sun. Late in the year, when the chicks have flown, a pair of peregrine falcons has the gorge to itself.',
      ],
    },
    {
      title: 'Leichhardt at the edge',
      text: [
        'In November 1845 Ludwig Leichhardt came across the plateau from the other side, almost fourteen months after he had set out from the Darling Downs, with footsore horses and two bullocks left. On the 17th the party stopped “on the brink of a deep precipice”. Below lay a green valley with a river in it. For three days they looked for a way down. He wrote that the boldest chamois hunter would not have tried it.',
        'On the 20th they made it, down a slope where the sandstone had granite under it. At the bottom he turned around. “The creek formed a fine waterfall of very great height,” he wrote, “like a silver belt between rich green vegetation.” There had been a heavy storm in the night. He reckoned his longitude at 132° 50′ east, and that is where Jim Jim Falls is. It may have been another creek all the same. In 2007 two walkers found the letters LL cut into a tree near the falls and thought they were his.',
        'The day after, four men of the country came to the camp and gave him red ochre and a spear. He gave them nails and his geological hammer.',
      ],
    },
    {
      title: 'Closed',
      text: [
        'The falls have been shut to visitors all through 2026. Cyclones had wrecked the track. The traditional owners asked the park not to let anyone in until the road was safe, and the park agreed. It is to open again for the dry season of 2027.',
      ],
    },
  ],
  technical: [
    {
      title: 'Down the wall',
      formula: 'free-fall',
      text: [
        'A stone from the lip would be down after 6.4 s, at 226 km/h. Water is slower. At the end of the season, when only a thin strand is left, most of it never arrives as a strand at all. See [Falling water](falling).',
      ],
    },
  ],
  see: ['seasons', 'wallaman', 'darbat', 'jog', 'kalambo', 'plunge-pool'],
  sources: [
    { title: 'Jim Jim Falls', publisher: 'Parks Australia', url: 'https://kakadu.gov.au/things-do/activities/waterfalls/jim-jim-falls/' },
    { title: 'Jim Jim plunge pool walk', publisher: 'Parks Australia', url: 'https://kakadu.gov.au/things-do/activities/walks/jim-jim-plunge-pool-walk/' },
    { title: 'Geology of Kakadu', publisher: 'Parks Australia', url: 'https://kakadu.gov.au/discover/nature/geology/' },
    { title: 'Jim Jim and Twin Falls area to remain closed in 2026 (1 June 2026)', publisher: 'Parks Australia', url: 'https://kakadu.gov.au/news/jim-jim-and-twin-falls-area-remain-closed-2026/' },
    { title: 'Ludwig Leichhardt, Journal of an Overland Expedition in Australia (1847)', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/files/5005/5005.txt' },
    { title: 'Darwin team on hunt for Leichhardt’s last camp (31 October 2008)', publisher: 'Charles Darwin University', url: 'https://ext.cdu.edu.au/newsroom/a/2008/Pages/081031leichhardt-last-camp.aspx.html' },
    { title: 'Jim Jim Falls', publisher: 'Kakadu Tourism', url: 'https://kakadutourism.com/see-and-do/attractions/jim-jim-falls' },
  ],
}

const huka: Fall = {
  id: 'huka',
  title: 'Huka Falls',
  subject: 'falls',
  summary: 'New Zealand’s longest river, squeezed through a slot of glued sand.',
  place: 'Taupō, New Zealand',
  region: 'oceania',
  at: [-38.6509, 176.09],
  river: 'Waikato',
  height: 11,
  width: 15,
  flow: [160, 220],
  notes: { flow: 'A geologist gives 160 as the average, most travel pages 220. Gates at the lake decide.' },
  kind: 'Chute through a slot',
  rock: 'Lake sediment hardened with silica',
  names: 'From the Māori word for foam',
  text: [
    {
      title: 'A river in a corridor',
      text: [
        'The Waikato leaves Lake Taupō 100 m wide and in no hurry. Eight kilometers on it comes to a bar of hard rock, and the only way through is a slot 15 m wide and 10 m deep. It takes the slot at a run, turns white and blue, and shoots out over the end. The drop is no more than 11 m. Nobody comes for the height. On an average day some 200 tons of water go through every second, in a bed that you could throw a stone across.',
      ],
    },
    {
      title: 'Glue',
      text: [
        'There was a larger lake here between 200,000 and 70,000 years ago. Its floor of sand and gravel would be no match for a river like this. But hot water came up through it, as it still does all around Taupō, and left silica in the pores. In places that set the sand like concrete. The river cuts down through the soft beds and gets stuck on the hard ribs. One rib makes the walls of the slot, and another the lip of the falls.',
        'Then came the Oruanui eruption, about 25,500 years ago, one of the most violent of the last 70,000 years. Geologists think that it blocked the outlet of the lake. When the plug gave way, 20,000 to 40,000 m³/s may have come down this valley, more than a hundred Waikatos at once.',
      ],
    },
    {
      title: 'The canoe',
      text: [
        'In 1873 a newspaper writer who signed himself Pakeha came here with some friends and an old Māori man who showed them the way. They went the last stretch by canoe. Then they lay in the grass below the falls, lit their pipes, and the old man told what had happened eight or more generations before.',
        'A man from Taupō went down to Whanganui and met a chief there who was given to bragging. We have falls and rapids in my country too, said the chief, and I have eaten them all. I will come and show you how to eat the Huka. He came with seventy men. They took a big canoe, and the man from Taupō had to come along in the bow. People stood on both sides of the slot to watch. The first wave went well. The paddlers jumped up and shouted. But the Taupō man was afraid, and just before the white water he leaped onto a small ledge and held on to a tree there. The canoe went into the foam, struck the rock and broke, and all the others went down where the sticks go down that you throw in.',
        'When the river is very low, said the old man, you can still see the bow of the canoe, stuck between the rocks. And there is its spirit, now, that color in the spray. The writer knew what a [rainbow](spray-bow) is and for once kept it to himself.',
        'Four months later another paper had the story with seventeen men in place of seventy. It is not a story that Taupō tells against itself.',
      ],
    },
    {
      title: 'The tap',
      text: [
        'Since the 1940s there have been six gates across the river in the town of Taupō. The power company opens and closes them for the stations farther down, and the falls get what that leaves. Kayakers read the numbers. Between 50 and 150 m³/s some of them run the slot. Above 130, one of them writes, it gets “a bit gnarly”. There is always an audience on the footbridge.',
      ],
    },
  ],
  technical: [
    {
      title: 'What 15 meters do',
      formula: 'discharge',
      text: [
        'If the slot were full to its 10 m and the river ran at the same speed everywhere, 160 m³/s would need only 1.1 m/s, a stroll. It is far faster than that, so it cannot be full. The bed is steep and the water rushes down it as a thinner, quicker layer. At 10 m/s it would stand only about 1 m deep. The travel pages say that at 220 m³/s it would fill an Olympic pool in 11 seconds. It checks out: that is 2,420 m³, and a pool of 50 by 25 by 2 m holds 2,500.',
        'At average flow the 11 m are worth 17 to 24 MW. In 1903 the finance minister told parliament that he had a first report on the power of the Huka Falls and other rivers. The power stations were built farther down.',
      ],
    },
  ],
  see: ['white-water', 'discharge', 'niagara', 'rhine', 'spray-bow', 'murchison'],
  sources: [
    { title: 'Class 5: geology for kayakers. Huka Falls (2016)', publisher: 'Geological Digressions', url: 'https://geological-digressions.com/?p=693' },
    { title: 'Taupō supervolcano and caldera', publisher: 'Te Papa Tongarewa', url: 'https://www.tepapa.govt.nz/discover-collections/read-watch-play/science-and-nature/taupo-supervolcano-and-caldera' },
    { title: 'Huka Falls Lookout Walk', publisher: 'Department of Conservation, New Zealand', url: 'https://doc.govt.nz/parks-and-recreation/places-to-go/central-north-island/places/taupo-area/things-to-do/huka-falls-lookout-walk' },
    { title: 'The Taupō Control Gates', publisher: 'Mercury', url: 'https://www.mercury.co.nz/about-us/renewable-energy/hydro-generation/taupo-control-gates' },
    { title: 'A visit to the Huka Falls (Colonist, 21 October 1873)', publisher: 'National Library of New Zealand, via DigitalNZ', url: 'https://digitalnz.org/records/5323533' },
    { title: 'Taupo and the hot springs (Wanganui Herald, 23 February 1874)', publisher: 'National Library of New Zealand, via DigitalNZ', url: 'https://digitalnz.org/records/24956044' },
    { title: 'Financial statement (Colonist, 12 August 1903)', publisher: 'National Library of New Zealand, via DigitalNZ', url: 'https://digitalnz.org/records/13438688' },
    { title: 'Huka Falls', publisher: 'Destination Great Lake Taupō', url: 'https://lovetaupo.com/en/discover/highlights/huka-falls' },
  ],
}

export const oceania: readonly Fall[] = [sutherland, wallaman, horizontalFalls, jimJim, huka]
