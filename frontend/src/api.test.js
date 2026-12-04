// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { request } from './api'
import { auth } from './auth'
vi.mock('./auth', () => ({ auth: { authenticated: true, token: 'test-token', updateToken: vi.fn() } }))
const fetchMock = vi.fn()
beforeEach(() => { vi.resetAllMocks(); vi.stubGlobal('fetch', fetchMock); auth.authenticated = true; auth.updateToken.mockResolvedValue(true) })
afterEach(() => vi.unstubAllGlobals())
it('reads public JSON without credentials', async () => {
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ['product'] })
  expect(await request('/api/products')).toEqual(['product'])
  expect(fetchMock).toHaveBeenCalledWith('/api/products', expect.objectContaining({ headers: {}, signal: expect.anything() }))
})
it('refreshes credentials and sends JSON for authenticated updates', async () => {
  fetchMock.mockResolvedValue({ ok: true, status: 204 })
  expect(await request('/api/cart/1', { method: 'PUT', body: '{"quantity":2}' }, true)).toBeNull()
  expect(auth.updateToken).toHaveBeenCalledWith(30)
  expect(fetchMock).toHaveBeenCalledWith('/api/cart/1', expect.objectContaining({ method: 'PUT', body: '{"quantity":2}', headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' } }))
})
it('refuses anonymous access', async () => {
  auth.authenticated = false
  await expect(request('/api/cart', {}, true)).rejects.toThrow('Connectez-vous')
  expect(fetchMock).not.toHaveBeenCalled()
})
it('preserves useful errors, fallback and HTTP status', async () => {
  fetchMock.mockResolvedValueOnce({ ok: false, status: 409, json: async () => ({ detail: 'Stock insuffisant' }) })
  await expect(request('/api/cart')).rejects.toMatchObject({ message: 'Stock insuffisant', status: 409 })
  fetchMock.mockResolvedValueOnce({ ok: false, status: 500, json: async () => { throw new Error('invalid') } })
  await expect(request('/api/cart')).rejects.toThrow('Une erreur est survenue.')
  fetchMock.mockResolvedValueOnce({ ok: false, status: 403, json: async () => ({}) })
  await expect(request('/api/orders/admin', {}, true)).rejects.toThrow('droits nécessaires')
})
it('notifies the app about expired sessions', async () => {
  const event = vi.fn()
  window.addEventListener('shop:session-expired', event)
  auth.updateToken.mockRejectedValueOnce(new Error('expired'))
  await expect(request('/api/cart', {}, true)).rejects.toThrow('session a expiré')
  expect(fetchMock).not.toHaveBeenCalled()
  fetchMock.mockResolvedValueOnce({ ok: false, status: 401, json: async () => ({}) })
  await expect(request('/api/cart', {}, true)).rejects.toMatchObject({ status: 401 })
  expect(event).toHaveBeenCalledTimes(2)
  window.removeEventListener('shop:session-expired', event)
})
