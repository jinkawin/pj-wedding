import { act } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import DriveImage, { driveImageUrls } from './DriveImage'
import { renderWithI18n, type Rendered } from '@/test/renderWithI18n'

const ID = '1AbCdEfGhIjK_lmn-op'

describe('<DriveImage>', () => {
  let rendered: Rendered

  afterEach(() => rendered.unmount())

  const failLoad = () => {
    const img = rendered.container.querySelector('img')
    act(() => {
      img?.dispatchEvent(new Event('error'))
    })
  }

  it('loads the sized Drive thumbnail without sending the site address', () => {
    rendered = renderWithI18n(<DriveImage id={ID} width={600} alt="guest photo" />)
    const img = rendered.container.querySelector('img')

    expect(img?.src).toBe(`https://drive.google.com/thumbnail?id=${ID}&sz=w600`)
    expect(img?.getAttribute('referrerpolicy')).toBe('no-referrer')
    expect(img?.alt).toBe('guest photo')
  })

  it('tries the second address when the first fails', () => {
    rendered = renderWithI18n(<DriveImage id={ID} width={600} alt="" />)
    failLoad()

    expect(rendered.container.querySelector('img')?.src).toBe(`https://lh3.googleusercontent.com/d/${ID}=w600`)
  })

  it('disappears when no address loads, instead of showing a broken image', () => {
    rendered = renderWithI18n(<DriveImage id={ID} width={600} alt="" />)
    failLoad()
    failLoad()

    expect(rendered.container.querySelector('img')).toBeNull()
  })

  it('escapes an ID so it cannot change the address', () => {
    expect(driveImageUrls('a&b=c', 100)[0]).toBe('https://drive.google.com/thumbnail?id=a%26b%3Dc&sz=w100')
  })
})
