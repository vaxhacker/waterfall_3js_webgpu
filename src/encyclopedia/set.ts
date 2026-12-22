import type { Entry } from './entry'

const onTheSet: Entry = {
  id: 'on-the-set',
  title: 'On the set',
  subject: 'set',
  summary: 'What the simulator can show of a real waterfall, and what it cannot.',
  text: [
    {
      title: 'One small fall',
      text: [
        'The main fall in every scene drops 6.48 m, about the height of a house of two floors. The rock, the water, the light and the weather change from scene to scene. The drop does not.',
        'Twenty scenes, the World falls, are named for real waterfalls. Each is an interpretation and none is a copy. The article about a fall says what its scene keeps and what it leaves out.',
      ],
    },
    {
      title: 'What it does well',
      text: [
        'The sheet thins as it speeds up. Drops fly out and catch the light, and a [bow](spray-bow) appears where physics puts one. [Ice](set-ice) grows at the rate that cold air allows. [Gravity](control:gravity) can be set for [another world](other-worlds).',
      ],
    },
    {
      title: 'What it cannot do',
      text: [
        'A fall of 800 m turns to mist on the way down. A drop of 6.48 m is far too short for that. The gorge does not wear back, so [retreat](retreat) is shown in a diagram instead. The river has as much water as you give it and knows nothing of the [season](seasons).',
      ],
    },
    {
      title: 'How to use it from here',
      text: [
        'The picture beside many articles is a scene, drawn live as you look. Play runs it in the frame. Load scene puts it into the simulator in place of the one you have now. A link to a control opens the simulator’s own panel at that slider.',
      ],
    },
  ],
  technical: [
    {
      title: 'Making a small fall look big',
      formula: 'free-fall',
      text: [
        'Time goes with the square root of height. The water at [Horseshoe Falls](niagara) drops 51 m, which is 7.9 times as far as here, and takes √7.9 = 2.8 times as long. To give the small fall the pace of the large one, set the [time scale](control:timeScale) to 1 / 2.8 = 0.36.',
        'That matches the falling. It does not match the spray, because drops here are the size of real drops and not an eighth of it.',
      ],
    },
  ],
  scenes: ['Niagara · Horseshoe Falls', 'Victoria Falls', 'Plitvice Lakes'],
  see: ['set-flow', 'set-light', 'set-ice', 'other-worlds', 'kinds', 'measuring'],
  sources: [
    { title: 'Preservation and Enhancement of the American Falls at Niagara (IJC report)', publisher: 'International Joint Commission', url: 'https://legacyfiles.ijc.org/publications/N7.pdf' },
    { title: 'Niagara Falls, Ontario, Canada', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Niagara-Falls-106' },
    { title: 'How fast do raindrops fall?', publisher: 'NASA Global Precipitation Measurement Mission', url: 'https://gpm.nasa.gov/resources/faq/how-fast-do-raindrops-fall' },
  ],
}

const setFlow: Entry = {
  id: 'set-flow',
  title: 'Water on the set',
  subject: 'set',
  summary: 'Flow, foam, spray and wind: the controls that make a fall heavy or thin.',
  text: [
    {
      title: 'How much',
      text: [
        '[Flow rate](control:flow) sets the water that goes over the lip each second, from none to 24 m³/s. At the top of its range that is a little more than the [Lower Falls of the Yellowstone](yellowstone-lower) carry in late autumn. [Flood Stage](scene:Flood Stage) runs near the limit.',
        '[Lip width](control:lip) spreads the same water over a longer edge. A wide lip with a small flow gives threads. A narrow one gives a rope.',
      ],
    },
    {
      title: 'How white',
      text: [
        'Real water turns [white](white-water) as it fills with air. Here [foam](control:foam) sets how much of the water looks bright and broken. [Clear Over the Lip](scene:Clear Over the Lip) shows the crest, where the sheet is still in one piece.',
      ],
    },
    {
      title: 'What flies off',
      text: [
        '[Spray](control:spray) adds drops and [mist](control:mist) thickens the cloud where the water lands. [Crosswind](control:wind) pushes both sideways, up to 4 m/s. That is no more than a gentle breeze, and it is enough to move the finest [spray](spray).',
      ],
    },
  ],
  technical: [
    {
      title: 'Why a small fall can look heavy',
      formula: 'discharge',
      text: [
        'The eye judges a sheet by its thickness, and that follows from the flow for each meter of lip. In the scene [Niagara · Horseshoe Falls](scene:Niagara · Horseshoe Falls) 23.6 m³/s goes over a lip 11.5 m wide. That makes 2.1 m²/s. At the center of the real Horseshoe it is about 3.6 by day, so the small fall has more than half the thickness of water with an eighth of the drop.',
        'The simulator treats the sheet as the diagram in [How much water](discharge) does. Flow divided by width and speed gives the depth of solid water, and air is added on both sides.',
      ],
    },
  ],
  scenes: ['Flood Stage', 'Clear Over the Lip', 'Inside the Plume'],
  see: ['on-the-set', 'discharge', 'white-water', 'spray', 'seasons'],
  sources: [
    { title: 'How streamflow is measured', publisher: 'United States Geological Survey', url: 'https://www.usgs.gov/special-topics/water-science-school/science/how-streamflow-measured' },
    { title: 'The 1950 Niagara Treaty', publisher: 'International Joint Commission', url: 'https://www.ijc.org/en/nbc/watershed/faq/2' },
    { title: 'Spectacular waterfalls are an often-hidden gem of Yellowstone National Park', publisher: 'U.S. Geological Survey', url: 'https://www.usgs.gov/observatories/yvo/news/spectacular-waterfalls-are-often-hidden-gem-yellowstone-national-park' },
    { title: 'Canyon Village and the Grand Canyon', publisher: 'National Park Service', url: 'https://www.nps.gov/yell/planyourvisit/canyonplan.htm' },
  ],
}

const setLight: Entry = {
  id: 'set-light',
  title: 'Light on the set',
  subject: 'set',
  summary: 'Where to put the sun, the moon and yourself to find a bow.',
  text: [
    {
      title: 'Moving the sun',
      text: [
        '[Sun elevation](control:elevation) runs from 4 to 80 degrees and [sun azimuth](control:sun) turns the light all the way around the gorge. A low sun from the side shows every ripple. A sun behind the water makes the edges glow.',
      ],
    },
    {
      title: 'Finding the bow',
      text: [
        'The [bow](spray-bow) stands opposite the sun, so turn until your shadow would point at the spray. If you see nothing, bring the sun down or look lower. [Spray rainbow](control:bowGain) sets how strong it is. [Second bow](control:bowEcho) sets the outer one, which has its colors the other way round.',
        '[The Sun at Your Back](scene:The Sun at Your Back) is ready to use. The diagram in the article on the bow can load it with the sun at the height you choose.',
      ],
    },
    {
      title: 'By moonlight',
      text: [
        '[A Bow by Moonlight](scene:A Bow by Moonlight) uses the moon instead. [Moonbow](control:bowMoon) sets its strength and [moon elevation](control:moonY) its height. A real [moonbow](moonbow) looks gray to most people. This one is allowed its colors.',
      ],
    },
    {
      title: 'The pale one',
      text: [
        'In fog the drops are smaller than a twentieth of a millimeter. Their colors spread and run together into a broad white arch. [The White Bow](scene:The White Bow) shows one over a cold pool.',
      ],
    },
  ],
  technical: [
    {
      title: 'The same sum',
      formula: 'bow',
      text: [
        'The simulator works out the angle of the bow from the bending of light in a drop, for red, green and blue apart. It starts from the [refraction index](control:ior) set for the liquid. With water it finds about 42 degrees. With the liquid methane of [Saffron Moon](scene:Saffron Moon) it finds about 49.',
      ],
    },
  ],
  scenes: ['The Sun at Your Back', 'Double Rainbow All the Way', 'A Bow by Moonlight', 'The White Bow'],
  see: ['spray-bow', 'moonbow', 'spray', 'on-the-set', 'other-worlds'],
  sources: [
    { title: 'How do rainbows form?', publisher: 'United States National Weather Service', url: 'https://www.weather.gov/fgz/Rainbow' },
    { title: 'International Cloud Atlas: primary rainbow', publisher: 'World Meteorological Organization', url: 'https://cloudatlas.wmo.int/en/primary-rainbow.html' },
    { title: 'International Cloud Atlas: secondary bow', publisher: 'World Meteorological Organization', url: 'https://cloudatlas.wmo.int/en/secondary-bow.html' },
    { title: 'Rainbows', publisher: 'HyperPhysics, Georgia State University', url: 'https://hyperphysics.gsu.edu/hbase/atmos/rbowpri.html' },
    { title: 'Moonbow', publisher: 'Atmospheric Optics', url: 'https://atoptics.co.uk/rainbows/moonbow.htm' },
  ],
}

const setIce: Entry = {
  id: 'set-ice',
  title: 'Ice and thaw on the set',
  subject: 'set',
  summary: 'Four controls that freeze a fall, and how they compare with a real winter.',
  text: [
    {
      title: 'Four controls',
      text: [
        '[Frozen fraction](control:freeze) sets how much ice there is to begin with. [Air temperature](control:airTemp) decides whether it grows or melts. [Cold exposure](control:iceHours) says how long it has already been in that air. [Time lapse](control:iceGrowth) makes hours pass with every second you watch.',
      ],
    },
    {
      title: 'Watch it happen',
      text: [
        'In [The River Stops](scene:The River Stops) the air is at −28 °C and about three quarters of an hour goes by each second. The shell starts 8 cm thick and is at its full 20 cm after about half a minute. Then raise the temperature above zero and see it go.',
        '[Ice Cathedral](scene:Ice Cathedral) begins with 12 cm and stays as it is. [Under the Ice Shelf](scene:Under the Ice Shelf) starts with 9 cm and needs more than eight minutes to fill out.',
      ],
    },
    {
      title: 'What is missing',
      text: [
        'The simulator grows a shell on the water and the rock. It does not pile up a [cone](freezing) from falling spray, and it does not jam a river with floes.',
      ],
    },
  ],
  technical: [
    {
      title: 'The same law, a clean winter',
      formula: 'ice',
      text: [
        'The ice grows with the square root of time, as on a real river. The simulator starts from the figures for ice itself: it conducts 2.22 W/(m·K), weighs 917 kg/m³ and gives up 334 kJ/kg as it forms. From nothing, a day at −12 °C makes √(2 × 2.22 × 12 × 86,400 / (917 × 334,000)) = 0.12 m.',
        'Ten days at −10 °C would make 0.35 m by the same law, but the simulator stops at 20 cm. The rule fitted to a snowy river in northern Finland gives 0.015 × √100 = 0.15 m for those ten days. It is lower because it allows for snow on the ice, the shape of the river and a surface that is warmer than the air.',
      ],
    },
  ],
  scenes: ['The River Stops', 'Ice Cathedral', 'Under the Ice Shelf'],
  see: ['freezing', 'on-the-set', 'montmorency', 'helmcken', 'seasons'],
  sources: [
    { title: 'Impacts of hydro-climatically varying years on ice growth and decay in a subarctic river', publisher: 'Water', url: 'https://www.mdpi.com/2073-4441/11/10/2058' },
    { title: 'Specific heat and heat of fusion of ice', publisher: 'National Bureau of Standards', url: 'https://nvlpubs.nist.gov/nistpubs/bulletin/12/nbsbulletinv12n1p49_A2b.pdf' },
  ],
}

const otherWorlds: Entry = {
  id: 'other-worlds',
  title: 'Falls on other worlds',
  subject: 'set',
  summary: 'What a waterfall would do on the Moon, and where the solar system may have had some.',
  text: [
    {
      title: 'Lighter and slower',
      text: [
        'Gravity on the Moon is a sixth of ours. Water dropped from the height of the simulator’s ledge would take 2.8 seconds to land there. Here it takes 1.15. Of course the Moon has no rivers and no air to keep one from boiling away. [Lunar Falls](scene:Lunar Falls) asks you not to mind.',
      ],
    },
    {
      title: 'A dry cliff on Mars',
      text: [
        'Echus Chasma is a chasm near the equator of Mars with cliffs up to 4,000 m high. It is thought to have been one of the planet’s great sources of water. The European Space Agency says that gigantic falls may once have plunged over the edge. Nobody has shown that they did. Lava ran there too, and some of what we see may be its work.',
      ],
    },
    {
      title: 'Rivers on Titan',
      text: [
        'Saturn’s moon Titan has rivers and seas, but they are not water. In 2016 the Cassini team announced canyons 240 to 570 m deep with liquid hydrocarbons in them. No fall has been seen there. It is so cold that the ground along those rivers would be ice where ours is stone.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Valles Marineris](scene:Valles Marineris) has the gravity of Mars and [Saffron Moon](scene:Saffron Moon) has methane and the pull of Titan. Both are imagined. In any scene you can set [gravity](control:gravity) for yourself, from 0.5 to 25 m/s².',
      ],
    },
  ],
  technical: [
    {
      title: 'Same drop, other gravity',
      formula: 'free-fall',
      text: [
        'From 6.48 m water lands after 1.15 s at 11.3 m/s on Earth, after 1.87 s at 6.9 m/s on Mars and after 2.8 s at 4.6 m/s on the Moon. The values of g are 9.81, 3.71 and 1.62 m/s².',
        'From the 4,000 m cliffs of Echus Chasma it would take 46 s and land at 172 m/s if nothing held it back. The air of Mars is very thin, but over such a height it would still count, and the drag is left out here.',
      ],
    },
  ],
  scenes: ['Lunar Falls', 'Valles Marineris', 'Saffron Moon', 'Mars · Rust Tide'],
  see: ['falling', 'on-the-set', 'set-light', 'great-floods', 'denmark-strait'],
  sources: [
    { title: 'Planetary fact sheet', publisher: 'NASA', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/' },
    { title: 'Perspective view of Echus Chasma', publisher: 'European Space Agency', url: 'https://www.esa.int/ESA_Multimedia/Images/2008/07/Perspective_view_of_Echus_Chasma4' },
    { title: 'High cliffs surrounding Echus Chasma on Mars', publisher: 'NASA', url: 'https://science.nasa.gov/image-article/apod-2008-july-23-high-cliffs-surrounding-echus-chasma-on-mars/' },
    { title: 'Cassini finds flooded canyons on Titan', publisher: 'NASA Jet Propulsion Laboratory', url: 'https://www.jpl.nasa.gov/news/cassini-finds-flooded-canyons-on-titan/' },
  ],
}

export const set: readonly Entry[] = [onTheSet, setFlow, setLight, setIce, otherWorlds]
