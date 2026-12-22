import { ref } from 'vue'

export type OnHover = (start: number, end: number, deferred?: boolean) => void

export default function useHover(): [startRow: ReturnType<typeof ref>, endRow: ReturnType<typeof ref>, onHover: OnHover] {
  const startRow = ref(-1)
  const endRow = ref(-1)

  let timer: ReturnType<typeof setTimeout> | undefined

  const onHover: OnHover = (start, end, deferred) => {
    clearTimeout(timer)
    if (deferred) {
      timer = setTimeout(onHover, 0, start, end)
      return
    }
    startRow.value = start
    endRow.value = end
  }

  return [startRow, endRow, onHover]
}
