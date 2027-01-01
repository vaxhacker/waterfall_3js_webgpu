# WaterfallSim

Read the [guiding principles](docs/PRINCIPLES.md) for the experience we want. The rules below define what each app can change.

## The scene and the music are independent

**Graphics and simulation can affect music only through Sens0R.** Sens0R measures a level or a trigger. A visible, editable connection sends it to a specific destination. Without that connection, changing the picture must leave the music unchanged.

This applies to continuous changes as well as notes. Camera position, water depth, motion, lighting, pixel values and object settings must never feed pitch, timing, timbre, pan, gain or effects directly. A shared setting, a CPU copy of the scene or a manual link from a visual control to an instrument still bypasses Sens0R.

The forge hammer can strike while a melody plays undisturbed. Connect Forge trigger to Belfry’s strike input and a fresh blow can ring the bell. That connection gives the wheel no control over pitch or pan. Disconnect it and the hammer keeps moving without starting another note.

A factory scene can store visible, editable Sens0R connections as ordinary scene data. Never infer a connection from visible objects or add one to a user’s file. A connection the user removed must stay disconnected across saves, shared links, reloads and scene changes.

## No shortcuts between apps

**Never put a shortcut from one app to another.** This applies to buttons, links, menu items, keyboard shortcuts, status messages and setting jumps. An action inside an app must never open, focus or switch to a different app.

Keep the task in the current app. Explain a dependency in plain text when needed. Users choose another app through the main launcher or global search.

## Explorer is the configuration tree

Explorer works like Regedit. World is a folder. Every setting belongs in the tree as an individual value. Use the standard control for its type. Selecting another scene must update the value in place. Opening a folder, searching or following a setting must leave the scene unchanged.

Explorer already provides a link beside each setting that has an app. That link opens the owning app at the selected control. Keep it as the single way from that row into the app. Leave the details pane free of “Open in” buttons. Never add a standalone app button, a launcher folder, a second link, a custom dashboard or an embedded app editor to Explorer. When settings move into an app, keep the individual rows and remove any empty shortcut folder.

Check the rendered tree on desktop and phone. Edit a value, switch scenes, then follow its own link. The Explorer tests must catch duplicate launchers and controls that stop following the selection.

## Each app is its own instrument

Give each app one domain. Waterfall Designer shapes falling water. Upstream River controls the river that feeds it. A tunnel or arch at the lip belongs with the other entrance structures.

Give each app a distinct purpose, controls, presets and sound. A knob in one instrument must never silently change another. Keep Falls’ swell in Falls, Field Recorder’s loop in Field Recorder and Choir’s tuning in Choir. Never put a bank that layers sounds across the orchestra inside a single instrument.

Share code and immutable samples freely. Keep each instrument’s patch and playback state independent. Any intentional connection between instruments must be visible, editable and removable. Disconnecting it must restore the receiving instrument’s own settings.

## Only the Mixer changes Mixer settings

Instruments own their sounds. Starting, stopping, auditioning or loading one must leave faders, mutes, solos, sends, returns, routing and Master alone. Zero and mute are choices. Keep the user's explicit modulation connections intact. If a strip is silent, explain why in place. Never fix silence by changing the mix.

## One musical clock

Орбита owns tempo, swing and reference pitch. Instruments follow the transport. Show the live clock as a readout. A local rate changes a subdivision. A patch, a preview and an audition leave the clock alone.

Before touching an instrument, list every clock control on its face, in its menus, in its presets and in its saved data. Remove any local editor or hidden copy of tempo, swing or reference pitch, including controls inherited from an older design. A sequencer may choose a subdivision and follow the transport. It must read the same swing as the other instruments. Loading an old patch must never write a clock value into the scene.

Test the rendered panel at desktop and phone widths. Check for editable duplicates even when the displayed value agrees with Орбита. Change the clock at its source, then run, edit, stop, recall a preset and reload a saved pattern. Check the playhead and the sound against that clock. Verify that no instrument action wrote a clock setting.

## WaterfallMusic has one transport, at the bottom of the desktop

**The bottom toolbar is the only place for transport controls in WaterfallMusic.** Keep Play, Pause, Stop, rewind, seek, loop, the song clock and the main volume together there. Volume stays visible on a phone too. It stays on screen whichever windows are open, and windows leave room for it. Never add a second transport to a mixer, a menu, an instrument, a generator such as Millrace, a sequencer or an effect. Check controls inherited from shared components too.

**WAV export belongs to the whole WaterfallMusic mix.** The bottom toolbar is the only place to launch Export WAV. Keep Render as loop and all other file options in that global export window. Never add WAV export to an instrument, device, track, pad, preview or preset menu. A sample’s Loop controls affect playback only.

Devices may show the playhead and follow the clock. Opening, enabling, editing or auditioning a device must leave song playback and position alone. Closing any window leaves the song running and the transport in place.

Keep one MIDI routing network. Each track sends its steps and generator through the assigned channel and device chain to its listeners. A selected input plays immediately. Choose No Input to disconnect it. Show MIDI To until a receiving instrument converts the signal to audio, then show Audio To. Restore the previous MIDI destination when the last instrument is removed. A route change must agree across open views, saved songs, playback and export. Keep MIDI inside WaterfallMusic. External controllers can drive bindings. Never import or export MIDI files or send notes to hardware.

On desktop and phone, close every window and check that the toolbar stays and still works. Check that no open window sits under it. Edit Millrace while stopped and while playing. Open MIDI Mixer, change a route, save and reload. Check both the destination and a second, unaffected channel.

## One way to do each job

Reuse the existing Lit controls, mapping gesture, destination search and keyboard behavior. Label the action and the setting it changes. Remove duplicate modes. Before adding a control, trace its owner, the path a change takes, what is saved and what happens to other open apps.

Let the layout, familiar controls and visible state make the next move intuitive. Keep labels short and stable. A lit switch can show what is on. A fader beside its meter shows what it changes. Keep mapping destinations beside their sockets.

Waterfall Simulator and its dedicated apps handle time of day, saving and export. Keep Day/Night switches, Save As buttons and duplicate export controls out of other apps, including their previews. Store edits such as horse placements in the scene so the normal save includes them.

## No accordions or signposting

**Do not use accordions.** Keep related controls together and in view. On a narrow screen, reflow the controls or give distinct tasks their own tabs. Keep the current result visible.

Leave out step numbers, guiding arrows and instructions that narrate the controls. If a panel needs a walkthrough, change the layout. Keep accessible names, units and meaningful feedback. Test whether someone can make a change, see the result and get back without coaching.

## Protect the picture and the user's work

The main screen is not a placement area

Keep editing handles and placement tools inside their app. Browsing, opening or inspecting an app preserves playback, settings and connections. A preview that changes the scene must offer a clear way back. Use real instrument references for the face and keep common gestures familiar.

## Check the result

Check every in-app action on desktop and touch, including help for a disabled control. Verify that it leaves other apps closed and never moves focus into another app.

Play the same phrase twice with musical settings fixed and no Sens0R connections. Change the flow, submerge the camera and strike the hammer. Notes, playback rate and mix must stay the same.

Check sound already in flight too. Send the same click through an active effect, turn the camera and change the pool span. Compare the echoes in each channel. A reflection can change sides without changing the total level.

Connect one Sens0R signal and check that only its destination responds. Disconnect it, save and reload, then repeat the test.

Turn a dial and recall a preset while a second instrument plays. Verify the second instrument’s settings and sound stay the same, including after saving and reopening the scene. Swap instruments and repeat. Prove the requested action works and unrelated state stays unchanged. Check desktop and touch layouts with the actual controls.
