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

  // react-component/progress#336
  function getBackgrounds(props: Record<string, any>) {
    // jsdom drops gradients from `style`, so read them from the owner component
    const blocks = mount(Circle, { props }).element.querySelectorAll('foreignObject div')
    return Array.from(blocks, (block: any) => block.__vueParentComponent.props.bg)
  }

  it.each([true, false])('only renders color stops when conic is %s', (conic) => {
    expect(getBackgrounds({
      percent: 75,
      strokeColor: { conic, '0%': 'green', '100%': 'blue' },
    })).toEqual([
      'linear-gradient(to top, green 0%, blue 100%)',
      'conic-gradient(from 0deg, green 0%, blue 100%)',
    ])
  })

  it('sorts percentage stops numerically before applying the gap', () => {
    expect(getBackgrounds({
      percent: 100,
      gapDegree: 90,
      strokeColor: { '100%': 'blue', '20%': 'red', '0%': 'green' },
    })).toEqual([
      'linear-gradient(to bottom, green 0%, red 20%, blue 100%)',
      'conic-gradient(from 225deg, green 0%, red 15%, blue 75%)',
    ])
  })
})
