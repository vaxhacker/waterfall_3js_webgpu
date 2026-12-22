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
      title: 'Rust, not blood',
      text: [
        'The brine under Taylor Glacier is salty and full of dissolved iron. When it reaches the air the iron rusts, and the ice below turns red. It comes out only now and then. The geologist Griffith Taylor saw it first, in 1911.',
        'In 2017 a team reported that it had traced the path by radar, about 90 m long, through the glacier. Salt, and the heat that water gives off as it freezes, keep it liquid inside ice as cold as this.',
      ],
    },
    {
      title: 'Old sea, small life',
      text: [
        'The salts look like those of ancient seawater, shut in under the ice for perhaps more than a million years. Microbes live in it with no light and no oxygen. They get by on compounds of sulfur and iron.',
      ],
    },
  ],
  see: ['freezing', 'other-worlds', 'denmark-strait'],
  sources: [
    { title: 'Researchers solve the century-old mystery of Blood Falls', publisher: 'University of Alaska Fairbanks', url: 'https://www.uaf.edu/news/archives/news-archives-2010-2021/researchers-solve-the-100-year-old-mystery-of-blood-falls.php' },
    { title: 'Life at Blood Falls', publisher: 'NASA Astrobiology', url: 'https://astrobiology.nasa.gov/news/life-at-blood-falls/' },
    { title: 'The Geochemistry of Englacial Brine From Taylor Glacier, Antarctica (2019)', publisher: 'American Geophysical Union (JGR Biogeosciences), via NSF Public Access', url: 'https://par.nsf.gov/servlets/purl/10163383' },
    { title: 'Geomicrobiology of Blood Falls (Mikucki et al., 2004)', publisher: 'Aquatic Geochemistry, via Montana State University', url: 'https://www.montana.edu/priscu/documents/Publications/MikuckiEtAl2004SalineDischarge.pdf' },
    { title: 'Unlikely life thriving at Antarctica\'s Blood Falls (2009 news release)', publisher: 'EurekAlert (research institution release)', url: 'https://www.eurekalert.org/news-releases/709721' },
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
  flow: [3200000, 5000000],
  notes: { height: 'The usual 3,500 m is the depth that the water reaches. The sill is itself 600 m down or a little more, so the drop is less.', flow: 'Recent measurements give 3.2 to 3.5 million. An older estimate gives 5 million.' },
  kind: 'Undersea overflow',
  text: [
    {
      title: 'Water falling through water',
      text: [
        'Cold water is denser than warm. Water from the Nordic Seas reaches a sill between Greenland and Iceland, some 600 m down. It slides under the warmer water beyond and runs down the slope to a depth of about 3,500 m. No fall on land comes near it. Nothing shows at the surface.',
        'It carries 3.2 to 3.5 million m³/s by recent measurements. That is about 80 times the [Congo at Inga](inga).',
      ],
    },
    {
      title: 'Measuring what you cannot see',
      text: [
        'In February and March 1967 Val Worthington of Woods Hole set 30 current meters across the flow and got one usable record. Moorings have followed it since 1996. It feeds the lower branch of the slow circulation that turns the Atlantic over.',
      ],
    },
  ],
  technical: [
    {
      title: 'Slower than it sounds',
      text: [
        'A drop of 2,900 m would bring a stone in empty space to 239 m/s. This water moves nothing like that fast. It is only slightly denser than the water around it, so gravity pulls on the small difference and friction takes most of the rest. The rules in [Falling water](falling) do not carry over.',
      ],
    },
  ],
  see: ['discharge', 'falling', 'inga', 'blood-falls'],
  sources: [
    { title: 'Where is Earth\'s largest waterfall?', publisher: 'NOAA National Ocean Service', url: 'https://oceanservice.noaa.gov/facts/largest-waterfall.html' },
    { title: 'Interrogating the \'Great Ocean Conveyor\'', publisher: 'Woods Hole Oceanographic Institution (Oceanus)', url: 'https://www.whoi.edu/oceanus/feature/interrogating-the-great-ocean-conveyor/' },
    { title: 'Giant Ocean Cataracts (J. A. Whitehead, 1989)', publisher: 'Scientific American', url: 'https://www2.whoi.edu/staff/jwhitehead/wp-content/uploads/sites/123/2017/12/1989_Whitehead_Giant_SciAmer.pdf' },
    { title: 'Transport estimates and variability of the Denmark Strait Overflow, 1996–2016', publisher: 'European Geosciences Union, General Assembly 2017', url: 'https://meetingorganizer.copernicus.org/EGU2017/EGU2017-7613.pdf' },
    { title: 'The Emergence of the North Icelandic Jet and Its Evolution from Northeast Iceland to Denmark Strait', publisher: 'Journal of Physical Oceanography, in the NSF Public Access Repository', url: 'https://par.nsf.gov/servlets/purl/10142120' },
  ],
}

export const iceAndSea: readonly Fall[] = [bloodFalls, denmarkStrait]
