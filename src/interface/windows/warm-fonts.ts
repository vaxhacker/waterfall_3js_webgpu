/** Names the windows ask for that a computer may lack, with their weights, "i" for italic. */
const asked = {
  'ui-monospace': '400 500 550 600 700 900',
  Georgia: '400 500 600 700 800 i400 i500 i600 i700 i900',
  'Segoe UI': '400 500 550 600 650 700 900 i900',
  'SFMono-Regular': '400 500 550 600 700 900',
  Consolas: '400 500 600',
  Tahoma: '400 550 600 700',
  Helvetica: '400 500 550 600 650 700 800 900 i400 i800 i900',
  'Helvetica Neue': '400 500 600 650 700 800',
  'MS Sans Serif': '400 550 600 700',
  'Microsoft Sans Serif': '400 600',
  'Lucida Console': '700',
  'Arial Black': '1000 i900',
  'Arial Narrow': '700 900',
  'Archivo Narrow': '700 900',
  'Trebuchet MS': '400',
  Verdana: '400 550 700',
  Geneva: '400 550 700',
  'Hiragino Kaku Gothic StdN': '900',
  'Hiragino Sans': '900',
  'Hiragino Kaku Gothic ProN': '900',
  'Yu Gothic UI': '900',
  'Yu Gothic': '900',
  Meiryo: '900',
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
