/** A dated event, told in full by the article it names. */
export interface Dated {
  entry: string
  /** The date as it is written on the card. */
  when: string
  /** A calendar year for people, or years ago for rock and ice. */
  at: number
  title: string
}
export const people: readonly Dated[] = [
  { entry: 'iguazu', when: '1541', at: 1541, title: 'Cabeza de Vaca reaches Iguazú' },
  { entry: 'huangguoshu', when: '1638', at: 1638, title: 'Xu Xiake writes of Huangguoshu' },
  { entry: 'high-force', when: '1746', at: 1746, title: 'Lambert paints High Force' },
  { entry: 'montmorency', when: '31 July 1759', at: 1759.6, title: 'Battle beside Montmorency Falls' },
  { entry: 'blue-nile', when: 'May 1770', at: 1770.4, title: 'James Bruce at the Blue Nile falls' },
  { entry: 'staubbach', when: '1779', at: 1779, title: 'Goethe sees the Staubbach' },
  { entry: 'marmore', when: '1787', at: 1787, title: 'Vici recuts the Marmore' },
  { entry: 'voringsfossen', when: '1821', at: 1821, title: 'Hansteen writes of Vøringsfossen' },
  { entry: 'niagara', when: 'March 1848', at: 1848.2, title: 'Ice stops Niagara for 30 hours' },
  { entry: 'yosemite', when: '27 March 1851', at: 1851.2, title: 'A militia enters Yosemite Valley' },
  { entry: 'victoria', when: '16 Nov. 1855', at: 1855.9, title: 'Livingstone at Mosi-oa-Tunya' },
  { entry: 'niagara', when: '1859', at: 1859.5, title: 'Blondin crosses on a rope' },
  { entry: 'kaieteur', when: '24 April 1870', at: 1870.3, title: 'Brown comes to Kaieteur' },
  { entry: 'yellowstone-lower', when: '1872', at: 1872.2, title: 'Moran’s canyon, and a park' },
  { entry: 'boyoma', when: '1877', at: 1877, title: 'Stanley passes the Wagenia' },
  { entry: 'sutherland', when: '10 Nov. 1880', at: 1880.9, title: 'Sutherland and Mackay see the falls' },
  { entry: 'montmorency', when: 'Sept. 1885', at: 1885.7, title: 'A fall lights Dufferin Terrace' },
  { entry: 'rhine', when: '1888', at: 1888, title: 'Aluminum from the Rhine Falls' },
  { entry: 'niagara', when: '26 Aug. 1895', at: 1895.7, title: 'Power from the Adams plant' },
  { entry: 'snoqualmie', when: '31 July 1899', at: 1899.6, title: 'A power plant in the rock' },
  { entry: 'niagara', when: '24 Oct. 1901', at: 1901.8, title: 'Annie Taylor rides a barrel' },
  { entry: 'gullfoss', when: '1907', at: 1907, title: 'An offer to buy Gullfoss' },
  { entry: 'blood-falls', when: '1911', at: 1911, title: 'Griffith Taylor sees Blood Falls' },
  { entry: 'dry-falls', when: '1923', at: 1923, title: 'Bretz proposes a giant flood' },
  { entry: 'angel', when: '18 Nov. 1933', at: 1933.9, title: 'Jimmie Angel sees the tall fall' },
  { entry: 'angel', when: '1949', at: 1949, title: 'Robertson’s party measures it' },
  { entry: 'treaty', when: '27 Feb. 1950', at: 1950.2, title: 'The Niagara treaty is signed' },
  { entry: 'celilo', when: '10 March 1957', at: 1957.2, title: 'Celilo Falls go under' },
  { entry: 'denmark-strait', when: '1967', at: 1967.1, title: 'Meters set in the Denmark Strait' },
  { entry: 'niagara', when: '1969', at: 1969.5, title: 'Engineers dry the American Falls' },
  { entry: 'mardalsfossen', when: '25 July 1970', at: 1970.6, title: 'Protest camp stops the work' },
  { entry: 'churchill', when: 'Dec. 1971', at: 1971.9, title: 'The river goes to the turbines' },
  { entry: 'havasu', when: '3 January 1975', at: 1975, title: 'Land returned to the Havasupai' },
  { entry: 'guaira', when: '13 Oct. 1982', at: 1982.8, title: 'The gates of Itaipu shut' },
  { entry: 'gocta', when: 'March 2006', at: 2006.2, title: 'Gocta is announced' },
  { entry: 'palouse', when: '21 April 2009', at: 2009.3, title: 'A kayak goes over Palouse Falls' },
  { entry: 'rhine', when: 'May 2014', at: 2014.4, title: 'Schaffhausen votes no to more power' },
  { entry: 'iguazu', when: 'April 2020', at: 2020.3, title: 'Drought at Iguazú' },
  { entry: 'voringsfossen', when: 'June 2025', at: 2025.5, title: 'Less water for Vøringsfossen' },
]
export const earth: readonly Dated[] = [
  { entry: 'jog', when: 'Over 2.5 billion years ago', at: 2.5e9, title: 'Rock of Jog Falls' },
  { entry: 'angel', when: 'About 1.8 billion years ago', at: 1.8e9, title: 'Sandstone of Angel Falls' },
  { entry: 'montmorency', when: 'Over a billion years ago', at: 1e9, title: 'Gneiss at Montmorency' },
  { entry: 'high-force', when: 'About 295 million years ago', at: 2.95e8, title: 'The Whin Sill sets hard' },
  { entry: 'victoria', when: '180 to 200 million years ago', at: 1.9e8, title: 'Basalt of Victoria Falls' },
  { entry: 'yosemite', when: '105 to 85 million years ago', at: 9.5e7, title: 'Granite of Yosemite cools' },
  { entry: 'snoqualmie', when: 'About 20 million years ago', at: 2e7, title: 'Rock of Snoqualmie Falls' },
  { entry: 'multnomah', when: '17 to 6 million years ago', at: 1e7, title: 'Lava floods the Columbia country' },
  { entry: 'victoria', when: 'About two million years ago', at: 2e6, title: 'The Zambezi starts to cut back' },
  { entry: 'augrabies', when: 'About 1.8 million years ago', at: 1.8e6, title: 'Augrabies may begin' },
  { entry: 'iguazu', when: 'The last 20,000 years', at: 20000, title: 'The Devil’s Throat is cut' },
  { entry: 'rhine', when: '15,000 to 17,000 years ago', at: 16000, title: 'The Rhine finds an old bed' },
  { entry: 'niagara', when: 'Some 12,000 years ago', at: 12000, title: 'Niagara starts at the escarpment' },
  { entry: 'celilo', when: 'More than 10,000 years', at: 10000, title: 'People fish at Celilo' },
  { entry: 'dettifoss', when: 'About 9,000 years ago', at: 9000, title: 'First great flood at Dettifoss' },
  { entry: 'plitvice', when: '6,000 to 7,000 years ago', at: 6500, title: 'Today’s dams begin at Plitvice' },
  { entry: 'dettifoss', when: 'About 2,000 years ago', at: 2000, title: 'The last great flood there' },
]
