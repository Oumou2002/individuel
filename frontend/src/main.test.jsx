// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
const { createRoot, render } = vi.hoisted(() => {
  const render = vi.fn()
  return { render, createRoot: vi.fn(() => ({ render })) }
})
vi.mock('react-dom/client', () => ({ default: { createRoot } }))
vi.mock('./App', () => ({ default: () => null }))
it('mounts the React application in the root container', async () => {
  document.body.innerHTML = '<div id="root"></div>'
  await import('./main')
  expect(createRoot).toHaveBeenCalledWith(document.getElementById('root'))
  expect(render).toHaveBeenCalledTimes(1)
})
