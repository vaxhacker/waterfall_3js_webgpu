/** A dated event, told in full by the article it names. */
export interface Dated {
  entry: string
  /** The date as it is written on the card. */
  when: string
  /** A calendar year, or years ago for rock and ice. */
  at: number
  title: string
}
export const written: readonly Dated[] = [
  { entry: 'iguazu', when: '1541', at: 1541, title: 'Cabeza de Vaca reaches Iguazú' },
  { entry: 'huangguoshu', when: '1638', at: 1638, title: 'Xu Xiake writes of Huangguoshu' },
  { entry: 'blue-nile', when: 'May 1770', at: 1770.4, title: 'James Bruce at the Blue Nile falls' },
  { entry: 'marmore', when: '1787', at: 1787, title: 'Vici recuts the Marmore' },
  { entry: 'voringsfossen', when: '1821', at: 1821, title: 'Hansteen comes on Vøringsfossen' },
  { entry: 'niagara', when: 'March 1848', at: 1848.2, title: 'Ice stops Niagara for 30 hours' },
  { entry: 'victoria', when: '16 Nov. 1855', at: 1855.9, title: 'Livingstone at Mosi-oa-Tunya' },
  { entry: 'kaieteur', when: '24 April 1870', at: 1870.3, title: 'Brown comes to Kaieteur' },
  { entry: 'boyoma', when: '1877', at: 1877, title: 'Stanley passes Boyoma Falls' },
  { entry: 'sutherland', when: '10 Nov. 1880', at: 1880.9, title: 'Sutherland Falls seen by Europeans' },
  { entry: 'montmorency', when: 'Sept. 1885', at: 1885.7, title: 'Montmorency lights Dufferin Terrace' },
  { entry: 'rhine', when: '1888', at: 1888, title: 'Aluminum from the Rhine Falls' },
  { entry: 'niagara', when: '26 Aug. 1895', at: 1895.7, title: 'Niagara power from the Adams plant' },
  { entry: 'snoqualmie', when: '31 July 1899', at: 1899.6, title: 'Underground power at Snoqualmie' },
  { entry: 'niagara', when: '24 Oct. 1901', at: 1901.8, title: 'Annie Taylor goes over Niagara' },
  { entry: 'gullfoss', when: '1907', at: 1907, title: 'An offer to buy Gullfoss' },
  { entry: 'blood-falls', when: '1911', at: 1911, title: 'Griffith Taylor sees Blood Falls' },
  { entry: 'dry-falls', when: '1923', at: 1923, title: 'A giant flood to explain Dry Falls' },
  { entry: 'angel', when: '18 Nov. 1933', at: 1933.9, title: 'Jimmie Angel sees Angel Falls' },
  { entry: 'angel', when: '1949', at: 1949, title: 'Angel Falls is measured' },
  { entry: 'niagara', when: '1950', at: 1950.2, title: 'A treaty shares Niagara’s water' },
  { entry: 'celilo', when: '10 March 1957', at: 1957.2, title: 'Celilo Falls go under' },
  { entry: 'trollhattan', when: '15 June 1959', at: 1959.5, title: 'Trollhättan gets a day of its falls' },
  { entry: 'denmark-strait', when: '1967', at: 1967.1, title: 'Meters set in the Denmark Strait' },
  { entry: 'niagara', when: '1969', at: 1969.5, title: 'Engineers dry the American Falls' },
  { entry: 'churchill', when: 'Dec. 1971', at: 1971.9, title: 'First power at Churchill Falls' },
  { entry: 'mardalsfossen', when: '1975', at: 1975, title: 'Mardalsfossen goes into a tunnel' },
  { entry: 'guaira', when: '13 Oct. 1982', at: 1982.8, title: 'Itaipu starts to flood Guaíra' },
  { entry: 'epupa', when: '1997', at: 1997, title: 'A dam is planned at Epupa Falls' },
  { entry: 'gocta', when: 'March 2006', at: 2006.2, title: 'Gocta is announced' },
  { entry: 'morsarfoss', when: '2007', at: 2007, title: 'Morsárfoss comes out of the ice' },
  { entry: 'palouse', when: '21 April 2009', at: 2009.3, title: 'A kayak goes over Palouse Falls' },
  { entry: 'nansen', when: 'April 2016', at: 2016.3, title: 'A waterfall breaks off Antarctica' },
  { entry: 'nuorilang', when: '8 Aug. 2017', at: 2017.6, title: 'An earthquake breaks Nuorilang Falls' },
  { entry: 'darbat', when: 'May 2018', at: 2018.4, title: 'A cyclone wakes Darbat Falls' },
  { entry: 'iguazu', when: 'April 2020', at: 2020.3, title: 'Drought at Iguazú' },
  { entry: 'voringsfossen', when: 'June 2025', at: 2025.5, title: 'Less water for Vøringsfossen' },
]
export const earth: readonly Dated[] = [
  { entry: 'jog', when: 'Over 2.5 billion years ago', at: 2.5e9, title: 'Rock of Jog Falls' },
  { entry: 'angel', when: 'About 1.8 billion years ago', at: 1.8e9, title: 'Sandstone of Angel Falls' },
  { entry: 'montmorency', when: 'Over a billion years ago', at: 1e9, title: 'Gneiss at Montmorency' },
  { entry: 'high-force', when: 'About 295 million years ago', at: 2.95e8, title: 'Rock of High Force' },
  { entry: 'victoria', when: '180 to 200 million years ago', at: 1.9e8, title: 'Basalt of Victoria Falls' },
  { entry: 'yosemite', when: '105 to 85 million years ago', at: 9.5e7, title: 'Granite of Yosemite Falls' },
  { entry: 'snoqualmie', when: 'About 20 million years ago', at: 2e7, title: 'Rock of Snoqualmie Falls' },
  { entry: 'multnomah', when: '17 to 6 million years ago', at: 1e7, title: 'Basalt of Multnomah Falls' },
  { entry: 'victoria', when: 'About 2 million years ago', at: 2e6, title: 'Victoria Falls starts to move' },
  { entry: 'augrabies', when: 'About 1.8 million years ago', at: 1.8e6, title: 'Augrabies may begin' },
  { entry: 'kalambo', when: 'At least 476,000 years ago', at: 476000, title: 'Wood is joined at Kalambo Falls' },
  { entry: 'huka', when: 'About 25,500 years ago', at: 25500, title: 'The Oruanui eruption' },
  { entry: 'iguazu', when: 'The last 20,000 years', at: 20000, title: 'Iguazú cuts its gorge' },
  { entry: 'rhine', when: '15,000 to 17,000 years ago', at: 16000, title: 'The Rhine Falls form' },
  { entry: 'niagara', when: 'Some 12,000 years ago', at: 12000, title: 'Niagara Falls begins' },
  { entry: 'dettifoss', when: 'About 9,000 years ago', at: 9000, title: 'First great flood at Dettifoss' },
  { entry: 'plitvice', when: '6,000 to 7,000 years ago', at: 6500, title: 'Today’s Plitvice dams begin' },
  { entry: 'dettifoss', when: 'About 2,000 years ago', at: 2000, title: 'Last great flood at Dettifoss' },
]
