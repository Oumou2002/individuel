// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'

const { constructorSpy, init } = vi.hoisted(() => ({ constructorSpy: vi.fn(), init: vi.fn().mockResolvedValue(false) }))
vi.mock('keycloak-js', () => ({ default: class {
  constructor(config) { constructorSpy(config); this.init = init }
} }))

it('configures Keycloak for same-origin OIDC with PKCE S256', async () => {
  const { authReady } = await import('./auth')
  expect(await authReady).toBe(false)
  expect(constructorSpy).toHaveBeenCalledWith({
    url: window.location.origin + '/auth', realm: 'petite-maison', clientId: 'petite-maison-web'
  })
  expect(init).toHaveBeenCalledWith({ onLoad: 'check-sso', checkLoginIframe: false, pkceMethod: 'S256' })
})
