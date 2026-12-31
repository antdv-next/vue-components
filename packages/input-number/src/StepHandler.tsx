import type { SlotsType } from 'vue'
import { classNames as clsx } from '@v-c/util'
import { filterEmpty } from '@v-c/util/dist/props-util'
import raf from '@v-c/util/dist/raf'
import { defineComponent, onUnmounted, ref, toRaw } from 'vue'

/**
 * When click and hold on a button - the speed of auto changing the value.
 */
const STEP_INTERVAL = 200

/**
 * When click and hold on a button - the delay before auto changing the value.
 */
const STEP_DELAY = 600

export interface StepHandlerProps {
  prefixCls: string
  action: 'up' | 'down'
  disabled?: boolean
  className?: string
  style?: any
  onStep: (up: boolean, emitter: 'handler' | 'keyboard' | 'wheel') => void
}

export default defineComponent({
  name: 'StepHandler',
  props: {
    prefixCls: { type: String, required: true },
    action: { type: String as () => 'up' | 'down', required: true },
    disabled: { type: Boolean, default: false },
    className: String,
    style: Object,
    onStep: { type: Function, required: true },
  },
  slots: Object as SlotsType<{
    default?: any
  }>,
  emits: ['step'],
  setup(props, { slots, emit }) {
    // ======================== Step ========================
    const stepTimeoutRef = ref<any>(null)

    // Plain variable: only read by the timer loop, never rendered
    let stepping = false
    let stopFrame: number | null = null
    let contextMenuEvent: MouseEvent | null = null

    const onStopStep = () => {
      if (stopFrame !== null) {
        raf.cancel(stopFrame)
        stopFrame = null
      }
      contextMenuEvent = null
      stepping = false
      clearTimeout(stepTimeoutRef.value)
    }

    // We will interval update step when hold mouse down
    const onStepMouseDown = (e: MouseEvent, up: boolean) => {
      if (e.button !== 0) {
        return
      }
      e.preventDefault()
      // Consume a reordered mouseup on this press. It still steps once, but
      // must not repeat or keep a release queued for the next click.
      const alreadyReleased = stopFrame !== null
      onStopStep()

      stepping = !alreadyReleased
      // Loop step for interval
      function loopStep(delay = STEP_INTERVAL) {
        // Check after propagation so ancestors can prevent the native menu.
        // An open menu can swallow mouseup and leave the step timer running.
        if (contextMenuEvent && !contextMenuEvent.defaultPrevented) {
          onStopStep()
          return
        }
        contextMenuEvent = null
        emit('step', up, 'handler')

        // The step callback can synchronously unmount the handler and run its cleanup.
        if (stepping) {
          stepTimeoutRef.value = setTimeout(loopStep, delay)
        }
      }

      // First time press will wait some time to trigger loop step update
      loopStep(STEP_DELAY)
    }

    // fix: https://github.com/ant-design/ant-design/issues/43088
    // In Safari, rapid clicks may cause mouseup to fire before mousedown.
    // Only defer a release that arrives before its press. Stopping an active
    // press immediately leaves a second release in this frame for the next press.
    const onStepMouseUp = (e: MouseEvent) => {
      if (e.button !== 0) {
        return
      }
      if (stepping) {
        onStopStep()
      }
      else if (stopFrame === null) {
        stopFrame = raf(() => {
          stopFrame = null
          onStopStep()
        })
      }
    }

    const onContextMenu = (e: MouseEvent) => {
      if (stepping) {
        contextMenuEvent = e
      }
    }

    onUnmounted(onStopStep)

    return () => {
      const { prefixCls, action, disabled, className, style } = toRaw(props)
      const isUpAction = action === 'up'

      const actionClassName = `${prefixCls}-action`
      const mergedClassName = clsx(
        actionClassName,
        `${actionClassName}-${action}`,
        {
          [`${actionClassName}-${action}-disabled`]: disabled,
        },
        className,
      )

      const children = filterEmpty(slots?.default?.())
      return (
        <span
          unselectable="on"
          role="button"
          onMouseup={onStepMouseUp}
          onMouseleave={onStopStep}
          onContextmenu={onContextMenu}
          onMousedown={(e: MouseEvent) => onStepMouseDown(e, isUpAction)}
          aria-label={isUpAction ? 'Increase Value' : 'Decrease Value'}
          aria-disabled={disabled}
          class={mergedClassName}
          style={style}
        >
          {children.length > 0
            ? children
            : (
                <span unselectable="on" class={`${prefixCls}-action-${action}-inner`} />
              )}
        </span>
      )
    }
  },
})
