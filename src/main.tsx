import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from './lib/helmet'
import App, { preloadRoute } from './App'
import './index.css'
import './styles/site.css'

const rootElement = document.getElementById('root')!

function mount() {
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
