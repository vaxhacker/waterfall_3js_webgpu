/** Field photographs for SHROOMZ. The hosted app requests just the thumbnails
 * and the open picture. The single-file build embeds both sizes as WebP. */
import amethyst from '../materials/shroomz/amethyst.webp'
import amethystSmall from '../materials/shroomz/amethyst-small.webp'
import chanterelle from '../materials/shroomz/chanterelle.webp'
import chanterelleSmall from '../materials/shroomz/chanterelle-small.webp'
import cubensis from '../materials/shroomz/cubensis.webp'
import cubensisSmall from '../materials/shroomz/cubensis-small.webp'
import agaric from '../materials/shroomz/fly-agaric.webp'
import agaricSmall from '../materials/shroomz/fly-agaric-small.webp'
import inkcap from '../materials/shroomz/inkcap.webp'
import inkcapSmall from '../materials/shroomz/inkcap-small.webp'
import liberty from '../materials/shroomz/liberty-cap.webp'
import libertySmall from '../materials/shroomz/liberty-cap-small.webp'
import parasol from '../materials/shroomz/parasol.webp'
import parasolSmall from '../materials/shroomz/parasol-small.webp'
import type { Settings } from '../sim/settings'

export type MushroomKind = Settings['mushroom']
export type Specimen = Exclude<MushroomKind, 'Mixed grove'>

interface FieldPhoto {
  readonly full: string
  readonly small: string
  /** Keep the cap in the frame on both a wide laptop and an upright phone. */
  readonly position: string
  readonly species: string
  readonly alt: string
  readonly by: string
  readonly file: string
  readonly license: string
}

/** Prism is a fantasy kind. Show its real-world reference by name.
 * The image licenses and attribution also travel in THIRD-PARTY-NOTICES.txt. */
export const fieldPhotos: Readonly<Record<Specimen, FieldPhoto>> = {
  Prism: {
    full: parasol, small: parasolSmall, position: '60% 31%',
    species: 'Mycena interrupta',
    alt: 'Two clusters of blue pixie’s parasols on a sloping log',
    by: 'JJ Harrison', file: 'Mycena_interrupta.jpg', license: 'by-sa/3.0',
  },
  Cubensis: {
    full: cubensis, small: cubensisSmall, position: '50% 12%',
    species: 'Psilocybe cubensis',
    alt: 'A tawny cap and a dark ring around a pale stem in the grass',
    by: 'Alexander Abair', file: 'Psilocybe_cubensis_in_cow_pasture.jpg', license: 'by/4.0',
  },
  'Liberty cap': {
    full: liberty, small: libertySmall, position: '48% 33%',
    species: 'Psilocybe semilanceata',
    alt: 'Sunlight on a pointed brown cap among wet blades of grass',
    by: 'Lukas Large', file: 'Psilocybe_semilanceata_(50175811298).jpg', license: 'by-sa/2.0',
  },
  'Fly agaric': {
    full: agaric, small: agaricSmall, position: '48% 6%',
    species: 'Amanita muscaria',
    alt: 'A broad red cap with white spots between two younger fly agarics',
    by: 'Holger Krisp', file: 'Fliegenpilz_fly_agaric_Amanita_muscaria.JPG', license: 'by/3.0',
  },
  Chanterelle: {
    full: chanterelle, small: chanterelleSmall, position: '43% 12%',
    species: 'Cantharellus cibarius',
    alt: 'Golden chanterelles with fluted stems and wavy caps on deep green moss',
    by: 'Andreas Kunze', file: '2007-07-14_Cantharellus_cibarius_cropped.jpg', license: 'by-sa/4.0',
  },
  Inkcap: {
    full: inkcap, small: inkcapSmall, position: '50% 12%',
    species: 'Coprinus comatus',
    alt: 'A white shaggy inkcap with a black fringe against dark bark',
    by: 'Lukas Large', file: 'Coprinus_comatus_(49264153071).jpg', license: 'by-sa/2.0',
  },
  Amethyst: {
    full: amethyst, small: amethystSmall, position: '46% 21%',
    species: 'Laccaria amethystina',
    alt: 'Violet amethyst deceivers on a bank of bright green moss',
    by: 'James Johnstone', file: 'Amethyst_Deciever_(25296955878).jpg', license: 'by/2.0',
  },
}

export const specimens: readonly Specimen[] = Object.keys(fieldPhotos) as Specimen[]
export const commonName = (kind: Specimen) => kind === 'Prism' ? 'Pixie’s parasol' : kind
const grove: readonly Specimen[] = ['Chanterelle', 'Fly agaric', 'Amethyst']

/** A strip of separate photos for the mix, never a fabricated species. */
export const specimensFor = (kind: MushroomKind): readonly Specimen[] => kind === 'Mixed grove' ? grove : [kind]
