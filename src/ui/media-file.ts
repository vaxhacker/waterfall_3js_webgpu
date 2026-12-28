/** The owner of a file keeps its URL alive for both preview and download. */
export class MediaFile {
  readonly url: string
  constructor(
    readonly file: Blob,
    readonly name: string,
    readonly seconds: number,
  ) {
    this.url = URL.createObjectURL(file)
  }
  dispose() {
    URL.revokeObjectURL(this.url)
  }
}
