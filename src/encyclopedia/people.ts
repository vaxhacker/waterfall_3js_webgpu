import type { Entry } from './entry'

const stunts: Entry = {
  id: 'stunts',
  title: 'Over the edge on purpose',
  subject: 'people',
  summary: 'A mill hand, a widow, a rubber ball and the arithmetic of landing.',
  text: [
    {
      title: 'The first crew were animals',
      text: [
        'In September 1827 some hotel owners at [Niagara](niagara) bought an old schooner, the Michigan, dressed it as a pirate ship and sent it over the Horseshoe with animals on board. They had promised ferocious beasts. The crowd of about 10,000 got a buffalo, two small bears, two raccoons, a dog and a goose. The bears jumped off in the rapids and swam to Goat Island. Of the others, only the goose came out below.',
        'The hotels did good business. Everything that followed at Niagara grew from that.',
      ],
    },
    {
      title: 'Some things can be done as well as others',
      text: [
        'Sam Patch worked in the cotton mills beside the falls of Pawtucket, where the bolder hands jumped into the river for fun. He was better at it than anyone and in 1827 began to do it in public, at Passaic Falls in New Jersey. His slogan was “Some things can be done as well as others”. In October 1829 he jumped at Niagara from a platform tied to Goat Island, by his own account 120 to 130 feet up.',
        'A month later he climbed a scaffold at the Genesee Falls in Rochester. The day was Friday the thirteenth. The posters said “Sam’s last jump”, meaning the last of the season. He told the crowd that neither Napoleon nor Wellington could have done it. A third of the way down his body tipped and his arms came loose. A farmer found him in March, when he broke the river ice to water his horses.',
      ],
    },
    {
      title: 'Rope and stove',
      text: [
        'The rope walkers never crossed the falls. Their ropes hung over the gorge downstream, where the wind was kinder and tickets could be sold on both banks. Blondin walked it in 1859 with a pole of 18 kg. In August he carried his manager over on his back. He also took a stove out and cooked an omelet.',
        'His rival Farini answered with a washtub. He drew up water from the river and did the laundry. In 1876 Maria Spelterini became the only woman of that age to cross on a rope. She did it again with peach baskets on her feet, then blindfolded, then with her wrists and ankles in irons, all in the same month. After that she vanishes from the record.',
      ],
    },
    {
      title: 'Annie Taylor',
      text: [
        'The first person to go over in a barrel and live was a widow of 63 who had taught dancing. Annie Edson Taylor drew the barrel herself. It was oak, with a harness, cushions and an anvil bolted to the bottom to keep it upright. A bicycle pump filled it with air. On 24 October 1901 a rowing boat let her go above the Horseshoe.',
        'She came out with a cut on the head and said that she would rather face a cannon than do it again. She had hoped to live on the fame and did not. There is a story that she took her cat along. She posed with a kitten for the photographs and most likely went alone.',
      ],
    },
    {
      title: 'The anvil and the turtle',
      text: [
        'Charles Stephens, a barber from Bristol and father of eleven, came in 1920. Two men who knew the river begged him to send the barrel over empty first. He refused and tied an anvil to his feet. When the barrel struck, the anvil went through the bottom and took him with it.',
        'Jean Lussier read about it while working in a grocery, and thought. In 1928 he went over in a rubber ball 1.8 m across, lined with 32 inner tubes, and climbed out well. George Stathakis built a barrel of wood and steel in 1930. It survived without damage, but it was held behind the falls for most of a day, and he had air for eight hours. He had brought a pet turtle. The turtle lived.',
      ],
    },
    {
      title: 'The one who had no plan',
      text: [
        'On 9 July 1960 a boat engine failed above the Horseshoe and three people went into the water. The man who owned the boat was swept over and died. A girl of 17 was pulled out just above the edge. Her brother, seven years old and in a life jacket, went over the falls and was picked up below by the Maid of the Mist. He was the first known to survive it with nothing around him.',
        'Stunts at Niagara are now an offence. The man who came down safely in a ball in 1961 was met by a policeman, and fined 100 dollars and 13 for the costs.',
      ],
    },
    {
      title: 'Feet, boats and foam',
      text: [
        'Elsewhere the sport went on. In 2009 a kayaker ran Palouse Falls in Washington State and came up below with his boat. The state park gives the height as 198 feet. His crew let down a rope and prefer to say at least 186. In 2015 a jumper went from a platform beside a fall at Maggia in Switzerland, 58.8 m above the pool, and Guinness has that as the highest jump from a cliff.',
        'Water at the foot of a fall is full of air. It gives way more easily than still water, and it also holds a swimmer up less well. [Plunge pools](plunge-pool) have hidden rocks and currents that go down. [Most people who die at waterfalls](waterfall-safety) had no plan to jump.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Niagara · Horseshoe Falls](scene:Niagara · Horseshoe Falls) has no barrel, no rope and no goose. To send something harmless over the lip, put a stone up there in [Boulder](app:boulder).',
      ],
    },
  ],
  technical: [
    {
      title: 'The speed at the bottom',
      formula: 'free-fall',
      text: [
        'At the Horseshoe the drop is about 51 m. With no air in the way that takes 3.2 s and ends at 31.6 m/s, or 114 km/h. A heavy barrel comes close to it.',
        'From 58.8 m the same sum gives 3.5 s and 122 km/h, which agrees with the 123 km/h reported from Maggia.',
      ],
    },
    {
      title: 'The room you need to stop',
      text: [
        'To lose 31.6 m/s evenly over 5 m of water takes a mean slowing of 31.6² / (2 × 5) = 100 m/s², about ten times the pull of gravity. Over half a meter it is a hundred times. That is the difference between a deep pool and a rock, and it is what Lussier’s inner tubes were for.',
      ],
    },
    {
      title: 'Left out',
      text: [
        'The slowing is not even. Most of it comes in the first moment of contact, and it matters a great deal which part of the body arrives first.',
      ],
    },
  ],
  scenes: ['Niagara · Horseshoe Falls'],
  see: ['niagara', 'waterfall-safety', 'plunge-pool', 'falling'],
  sources: [
    { title: 'Daredevils of Niagara Falls, a history', publisher: 'Niagara Frontier', url: 'https://www.niagarafrontier.com/devil_frame.html' },
    { title: 'The Wonderful Leaps of Sam Patch', publisher: 'American Heritage', url: 'https://www.americanheritage.com/wonderful-leaps-sam-patch?page=2' },
    { title: 'Over the Falls in a Barrel', publisher: 'American Heritage', url: 'https://www.americanheritage.com/content/over-falls-barrel' },
    { title: 'The Daredevils of Niagara Falls', publisher: 'Library of Congress, Headlines and Heroes', url: 'https://blogs.loc.gov/headlinesandheroes/2019/09/the-daredevils-of-niagara-falls/' },
    { title: 'Palouse Falls plunge revealed in video (2009)', publisher: 'The Spokesman-Review', url: 'https://www.spokesman.com/stories/2009/may/15/palouse-falls-plunge-revealed-video' },
    { title: 'Daredevil Laso Schaller’s 192 foot cliff jump into a natural pool', publisher: 'Laughing Squid', url: 'https://laughingsquid.com/?p=513027' },
    { title: 'Highest cliff jump', publisher: 'Guinness World Records', url: 'https://www.guinnessworldrecords.com/world-records/407825-highest-cliff-jump' },
  ],
}

const safety: Entry = {
  id: 'waterfall-safety',
  title: 'How falls kill, and how they are kept safe',
  subject: 'people',
  summary: 'Wet rock, cold water, loose stones and the small matter of the edge.',
  text: [
    {
      title: 'Mostly it is the rock',
      text: [
        'The height kills more people than the water does. In a study of 27 falls in North Carolina over 13 years, two thirds of the accidents ended in a death, and fewer than one in five of the dead had drowned. Of all the victims 83 percent were male, and more than half were between 19 and 29.',
        'The place to be careful is the top. The river there often looks shallow and slow, the rock is polished and wet, and nothing in the view says how near the lip is.',
      ],
    },
    {
      title: 'The guardrail at Vernal Fall',
      text: [
        'Above Vernal Fall in [Yosemite](yosemite) lies a green pool that looks made for a swim. In July 2011 three people climbed over the rail there. One slipped, two reached out, and all three went over the edge. The sign on the bank had a picture of exactly that.',
        'Water accidents are the second most common cause of death in the park. The rangers advise people to treat the bank of a river like the edge of a cliff.',
      ],
    },
    {
      title: 'What the pool does',
      text: [
        'Falling water dives, runs along the bottom and comes up some way off. At the surface a part of it flows back toward the fall. Anything that floats is carried in, pushed under and brought round again. Behind a low dam, where the same roller stretches from bank to bank, engineers call it the drowning machine. In the United States such dams drown about 50 people a year.',
        'The white water is also thin. It is full of air, so it carries less. A strong swimmer sinks deeper in foam than in a lake, and pushes against less.',
      ],
    },
    {
      title: 'Cold comes first',
      text: [
        'Meltwater is cold in the hottest week of summer. The first thing it does is make you gasp. Breathing runs wild for two or three minutes, and one of those gasps may be under water. The shock from water of 10 to 15 °C can be as bad as from water near freezing. It begins well above that.',
      ],
    },
    {
      title: 'Sacred Falls',
      text: [
        'Kaliuwaʻa, called Sacred Falls in English, stands at the end of a narrow gorge on Oʻahu. On 9 May 1999, Mother’s Day, about 38 cubic meters of weathered rock came off the wall some 150 m above a crowd at the pool. That is a few truckloads. Eight people died.',
        'Eight days later two geologists flew up the valley to look. They found nothing to blame: no quake, no storm, no low helicopter. The slope had simply been wearing out, as the walls of such valleys do. One lesson, they wrote, was how little rock it takes when a narrow place is full of people. The park has been closed ever since, and the state still fines people who go in.',
        'The same process [moves a waterfall upstream](retreat). A gorge with a fall at its head is a place where the rock is coming down. It is a question of when.',
      ],
    },
    {
      title: 'Fences, steps and pictures',
      text: [
        'Kaaterskill Falls in New York State now has more than 100,000 visitors a year, about ten times as many as 25 years before. Rangers there counted 39 accidents between 1998 and 2015, five of them fatal. After two deaths in the summer of 2014 the state built stone steps, a platform and a rail. Swimmers must stay six feet from the edge. The steps are there for a reason. Without a path, visitors had each scrambled up the slope their own way until it slid under their feet.',
        'Photographs have changed the pattern. Across several studies of accidents with selfies the commonest cause of death was a fall from a height, and drowning came second. The average age was about 23.',
        'At [Niagara](niagara) engineers bored into the flanks of the American Falls around 1970 and set instruments in the rock to feel it move. Their report compared nine ways to protect visitors, from the instruments alone to moving the railings back 45 to 75 m and closing the lower paths for good.',
      ],
    },
    {
      title: 'If you go',
      text: [
        'Stay off wet rock near the lip. Do not wade above a fall, however slow it looks. Look up before you sit down, and do not have lunch under the cliff. Go back when the water turns brown or rises. If someone falls in, throw something that floats and stay out yourself.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'This is the only kind of fall you can lean over without a rail. Fly the camera to the lip of [Yosemite Falls](scene:Yosemite Falls) and look down, then turn up [Flow rate](control:flow) and see how little the surface changes.',
      ],
    },
  ],
  technical: [
    {
      title: 'Speed for small heights',
      formula: 'free-fall',
      text: [
        'A drop of 3 m ends at 7.7 m/s, or 28 km/h. From 10 m it is 14 m/s, or 50 km/h. The rocks at Sacred Falls fell free for the last 45 m or so. That alone gives 30 m/s, and the geologists estimated 30 to 46.',
      ],
    },
    {
      title: 'Lift in foam',
      text: [
        'Water holds a body up with the weight of what the body pushes aside. If a fifth of the space is air, that weight is a fifth less. A swimmer of 75 kg who just floated in the lake now has 0.2 × 75 = 15 kg to hold up by swimming.',
      ],
    },
  ],
  diagram: 'pool',
  scenes: ['Yosemite Falls'],
  see: ['stunts', 'plunge-pool', 'white-water', 'yosemite', 'retreat'],
  sources: [
    { title: 'Waterfall Mortality and Morbidity in North Carolina, 2001–2013', publisher: 'Wilderness and Environmental Medicine', url: 'https://doi.org/10.1016/j.wem.2014.07.005' },
    { title: 'Waterfalls: Falling Is Bad', publisher: 'American Alpine Institute', url: 'https://www.alpineinstitute.com/waterfalls-falling-is-bad/' },
    { title: 'Water safety in Yosemite', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/planyourvisit/watersafety.htm' },
    { title: 'Three Visitors Swept Over Vernal Fall', publisher: 'National Park Service', url: 'https://www.nps.gov/yose/learn/news/vfallsar11b.htm' },
    { title: 'Stream Slope as an Indicator for Drowning Potential at Low Head Dams', publisher: 'Water, MDPI', url: 'https://www.mdpi.com/2073-4441/15/3/512' },
    { title: 'Cold water hazards and safety', publisher: 'National Weather Service', url: 'https://www.weather.gov/safety/coldwater' },
    { title: 'Assessment of landslide hazards in Kaluanui and Maakua Gulches, Oahu, Hawaii', publisher: 'United States Geological Survey', url: 'https://pubs.usgs.gov/of/1999/ofr-99-0364/' },
    { title: 'Woman cited for entering Sacred Falls State Park (2025)', publisher: 'Hawaii Department of Land and Natural Resources', url: 'https://dlnr.hawaii.gov/blog/2025/02/14/nr25-24/' },
    { title: 'Kaaterskill Wild Forest, unit management plan amendment (2015)', publisher: 'New York State Department of Environmental Conservation', url: 'https://extapps.dec.ny.gov/docs/lands_forests_pdf/kaateramend.pdf' },
    { title: 'Lessons from one of the deadliest waterfalls in the Northeast', publisher: 'The Weather Channel', url: 'https://weather.com/safety/news/2020-06-29-lessons-one-deadliest-waterfalls-northeast' },
    { title: 'Selfie-related deaths and injuries in aquatic locations (2023)', publisher: 'Journal of Medical Internet Research', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10568398/' },
    { title: 'Preservation and enhancement of the American Falls at Niagara, appendix G', publisher: 'International Joint Commission', url: 'https://legacyfiles.ijc.org/publications/N7.pdf' },
  ],
}

const names: Entry = {
  id: 'names-and-neighbors',
  title: 'Names, gods and neighbors',
  subject: 'people',
  summary: 'Who lived beside the falls first, what they call them, and what they ask of them.',
  text: [
    {
      title: 'Already named',
      text: [
        'Hardly any large waterfall was ever discovered by an explorer. Somebody took them there. What the explorers brought was a second name, and for a long time it was the second one that got printed.',
        'David Livingstone was open about it. He was led to the great falls of the Zambezi in 1855 by people who had known them all their lives. He wrote down their name, Mosi-oa-Tunya, and what it meant: smoke does sound there. He also wrote down an older one, Shongwe, which he could not explain. Then he used what he called the same liberty as the others and named the falls [Victoria](victoria). It was, he added, the only English name he gave to any part of the country.',
        'He noticed something else. Three chiefs of the Batoka came to three places by the falls to pray and sacrifice, within the sound of the water and in sight of its bows. One of the places was the island on which he was standing.',
      ],
    },
    {
      title: 'The waterfall is the god',
      text: [
        'At [Nachi](nachi) in Japan stands a shrine without a shrine. A main hall would normally house the sacred object in which a god is present. Hirō-jinja has none. The object is the fall itself, 133 m high, and people bow straight to the water. The priests say that the god Ōnamuchi appeared here.',
        'By their tradition the older place of worship was at the foot of the fall, and the large shrine up the hill was built later, in the year 317. The monk Mongaku trained under a smaller fall just downstream, which has his name. Today you can drink from the pool. It is said to give long life.',
      ],
    },
    {
      title: 'Prayers in the mist',
      text: [
        'The falls of [Snoqualmie](snoqualmie) near Seattle are sacred to the Snoqualmie people, and their old burial ground lies above them. Michael Ross, vice-chair of the tribe, put it this way in 2019: “the mist from the falls is what transcends our prayers to the heavens, to the creator. It’s what heals us.” When a power station takes the river there is no mist, and that, he said, affects the prayers.',
        'The tribe lost its land in the 1800s. In 2019 it bought the ground around the falls for 125 million dollars, from another tribe that had planned houses there.',
      ],
    },
    {
      title: 'Turbulent waters',
      text: [
        'The great fall on the upper Mississippi is called Saint Anthony on the map. Father Hennepin named it in 1680, two years after he saw Niagara. In Dakota it is Owámniyomni, turbulent waters. Dakota people came there for ceremony. Women went to Spirit Island, in the spray below, to give birth.',
        'Later came mills, a concrete apron and a lock for ships. A Dakota-led organization is now turning two hectares beside the old lock back into a place with water, plants and room for ceremony.',
      ],
    },
    {
      title: 'A market at the falls',
      text: [
        '[Celilo](celilo) on the Columbia River was called Wyam, which some translate as the echo of falling water. For thousands of years people fished there with nets on long poles, and others came from far off to trade. Anyone without family to fish could take what they needed from the catch.',
        'On 10 March 1957 the gates of The Dalles Dam closed. Four and a half hours later the falls were under water. The government paid for the drowned fishing places. It did not buy the right to fish, which stands in the treaties of 1855 and is still used.',
      ],
    },
    {
      title: 'Places you do not enter',
      text: [
        'In the hills of Venda in South Africa the Ramunangi clan are the keepers of the Phiphidi waterfall. Offerings of beer and grain were made by the women elders, the makhadzi, on a rock above the fall and at the pool below, for rain, health and peace. The water spirits, zwidudwane, are said to live in the pool. Nobody else was allowed near either place, and the forest around them stayed whole.',
        'First came toilets and a picnic ground. In 2007 the rock above the fall was broken up to make concrete for a road, and in 2010 work began on a holiday lodge. The elders went to the High Court and won an order to stop it. It went on regardless. Researchers who interviewed people there wrote that it was the old rules that had kept the place rich in plants and animals.',
        'On Oʻahu older people who live near Sacred Falls told researchers that the English name should come off the signs. The proper one is Kaliuwaʻa. It is the place of Kamapuaʻa, who could be a man or a hog as he liked.',
      ],
    },
    {
      title: 'Second thoughts about names',
      text: [
        'Names are moving back. The world heritage list has both, Mosi-oa-Tunya / Victoria Falls. [Ban Gioc and Detian](ban-gioc-detian) are one waterfall with a border in it. The names in this book are the ones people are most likely to look up, and where we could find the first one from the people themselves, the article gives it.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator’s own scenes have made-up names and nobody’s god in them. The real ones carry the names on the map. In [Victoria Falls](scene:Victoria Falls), look for the bow that Livingstone says the chiefs prayed in sight of.',
      ],
    },
  ],
  scenes: ['Victoria Falls'],
  see: ['victoria', 'nachi', 'snoqualmie', 'celilo', 'nohkalikai', 'waterfall-safety'],
  sources: [
    { title: 'David Livingstone, Missionary Travels and Researches in South Africa (1857), chapter 26', publisher: 'Project Gutenberg', url: 'https://www.gutenberg.org/cache/epub/1039/pg1039.txt' },
    { title: '飛瀧神社（那智御瀧） (Hirō-jinja, the Nachi fall)', publisher: 'Kumano Nachi Taisha', url: 'https://kumanonachitaisha.or.jp/pavilion/waterfall/' },
    { title: 'Sacred Sites and Pilgrimage Routes in the Kii Mountain Range, evaluation', publisher: 'ICOMOS for UNESCO', url: 'https://whc.unesco.org/archive/advisory_body_evaluation/1142.pdf' },
    { title: 'Snoqualmie Tribe buys land around Snoqualmie Falls for $125 million', publisher: 'KUOW and Northwest Public Broadcasting', url: 'https://www.nwpb.org/2019/11/02/snoqualmie-tribe-buys-land-around-snoqualmie-falls-for-125-million/' },
    { title: 'About Owámniyomni Okhódayapi', publisher: 'Owámniyomni Okhódayapi', url: 'https://owamniyomni.org/about/' },
    { title: 'St. Anthony Falls', publisher: 'National Park Service', url: 'https://www.nps.gov/miss/planyourvisit/stanfall.htm' },
    { title: 'Celilo Falls', publisher: 'Columbia River Inter-Tribal Fish Commission', url: 'https://critfc.org/salmon-culture/tribal-salmon-culture/celilo-falls/' },
    { title: 'The Conflict between Preserving a Sacred Natural Site and Exploiting Nature for Commercial Gain: Phiphidi Waterfall', publisher: 'Sustainability, MDPI', url: 'https://www.mdpi.com/2071-1050/13/18/10476' },
    { title: 'He Wahi Moʻolelo no Kaluanui ma Koʻolauloa', publisher: 'Kumu Pono Associates', url: 'https://www.kumupono.com/wp-content/uploads/2021/03/OaKalu77_c-02252004.pdf' },
  ],
}

const mills: Entry = {
  id: 'mills-and-light',
  title: 'Mills, then light',
  subject: 'people',
  summary: 'Two thousand years of putting a wheel under it, from ship’s biscuit to arc lamps.',
  text: [
    {
      title: 'Sixteen wheels on a hill',
      text: [
        'The oldest big water works that we know of made its own waterfall. At Barbegal, near Arles in the south of France, Roman engineers brought an aqueduct to the edge of a hill in the second century and let the water down in two parallel stairs of eight mills each. What came off one wheel fell on the next.',
        'It could grind about 25 tonnes of flour a day, enough for 27,000 people. For a long time that settled it: bread for Arles. Then geologists looked at the lime that the water had left on the wood. It had grown in thin layers, one for every season, and the wood had rotted away inside it. The layers showed that every year, mostly in late summer and autumn, the mills stood still for months. A city does not stop eating in September. The team thinks the flour went into ship’s biscuit, and that the wheels rested when the ships did.',
      ],
    },
    {
      title: 'A saw at Niagara',
      text: [
        'The first person known to have used the power of [Niagara](niagara) was a French officer, Chabert Joncaire the younger, in 1757 or 1758. He dug a small loop of canal on the bank above the falls and drove a saw with a drop of 6 feet. He had 160 feet to choose from and no way to use them.',
        'That stayed the trouble for a century. Wooden wheels could not take a high fall. When a canal was finished across the village in the middle of the 19th century, the mills along the cliff used the first 25 or 50 feet and let it pour down the rock from there. So the American bank had new waterfalls of its own. They were waste.',
      ],
    },
    {
      title: 'The city that nearly lost its fall',
      text: [
        'Minneapolis exists because of a waterfall. The Dakota call it Owámniyomni, turbulent waters. On the maps it is St. Anthony Falls, after a name given by the missionary Louis Hennepin. Its lip was a sheet of limestone on soft sandstone, and the millers dug tunnels in the sandstone to let their water out.',
        'In 1868 two businessmen began one of 2,500 feet, right under the river. On 5 October 1869 the river broke in. Whirlpools opened, pieces of an island sank, and mills went after them. For years the hole kept coming back. The Army engineers needed until 1884 to make the fall safe, with a wall under the ground and an apron over the edge. What you see there now is the apron.',
        'It was worth the trouble. From 1880 to 1930 the mills at the falls made more flour than any other city in the country. They were also dangerous. In 1878 flour dust exploded in the largest and killed 18 workers.',
      ],
    },
    {
      title: 'One lamp in a gallery',
      text: [
        'In 1878 William Armstrong, who had grown rich on cranes and guns, ran a wire from a water turbine on his estate at Cragside in Northumberland to an arc lamp in his picture gallery. It is usually called the first electric light from water power, though one account has it eight years earlier.',
        'At Niagara a paper mill on the cliff got an arc-light machine in 1881. On the evening of 14 December it lit a grist mill, a pulp mill, a dry goods store, a drug store and the office of the newspaper, which reported it in the same issue. Sixteen lamps, and the falls were doing it. Appleton in Wisconsin followed the next autumn with the first plant on Edison’s system.',
      ],
    },
    {
      title: 'A prize for an answer',
      text: [
        'Everyone could see how much was left over, and nobody knew how to carry it away. Compressed air, ropes and water pipes were all proposed. In 1887 citizens of Buffalo put up more than 100,000 dollars for whoever could bring them the power of Niagara. An international commission met in London in 1890. Old Lord Armstrong himself warned against water pipes; the answer was electricity.',
        'The big plant opened in 1895 and its current reached Buffalo, 26 miles away, the next year. By 1902 a fifth of all the electric power in the United States came from Niagara. The rest of that story is in [power from a fall](hydropower), and what it did to the falls themselves in [falls switched off](dams-and-returns).',
      ],
    },
    {
      title: 'The first smelters',
      text: [
        'Aluminum needs so much current that the works moved to the water. One of the first two in the world started beside the [Rhine Falls](rhine) in November 1888. In 1896 one opened at the Falls of Foyers on Loch Ness, against protest both there and in the rest of Britain. The protesters said that it would spoil the falls. It did.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[The Mill Without a Key](scene:The Mill Without a Key) and [Half the Windows in Ancoats](scene:Half the Windows in Ancoats) are mills from imagination. [Turbine House](scene:Turbine House) comes later in the story. In [HEADWORKS](app:headworks) you can hold the gates yourself. The [diagram](diagram:power) works out what any drop is worth.',
      ],
    },
  ],
  technical: [
    {
      title: 'What a mill gets out',
      text: [
        'A wheel with water falling on top turns perhaps six tenths of the energy into work. Take 0.15 m³/s and a wheel of 2.2 m: 0.6 × 1,000 × 9.81 × 0.15 × 2.2 is 1.9 kW, about two and a half horses. The flow and the size here are only examples.',
        'Barbegal made its 25 tonnes with 16 wheels. If they ran day and night, that is 65 kg an hour for each pair of stones.',
      ],
      formula: 'power',
    },
  ],
  diagram: 'power',
  scenes: ['The Mill Without a Key', 'Half the Windows in Ancoats', 'Turbine House'],
  see: ['hydropower', 'niagara', 'dams-and-returns', 'rhine', 'retreat'],
  sources: [
    { title: 'The second century CE Roman watermills of Barbegal (2018)', publisher: 'Science Advances', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6124920/' },
    { title: 'Edward Dean Adams: Niagara Power, history of the Niagara Falls Power Company (1927)', publisher: 'Internet Archive', url: 'https://archive.org/stream/niagarapowerhist00adam/niagarapowerhist00adam_djvu.txt' },
    { title: 'About: the place and its history', publisher: 'Owámniyomni Okhódayapi', url: 'https://owamniyomni.org/about' },
    { title: '“Minneapolis is Ruined”: The Tunnel Disaster of 1869', publisher: 'Historyapolis, Augsburg University', url: 'https://historyapolis.com/2016/02/22/minneapolis-is-ruined-the-tunnel-disaster-of-1869/index.html' },
    { title: 'Mill City timeline', publisher: 'Minnesota Historical Society', url: 'https://www.mnhs.org/millcity/learn/history/timeline' },
    { title: 'Cragside: the first house to have electric lights', publisher: 'Amusing Planet', url: 'https://www.amusingplanet.com/2019/04/cragside-worlds-first-house-to-have.html' },
    { title: 'The Origins of Hydroelectric Power', publisher: 'U.S. National Park Service', url: 'https://www.nps.gov/articles/5-the-origins-of-hydroelectric-power.htm' },
    { title: 'Foyers and aluminium', publisher: 'South Loch Ness Heritage Group', url: 'https://southlochnessheritage.co.uk/foyers-and-aluminium/' },
  ],
}

const returns: Entry = {
  id: 'dams-and-returns',
  title: 'Falls switched off, falls given back',
  subject: 'people',
  summary: 'Some are under a lake, some run by timetable, and a few have come home.',
  text: [
    {
      title: 'Under the lake',
      text: [
        'In June 1940 people gathered at Kettle Falls on the Columbia for what the Colville called the Ceremony of Tears. Families had fished there for as long as anyone could say. The lake behind the Grand Coulee Dam was rising, and the dam had ended the salmon runs of the upper river.',
        'Seventeen years later the same river lost [Celilo](celilo), and in October 1982 the Paraná lost [Guaíra](guaira), which carried more water than any other great fall. Itaipú’s gates closed on the 13th and the lake rose by more than a meter an hour. A newspaper in Asunción had named the month in January. Another ran a last photograph on the 20th with a farewell to the country’s greatest natural treasure. Four days later its editorial was headed Life Before Beauty.',
        'The rest of the world’s press missed it.',
      ],
    },
    {
      title: 'Still down there',
      text: [
        'A drowned fall is not destroyed. For fifty years people along the Columbia believed that the Army had blown up Celilo before the water came. In 2007 the engineers were asked to look. They ran a boat with sonar back and forth over the place and found the horseshoe intact, with no sign of blasting, and not even buried in silt.',
        'At Kettle Falls the highest rocks break the surface when the lake is very low, and the river swirls around them. A dam lasts for a century or two. The rock under it is in no hurry.',
      ],
    },
    {
      title: 'By the clock',
      text: [
        'Far more falls are dry than drowned. The water goes past them in a pipe. Often a license leaves a share, and then the fall has hours like a shop. [Marmore](marmore) opens with a siren. [Mardalsfossen](mardalsfossen) runs from 20 June to 20 August. [Niagara](niagara) gets twice as much on a summer day as in a winter night, by treaty, and few visitors ever notice.',
        'Niagara has even been turned off for repairs. In June 1969 the U.S. Army closed the American side with a dam of rubble to see whether the heap of boulders at its foot could be carted away. They mapped the cracks for five months, with sprinklers running so that the shale would not dry out. It turned out that the heap was probably holding the cliff up. The commission asked the public, looked at the bill and left the stones where they were. On 25 November the water came back.',
      ],
    },
    {
      title: 'What goes with the water',
      text: [
        'A fall that runs for the visitors is a view. It takes more to keep the rest. At [Aurland](moss-and-lichen) in Norway the mosses changed within twenty years. At [Kihansi](spray-toad) an animal went. On the Columbia it was a way of life, and the four tribes who fished at Celilo still hold the right to fish in a place that is under a reservoir.',
        'And the sound goes. An early chronicler, Ruy Díaz de Guzmán, wrote that Guaíra could be heard eight leagues away.',
      ],
    },
    {
      title: 'Fossil Creek',
      text: [
        'It can go the other way. Fossil Creek in Arizona comes out of the ground full of lime and used to build its own stairs of [travertine](travertine). Early in the 20th century a dam and flumes took the water away to two small power stations, first for mines and later for the towns. By the 1990s they made hardly any difference to the grid. The company, the Yavapai-Apache Nation, the agencies and the environmental groups agreed to stop.',
        'In 2005 the water was let back. Geologists had set 252 magnets into the first thin crusts along the creek, to measure how fast the stone buried them. It grew more than 2 cm a year. Pools and falls that nobody alive had seen were building themselves again.',
      ],
    },
    {
      title: 'A city gets its falls back',
      text: [
        'Spokane in Washington was called Spokane Falls when it was founded. The Spokane had fished there long before. For most of a century the upper falls went dry every summer, just when people came to see them, because the river was in the turbines. In 2009 two environmental groups and the power company settled: water all year, day and night.',
        'Then came an odd piece of engineering. The company brought temporary weirs and moved the water about on the rocks to find out how little of it could be made to look like a lot. One of the campaigners stood by and called it robbing Peter to pay Paul.',
        'In Minneapolis the lock beside Owámniyomni closed in 2015. A Dakota-led organization is planning to turn five acres there from a fenced ruin into a place to come to the water again. The fall itself will stay under [its apron](mills-and-light).',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[The River Stops](scene:The River Stops) does to an invented fall what 1969 did to Niagara. [Flood Control Room](scene:Flood Control Room) and [Parallax at Dam Seven](scene:Parallax at Dam Seven) are on the other side of the gate. In [HEADWORKS](app:headworks) you decide how much goes over. Try to find the least that still looks like a waterfall, and you have done Spokane’s experiment.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the view costs',
      text: [
        'Water over the edge is power not made. Spokane’s first figure was 300 cubic feet a second by day, 8.5 m³/s. If the drop at the upper falls power station is taken as 20 m, which is our round number and not the company’s, this is 0.9 × 9.81 × 8.5 × 20 = 1.5 MW.',
        'At Niagara the treaty keeps 2,832 m³/s on the falls on a summer day. Through 50 m, the height of the falls alone, that would be 1,250 MW. The power stations use nearly twice the drop, so the real price is higher.',
      ],
      formula: 'power',
    },
  ],
  diagram: 'power',
  scenes: ['The River Stops', 'Flood Control Room'],
  see: ['hydropower', 'celilo', 'guaira', 'marmore', 'mardalsfossen', 'travertine'],
  sources: [
    { title: 'Kettle Falls (Columbia River history)', publisher: 'Northwest Power and Conservation Council', url: 'https://www.nwcouncil.org/reports/columbia-river-history/kettlefalls/' },
    { title: 'Death by water: the rise and fall of los Saltos del Guairá (2017)', publisher: 'University of Strathclyde', url: 'https://strathprints.strath.ac.uk/61767/1/Niland_EH_2017_Death_by_water_the_rise_and_fall_of_Los_Saltos.pdf' },
    { title: 'Sonar shows falls still intact (2008)', publisher: 'The Spokesman-Review', url: 'https://www.spokesman.com/stories/2008/nov/29/sonar-shows-falls-still-intact/' },
    { title: 'Buffalo District recalls the dewatering of the American Falls', publisher: 'U.S. Army Corps of Engineers, DVIDS', url: 'https://www.dvidshub.net/news/printable/326866' },
    { title: 'When Niagara Falls ran dry (1969)', publisher: 'History', url: 'https://www.history.com/articles/niagara-falls-dewatering-1969' },
    { title: 'Ecogeomorphic feedbacks in regrowth of travertine step-pool morphology after dam decommissioning (2011)', publisher: 'Geomorphology, Northern Arizona University copy', url: 'https://ecoss.nau.edu/wp-content/uploads/2016/04/Fuller-et-al-2011-Geomorphology.pdf' },
    { title: 'Fossil Creek case study', publisher: 'Environmental Defense Fund', url: 'https://www.edf.org/sites/default/files/Fossil%20Creek-FINAL-121412.pdf' },
    { title: 'New deal means Spokane Falls will roar (2009)', publisher: 'The Daily Herald, Associated Press', url: 'https://www.heraldnet.com/news/new-deal-means-spokane-falls-will-roar' },
    { title: 'Groups help create diversion (2010)', publisher: 'The Spokesman-Review', url: 'https://www.spokesman.com/stories/2010/aug/26/groups-help-create-diversion' },
    { title: 'About: the project', publisher: 'Owámniyomni Okhódayapi', url: 'https://owamniyomni.org/about' },
  ],
}

const painters: Entry = {
  id: 'painters-and-cameras',
  title: 'Painters and cameras',
  subject: 'people',
  summary: 'How do you draw a thing that never holds still? Five answers, and one that cannot exist.',
  text: [
    {
      title: 'Water like hair',
      text: [
        'Around 1510 Leonardo da Vinci drew a stream falling from a sluice into a pool, again and again. The sheets are at Windsor. He drew what goes on under the surface as well: layers of whirls reaching far down, and up between them the air, breaking out in rings of bubbles that spread through each other without disturbing one another.',
        'His notes on the back read like a protocol. Water in a pool has three movements, he says, and a fourth is that of the air that goes down with it, and then he thinks of a fifth. On another sheet he compares a whirl to plaited hair. He could not have measured any of it. What the air does under [a plunging jet](plunge-pool) is still being worked out.',
      ],
    },
    {
      title: 'Norway, painted in Holland',
      text: [
        'Jacob van Ruisdael painted waterfalls by the dozen in the 1660s, dark water breaking white over rocks between firs. So far as anyone knows he had never seen one. His own country is flat, and no record of a journey has turned up.',
        'His friend Allart van Everdingen had. In 1644, when other young painters went to Italy, Everdingen sailed to the south coast of Norway and to the falls of Trollhättan, and came home with a stock of drawings that lasted him for life. Ruisdael looked at those. A good many Norwegian waterfalls were made in Holland.',
      ],
    },
    {
      title: 'Eight falls by Hokusai',
      text: [
        'Hokusai was past seventy when he made a set of eight prints, A Tour of the Waterfalls in Various Provinces, in the early 1830s. He did not try to catch the movement. He asked what kind of line each fall was. One spreads over the rock like roots. The Amida Falls come out of a round hollow, seen from above with ripples in it, and drop from there in straight stripes seen from the front. Both views cannot be true at once, and nobody minds.',
        'Some of the falls on the tour are sacred. The Amida Falls carry the name of a Buddha, and in Japan it is an old belief that spirits live in such places and that the water makes clean.',
      ],
    },
    {
      title: 'A picture with a ticket',
      text: [
        'In the spring of 1857 a gallery in New York showed one painting and charged 25 cents to see it. It was Niagara by Frederic Edwin Church, two and a quarter meters wide. Earlier painters had stood back and put in trees and tourists. Church left out the ground. You hang just above the edge of the [Horseshoe](niagara) with the green water sliding away under you.',
        'People brought opera glasses to search the foam. One account has more than 100,000 visitors in two weeks, another gives that figure for the whole run. Then the picture went on tour to London, a waterfall in a crate.',
      ],
    },
    {
      title: 'The first photograph',
      text: [
        'In April 1840, less than a year after the process was made public, an English chemist named Hugh Lee Pattinson set up a camera at Niagara. His pictures are on silvered copper plates, each the only one of its kind. Several are at the university in Newcastle and one is in the Victoria and Albert Museum, where the label was corrected from 1843 to 1840. They are thought to be the oldest photographs of the falls and among the oldest of any place in Canada.',
        'A plate needed minutes. In that time the water did what water does in long pictures. It vanished and left a white cloth. The effect has never gone out of fashion. No eye has ever seen a waterfall look like that.',
      ],
    },
    {
      title: 'The one that cannot exist',
      text: [
        'M. C. Escher’s Waterfall of 1961 drives a mill. The water leaves the wheel, runs along a zigzag channel, and arrives at the top of the fall. Every corner is drawn correctly. Three impossible triangles are hidden in the building. The strange plants in the garden are real, though: they are mosses from the woods near his house in Baarn, enlarged.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'The simulator lets you choose what the painters had to choose. [Time scale](app:speed) slows the water until you see lumps instead of threads. [Shift Change](scene:Shift Change) is in ink wash and [Lanterns after Rain](scene:Lanterns after Rain) after a woodblock. For Church’s viewpoint, open [Niagara · Horseshoe Falls](scene:Niagara · Horseshoe Falls). [Darkroom](app:darkroom) and [Lens](app:lens) do the rest.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the shutter sees',
      text: [
        'After 20 m a solid clump of water can be moving at nearly 20 m/s, and a drop of 3 mm at 8. At 1/500 of a second the clump smears over 4 cm and the drop over 1.6. That looks frozen from the usual distance. At 1/15 of a second the clump draws a line 1.3 m long.',
        'Your eye gathers light over something like that time as well, which is why a fall looks streaked to you and lumpy in a sharp photograph. After about a second the streaks have run together. After ten minutes only the average is left, and the average of a waterfall is fog.',
      ],
      formula: 'free-fall',
    },
  ],
  diagram: 'falling',
  scenes: ['Niagara · Horseshoe Falls', 'Shift Change', 'Lanterns after Rain'],
  see: ['niagara', 'surges', 'plunge-pool', 'names-and-neighbors', 'falling'],
  sources: [
    { title: 'Leonardo da Vinci: Studies of water, c.1510–12 (RCIN 912660)', publisher: 'Royal Collection Trust', url: 'https://col.rct.uk/collection/912660/studies-of-water' },
    { title: 'Leonardo da Vinci: Studies of water, and a seated old man (RCIN 912579)', publisher: 'Royal Collection Trust', url: 'https://col.rct.uk/collection/912579/recto-studies-of-water-and-a-seated-old-man-verso-architectural-studies' },
    { title: 'Jacob van Ruisdael: A Waterfall in a Rocky Landscape', publisher: 'The National Gallery, London', url: 'https://nationalgallery.org.uk/paintings/NG627' },
    { title: 'Allart van Everdingen, the Man Who Fell in Love With Waterfalls and Spruce Trees', publisher: 'The Low Countries', url: 'https://www.the-low-countries.com/article/allart-van-everdingen-the-man-who-fell-in-love-with-waterfalls-and-spruce-trees/' },
    { title: 'Katsushika Hokusai: The Amida Falls on the Kiso Road', publisher: 'RISD Museum', url: 'https://risdmuseum.org/art-design/collection/amida-falls-kiso-road-mucenglunoaoamituokelong-kisoji-no-oku-amida-ga-taki' },
    { title: 'Niagara and Heart of the Andes', publisher: 'Smarthistory, Humanities LibreTexts', url: 'https://human.libretexts.org/Bookshelves/Art/Art_History_and_Theory/SmartHistory_of_Art_2e/SmartHistory_of_Art_XIb_-_North_America_1500_to_1900/04%3A_United_States_in_the_19th_century/4.03%3A_Romanticism/4.3.08%3A_Frederic_Edwin_Church/4.3.8.01%3A_Niagara_and_Heart_of_the_Andes' },
    { title: 'Hugh Lee Pattinson: Niagara Falls, daguerreotype', publisher: 'Victoria and Albert Museum', url: 'https://collections.vam.ac.uk/item/O1404059/niagara-falls-photograph-pattinson-hugh-lee' },
    { title: 'Daguerreotypes: Hugh Lee Pattinson', publisher: 'Newcastle University Special Collections', url: 'https://blogs.ncl.ac.uk/speccoll/?p=2701' },
    { title: 'Waterfall, 1961', publisher: 'Escher in The Palace', url: 'https://escherinhetpaleis.nl/showpiece/waterfall/?lang=en' },
  ],
}

const hunt: Entry = {
  id: 'hunting-for-falls',
  title: 'Hunting for falls',
  subject: 'people',
  summary: 'A tailor’s 150 feet, a gap of five miles, and why nobody can say how many there are.',
  text: [
    {
      title: 'The tailor and the river',
      text: [
        'The Tsangpo runs east across the high plateau of Tibet. The Brahmaputra comes out of the hills in Assam, thousands of meters lower. In the 1870s the British survey of India did not know whether they were one river. If they were, many people thought, there had to be a colossal waterfall in between.',
        'In 1880 the survey sent Kinthup, a Lepcha tailor from Darjeeling who could not write, disguised as the servant of a lama. The lama sold him. Kinthup escaped from slavery, was caught, was bought by the abbot of a monastery, and in between went on following the river. It took him four years. When he came home he told his story from memory to an interpreter, and the report that came out in 1887 had a fall 150 feet high in it.',
        'For a generation geographers dreamed of that fall.',
      ],
    },
    {
      title: 'Thirty feet',
      text: [
        'In 1913 two British officers, Frederick Bailey and Henry Morshead, walked in and went to the spot. The river tore through a gap of 50 yards and dropped about 30 feet. Bailey looked Kinthup up and asked him. He remembered 50. There was a high fall in the report, but on a small side stream at another village, and someone had mixed the two up. Bailey blamed the paperwork and praised the tailor’s pluck.',
        'The frontier of the unknown shrank to a few miles of gorge. The botanist Frank Kingdon-Ward got close in 1924 and turned back at a cliff, sure that there was nothing big left to find.',
        'On 8 November 1998 three explorers and their Tibetan hunters climbed down past his cliff. A quarter of a mile below the last fall that he had seen was another. They measured it with a laser: 100 to 115 feet, in the newspaper of the time. By the standards of the dream it was small. It was also really there. The hunters had led them to it along the tracks of animals.',
      ],
    },
    {
      title: 'Found, by whom?',
      text: [
        '“Discovered” mostly means that somebody came with a tape. The people of Cocachimba in Peru could see [Gocta](gocta) from their doors. When a German visitor measured it and told the press in 2006, it went round the world as a new waterfall. Within a few years the newspapers had it as the third, fifth or sixteenth highest on Earth, depending on the list.',
        'Slate’s reporter asked in the village about yet another fall, 2,937 feet, that Peru’s geographic institute had just announced a few miles away. A man said yes, he had seen it. It was a trickle.',
      ],
    },
    {
      title: 'The trouble with first place',
      text: [
        'Records attract bad numbers. [Rjukanfossen](rjukanfossen) in Norway was the highest fall in the world for years because a professor’s figure was more than twice too big. [Angel Falls](angel) has led the table since 1949 on the strength of one survey. In 2016 a party from the Czech Republic measured [Tugela](tugela) 4 m higher than Angel. The keepers of the largest private list answered that both figures count slopes far below the real foot, that neither is quite right, and that Tugela may well be the winner.',
        'So the title hangs on where you stop counting. How that is done, and what an error costs, is in [how falls are measured](measuring).',
        'Enthusiasts have tried to settle the matter with formulas that weigh height against volume, or score a fall for what it does to the eye. They disagree with each other in new ways.',
      ],
    },
    {
      title: 'How many are there?',
      text: [
        'Nobody knows. Geographers in Montreal who merged the lists of many countries and checked each point on satellite pictures ended up with a little over 4,000 good ones. The free map OpenStreetMap has some 82,000, crowded in Europe, North America and Japan, because that is where the mappers walk.',
        'In 2026 a computer was sent along every mapped stream on Earth to look for places where the ground drops steeply. It came back with 759,217 candidates. Then its author did the honest thing and tested it against falls that are known. It had found a fifth of them to within 500 m. Many of its candidates will be rapids, and many real falls are too narrow for a height model with a cell of 30 m.',
        'So there are plenty left. Most have a name already. Ask somebody nearby.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'All the real falls of the simulator are listed under [Falls](app:falls). For the feeling of finding one that is on no map, there is [Hidden Sanctuary](scene:Hidden Sanctuary). [The Lost Spillway](scene:Grand Canyon · The Lost Spillway) is lost because it was never there.',
      ],
    },
  ],
  technical: [
    {
      title: 'Why a height model misses falls',
      text: [
        'The usual free model of the Earth’s surface has one height for each square of about 30 m. A fall of 20 m that drops straight down shows as a slope of 20 in 30, or 34 degrees, the same as a steep hillside. A river 5 m wide in a gorge is not visible at all, because each cell averages river and walls.',
        'The study of 2026 therefore looked for a mean slope of 50 m per kilometer or more over at most 200 m of stream. That is a hill of 5 percent, so it catches plenty of long rapids. What it misses, it mostly misses because the height model never saw the drop, or because the stream is on no map.',
      ],
    },
  ],
  scenes: ['Hidden Sanctuary', 'Grand Canyon · The Lost Spillway'],
  see: ['measuring', 'angel', 'tugela', 'gocta', 'rjukanfossen', 'kinds'],
  sources: [
    { title: 'F. M. Bailey: Exploration on the Tsangpo or upper Brahmaputra (1914)', publisher: 'Scottish Geographical Magazine, Zenodo', url: 'https://zenodo.org/records/2450287/files/article.pdf' },
    { title: 'The tailor who solved the riddle of the Tsangpo (2019)', publisher: 'Seminar', url: 'https://www.india-seminar.com/2019/723/723_parimal_bhattacharya.htm' },
    { title: 'Discovery of hidden fall in Tibet is a watery jewel (1999)', publisher: 'The Christian Science Monitor', url: 'https://csmonitor.com/1999/0114/p14s1.html' },
    { title: 'A Secret Waterfall (2011)', publisher: 'Slate', url: 'https://slate.com/life/2011/02/a-secret-waterfall.html' },
    { title: 'Tugela Falls, South Africa', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Tugela-Falls-2' },
    { title: 'HydroFALLS', publisher: 'HydroSHEDS, McGill University', url: 'https://hydrosheds.org/products/hydrofalls' },
    { title: 'Cascadology: a global inventory of 1.67 million candidate waterfalls (2026 preprint)', publisher: 'Research Square', url: 'https://www.researchsquare.com/article/rs-9842456/latest.pdf' },
  ],
}

export const people: readonly Entry[] = [stunts, safety, names, mills, returns, painters, hunt]
