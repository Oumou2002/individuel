import { auth } from './auth'

export async function request(path, options = {}, authenticated = false) {
  const headers = { ...options.headers }
  if (authenticated) {
    if (!auth.authenticated) throw new Error('Connectez-vous pour utiliser le panier.')
    await auth.updateToken(30)
    headers.Authorization = 'Bearer ' + auth.token
  }
  if (options.body) headers['Content-Type'] = 'application/json'
  const response = await fetch(path, { ...options, headers })
  if (!response.ok) {
    const data = await response.json().catch(() => ({}))
    throw new Error(typeof data.detail === 'string' ? data.detail : 'Une erreur est survenue.')
  }
  return response.status === 204 ? null : response.json()
}
