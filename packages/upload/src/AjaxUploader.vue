<script setup lang="ts">
import type { CSSProperties, InputHTMLAttributes } from 'vue'
import type { AcceptConfig, AjaxUploaderExpose, BeforeUploadFileType, UploadProgressEvent, UploadProps, UploadRequestError, UploadRequestOption, VcFile } from './interface'
import { clsx } from '@v-c/util'
import pickAttrs from '@v-c/util/dist/pickAttrs'
import { computed, mergeProps, onMounted, onUnmounted, ref, useAttrs, watch } from 'vue'
import attrAccept from './attrAccept'
import defaultRequest from './request'
import traverseFileTree from './traverseFileTree'
import getUid from './uid'

interface ParsedFileInfo {
  origin: VcFile
  action: string | null
  data: Record<string, unknown> | null
  parsedFile: VcFile | null
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<UploadProps>(), {
  disabled: undefined,
  directory: undefined,
  multiple: undefined,
  withCredentials: undefined,
  openFileDialogOnClick: undefined,
  hasControlInside: undefined,
  pastable: undefined,
})
const attrs = useAttrs()

function noop() {}

const uid = ref(getUid())
let _isMounted = false

const reqs: Record<string, any> = {}
const fileInputRef = ref<HTMLInputElement>()

const cls = computed(() => {
  const { prefixCls, disabled, className } = props

  return clsx({
    [prefixCls!]: true,
    [`${prefixCls}-disabled`]: disabled,
    [className!]: className,
  })
})

function filterFile(file: VcFile | File, force = false) {
  const { accept, directory } = props

  let filterFn: Exclude<AcceptConfig['filter'], 'native'> | undefined
  let acceptFormat: string | undefined

  if (typeof accept === 'string') {
    acceptFormat = accept
  }
  else {
    const { filter, format } = accept || {}

    acceptFormat = format
    if (filter === 'native') {
      filterFn = () => true
    }
    else {
      filterFn = filter
    }
  }

  const mergedFilter
    = filterFn
      || (directory || force
        ? (currentFile: VcFile) => attrAccept(currentFile, acceptFormat)
        : () => true)

  return mergedFilter(file as VcFile)
}

// ================== internal api ===========================
function onClick(event: MouseEvent | KeyboardEvent) {
  if (!fileInputRef.value) {
    return
  }

  const target = event.target as HTMLElement

  if (target && target.tagName === 'BUTTON') {
    const parent = fileInputRef.value.parentNode as HTMLInputElement
    parent.focus()
    target.blur()
  }

  fileInputRef.value.click()

  if (props.onClick) {
    props.onClick(event)
  }
}

function onKeyDown(e: KeyboardEvent) {
  // A button inside gets its own click from Enter, and a text field must not open the dialog
  if (e.key === 'Enter' && e.target === e.currentTarget) {
    onClick(e)
  }
}

function post({ data, origin, action, parsedFile }: ParsedFileInfo) {
  if (!_isMounted) {
    return
  }

  const { onStart, customRequest, name, headers, withCredentials, method } = props

  const { uid } = origin
  const request = customRequest || defaultRequest

  const requestOption = {
    action,
    filename: name,
    data,
    file: parsedFile,
    headers,
    withCredentials,
    method: method || 'post',
    onProgress: (e: UploadProgressEvent) => {
      const { onProgress } = props
      onProgress?.(e, parsedFile)
    },
    onSuccess: (ret: any, xhr: XMLHttpRequest) => {
      const { onSuccess } = props
      onSuccess?.(ret, parsedFile, xhr)

      delete reqs[uid]
    },
    onError: (err: UploadRequestError, ret: any) => {
      const { onError } = props
      onError?.(err as UploadRequestError, ret, parsedFile)

      delete reqs[uid]
    },
  } as UploadRequestOption

  onStart?.(origin)
  reqs[uid] = request(requestOption, { defaultRequest })
}

/**
 * Process file before upload. When all the file is ready, we start upload.
 */
async function processFile(file: VcFile, fileList: VcFile[]): Promise<ParsedFileInfo> {
  const { beforeUpload } = props

  let transformedFile: BeforeUploadFileType | void = file
  if (beforeUpload) {
    try {
      transformedFile = await beforeUpload(file, fileList)
    }
    catch (e) {
    // Rejection will also trade as false
      transformedFile = false
    }
    if (transformedFile === false) {
      return {
        origin: file,
        parsedFile: null,
        action: null,
        data: null,
      }
    }
  }

  // Get latest action
  const { action } = props
  let mergedAction: string
  if (typeof action === 'function') {
    mergedAction = await action(file)
  }
  else {
    mergedAction = action!
  }

  // Get latest data
  const { data } = props
  let mergedData: Record<string, unknown>
  if (typeof data === 'function') {
    mergedData = await data(file)
  }
  else {
    mergedData = data!
  }

  const parsedData
  // string type is from legacy `transformFile`.
  // Not sure if this will work since no related test case works with it
    = (typeof transformedFile === 'object' || typeof transformedFile === 'string')
      && transformedFile
      ? transformedFile
      : file

  let parsedFile: File
  if (parsedData instanceof File) {
    parsedFile = parsedData
  }
  else {
    parsedFile = new File([parsedData], file.name, { type: file.type })
  }

  const mergedParsedFile: VcFile = parsedFile as VcFile
  mergedParsedFile.uid = file.uid

  return {
    origin: file,
    data: mergedData,
    parsedFile: mergedParsedFile,
    action: mergedAction,
  }
}

function uploadFiles(files: File[]) {
  const originFiles = [...files] as VcFile[]
  const postFiles = originFiles.map((file: VcFile & { uid?: string }) => {
    file.uid = getUid()
    return processFile(file, originFiles)
  })

  // Batch upload files
  Promise.all(postFiles).then((fileList) => {
    const { onBatchStart } = props

    onBatchStart?.(fileList.map(({ origin, parsedFile }) => ({ file: origin, parsedFile })))

    fileList
      .filter(file => file.parsedFile !== null)
      .forEach((file) => {
        post(file)
      })
  })
}

async function onDataTransferFiles(dataTransfer: DataTransfer | null, existFileCallback?: () => void) {
  if (!dataTransfer)
    return

  const { multiple, directory } = props

  const items: DataTransferItem[] = [...(dataTransfer.items || [])]
  let files: File[] = [...(dataTransfer.files || [])]

  if (files.length > 0 || items.some(item => item.kind === 'file')) {
    existFileCallback?.()
  }

  if (directory) {
    files = await traverseFileTree(
      Array.prototype.slice.call(items),
      (currentFile: VcFile) => filterFile(currentFile),
    )
    uploadFiles(files)
  }
  else {
    let acceptFiles = [...files].filter(file => filterFile(file, true))

    if (multiple === false) {
      acceptFiles = files.slice(0, 1)
    }

    uploadFiles(acceptFiles)
  }
}

/**
 * Retry upload for a file. The origin file passed to `onStart` / `onError`
 * should be provided so it can be processed and posted again.
 * A retry is ignored while a request for the same uid is still in flight.
 */
function retry(originFile: VcFile) {
  const { uid } = originFile
  processFile(originFile, [originFile])
    .then((fileInfo) => {
      if (reqs[uid]) {
        return
      }
      if (fileInfo.parsedFile) {
        post(fileInfo)
      }
    })
    .catch(() => {})
}

function onFileDrop(e: DragEvent) {
  e.preventDefault()

  if (e.type === 'drop') {
    const dataTransfer = e.dataTransfer

    return onDataTransferFiles(dataTransfer)
  }
}
function onFileDragOver(e: DragEvent) {
  e.preventDefault()
}
function reset() {
  uid.value = getUid()
}

function onChange(e: Event) {
  const { files } = e.target as HTMLInputElement
  const acceptedFiles = [...(files || [])].filter(file => filterFile(file))
  uploadFiles(acceptedFiles)
  reset()
}

// ==============================================================

const dirProps = computed(() => {
  return props.directory ? { directory: 'directory', webkitdirectory: 'webkitdirectory' } : {}
})

function abort(file?: any) {
  if (file) {
    const uid = file.uid ? file.uid : file
    if (reqs[uid] && reqs[uid].abort) {
      reqs[uid].abort()
    }
    delete reqs[uid]
  }
  else {
    Object.keys(reqs).forEach((uid) => {
      if (reqs[uid] && reqs[uid].abort) {
        reqs[uid].abort()
      }
      delete reqs[uid]
    })
  }
}

const events = computed(() => {
  const isInteractive = props.openFileDialogOnClick && !props.hasControlInside
  return props.disabled
    ? {}
    : {
        onClick: props.openFileDialogOnClick ? onClick : noop,
        onKeydown: props.openFileDialogOnClick ? onKeyDown : noop,
        onMouseenter: props.onMouseEnter,
        onMouseleave: props.onMouseLeave,
        onDrop: onFileDrop,
        onDragover: onFileDragOver,
        tabIndex: isInteractive ? '0' : undefined,
      }
})

async function onFilePaste(e: ClipboardEvent) {
  const { pastable } = props

  if (!pastable) {
    return
  }

  if (e.type === 'paste') {
    const clipboardData = (e as ClipboardEvent).clipboardData
    return onDataTransferFiles(clipboardData, () => {
      e.preventDefault()
    })
  }
}

onMounted(() => {
  _isMounted = true

  if (props.pastable) {
    document.addEventListener('paste', onFilePaste)
  }
})

watch(() => props.pastable, (pastable) => {
  if (pastable) {
    document.addEventListener('paste', onFilePaste)
  }
  else {
    document.removeEventListener('paste', onFilePaste)
  }
})

onUnmounted(() => {
  _isMounted = false
  abort()
  document.removeEventListener('paste', onFilePaste)
})

const rootAttrs = computed(() => ({
  class: cls.value,
  ...events.value,
  role: props.openFileDialogOnClick && !props.hasControlInside ? 'button' : undefined,
  style: props.style,
}))

const inputAttrs = computed(() => {
  const { id, name, disabled, styles, classNames, multiple, accept } = props
  // Read by its name, the Virtual DOM does not track the keys of the attributes
  const { capture } = attrs as Pick<InputHTMLAttributes, 'capture'>

  return {
    ...pickAttrs(attrs, { aria: true, data: true }),
    id,
    name,
    disabled,
    type: 'file',
    style: { display: 'none', ...styles?.input } as CSSProperties,
    class: classNames?.input,
    ...dirProps.value,
    multiple,
    accept: typeof accept === 'string' ? accept : accept?.format,
    ...(capture != null ? { capture } : {}),
  }
})

defineExpose<AjaxUploaderExpose>({ abort, retry })
</script>

<template>
  <component :is="component" v-bind="mergeProps(rootAttrs, $attrs)">
    <input :key="uid" ref="fileInputRef" v-bind="inputAttrs" @click.stop @change="onChange">
    <slot />
  </component>
</template>
