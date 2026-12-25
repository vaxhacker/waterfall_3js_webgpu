import type { AltarForm } from '../sim/altar'
import sabbath from './samples/altar-sabbath.webp'
import grove from './samples/altar-grove.webp'
import wicca from './samples/altar-wicca.webp'
import yemaya from './samples/altar-yemaya2.webp'
import tula from './samples/altar-tula.webp'

// These are references for the sculptures. The turntable and the pool
// always render the geometry, including when the user picks another finish.
type Photo = { src: string; title: string; author: string; source: string; license: keyof typeof licenses }
export const licenses = {
  'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0/',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0/',
}
export const altarPhotos: Partial<Record<AltarForm, Photo>> = {
  'Horned skull': {
    src: sabbath, title: 'Watain stage altar · Montbéliard', author: 'Vassil', license: 'CC BY-SA 3.0',
    source: 'Watain 27 03 2014 17.jpg',
  },
  'Sacred grove': {
    src: grove, title: 'Yule offerings · Gothenburg', author: 'Gunnar Creutz', license: 'CC0',
    source: 'Samfundet Forn Sed Sverige Altare vid Julblot 2010-12-19.jpg',
  },
  'Moon chalice': {
    src: wicca, title: 'Wiccan altar and ritual tools', author: 'Fer Doirich', license: 'CC0',
    source: 'Wiccan Altar.JPG',
  },
  Sopera: {
    src: yemaya, title: 'Santería · Vessel for Yemayá', author: 'Abdecoral', license: 'CC0',
    source: 'Yemaya-igba.jpg',
  },
  'Chac Mool': {
    src: tula, title: 'Chac Mool · Tula, Mexico', author: 'Gerd Eichmann', license: 'CC BY-SA 4.0',
    source: 'Tula-12-Chac Mool-1980-gje.jpg',
  },
}
