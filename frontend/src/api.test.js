import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { request } from './api'
import { auth } from './auth'

vi.mock('./auth', () => ({ auth: { authenticated: true, token: 'test-token', updateToken: vi.fn() } }))
const fetchMock = vi.fn()
beforeEach(() => {
  vi.resetAllMocks()
  vi.stubGlobal('fetch', fetchMock)
  auth.authenticated = true
  auth.updateToken.mockResolvedValue(true)
})
afterEach(() => vi.unstubAllGlobals())

it('reads public JSON without sending credentials', async () => {
  fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ['product'] })
  expect(await request('/api/products')).toEqual(['product'])
  expect(fetchMock).toHaveBeenCalledWith('/api/products', { headers: {} })
})
it('refreshes credentials and sends JSON for authenticated updates', async () => {
  fetchMock.mockResolvedValue({ ok: true, status: 204 })
  expect(await request('/api/cart/1', { method: 'PUT', body: '{"quantity":2}' }, true)).toBeNull()
  expect(auth.updateToken).toHaveBeenCalledWith(30)
  expect(fetchMock).toHaveBeenCalledWith('/api/cart/1', { method: 'PUT', body: '{"quantity":2}',
    headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' } })
})
it('refuses authenticated calls from an anonymous visitor', async () => {
  auth.authenticated = false
  await expect(request('/api/cart', {}, true)).rejects.toThrow('Connectez-vous')
  expect(fetchMock).not.toHaveBeenCalled()
})
it('preserves a useful API error and handles malformed error payloads', async () => {
  fetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({ detail: 'Stock insuffisant' }) })
  await expect(request('/api/cart')).rejects.toThrow('Stock insuffisant')
  fetchMock.mockResolvedValueOnce({ ok: false, json: async () => { throw new Error('invalid JSON') } })
  await expect(request('/api/cart')).rejects.toThrow('Une erreur est survenue.')
})
it('does not send an expired token if refreshing fails', async () => {
  auth.updateToken.mockRejectedValueOnce(new Error('expired'))
  await expect(request('/api/cart', {}, true)).rejects.toThrow('expired')
  expect(fetchMock).not.toHaveBeenCalled()
})
