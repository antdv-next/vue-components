import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick, shallowRef } from 'vue'
import Image from '../src'

async function flushPreview() {
  await vi.runAllTimersAsync()
  await nextTick()
  await nextTick()
}

describe('previewGroup', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    document.body.innerHTML = ''
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  it('group preview={false} should disable preview', async () => {
    const wrapper = mount(() => (
      <Image.PreviewGroup preview={false}>
        <Image src="src1" alt="group image" />
      </Image.PreviewGroup>
    ), {
      attachTo: document.body,
    })

    const root = wrapper.find('.vc-image')
    expect(root.attributes('role')).toBeUndefined()

    await root.trigger('click')
    await flushPreview()

    expect(document.body.querySelector('.vc-image-preview')).toBeNull()
    expect(document.body.querySelector('.vc-image-cover')).toBeNull()

    wrapper.unmount()
  })

  it('group preview={null} should disable preview', async () => {
    const wrapper = mount(() => (
      <Image.PreviewGroup preview={null as any}>
        <Image src="src1" alt="group image" />
      </Image.PreviewGroup>
    ), {
      attachTo: document.body,
    })

    const root = wrapper.find('.vc-image')
    expect(root.attributes('role')).toBeUndefined()
    expect(document.body.querySelector('.vc-image-cover')).toBeNull()

    await root.trigger('click')
    await flushPreview()

    expect(document.body.querySelector('.vc-image-preview')).toBeNull()

    wrapper.unmount()
  })

  it('should not reopen preview after disable and re-enable', async () => {
    const previewProp = shallowRef<boolean | { getContainer: boolean } | null | undefined>(undefined)
    const Demo = defineComponent(() => () => (
      <Image.PreviewGroup preview={previewProp.value as any}>
        <Image src="src1" />
      </Image.PreviewGroup>
    ))
    const wrapper = mount(Demo, {
      attachTo: document.body,
    })

    // `getContainer: false` keeps the portal inline; jsdom cannot measure
    // scrollbars for the body scroll locker (same as dialog/drawer tests)
    previewProp.value = { getContainer: false }
    await flushPreview()

    await wrapper.find('.vc-image').trigger('click')
    await flushPreview()
    expect(document.body.querySelector('.vc-image-preview')).toBeTruthy()

    previewProp.value = false
    await flushPreview()
    expect(document.body.querySelector('.vc-image-preview')).toBeNull()

    previewProp.value = { getContainer: false }
    await flushPreview()
    expect(document.body.querySelector('.vc-image-preview')).toBeNull()

    await wrapper.find('.vc-image').trigger('click')
    await flushPreview()
    expect(document.body.querySelector('.vc-image-preview')).toBeTruthy()

    wrapper.unmount()
  })

  // The style object is new in every render, like the one antdv-next passes
  it.each<[string, (alt: string) => any]>([
    ['placeholder slot', alt => (
      <Image src="/a.png" alt={alt} style={{ color: 'red' }}>{{ placeholder: () => 'loading' }}</Image>
    )],
    ['cover slot', alt => (
      <Image src="/a.png" alt={alt} style={{ color: 'red' }}>{{ cover: () => 'cover' }}</Image>
    )],
    ['inline preview', alt => (
      <Image src="/a.png" alt={alt} style={{ color: 'red' }} preview={{ maskClosable: true } as any} />
    )],
    ['object attribute', alt => (
      <Image src="/a.png" alt={alt} {...{ 'data-info': {} }} />
    )],
  ])('should not keep rendering with %s', async (_, renderImage) => {
    const alt = shallowRef('first')
    let renders = 0
    const wrapper = mount(() => {
      const currentAlt = alt.value
      return (
        <Image.PreviewGroup preview={{ getContainer: false } as any}>
          {{
            default: () => {
              renders += 1
              // Stop the loop, so a failure is reported instead of freezing the run
              return renders > 20 ? null : renderImage(currentAlt)
            },
          }}
        </Image.PreviewGroup>
      )
    }, { attachTo: document.body })
    await flushPreview()
    expect(renders).toBeLessThan(5)

    // Changes still reach the group
    renders = 0
    alt.value = 'second'
    await flushPreview()
    expect(renders).toBeLessThan(5)

    await wrapper.find('.vc-image').trigger('click')
    await flushPreview()
    expect(document.body.querySelector('.vc-image-preview-img')?.getAttribute('alt')).toBe('second')

    wrapper.unmount()
  })

  it.each<[string, (id: number) => any]>([
    ['src', id => <Image src={`/a.png?${id}`} />],
    ['alt', id => <Image src="/a.png" alt={`${id}`} />],
    ['preview.src', id => <Image src="/a.png" preview={{ src: `/b.png?${id}` }} />],
    ['key', id => <Image key={id} src="/a.png" />],
  ])('should not keep rendering when %s is new in every render', async (_, renderImage) => {
    let renders = 0
    const wrapper = mount(() => (
      <Image.PreviewGroup preview={{ getContainer: false } as any}>
        {{
          default: () => {
            renders += 1
            return renders > 20 ? null : renderImage(renders)
          },
        }}
      </Image.PreviewGroup>
    ), { attachTo: document.body })
    await flushPreview()
    expect(renders).toBe(1)

    // Neither does opening the preview render the images again
    await wrapper.find('.vc-image').trigger('click')
    await flushPreview()
    expect(document.body.querySelector('.vc-image-preview-img')).toBeTruthy()
    expect(renders).toBe(1)

    wrapper.unmount()
  })

  it('should not keep rendering with an image in imageRender', async () => {
    let renders = 0
    const imageRender = () => {
      renders += 1
      return renders > 20 ? null : <Image src="/inner.png" preview={false} style={{ color: 'red' }}>{{ cover: () => 'cover' }}</Image>
    }
    const wrapper = mount(() => (
      <Image.PreviewGroup preview={{ getContainer: false, imageRender } as any}>
        <Image src="/a.png" />
      </Image.PreviewGroup>
    ), { attachTo: document.body })
    await flushPreview()
    await wrapper.find('.vc-image').trigger('click')
    await flushPreview()
    expect(document.body.querySelector('.vc-image-preview img')?.getAttribute('src')).toBe('/inner.png')
    expect(renders).toBeLessThan(10)

    wrapper.unmount()
  })

  it('should keep the preview up to date with the props and slots of the group', async () => {
    const fallback = shallowRef('/one.png')
    const count = shallowRef<((cur: number, total: number) => string) | undefined>(undefined)
    const wrapper = mount(() => (
      <Image.PreviewGroup
        preview={{ getContainer: false } as any}
        fallback={fallback.value}
        v-slots={{
          default: () => <Image src="broken" />,
          ...(count.value ? { countRender: count.value } : {}),
        }}
      />
    ), { attachTo: document.body })
    await flushPreview()
    await wrapper.find('.vc-image').trigger('click')
    await flushPreview()

    const progress = () => document.body.querySelector('.vc-image-preview-progress')?.textContent
    const src = () => document.body.querySelector('.vc-image-preview-img')?.getAttribute('src')
    expect([progress(), src()]).toEqual(['1 / 1', '/one.png'])

    fallback.value = '/two.png'
    count.value = (cur, total) => `${cur} of ${total}`
    await flushPreview()
    expect([progress(), src()]).toEqual(['1 of 1', '/two.png'])

    count.value = undefined
    await flushPreview()
    expect(progress()).toBe('1 / 1')

    wrapper.unmount()
  })

  it('should follow images that change or leave', async () => {
    const list = shallowRef(['/a.png', '/b.png', '/c.png'])
    const previewable = shallowRef(true)
    const wrapper = mount(() => (
      <Image.PreviewGroup preview={{ getContainer: false, countRender: (cur: number, total: number) => `${cur}/${total}` } as any}>
        {list.value.map((src, index) => (
          <Image key={index} src={src} style={{ color: 'red' }} preview={index === 1 ? previewable.value : {}} />
        ))}
      </Image.PreviewGroup>
    ), { attachTo: document.body })
    await flushPreview()
    await wrapper.find('.vc-image').trigger('click')
    await flushPreview()

    const progress = () => document.body.querySelector('.vc-image-preview-progress')?.textContent
    const src = () => document.body.querySelector('.vc-image-preview-img')?.getAttribute('src')
    expect([progress(), src()]).toEqual(['1/3', '/a.png'])

    list.value = ['/d.png', '/b.png', '/c.png']
    await flushPreview()
    expect([progress(), src()]).toEqual(['1/3', '/d.png'])

    previewable.value = false
    await flushPreview()
    expect(progress()).toBe('1/2')

    previewable.value = true
    await flushPreview()
    expect(progress()).toBe('1/3')

    list.value = ['/d.png', '/b.png']
    await flushPreview()
    expect(progress()).toBe('1/2')

    wrapper.unmount()
  })
})
