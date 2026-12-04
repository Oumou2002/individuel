import { createContext, useContext, useEffect, useState } from 'react'

const RouterContext = createContext(null)
export function Router({ children }) {
  const [path, setPath] = useState(window.location.pathname)
  useEffect(() => {
    const sync = () => setPath(window.location.pathname)
    window.addEventListener('popstate', sync)
    return () => window.removeEventListener('popstate', sync)
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [path])
  function navigate(to) {
    if (to === window.location.pathname) return
    window.history.pushState(null, '', to)
    setPath(to)
  }
  return <RouterContext.Provider value={{ path, navigate }}>{children}</RouterContext.Provider>
}
export const useRoute = () => useContext(RouterContext)
export function Link({ to, children, onClick, ...props }) {
  const { navigate } = useRoute()
  return <a href={to} {...props} onClick={event => {
    onClick?.(event)
    if (!event.defaultPrevented && event.button === 0 && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      event.preventDefault()
      navigate(to)
    }
  }}>{children}</a>
}
