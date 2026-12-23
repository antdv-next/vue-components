import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import Image, { PreviewGroup } from '../src'
import { flush, frame, isVapor, press, preview, query } from './helper'

// The render functions as slots with one object, which a template can destructure.
// A Virtual DOM parent cannot render a default node of Vapor, `tests/vapor` has that.
const nodeOf = (node: any) => isVapor ? <i /> : node

describe('object slots', () => {
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('renders the slots of an image', async () => {
    const wrapper = mount(() => (
      <Image src="/a.png" alt="a" preview={{ open: true }}>
        {{
          image: ({ imageNode, transform, image }: any) => <figure title={`${image.url} ${transform.rotate}`}>{nodeOf(imageNode)}</figure>,
          actions: ({ actionsNode, actions }: any) => <nav onClick={actions.onRotateRight}>{nodeOf(actionsNode)}</nav>,
        }}
      </Image>
    ), { attachTo: document.body })
    await flush()
    expect(query('figure')!.title).toBe('/a.png 0')
    query('nav')!.click()
    await frame()
    expect(query('figure')!.title).toBe('/a.png 90')
    if (!isVapor) {
      expect(query('figure > .vc-image-preview-img')).toBeTruthy()
      expect(query('nav > .vc-image-preview-actions')).toBeTruthy()
    }
    wrapper.unmount()
  })

  it('renders the slots of a group', async () => {
    const wrapper = mount(() => (
      <PreviewGroup items={['/a.png', '/b.png']} preview={{ open: true }}>
        {{
          image: ({ image, current }: any) => <figure>{`${current} ${image.url}`}</figure>,
          actions: ({ current, total }: any) => <nav>{`${current} of ${total}`}</nav>,
          count: ({ current, total }: any) => <b>{`${current}/${total}`}</b>,
        }}
      </PreviewGroup>
    ), { attachTo: document.body })
    const texts = () => [query('figure')!.textContent, query('nav')!.textContent, preview('progress')!.textContent]
    await flush()
    expect(texts()).toEqual(['0 /a.png', '0 of 2', '1/2'])
    await press('ArrowRight')
    expect(texts()).toEqual(['1 /b.png', '1 of 2', '2/2'])
    wrapper.unmount()
  })
})
