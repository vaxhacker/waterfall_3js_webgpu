import { foundation } from '../controls/foundation'
import stage from './stage.css'
import toolbar from './toolbar.css'
import transport from './transport.css'
import overlays from './overlays.css'
import layout from './layout.css'
import presentation from './presentation.css'

// The application shell is the only consumer of these layout breakpoints.
// Each nested Lit component owns its own responsive rules.
export const shellStyles = [...foundation, stage, toolbar, transport, overlays, layout, presentation]
