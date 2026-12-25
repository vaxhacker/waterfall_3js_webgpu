/** SHROOMZ embeds its prints and contact sheets locally. Only an explicit
 * link opens a full-resolution original, credit or license on the web. */
import amethystSmall from '../materials/shroomz/amethyst-small.webp'
import amethyst from '../materials/shroomz/amethyst.webp'
import chanterelleSmall from '../materials/shroomz/chanterelle-small.webp'
import chanterelle from '../materials/shroomz/chanterelle.webp'
import cubensisClusterSmall from '../materials/shroomz/cubensis-cluster-small.webp'
import cubensisCluster from '../materials/shroomz/cubensis-cluster.webp'
import cubensisDuskSmall from '../materials/shroomz/cubensis-dusk-small.webp'
import cubensisDusk from '../materials/shroomz/cubensis-dusk.webp'
import cubensisGillsSmall from '../materials/shroomz/cubensis-gills-small.webp'
import cubensisGills from '../materials/shroomz/cubensis-gills.webp'
import cubensisGoldSmall from '../materials/shroomz/cubensis-gold-small.webp'
import cubensisGold from '../materials/shroomz/cubensis-gold.webp'
import cubensisGroupSmall from '../materials/shroomz/cubensis-group-small.webp'
import cubensisGroup from '../materials/shroomz/cubensis-group.webp'
import cubensisSmall from '../materials/shroomz/cubensis-small.webp'
import cubensisTopSmall from '../materials/shroomz/cubensis-top-small.webp'
import cubensisTop from '../materials/shroomz/cubensis-top.webp'
import cubensis from '../materials/shroomz/cubensis.webp'
import agaricSmall from '../materials/shroomz/fly-agaric-small.webp'
import agaric from '../materials/shroomz/fly-agaric.webp'
import inkcapSmall from '../materials/shroomz/inkcap-small.webp'
import inkcap from '../materials/shroomz/inkcap.webp'
import libertyCapDewSmall from '../materials/shroomz/liberty-cap-dew-small.webp'
import libertyCapDew from '../materials/shroomz/liberty-cap-dew.webp'
import libertyCapLawnSmall from '../materials/shroomz/liberty-cap-lawn-small.webp'
import libertyCapLawn from '../materials/shroomz/liberty-cap-lawn.webp'
import libertyCapMossSmall from '../materials/shroomz/liberty-cap-moss-small.webp'
import libertyCapMoss from '../materials/shroomz/liberty-cap-moss.webp'
import libertyCapPairSmall from '../materials/shroomz/liberty-cap-pair-small.webp'
import libertyCapPair from '../materials/shroomz/liberty-cap-pair.webp'
import libertyCapPaleSmall from '../materials/shroomz/liberty-cap-pale-small.webp'
import libertyCapPale from '../materials/shroomz/liberty-cap-pale.webp'
import libertySmall from '../materials/shroomz/liberty-cap-small.webp'
import libertyCapSunSmall from '../materials/shroomz/liberty-cap-sun-small.webp'
import libertyCapSun from '../materials/shroomz/liberty-cap-sun.webp'
import liberty from '../materials/shroomz/liberty-cap.webp'
import morelPaleSmall from '../materials/shroomz/morel-pale-small.webp'
import morelPale from '../materials/shroomz/morel-pale.webp'
import morelSingleSmall from '../materials/shroomz/morel-single-small.webp'
import morelSingle from '../materials/shroomz/morel-single.webp'
import morelSmall from '../materials/shroomz/morel-small.webp'
import morelWoodSmall from '../materials/shroomz/morel-wood-small.webp'
import morelWood from '../materials/shroomz/morel-wood.webp'
import morel from '../materials/shroomz/morel.webp'
import parasolSmall from '../materials/shroomz/parasol-small.webp'
import parasol from '../materials/shroomz/parasol.webp'
import type { Settings } from '../sim/settings'

export type MushroomKind = Settings['mushroom']
export type Specimen = Exclude<MushroomKind, 'Mixed grove'>

export interface Photograph {
  readonly full: string
  /** Position the cap within the wide cover and square picker. */
  readonly position: string
  readonly small: string
  readonly alt: string
  readonly by: string
  readonly file: string
  readonly license: string
  /** Wikimedia Commons directory and original pixel dimensions. */
  readonly folder: string
  readonly size: string
}

interface FieldPhoto extends Photograph {
  readonly species: string
}

export const originalPhoto = (photo: Photograph) =>
  `https://upload.wikimedia.org/wikipedia/commons/${photo.folder}/${photo.file}`

/** Prism is a fantasy kind. Show its real-world reference by name.
 * The image licenses and attribution also travel in THIRD-PARTY-NOTICES.txt. */
export const fieldPhotos: Readonly<Record<Specimen, FieldPhoto>> = {
  Prism: {
    full: parasol, small: parasolSmall, position: '60% 31%',
    species: 'Mycena interrupta',
    alt: 'Two clusters of blue pixie’s parasols on a sloping log',
    by: 'JJ Harrison', file: 'Mycena_interrupta.jpg',
    folder: '1/16', size: '2,090 × 1,416', license: 'by-sa/3.0',
  },
  Cubensis: {
    full: cubensis, small: cubensisSmall, position: '50% 12%',
    species: 'Psilocybe cubensis',
    alt: 'A tawny cap and a dark ring around a pale stem in the grass',
    by: 'Alexander Abair', file: 'Psilocybe_cubensis_in_cow_pasture.jpg',
    folder: '0/02', size: '6,240 × 4,160', license: 'by/4.0',
  },
  'Liberty cap': {
    full: liberty, small: libertySmall, position: '48% 33%',
    species: 'Psilocybe semilanceata',
    alt: 'Sunlight on a pointed brown cap among wet blades of grass',
    by: 'Lukas Large', file: 'Psilocybe_semilanceata_(50175811298).jpg',
    folder: '0/08', size: '5,821 × 3,881', license: 'by-sa/2.0',
  },
  'Fly agaric': {
    full: agaric, small: agaricSmall, position: '48% 6%',
    species: 'Amanita muscaria',
    alt: 'A broad red cap with white spots between two younger fly agarics',
    by: 'Holger Krisp', file: 'Fliegenpilz_fly_agaric_Amanita_muscaria.JPG',
    folder: '7/7b', size: '3,000 × 2,000', license: 'by/3.0',
  },
  Chanterelle: {
    full: chanterelle, small: chanterelleSmall, position: '43% 12%',
    species: 'Cantharellus cibarius',
    alt: 'Golden chanterelles with fluted stems and wavy caps on deep green moss',
    by: 'Andreas Kunze', file: '2007-07-14_Cantharellus_cibarius_cropped.jpg',
    folder: 'e/e5', size: '1,876 × 1,331', license: 'by-sa/4.0',
  },
  Inkcap: {
    full: inkcap, small: inkcapSmall, position: '50% 12%',
    species: 'Coprinus comatus',
    alt: 'A white shaggy inkcap with a black fringe against dark bark',
    by: 'Lukas Large', file: 'Coprinus_comatus_(49264153071).jpg',
    folder: '3/30', size: '6,000 × 4,000', license: 'by-sa/2.0',
  },
  Amethyst: {
    full: amethyst, small: amethystSmall, position: '46% 21%',
    species: 'Laccaria amethystina',
    alt: 'Violet amethyst deceivers on a bank of bright green moss',
    by: 'James Johnstone', file: 'Amethyst_Deciever_(25296955878).jpg',
    folder: '7/7f', size: '3,488 × 2,436', license: 'by/2.0',
  },
  Morel: {
    full: morel, small: morelSmall, position: '50% 17%',
    species: 'Morchella esculenta',
    alt: 'A cluster of honeycombed morels beneath white flowers',
    by: 'DrewHeath', file: 'Morchella_esculenta_grouping_01.jpg',
    folder: '6/67', size: '4,032 × 3,024', license: 'by-sa/4.0',
  },
}

export const specimens: readonly Specimen[] = Object.keys(fieldPhotos) as Specimen[]
export const commonName = (kind: Specimen) => kind === 'Prism' ? 'Pixie’s parasol' : kind
const grove: readonly Specimen[] = ['Chanterelle', 'Fly agaric', 'Amethyst']

/** A strip of separate photos for the mix, never a fabricated species. */
export const specimensFor = (kind: MushroomKind): readonly Specimen[] => kind === 'Mixed grove' ? grove : [kind]

/** Alternate angles of the same species, grouped without adding scene settings. */
export const morePhotos: Partial<Record<Specimen, readonly Photograph[]>> = {
  Cubensis: [
    { full: cubensisGroup, small: cubensisGroupSmall, position: '52% 53%',
      alt: 'Several pale caps and dark gills among the grass',
      by: 'Alan Rockefeller', file: 'Cubensis_Xalapa.jpg', license: 'by-sa/4.0', folder: '7/7f', size: '10,640 × 7,093' },
    { full: cubensisGills, small: cubensisGillsSmall, position: '54% 46%',
      alt: 'Dark gills radiating from the stem',
      by: 'Alex Abair', file: 'Psilocybe_cubensis_348326265.jpg', license: 'by/4.0', folder: 'a/a5', size: '2,048 × 1,536' },
    { full: cubensisCluster, small: cubensisClusterSmall, position: '54% 44%',
      alt: 'A cluster of small brown and gold caps in tall grass',
      by: 'Alan Rockefeller', file: 'Cubensis_Xalapa_2.jpg', license: 'by-sa/4.0', folder: '8/83', size: '5,520 × 3,680' },
    { full: cubensisGold, small: cubensisGoldSmall, position: '51% 29%',
      alt: 'Two golden caps beside dark gills and a cut stem',
      by: 'Alan Rockefeller', file: 'Cubensis.natural.habitat-2.jpg', license: 'by-sa/3.0', folder: 'e/e7', size: '3,456 × 2,304' },
    { full: cubensisTop, small: cubensisTopSmall, position: '50% 39%',
      alt: 'A moist gold cap seen from above',
      by: 'Alex Abair', file: 'Psilocybe_cubensis_348326219.jpg', license: 'by/4.0', folder: 'b/bd', size: '2,048 × 1,536' },
    { full: cubensisDusk, small: cubensisDuskSmall, position: '45% 52%',
      alt: 'Two tawny caps poking through grass against a dusky sky',
      by: 'Rohan523', file: 'Psilocybe_Cubensis.JPG', license: 'by-sa/3.0', folder: '6/62', size: '2,816 × 2,112' },
  ],
  'Liberty cap': [
    { full: libertyCapPair, small: libertyCapPairSmall, position: '37% 18%',
      alt: 'Two slender caps against a soft green meadow',
      by: 'Lukas Large', file: 'Psilocybe_semilanceata_(50500670812).jpg', license: 'by-sa/2.0', folder: '9/9c', size: '6,000 × 4,000' },
    { full: libertyCapSun, small: libertyCapSunSmall, position: '73% 6%',
      alt: 'A warm brown cap with light shining through one side',
      by: 'Dr. Hans-Günter Wagner', file: 'Psilocybe_semilanceata_(50545355941).jpg', license: 'by-sa/2.0', folder: '3/3f', size: '6,000 × 4,000' },
    { full: libertyCapPale, small: libertyCapPaleSmall, position: '51% 18%',
      alt: 'A pale pair of caps at ground level',
      by: 'Dr. Hans-Günter Wagner', file: 'Psilocybe_semilanceata_(31226613891).jpg', license: 'by-sa/2.0', folder: '2/25', size: '6,000 × 4,000' },
    { full: libertyCapMoss, small: libertyCapMossSmall, position: '64% 40%',
      alt: 'A cream cap surrounded by moss',
      by: 'Dr. Hans-Günter Wagner', file: 'Psilocybe_semilanceata_(29843677836).jpg', license: 'by-sa/2.0', folder: '2/21', size: '6,000 × 4,000' },
    { full: libertyCapDew, small: libertyCapDewSmall, position: '49% 26%',
      alt: 'Light sparkling on the grass behind a small brown cap',
      by: 'Lukas Large', file: 'Psilocybe_semilanceata_(49153346451).jpg', license: 'by-sa/2.0', folder: '6/6d', size: '6,000 × 4,000' },
    { full: libertyCapLawn, small: libertyCapLawnSmall, position: '52% 55%',
      alt: 'A single cap in a dewy lawn with a church in the distance',
      by: 'Lukas Large', file: 'Lukas_Large_-_Psilocybe_semilanceata_(54274631486).jpg', license: 'by-sa/2.0', folder: 'e/ec', size: '7,952 × 5,304' },
  ],
  Morel: [
    { full: morelWood, small: morelWoodSmall, position: '51% 26%',
      alt: 'A pair of golden morels on short ivory stems',
      by: 'Andreas Kunze', file: '2011-04-30_Morchella_esculenta.jpg', license: 'by-sa/3.0', folder: '4/4a', size: '2,250 × 1,750' },
    { full: morelSingle, small: morelSingleSmall, position: '58% 38%',
      alt: 'A grey-brown morel standing alone on mossy soil',
      by: 'Holger Krisp', file: 'Speise_Morchel_Morchella_esculenta.jpg', license: 'by/3.0', folder: '0/0e', size: '3,000 × 2,210' },
    { full: morelPale, small: morelPaleSmall, position: '50% 38%',
      alt: 'A pale, deeply folded morel emerging between fallen twigs',
      by: 'Mars 2002', file: 'Morchella-esculenta-1987.jpg', license: 'by-sa/3.0', folder: '1/1c', size: '2,832 × 2,128' },
  ],
}

/** The cover comes first in each set, including in the offline edition. */
export const photosFor = (kind: Specimen): readonly Photograph[] => [fieldPhotos[kind], ...(morePhotos[kind] ?? [])]
