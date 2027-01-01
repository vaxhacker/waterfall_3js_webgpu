import workstations from './styles/workstations.css'
import textDesktop from './styles/text-desktop.css'
import glass from './styles/glass.css'
import desktop from './styles/desktop.css'
import base from './styles/base.css'
import focus from './styles/focus.css'

export { default as mappingStyles } from './styles/mapping.css'

// Windows and dialogs also own glass, captions and desktop-specific commands.
// A leaf control can import control-styles without loading any of those.
export const foundation = [base, glass, desktop, workstations, textDesktop, focus]
