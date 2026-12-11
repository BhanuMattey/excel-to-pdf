import React from 'react'
import { Link } from 'react-router-dom'
import SEO from '../components/SEO'
import { Navbar, Footer } from '../components/layout'
import ToolDirectory from '../components/shared/ToolDirectory'

// Every unknown address. Vercel serves the prerendered copy (dist/404.html)
// with a real 404 status; in the app it is the router's catch-all.
const NotFoundPage = () => (
  <div className="page-shell">
    <SEO
      title="Page not found"
      description="This address does not match a page on ExcelFromPDF. Convert a PDF to Excel or pick one of the tools below."
      noindex
    />
    <Navbar />
    <main>
      <section className="page-title" aria-labelledby="not-found-title">
        <p className="t-eyebrow">404</p>
        <h1 id="not-found-title" className="t-display" style={{ maxWidth: '14ch' }}>This page is not here.</h1>
        <p>
          The link may be old or mistyped. Start a conversion from the <Link to="/" className="text-link">home page</Link>,
          or open one of the tools below.
        </p>
      </section>
      <section className="tools-section" style={{ marginTop: 0 }} aria-label="Tools">
        <ToolDirectory groupHeading="h2" />
      </section>
    </main>
    <Footer />
  </div>
)

export default NotFoundPage
