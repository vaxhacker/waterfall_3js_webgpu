import { feet, type Fall } from '../entry'

const banGiocDetian: Fall = {
  id: 'ban-gioc-detian',
  title: 'Bản Giốc–Detian Falls',
  subject: 'falls',
  summary: 'Broad fans of water over limestone, with a border down the middle.',
  place: 'Cao Bằng, Vietnam, and Guangxi, China',
  region: 'asia',
  at: [22.856, 106.722],
  river: 'Quây Sơn (Guichun)',
  height: [53, 70],
  drop: [30, 35],
  width: [200, 300],
  flow: 55,
  notes: { height: '53 m in Vietnamese sources, up to 70 m in Chinese ones', drop: 'The main fall, in three tiers', width: 'With the second fall beside it', flow: 'One published mean' },
  kind: 'Tiered fans',
  rock: 'Limestone',
  names: 'Bản Giốc (Vietnamese), Detian and Banyue (Chinese)',
  text: [
    {
      title: 'Two falls and a line',
      text: [
        'The river is called Quây Sơn in Vietnam and Guichun in China. It rises in China, runs through Vietnam, comes back and becomes the border, and then goes over the edge. The main fall comes down in three tiers, 30 to 35 m high. In the middle a hump of rock covered with trees splits it into three white streams. A second, thinner fall stands beside it, wholly in Vietnam.',
        'In the rains the two run together. Chinese papers give 208 m from side to side for that, Vietnamese ones 300. The heights do not agree either: 53 m in all in Vietnam, up to 70 in China. They probably count different steps. See [Measuring a waterfall](measuring).',
      ],
    },
    {
      title: 'Where to put a border in falling water',
      text: [
        'Between 1974 and 1979 the two countries held three rounds of talks about their border and got nowhere. A treaty followed on 30 December 1999. The falls were left for the end. They went into one package with the mouth of another river, and the package was settled in the last days of 2008. The line starts at an old boundary stone, crosses an islet and meets the main fall at the middle of its face. Then it follows the main current downstream.',
        'Both sides promised at the same time to build nothing artificial at the falls. In September 2023 they opened a zone of 2 km² on each side for trial, and for good on 15 October 2024. Groups may cross for a limited time and look at the same water from the other country. By August 2026 more than 70,000 had.',
      ],
    },
    {
      title: 'Limestone that grows',
      text: [
        'All around stand the steep green cones of a karst country, land shaped by rock that dissolves. What the river dissolves upstream it lays down again here. The steps of the fall have rims of tufa, built by the lime in the water, as at [Plitvice](plitvice) and [Kuang Si](kuang-si). A fault runs through the valley below.',
        'After heavy rain upstream the river carries silt and the fall turns brown-gold. From October to May it is clearer and calmer. Rice along the river ripens in September and October.',
      ],
    },
    {
      title: 'Dry until eleven',
      text: [
        'In April 2023 visitors found the second fall dry and the main one nearly so. There had been little rain, and a power station upstream was filling its basin from dawn until eleven. Water came for about four hours, and then it was over for the day. People who sold lunch at the falls knew the times. The visitors did not. The office in charge asked the province for water from eight to five.',
        'It was a small case of what happened at [Jog](jog) and the [Blue Nile](blue-nile) for good.',
      ],
    },
    {
      title: 'Wheels and rafts',
      text: [
        'Tày people live at Bản Giốc in houses on stilts, with wooden water wheels that turn day and night. The Chinese side is Zhuang country. Trade across the river was here before the zone. In 2015 a reporter from Beijing watched Vietnamese women pole over on bamboo rafts to sell him bracelets. In the town below the falls on the Chinese side, a cook who married across the river makes a noodle soup out of both kitchens.',
        'China names the main fall for the village of Detian and calls the second Banyue. Vietnam calls the whole Bản Giốc. The morning sun puts [bows](spray-bow) in the spray, and those belong to whoever stands in the right place.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Bản Giốc–Detian Falls](scene:Bản Giốc–Detian Falls) is an interpretation: three broad fans between stands of bamboo, and low cloud under limestone peaks. No border is marked.',
        'More [silt](control:riverSilt) gives the color of August. [Jade Monsoon](scene:Jade Monsoon) and [Bamboo Downpour](scene:Bamboo Downpour) stand in the same sort of country.',
      ],
    },
  ],
  scenes: ['Bản Giốc–Detian Falls'],
  see: ['huangguoshu', 'measuring', 'spray-bow'],
  sources: [
    { title: 'Thác Bản Giốc ngày nắng đẹp', publisher: 'Nhân Dân', url: 'https://nhandan.vn/thac-ban-gioc-ngay-nang-dep-post708762.html' },
    { title: 'Sự kiện có ý nghĩa lịch sử trọng đại trong quan hệ Việt Nam - Trung Quốc (interview with Deputy Foreign Minister Vũ Dũng)', publisher: 'Nhân Dân', url: 'https://nhandan.vn/su-kien-co-y-nghia-lich-su-trong-dai-trong-quan-he-viet-nam-trung-quoc-post516783.html' },
    { title: 'Bản Giốc - thác nước tự nhiên lớn nhất Đông Nam Á', publisher: 'Báo Cao Bằng (provincial newspaper)', url: 'https://baocaobang.vn/Ban-Gioc-thac-nuoc-tu-nhien-lon-nhat-Dong-Nam-A-32066.html' },
    { title: 'Ban Gioc waterfalls among world\'s most scenic border crossings', publisher: 'VietnamPlus (Vietnam News Agency)', url: 'https://en.vietnamplus.vn/ban-gioc-waterfalls-among-worlds-most-scenic-border-crossings/248540.vnp' },
    { title: 'Ban Gioc Waterfall: Majestic beauty on the Northern border', publisher: 'Vietnam National Authority of Tourism (vietnam.travel)', url: 'https://vietnam.travel/things-to-do/ban-gioc-waterfall-majestic-beauty-northern-border/' },
    { title: 'Thác Bản Giốc lớn nhất Đông Nam Á nằm ở Cao Bằng', publisher: 'Thanh Niên', url: 'https://thanhnien.vn/thac-ban-gioc-lon-nhat-dong-nam-a-nam-o-cao-bang-18526120316154901.htm' },
    { title: '中越德天（板约）瀑布跨境旅游合作区正式运营 (Ministry of Culture and Tourism notice page)', publisher: 'Ministry of Culture and Tourism of China', url: 'https://www.mct.gov.cn/wlbphone/wlbydd/xxfb/qglb/gx/202410/t20241030_955959.html' },
    { title: 'China\'s first cross-border tourism cooperation zone operational', publisher: 'Xinhua', url: 'https://english.news.cn/20241015/7adf55580ed14309bddb522c1e8c2a3e/c.html' },
    { title: '德天瀑布迎丰水期，广西边关文旅持续升温', publisher: 'Xinhua', url: 'https://www.news.cn/local/20260813/8f104d9ddac14bfd87f23434ce1e198f/c.html' },
    { title: '东西问｜胡超：中越跨境旅游合作区有何开创性意义？', publisher: 'China News Service', url: 'https://www.chinanews.com.cn/cj/2023/09-19/10080556.shtml' },
    { title: '中越边关“画”中行', publisher: 'People\'s Daily Overseas Edition', url: 'http://paper.people.com.cn/rmrbhwb/html/2015-04/21/content_1556279.htm' },
    { title: 'People\'s Daily Overseas Edition feature on Detian Falls, 14 May 2016', publisher: 'People\'s Daily Overseas Edition', url: 'http://paper.people.com.cn/rmrbhwb/html/2016-05/14/content_1679080.htm' },
    { title: 'Visitors advised on when to see Bản Giốc (in Vietnamese, 21 April 2023)', publisher: 'VietnamPlus (Vietnam News Agency)', url: 'https://www.vietnamplus.vn/khuyen-cao-du-khach-lua-chon-thoi-gian-khi-tham-quan-thac-ban-gioc-post858394.vnp' },
    { title: 'Bản Giốc Waterfall', publisher: 'Showcaves of the World', url: 'https://showcaves.com/english/vn/karst/BanGioc.html' },
  ],
}

const jog: Fall = {
  id: 'jog',
  title: 'Jog Falls',
  subject: 'falls',
  summary: 'Four falls side by side, each with a name, at their best in the monsoon.',
  place: 'Sagara, Karnataka, India',
  region: 'asia',
  at: [14.23, 74.81],
  river: 'Sharavathi',
  height: 253,
  notes: { height: 'From the Indian Institute of Science and the state tourism office. The district’s page says 900 feet, or 274 m.' },
  kind: 'Four plunges side by side',
  rock: 'Archaean schist and gneiss',
  names: 'Also Gersoppa Falls and Jogada Gundi',
  text: [
    {
      title: 'Raja, Roarer, Rocket and Rani',
      text: [
        'The Sharavathi runs about 130 km from its spring in the Western Ghats to the Arabian Sea. Two thirds of the way down it reaches the edge of the hills and splits. Raja, the king, goes down almost the whole 253 m in one smooth leap. Roarer starts lower, drops into a basin and comes out of it shouting. Rocket hits a ledge and shoots out in a long curve that throws sparks of spray. Rani, the queen, spreads down the rock like cloth. British visitors called her La Dame Blanche, the white lady.',
        'Around 1,400 steps are cut into the opposite side. They go down to the foot, and in the wet months into the cloud.',
      ],
    },
    {
      title: 'What a monsoon could do',
      text: [
        'Before the dams the river had two faces. James Burgess, who had been there in 1880, described both in the Indian Antiquary in 1913. In the dry season four separate streams, and in the rains one edge from side to side with 2.4 m of water going over it, and nothing to see but cloud. In August 1844 a Captain Newbold put the flow at 43,000 cubic feet a second. That is 1,200 m³/s, about half of [Niagara](niagara).',
        'The bungalow by the falls kept a visitors’ book. A civil servant named Gordon Forbes left a poem in it that calls the river “unnamed yet ancient”. It had a name, of course. He had only not asked.',
      ],
    },
    {
      title: 'Turned down',
      text: [
        'The Linganamakki dam, 11 km upstream, was finished in 1964. Since then the river belongs to the [turbines](hydropower) for most of the year. The first big station had started in 1948, and the new one was some eight times as strong, at 1,035 MW. The lake behind the dam took all or part of 175 villages. About 12,000 people had to go.',
        'Four thin lines on dark rock are now the common view. From June to September the rain fills the streams below the dam as well as the lake, and when the lake is full the gates open. Then there is Jog again.',
      ],
    },
    {
      title: 'The forest below',
      text: [
        'The gorge under the falls is thick evergreen forest, and lion-tailed macaques live in it. They are monkeys with a pale mane that spend their lives in the trees. Only about 2,500 are left in the wild, and the sanctuary in this valley has some 700, more than any other protected place.',
        'In 2025 the national wildlife board agreed in principle to a new pumped storage plant of 2,000 MW in the sanctuary. Then it sent a panel to look. In March 2026 the panel advised against it. The plan, it said, had neither technical merit nor public interest.',
      ],
    },
    {
      title: 'Old rock, old names',
      text: [
        'The rocks of the region are Archaean, more than 2.5 billion years old, about as old as rock under a waterfall gets. For a long time the falls were called Gersoppa, after a village downstream. Its Jain rulers were set up in 1409, and several of them were queens. The last one died in 1608. Jog is said to be a Kannada word for a fall.',
      ],
    },
    {
      title: 'On the set',
      text: [
        '[Jog Falls](scene:Jog Falls) is an interpretation of the monsoon. Four streams cross dark, wet rock with rain blowing past. The drop is 6.5 m, a fortieth of the real one.',
        'To close the dam, bring [Flow rate](control:flow) down to where only threads are left. The [rain](control:rain) will not notice.',
      ],
    },
  ],
  technical: [
    {
      title: 'What Newbold’s flood was worth',
      formula: 'power',
      text: [
        '43,000 cubic feet a second is 1,218 m³/s. Over 253 m that is 1,000 × 9.81 × 1,218 × 253 = 3,020 MW, three times the station of 1964. A flood like that lasts days, though, and lamps are lit all year. The dam exists to spread it out.',
      ],
    },
  ],
  scenes: ['Jog Falls'],
  see: ['seasons', 'hydropower', 'dudhsagar', 'nohkalikai', 'athirappilly'],
  sources: [
    { title: 'Study area: Sharavathi river basin', publisher: 'Indian Institute of Science, Centre for Ecological Sciences', url: 'https://wgbis.ces.iisc.ac.in/energy/water/paper/Cumulative/studyarea.htm' },
    { title: 'Conservation of endangered fauna in the Sharavathi river basin (ETR 22)', publisher: 'Indian Institute of Science, Centre for Ecological Sciences', url: 'https://wgbis.ces.iisc.ac.in/biodiversity/pubs/ETR/ETR22/ETR22.pdf' },
    { title: 'Places of interest, Shivamogga district', publisher: 'Government of Karnataka, Shivamogga District (NIC)', url: 'https://shivamogga.nic.in/en/places-of-interest/' },
    { title: 'Gersoppa, Falls of', publisher: 'Encyclopaedia Britannica, 11th edition (1911), at Wikisource', url: 'https://en.wikisource.org/wiki/1911_Encyclop%C3%A6dia_Britannica/Gersoppa,_Falls_of' },
    { title: 'When the Jog falls beckon', publisher: 'Deccan Herald', url: 'https://www.deccanherald.com/india/karnataka/when-jog-falls-beckon-2288445' },
    { title: 'Jog Falls', publisher: 'Karnataka Tourism', url: 'https://karnatakatourism.org/en/attractions/jog-falls/' },
    { title: 'The Jog or Gersappe Falls (Indian Antiquary, November 1913)', publisher: 'James Burgess, via the Jain eLibrary', url: 'https://jainqq.org/explore/032534/299' },
    { title: 'In-principle nod to Sharavathi Valley hydel project in endangered lion-tailed macaque sanctuary (11 July 2025)', publisher: 'Down To Earth', url: 'https://www.downtoearth.org.in/amp/story/environment/in-principle-nod-to-sharavathi-valley-hydel-project-in-endangered-lion-tailed-macaque-sanctuary' },
    { title: 'Panel set up by national wildlife board opposes pumped storage project in Sharavathi valley (10 March 2026)', publisher: 'Deccan Herald', url: 'https://www.deccanherald.com/india/karnataka/nbwl-panel-for-rejection-of-sharavathi-pumped-storage-project-3925871' },
  ],
}

const dudhsagar: Fall = {
  id: 'dudhsagar',
  title: 'Dudhsagar Falls',
  subject: 'falls',
  summary: 'The “sea of milk”, with a railway across its face.',
  place: 'Goa, India',
  region: 'asia',
  at: [15.313, 74.314],
  river: 'Mandovi',
  height: [306, 310],
  notes: { height: 'A state page says 600 m. Elevation data does not support it.' },
  kind: 'Tiered',
  names: '“Sea of milk”',
  text: [
    {
      title: 'Trains past the water',
      text: [
        'Halfway up the fall there is a railway bridge. The upper Mandovi comes off the edge of the Deccan, spreads over the rock in three streams, pulls itself together to pass under the line and spreads again below it. The name means “sea of milk”, for the [white](white-water) of it.',
        'The line was a Portuguese idea and British work. Lisbon wanted its port of Mormugão connected with British India, promised the builders five per cent on their money whatever happened, and opened the first works on 31 October 1882. The climb through the Ghats took seven bridges, five viaducts and twelve tunnels, and was finished in 1887. The trade never came, and the line lost money into the 20th century.',
        'Freight did come in the end. The ghat section climbs 513 m in 26 km at up to 1 in 37. A coal train of 5,400 tonnes goes up with two engines in front and three pushing, 20,000 horsepower in all. Trains stop at a small station called Dudhsagar for the railway’s own reasons, and people who want to see the fall get down there too.',
      ],
    },
    {
      title: 'Not on the track',
      text: [
        'In the dry months it is a thin thing. In the monsoon it fills its cliff, and the crowds come. The easy way is along the rails, through the tunnels, and it is not allowed. On one Sunday in July 2023 the police turned back several hundred people. On another in July 2026 they fined 32.',
      ],
    },
    {
      title: 'Half the height',
      text: [
        'One page of the state government gives 600 m from head to foot. The Forest Department of the same state gives 306, in two segments. A database that checked the slope against elevation data found it nowhere near 600, and calls the 310 m on a sign there realistic. Two offices of one government differ by a factor of two. See [Measuring a waterfall](measuring) for how such things happen.',
        'Around it is a park of 240 km² with tigers, leopards, gaur and sloth bears. In the same park is the Devil’s Canyon, where the river goes with great violence through crossed cracks and passages under water.',
      ],
    },
  ],
  technical: [
    {
      title: 'A train against a waterfall',
      formula: 'power',
      text: [
        'Lifting 5,400 tonnes by 513 m takes 27 GJ, or 7.5 MWh, before friction. Five engines with 20,000 hp give 15 MW, so even without losses the climb takes half an hour. Water does it the other way. 1 m³/s falling 310 m gives up 3 MW, and five such cubic meters a second would match the train.',
      ],
    },
  ],
  see: ['white-water', 'jog', 'seasons', 'measuring'],
  sources: [
    { title: 'Dudhsagar Waterfalls', publisher: 'Government of Goa', url: 'https://www.goa.gov.in/places/dudhsagar-waterfalls/' },
    { title: 'Bhagwan Mahavir National Park', publisher: 'Goa Forest Department', url: 'https://forest.goa.gov.in/node/1187' },
    { title: 'Dudhsagar Falls, India', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Dudhsagar-Falls-26' },
    { title: 'Object story: Goa\'s First Railway', publisher: 'Sarmaya Arts Foundation (museum)', url: 'https://sarmaya.in/spotlight/object-story-goas-first-railway/' },
    { title: 'A memorable train journey', publisher: 'Deccan Herald', url: 'https://www.deccanherald.com/content/423531/a-memorable-train-journey.html' },
    { title: 'Goa: tourists stopped from visiting Dudhsagar waterfall; railways urges them not to walk on tracks', publisher: 'Press Trust of India in Outlook India, 16 July 2023', url: 'https://outlookindia.com/national/goa-tourists-stopped-from-visiting-dudhsagar-waterfall-railways-urges-them-not-to-walk-on-tracks-news-303310' },
    { title: '32 tourists fined for walking on railway tracks to reach Dudhsagar', publisher: 'The Goan, 7 July 2026', url: 'https://www.thegoan.net/goa-news/32-tourists-fined-for-walking-on-railway-tracks-to-reach-dudhsagar/150717.html' },
  ],
}

const nohkalikai: Fall = {
  id: 'nohkalikai',
  title: 'Nohkalikai Falls',
  subject: 'falls',
  summary: 'A single drop in some of the wettest hills on Earth.',
  place: 'Sohra (Cherrapunji), Meghalaya, India',
  region: 'asia',
  at: [25.276, 91.687],
  river: 'Streams of the Khasi Hills',
  height: [200, 340],
  notes: { height: 'Official pages say 340 m. Terrain models suggest nearer 200. No survey was found.' },
  kind: 'Plunge',
  names: 'Noh Ka Likai, “the leap of Ka Likai” (Khasi)',
  text: [
    {
      title: 'Where the rain falls',
      text: [
        'The clouds from the Bay of Bengal cross the flat land of Bangladesh without meeting anything. Then they meet these hills. Cherrapunji, a few kilometers from the fall, holds the world record for rain in twelve months: 26.47 m, from August 1860 to July 1861. An ordinary year has 11 or 12 m. The record for two days is from here as well: 2.493 m on 15 and 16 June 1995.',
        'Rain here used to keep hours. A farmer of 75 told a reporter in 2007 that they could tell when it would start, and that rain that lasted more than three days would last nine.',
        'The fall is at its largest in and just after the monsoon. Often it cannot be seen for cloud. It lands in a green pool with forest around it.',
      ],
    },
    {
      title: 'Thirst in the wettest place',
      text: [
        'By winter the same town buys water from tankers. Most of the rain falls in four months and runs straight off to the plain. The forest that held it back is more than half gone around Sohra, and coal pits and lime kilns have opened the slopes. Springs that used to run all year are dry stones in winter. Some villages now replant their catchments, look after the old springs again and build small dams. Sohra is the older Khasi name. The British heard Cherra, and the town has officially gone back.',
      ],
    },
    {
      title: 'The slow cliff',
      text: [
        'One would expect that much rain to take a hill to pieces. In 2017 geologists reported otherwise. They measured beryllium-10, an isotope that cosmic rays make in the top layer of rock, in 14 samples of river sand. Whole catchments wear down by 65 to 232 m in a million years, clearly less than in nearby Bhutan. Bare rock loses only 3 to 7 m. From the size of the valleys they worked out that the plateau began to rise about four million years ago. A fall over its edge is a stream that has [not caught up yet](knickpoint).',
      ],
    },
    {
      title: 'The leap of Likai',
      text: [
        'The Khasi name remembers Likai, a mother who carried loads for a living after her first husband died. In the story as it stands on the board at the viewpoint, her second husband was jealous of her love for her small daughter. One day he killed the child, and set her before the mother as a meal. When Likai found out, she ran to the edge and leapt. It is told as tradition, and it is told to every visitor.',
      ],
    },
  ],
  technical: [
    {
      title: 'Two heights, two times',
      formula: 'free-fall',
      text: [
        'The official 340 m would take 8.3 s without air, the 200 m of the terrain models 6.4 s. So anyone with a stopwatch and one lump of water to follow could help. Air makes it harder: spray falls more slowly than stones. See [Falling](falling) for how much.',
      ],
    },
    {
      title: 'A record year in one square meter',
      text: [
        '26.47 m of rain is 26 tonnes of water on each square meter. If one square kilometer fed the fall and lost nothing, that year would send down 0.84 m³/s on average, day and night.',
      ],
    },
  ],
  see: ['measuring', 'seasons', 'jog'],
  sources: [
    { title: 'Nohkalikai - Khasi Hills', publisher: 'Meghalaya Tourism (Government of Meghalaya)', url: 'https://www.meghalayatourism.in/explore/destinations/by-region/khasi-hills/nohkalikai/' },
    { title: 'Places of Interest', publisher: 'East Khasi Hills District Administration', url: 'https://eastkhasihills.gov.in/places-of-interest/' },
    { title: 'Noh Ka Likai Falls, Cherrapunjee', publisher: 'Incredible India (Ministry of Tourism, Government of India)', url: 'https://www.incredibleindia.gov.in/en/meghalaya/cherrapunjee/nohkalikai-falls' },
    { title: 'Wondrous Waterfalls', publisher: 'The Shillong Times', url: 'https://theshillongtimes.com/2022/07/10/wondrous-waterfalls/' },
    { title: 'Nohkalikai Falls, India', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Nohkalikai-Falls-644' },
    { title: 'Records of Weather and Climate Extremes (table, July 2025)', publisher: 'World Meteorological Organization', url: 'https://wmo.int/sites/default/files/2025-07/Table_Records_25Jul2025.pdf' },
    { title: 'Shillong Plateau uplift history with cosmogenic 10Be (EGU General Assembly 2017)', publisher: 'University of Bremen and GFZ Potsdam', url: 'https://meetingorganizer.copernicus.org/EGU2017/EGU2017-11215.pdf' },
    { title: 'Cherrapunjee: now a wet desert', publisher: 'Down To Earth, 2007', url: 'https://www.downtoearth.org.in/coverage/mining/cherrapunjee-now-a-wet-desert-6379' },
    { title: 'Why the wettest hills of India are running dry', publisher: 'India Water Portal, March 2026', url: 'https://www.indiawaterportal.org/climate-change/why-the-wettest-hills-of-india-are-running-dry-the-changing-water-story-of-meghalaya' },
  ],
}

const huangguoshu: Fall = {
  id: 'huangguoshu',
  title: 'Huangguoshu Waterfall',
  subject: 'falls',
  summary: 'A broad fall with a cave you can walk through behind it.',
  place: 'Anshun, Guizhou, China',
  region: 'asia',
  at: [25.992, 105.666],
  river: 'Baishui River',
  height: [66, 78],
  width: [50, 101],
  flow: 20,
  notes: { height: 'The province publishes 77.8 m. A research institute gives 74, and the geologists who studied the fall in 1982 gave 66.', width: 'The province publishes 101 m, the institute 81, the study of 1982 about 50.', flow: 'The usual yearly mean. The largest flood of 2018 reached 383.' },
  kind: 'Curtain',
  rock: 'Limestone',
  names: 'Formerly the Baishui River waterfall. Orange Fall in the English of older papers',
  text: [
    {
      title: 'A river that went underground',
      text: [
        'The rock here is Triassic limestone, and water dissolves it. For a time the Baishui River did what rivers in such country do. It found a hole in its bed, dropped in and went on below ground. The waterfall began as the fall in that hole. Later the roof of the tunnel came down piece by piece, and what had been a cave with a river was an open gorge with a waterfall at its end.',
        'Zhang Yingjun and Mo Zhongda worked this out in 1982 from what is left. Down the valley the walls show where the roof came off. In the river bed below the fall lie at least three old [plunge pools](plunge-pool), one behind another. By their reckoning the fall has moved back about 250 m since it was born. One account gives it 50,000 years for that, which would be half a centimeter a year.',
      ],
    },
    {
      title: 'Windows in the water',
      text: [
        'Halfway up, a cave runs [behind the fall](behind-the-fall). It was not dug by the river. Lime from the dripping water built curtains of stone out from the cliff, one in front of another, and the cave is the space they left. It is 134 m long, with six openings that look out through the falling water. The study of 1982 gave it 42 m, so either the paths or the way of counting got longer.',
        'In the novel Journey to the West the Monkey King lives in a Water Curtain Cave. When television filmed the story, this was the cave.',
      ],
    },
    {
      title: 'Xu Xiake looks from the side',
      text: [
        'The traveler Xu Xiake came down this road in 1638, on the 23rd of the month. First he saw a smaller fall, upstream, and was sorry that he could not get to its foot. There is one ahead, said his porter, and it is deeper. Farther on it sounded like thunder behind a gap in the hills.',
        'He wrote down what he saw: rock like an overhanging lotus leaf with three gates cut in it, and water coming over it like ten thousand lengths of silk. It “pounds pearls and shatters jade”. He had seen falls several times as high, he added, but never one so broad and so large. A thatched shelter stood across from it. It had been put up, he explains, in case an inspector on his way through should want to stop and look.',
      ],
    },
    {
      title: 'Small, medium and large water',
      text: [
        'People here speak of three sizes. The usual flow is about 20 m³/s. Small water in winter hangs in separate white strips and leaves the rock to see. Large water comes from June, closes the strips and turns the fall brown. The greatest flood of 2018 was measured at 383 m³/s. On sunny days a bow stands over Rhinoceros Pool at the foot.',
        'Counting everything on this river and its neighbors, there are 18 falls. The one Xu saw first, Doupotang, is broader than the great one, at 105 m, and 21 m high.',
      ],
    },
    {
      title: 'Named by mistake',
      text: [
        'Huangguoshu means yellow fruit tree. The common account has it that the tree in question is a kind of fig, huangjue, and that the local way of saying it was written down as huangguo by somebody who did not ask twice. English papers made that Orange Fall for a while. The people of the county are largely Buyei and Miao.',
      ],
    },
  ],
  technical: [
    {
      title: 'From small water to the flood of 2018',
      formula: 'critical-depth',
      text: [
        'Take the edge as 101 m wide. At 20 m³/s each meter gets 0.2 m³/s. The critical depth is (0.2² / 9.81)^⅓ = 0.16 m, so about 11 cm of water at the edge. At 383 m³/s each meter gets 3.8, and the edge carries 81 cm. Nineteen times the water is only seven times as thick, since it also runs faster. See [Discharge](discharge).',
      ],
    },
  ],
  see: ['behind-the-fall', 'ban-gioc-detian', 'travertine', 'hukou', 'plunge-pool', 'nuorilang'],
  sources: [
    { title: 'Huangguoshu National Park, Anshun', publisher: 'eGuizhou (Guizhou provincial government English portal)', url: 'https://www.eguizhou.gov.cn/2021-04/06/c_331644.htm' },
    { title: '文化和旅游部数据服务栏目: 安顺市黄果树大瀑布景区', publisher: 'Ministry of Culture and Tourism of China', url: 'https://sjfw.mct.gov.cn/site/dataservice/culdetails?id=35064&curId=10' },
    { title: 'Huangguoshu Waterfall', publisher: 'Institute of Geographic Sciences and Natural Resources Research, Chinese Academy of Sciences', url: 'http://english.igsnrr.cas.cn/ecg/naturalscenery/waterfalls/202011/t20201119_251631.html' },
    { title: '关于黄果树瀑布，鲜为人知的另一面', publisher: 'China Daily', url: 'https://cn.chinadaily.com.cn/a/202304/03/WS642a7d47a3102ada8b236939.html' },
    { title: 'The origin and evolution of Orange Fall (黄果树瀑布成因初探), Zhang Yingjun and Mo Zhongda, 1982', publisher: 'Acta Geographica Sinica', url: 'https://www.geog.com.cn/CN/abstract/article/0375-5444/20301' },
    { title: 'Diary of Travels in Guizhou, Part 1 (徐霞客遊記/黔遊日記一)', publisher: 'Xu Xiake (primary account), via Wikisource', url: 'https://zh.wikisource.org/zh/%E5%BE%90%E9%9C%9E%E5%AE%A2%E9%81%8A%E8%A8%98/%E9%BB%94%E9%81%8A%E6%97%A5%E8%A8%98%E4%B8%80' },
  ],
}

const hukou: Fall = {
  id: 'hukou',
  title: 'Hukou Waterfall',
  subject: 'falls',
  summary: 'The Yellow River poured through a slot, and backing up its valley as it goes.',
  place: 'Shanxi and Shaanxi, China',
  region: 'asia',
  at: [36.131, 110.451],
  river: 'Yellow River',
  height: [20, 30],
  width: [20, 50],
  notes: { height: 'It changes with the river, and in high water the drop almost vanishes. One account gives 45 m for summer and autumn.', width: 'The slot. The river above it is 300 m wide or more.' },
  kind: 'Chute through a slot',
  rock: 'Sandstone and mudstone',
  names: '“Kettle mouth”',
  text: [
    {
      title: 'The mouth of the kettle',
      text: [
        'The Yellow River comes down its canyon 300 m wide. In less than 500 m of its course it draws in to a slot of 20 to 50 m and drops into it. Seen from above, a river is being poured into a kettle, and Hukou means the kettle’s mouth. The name is old. It is in the Book of Documents, where Yu the Great starts here with taming the floods.',
        'What the kettle breathes out is called smoke. It is spray, and it shows from several kilometers off. Around the slot the rock is full of round holes that the river drilled with stones. They are pointed out as marks of Yu’s work.',
      ],
    },
    {
      title: 'A waterfall that drowns',
      text: [
        'Most falls are at their best in high water. This one disappears in it. When the slot is full to the rim there is no step left to fall down. The park’s calendar goes like this. In winter the river sinks to between 150 and 500 m³/s, with ice on both banks and not much smoke. In summer there is so much of it that the drop almost vanishes. Spring and autumn have a drop of 20 m or more, the thickest spray and the best bows.',
        'In late August 2024 more than 3,000 m³/s came down, eight times the everyday flow. The side falls joined the main one in a line nearly a kilometer long, level with the banks. The site was closed until the 27th.',
      ],
    },
    {
      title: 'Moving fast',
      text: [
        'The rock is thick sandstone with weaker mudstone between, laid down in the Triassic. Whirling water eats the mudstone, the sandstone hangs over, and in time it breaks off in blocks. So the fall [moves upstream](retreat) and leaves the slot behind it like the cut of a saw, 5 km of it by now, 30 to 50 m wide.',
        'Few falls have been watched so long. In 2016 geologists collected what old books say about the place and worked out a speed for each age. From the Xia dynasty to the Tang it was 1.66 m a year, then about 1, under the Ming and Qing 1.28, and 0.6 since the republic. The mean is 1.51. Their guess about the beginning is an earthquake fault. It broke the bed 40,000 to 50,000 years ago far downstream at Yumenkou, Yu’s Gate, and left a step of some 20 m that has been walking north ever since.',
      ],
    },
    {
      title: 'Sailing on dry land',
      text: [
        'No boat could take the drop. Crews tied up above it and unloaded. Men and animals carried the goods along the bank, and the empty hull was dragged out and rolled over round logs to quieter water below. Then everything went back on board. They called it sailing on dry land.',
        'On 1 June 1997 the stuntman Ke Shouliang went over in a car. He took off from the Shanxi side at 1:19 in the afternoon and came down hard in Shaanxi. The car was in the air for 1.58 seconds. The jump was a present for the return of Hong Kong a month later, and ninety countries had it on television.',
      ],
    },
  ],
  technical: [
    {
      title: 'One and a half seconds over the river',
      formula: 'free-fall',
      text: [
        'A car that is in the air for 1.58 s and lands as high as it started goes up for half of that. It rises ½ × 9.81 × 0.79² = 3.1 m. To cross 50 m in that time it needs 50 / 1.58 = 32 m/s, or 114 km/h. Water that leaves the edge at the same moment has fallen 12 m when the car is down again.',
      ],
    },
    {
      title: 'Two speeds, one canyon',
      text: [
        'At 1.51 m a year, 40,000 to 50,000 years make 60 to 75 km of canyon. At the 0.6 m of today the same canyon would have taken 100,000 to 125,000. Everything hangs on which speed you believe, and the authors say so: they assume that it never changed.',
      ],
    },
  ],
  diagram: 'channel',
  see: ['retreat', 'discharge', 'murchison', 'niagara'],
  sources: [
    { title: 'Majestic icy Hukou Waterfall wows visitors in North China', publisher: 'State Council of China (english.www.gov.cn)', url: 'https://english.www.gov.cn/news/202412/31/content_WS67735414c6d0868f4e8ee651.html' },
    { title: 'Spectacular ice formations at Hukou Waterfall', publisher: 'China Daily', url: 'https://regional.chinadaily.com.cn/shanxi/2024-12/17/c_1058766.htm' },
    { title: '壶口惊涛入我心（行天下）', publisher: 'People\'s Daily (Overseas Edition)', url: 'http://paper.people.com.cn/rmrbhwb/html/2021-04/12/content_3042885.htm' },
    { title: '洪峰过境 黄河壶口瀑布现水岸齐平景观', publisher: 'Xinhua News Agency', url: 'https://www.xinhuanet.com/20240828/0be9eb59b3614d67a0ceac55c8daa2c5/c.html' },
    { title: '黄河壶口瀑布旅游区', publisher: 'Shaanxi Yellow River Hukou Cultural Tourism Development Co. (scenic area operator)', url: 'http://www.hhhkpb.com/about2.html' },
    { title: 'The retrogressive erosion rate at Hukou waterfall, Yellow River and the relation to the Hancheng Fault', publisher: 'Seismology and Geology (journal), 2016', url: 'https://www.dzdz.ac.cn/EN/Y2016/V38/I4/911' },
  ],
}

const kegon: Fall = {
  id: 'kegon',
  title: 'Kegon Falls',
  subject: 'falls',
  summary: 'The outlet of a lake made by lava, 97 m in one drop.',
  place: 'Nikkō, Tochigi, Japan',
  region: 'asia',
  at: [36.738, 139.502],
  river: 'Daiya River',
  height: 97,
  width: [7, 10],
  notes: { width: 'At the lip. Encyclopedias give about 7 m and about 10.' },
  kind: 'Plunge',
  rock: 'Andesite and agglomerate over granite porphyry',
  text: [
    {
      title: 'Over the dam that lava built',
      text: [
        'About 20,000 years ago Mount Nantai poured lava across the valley of the Daiya and shut it. The river filled up behind the dam and became Lake Chūzenji, 163 m deep. Where the lake runs over the edge of the lava is Kegon, 97 m in one leap. So the lake goes down farther than the fall does. The old valley must lie to one side, under the mountain.',
        'The cliff has two stories. Below is granite porphyry, above it broken volcanic rock and andesite. Groundwater comes out from under the andesite, halfway down, in a row of small falls as thin as a bamboo blind. They are called Jūni-daki, the twelve falls.',
      ],
    },
    {
      title: 'A cliff on bolts',
      text: [
        'The fall eats its own foot. Behind the pool is a hollow 50 m wide and 26 m deep, where spray and springs take out the loose rock. Then the wall above comes down. In January 1976 a piece 74 m wide fell away beside the viewing platform. In October 1986 it was the lip itself, a slab 30 m wide and 20 m high. The valley below shows several old plunge pools, one after another. That is how the fall got here.',
        'With 800,000 visitors a year on platforms under such a cliff, the prefecture decided to stop it. From 1990 to 2007 engineers worked on the slopes in three rounds. The last alone cost 2.5 billion yen and put in 373 rock anchors, a shaft and 2,000 m² of rope net. Since then came the great earthquake of March 2011 and, in the same year, a typhoon with 282 mm of rain in a day. The slopes held. [Retreat](retreat) is paused, by order.',
      ],
    },
    {
      title: 'Water by appointment',
      text: [
        'The river has a tap. A low dam at the end of the lake, 6.4 m high, opened in 1960 and was rebuilt by 1999. It holds back floods, serves a power station and decides how much Kegon there is. The prefecture puts the current amount on its website. In winter it keeps the fall going when the lake would let it run dry, and the small falls beside it [freeze](freezing) into pillars.',
      ],
    },
    {
      title: 'The lake without fish',
      text: [
        'No fish could climb the fall, so the lake had none. Then people went to work. Char bred nearby went in in 1873, carp, eels and loach a year later, whitefish from Russia in 1881. Thomas Glover, a Scottish merchant from Nagasaki with a fly rod, paid for brook trout from Colorado in 1902 and again in 1904. Now the lake is famous for its fishing.',
        'The monk Shōdō, who opened these mountains to Buddhism, is said to have found the fall, and to have prayed here for rain in 807. The name may come from a Buddhist text, the Kegon Sutra. Others say it was the azaleas on the cliff. A path to the bottom was made only around 1900. Now there is an elevator through the rock.',
      ],
    },
  ],
  technical: [
    {
      title: 'What one slab weighs',
      formula: 'overhang',
      text: [
        'The slab of 1986 is given as 30 m by 20 m by 4 m, and also as 4,000 m³. The first makes 2,400, so it cannot have been a neat slab. Volcanic rock of 2,500 kg/m³ or so brings the larger figure to 10,000 tonnes. After 97 m of falling it would arrive at 157 km/h.',
      ],
    },
  ],
  see: ['nachi', 'freezing', 'retreat', 'shomyo'],
  sources: [
    { title: '自然「滝・渓谷」華厳滝', publisher: 'Tochigi Prefecture', url: 'https://www.pref.tochigi.lg.jp/c05/intro/tochigiken/hakken/shizen4_02.html' },
    { title: '華厳滝: 日本大百科全書(ニッポニカ), via Kotobank', publisher: 'Shogakukan (Encyclopedia Nipponica)', url: 'https://kotobank.jp/word/%E8%8F%AF%E5%8E%B3%E6%BB%9D-59347' },
    { title: '砂防事業 一級河川 大谷川 (大谷川山腹崩壊対策事業)', publisher: 'Tochigi Prefecture', url: 'https://www.pref.tochigi.lg.jp/h02/pref/seisakuhyouka/documents/h250909_09_sabou_daiyagawa.pdf' },
    { title: '中禅寺ダム', publisher: 'Tochigi Prefecture', url: 'https://www.pref.tochigi.lg.jp/h07/tyuuzennjidam.html' },
    { title: 'Kegon no taki Falls', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/H30-00337.html' },
    { title: 'The Fish of Lake Chuzenji', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/R2-00032.html' },
  ],
}

const nachi: Fall = {
  id: 'nachi',
  title: 'Nachi Falls',
  subject: 'falls',
  summary: 'A waterfall worshiped as the body of a shrine’s deity.',
  place: 'Nachikatsuura, Wakayama, Japan',
  region: 'asia',
  at: [33.672, 135.891],
  river: 'Water from Mount Ōkumotori',
  height: 133,
  width: 13,
  kind: 'Plunge',
  rock: 'Hard igneous rock where it meets softer sediments',
  text: [
    {
      title: 'The body of a god',
      text: [
        'Hirō Shrine, at the foot of the fall, has no hall to pray in. It needs none. People pray facing the water, because the water is what the deity lives in. A rope of rice straw 26 m long hangs across the cliff just above the lip, as it would over the door of a shrine. Twice a year, in July before the festival and again in the last days of December, priests in white go to work at the lip on lifelines and hang a new one.',
        'Kumano counts 48 waterfalls, where mountain ascetics used to train. This is the First Fall. Nobody trains in its pool any more. A little below it is a fall of 8 m where people still stand under the water, called after the priest Mongaku, who is said to have held out for 21 days.',
      ],
    },
    {
      title: 'Fire for the water',
      text: [
        'The gods of the grand shrine up the hill once lived at the fall. On 14 July every year they go home for a day. They travel in twelve portable shrines that look like no others: 6 m high and 1 m wide, with 32 fans and eight round mirrors. Each one is a picture of the waterfall. On the path to the fall twelve torches of 50 to 60 kg come to meet them, and the flames make them clean. Tradition dates the festival back to the year 317.',
      ],
    },
    {
      title: 'The tallest single drop in Japan',
      text: [
        'The water leaves the lip in three streams and falls 133 m into a pool about 10 m deep. The guide that the shrine checks says more than a ton of it every second. The cliff stands where hard igneous rock meets softer layers, and the softer ones have been [carried off](retreat). The same rock paves the old pilgrim road.',
        'About 3,300 mm of rain falls on the Nachi River in a year, twice the Japanese mean. The warm Kuroshio passes offshore and typhoons come straight in. On 4 September 2011 one of them brought the slopes down. In the town of Nachikatsuura 28 people died and one was never found, and a landslide buried part of the grand shrine. Most of the slides had started on the steep slopes of the same hard rock that holds up the fall.',
      ],
    },
    {
      title: 'A forest without an axe',
      text: [
        'East of the fall stands the old forest of Nachi. The shrine has protected it from of old, and no axe has been let into it. The state took it over for a while in the Meiji and Taishō years, protected it as a natural monument in 1928, and today it is the shrine’s again. Visitors may look at it but not walk in.',
        'So a waterfall is looked after here by a shrine, a prefecture, a national park and, since 2004, the World Heritage list. The first of them has the longest experience.',
      ],
    },
  ],
  technical: [
    {
      title: 'A ton a second from 133 m',
      formula: 'power',
      text: [
        '1 m³/s over 133 m is 1,000 × 9.81 × 1 × 133 = 1.3 MW. Not much for the tallest single drop of a country: [Khone](khone), one sixth as high, has thousands of times the river. A drop needs 5.2 s without air. In air the thin water breaks up, and what arrives is slower and later. See [Falling](falling).',
      ],
    },
  ],
  see: ['kegon', 'plunge-pool', 'nohkalikai', 'lobe'],
  sources: [
    { title: '那智の滝', publisher: 'Wakayama Prefecture', url: 'https://www.pref.wakayama.lg.jp/prefg/081300/d00215008.html' },
    { title: 'Nachi Waterfall', publisher: 'Nanki Kumano Geopark Promotion Council', url: 'https://nankikumanogeo.jp/eng/geosite/nachi-otaki/' },
    { title: 'Nachi Waterfall and Hiro-jinja Shrine', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/R2-00210.html' },
    { title: 'Nachi Falls', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/R1-02350.html' },
    { title: 'Nachi Fire Festival', publisher: 'Japan Tourism Agency (MLIT multilingual database)', url: 'https://www.mlit.go.jp/tagengo-db/en/R2-00216.html' },
    { title: '那智の扇祭り', publisher: 'Wakayama Tourism Federation', url: 'https://www.wakayama-kanko.or.jp/events/detail_79.html' },
    { title: 'World Heritage List record: Sacred Sites and Pilgrimage Routes in the Kii Mountain Range', publisher: 'UNESCO (open data)', url: 'https://data.unesco.org/api/explore/v2.1/catalog/datasets/whc001/records?where=id_no%3D1142&limit=1' },
    { title: '「那智の滝」の大しめ縄を新調', publisher: 'Kyodo News, via Kumamoto Nichinichi Shimbun, 9 July 2026', url: 'https://kumanichi.com/articles/2011834' },
    { title: '那智の滝', publisher: 'Good Luck Trip, page checked by Kumano Nachi Taisha', url: 'https://www.gltjp.com/ja/directory/item/11627/' },
    { title: 'Kumano Nachi Taisha Damaged from Typhoon No. 12', publisher: 'Tokyo National Research Institute for Cultural Properties', url: 'https://www.tobunken.go.jp/materials/nenshi-en/2519270.html' },
    { title: '那智川水系河川整備計画 (案)', publisher: 'Wakayama Prefecture, river section', url: 'https://www.pref.wakayama.lg.jp/prefg/080400/kasen_seibi_singikai/h25/keikaku1_nati/haihusiryou_d/fil/kei1_s5.pdf' },
  ],
}

const khone: Fall = {
  id: 'khone',
  title: 'Khone Falls',
  subject: 'falls',
  summary: 'The widest falls on Earth, nearly 11 km of channels across the Mekong.',
  place: 'Champasak, Laos',
  region: 'asia',
  at: [13.948, 105.941],
  river: 'Mekong',
  height: [15, 21],
  width: [10783, 10900],
  notes: { height: 'Across the whole belt of falls. Guinness gives 15 to 21 m.', width: 'Across all the channels, rapids and islands' },
  kind: 'Many channels and rapids',
  text: [
    {
      title: 'A river in pieces',
      text: [
        'Nobody has ever seen the Khone Falls. They are nearly 11 km wide, and from the bank you see one arm of them. The Mekong comes to a fault, spreads among islands into seven large channels and hundreds of small ones, and goes down 15 to 21 m by all of them at once. Khone Phapheng in the east and Li Phi in the west run all year. Many of the others are dry rock until the rains come.',
        'Guinness gives a flood of 42,500 m³/s. That is fifteen times what the treaty sends over [Niagara](niagara) on a summer day.',
      ],
    },
    {
      title: 'The gunboat railway',
      text: [
        'The French expedition of 1866 paddled up here in canoes, looking for a trade route to China, and saw that no steamer would follow. Others would not believe it. From October 1890 an ensign named Guissez tried to drive a small gunboat up through the falls in three wet seasons running. He failed in all of them.',
        'In 1893 France took the left bank of the Mekong from Siam and wanted warships on it at once. Lieutenant Georges Simon came in September with two gunboats that could be taken apart, and laid 3 km of railway across the island of Don Khon. A drifting tree hit one boat while it was being loaded and threw the wagon off the rails. By the time it was mended the river had sunk away from the landing. Simon moved the line to deeper water. Now it had to be 5 km, and he had rails for three, so his men took up the track behind the boats and laid it again in front. There was no engine. Vietnamese laborers did the pulling. Many died and many ran away. By November the boats were afloat above the falls.',
        'The railway became permanent in 1897, got steam engines, and around 1920 a concrete bridge to the next island. It never paid. A road around the falls did its work better, and by 1941 most of the rails were gone. The bridge still stands. Two engines were found in the undergrowth in 1990.',
      ],
    },
    {
      title: 'What gets past',
      text: [
        'What a gunboat could not do, catfish do every year. Fishermen’s catches at the falls were followed from 1993 to 1999, and from them came the likely journeys of 110 kinds of fish. They wait in deep pools for the river to rise, then look for a channel without a real fall in it.',
        'The best of these was the Sahong. It ran all year and had only rapids. The Don Sahong power station now stands across it, and the company has widened and deepened some neighboring channels to make up for it. In 2022 researchers put sound tags into 139 fish of 13 kinds. At least five that were let go below the falls were heard again 48 km above. Most followed the strong current to the power station, probably never found the side doors, and went back to Cambodia.',
        'Irrawaddy dolphins lived in a deep pool below the falls, on the border. In 2016 the WWF counted three, too few to go on. Gill nets were one of the main reasons.',
      ],
    },
  ],
  technical: [
    {
      title: 'Wide is not the same as big',
      formula: 'discharge',
      text: [
        'Spread the flood of 42,500 m³/s evenly over 10,783 m and each meter of edge gets 3.9 m³/s. At Niagara the summer flow of 2,832 m³/s goes mostly over one crest of 670 m, and that makes nearly 4 as well. A wide fall is a way for a large river to be shallow.',
      ],
    },
  ],
  see: ['hydropower', 'boyoma', 'discharge'],
  sources: [
    { title: 'Fish Passage Monitoring in Khone Falls for the Joint Environment Monitoring Program pilots (JEM), 2023', publisher: 'Charles Sturt University (Gulbali Institute) for the Mekong River Commission', url: 'https://www.giz.de/en/downloads_els/JEM%20Fish%20Passage%20Acoustic%20PILOT%20study%20final%20report_V6.pdf' },
    { title: 'Widest waterfall', publisher: 'Guinness World Records', url: 'https://www.guinnessworldrecords.com/world-records/66591-widest-waterfall' },
    { title: 'Khone, Chutes de, Laos', publisher: 'World Waterfall Database', url: 'https://www.worldwaterfalldatabase.com/waterfall/Khone-Chutes-de-105' },
    { title: 'Fisheries bioecology at the Khone Falls (Mekong River, Southern Laos)', publisher: 'WorldFish', url: 'https://digitalarchive.worldfishcenter.org/items/55aa59fb-b5d6-4b5f-b216-deb72a69223b' },
    { title: 'Champasak Province', publisher: 'Lao official tourism (tourismlaos.org)', url: 'https://www.tourismlaos.org/southern-provinces/champasak-province/' },
    { title: 'Thai resistance to China\'s downstream ambitions', publisher: 'Asia Times', url: 'https://asiatimes.com/2017/05/thai-resistance-chinas-downstream-ambitions/' },
    { title: 'Southern Islands Report Extreme Downtrend in Tourism for 2017', publisher: 'Laotian Times', url: 'https://laotiantimes.com/2017/06/13/southern-islands-report-extreme-downtrend-tourists-2017/' },
    { title: 'The Little Lost Train of Laos', publisher: 'Siamrat (history blog)', url: 'https://siamrat.blog/2020/05/30/the-little-lost-train-of-laos/' },
    { title: 'The Only Railway (Ever) in Laos', publisher: 'The International Steam Pages', url: 'https://internationalsteam.co.uk/trains/laos02.htm' },
    { title: 'Irrawaddy dolphins functionally extinct in Laos', publisher: 'WWF, 30 October 2016', url: 'https://wwf.panda.org/es/?283010%2FIrrawaddy-dolphins-functionally-extinct-in-Laos=' },
    { title: 'Short story: monitoring the fish pathway at a power dam', publisher: 'GIZ and Mekong River Commission, 2023', url: 'https://www.giz.de/en/downloads_els/GIZ-MRC_Short%20story%20on%20Fish%20pathway%202023_PDF.pdf' },
  ],
}

const kuangSi: Fall = {
  id: 'kuang-si',
  title: 'Kuang Si Falls',
  subject: 'falls',
  summary: 'A tiered fall over a bench of its own stone, with pools to swim in below.',
  place: 'Luang Prabang, Laos',
  region: 'asia',
  at: [19.749, 101.992],
  river: 'A stream off a bench of tufa',
  height: [50, 140],
  notes: { height: 'Three sources give about 50 m, over 70 and 140. None says what it measured.' },
  kind: 'Tiered, over travertine',
  rock: 'Travertine, also called tufa',
  text: [
    {
      title: 'A bench of new stone',
      text: [
        'The stream comes through the wood, reaches the edge of a cliff and falls off something it made itself. The cliff is [tufa](travertine), the crumbly cousin of travertine, several hundred meters wide, with a broad flat top. Water that has been inside limestone carries some of it in solution. In the open, and most of all where it splashes, it loses the gas that held the stone, and the stone stays behind on moss, roots and logs.',
        'So this fall does the opposite of [Niagara](niagara). The harder it falls, the more it splashes, and the faster its own lip and the rims of its pools can grow. It has made caves the same way: a sister fall across the mountain, Tat Sae, has one inside its tufa, well above the stream of today.',
      ],
    },
    {
      title: 'Three heights',
      text: [
        'Above the drop are three pools. Then comes the fall, and then more pools behind low rims, blue the way limestone water is. National Geographic gives the drop 50 m, the local tourist office over 70 for all its steps. Kevin Kiernan, a karst geologist who described the caves and rocks of Laos in 2009, calls the whole thing a waterfall 140 m high. He may be counting the entire front of the tufa. No survey was found that settles it.',
      ],
    },
    {
      title: 'The pools and the bears',
      text: [
        'Lao families come to swim and eat here as much as visitors do. It is 32 km from Luang Prabang. When 22 km of road had been improved with money from a development bank, 150,000 people came in a year, in 2009. Then storms wrecked the main gate and a bridge of 45 m. Both were back by January 2012.',
        'By the entrance live moon bears. They were taken from traders and from farms where bears are kept in cages for their bile. The charity Free the Bears, which began with a petition of an Australian grandmother in 1993, looks after them.',
      ],
    },
  ],
  technical: [
    {
      title: 'Why the splash makes the stone',
      formula: 'travertine',
      text: [
        'Calcium and bicarbonate go to calcite, carbon dioxide and water, and the gas has to leave before the calcite can stay. Out of still water it leaves slowly. A fall breaks the sheet into drops and drags air under the pool, and every drop and bubble is one more surface to leave by. That is why rims grow at the edge, where water is thin and quick, and not in the middle of the pool. The same happens at [Plitvice](plitvice) and [Havasu](havasu).',
      ],
    },
  ],
  see: ['travertine', 'havasu', 'plitvice', 'khone'],
  sources: [
    { title: 'Distribution and Character of Karst in the Lao PDR (Acta Carsologica 38/1, 2009)', publisher: 'Acta Carsologica (Kevin Kiernan)', url: 'https://ojs.zrc-sazu.si/carsologica/article/download/137/127/266' },
    { title: 'A guide to Louangphrabang, Laos', publisher: 'National Geographic', url: 'https://www.nationalgeographic.com/travel/article/louangphrabang-world-heritage-site' },
    { title: 'The Way to Kuangsi Water Fall Park', publisher: 'Tourism Luang Prabang (official tourism site)', url: 'https://tourismluangprabang.org/recommended-trips/day-trips/the-way-to-kuangsi-water-fall-park/' },
    { title: 'Data Collection Survey on Tourism Development in Luang Prabang', publisher: 'Japan International Cooperation Agency', url: 'https://openjicareport.jica.go.jp/pdf/12254462.pdf' },
    { title: 'Holidays that help the poor', publisher: 'Asian Development Bank', url: 'https://www.adb.org/features/holidays-help-poor' },
    { title: 'Tourist Facilities Upgraded at Kuangsi Waterfall', publisher: 'Ecotourism Laos (Lao tourism administration), January 2012', url: 'https://www.ecotourismlaos.com/news/share/jan2012/tours' },
    { title: 'Kuang Si Falls', publisher: 'Showcaves', url: 'https://www.showcaves.com/english/la/karst/KuangSi.html' },
    { title: 'Our story', publisher: 'Free the Bears', url: 'https://freethebears.org/pages/origins' },
  ],
}

const nuorilang: Fall = {
  id: 'nuorilang',
  title: 'Nuorilang Falls',
  subject: 'falls',
  summary: 'A dam of living stone, 270 m wide, that an earthquake broke and people patched.',
  place: 'Jiuzhaigou, Sichuan, China',
  region: 'asia',
  at: [33.1656, 103.9054],
  river: 'The stream of the Rize valley',
  height: [20, 24.5],
  width: 270,
  notes: { height: 'The park’s usual figure is 24.5 m. Another account gives 20.' },
  kind: 'Block, over travertine',
  rock: 'Travertine',
  names: 'Tibetan, “tall and grand”. Chinese 诺日朗瀑布.',
  text: [
    {
      title: 'Stone that grows',
      text: [
        'The water of this valley comes out of limestone and is full of it. Where it gets thin and quick it lets the lime go, on twigs, on moss, on its own bed. The rim of a pool gets a little higher that way every year and dams the pool a little more. [Travertine](travertine) is the word for the stone. In Jiuzhaigou it has helped to make a chain of lakes, one above the other like steps, with five big waterfalls between them.',
        'Nuorilang is the widest. It took some ten thousand years. Trees stand along the rim, and the water goes around them and comes down in hundreds of strands, 270 m from end to end. The valley has nine Tibetan villages, which gave it its Chinese name, and in Tibetan Nuorilang means something like tall and grand. Some translate it as the male god. In winter the strands freeze one after another, until the falls are a wall of ice.',
      ],
    },
    {
      title: '8 August 2017, 21:19',
      text: [
        'The quake had a magnitude of 7.0, and the center was about 5 km from the park. It set off 1,883 landslides. At Nuorilang a piece of the wall some 20 m long broke off and fell. Along the rim a crack opened, 17 m by one count and 19 by another, half a meter wide. The river found it at once. What had been the widest waterfall of its kind in China was a trickle. Down the valley Sparkling Lake lost its dam and ran out.',
        'It was the first time a strong earthquake had hit a natural World Heritage site in China, and nobody had a rule for whether people should mend nature. The park settled on a sentence: nature mostly, people a little.',
      ],
    },
    {
      title: 'A filling for a tooth',
      text: [
        'The little went like this. A team from the Southwest University of Science and Technology came in October and mapped the crack. Left alone it would have grown until the wall gave way. They filled it with the pieces that had fallen down, the same stone put back in the same place, and wetted it with microbes that make lime grow. The water spread out along the rim again. By the summer of 2018 the fall looked like its old self, and in September 2019 the valley was opened again.',
        'At Sparkling Lake they built the dam anew with rubble, bamboo and a mortar with sticky rice in it, a recipe from old Chinese walls. The rest is up to the water. It has to cover the patches with stone of its own, and the crews planned to measure for five to ten years how that goes.',
      ],
    },
    {
      title: 'What comes next',
      text: [
        'A wall that builds itself can also grow in the wrong place, or stop. It needs clean water full of lime and not much else. Nitrogen and phosphorus, from the soil or from the rain, feed algae, and both the algae and the crumbling of the stone were a worry before the quake. After it the park counted 182 places where rock might come down, up from 78. Since 2019 moss has been planted on the bare scars, once people had found out which kinds would hold on.',
      ],
    },
  ],
  technical: [
    {
      title: 'How little it takes',
      formula: 'travertine',
      text: [
        'The crack was about 17 m long and half a meter wide. That is 8 m² of opening, less than a garage door. The rim is 270 m long, so water 3 cm deep all the way along it has the same cross-section. A fall this wide and thin hangs on being level to within a few centimeters. Lime takes care of that, because it settles fastest where the water runs fastest and so mends the low spots first. It cannot keep up with an earthquake.',
      ],
    },
  ],
  see: ['plitvice', 'travertine', 'havasu', 'kuang-si', 'huangguoshu', 'freezing'],
  sources: [
    { title: 'Conserving the unique aquatic ecosystem of the Jiuzhai National Heritage Site after the 2017 earthquake (2022)', publisher: 'Frontiers in Environmental Science', url: 'https://www.frontiersin.org/journals/environmental-science/articles/10.3389/fenvs.2022.990185/full' },
    { title: '九寨沟恢复开园: “补钙”一年 (27 September 2019)', publisher: 'The Paper (澎湃新闻)', url: 'https://www.thepaper.cn/newsDetail_forward_4541242' },
    { title: '九寨沟地震两周年探访 (August 2019)', publisher: 'Sichuan Daily, via The Paper', url: 'https://www.thepaper.cn/newsDetail_forward_4120381' },
    { title: 'Restoring Jiuzhaigou: a natural process (24 November 2022)', publisher: 'China Daily', url: 'https://global.chinadaily.com.cn/a/202211/24/WS637ebd88a31049175432b87d_5.html' },
    { title: 'Jiuzhaigou nine years after the earthquake (in Chinese, June 2026)', publisher: 'Cover News (Sichuan Daily)', url: 'https://cbgc.scol.com.cn/news/7650008' },
    { title: '媒体探访震后九寨沟 (November 2017)', publisher: 'Huanqiu', url: 'https://m.huanqiu.com/article/9CaKrnK5IuH' },
    { title: '诺日朗瀑布 (Nuorilang Falls, in Chinese)', publisher: 'Maigoo', url: 'https://www.maigoo.com/citiao/171366.html' },
  ],
}

const darbat: Fall = {
  id: 'darbat',
  title: 'Darbat Falls',
  subject: 'falls',
  summary: 'A stone curtain in the desert that gets its water back every few years.',
  place: 'Wadi Darbat, Dhofar, Oman',
  region: 'asia',
  at: [17.0761, 54.4359],
  river: 'Wadi Darbat',
  height: [100, 140],
  width: [700, 800],
  notes: { height: 'The geologists’ map gives about 130 m, other accounts anything from over 100 to 140. One guidebook says 300.', width: 'The whole wall. The water rarely covers it.' },
  kind: 'Curtain, over travertine',
  rock: 'Travertine, here called tufa',
  text: [
    {
      title: 'The green end of Arabia',
      text: [
        'Three months a year it is damp in Dhofar. From July to September the edge of the Indian monsoon touches this one corner of Arabia. Fog comes in from the sea and gets stuck on the mountains behind Salalah, and it drizzles. The people call the season the khareef. The hills turn green, camels stand in wet grass, and people from all over the Gulf come to look at the mist.',
        'Most years that is enough for springs and small falls in the upper valley. It is not enough for the great cliff at its mouth. That needs a storm.',
      ],
    },
    {
      title: 'A dam nobody built',
      text: [
        'The hills are limestone, and the springs come out loaded with it. Where the stream went over a step it lost carbon dioxide and dropped its lime. In wetter ages that went on for so long that the step grew into a wall across the whole valley, some 130 m high and 700 m long. Behind it the valley filled up with mud and is flat. See [Travertine](travertine). In 2026 an international list of geological heritage named the mountains of Dhofar, and its authors said that a barrage like this one has no equal on earth.',
        'It is hung all over with stone bulbs and stone fringes, the shapes of water that ran here long ago. For most of the year they are dry. The river sinks into the ground or dries up in the sun. A guidebook reckons on a good stream over the edge every few years and on a wall of water once in ten. Moss keeps the rim green for months after each.',
      ],
    },
    {
      title: 'May 2018',
      text: [
        'Cyclone Mekunu came ashore on 25 May 2018 with winds of 200 km/h. Salalah usually gets 70 to 90 mm of rain a year. Now it got 278 mm in one storm, or 617, depending on whose gauge you believe. The road along the coast was washed away in places, and the first count was eleven dead.',
        'Falls came back that nobody had seen since 2011, and within days the whole cliff at Darbat was at it. When the khareef set in a few weeks later the ground was already full, and the water kept going. By 8 August 586,718 visitors had been counted in Salalah, over a third more than the year before. A newspaper warned them about the traffic, much of it camels.',
        'In May 2020 it took two days of rain from a storm that never even got a name.',
      ],
    },
    {
      title: 'The jinn and the water',
      text: [
        'People grew bananas, papayas, lemons and sweet potatoes in the valley above, and traded them for grain. A woman of 85 who told a reporter about it in 2025 remembers it as a food basket. She also tells a story from the late 1940s. A man of the Shahri, one of the oldest tribes here, said that the valley was his, and the farmers would not share their harvest with him. So he turned to the jinn who live there. If it is really mine, he said, let them take its water. In the morning the falls had stopped.',
        'A geologist would think of the limestone, where a stream can find a new hole in one night. The story does not rule that out.',
      ],
    },
  ],
  technical: [
    {
      title: 'What it takes to wet a wall',
      formula: 'discharge',
      text: [
        'Say the water comes over 700 m of edge 5 cm deep and runs at 1 m/s. That is 35 m³/s. The upper valley’s springs give nothing like it. But rain does. If 278 mm falls on a square kilometer, that is 278,000 m³, enough to keep such a curtain going for more than two hours. A wadi with a hundred of those square kilometers behind it can do it for days, if the ground does not drink it first.',
      ],
    },
  ],
  see: ['travertine', 'seasons', 'nuorilang', 'kuang-si', 'ouzoud', 'dry-falls'],
  sources: [
    { title: 'Geomorphology of the Jebel Qara and coastal plain of Salalah (Zerboni et al., 2020)', publisher: 'Journal of Maps, via the University of Milan', url: 'https://air.unimi.it/retrieve/dfa8b9a0-dac3-748b-e053-3a05fe0a3a96/Geomorphology%20of%20the%20Jebel%20Qara%20and%20coastal%20plain%20of%20Salalah%20Dhofar%20southern%20Sultanate%20of%20Oman.pdf' },
    { title: 'Dhofar mountains named among world’s top 100 geological heritage sites (2026)', publisher: 'Oman Observer', url: 'https://www.omanobserver.om/article/1199603/oman/dhofar-mountains-named-among-worlds-top-100-geological' },
    { title: 'Wadi Darbat: where waterfalls, heritage meet (10 August 2025)', publisher: 'Oman Observer', url: 'https://www.omanobserver.om/article/1174843/oman/wadi-darbat-where-waterfalls-heritage-meet' },
    { title: '5 things they don’t tell you about Darbat (11 August 2018)', publisher: 'Oman Observer', url: 'https://www.omanobserver.om/article/50588/Features/5-things-they-dont-tell-you-about-darbat' },
    { title: 'Wadi Darbat Falls', publisher: 'Showcaves of the World', url: 'https://showcaves.com/english/om/karst/Darbat.html' },
    { title: 'Wadi Darbat Waterfall', publisher: 'Lonely Planet', url: 'https://www.lonelyplanet.com/points-of-interest/wadi-darbat-waterfall/1609710' },
    { title: 'Why this summer’s khareef in Oman is the best for years (2018)', publisher: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2018/8/6/this-summers-khareef-in-oman-is-the-best-for-years' },
    { title: 'Two days of rain have revived the roar of waterfalls in Salalah (2020)', publisher: 'Al Jazeera', url: 'https://www.aljazeera.com/news/2020/5/30/two-days-of-rain-have-revived-the-roar-of-waterfalls-in-salalah' },
    { title: 'Salalah’s dramatic post-cyclone landscape (10 June 2018)', publisher: 'The National', url: 'https://thenationalnews.com/world/gcc/roads-to-nowhere-early-khareef-and-riverbed-highways-salalah-s-dramatic-post-cyclone-landscape-1.738447' },
  ],
}

const shomyo: Fall = {
  id: 'shomyo',
  title: 'Shōmyō Falls',
  subject: 'falls',
  summary: 'Japan’s highest fall that runs all year, and the higher one beside it that does not.',
  place: 'Tateyama, Toyama Prefecture, Japan',
  region: 'asia',
  at: [36.5753, 137.5233],
  river: 'Shōmyō',
  height: 350,
  drop: [96, 126],
  notes: { drop: 'The lowest of the four steps is the highest, 126 m. The third has 92 or 96 m.' },
  kind: 'Tiered, four steps',
  rock: 'Welded tuff',
  names: '称名滝, from the calling of a holy name',
  text: [
    {
      title: 'The higher one is a visitor',
      text: [
        'For most of the year there is one fall here, 350 m in four steps, and it is the highest in Japan. Then the snow begins to melt on Tateyama, and a second one shows up on the right. It is called Hannoki and it is 500 m high. The two come down in a V and land in the same pool. From April to July the highest waterfall of Japan is therefore the one that is not counted, because it goes away again.',
        'If it rains hard on the melting snow there is a third, thin and white, which people call Sōmen after the noodles. On a very wet day more come out that have no names at all.',
      ],
    },
    {
      title: 'Down through the ash',
      text: [
        'The plateau above came out of the volcano. Its rock is welded tuff, ash so hot when it settled that it baked together. It stands up in steep walls, and the river has sawed a trench through it, V-shaped and 150 m deep, that leads up to the lip. People call it a corridor.',
        'The prefecture’s heritage page says that the fall stood about 15 km farther down the valley 100,000 years ago and moves some 10 cm a year. The two numbers do not quite go together. At 10 cm a year it makes 10 km in that time. For 15 it has to be 15 cm. Either way that is 10 m or more in a century. It does not go evenly. A lip like this waits for years and then drops a block. See [Retreat](retreat).',
        'Below the falls the river has left a wall 500 m high and 2 km long, known as the Wall of the Evil Castle.',
      ],
    },
    {
      title: 'A fall that prays',
      text: [
        'People climbed Tateyama to train as monks and, some say to this day, to come down reborn. In the roar of the water they heard a prayer to Amida Buddha, said over and over. That is where the name comes from. The tourism agency hears a choir of monks at their sutras. What it is made of, a deep even roar with no beat in it, you can read in [Sound](sound).',
        'It has been a protected natural monument since 1973.',
      ],
    },
    {
      title: 'Going there',
      text: [
        'The pool is 60 m across and 6 m deep. The path along the river takes half an hour, under the cliffs all the way. The spray often reaches the lookout. In the middle of the afternoon, with some luck, there is a [bow](spray-bow) in it. The leaves turn in late October, and by the middle of November the bus stops and the way is shut. Then it snows, and next year’s Hannoki piles up on the mountain.',
      ],
    },
  ],
  technical: [
    {
      title: 'Adding up the steps',
      formula: 'free-fall',
      text: [
        'A magazine lists the steps as 70, 58, 96 and 126 m. That makes 350. The heritage page of the prefecture has 40, 58, 92 and 126, which makes 316, and says 350 all the same. The magazine seems to have looked closer.',
        'The last step alone would take 5.1 s without air and end at 179 km/h. Hannoki hugs the rock and slides more than it falls. If it did fall free, 500 m would take 10.1 s.',
      ],
    },
  ],
  see: ['kegon', 'nachi', 'seasons', 'retreat', 'sound', 'sutherland'],
  sources: [
    { title: 'Shomyo Falls (sightseeing database)', publisher: 'Japan Tourism Agency', url: 'https://www.mlit.go.jp/tagengo-db/en/R5-00495.html' },
    { title: 'Shomyodaki Falls', publisher: 'Toyama Prefecture, cultural heritage', url: 'https://toyama-bunkaisan.jp/en/search/2645/' },
    { title: 'Shomyodaki Falls and its basin', publisher: 'Toyama Prefecture, cultural heritage', url: 'https://toyama-bunkaisan.jp/en/search/3854/' },
    { title: '落差日本一の巨大な滝「称名滝」を訪ねてみた (2017)', publisher: 'Serai (Shogakukan)', url: 'https://serai.jp/tour/166718' },
    { title: 'Post-volcanic erosion rates of Shomyo Falls in Tateyama (Hayakawa et al., 2008), record', publisher: 'Geological Survey of Japan, literature database', url: 'https://gbank.gsj.jp/geolis/geolis_link/200820873/en' },
  ],
}

const athirappilly: Fall = {
  id: 'athirappilly',
  title: 'Athirappilly Falls',
  subject: 'falls',
  summary: 'A fall in Kerala with a dam project above it that will not die.',
  place: 'Thrissur district, Kerala, India',
  region: 'asia',
  at: [10.2847, 76.5686],
  river: 'Chalakudy',
  height: feet(80),
  kind: 'Block',
  text: [
    {
      title: 'What is left between six dams and the plain',
      text: [
        'The Chalakudy is 145 km long and has six dams. Below the last of them it runs free for a while, through low forest, down the rapids of Vazhachal and then over an edge of 24 m. That is Athirappilly. Some 600,000 people a year come to look. How much they see depends on the monsoon and on the power stations upstream, and in a dry summer it can be next to nothing.',
      ],
    },
    {
      title: 'The seventh dam',
      text: [
        'In 1979 the electricity board of Kerala proposed one more dam, 23 m high, about 5 km above the falls. A tunnel 4.7 km long would take the water around them to a power station of 163 MW. It has been argued about ever since.',
        'The government in Delhi cleared the project in 1998. In 2001 the High Court stopped it, because nobody had held a public hearing. It was cleared again in 2005, quashed again, and cleared a third time in 2007. A panel led by the ecologist Madhav Gadgil called it undesirable and doubted that the river had the water for it. In June 2020 the state gave the board another seven years. On 7 October 2021 a magazine reported that the board had asked for its deposits back and that the thing was dead. Before the month was out the minister told the assembly that it was not.',
        'In 2025 the board came back once more, this time with a tourism plan. The falls run dry in summer as it is, it said, and with a small turbine at the foot of the dam that never stops they would always have some water. That is a new argument for a dam: it saves the waterfall. The first design, by the account of a defender of the project, would have dried it up by the start of summer.',
      ],
    },
    {
      title: 'People who had moved before',
      text: [
        'The Kadar have always lived from these forests. Some 1,850 of them are left in Kerala. In 1905 the British built a tramway into the hills to get the teak out, and the family of V. K. Geetha had to go. They moved two more times, for two dams. Geetha now leads the settlement of Vazhachal, the first woman in Kerala to be the chief of a tribal community, and she does not intend to move for a third. One of the nine settlements lies 400 m from the site.',
        'Since 2014 the nine have held rights over 400 km² of forest, under a law of 2006 that asks for their consent. Their first act was a resolution against the dam. In May 2025 they began to pass it again, village by village.',
      ],
    },
    {
      title: 'Four hornbills',
      text: [
        'This low forest along the river is the only place where all four hornbills of southern India live side by side: the great hornbill, the Malabar pied, the Malabar grey and the Indian grey. The great one flies with a rush that visitors take for a jet. They nest in hollows high up in old trees, and there are not many trees like that.',
        'Kadar used to hunt them. One of them, Senthil Kumar, says so himself: for the meat, and the eggs went into medicine. Now 72 young Kadar guard the nests for the forest department, 57 nests at first and 114 by 2019. The floods of 2018 and 2019 took seven.',
      ],
    },
    {
      title: 'The flood of 2018',
      text: [
        'In the floods of 2018 the dams of Kerala had to open their gates. The most water did not come out of the giants, says one of the people who fight for the forest, but out of Peringalkuthu, just above here: a million liters a second, against 750,000 from the great reservoir at Idukki. That is 1,000 m³/s. It all came down over these falls, eight times what the new power station could swallow.',
      ],
    },
  ],
  technical: [
    {
      title: 'What the tunnel is for',
      formula: 'power',
      text: [
        'To run at full load, 160 MW, the plant would need 125 m³/s. Turn that around and you get the drop: at least 130 m, and more like 145 m with real turbines. The falls are 24 m. So the falls were never the prize. The tunnel would skip them along with everything else on the way down. Left in the river, 6 to 8 m³/s, would be a twentieth of what the turbines take.',
      ],
    },
  ],
  see: ['jog', 'dudhsagar', 'hydropower', 'mardalsfossen', 'epupa', 'celilo'],
  sources: [
    { title: 'Kerala government abandons controversial Athirappilly hydroelectric project (7 October 2021)', publisher: 'Down To Earth', url: 'https://www.downtoearth.org.in/amp/story/governance/kerala-government-abandons-controversial-athirappilly-hydroelectric-project-amid-widespread-protests-79564' },
    { title: 'Kerala to proceed with Athirappilly power project despite environmental concerns (31 October 2021)', publisher: 'Onmanorama', url: 'https://onmanorama.com/news/kerala/2021/10/30/kerala-proceed-athirappilly-power-project-despite-environmental-concerns.html' },
    { title: 'Kerala government gives go-ahead to Athirappally hydel power project (10 June 2020)', publisher: 'Down To Earth', url: 'https://www.downtoearth.org.in/amp/story/environment/kerala-government-gives-go-ahead-to-athirappally-hydel-power-project-71683' },
    { title: 'KSEB revives controversial dam plan with a “green tourism” spin (3 May 2025)', publisher: 'The South First', url: 'https://thesouthfirst.com/kerala/athirappilly-project-resurfaces-kseb-revives-controversial-dam-plan-with-a-green-tourism-spin' },
    { title: 'Athirappilly tribes rise again, vow to block dam revival (19 May 2025)', publisher: 'Metro Vaartha', url: 'https://english.metrovaartha.com/amp/story/news/kerala/athirappilly-tribes-rise-again-vow-to-block-dam-revival' },
    { title: 'Controversy returns to Athirappilly (June 2020)', publisher: 'Mongabay India', url: 'https://india.mongabay.com/2020/06/controversy-returns-to-athirappilly-as-kerala-government-reactivates-the-hydel-project-proposal/' },
    { title: 'A community rallies around hornbill habitat to aid conservation (December 2019)', publisher: 'Mongabay India', url: 'https://india.mongabay.com/2019/12/a-community-rallies-around-hornbill-habitat-to-aid-conservation/' },
    { title: 'Athirappilly is the need of the hour (June 2016)', publisher: 'Deccan Chronicle', url: 'https://www.deccanchronicle.com/nation/in-other-news/010616/athirappilly-is-the-need-of-the-hour.html' },
    { title: 'What is special about waterfalls like Athirappilly Falls and Vazhachal Falls?', publisher: 'Kerala Tourism', url: 'https://www.keralatourism.org/faq/what-is-special-about-athirappilly-and-vazhachal-waterfalls' },
  ],
}

export const asia: readonly Fall[] = [banGiocDetian, jog, dudhsagar, nohkalikai, huangguoshu, hukou, kegon, nachi, khone, kuangSi, nuorilang, darbat, shomyo, athirappilly]
