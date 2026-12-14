import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './styles/app.css'
import App from './App'

// Crawlable static pages live at /fig/<id>/ (scripts/seo.mjs); the app itself routes by hash.
const staticFig = location.pathname.match(/\/fig\/([^/]+)\/?$/)
if (staticFig && !location.hash) {
  history.replaceState(null, '', `${import.meta.env.BASE_URL}#/fig/${staticFig[1]}`)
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
