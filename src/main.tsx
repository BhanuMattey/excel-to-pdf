import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from './lib/helmet'
import App, { preloadRoute } from './App'
import './index.css'
import './styles/site.css'

const rootElement = document.getElementById('root')!

function mount() {
  // React 19 renders each page's title and meta tags itself; drop the copies the build
  // (data-ssr-head) or index.html (data-rh) put in <head>, so there is only one of each.
  document.head.querySelectorAll('[data-ssr-head], [data-rh]').forEach((node) => node.remove())
  ReactDOM.createRoot(rootElement).render(
    <React.StrictMode>
      <HelmetProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </HelmetProvider>
    </React.StrictMode>,
  )
}

// A prerendered page stays on screen while its code loads; React then replaces
// it with the same page, so there is no spinner in between.
if (rootElement.dataset.route === location.pathname) {
  preloadRoute(location.pathname).then(mount, mount)
} else {
  mount()
}
