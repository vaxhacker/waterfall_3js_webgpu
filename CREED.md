# WaterfallSim

## The scene and the music are independent

**Graphics and simulation can affect music only through Sens0R.** Sens0R measures a level or a trigger. A visible, editable connection sends it to a specific destination. Without that connection, changing the picture must leave the music unchanged.

This applies to continuous changes as well as notes. Camera position, water depth, motion, lighting, pixel values and object settings must never feed pitch, timing, timbre, pan, gain or effects directly. A shared setting, a CPU copy of the scene or a manual link from a visual control to an instrument still bypasses Sens0R.

The forge hammer can strike while a melody plays undisturbed. Connect Forge trigger to Belfry’s strike input and a fresh blow can ring the bell. That connection gives the wheel no control over pitch or pan. Disconnect it and the hammer keeps moving without starting another note.

A factory scene can store visible, editable Sens0R connections as ordinary scene data. Never infer a connection from visible objects or add one to a user’s file. A connection the user removed must stay disconnected across saves, shared links, reloads and scene changes.

## No shortcuts between apps

**Never put a shortcut from one app to another.** This applies to buttons, links, menu items, keyboard shortcuts, status messages and setting jumps. An action inside an app must never open, focus or switch to a different app.

Keep the task in the current app. Explain a dependency in plain text when needed. Users choose another app through the main launcher or global search.

## Each app is its own instrument

Give each app a distinct purpose, controls, presets and sound. A knob in one instrument must never silently change another. Keep Falls’ swell in Falls, Field Recorder’s loop in Field Recorder and Choir’s tuning in Choir. Never put a bank that layers sounds across the orchestra inside a single instrument.

Share code and immutable samples freely. Keep each instrument’s patch and playback state independent. Any intentional connection between instruments must be visible, editable and removable. Disconnecting it must restore the receiving instrument’s own settings.

## Only the Mixer changes Mixer settings

Instruments own their sounds. Starting, stopping, auditioning or loading one must leave faders, mutes, solos, sends, returns, routing and Master alone. Zero and mute are choices. Keep the user's explicit modulation connections intact. If a strip is silent, explain why in place. Never fix silence by changing the mix.

## One musical clock

Орбита owns tempo, swing and reference pitch. Instruments follow the transport. Show the live clock as a readout. A local rate changes a subdivision. A patch, a preview and an audition leave the clock alone.

## One way to do each job

Reuse the existing Lit controls, mapping gesture, destination search and keyboard behavior. Label the action and the setting it changes. Remove duplicate modes. Before adding a control, trace its owner, the path a change takes, what is saved and what happens to other open apps.

## Protect the picture and the user's work

The main screen is not a placement area

Keep editing handles and placement tools inside their app. Browsing, opening or inspecting an app preserves playback, settings and connections. A preview that changes the scene must offer a clear way back. Use real instrument references for the face and keep common gestures familiar.

## Check the result

Check every in-app action on desktop and touch, including help for a disabled control. Verify that it leaves other apps closed and never moves focus into another app.

Play the same phrase twice with musical settings fixed and no Sens0R connections. Change the flow, submerge the camera and strike the hammer. Notes, playback rate and mix must stay the same.

Check sound already in flight too. Send the same click through an active effect, turn the camera and change the pool span. Compare the echoes in each channel. A reflection can change sides without changing the total level.

Connect one Sens0R signal and check that only its destination responds. Disconnect it, save and reload, then repeat the test.

Turn a dial and recall a preset while a second instrument plays. Verify the second instrument’s settings and sound stay the same, including after saving and reopening the scene. Swap instruments and repeat. Prove the requested action works and unrelated state stays unchanged. Check desktop and touch layouts with the actual controls.
