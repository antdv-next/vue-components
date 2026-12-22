import { onMounted } from 'vue'

/** Sets the transition of the collected paths once they are mounted. */
export function useTransitionDuration() {
  const paths: (SVGElement | null)[] = []

  onMounted(() => {
    paths.forEach((path) => {
      if (path)
        path.style.transitionDuration = '.3s, .3s, .3s, .06s'
    })
  })

  return (el: any, index: number) => {
    paths[index] = el
  }
}
