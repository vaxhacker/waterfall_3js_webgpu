import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { mountClips } from '@waterfallmusic/sdk/clips'
import { download } from '@waterfallmusic/sdk/wave'
import { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import type { MusicDocuments } from '@waterfallmusic/sdk/documents'
import { deviceNames } from '@waterfallmusic/sdk/device-launcher'
import { MusicProject } from '@waterfallmusic/sdk/project'
import { createWorkstation, type WaterfallMusic, type WorkstationOptions } from '@waterfallmusic/sdk/ui'

export type { WorkstationOptions }

export interface MusicHostOptions {
  /** Display name of this desk. Independent of the song file format. */
  title?: string
  /** Opt in to full-page layout and Studio's single page-wide controller dispatcher. */
  page?: boolean
  /** Embedded desks leave focus where it was. Page mode starts with MIDI Mixer. */
  initialApp?: string | false
  /** Configure the launcher and template for new songs on a fresh desk. */
  workstation?: WorkstationOptions
  /** Ordered desktop shortcuts. Each belongs to the configured menu. */
  shortcuts?: readonly string[]
  /** Picture names and URLs, optionally with lightweight thumbnails. */
  pictures?: DesktopPictures
  /** Open a song before the desk appears and its history starts. */
  prepare?: (documents: MusicDocuments) => void
  /** Ownership transfers to this desk. Closing it releases the project's audio and devices. */
  project?: MusicProject
  /** Receive the song WAV in place of the browser download. An
   * export comes with a file name. */
  save?: (blob: Blob, name?: string) => void
}

export type MusicHost = WaterfallMusic & {
  readonly shell: DuetDesktop
  readonly closed: boolean
}

// A second attachment would let one desk's teardown stop the other desk.
// Closing a project is terminal because it removes its sequence listeners.
const ownedProjects = new WeakSet<MusicProject>()
let pageAttached = false

/** Mount into an ordinary element, including a detached one. Every desk owns
 * its own project and transport. Only the launcher opts in to
 * page controls. An embedded host can drive its own controls via the SDK. */
export function mountWaterfallMusic(container: HTMLElement, options: MusicHostOptions = {}): MusicHost {
  const {
    page = false,
    project,
    save = (blob, name = 'waterfallmusic.wav') => download(blob, name),
  } = options
  if (page && pageAttached) throw Error('A WaterfallMusic page already owns the controller dispatcher')
  if (project && options.workstation) throw Error('Supply a project or workstation defaults, never both')
  if (project && ownedProjects.has(project)) throw Error('Supply a fresh MusicProject for each desk')
  const frame = document.createElement('div')
  frame.style.height = '100%'
  const root = frame.attachShadow({ mode: 'open' })
  const shell = new DuetDesktop()
  shell.productTitle = options.title ?? 'WaterfallMusic'
  shell.setAttribute('data-music', '')
  shell.setAttribute('data-internal-sources', '')
  shell.toggleAttribute('data-embedded', !page)
  root.append(shell)

  let closed = false
  const deliver = (blob: Blob, name?: string) => {
    if (!closed) save(blob, name)
  }
  const deskProject = project ?? new MusicProject()
  // Keep the two print buffers and controller strip state local to this desk.
  // The deck's view never joins the document or the launcher.
  const deckView = document.createElement('div')
  const clips = mountClips(deckView, deskProject.clips, deliver)
  let studio: WaterfallMusic
  try {
    studio = createWorkstation(
      shell,
      clips,
      deliver,
      deskProject,
      options.pictures,
      page,
      options.prepare,
      options.workstation,
    )
  } catch (error) {
    clips.close()
    if (!project) deskProject.close()
    throw error
  }
  const { desktop, launcher } = studio
  ownedProjects.add(studio.project)
  if (page) pageAttached = true
  const close = () => {
    if (closed) return
    closed = true
    if (page) pageAttached = false
    window.removeEventListener('pagehide', hide)
    frame.remove()
    try {
      // No window should move keyboard focus while the whole desk goes away.
      desktop.raise()
      for (const app of desktop.apps) if (desktop.isOpen(app.id)) desktop.close(app.id)
    } finally {
      studio.close()
    }
  }
  const hide = (event: PageTransitionEvent) => {
    if (!event.persisted) close()
  }
  try {
    const { workstation } = options
    if (options.shortcuts) {
      for (const id of options.shortcuts) {
        if (!desktop.apps.some(app => app.id === id)) throw RangeError('Unknown desktop shortcut: ' + id)
        if (workstation && !workstation.menu.includes(id)) throw RangeError('Shortcut outside menu: ' + id)
      }
      shell.shortcuts = [...options.shortcuts]
    }
    const initial = options.initialApp ?? (page ? shell.initialApp || false : false)
    if (initial !== false && !launcher.apps.some(app => app.id === initial))
      throw RangeError('Unknown desktop app: ' + initial)
    const device = initial && deviceNames.has(initial) ? initial : undefined
    if (workstation && initial && !(device ? workstation.devices : workstation.menu).includes(initial))
      throw RangeError('Initial app outside menu: ' + initial)
    shell.initialApp = device ? '' : initial || ''
    // Let frameworks move a live desk within a document in one synchronous
    // operation. Removing its enclosing view permanently releases the desk.
    shell.addController({
      hostDisconnected() {
        queueMicrotask(() => {
          if (!shell.isConnected) close()
        })
      },
    })
    window.addEventListener('pagehide', hide)
    container.append(frame)
    // A device opens where it plays, once the desk is drawn.
    if (device)
      void shell.updateComplete.then(() => {
        if (!closed && !desktop.active) return launcher.open(device)
      })
    return {
      ...studio,
      shell,
      get closed() {
        return closed
      },
      close,
    }
  } catch (error) {
    close()
    throw error
  }
}
