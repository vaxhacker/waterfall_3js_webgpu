# WaterfallSim

## The scene and the music are independent

**Graphics and simulation can affect music only through Sens0R.** Sens0R measures a level or a trigger. A visible, editable connection sends it to a specific destination. Without that connection, changing the picture must leave the music unchanged.

This applies to continuous changes as well as notes. Camera position, water depth, motion, lighting, pixel values and object settings must never feed pitch, timing, timbre, pan, gain or effects directly. Reading the same value from a shared setting or a CPU copy of the scene still bypasses Sens0R.

The forge hammer can strike while a melody plays undisturbed. Connect Forge trigger to Belfry’s strike input and a fresh blow can ring the bell. That connection gives the wheel no control over pitch or pan. Disconnect it and the hammer keeps moving without starting another note.

A factory scene can store visible, editable Sens0R connections as ordinary scene data. Never infer a connection from visible objects or add one to a user’s file. A connection the user removed must stay disconnected across saves, shared links, reloads and scene changes.

## Only the Mixer changes Mixer settings

Instruments own their sounds. Starting, stopping, auditioning or loading one must leave faders, mutes, solos, sends, returns, routing and Master alone. Zero and mute are choices. Keep the user's explicit modulation connections intact. If a strip is silent, explain why and open the Mixer on request. Never fix silence by changing the mix.

## One musical clock

Орбита owns tempo, swing and reference pitch. Instruments follow the transport. Show the live clock and link to the owner when useful. A local rate changes a subdivision. A patch, a preview and an audition leave the clock alone.

## One way to do each job

Reuse the existing Lit controls, mapping gesture, destination search and keyboard behavior. Label the action and the setting it changes. Remove duplicate modes. Before adding a control, trace its owner, the path a change takes, what is saved and what happens to other open apps.

## Protect the picture and the user's work

The main screen is not a placement area

Keep editing handles and placement tools inside their app. Browsing, opening or inspecting an app preserves playback, settings and connections. A preview that changes the scene must offer a clear way back. Use real instrument references for the face and keep common gestures familiar.

## Check the result

Play a phrase twice with the musical settings fixed and all scene connections off. On the second pass, move the camera underwater, change the flow and strike the hammer. Check the notes, playback rate, effects and mix. Connect one Sens0R signal and check that only its destination responds. Disconnect it, save and reload, then repeat the test.

Test each boundary in both directions. Prove the requested action works and unrelated state stays unchanged. Check desktop and touch layouts with the actual controls.
