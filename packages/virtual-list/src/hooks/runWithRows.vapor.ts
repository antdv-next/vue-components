import { queuePostFlushCb } from 'vue'

/**
 * `SlotRoot` reports the rows once they are mounted. A watcher with `flush: 'post'` that was
 * triggered before the render runs before that, so it has to wait for one more round of it.
 */
export default function runWithRows(callback: () => void) {
  queuePostFlushCb(callback)
}
