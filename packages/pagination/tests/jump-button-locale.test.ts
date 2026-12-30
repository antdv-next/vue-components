import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Pagination from '../src/index'
import nbNO from '../src/locale/nb_NO'
import srCyrlRS from '../src/locale/sr_Cyrl_RS'
import srRS from '../src/locale/sr_RS'

// react-component/pagination#742
describe('quick jumper button labels', () => {
  it.each([
    ['nb_NO', nbNO, 'Gå'],
    ['sr_RS', srRS, 'Idi'],
    ['sr_Cyrl_RS', srCyrlRS, 'Иди'],
  ])('labels the button in %s', (_, locale, name) => {
    const wrapper = mount(Pagination, {
      props: { locale, total: 100, showQuickJumper: { goButton: true } },
    })
    expect(wrapper.find('.vc-pagination-options-quick-jumper-button').text()).toBe(name)
    wrapper.unmount()
  })
})
