import type { Entry } from './entry'

const hydropower: Entry = {
  id: 'hydropower',
  title: 'Power from a fall',
  subject: 'people',
  summary: 'How falling water becomes electricity, and what is left to look at afterward.',
  text: [
    {
      title: 'Water times height',
      text: [
        'A turbine takes the energy that a river would otherwise spend on churning and noise. Two things count. One is how much water goes through in a second. The other is how far it comes down, which engineers call the head. One cubic meter a second falling 100 m gives nearly 0.9 megawatts.',
        'Twice the height is worth as much as twice the water. A small stream off a mountain can do the work of a river on a plain.',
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
      title: 'Three wheels',
      text: [
        'The Francis turbine dates from 1849 and is still one of the commonest. Water comes in around the rim, pushes past fixed blades and leaves by the middle. Kaplan’s wheel of 1919 looks like the propeller of a ship with blades that turn on their own roots. It suits a big river and a small drop. Pelton’s wheel of the 1870s is for great heights. Jets of water strike a ring of buckets in the open air.',
      ],
    },
    {
      title: 'Early lights',
      text: [
        'In 1885 current from [Montmorency](montmorency) lit 34 arc lamps in Québec City. In 1888 the [Rhine Falls](rhine) began to make aluminum. The Adams plant at [Niagara](niagara) started in 1895. At [Snoqualmie](snoqualmie) in 1899 engineers put the whole plant in a chamber cut in the rock under the falls.',
        'The [Congo at Inga](inga) has more water than any other fall in this book except the one [under the sea](denmark-strait). Its two plants came in 1972 and 1982.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Turbine House](scene:Turbine House) and [Flood Control Room](scene:Flood Control Room) are invented places, with real water. The simulator does not work out their power. The diagram here does.',
      ],
    },
  ],
  technical: [
    {
      title: 'The sum',
      formula: 'power',
      text: [
        'Churchill Falls has a head of 312.4 m and an average flow of 1,387.5 m³/s. At 90 percent that is 0.9 × 1,000 × 9.81 × 1,387.5 × 312.4 = 3,830 MW. The station is rated at 5,428 MW. It is built to take more than the average when power is wanted, and it stores water when it is not.',
        'The whole Niagara River, 5,700 m³/s over 93 m, would give 4,680 MW. The [treaty](treaty) keeps a good part of it on the falls.',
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
  see: ['treaty', 'churchill', 'niagara', 'marmore', 'inga', 'discharge'],
  sources: [
    { title: 'Hydroelectric power', publisher: 'United States Bureau of Reclamation', url: 'https://www.usbr.gov/power/edu/pamphlet.pdf' },
    { title: 'Types of hydropower turbines', publisher: 'United States Department of Energy', url: 'https://www.energy.gov/cmei/water/types-hydropower-turbines' },
    { title: 'Types of turbines', publisher: 'Hydro-Québec', url: 'https://hydroquebec.com/learning/hydroelectricite/types-turbines.html' },
    { title: 'Churchill Falls: engineering and specifications', publisher: 'IEEE Canada', url: 'https://ewh.ieee.org/reg/7/millennium/churchill/cf_engineering.html' },
    { title: 'Newfoundland and Labrador Studies 2205, chapter 6, topic 2', publisher: 'Heritage Newfoundland & Labrador (Memorial University)', url: 'https://www.heritage.nf.ca/nl-studies-2205/chapter-6-topic-2.pdf' },
    { title: 'Evaluation of Current and Future Water Resources Development in the Lake Tana Basin, Ethiopia (IWMI Research Report 134)', publisher: 'International Water Management Institute', url: 'https://assets.publishing.service.gov.uk/media/57a08b3340f0b64974000a20/RR134.pdf' },
    { title: 'History of electricity in Québec: Early years', publisher: 'Hydro-Québec', url: 'https://hydroquebec.com/history-electricity-in-quebec/timeline/early-years.html' },
    { title: 'Schweizerische Metallurgische Gesellschaft', publisher: 'Historisches Lexikon der Schweiz', url: 'https://hls-dhs-dss.ch/de/articles/043004/2011-10-27/' },
    { title: 'National Register nomination text, Adams Power Plant Transformer House (NHLS 75001212)', publisher: 'U.S. National Park Service', url: 'https://npgallery.nps.gov/NRHP/GetAsset/NHLS/75001212_text' },
    { title: 'Niagara Power Project', publisher: 'New York Power Authority', url: 'https://www.nypa.gov/power/generation/niagara-power-project' },
    { title: 'About Snoqualmie Falls', publisher: 'Puget Sound Energy', url: 'https://www.pse.com/en/pages/facilities/snoqualmie-falls' },
    { title: 'Questions and answers on World Bank support for the Grand Inga development programme (2024)', publisher: 'World Bank', url: 'https://www.worldbank.org/en/news/factsheet/2024/10/09/questions-and-answers-on-world-bank-support-for-the-democratic-republic-of-congos-afe-drc-grand-inga-development-program' },
  ],
}

const treaty: Entry = {
  id: 'treaty',
  title: 'Water by treaty',
  subject: 'people',
  summary: 'How much water must go over a famous fall is sometimes a matter of law.',
  text: [
    {
      title: 'Niagara, 27 February 1950',
      text: [
        'On that day Canada and the United States signed a treaty about the [Niagara River](niagara). Its opening sets the order of things. The two governments have a “primary obligation to preserve and enhance the scenic beauty of the Niagara Falls and River”. Power comes after that.',
        'From the first of April to the end of October at least 2,832 m³/s must go over the falls by day. That lasts until ten at night, and until eight after 15 September. At all other times the least is 1,416. The numbers look odd because they were written as 100,000 and 50,000 cubic feet a second. The two countries share the rest equally.',
      ],
    },
    {
      title: 'Falls with a license',
      text: [
        'At [Vøringsfossen](voringsfossen) in Norway the license for a power scheme reserves a summer flow for the sake of the view. Since 2025 it has been at least 10.5 m³/s. [Mardalsfossen](mardalsfossen) gets 2 to 2.5 m³/s in summer. In 1970 protesters had sat down in the way of the building work there, and the police carried them off.',
      ],
    },
    {
      title: 'Places that said no',
      text: [
        '[Gullfoss](gullfoss) was leased to foreign buyers and never dammed. Sigríður Tómasdóttir, a daughter of the farm beside it, fought the deal and lost in court. Then the leaseholders lost interest and the rent stopped coming. In Kentucky the legislature took a gift of land in 1930 and [Cumberland Falls](cumberland) became a park instead of a power scheme. In 2014 voters in Schaffhausen turned down a law that would have allowed more power plants on the Rhine, where the [Rhine Falls](rhine) are. The river of [Dettifoss](dettifoss) was protected in 2019.',
      ],
    },
    {
      title: 'People who were not asked',
      text: [
        'The reservoir behind [Churchill Falls](churchill) covered more than 1,300 km² of Innu land without consultation or compensation. The dam that drowned [Celilo](celilo) ended a fishery that had lasted for thousands of years. The government paid four tribes for the fishing places. It did not buy their treaty right to fish. The lake that feeds the power stations at [Jog](jog) displaced about 12,000 people.',
      ],
    },
  ],
  technical: [
    {
      title: 'What is left for power',
      formula: 'power',
      text: [
        'The river carries about 5,700 m³/s on average. The daytime minimum is half of that and the other a quarter. On a summer day this leaves 5,700 − 2,832 = 2,868 m³/s. Over 93 m at 90 percent it is worth 2,350 MW, to be shared by two countries. Under the lower minimum there is half as much again.',
        'The other uses that the treaty puts ahead of power, such as drinking water and ships, are left out.',
      ],
    },
  ],
  diagram: 'power',
  scenes: ['Niagara · Horseshoe Falls', 'Gullfoss', 'Rhine Falls'],
  see: ['niagara', 'hydropower', 'mardalsfossen', 'gullfoss', 'churchill', 'celilo'],
  sources: [
    { title: 'Treaty relating to the uses of the waters of the Niagara River', publisher: 'International Water Law Project', url: 'https://internationalwaterlaw.org/documents/regionaldocs/niagra1950.html' },
    { title: 'The 1950 Niagara Treaty', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/nbc/watershed/faq/2' },
    { title: 'Glacial and Engineering Geology Aspects of the Niagara Falls and Gorge (1982 field guide)', publisher: 'New York State Geological Association', url: 'https://www.nysga-online.org/wp-content/uploads/2019/06/NYSGA-1982-B2-Glacial-And-Engineering-Geology-Aspects-Of-The-Niagara-Falls-And-Gorge.pdf' },
    { title: 'Kongelig resolusjon 20. juni 2025: Reviderte vilkår for tillatelser til Statkraft Energi AS for reguleringene i Eidfjord Nord', publisher: 'Energidepartementet (Norwegian Government)', url: 'https://www.regjeringen.no/contentassets/1fea621da6014ff7930409899eeda6f6/reviderte-vilkar-for-tillatelser-til-statkraft-energi-as-for-reguleringene-i-eidfjord-nord-i-eidfjord-kommune-og-ulvik-herad-l.pdf' },
    { title: 'Grytten kraftverk', publisher: 'Statkraft', url: 'https://www.statkraft.no/kraftproduksjon/kraftverk/grytten-vannkraftverk/' },
    { title: 'Mardøla-aksjonen', publisher: 'Store norske leksikon', url: 'https://snl.no/Mard%C3%B8la-aksjonen' },
    { title: 'Culture and history (Gullfoss)', publisher: 'Environment Agency of Iceland', url: 'https://umhverfisstofnun.is/english/visiting-iceland/protected-areas/south/gullfoss/culture-and-history/' },
    { title: 'Civilian Conservation Corps at Cumberland Falls', publisher: 'Kentucky Historical Society (ExploreKYHistory)', url: 'https://explorekyhistory.ky.gov/items/show/730' },
    { title: 'Cumberland Falls', publisher: 'Kentucky Department of Tourism', url: 'https://www.kentuckytourism.com/places-to-go/natural-attractions/cumberland-falls' },
    { title: 'Schaffhausen: Der Rheinfall soll weiter sprudeln', publisher: 'SRF (Swiss public broadcaster)', url: 'https://www.srf.ch/news/schweiz/abstimmungen-sh-schaffhausen-der-rheinfall-soll-weiter-sprudeln' },
    { title: 'Vatnasvið Jökulsár á Fjöllum fyrsta svæðið sem friðlýst er gegn orkuvinnslu', publisher: 'Vatnajökull National Park', url: 'https://www.vatnajokulsthjodgardur.is/frettir/vatnasvid-jokulsar-a-fjollum-fyrsta-sv%C3%A6%C3%B0did-sem-fridlyst' },
    { title: 'Newfoundland and Labrador Studies 2205, chapter 6, topic 2', publisher: 'Heritage Newfoundland & Labrador (Memorial University)', url: 'https://www.heritage.nf.ca/nl-studies-2205/chapter-6-topic-2.pdf' },
    { title: 'Celilo Falls (Columbia River history)', publisher: 'Northwest Power and Conservation Council', url: 'https://www.nwcouncil.org/reports/columbia-river-history/celilofalls/' },
    { title: 'Celilo Falls', publisher: 'Columbia River Inter-Tribal Fish Commission', url: 'https://critfc.org/salmon-culture/tribal-salmon-culture/celilo-falls/' },
    { title: 'Conservation of endangered fauna in the Sharavathi river basin (ETR 22)', publisher: 'Indian Institute of Science, Centre for Ecological Sciences', url: 'https://wgbis.ces.iisc.ac.in/biodiversity/pubs/ETR/ETR22/ETR22.pdf' },
  ],
}

const names: Entry = {
  id: 'names',
  title: 'Names of the falls',
  subject: 'people',
  summary: 'What the names say, who gave them and which came first.',
  text: [
    {
      title: 'Smoke and thunder',
      text: [
        'People in distant places looked at spray and thought of the same thing. Mosi-oa-Tunya, at [Victoria Falls](victoria), is the smoke that thunders. Tis Issat on the [Blue Nile](blue-nile) means smoking water. [Rjukan](rjukanfossen) comes from the Old Norse for the smoking one. The Innu name of [Churchill Falls](churchill), Patshishetshuanau, is the place where the current makes clouds.',
        'Others name the noise. Aukoerebis, from which [Augrabies](augrabies) comes, is the place of great noise. Wyam, at [Celilo](celilo), is said to mean the echo of falling water.',
      ],
    },
    {
      title: 'Plain words',
      text: [
        'Many names only say what is there. [Iguazú](iguazu) is big water. [Svartifoss](svartifoss) is the black fall, for its rock. The [Staubbach](staubbach) is the dust stream and [Dudhsagar](dudhsagar) the sea of milk. Cholok, at [Yosemite](yosemite), is said to mean simply the fall. The Norse word foss is still at work in [High Force](high-force).',
      ],
    },
    {
      title: 'Named over',
      text: [
        'Travelers liked to name places that had names already. [Angel Falls](angel) is called after an American pilot. To the Pemón it is Kerepakupai Merú. [Kaieteur](kaieteur) is Kayik Tuwak to the Patamuna, the fall of the old man, and a former chief has said that Kaieteur is no name of theirs.',
        'Some names have been changed, and one of them changed back. Stanley Falls is now [Boyoma](boyoma). [Murchison Falls](murchison) was Kabalega Falls in the 1970s, after a king who fought colonial rule. [Shoshone Falls](shoshone) was once called the Canadian Falls.',
      ],
    },
    {
      title: 'Not certain',
      text: [
        'Meanings printed on signs are often guesses. [Niagara](niagara) has two usual readings, thundering waters and neck. Pohono, the Miwuk name of [Bridalveil Fall](bridalveil), was long translated as puffing winds, but nobody is sure of it. At [Kegon](kegon) one account points to a Buddhist scripture and another to azaleas on the cliff.',
      ],
    },
    {
      title: 'What this book does',
      text: [
        'Articles stand under the name most used in English, or under both where two countries share a fall. Older names are given with the people they belong to. Where the meaning is disputed the article says so. Where no name could be found it says that too, as for [Sutherland Falls](sutherland). The search box finds them all.',
      ],
    },
  ],
  scenes: ['Victoria Falls', 'Iguazú Falls', 'Angel Falls'],
  see: ['victoria', 'kaieteur', 'angel', 'niagara', 'celilo', 'sound'],
  sources: [
    { title: 'J. McGregor, The Victoria Falls 1900-1940: landscape, tourism and the geographical imagination (2003)', publisher: 'Journal of Southern African Studies', url: 'https://keepvictoriafallswild.com/downloads/McGregor(2003)VictoriaFalls1900-1940.pdf' },
    { title: 'Mosi-oa-Tunya / Victoria Falls datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/mosi-oa-tunya-victoria-falls/' },
    { title: 'Estimating the recreational use value of Tis-Abay Waterfall in the upstream of the Blue Nile River, North-West Ethiopia', publisher: 'Heliyon (open copy at PubMed Central)', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9834712/' },
    { title: 'kraftutbyggingen i Rjukan', publisher: 'Store norske leksikon', url: 'https://snl.no/kraftutbyggingen_i_Rjukan' },
    { title: 'The Power of Names - Pepamuteiati nitassinat: As we walk across our land', publisher: 'Innu Places (Innu place-names project)', url: 'https://innuplaces.ca/the-power-of-names/' },
    { title: 'Experience Green Kalahari: Your Green Kalahari Travel Guide', publisher: 'Z F Mgcawu District Municipality', url: 'https://www.zfm-dm.gov.za/wp-content/uploads/2024/05/Green-Kalahari-Tourism-brochure.pdf' },
    { title: 'Augrabies Fall National Park, Northern Cape', publisher: 'South African History Online', url: 'https://sahistory.org.za/place/augrabies-fall-national-park-northern-cape' },
    { title: 'Celilo Falls', publisher: 'Columbia River Inter-Tribal Fish Commission', url: 'https://critfc.org/salmon-culture/tribal-salmon-culture/celilo-falls/' },
    { title: 'Iguaçu National Park datasheet', publisher: 'UNEP-WCMC', url: 'https://world-heritage-datasheets.unep-wcmc.org/datasheet/output/site/iguacu-national-park/' },
    { title: 'Svartifoss Waterfall (guide)', publisher: 'Perlan museum, Reykjavík', url: 'https://perlan.is/articles/svartifoss-waterfall-iceland-guide' },
    { title: 'Das Tal der lauteren Brunnen / The valley of the many rivers (regional brochure, Lauterbrunnen)', publisher: 'UNESCO World Heritage Swiss Alps Jungfrau-Aletsch', url: 'https://jungfraualetsch.ch/wp-content/uploads/2021/03/unesco_regionalbroschuere_lauterbrunnen.pdf' },
    { title: 'Dudhsagar Waterfalls', publisher: 'Government of Goa', url: 'https://www.goa.gov.in/places/dudhsagar-waterfalls/' },
    { title: 'Cook\'s Meadow Tour, First People', publisher: 'US National Park Service', url: 'https://www.nps.gov/places/000/cooks-meadow-tour-first-people-stop-3.htm' },
    { title: 'High Force geosite', publisher: 'North Pennines National Landscape', url: 'https://northpennines.org.uk/location/high-force-geosite/' },
    { title: 'K. Angel, Why the World\'s Tallest Waterfall is Named Angel Falls', publisher: 'Terrae Incognitae (Society for the History of Discoveries)', url: 'https://jimmieangel.org/wp-content/uploads/2024/07/WHY-THE-WORLDS-TALLEST-WATERFALL-IS-NAMED-ANGEL-FALLS.pdf' },
    { title: 'Tony Melville (former Toshao of Chenapau), letter on the park board', publisher: 'Stabroek News', url: 'https://www.stabroeknews.com/2016/11/20/opinion/chenapau-village-members-sit-kaieteur-national-park-board/' },
    { title: 'The Main Road Through the Heart of Africa Is the Congo River—For Those Who Dare to Take It', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/magazine/article/congo-river-central-africas-water-highway' },
    { title: 'How dropping abhorrent colonial names will change Uganda', publisher: 'The Observer (Uganda)', url: 'https://observer.ug/news/how-dropping-abhorrent-colonial-names-will-change-uganda/' },
    { title: 'Salmon Falls and Thousand Springs (Reference Series 184)', publisher: 'Idaho State Historical Society', url: 'https://history.idaho.gov/wp-content/uploads/0184.pdf' },
    { title: 'Niagara Falls (Waterfalls)', publisher: 'The Canadian Encyclopedia (Historica Canada)', url: 'https://www.thecanadianencyclopedia.ca/en/article/niagara-falls' },
    { title: 'Bridalveil Fall Viewing Area', publisher: 'National Park Service', url: 'https://www.nps.gov/places/000/bridalveil-fall.htm' },
    { title: '華厳滝: 日本大百科全書(ニッポニカ), via Kotobank', publisher: 'Shogakukan (Encyclopedia Nipponica)', url: 'https://kotobank.jp/word/%E8%8F%AF%E5%8E%B3%E6%BB%9D-59347' },
    { title: 'New Zealand Gazetteer (download, entries for Sutherland Falls and Mount Mackenzie)', publisher: 'New Zealand Geographic Board (Land Information New Zealand)', url: 'https://gazetteer.linz.govt.nz/gaz.csv' },
  ],
}

const daredevils: Entry = {
  id: 'daredevils',
  title: 'Daredevils',
  subject: 'people',
  summary: 'Ropes, barrels and a rocket: people who took on a waterfall, and what it cost.',
  text: [
    {
      title: 'Jumpers and walkers',
      text: [
        'Sam Patch jumped at [Niagara](niagara) from a platform twice in October 1829 and lived both times. On 30 June 1859 Blondin crossed the gorge on a tightrope. He did it nine times that season, once with his manager on his back.',
      ],
    },
    {
      title: 'Barrels',
      text: [
        'Annie Edson Taylor, a schoolteacher of 63, went over the falls in a barrel on 24 October 1901. She was the first to do it and live. In 1911 Bobby Leach did it in a steel one and came out with both kneecaps and a jaw broken. In 1928 Jean Lussier went over inside a rubber ball. George Stathakis, a waiter from Buffalo, did not survive the trip in 1930.',
      ],
    },
    {
      title: 'Other rivers',
      text: [
        'On 8 September 1974 Evel Knievel tried to cross the Snake River Canyon near [Shoshone Falls](shoshone) in a rocket called the Skycycle. The parachute opened at takeoff and it fell far short. Knievel lived, and came back ten years later for a ceremony. In 2009 Tyler Bradt paddled a kayak over [Palouse Falls](palouse). In 2010 Will Gadd and Tim Emmett climbed the spray ice beside [Helmcken Falls](helmcken).',
      ],
    },
    {
      title: 'Not allowed',
      text: [
        'On the Canadian side of Niagara a stunt without written permission can bring a fine of up to $10,000. At [Havasu](havasu) the tribe fines anyone who jumps from the falls $5,000 and bans them for ten years. The American Falls come down on a heap of fallen blocks, and the bottom of the [pool](plunge-pool) under the Horseshoe has never been properly measured.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the drop does',
      formula: 'free-fall',
      text: [
        'Bradt measured the drop at Palouse as 186 feet, or 56.7 m. Without air he would have landed after 3.4 seconds at 33 m/s, which is 120 km/h.',
        'What happens next depends on how gently the water stops you. If the stop were even, its force would be your weight times the height of the fall over the depth of the stop. Stopping within 3 m after 56.7 means 19 times your weight.',
      ],
    },
  ],
  scenes: ['One Step from the Edge', 'Niagara · Horseshoe Falls', 'Shoshone Falls'],
  see: ['niagara', 'shoshone', 'palouse', 'helmcken', 'havasu', 'plunge-pool'],
  sources: [
    { title: 'Niagara police stop plans for stunt kayaking over Horseshoe Falls', publisher: 'Global News', url: 'https://globalnews.ca/news/763871/niagara-police-stop-plans-for-stunt-kayaking-over-horseshoe-falls/' },
    { title: 'Stability analysis of waterfall cliff face at Niagara Falls', publisher: 'University of Tsukuba', url: 'https://tsukuba.repo.nii.ac.jp/record/21252/files/EG_116-1.pdf' },
    { title: 'The Daredevils of Niagara Falls', publisher: 'Library of Congress', url: 'https://blogs.loc.gov/headlinesandheroes/2019/09/the-daredevils-of-niagara-falls/' },
    { title: 'First barrel ride down Niagara Falls', publisher: 'History.com', url: 'https://www.history.com/this-day-in-history/october-24/first-barrel-ride-down-niagara-falls' },
    { title: 'Evel Knievel Jump Site', publisher: 'Visit Southern Idaho (official tourism office)', url: 'https://visitsouthidaho.com/guided-canyon-rim-trail/locations/knievel-jump-site/' },
    { title: 'Evel Knievel revisits Twin Falls', publisher: 'KTVB (Idaho television news)', url: 'https://www.ktvb.com/article/news/local/208/208-redial-evel-knievel-revisits-snake-river-canyon-30-years-after-trying-to-jump-across/277-b86699b8-e5f8-48e3-820e-9c9e646ca257' },
    { title: 'Waterfall Kayaking Video, Ultimate Adventure Bucket List', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/adventure/article/waterfall-kayaking-video' },
    { title: 'Climbing Spray Ice Helmcken Falls', publisher: 'Will Gadd (climber\'s own site)', url: 'https://willgadd.com/climbing-spray-ice-helmcken-falls/' },
    { title: 'Havasupai Entrance Permit Rules and Regulations', publisher: 'Havasupai Tribe', url: 'https://havasupaireservations.com/havasupai-entrance-permit-rules-and-regulations/' },
  ],
}

export const people: readonly Entry[] = [hydropower, treaty, names, daredevils]
