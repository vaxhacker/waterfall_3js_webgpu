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
  check(new Set(thumbs.map(img => img.src)).size === 8 && thumbs.every(img => img.naturalWidth === 400), 'eight distinct thumbnails')
  const first = root.querySelector('.photos img')
  await first.decode()
  check(first.naturalWidth === 2090 && root.querySelector('.caption').textContent.includes('Mycena interrupta'), 'Prism has a real reference')

  await click(root, '.photos button')
  const album = root.querySelector('shroom-album').shadowRoot, back = album.querySelector('button')
  check(album.activeElement === back, 'the album should have the keyboard')
  check(!root.querySelector('flow-slider'), 'the album cannot edit the patch')
  const photos = new Set(), originals = new Set()
  for (let i = 0; i < 23; i++) {
    const print = album.querySelector('.print img'), credit = album.querySelector('figcaption')
    await print.decode()
    const original = credit.querySelector('.full')
    const width = Number(original.textContent.match(/[\d,]+/)[0].replace(',', ''))
    check(print.naturalWidth === Math.min(2560, width) && print.alt, 'native or 2560 px, with a description')
    check(credit.querySelectorAll('.credit a').length === 2 && credit.querySelector('i').textContent, 'species, source and license')
    check(original.href.startsWith('https://upload.wikimedia.org/') && original.target === '_blank', 'explicit original link')
    check(album.querySelector('[role=status]').textContent === `${i + 1}/23`, 'counter follows the print')
    photos.add(print.src)
    originals.add(original.href)
    await key(back, 'ArrowRight')
  }
  check(photos.size === 23 && originals.size === 23 && album.querySelector('img').src === first.src, 'all local photos and originals wrap')
  await click(album, '[aria-label="Zoom in"]')
  const scroll = album.querySelector('.scroll')
  check(scroll.scrollWidth > scroll.clientWidth && scroll.scrollLeft > 0, 'zoom opens the center at full size')
  await click(album, '[aria-label="Previous photo"]')
  check(scroll.scrollWidth === scroll.clientWidth && album.querySelector('strong').textContent === 'Morel', 'changing photos resets zoom')
  for (const [name, count] of [['Cubensis', 6], ['Liberty cap', 6], ['Morel', 3]]) {
    await click(album.querySelector('shroom-row').shadowRoot, `[aria-label="${name}"]`)
    const cover = album.querySelector('.print img').src
    await click(album, '.more')
    const choices = [...album.querySelectorAll('.sheet .choice img')]
    check(choices.length === count && album.querySelectorAll('.sheet .credit').length === count, 'every alternate view is credited')
    await Promise.all(choices.map(photo => photo.decode()))
    check(choices.every(photo => photo.alt && photo.naturalWidth === 400), 'local contact sheet')
    await click(album, '.sheet .choice')
    const alternate = album.querySelector('.print img')
    await alternate.decode()
    check(alternate.src !== cover && alternate.alt === choices[0].alt && photos.has(alternate.src), 'selection opens the matching print')
    check(album.querySelector('strong').textContent === name, 'the species stays selected')
    await click(album, '[aria-label="Zoom in"]')
    check(album.querySelector('.scroll').scrollLeft > 0, 'alternate photos zoom too')
    await click(album, '.more')
    await key(album.querySelector('.more'), 'Escape')
    check(album.activeElement === album.querySelector('.more') && album.querySelector('.print img').src === alternate.src, 'Escape goes back to the selected print')
    await click(album, '[aria-label="Previous photo"]')
    check(album.querySelector('.print img').src === cover, 'the previous print is the cover')
  }
  await click(album, '.more')
  await key(back, 'ArrowRight')
  check(!album.querySelector('.sheet') && album.querySelector('.print'), 'stepping out of a contact sheet')
  const target = album.querySelector('.print'), start = target.querySelector('img').src
  const touch = (type, x) => target.dispatchEvent(new PointerEvent(type, {
    pointerType: 'touch', pointerId: 1, isPrimary: true, clientX: x, bubbles: true,
  }))
  touch('pointerdown', 150)
  touch('pointerup', 40)
  target.dispatchEvent(new MouseEvent('click', { detail: 1, bubbles: true }))
  await frame()
  check(target.querySelector('img').src !== start && !target.hasAttribute('data-zoom'), 'a swipe changes the photo without zooming')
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
