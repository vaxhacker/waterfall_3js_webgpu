import { foundation } from './foundation'
import stage from './styles/stage.css'
import toolbar from './styles/toolbar.css'
import transport from './styles/transport.css'
import overlays from './styles/overlays.css'
import layout from './styles/layout.css'
import covered from './styles/covered.css'
import presentation from './styles/presentation.css'

// The application shell is the only consumer of these layout breakpoints.
// Each nested Lit component owns its own responsive rules.
export const shellStyles = [...foundation, stage, toolbar, transport, overlays, layout, covered, presentation]
