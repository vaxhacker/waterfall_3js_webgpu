import { MusicDocuments, MusicHistory, MusicProject, MusicScript, MusicTransport,
  createMusicControllers, musicAutomation, musicCommands } from './midi/workstation.mjs'

// Exercise the same Music commands and validation as a mounted desk without
// opening an audio device. Only the window manager is a stand-in.
export function desk(t) {
  const project = new MusicProject()
  const transport = new MusicTransport(project)
  const documents = new MusicDocuments(project, transport)
  const history = new MusicHistory(documents)
  const open = new Set()
  const desktop = {
    apps: [{ id: 'midi', title: 'MIDI Mixer' }],
    isOpen: id => open.has(id),
    close: id => open.delete(id),
    get active() { return open.values().next().value },
  }
  const launch = id => open.add(id)
  const controls = createMusicControllers(transport, launch, project.sequence, project)
  const commands = musicCommands(project, transport, controls, undefined, desktop, launch, history, documents)
  const script = new MusicScript(project, transport, commands)
  const api = musicAutomation(script)
  t.after(() => {
    api.close()
    controls.devices.clear()
    history.close()
    transport.close()
    project.close()
  })
  const call = (name, args, signal) => api.call('music_' + name, args, signal)
  return { project, transport, documents, history, controls, api, call, script }
}
