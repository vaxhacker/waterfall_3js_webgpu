let last: { src: string; image: Promise<HTMLImageElement | undefined> } | undefined

/** The picture behind the page, decoded once for every element that asks. */
export function loadPicture(src: string) {
  if (last?.src !== src) {
    const image = new Image()
    image.src = src
    last = {
      src,
      image: image.decode().then(
        () => image,
        () => undefined,
      ),
    }
  }
  return last.image
}
