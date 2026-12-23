import type { Components } from '../interface'
import Slider from '../components/Slider.vue'

export default function useComponent(
  components?: Components,
) {
  const { slider } = components || {}

  return [slider || Slider] as unknown as [any]
}
