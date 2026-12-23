/** A copy without comments and empty texts, which only mark positions and are not the same in every mode. */
export function getMarkup(root: Element) {
  const copy = root.cloneNode(true) as Element
  const walker = document.createTreeWalker(copy, NodeFilter.SHOW_COMMENT | NodeFilter.SHOW_TEXT)
  const markers: Node[] = []
  while (walker.nextNode()) {
    if (walker.currentNode.nodeType === Node.COMMENT_NODE || !(walker.currentNode as Text).data)
      markers.push(walker.currentNode)
  }
  markers.forEach(marker => marker.parentNode!.removeChild(marker))
  return copy
}
