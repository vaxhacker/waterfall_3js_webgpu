/** Names the windows ask for that a computer may lack, with their weights, "i" for italic. */
const asked = {
  'ui-monospace': '400 500 550 600 700 900 i400 i600',
  Georgia: '400 500 600 700 i400 i500 i600 i700',
  'Segoe UI': '400 500 550 600 650 700 900 i400 i600 i900',
  'SFMono-Regular': '400 500 550 600 650 700 900 i400 i600',
  Consolas: '400 500 600 i400',
  Tahoma: '400 550 600 700 i400 i600',
  'Helvetica Neue': '400 500 550 600 650 700 i650',
  'MS Sans Serif': '400 550 700',
  'Lucida Console': '400 700',
  'Arial Black': '1000 i900',
  Verdana: '400 550 700 i400',
  Geneva: '400 550 700 i400',
}
/** Chrome remembers the last 128 answers. Keep the list well below that. */
export const fonts = Object.entries(asked).flatMap(([name, looks]) =>
  looks.split(' ').map(look => `${look.replace('i', 'italic ')} 13px "${name}"`))

/**
 * Chrome on Linux looks for each name again in every weight and slant. With
 * thousands of fonts installed it needs about 13 ms to find one missing, and
 * the first layout of a window waits for up to 17 of them. The whole page
 * shares the answers, so a worker asks for them once the opening has settled.
 * No text changes.
 */
export function warmFonts() {
  if (!navigator.userAgent.includes('X11') || !('OffscreenCanvas' in window)) return
  setTimeout(() => {
    const source = `const c = new OffscreenCanvas(1, 1).getContext('2d')
      for (const font of ${JSON.stringify(fonts)}) {
        c.font = font
        c.measureText('0')
      }
      postMessage(0)`
    const url = URL.createObjectURL(new Blob([source], { type: 'text/javascript' }))
    const worker = new Worker(url)
    worker.onmessage = worker.onerror = () => {
      worker.terminate()
      URL.revokeObjectURL(url)
    }
  }, 2000)
}
