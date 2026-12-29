import base from './styles/base.css'
import focus from './styles/focus.css'
import keys from './styles/key-focus.css'

/** Inherit the theme. Controls with their own painted focus state use the first pair. */
export const controlStyles = [base, focus]
export const keyStyles = [...controlStyles, keys]
