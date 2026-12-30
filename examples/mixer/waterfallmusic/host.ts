import type { DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { adoptStyles } from 'lit'
import { download, mountClips } from '@waterfallmusic/sdk/clips'
import { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import { MusicProject } from '@waterfallmusic/sdk/project'
import { createWorkstation, type WaterfallMusic } from '@waterfallmusic/sdk/ui'
import clipStyles from '../clips.css'

export interface MusicHostOptions {
  /** Opt in to full-page layout and Studio's single page-wide controller dispatcher. */
  page?: boolean
  /** Embedded desks leave focus where it was. Page mode starts with MIDI Mixer. */
  initialApp?: string | false
  /** Picture names and URLs, optionally with lightweight thumbnails. */
  pictures?: DesktopPictures
  /** Ownership transfers to this desk. Closing it releases the project's audio and devices. */
  project?: MusicProject
  /** Receive song and preview WAVs in place of the browser download. */
  save?: (blob: Blob) => void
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
 * its own slots, styles, project and transport. Only the launcher opts in to
 * page controls. An embedded host can drive its own controls via the SDK. */
export function mountWaterfallMusic(container: HTMLElement, options: MusicHostOptions = {}): MusicHost {
  const { page = false, project, save = blob => download(blob, 'waterfallmusic.wav') } = options
  if (page && pageAttached) throw Error('A WaterfallMusic page already owns the controller dispatcher')
  if (project && ownedProjects.has(project)) throw Error('Supply a fresh MusicProject for each desk')
  const frame = document.createElement('div')
  frame.style.height = '100%'
  const root = frame.attachShadow({ mode: 'open' })
  adoptStyles(root, clipStyles)
  const shell = new DuetDesktop()
  shell.setAttribute('data-music', '')
  shell.setAttribute('data-internal-sources', '')
  shell.toggleAttribute('data-embedded', !page)
  // File drops must never navigate away from an unsaved performance.
  const blockFile = (event: DragEvent) => {
    if (!event.dataTransfer?.types.includes('Files')) return
    event.preventDefault()
    event.dataTransfer.dropEffect = 'none'
    event.stopPropagation()
  }
  shell.addEventListener('dragover', blockFile, true)
  shell.addEventListener('drop', blockFile, true)
  root.append(shell)
  const slot = (name: string, tag = 'aside') => {
    const element = document.createElement(tag)
    element.slot = name
    shell.append(element)
    return element
  }
  const main = slot('mixer', 'main')
  slot('eq')
  slot('history')

  let closed = false
  const deliver = (blob: Blob) => {
    if (!closed) save(blob)
  }
  const deskProject = project ?? new MusicProject()
  const clips = mountClips(main, deskProject.clips, deliver)
  let studio: WaterfallMusic
  try {
    studio = createWorkstation(shell, clips, deliver, deskProject, options.pictures, page)
  } catch (error) {
    clips.close()
    throw error
  }
  const { desktop } = studio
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
    const initial = options.initialApp ?? (page ? shell.initialApp : false)
    if (initial !== false && !desktop.apps.some(app => app.id === initial))
      throw RangeError('Unknown desktop app: ' + initial)
    shell.initialApp = initial || ''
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
