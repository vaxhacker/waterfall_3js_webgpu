import type { Fall } from '../entry'

const bloodFalls: Fall = {
  id: 'blood-falls',
  title: 'Blood Falls',
  subject: 'falls',
  summary: 'Salt water full of iron, seeping red from the end of a glacier.',
  place: 'Taylor Valley, McMurdo Dry Valleys, Antarctica',
  region: 'antarctica',
  at: [-77.717, 162.267],
  river: 'Brine from under Taylor Glacier',
  kind: 'Seep from a glacier',
  rock: 'Glacier ice',
  text: [
    {
      title: 'Not blood, and not algae',
      text: [
        'The geologist Griffith Taylor saw it first, in 1911, at the end of Taylor Glacier. He put the red down to algae. Fifty years later chemists went to look and found iron. A study of 1979 added the odd part. The brine comes out of the ice without color. It is full of dissolved iron, and only in the air does the iron rust and turn the ice below it red.',
      ],
    },
    {
      title: 'A pipe through the ice',
      text: [
        'It does not run all the time. Brine collects under Taylor Glacier until the pressure opens a way, and then it comes in pulses. In 2017 a team followed that way with radar, some 90 m from the bed of the glacier to the outlet. The first author, Jessica Badgeley, had begun the work as an undergraduate. Salt made it easy, because salty ice and fresh ice look quite different to radar.',
        'The puzzle was how anything can flow through ice as cold as this. Part of the answer is salt, which lowers the freezing point. The other part sounds like a trick. Water gives off heat when it [freezes](freezing), so the brine that freezes to the walls of the crack warms them for the rest. No colder glacier is known with water flowing through it all the time.',
        'One outburst was caught on three instruments at once, by luck, and published in 2026. For about a month brine came out in pulses. A camera watched the ice. A GPS station on the glacier sank and slowed down, as if air were being let out of a mattress. And a string of thermometers in Lake Bonney, at the foot of the glacier, felt brine come in below the surface as well.',
      ],
    },
    {
      title: 'A sea that was left behind',
      text: [
        'The salts are those of seawater, three to four times as strong. A few million years ago, in a warmer time, this valley was a fjord. The sea went out and left some water behind, which shrank and grew saltier. Then the glacier came forward over it and closed the lid. How long ago is put at anything from more than one million years to about 2.5.',
        'There is no light down there and no oxygen. In 2009 Jill Mikucki and her colleagues showed what the microbes live on instead. They use sulfate and iron from the rock to burn what food is left. The iron they leave behind is the soluble kind, so without them there would be less to rust. The red is, in part, their waste.',
        'In August 2026 another team reported something larger. Among 167 samples of water, sediment and dust from around the falls were diatoms, dinoflagellates and ciliates, cells with a nucleus. Whether they came out of the brine or blew in with the wind the authors leave open, and say so.',
      ],
    },
    {
      title: 'A desert with a waterfall',
      text: [
        'The McMurdo Dry Valleys get about 10 cm of snow a year, and mountains hold back the ice sheet. The mean temperature in Taylor Valley is between −16 and −21 °C. Places like the one under this glacier may exist below the ice caps of Mars, and perhaps in the sea under the ice of Jupiter’s moon Europa. That is one reason why a red stain at the end of a glacier has been studied more closely than most big waterfalls.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'No scene shows Blood Falls. For the company it keeps, look at [Antarctica · The Black Lead](scene:Antarctica · The Black Lead) and [Under the Ice Shelf](scene:Under the Ice Shelf). For the other kind of red, [Exit Through Europa](scene:Exit Through Europa) goes where some of the people who study this place would like to go.',
      ],
    },
  ],
  technical: [
    {
      title: 'How salty is that',
      text: [
        'Brine taken from inside the glacier held 126 g of dissolved solids per liter. The water that comes out at the falls holds 100 to 110. For chloride, the main part of it, the glacier’s brine has 3.65 times as much as seawater. In the glacier the brine measured −7.1 °C and was still liquid. Fresh water at that temperature would have been ice long before.',
      ],
    },
  ],
  see: ['freezing', 'denmark-strait', 'kinds', 'krimml', 'nansen'],
  sources: [
    { title: 'Researchers solve the century-old mystery of Blood Falls', publisher: 'University of Alaska Fairbanks', url: 'https://www.uaf.edu/news/archives/news-archives-2010-2021/researchers-solve-the-100-year-old-mystery-of-blood-falls.php' },
    { title: 'Life at Blood Falls', publisher: 'NASA Astrobiology', url: 'https://astrobiology.nasa.gov/news/life-at-blood-falls/' },
    { title: 'The Geochemistry of Englacial Brine From Taylor Glacier, Antarctica (2019)', publisher: 'American Geophysical Union (JGR Biogeosciences), via NSF Public Access', url: 'https://par.nsf.gov/servlets/purl/10163383' },
    { title: 'Geomicrobiology of Blood Falls (Mikucki et al., 2004)', publisher: 'Aquatic Geochemistry, via Montana State University', url: 'https://www.montana.edu/priscu/documents/Publications/MikuckiEtAl2004SalineDischarge.pdf' },
    { title: 'Unlikely life thriving at Antarctica\'s Blood Falls (2009 news release)', publisher: 'EurekAlert (research institution release)', url: 'https://www.eurekalert.org/news-releases/709721' },
    { title: 'Glacier surface lowering and subglacial outflow coincide with Blood Falls discharge (Doran et al., Antarctic Science, 2026)', publisher: 'Astrobiology.com', url: 'https://astrobiology.com/2026/02/ice-planet-recon-glacier-surface-lowering-and-subglacial-outflow-coincide-with-blood-falls-discharge-in-the-mcmurdo-dry-valleys.html' },
    { title: 'Red marks the spot: Network of complex microbes discovered at mysterious Blood Falls (2026)', publisher: 'Yale News', url: 'https://news.yale.edu/2026/08/04/red-marks-spot-network-complex-microbes-discovered-mysterious-blood-falls' },
  ],
}

const denmarkStrait: Fall = {
  id: 'denmark-strait',
  title: 'Denmark Strait Cataract',
  subject: 'falls',
  summary: 'The largest waterfall of all, cold water sinking through the sea to a depth of about 3,500 m.',
  place: 'Under the sea between Greenland and Iceland',
  region: 'sea',
  at: [66, -27],
  river: 'Cold water of the Nordic Seas',
  height: [2400, 3500],
  flow: [3070000, 5000000],
  notes: { height: 'The usual 3,500 m is the depth that the water reaches. The sill is itself 600 m down or a little more, so the drop is less.', flow: 'Recent measurements at the sill give 3.07 to 3.5 million. An older estimate gives 5 million.' },
  kind: 'Undersea overflow',
  text: [
    {
      title: 'Water falling through water',
      text: [
        'A ridge runs under the sea from Greenland to Iceland and on to Scotland. North of it lies the cold water of the Nordic Seas, piled up deeper than the ridge is high. In the Denmark Strait the ridge has a gap about 650 m down, and there the cold water spills over. It is denser than the Atlantic on the other side, so it goes down the slope under it, to a depth of 3,000 or 3,500 m depending on who draws the line. No fall on land comes near that. Nothing shows at the surface.',
        'It is no curtain. The layer is 50 to 300 m thick at the sill, and it drifts. The earth’s turning pulls it to the right, so it does not go straight down but slants along the side of Greenland. Off Angmagssalik, some 500 km on, it has sunk to 1,400 m and more. That is a slope of one or two meters per kilometer. Many rivers are steeper.',
      ],
    },
    {
      title: 'A fall that gains water',
      text: [
        'A river has the same water below a fall as above it. This one has more. On the way down it tears at the warmer water overhead and stirs it in. At the sill the average is 3.1 to 3.5 million m³/s, by three recent counts. Some 300 km on it was once measured at 5.2 million, and off Angmagssalik, with a second overflow that has joined it from the east, at 10.7. The deeper it gets, the bigger and the less cold it is.',
        'Whirls 20 to 40 km wide ride along with the flow and do part of the mixing. In the first 200 km they are not enough to explain the warming, and waves breaking inside the sea must do the rest. No one has yet settled which does more there. For comparison, the [Congo at Inga](inga) carries about 42,000 m³/s.',
      ],
    },
    {
      title: 'Thirty meters, one record',
      text: [
        'In February and March 1967 Val Worthington of Woods Hole put 30 current meters into the strait. Twenty were never seen again. Those that came back had felt water moving at up to 1.4 m/s. “It was a disaster,” he wrote later. “When you put out 30 current meters and get one usable record, you can’t crow too much.” The first number that people quoted, 5 million m³/s, came out of this. Others soon got 2.5.',
        'The next enemy was the trawlers, which plow the bottom and take moorings with them. Instruments have been kept there since 1996 all the same. In 20 years they showed plenty of pulses and no trend. That matters, because this water feeds the lower half of the slow circulation that turns the Atlantic over.',
        'What the flow does to the ground is less well known. In the summer of 2023 a Spanish expedition from Barcelona left instruments in the deep for a year to find out how much mud it moves and whether it carves its own bed.',
      ],
    },
    {
      title: 'On the set',
      text: [
        'No scene shows it, and there would be nothing to see. The nearest thing is a cold day in a doorway: the cold air goes out along the floor. In [Under the Ice Shelf](scene:Under the Ice Shelf) the app at least goes under water.',
      ],
    },
  ],
  technical: [
    {
      title: 'Slower than it sounds',
      text: [
        'A drop of 2,900 m would bring a stone in empty space to 239 m/s. This water passes the sill at 0.3 to 0.5 m/s on average. A cold spell at the sill is felt 500 km downstream 13 days later, which is 0.45 m/s, a slow walk. It is only slightly denser than the water around it, so gravity pulls on the small difference and friction takes most of the rest. The rules in [Falling water](falling) do not carry over.',
        'Still, there is no lack of quantity. At 3.07 million m³/s the strait passes 97,000 km³ a year. That would fill Lake Superior, 12,100 km³, in 46 days.',
      ],
    },
  ],
  see: ['discharge', 'falling', 'inga', 'blood-falls', 'horizontal-falls'],
  sources: [
    { title: 'Where is Earth\'s largest waterfall?', publisher: 'NOAA National Ocean Service', url: 'https://oceanservice.noaa.gov/facts/largest-waterfall.html' },
    { title: 'Interrogating the \'Great Ocean Conveyor\'', publisher: 'Woods Hole Oceanographic Institution (Oceanus)', url: 'https://www.whoi.edu/oceanus/feature/interrogating-the-great-ocean-conveyor/' },
    { title: 'Giant Ocean Cataracts (J. A. Whitehead, 1989)', publisher: 'Scientific American', url: 'https://www2.whoi.edu/staff/jwhitehead/wp-content/uploads/sites/123/2017/12/1989_Whitehead_Giant_SciAmer.pdf' },
    { title: 'Transport estimates and variability of the Denmark Strait Overflow, 1996–2016', publisher: 'European Geosciences Union, General Assembly 2017', url: 'https://meetingorganizer.copernicus.org/EGU2017/EGU2017-7613.pdf' },
    { title: 'The Emergence of the North Icelandic Jet and Its Evolution from Northeast Iceland to Denmark Strait', publisher: 'Journal of Physical Oceanography, in the NSF Public Access Repository', url: 'https://par.nsf.gov/servlets/purl/10142120' },
    { title: 'On the origin and propagation of Denmark Strait overflow water anomalies in the Irminger Basin (Jochumsen et al., 2015)', publisher: 'Journal of Geophysical Research, via the University of East Anglia', url: 'https://ueaeprints.uea.ac.uk/id/eprint/53535/1/Jochumsen_et_al_2015_Journal_of_Geophysical_Research_Oceans.pdf' },
    { title: 'Entrainment in the Denmark Strait overflow plume by meso-scale eddies (Voet and Quadfasel, 2010)', publisher: 'Ocean Science (European Geosciences Union)', url: 'https://os.copernicus.org/articles/6/301/2010/os-6-301-2010.pdf' },
    { title: 'Physical features of the Great Lakes', publisher: 'United States Environmental Protection Agency', url: 'https://www.epa.gov/greatlakes/physical-features-great-lakes' },
    { title: 'Investigating the world’s largest undersea waterfall in the Atlantic Ocean', publisher: 'Hydro International', url: 'https://www.hydro-international.com/content/news/investigating-the-world-s-largest-undersea-waterfall-in-the-atlantic-ocean' },
  ],
}

const nansen: Fall = {
  id: 'nansen',
  title: 'The fall on the Nansen Ice Shelf',
  subject: 'falls',
  summary: 'A river of meltwater, 130 m wide, that went over the edge of Antarctica.',
  place: 'Terra Nova Bay, Victoria Land, Antarctica',
  region: 'antarctica',
  at: [-74.883, 163.167],
  river: 'Nansen River, on the ice, in summer',
  width: 130,
  kind: 'Slot in ice, seasonal',
  rock: 'None. Ice, 200 m thick, afloat.',
  text: [
    {
      title: 'A river that lives a few weeks',
      text: [
        'The ground here is ice, and the ice is floating. The Nansen Ice Shelf is the seaward end of two glaciers, some 2,000 km² of it, 200 m thick at the front and moving out to sea by 150 m a year. In the few warm weeks of summer the surface melts. Water collects in the low places, finds others, and runs off as streams that join into a river 18 km long and 100 m wide. At the end it falls into a crack in the ice, and so into the sea.',
        'In January 2014 Korean researchers flew over it in a helicopter and filmed the fall. It was 130 m wide. By the reckoning of a team led by Robin Bell of Columbia University it could carry off all the water that melts on the shelf in a year in seven days. Bell compared it with the Potomac on a weak day. Then the sun gets lower and the river freezes where it stands.',
      ],
    },
    {
      title: 'Seen before',
      text: [
        'It came as news in 2017, but not to everyone. Members of Shackleton’s expedition had met rivers on this shelf in 1909. Three years later six men of Scott’s last expedition, the Northern Party, were put ashore on this coast with sledges for a summer’s work. In his book Raymond Priestley describes a camp beside a stream a few feet wide and very swift that had cut itself a bed in the ice, and soon after it a gully a hundred feet deep that stopped them. Some 50 km farther north they saw a stream pouring out of a hole in the front of an ice cliff.',
        'Then the ship could not get back to them. They lived on seal and penguin through the winter, seven months “in a hole in the snow”, as Priestley has it, and walked home in the spring. People remember that part. Bell’s team read the notebooks for the other part, the measurements, and could show that this ice has been draining itself for more than a century. An aerial photograph of January 1975 has a waterfall too, in another place, at the very front of the shelf.',
      ],
    },
    {
      title: 'A drain or a saw',
      text: [
        'Meltwater can kill an ice shelf. It goes down into the cracks and wedges them open. In 2002 the Larsen B shelf, which had stood for more than 10,000 years, went to pieces in little more than a month, and by one theory it was a single draining lake that set off all the rest. A shelf with a river gets rid of its water before it can do that. So the river protects the ice, said Bell’s team in 2017.',
        'A year later a team led by Christine Dow looked at the crack. It had been there since 1987 at the latest, 4 km long at first and 20 in the end, right above a channel that warm sea water had melted into the ice from below. The thin ice over the channel sags, the river runs in the dip, and the dip leads it straight to the weakest spot. In April 2016 the front of the shelf broke off along the crack that the waterfall had been falling into, and two icebergs went to sea, one of 153 km² and one of 61.',
        'So the fall in the film is gone, together with the place where it was. There is already a new crack farther back. It opened over the same channel.',
      ],
    },
  ],
  technical: [
    {
      title: 'The most the edge can be',
      text: [
        'We found no measured height for the fall. You can work out what it can be at most. Ice weighs about 917 kg/m³ and sea water about 1,027, so a floating slab shows a little more than a tenth of its thickness. For 200 m that is 21 m. If the crack is open down to the sea, the river falls at most that far, and less if it has cut into the ice first.',
      ],
    },
  ],
  see: ['blood-falls', 'freezing', 'morsarfoss', 'denmark-strait', 'horizontal-falls', 'seasons'],
  sources: [
    { title: 'Antarctic ice shelf potentially stabilized by export of meltwater in surface river (Bell et al., 2017)', publisher: 'Nature', url: 'https://www.nature.com/articles/nature22048' },
    { title: 'Basal channels drive active surface hydrology and transverse ice shelf fracture (Dow et al., 2018)', publisher: 'Science Advances', url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6007161/' },
    { title: 'Water is streaming across Antarctica (2017)', publisher: 'Columbia Climate School', url: 'https://news.climate.columbia.edu/2017/04/19/water-is-streaming-across-antarctica' },
    { title: 'R. E. Priestley, Antarctic Adventure: Scott’s Northern Party (1915)', publisher: 'Internet Archive', url: 'https://archive.org/stream/antarcticadventu00prie/antarcticadventu00prie_djvu.txt' },
    { title: 'Antarctica is covered with more meltwater than thought (2017)', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/science/article/antarctica-meltwater-lakes-streams-ice-shelf-environment' },
    { title: 'Meltwater rivers could endanger Antarctic ice shelves (2022)', publisher: 'Discover Magazine', url: 'https://www.discovermagazine.com/meltwater-rivers-could-endanger-antarctic-ice-shelves-43582' },
  ],
}

export const iceAndSea: readonly Fall[] = [bloodFalls, denmarkStrait, nansen]
