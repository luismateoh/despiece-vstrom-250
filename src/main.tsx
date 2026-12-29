import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './styles/app.css'
import App from './App'

// Old shared links used hash routes (#/fig/102A?ref=14); send them to the real URL.
if (location.hash.startsWith('#/')) {
  const [path, query] = location.hash.slice(2).split('?')
  history.replaceState(null, '', `${import.meta.env.BASE_URL}${path && `${path.replace(/\/$/, '')}/`}${query ? `?${query}` : ''}`)
}

registerSW({
  immediate: true,
  onOfflineReady() {
    window.dispatchEvent(new Event('pwa-offline-ready'))
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
