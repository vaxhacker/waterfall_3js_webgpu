/** Runs in the window, with the same photos in the hosted and offline builds.
 * A stand-in for the video feed records which preview would be drawing. */
export async function checkShroomPhotos() {
  const view = document.querySelector('#shroomz instrument-view')
  const panel = view.shadowRoot.querySelector('shroomz-studio'), root = panel.shadowRoot
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve))
  const check = (value, message) => { if (!value) throw Error(message) }
  const click = async (at, selector) => { at.querySelector(selector).click(); await frame() }
  const key = async (at, key) => {
    at.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true }))
    await frame()
  }

  let example
  view.watchVideo = (_canvas, shot) => { example = shot; return () => { example = undefined } }
  await frame()
  check(!example && !root.querySelector('shroom-glass'), 'opening the photos should leave the model asleep')
  const thumbs = [...root.querySelector('shroom-row').shadowRoot.querySelectorAll('img')]
  await Promise.all(thumbs.map(img => img.decode()))
  check(new Set(thumbs.map(img => img.src)).size === 7 && thumbs.every(img => img.naturalWidth === 250), 'seven distinct thumbnails')
  const first = root.querySelector('.photos img')
  await first.decode()
  check(first.naturalWidth === 1280 && root.querySelector('.caption').textContent.includes('Mycena interrupta'), 'Prism has a real reference')

  await click(root, '.photos button')
  const album = root.querySelector('shroom-album').shadowRoot, back = album.querySelector('button')
  check(album.activeElement === back, 'the album should have the keyboard')
  check(!root.querySelector('flow-slider'), 'the album cannot edit the patch')
  const photos = new Set()
  for (let i = 0; i < 7; i++) {
    const print = album.querySelector('img'), credit = album.querySelector('figcaption')
    await print.decode()
    check(print.naturalWidth === 1280 && print.alt, 'album has the full photo with a description')
    check(credit.querySelectorAll('.credit a').length === 2 && credit.querySelector('.full').href.startsWith('https://upload.wikimedia.org/') && credit.querySelector('i').textContent, 'species, source and license')
    photos.add(print.src)
    await key(back, 'ArrowRight')
  }
  check(photos.size === 7 && album.querySelector('img').src === first.src, 'the album wraps')
  await click(album, '[aria-label="Zoom in"]')
  const scroll = album.querySelector('.scroll')
  check(scroll.scrollWidth > scroll.clientWidth && scroll.scrollLeft > 0, 'zoom opens the center at full size')
  await click(album, '[aria-label="Previous photo"]')
  check(scroll.scrollWidth === scroll.clientWidth && album.querySelector('strong').textContent === 'Amethyst', 'changing photos resets zoom')
  const originals = new Set()
  for (const name of ['Cubensis', 'Liberty cap']) {
    await click(album.querySelector('shroom-row').shadowRoot, `[aria-label="${name}"]`)
    await click(album, '.more')
    const links = [...album.querySelectorAll('.sheet .original')]
    check(links.length === 6 && album.querySelectorAll('.sheet .credit').length === 6, 'six credited views')
    for (const link of links) {
      const photo = link.querySelector('img')
      await photo.decode()
      check(photo.alt && photo.naturalWidth === 250 && link.target === '_blank', 'local preview and original link')
      originals.add(link.href)
    }
    await key(album.querySelector('.more'), 'Escape')
    check(album.activeElement === album.querySelector('.more') && album.querySelector('.print'), 'escape returns to the print')
  }
  check(originals.size === 12, 'each view has its own original')
  await click(album, '.more')
  await key(back, 'ArrowRight')
  check(!album.querySelector('.sheet') && album.querySelector('.print'), 'stepping out of a contact sheet')
  await click(album.querySelector('shroom-row').shadowRoot, '[aria-label="Fly agaric"]')
  check(album.querySelector('i').textContent === 'Amanita muscaria', 'the filmstrip follows the photograph')
  await key(back, 'Escape')
  check(root.activeElement === root.querySelector('.photos button') && view.base.mushroom === 'Prism', 'return to the original kind')

  const img = root.querySelector('.photos img')
  img.dispatchEvent(new Event('error'))
  await img.decode()
  check(img.src === thumbs[0].src, 'the thumbnail can stand in for a failed download')
  await click(root, '.views button:nth-child(2)')
  check(example?.shrooms === 'example' && !example.dark(), 'Live shows only the example')
  await click(root, '.lamp')
  check(example.dark(), 'Black light uses the same example')
  await click(root, '.views button:first-child')
  check(!example && root.querySelector('.photos img').src === first.src, 'Photo releases the video feed')
  check(!view.writes.length, 'browsing and switching previews change no settings')
}
