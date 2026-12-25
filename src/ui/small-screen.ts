/** Whether the page is no larger than a phone. A window then covers the whole picture. */
export const smallScreen = () => matchMedia('(max-width:810px), (max-height:550px)').matches
