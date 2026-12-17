// @vitest-environment jsdom

import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { Circle } from '../src'

describe('circle conic gradient', () => {
  // react-component/progress#333
  it('uses a separate mask for each gradient segment in one circle', () => {
    const wrapper = mount(Circle, {
      props: {
        id: 'upload',
        percent: [25, 50],
        strokeColor: [
          { '0%': 'red', '100%': 'orange' },
          { '0%': 'green', '100%': 'blue' },
        ],
      },
    })

    const masks = wrapper.element.querySelectorAll('mask')
    const tracks = wrapper.element.querySelectorAll('foreignObject')
    expect(masks).toHaveLength(2)
    expect(tracks).toHaveLength(2)
    expect(masks[0]!.id).not.toBe(masks[1]!.id)
    tracks.forEach((track, index) => {
      expect(track.getAttribute('mask')).toBe(`url(#${masks[index]!.id})`)
    })
  })
})
