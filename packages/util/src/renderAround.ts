type Render = (node: any) => any

/** Only for Vapor, see `renderAround.vapor.ts`. The Virtual DOM patches what is there. */
export default function renderAround(_content: Element, _getRender: () => Render | undefined): any {}
