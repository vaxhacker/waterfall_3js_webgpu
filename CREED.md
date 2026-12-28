# WaterfallSim

## The scene and the music are independent

A moving object is not an instrument trigger. Measure a physical event in Sens0R, convert it to a level or a trigger, and let the user map it to a destination. No mapping means no musical event. A factory scene can ship with a visible, editable route. Load that route as ordinary scene data. Never infer it from what is visible, add it to a user file, or recreate it after disconnection.

A forge blow is a good test. The wheel can turn and the hammer can strike in complete silence. The user can choose Forge trigger in Sens0R and map it to a strike input. Removing that connection must stop new strikes. An instrument must never read the forge, camera or renderer to decide when to play or how to pitch a note.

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

Test each boundary in both directions. Prove the requested action works and unrelated state stays unchanged. Check desktop and touch layouts with the actual controls.
