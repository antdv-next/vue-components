import type { BuildInPlacements } from '../../src'

const overflow = { adjustX: true, adjustY: true }

export const placements: BuildInPlacements = {
  top: { points: ['bc', 'tc'], offset: [0, -10], overflow },
  bottom: { points: ['tc', 'bc'], offset: [0, 10], overflow },
  left: { points: ['cr', 'cl'], offset: [-10, 0], overflow },
  right: { points: ['cl', 'cr'], offset: [10, 0], overflow },
  topLeft: { points: ['bl', 'tl'], offset: [0, -10], overflow },
  bottomLeft: { points: ['tl', 'bl'], offset: [0, 10], overflow },
}

export const motion = { name: 'vc-trigger-popup-zoom' }

export const popupStyle = {
  border: '1px solid #ccc',
  padding: '8px',
  background: 'white',
}
