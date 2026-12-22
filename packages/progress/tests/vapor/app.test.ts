import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue-vapor'
import { mountVapor } from '../../../../scripts/mount-vapor'
import { Circle, Line } from '../../src'

const gradient = { '0%': '#108ee9', '100%': '#87d068' }

describe('progress in a plain Vapor app', () => {
  it('updates the tracks of a line', async () => {
    const { host, state } = mountVapor(Line, { percent: 30, strokeColor: 'red' })
    const tracks = () => Array.from(host.querySelectorAll<SVGElement>('.vc-progress-line-path'))
    expect(tracks()).toHaveLength(1)
    expect(tracks()[0]!.style.transitionDuration).toBe('.3s, .3s, .3s, .06s')

    Object.assign(state, { percent: [10, 20], strokeColor: ['red', 'blue'] })
    await nextTick()
    expect(tracks().map(el => el.getAttribute('stroke'))).toEqual(['red', 'blue'])
    expect(tracks()[1]!.style.strokeDashoffset).toBe('-10px')
  })

  it('switches a circle between a color, a gradient and steps', async () => {
    const { host, state } = mountVapor(Circle, { percent: 50, strokeColor: 'red', steps: undefined })
    expect(host.querySelectorAll('circle')).toHaveLength(2)
    expect(host.querySelector('mask')).toBeNull()

    state.strokeColor = gradient
    await nextTick()
    const mask = host.querySelector('mask')!
    expect(host.querySelector('foreignObject')!.getAttribute('mask')).toBe(`url(#${mask.id})`)

    state.steps = 4
    await nextTick()
    expect(host.querySelector('mask')).toBeNull()
    expect(host.querySelectorAll('circle')).toHaveLength(4)
  })

  it('adds the animation while loading', async () => {
    const { host, state } = mountVapor(Circle, { loading: false })
    expect(host.querySelector('style')).toBeNull()
    state.loading = true
    await nextTick()
    expect(host.querySelector('style')!.textContent).toContain('@keyframes')
  })
})
