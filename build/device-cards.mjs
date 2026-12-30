// Local opt-in. Normal bundles never include a private sample library.
import { readFile } from 'node:fs/promises'
export const deviceCards = {
  name: 'local-device-cards',
  async setup(builder) {
    const path = process.env.WATERFALL_PRIVATE_CARDS
    if (!path) return
    const data = JSON.parse(await readFile(path, 'utf8'))
    const validPcm = value =>
      typeof value === 'string' &&
      value.length > 16 &&
      value.length % 4 === 0 &&
      /^[a-z0-9+/]+={0,2}$/i.test(value) &&
      Buffer.from(value, 'base64').length % 2 === 0
    if (
      data.reels !== undefined &&
      (!Array.isArray(data.reels) ||
        data.reels.length !== 8 ||
        data.reels.some(
          r =>
            typeof r.label !== 'string' ||
            !r.label ||
            !Number.isFinite(r.root) ||
            r.root < 0 ||
            r.root > 127 ||
            !validPcm(r.pcm),
        ))
    )
      throw Error('Invalid sustained sources')
    if (
      data.rate !== 32000 ||
      !data.kits?.length ||
      data.cuts?.length !== data.kits.length * 16 ||
      !data.cuts.every(validPcm) ||
      !data.tones?.every(t => t.label && t.harmonics?.length === 48 && t.harmonics.every(Number.isFinite))
    )
      throw Error('Incomplete private device cards')
    const options = builder.initialOptions
    options.define = {
      ...options.define,
      WATERFALL_REEL_NAMES: JSON.stringify((data.reels ?? []).map(t => 'Legowelt · ' + t.label)),
      WATERFALL_KIT_NAMES: JSON.stringify(data.kits.map(k => 'Legowelt · ' + k)),
    }
    builder.onLoad({ filter: /[/\\]sim[/\\]legowelt-cards\.json$/ }, () => ({
      contents: JSON.stringify(data),
      loader: 'json',
      watchFiles: [path],
    }))
  },
}
