import { auth } from './auth'

const messages = { 401: 'Votre session a expiré. Reconnectez-vous.', 403: 'Vous ne disposez pas des droits nécessaires.', 503: 'Service temporairement indisponible. Réessayez.' }
export class ApiError extends Error {
  constructor(message, status) { super(message); this.name = 'ApiError'; this.status = status }
}
export async function request(path, options = {}, authenticated = false) {
  const headers = { ...options.headers }
  if (authenticated) {
    if (!auth.authenticated) throw new ApiError('Connectez-vous pour continuer.', 401)
    try { await auth.updateToken(30) } catch { window.dispatchEvent(new Event('shop:session-expired')); throw new ApiError(messages[401], 401) }
    headers.Authorization = 'Bearer ' + auth.token
  }
  if (options.body) headers['Content-Type'] = 'application/json'
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 15000)
  try {
    const response = await fetch(path, { ...options, headers, signal: options.signal || controller.signal })
    if (!response.ok) {
      if (response.status === 401 && authenticated) window.dispatchEvent(new Event('shop:session-expired'))
      const data = await response.json().catch(() => ({}))
      throw new ApiError(messages[response.status] || (typeof data.detail === 'string' ? data.detail : 'Une erreur est survenue.'), response.status)
    }
    return response.status === 204 ? null : await response.json()
  } finally { clearTimeout(timer) }
}
