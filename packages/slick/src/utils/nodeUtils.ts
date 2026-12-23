/**
 * Whether custom content is there to be used: a vnode, in Vapor also a DOM node or a
 * component, or a function returning one. For anything else, like text, the default stays.
 */
export function isCustomNode(node: unknown) {
  return typeof node === 'function' || (!!node && typeof node === 'object' && !Array.isArray(node))
}

/** The attributes that react-slick gives to both arrows */
export function getArrowProps(className: string, disabled: boolean, onClick: (e: MouseEvent) => void) {
  return {
    'data-role': 'none',
    'class': disabled ? `slick-arrow ${className} slick-disabled` : `slick-arrow ${className}`,
    'style': { display: 'block' },
    'onClick': disabled ? undefined : onClick,
  }
}
