import Keycloak from 'keycloak-js'

export const auth = new Keycloak({
  url: window.location.origin + '/auth',
  realm: 'petite-maison',
  clientId: 'petite-maison-web'
})

export const authReady = auth.init({
  onLoad: 'check-sso', checkLoginIframe: false, pkceMethod: 'S256'
})
